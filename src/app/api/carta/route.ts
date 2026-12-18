import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  MAX_CARTA_LENGTH,
  SYSTEM_INSTRUCTION_SANTA,
  generarRespuestaRespaldo,
  geocodificarCiudad,
  guardarCarta,
  obtenerCartasRecientes,
} from "@/lib/santa";

export const dynamic = "force-dynamic";

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
const FALLBACK_AI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_LOCATION = "global";

function esErrorTransitorio(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = (err as { status?: number }).status;
  return status === 429 || status === 503;
}

export async function GET() {
  const cartas = await obtenerCartasRecientes();
  return NextResponse.json(
    { cartas },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El formato de la solicitud no es válido." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Debes enviar tu nombre, tu ciudad y tu carta para Santa." },
      { status: 400 }
    );
  }

  const { nombre, ciudad, carta } = body as Record<string, unknown>;

  const nombreLimpio = typeof nombre === "string" ? nombre.trim() : "";
  const ciudadLimpia = typeof ciudad === "string" ? ciudad.trim() : "";
  const cartaLimpia = typeof carta === "string" ? carta.trim() : "";

  if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
    return NextResponse.json(
      {
        error:
          "Por favor completa los tres campos: tu nombre, tu ciudad y tu carta para Santa.",
      },
      { status: 400 }
    );
  }

  if (cartaLimpia.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres (actualmente tiene ${cartaLimpia.length}).`,
      },
      { status: 400 }
    );
  }

  try {
    // Geocodifica en paralelo mientras Gemini genera la respuesta (0 ms de espera extra)
    const coordsPromise = geocodificarCiudad(ciudadLimpia);

    const project =
      process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
      process.env.GCLOUD_PROJECT?.trim();
    const location =
      process.env.GOOGLE_CLOUD_LOCATION?.trim() || DEFAULT_LOCATION;

    const prompt = [
      `Nombre del remitente: ${nombreLimpio}`,
      `Ciudad: ${ciudadLimpia}`,
      `Carta enviada a Santa:\n"""${cartaLimpia}"""`,
      "",
      "Redacta ahora la postal de respuesta de Santa Claus.",
    ].join("\n");

    let respuesta = "";

    if (project) {
      const ai = new GoogleGenAI({
        vertexai: true,
        project,
        location,
      });

      const usarThinkingLow = GEMINI_MODEL.startsWith("gemini-4");

      for (let intento = 1; intento <= 2; intento++) {
        try {
          const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: prompt,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION_SANTA,
              temperature: 0.9,
              maxOutputTokens: 2048,
              ...(usarThinkingLow
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          });

          const texto = response.text?.trim();
          if (texto) {
            respuesta = texto;
            console.info(
              `[Santa AI] Respuesta generada con Gemini (${GEMINI_MODEL}).`
            );
          }
          break;
        } catch (err) {
          if (intento === 1 && esErrorTransitorio(err)) {
            console.warn(
              `[Santa AI] ${GEMINI_MODEL} temporalmente saturado (429/503); reintentando en 1.5s...`
            );
            await new Promise((resolve) => setTimeout(resolve, 1500));
            continue;
          }

          console.error(
            `[Santa AI] Error con ${GEMINI_MODEL}:`,
            err instanceof Error ? err.message : err
          );

          if (esErrorTransitorio(err) && GEMINI_MODEL !== FALLBACK_AI_MODEL) {
            try {
              const fallbackResp = await ai.models.generateContent({
                model: FALLBACK_AI_MODEL,
                contents: prompt,
                config: {
                  systemInstruction: SYSTEM_INSTRUCTION_SANTA,
                  temperature: 0.9,
                  maxOutputTokens: 2048,
                },
              });
              const textoRespaldoIA = fallbackResp.text?.trim();
              if (textoRespaldoIA) {
                respuesta = textoRespaldoIA;
                console.info(
                  `[Santa AI] Respuesta generada con respaldo IA (${FALLBACK_AI_MODEL}).`
                );
              }
            } catch (fallbackErr) {
              console.error(
                `[Santa AI] Error con respaldo IA (${FALLBACK_AI_MODEL}):`,
                fallbackErr instanceof Error
                  ? fallbackErr.message
                  : fallbackErr
              );
            }
          }
          break;
        }
      }
    } else {
      console.warn(
        "[Santa AI] GOOGLE_CLOUD_PROJECT no configurado; usando plantilla local de respaldo."
      );
    }

    if (!respuesta) {
      respuesta = generarRespuestaRespaldo({
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
      });
    }

    const coords = await coordsPromise;
    const registro = await guardarCarta(
      {
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
      },
      respuesta,
      coords
    );

    return NextResponse.json(
      { respuesta, carta: registro },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error interno en POST /api/carta:", err);
    return NextResponse.json(
      {
        error:
          "Ocurrió un error interno en el taller de Santa al procesar tu carta.",
      },
      { status: 500 }
    );
  }
}
