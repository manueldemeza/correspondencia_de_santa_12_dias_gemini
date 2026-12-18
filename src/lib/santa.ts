import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { Firestore } from "@google-cloud/firestore";

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaRegistro extends CartaInput {
  id: string;
  respuesta: string;
  creadaEn: string;
  lat?: number;
  lon?: number;
}

export const MAX_CARTA_LENGTH = 500;
const MAX_CARTAS_EN_MEMORIA = 50;
const COLECCION_CARTAS = "cartas";
const DEFAULT_LOCATION = "global";
const DEFAULT_MODEL = "gemini-4-hydrogen";
const FALLBACK_AI_MODEL = "gemini-3.5-flash-lite";

export const SYSTEM_INSTRUCTION_SANTA = `Eres Santa Claus escribiendo una postal navideña personal desde tu taller nevado en el Polo Norte.

Reglas de estilo y contenido:
- Responde SIEMPRE en el mismo idioma en que esté escrita la carta del remitente.
- Usa un tono cálido, ingenioso, emotivo y festivo, apto para toda la familia (niños, padres y adultos).
- Personaliza la respuesta usando el nombre del remitente (o su apodo si incluyó uno), su ciudad y respondiendo directamente a los deseos, detalles, sentimientos o agradecimientos de su carta.
- Añade un toque mágico, luminoso y sutilmente místico navideño (como un buen augurio lleno de esperanza o destellos de estrellas invernales) que despierte ilusión y alegría, sin mencionar horóscopos ni astrología literalmente.
- Menciona de forma natural a los elfos, a Rodolfo o al trineo.
- Nunca rompas el personaje ni menciones que eres una inteligencia artificial.
- Escribe en máximo 3 párrafos breves (formato limpio de postal, sin Markdown, sin asteriscos, sin listas ni emojis excesivos).
- Termina SIEMPRE en la última línea únicamente con:
Santa Claus`;

type PlantillaSanta = (datos: CartaInput) => string;

const PLANTILLAS_SANTA: PlantillaSanta[] = [
  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Querido/a ${nombre}:\n\nMuchas gracias por enviarme tu carta desde ${ciudad}. Acabo de leerla junto a la chimenea mientras los elfos terminan de envolver los últimos paquetes en el taller.\n\nRodolfo ya está practicando sus vuelos nocturnos y el trineo brilla más que nunca para nuestra visita a ${ciudad}. Sigue llenando tus días de bondad, alegría y buenos deseos.\n\nCon todo mi cariño navideño,\nSanta Claus`,

  ({ nombre, ciudad }) =>
    `¡Saludos nevados desde el Polo Norte, ${nombre}!\n\nQué alegría tan grande recibir tu carta enviada desde ${ciudad}. Gracias por tomarte el tiempo de escribirme con tanto corazón; los elfos del correo la guardaron en nuestro buzón dorado apenas llegó.\n\nYa anoté tu mensaje en mi gran libro de Navidad y le avisé a Rodolfo para que trace la mejor ruta del trineo sobre ${ciudad} esta Nochebuena.\n\nUn abrazo gigante y muy feliz Navidad,\nSanta Claus`,

  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Hola, ${nombre}:\n\nAgradezco muchísimo tu hermosa carta desde ${ciudad}. En el taller hace mucho frío afuera, pero leer palabras tan sinceras como las tuyas nos llena el corazón de calor a mí y a todos los elfos.\n\nMientras afinamos los cascabeles del trineo y Rodolfo ilumina la pista de despegue con su nariz roja, quiero desearte unas fiestas llenas de paz, risas y momentos inolvidables en ${ciudad}.\n\nHasta la Nochebuena,\nSanta Claus`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre}:\n\n¡Muchas gracias por tu carta! Llegó volando desde ${ciudad} justo a tiempo para la merienda de chocolate caliente con galletas de jengibre en el Polo Norte.\n\nLos elfos ya están revisando cada detalle en el taller y el trineo está casi listo para despegar guiado por Rodolfo. No pierdas nunca la ilusión, porque la magia de la Navidad también viaja contigo en ${ciudad}.\n\nCon afecto y alegría,\nSanta Claus`,

  ({ nombre, ciudad }) =>
    `¡Ho, ho, ho! Querido/a ${nombre}:\n\nGracias de todo corazón por compartir tus deseos conmigo desde ${ciudad}. Tu carta nos sacó una gran sonrisa a todos aquí en la aldea nevada.\n\nLos elfos carpinteros y jugueteros están trabajando con entusiasmo, y Rodolfo ya mueve las orejas emocionado pensando en el recorrido del trineo rumbo a ${ciudad}. Que esta Navidad te regale mucha luz y compañía especial.\n\nCon cariño desde el Polo Norte,\nSanta Claus`,
];

let vertexClient: GoogleGenAI | null = null;
let vertexClientKey = "";

function obtenerClienteVertexAI(): GoogleGenAI | null {
  const project =
    process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
    process.env.GCLOUD_PROJECT?.trim();

  if (!project) {
    return null;
  }

  const location =
    process.env.GOOGLE_CLOUD_LOCATION?.trim() || DEFAULT_LOCATION;
  const cacheKey = `${project}:${location}`;

  if (!vertexClient || vertexClientKey !== cacheKey) {
    vertexClient = new GoogleGenAI({
      vertexai: true,
      project,
      location,
    });
    vertexClientKey = cacheKey;
  }

  return vertexClient;
}

export function generarRespuestaRespaldo(datos: CartaInput): string {
  const indice = Math.floor(Math.random() * PLANTILLAS_SANTA.length);
  const plantilla = PLANTILLAS_SANTA[indice];
  return plantilla(datos);
}

function esErrorTransitorio(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = (err as { status?: number }).status;
  return status === 429 || status === 503;
}

async function consultarModeloGemini(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  usarThinkingLow: boolean
): Promise<string | null> {
  const response = await ai.models.generateContent({
    model,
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
  if (!texto) {
    const finishReason = response.candidates?.[0]?.finishReason;
    console.warn(
      `[Santa AI] ${model} devolvió respuesta vacía (finishReason=${finishReason ?? "desconocido"}).`
    );
    return null;
  }

  return texto;
}

/**
 * Genera una respuesta personalizada de Santa Claus usando Gemini en
 * Vertex AI / Gemini Enterprise Agent Platform mediante @google/genai.
 *
 * Incluye reintento ante errores transitorios (429/503), respaldo secundario
 * con gemini-3.5-flash-lite y respaldo final con plantillas locales.
 */
export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: CartaInput): Promise<string> {
  const ai = obtenerClienteVertexAI();

  if (!ai) {
    console.warn(
      "[Santa AI] GOOGLE_CLOUD_PROJECT no configurado; usando plantilla de respaldo."
    );
    return generarRespuestaRespaldo({ nombre, ciudad, carta });
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const prompt = [
    `Nombre del remitente: ${nombre}`,
    `Ciudad: ${ciudad}`,
    `Carta enviada a Santa:\n"""${carta}"""`,
    "",
    "Redacta ahora la postal de respuesta de Santa Claus.",
  ].join("\n");

  const usarThinkingEnPrimario = primaryModel.startsWith("gemini-4");

  // Intento principal + 1 reintento breve si hay 429/503
  for (let intento = 1; intento <= 2; intento++) {
    try {
      const texto = await consultarModeloGemini(
        ai,
        primaryModel,
        prompt,
        usarThinkingEnPrimario
      );
      if (texto) {
        console.info(`[Santa AI] Respuesta generada con Gemini (${primaryModel}).`);
        return texto;
      }
      break;
    } catch (err) {
      if (intento === 1 && esErrorTransitorio(err)) {
        console.warn(
          `[Santa AI] ${primaryModel} temporalmente saturado (429/503); reintentando en 1.5s...`
        );
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }

      console.error(
        `[Santa AI] Error con ${primaryModel}:`,
        err instanceof Error ? err.message : err
      );

      // Si el modelo principal falló por 429/503 y no era el flash-lite, probamos respaldo IA
      if (esErrorTransitorio(err) && primaryModel !== FALLBACK_AI_MODEL) {
        try {
          const textoRespaldoIA = await consultarModeloGemini(
            ai,
            FALLBACK_AI_MODEL,
            prompt,
            false
          );
          if (textoRespaldoIA) {
            console.info(
              `[Santa AI] Respuesta generada con modelo IA de respaldo (${FALLBACK_AI_MODEL}).`
            );
            return textoRespaldoIA;
          }
        } catch (fallbackErr) {
          console.error(
            `[Santa AI] Error con modelo IA de respaldo (${FALLBACK_AI_MODEL}):`,
            fallbackErr instanceof Error ? fallbackErr.message : fallbackErr
          );
        }
      }
      break;
    }
  }

  console.warn("[Santa AI] Usando plantilla local de respaldo.");
  return generarRespuestaRespaldo({ nombre, ciudad, carta });
}

// Almacén en memoria de respaldo y cliente Firestore (persisten entre hot-reloads en desarrollo)
const globalForSanta = globalThis as typeof globalThis & {
  __correspondenciaSantaCartas?: CartaRegistro[];
  __correspondenciaSantaFirestore?: Firestore;
  __correspondenciaSantaFirestoreProject?: string;
};

const cartasEnMemoria: CartaRegistro[] =
  globalForSanta.__correspondenciaSantaCartas ?? [];

if (!globalForSanta.__correspondenciaSantaCartas) {
  globalForSanta.__correspondenciaSantaCartas = cartasEnMemoria;
}

function obtenerFirestore(): Firestore | null {
  const projectId =
    process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
    process.env.GCLOUD_PROJECT?.trim();

  if (!projectId) {
    return null;
  }

  if (
    !globalForSanta.__correspondenciaSantaFirestore ||
    globalForSanta.__correspondenciaSantaFirestoreProject !== projectId
  ) {
    globalForSanta.__correspondenciaSantaFirestore = new Firestore({
      projectId,
    });
    globalForSanta.__correspondenciaSantaFirestoreProject = projectId;
  }

  return globalForSanta.__correspondenciaSantaFirestore;
}

export async function geocodificarCiudad(
  ciudad: string
): Promise<{ lat: number; lon: number } | null> {
  const consulta = ciudad.trim();
  if (!consulta) return null;

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(consulta)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "LaCorrespondenciaDeSanta/1.0 (CloudRun)",
        "Accept-Language": "es,en",
      },
      signal: AbortSignal.timeout(2000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;
    const first = data[0];
    if (!first?.lat || !first?.lon) return null;

    const lat = Number(first.lat);
    const lon = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

    return { lat, lon };
  } catch {
    return null;
  }
}

function guardarEnMemoria(
  datos: CartaInput,
  respuesta: string,
  creadaEn: string,
  coords?: { lat: number; lon: number } | null
): CartaRegistro {
  const registro: CartaRegistro = {
    id: crypto.randomUUID(),
    nombre: datos.nombre,
    ciudad: datos.ciudad,
    carta: datos.carta,
    respuesta,
    creadaEn,
    ...(coords ? { lat: coords.lat, lon: coords.lon } : {}),
  };

  cartasEnMemoria.unshift(registro);

  if (cartasEnMemoria.length > MAX_CARTAS_EN_MEMORIA) {
    cartasEnMemoria.length = MAX_CARTAS_EN_MEMORIA;
  }

  return registro;
}

export async function guardarCarta(
  datos: CartaInput,
  respuesta: string,
  coords?: { lat: number; lon: number } | null
): Promise<CartaRegistro> {
  const creadaEn = new Date().toISOString();
  const db = obtenerFirestore();

  if (db) {
    try {
      const docRef = await db.collection(COLECCION_CARTAS).add({
        nombre: datos.nombre,
        ciudad: datos.ciudad,
        carta: datos.carta,
        respuesta,
        creadaEn,
        ...(coords ? { lat: coords.lat, lon: coords.lon } : {}),
      });

      console.info(
        `[Santa DB] Carta guardada en Cloud Firestore (id=${docRef.id}).`
      );

      return {
        id: docRef.id,
        nombre: datos.nombre,
        ciudad: datos.ciudad,
        carta: datos.carta,
        respuesta,
        creadaEn,
        ...(coords ? { lat: coords.lat, lon: coords.lon } : {}),
      };
    } catch (err) {
      console.error(
        "[Santa DB] Error al guardar en Cloud Firestore; usando memoria como respaldo:",
        err instanceof Error ? err.message : err
      );
    }
  } else {
    console.warn(
      "[Santa DB] GOOGLE_CLOUD_PROJECT no configurado; guardando en memoria local."
    );
  }

  return guardarEnMemoria(datos, respuesta, creadaEn, coords);
}

export async function obtenerCartasRecientes(): Promise<CartaRegistro[]> {
  const db = obtenerFirestore();

  if (db) {
    try {
      const snapshot = await db
        .collection(COLECCION_CARTAS)
        .orderBy("creadaEn", "desc")
        .limit(MAX_CARTAS_EN_MEMORIA)
        .get();

      return snapshot.docs.map((doc) => {
        const data = doc.data();
        const lat = typeof data.lat === "number" ? data.lat : undefined;
        const lon = typeof data.lon === "number" ? data.lon : undefined;
        return {
          id: doc.id,
          nombre: typeof data.nombre === "string" ? data.nombre : "",
          ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
          carta: typeof data.carta === "string" ? data.carta : "",
          respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
          creadaEn:
            typeof data.creadaEn === "string"
              ? data.creadaEn
              : new Date().toISOString(),
          ...(lat !== undefined && lon !== undefined ? { lat, lon } : {}),
        };
      });
    } catch (err) {
      console.error(
        "[Santa DB] Error al leer de Cloud Firestore; usando memoria como respaldo:",
        err instanceof Error ? err.message : err
      );
    }
  }

  return [...cartasEnMemoria];
}
