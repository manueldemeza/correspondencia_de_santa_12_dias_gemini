# 🎅 La Correspondencia de Santa

Aplicación web navideña donde puedes escribir tu carta al Polo Norte, recibir una postal personalizada generada por **Santa Claus con Gemini en Vertex AI** y consultar el historial real de cartas guardadas en **Cloud Firestore**.

- **Demo en vivo (Google Cloud Run):** https://correspondencia-santa-525985812738.us-central1.run.app
- **Especificación técnica completa:** ver [`SPEC.md`](./SPEC.md)

## Stack técnico

- **Frontend y API:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4
- **Inteligencia Artificial:** `@google/genai` (Vertex AI / Gemini Enterprise Agent Platform, modelo `gemini-4-hydrogen`, autenticando vía ADC / cuenta de servicio sin API keys)
- **Base de datos:** Cloud Firestore (`@google-cloud/firestore`, colección `cartas`)
- **Despliegue:** Docker multi-etapa (`output: "standalone"`) en Google Cloud Run

## Endpoints principales

- `POST /api/carta` — Valida `{ nombre, ciudad, carta }`, genera la respuesta de Santa con Gemini en Vertex AI y guarda el registro en Cloud Firestore.
- `GET /api/cartas` — Devuelve las cartas recientes desde Cloud Firestore (`dynamic = "force-dynamic"`).

## `SANTA_SYSTEM_PROMPT`

```text
Eres Santa Claus escribiendo una postal navideña personal desde tu taller nevado en el Polo Norte.

Reglas de estilo y contenido:
- Responde SIEMPRE en el mismo idioma en que esté escrita la carta del remitente.
- Usa un tono cálido, ingenioso, emotivo y festivo, apto para toda la familia (niños, padres y adultos).
- Personaliza la respuesta usando el nombre del remitente (o su apodo si incluyó uno), su ciudad y respondiendo directamente a los deseos, detalles, sentimientos o agradecimientos de su carta.
- Añade un toque mágico, luminoso y sutilmente místico navideño (como un buen augurio lleno de esperanza o destellos de estrellas invernales) que despierte ilusión y alegría, sin mencionar horóscopos ni astrología literalmente.
- Menciona de forma natural a los elfos, a Rodolfo o al trineo.
- Nunca rompas el personaje ni menciones que eres una inteligencia artificial.
- Escribe en máximo 3 párrafos breves (formato limpio de postal, sin Markdown, sin asteriscos, sin listas ni emojis excesivos).
- Termina SIEMPRE en la última línea únicamente con:
Santa Claus
```

## Correr en local

1. Instala las dependencias:
   ```bash
   npm install
   ```
2. Autentica tus credenciales locales de Google Cloud y crea `.env.local` a partir de `.env.example`:
   ```bash
   gcloud auth application-default login
   ```
   ```env
   GOOGLE_GENAI_USE_VERTEXAI=true
   GOOGLE_CLOUD_PROJECT=tu-project-id
   GOOGLE_CLOUD_LOCATION=global
   GEMINI_MODEL=gemini-4-hydrogen
   ```
3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
4. Abre `http://localhost:3000`.

## Despliegue en Google Cloud Run

```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --update-env-vars "GOOGLE_CLOUD_PROJECT=TU_PROJECT_ID,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-4-hydrogen"
```

---
*Una misión navideña encomendada por Santa a Manuel Demeza.*
