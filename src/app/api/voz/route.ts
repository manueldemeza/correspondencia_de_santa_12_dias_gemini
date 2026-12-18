import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Modality } from "@google/genai";
import { Firestore } from "@google-cloud/firestore";

export const dynamic = "force-dynamic";

const GEMINI_TTS_MODEL =
  process.env.GEMINI_TTS_MODEL?.trim() || "gemini-3.8-flash-lite-tts";
const DEFAULT_LOCATION = "global";
const SANTA_VOICE_NAME = process.env.GEMINI_TTS_VOICE?.trim() || "Charon";

// Restricciones de costo (~$2.00 USD máximo estimado a ~$0.015 USD por postal)
const MAX_TTS_CHARS = 1200;
const ESTIMATED_USD_PER_CALL = 0.015;
const MAX_BUDGET_USD = Number(process.env.TTS_MAX_BUDGET_USD || "2");
const MAX_TTS_GENERATIONS = Number(
  process.env.TTS_MAX_GENERATIONS ||
    String(Math.max(1, Math.floor(MAX_BUDGET_USD / ESTIMATED_USD_PER_CALL)))
);

const BUDGET_COLLECTION = "config";
const BUDGET_DOC_ID = "tts_budget";

const globalForTts = globalThis as typeof globalThis & {
  __santaTtsFirestore?: Firestore;
  __santaTtsLocalCount?: number;
};

function obtenerFirestore(): Firestore | null {
  const projectId =
    process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
    process.env.GCLOUD_PROJECT?.trim();
  if (!projectId) return null;

  if (!globalForTts.__santaTtsFirestore) {
    globalForTts.__santaTtsFirestore = new Firestore({ projectId });
  }
  return globalForTts.__santaTtsFirestore;
}

/**
 * Reserva 1 unidad de cuota dentro del presupuesto global (~$2 USD) en Firestore.
 * Usa transacción atómica para proteger el límite incluso con múltiples instancias en Cloud Run.
 */
async function reservarPresupuestoTTS(
  charCount: number
): Promise<{ permitido: boolean; restantes: number }> {
  const db = obtenerFirestore();

  if (!db) {
    const actual = globalForTts.__santaTtsLocalCount ?? 0;
    if (actual >= MAX_TTS_GENERATIONS) {
      return { permitido: false, restantes: 0 };
    }
    globalForTts.__santaTtsLocalCount = actual + 1;
    return {
      permitido: true,
      restantes: Math.max(0, MAX_TTS_GENERATIONS - (actual + 1)),
    };
  }

  const docRef = db.collection(BUDGET_COLLECTION).doc(BUDGET_DOC_ID);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const data = snap.exists ? snap.data() : undefined;
    const totalGenerations =
      typeof data?.totalGenerations === "number" ? data.totalGenerations : 0;
    const totalCharacters =
      typeof data?.totalCharacters === "number" ? data.totalCharacters : 0;

    if (totalGenerations >= MAX_TTS_GENERATIONS) {
      return { permitido: false, restantes: 0 };
    }

    const nuevoTotal = totalGenerations + 1;
    const nuevoChars = totalCharacters + charCount;
    const estimatedUsd = Number(
      (nuevoTotal * ESTIMATED_USD_PER_CALL).toFixed(4)
    );

    tx.set(
      docRef,
      {
        totalGenerations: nuevoTotal,
        totalCharacters: nuevoChars,
        estimatedUsd,
        maxBudgetUsd: MAX_BUDGET_USD,
        maxGenerations: MAX_TTS_GENERATIONS,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return {
      permitido: true,
      restantes: Math.max(0, MAX_TTS_GENERATIONS - nuevoTotal),
    };
  });
}

/**
 * Envuelve PCM linear16 (audio/L16) en un encabezado WAV estándar de 44 bytes
 * para reproducción compatible en todos los navegadores y móviles.
 */
function pcm16AWav(pcmBytes: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBytes.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (PCM)
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // BitsPerSample
  header.write("data", 36);
  header.writeUInt32LE(pcmBytes.length, 40);

  return Buffer.concat([header, pcmBytes]);
}

function extraerSampleRate(mimeType: string): number {
  const match = mimeType.match(/rate=(\d+)/i);
  const parsed = match ? Number(match[1]) : 24000;
  return Number.isFinite(parsed) && parsed >= 8000 ? parsed : 24000;
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Formato de solicitud inválido." },
      { status: 400 }
    );
  }

  const textoRaw =
    body && typeof body === "object"
      ? (body as Record<string, unknown>).texto
      : "";
  const texto = typeof textoRaw === "string" ? textoRaw.trim() : "";

  if (!texto) {
    return NextResponse.json(
      { error: "No hay texto de postal para leer." },
      { status: 400 }
    );
  }

  const textoSeguro = texto.slice(0, MAX_TTS_CHARS);

  const project =
    process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
    process.env.GCLOUD_PROJECT?.trim();

  if (!project) {
    return NextResponse.json(
      {
        error: "La voz de Santa en la nube no está configurada en este entorno.",
        fallbackNavegador: true,
      },
      { status: 503 }
    );
  }

  // Verificar y descontar del tope de presupuesto (~$2 USD) antes de llamar a Gemini
  let presupuesto: { permitido: boolean; restantes: number };
  try {
    presupuesto = await reservarPresupuestoTTS(textoSeguro.length);
  } catch (err) {
    console.error("[Santa TTS] Error verificando presupuesto en Firestore:", err);
    return NextResponse.json(
      {
        error: "No se pudo verificar el presupuesto de voz en este momento.",
        fallbackNavegador: true,
      },
      { status: 503 }
    );
  }

  if (!presupuesto.permitido) {
    console.warn(
      `[Santa TTS] Tope de presupuesto alcanzado ($${MAX_BUDGET_USD} USD / ${MAX_TTS_GENERATIONS} lecturas).`
    );
    return NextResponse.json(
      {
        error:
          "Santa está descansando su voz por hoy (se alcanzó el límite de presupuesto configurado).",
        budgetExceeded: true,
        fallbackNavegador: true,
      },
      { status: 429 }
    );
  }

  const location =
    process.env.GOOGLE_CLOUD_LOCATION?.trim() || DEFAULT_LOCATION;

  try {
    const ai = new GoogleGenAI({
      vertexai: true,
      project,
      location,
    });

    const response = await ai.models.generateContent({
      model: GEMINI_TTS_MODEL,
      contents: textoSeguro,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: SANTA_VOICE_NAME,
            },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find(
      (part) =>
        part.inlineData?.data &&
        part.inlineData.mimeType?.toLowerCase().startsWith("audio/")
    );

    if (!audioPart?.inlineData?.data) {
      console.warn("[Santa TTS] Gemini no devolvió audio en la respuesta.");
      return NextResponse.json(
        {
          error: "No se pudo generar el audio de la postal.",
          fallbackNavegador: true,
        },
        { status: 502 }
      );
    }

    const rawMime = audioPart.inlineData.mimeType || "audio/wav";
    const rawBuffer = Buffer.from(audioPart.inlineData.data, "base64");

    let finalBuffer: Buffer = rawBuffer;
    let finalMime = rawMime;

    if (
      rawMime.toLowerCase().includes("l16") ||
      rawMime.toLowerCase().includes("pcm")
    ) {
      finalBuffer = pcm16AWav(rawBuffer, extraerSampleRate(rawMime), 1);
      finalMime = "audio/wav";
    }

    console.info(
      `[Santa TTS] Audio generado con ${GEMINI_TTS_MODEL} (${finalMime}, ${finalBuffer.length} bytes, cuota restante: ${presupuesto.restantes}).`
    );

    return new NextResponse(new Uint8Array(finalBuffer), {
      status: 200,
      headers: {
        "Content-Type": finalMime,
        "Cache-Control": "private, max-age=3600",
        "X-TTS-Remaining": String(presupuesto.restantes),
      },
    });
  } catch (err) {
    console.error(
      "[Santa TTS] Error al generar audio con Gemini TTS:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      {
        error: "Santa tuvo un problema con su micrófono del Polo Norte.",
        fallbackNavegador: true,
      },
      { status: 502 }
    );
  }
}
