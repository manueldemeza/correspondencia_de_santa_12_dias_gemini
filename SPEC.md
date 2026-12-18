# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web festiva donde cualquier persona puede escribir y enviar una carta navideña al Polo Norte, recibir al instante una respuesta cálida en formato de postal firmada por Santa Claus y consultar las cartas recientes enviadas por otros usuarios.

El proyecto está diseñado como una base limpia, responsiva y lista para desplegarse en **Google Cloud Run**, con una arquitectura desacoplada que permite evolucionar fácilmente hacia respuestas generadas por IA y persistencia permanente.

---

## 2. Stack técnico

- **Framework:** Next.js 15 (App Router) con `output: "standalone"`
- **Lenguaje:** TypeScript (modo estricto)
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/postcss`) + fuentes de Google (`Lora`, `Plus Jakarta Sans` y `Dancing Script`)
- **Backend / API:** Route Handlers de Next.js (`src/app/api/carta/route.ts`) + **Google Gen AI SDK (`@google/genai`)** conectado a **Vertex AI / Gemini Enterprise Agent Platform**
- **Base de datos:** **Cloud Firestore** (modo nativo, colección `cartas`) mediante `@google-cloud/firestore`
- **Contenedorización y despliegue:** Docker (build multi-etapa con `node:22-alpine`, puerto `8080`, host `0.0.0.0`) y Google Cloud Run

---

## 3. Funcionalidades

### Formulario de carta (panel izquierdo)
- Incluye tres campos obligatorios: **Tu nombre**, **Tu ciudad** y **Tu carta para Santa**.
- Contador de caracteres en vivo con límite máximo de **500 caracteres** (validado tanto en el cliente como en el servidor).
- **Chips de sugerencias rápidas** para rellenar la carta con ideas navideñas con un solo clic.
- Botón **«Enviar carta al Polo Norte»** con protección contra envíos duplicados y manejo de errores claro.

### Postal de Santa (panel derecho — pestaña «Postal de Santa»)
- Al enviar una carta, muestra el estado de carga **«Los elfos están entregando tu carta...»**.
- Despliega la respuesta de Santa con una **animación suave de llegada** en un diseño de **postal de correo aéreo del Polo Norte**, incluyendo matasellos circular SVG, sello de lacre rojo con relieve dorado, título y firma manuscrita en fuente caligráfica (`Dancing Script`), cuerpo legible en `Lora` y referencia a la carta enviada.
- Incluye un **sobre sellado interactivo** con sonido sintetizado de lacre y rasgado de papel (Web Audio API) antes de revelar la postal.
- Incluye botones de acción amigables para **escuchar la postal con la voz de Santa** (`POST /api/voz` con Gemini TTS `gemini-3.8-flash-lite-tts` y tope global de presupuesto de ~\$2 USD en Firestore), **descargar la imagen de la postal**, **copiar el texto** y **compartir en WhatsApp, Telegram y Facebook**.
- **Mapa Mágico del Polo Norte (`MapaPoloNorte`):** atlas navideño cálido en SVG (continentes sepia-pergamino con bordes dorados y estrellitas sutiles) que traza estelas luminosas doradas desde las coordenadas geocodificadas de cada carta en Firestore hacia el Polo Norte.
- **Encabezado rojo terciopelo de Santa:** degradado rojo cálido profundo con guirnalda minimalista de lucecitas navideñas cálidas parpadeando suavemente (con soporte para `prefers-reduced-motion`).
- **Favicon y Open Graph:** icono de gorrito de Santa (`src/app/icon.svg`) y tarjeta `1200×630` (`src/app/opengraph-image.tsx`) para vistas previas en WhatsApp y Facebook.

### Encabezado y pie de página
- **Cuenta regresiva a Nochebuena:** muestra dinámicamente cuántos días faltan para el 24 de diciembre (con mensajes especiales en Nochebuena y Navidad).
- **Pie de página personalizado:** acredita la aplicación como una misión navideña encomendada por Santa a Manuel Demeza.

### Cartas recientes (panel derecho — pestaña «Cartas recientes»)
- Consulta `GET /api/cartas` para listar las cartas enviadas en orden cronológico inverso (las más recientes primero), junto con un contador en la pestaña.
- Permite hacer clic en **«Ver postal»** en cualquier elemento para abrir la respuesta completa de Santa en la pestaña de postal.

### Diseño visual y ambiente nocturno invernal
- **Tema oscuro de bajo deslumbramiento:** diseñado para proteger la vista eliminando fondos blancos brillantes.
  - **Fondo principal:** noche invernal oscura (`#09131D` → `#0F2128`) con destellos cálidos sutiles en rojo vino, verde pino y dorado.
  - **Encabezado y botones principales:** degradado rojo oscuro navideño (`#6E1119` / `#8F1C25`) con detalles dorados (`#C9922E` / `#D4A24C`) y acentos en verde pino (`#15352A` / `#1A4736`).
  - **Tarjetas y campos:** superficies oscuras atenuadas (`#122029` para los paneles, `#0C161D` para los campos de texto y `#0E1A22` para estados vacíos y lista de cartas recientes) con texto en crema cálido (`#F3E6D3` / `#BFB2A0`) de alto contraste.
  - **Postal de Santa:** fondo sepia oscuro cálido (`#1E1B18`) con tipografía serif crema (`#EFE2CF`) y borde de correo aéreo atenuado (`.airmail-border`) para lectura cómoda sin fatiga visual.
- **Nieve cayendo en el fondo:** animación 100% CSS (`@keyframes snowfall`) acelerada por GPU (`transform: translate3d` y `opacity`), ubicada detrás del contenido (`z-0`, `pointer-events-none`) con 22 copos en escritorio y 11 en celular para cuidar el rendimiento, y desactivada automáticamente cuando el usuario activa `prefers-reduced-motion: reduce`.

---

## 4. Estructura de archivos

```text
correspondencia-santa/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── carta/
│   │   │   │   └── route.ts        # POST con Gemini (Vertex AI), geocodificación y Firestore + GET
│   │   │   ├── cartas/
│   │   │   │   └── route.ts        # GET historial real desde Cloud Firestore (force-dynamic)
│   │   │   └── voz/
│   │   │       └── route.ts        # POST Gemini TTS con tope de presupuesto ($2 USD) en Firestore
│   │   ├── icon.svg                # Favicon de gorrito de Santa
│   │   ├── opengraph-image.tsx     # Tarjeta Open Graph (1200x630) para compartir enlace
│   ├── components/
│   │   └── MapaPoloNorte.tsx       # Radar postal mundial en SVG con rutas al Polo Norte
│   │   ├── globals.css             # Tailwind v4, tema oscuro invernal, animación de nieve y postal
│   │   ├── layout.tsx              # Layout raíz, metadatos y tipografía
│   │   └── page.tsx                # Interfaz principal de dos paneles (Formulario + Buzón)
│   └── lib/
│       └── santa.ts                # Tipos, prompt de Santa, Cloud Firestore y respaldo local
├── .env.example                    # Plantilla de variables de entorno para Vertex AI
├── Dockerfile                      # Build multi-etapa de producción (0.0.0.0:8080)
├── next.config.ts                  # Configuración Next.js con output: 'standalone'
├── postcss.config.mjs              # Plugin de PostCSS para Tailwind CSS v4
├── tsconfig.json                   # Configuración de TypeScript
├── package.json                    # Dependencias y scripts
├── .dockerignore                   # Excluye node_modules, .next, .git y .env*
├── .gcloudignore                   # Excluye node_modules, .next, .git y .env*
├── .gitignore                      # Estándar Next.js + exclusión de .env*
└── README.md                       # Portada y guía rápida del repositorio
└── SPEC.md                         # Documentación técnica del proyecto
```

---

## 5. Cómo correr en local

### Requisitos previos
- **Node.js 20 LTS** o superior y **npm**.

### Pasos
1. Instalar dependencias:
   ```bash
   npm install
   ```
2. *(Opcional, para activar respuestas con IA de Gemini en local)* Autenticar tus credenciales de Google Cloud y crear `.env.local` tomando como base `.env.example`:
   ```bash
   gcloud auth application-default login
   ```
   ```env
   GOOGLE_GENAI_USE_VERTEXAI=true
   GOOGLE_CLOUD_PROJECT=tu-proyecto-de-google-cloud
   GOOGLE_CLOUD_LOCATION=global
   GEMINI_MODEL=gemini-4-hydrogen
   ```
   *(Si no defines `GOOGLE_CLOUD_PROJECT`, la app sigue funcionando automáticamente con las 5 plantillas de respaldo).*
3. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
4. Abrir en el navegador: `http://localhost:3000`.

### Compilación de producción (opcional)
```bash
npm run build
npm run start
```

---

## 6. Cómo desplegar en Cloud Run

### Requisitos previos
- Tener **Google Cloud CLI (`gcloud`)** instalado y autenticado (`gcloud auth login`).
- Tener un proyecto activo en Google Cloud (`gcloud config set project TU_PROYECTO_ID`) con facturación y APIs de **Cloud Run** y **Cloud Build** habilitadas.

### Despliegue directo desde el código fuente
Desde la raíz del proyecto:

```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GOOGLE_GENAI_USE_VERTEXAI=true,GOOGLE_CLOUD_PROJECT=TU_PROYECTO_ID,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-4-hydrogen"
```

> Asegúrate de habilitar las APIs de Vertex AI (`gcloud services enable aiplatform.googleapis.com`) y Cloud Firestore (`gcloud services enable firestore.googleapis.com`), crear la base `(default)` en modo nativo, y otorgar a la cuenta de servicio de Cloud Run los roles **Usuario de Vertex AI (`roles/aiplatform.user`)** y **Usuario de Cloud Datastore (`roles/datastore.user`)**.

Cloud Build detectará automáticamente el `Dockerfile` multi-etapa, compilará la aplicación en modo `standalone` y publicará el servicio escuchando en `0.0.0.0:8080`. Al finalizar, la CLI devolverá la URL pública HTTPS del servicio.

---

## 7. Decisiones tomadas

- **Respuestas personalizadas con Gemini (`gemini-4-hydrogen`) en Vertex AI + respaldo local (`src/lib/santa.ts`):** `generarRespuesta({ nombre, ciudad, carta })` usa `@google/genai` configurado para Vertex AI (`vertexai: true`) sin API keys, autenticando mediante ADC en local y cuenta de servicio en Cloud Run, leyendo proyecto, ubicación (`global` por defecto) y modelo (`gemini-4-hydrogen` por defecto) desde variables de entorno. El `systemInstruction` indica a Santa responder cálido, ingenioso y festivo, en el mismo idioma de la carta y en máximo 3 párrafos. Si la llamada al modelo falla, usa las 5 plantillas festivas locales como respaldo automático.
- **Persistencia permanente en Cloud Firestore (`src/lib/santa.ts`):** cada carta y la respuesta de Santa se guardan en la colección `cartas` de Cloud Firestore (base `(default)` en `us-central1`), autenticando vía ADC en local y cuenta de servicio en Cloud Run. `GET /api/carta` consulta las últimas 50 cartas ordenadas por `creadaEn` descendente. Si falta `GOOGLE_CLOUD_PROJECT` o hay un fallo temporal de red, cae automáticamente al almacén en memoria como respaldo.
- **Validación en servidor y cliente:** el endpoint `POST /api/carta` valida que los tres campos existan y no estén vacíos, y limita la carta a 500 caracteres devolviendo códigos HTTP `400` descriptivos.
- **Next.js `output: "standalone"` + Dockerfile multi-etapa:** reduce significativamente el tamaño final de la imagen de contenedor y ejecuta la aplicación con un usuario sin privilegios (`nextjs`) en el puerto `8080`, siguiendo las buenas prácticas de Cloud Run.
- **Patrón de diseño oscuro invernal con nieve CSS:** se eligió un fondo nocturno oscuro para que los copos de nieve blancos contrasten con claridad, acompañado de tarjetas y postal en tonos oscuros atenuados (`#122029` y `#1E1B18`) con texto crema cálido en lugar de blanco puro para evitar deslumbramiento y fatiga visual. La nieve usa únicamente CSS (`transform`/`opacity`) con menor densidad en móvil y respeto a `prefers-reduced-motion`.

---

## 8. Pendientes

- **Moderación y seguridad adicional:** agregar sanitización/moderación de contenido antes de publicar cartas en la pestaña pública de «Cartas recientes» y limitación de tasa (*rate limiting*) en `POST /api/carta`.
