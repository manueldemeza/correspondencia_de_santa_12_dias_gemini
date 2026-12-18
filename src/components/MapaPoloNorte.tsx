"use client";

import { useMemo } from "react";
import type { CartaRegistro } from "@/lib/santa";

interface MapaPoloNorteProps {
  cartas: CartaRegistro[];
  ciudadActiva?: string;
  nombreActivo?: string;
}

interface Coord {
  lat: number;
  lon: number;
}

const POLO_NORTE_X = 400;
const POLO_NORTE_Y = 30;

// Diccionario de coordenadas (lat, lon) para ubicar ciudades en el mapa mundial
const COORDENADAS_CIUDADES: Record<string, Coord> = {
  // México
  "ciudad de mexico": { lat: 19.43, lon: -99.13 },
  cdmx: { lat: 19.43, lon: -99.13 },
  mexico: { lat: 19.43, lon: -99.13 },
  guadalajara: { lat: 20.67, lon: -103.35 },
  monterrey: { lat: 25.69, lon: -100.32 },
  oaxaca: { lat: 17.07, lon: -96.73 },
  puebla: { lat: 19.04, lon: -98.21 },
  merida: { lat: 20.97, lon: -89.59 },
  cancun: { lat: 21.16, lon: -86.85 },
  tijuana: { lat: 32.51, lon: -117.04 },
  veracruz: { lat: 19.17, lon: -96.13 },
  queretaro: { lat: 20.59, lon: -100.39 },
  leon: { lat: 21.12, lon: -101.68 },
  chihuahua: { lat: 28.63, lon: -106.09 },
  toluca: { lat: 19.29, lon: -99.66 },
  morelia: { lat: 19.7, lon: -101.19 },
  acapulco: { lat: 16.85, lon: -99.82 },
  iguala: { lat: 18.34, lon: -99.54 },
  chilpancingo: { lat: 17.55, lon: -99.5 },
  taxco: { lat: 18.56, lon: -99.6 },
  guerrero: { lat: 17.55, lon: -99.5 },
  culiacan: { lat: 24.81, lon: -107.39 },
  hermosillo: { lat: 29.07, lon: -110.96 },
  saltillo: { lat: 25.42, lon: -101.0 },
  aguascalientes: { lat: 21.88, lon: -102.29 },
  "san luis potosi": { lat: 22.15, lon: -100.98 },
  villahermosa: { lat: 17.99, lon: -92.93 },
  tuxtla: { lat: 16.75, lon: -93.12 },
  xalapa: { lat: 19.54, lon: -96.91 },
  cuernavaca: { lat: 18.92, lon: -99.22 },
  pachuca: { lat: 20.1, lon: -98.76 },
  durango: { lat: 24.02, lon: -104.66 },
  mazatlan: { lat: 23.25, lon: -106.41 },
  mexicali: { lat: 32.62, lon: -115.45 },
  // Latinoamérica
  bogota: { lat: 4.71, lon: -74.07 },
  medellin: { lat: 6.24, lon: -75.58 },
  cali: { lat: 3.45, lon: -76.53 },
  colombia: { lat: 4.71, lon: -74.07 },
  lima: { lat: -12.05, lon: -77.04 },
  peru: { lat: -12.05, lon: -77.04 },
  "buenos aires": { lat: -34.6, lon: -58.38 },
  cordoba: { lat: -31.42, lon: -64.18 },
  argentina: { lat: -34.6, lon: -58.38 },
  santiago: { lat: -33.45, lon: -70.67 },
  chile: { lat: -33.45, lon: -70.67 },
  quito: { lat: -0.18, lon: -78.47 },
  guayaquil: { lat: -2.17, lon: -79.92 },
  ecuador: { lat: -0.18, lon: -78.47 },
  caracas: { lat: 10.48, lon: -66.9 },
  venezuela: { lat: 10.48, lon: -66.9 },
  montevideo: { lat: -34.9, lon: -56.16 },
  uruguay: { lat: -34.9, lon: -56.16 },
  asuncion: { lat: -25.26, lon: -57.58 },
  "la paz": { lat: -16.5, lon: -68.15 },
  bolivia: { lat: -16.5, lon: -68.15 },
  guatemala: { lat: 14.63, lon: -90.51 },
  "san jose": { lat: 9.93, lon: -84.09 },
  "costa rica": { lat: 9.93, lon: -84.09 },
  panama: { lat: 8.98, lon: -79.52 },
  "santo domingo": { lat: 18.49, lon: -69.93 },
  "san salvador": { lat: 13.69, lon: -89.22 },
  tegucigalpa: { lat: 14.07, lon: -87.19 },
  managua: { lat: 12.11, lon: -86.24 },
  habana: { lat: 23.11, lon: -82.37 },
  "san juan": { lat: 18.47, lon: -66.11 },
  "sao paulo": { lat: -23.55, lon: -46.63 },
  "rio de janeiro": { lat: -22.91, lon: -43.17 },
  brasil: { lat: -15.79, lon: -47.88 },
  // Norteamérica
  "nueva york": { lat: 40.71, lon: -74.01 },
  "new york": { lat: 40.71, lon: -74.01 },
  "los angeles": { lat: 34.05, lon: -118.24 },
  chicago: { lat: 41.88, lon: -87.63 },
  miami: { lat: 25.76, lon: -80.19 },
  houston: { lat: 29.76, lon: -95.37 },
  dallas: { lat: 32.78, lon: -96.8 },
  "san francisco": { lat: 37.77, lon: -122.42 },
  seattle: { lat: 47.61, lon: -122.33 },
  toronto: { lat: 43.65, lon: -79.38 },
  montreal: { lat: 45.5, lon: -73.57 },
  vancouver: { lat: 49.28, lon: -123.12 },
  canada: { lat: 45.42, lon: -75.7 },
  // Europa
  madrid: { lat: 40.42, lon: -3.7 },
  barcelona: { lat: 41.39, lon: 2.17 },
  sevilla: { lat: 37.39, lon: -5.98 },
  valencia: { lat: 39.47, lon: -0.38 },
  espana: { lat: 40.42, lon: -3.7 },
  paris: { lat: 48.86, lon: 2.35 },
  francia: { lat: 48.86, lon: 2.35 },
  londres: { lat: 51.51, lon: -0.13 },
  london: { lat: 51.51, lon: -0.13 },
  roma: { lat: 41.9, lon: 12.5 },
  italia: { lat: 41.9, lon: 12.5 },
  berlin: { lat: 52.52, lon: 13.4 },
  alemania: { lat: 52.52, lon: 13.4 },
  lisboa: { lat: 38.72, lon: -9.14 },
  amsterdam: { lat: 52.37, lon: 4.9 },
  estocolmo: { lat: 59.33, lon: 18.07 },
  oslo: { lat: 59.91, lon: 10.75 },
  helsinki: { lat: 60.17, lon: 24.94 },
  // Asia / Oceanía / África
  shanghai: { lat: 31.23, lon: 121.47 },
  pekin: { lat: 39.9, lon: 116.4 },
  beijing: { lat: 39.9, lon: 116.4 },
  "hong kong": { lat: 22.32, lon: 114.17 },
  china: { lat: 35.86, lon: 104.19 },
  tokio: { lat: 35.68, lon: 139.69 },
  tokyo: { lat: 35.68, lon: 139.69 },
  japon: { lat: 35.68, lon: 139.69 },
  seul: { lat: 37.57, lon: 126.98 },
  seoul: { lat: 37.57, lon: 126.98 },
  sidney: { lat: -33.87, lon: 151.21 },
  sydney: { lat: -33.87, lon: 151.21 },
  australia: { lat: -33.87, lon: 151.21 },
  dubai: { lat: 25.2, lon: 55.27 },
  cairo: { lat: 30.04, lon: 31.24 },
  "ciudad del cabo": { lat: -33.92, lon: 18.42 },
};

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function obtenerCoordenadasDiccionario(ciudad: string): Coord | null {
  const norm = normalizarTexto(ciudad);

  if (COORDENADAS_CIUDADES[norm]) {
    return COORDENADAS_CIUDADES[norm];
  }

  // Búsqueda parcial por nombre de ciudad o país (ej. "Iguala, México")
  for (const [clave, coord] of Object.entries(COORDENADAS_CIUDADES)) {
    if (norm.includes(clave) || clave.includes(norm)) {
      return coord;
    }
  }

  return null;
}

function proyectarPunto(coord: Coord): { x: number; y: number } {
  // Proyección equirectangular ajustada al viewBox 800x360
  const x = ((coord.lon + 180) / 360) * 760 + 20;
  const y = ((90 - coord.lat) / 180) * 310 + 28;
  return { x, y };
}

interface PuntoMapa {
  ciudad: string;
  x: number;
  y: number;
  cantidad: number;
  destacada: boolean;
}

export default function MapaPoloNorte({
  cartas,
  ciudadActiva,
  nombreActivo,
}: MapaPoloNorteProps) {
  const { puntos, origenes } = useMemo(() => {
    const mapaCiudades = new Map<
      string,
      { ciudad: string; cantidad: number; coord: Coord | null }
    >();

    for (const item of cartas) {
      const clave = normalizarTexto(item.ciudad);
      if (!clave) continue;

      const coordItem: Coord | null =
        typeof item.lat === "number" && typeof item.lon === "number"
          ? { lat: item.lat, lon: item.lon }
          : obtenerCoordenadasDiccionario(item.ciudad);

      const existente = mapaCiudades.get(clave);
      if (existente) {
        existente.cantidad += 1;
        if (!existente.coord && coordItem) {
          existente.coord = coordItem;
        }
      } else {
        mapaCiudades.set(clave, {
          ciudad: item.ciudad.trim(),
          cantidad: 1,
          coord: coordItem,
        });
      }
    }

    const claveActiva = ciudadActiva ? normalizarTexto(ciudadActiva) : "";
    if (claveActiva && !mapaCiudades.has(claveActiva)) {
      mapaCiudades.set(claveActiva, {
        ciudad: ciudadActiva!.trim(),
        cantidad: 1,
        coord: obtenerCoordenadasDiccionario(ciudadActiva!),
      });
    }

    const origenesLista = Array.from(mapaCiudades.entries()).map(
      ([clave, info]) => ({
        ciudad: info.ciudad,
        cantidad: info.cantidad,
        destacada: Boolean(claveActiva && clave === claveActiva),
        coord: info.coord,
      })
    );

    const puntosMapa: PuntoMapa[] = origenesLista
      .filter((item): item is typeof item & { coord: Coord } =>
        Boolean(item.coord)
      )
      .map((item) => {
        const { x, y } = proyectarPunto(item.coord);
        return {
          ciudad: item.ciudad,
          x,
          y,
          cantidad: item.cantidad,
          destacada: item.destacada,
        };
      });

    return { puntos: puntosMapa, origenes: origenesLista };
  }, [cartas, ciudadActiva]);

  return (
    <section
      aria-label="Mapa mágico mundial de cartas hacia el Polo Norte"
      className="rounded-2xl border border-[#d4a24c]/30 bg-gradient-to-b from-[#1e1816]/95 to-[#151214]/95 p-4 shadow-xl shadow-black/45 backdrop-blur-xs sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#e6be70]">
            ✦ Mapa Mágico del Polo Norte
          </p>
          <h2 className="font-serif text-lg font-bold text-[#f7ebd9] sm:text-xl">
            {ciudadActiva && nombreActivo
              ? `El viaje de la carta de ${nombreActivo} desde ${ciudadActiva}`
              : "El viaje de las cartas por el mundo"}
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full border border-[#d4a24c]/35 bg-[#261d19] px-3 py-1 font-semibold text-[#f3d494]">
            {origenes.length}{" "}
            {origenes.length === 1 ? "lugar" : "lugares"}
          </span>
          <span className="rounded-full border border-[#b5484f]/40 bg-[#47161a]/75 px-3 py-1 font-semibold text-[#f9e4d4]">
            {cartas.length} {cartas.length === 1 ? "carta" : "cartas"}
          </span>
        </div>
      </div>

      {/* Atlas navideño cálido en SVG */}
      <div className="relative overflow-hidden rounded-xl border border-[#d4a24c]/30 bg-gradient-to-b from-[#1c1517] via-[#221918] to-[#171316] shadow-inner">
        <svg
          viewBox="0 0 800 360"
          className="h-auto w-full"
          role="img"
          aria-label="Mapa navideño cálido con rutas doradas desde distintas ciudades hacia el Polo Norte"
        >
          <defs>
            <radialGradient id="northPoleGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.95" />
              <stop offset="40%" stopColor="#e6be70" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#9e2a34" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="atlasVignette" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#d4a24c" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#0e0a0b" stopOpacity="0.45" />
            </radialGradient>
            <linearGradient id="routeGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#d9a452" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#fff3d6" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Resplandor cálido de atlas antiguo */}
          <rect x="0" y="0" width="800" height="360" fill="url(#atlasVignette)" />

          {/* Estrellitas cálidas de fondo en lugar de cuadrícula militar */}
          <g fill="#f5dca4">
            <circle cx="64" cy="48" r="1.2" opacity="0.5" />
            <circle cx="152" cy="36" r="1" opacity="0.4" />
            <circle cx="315" cy="140" r="1.3" opacity="0.35" />
            <circle cx="332" cy="240" r="1.1" opacity="0.35" />
            <circle cx="515" cy="245" r="1.2" opacity="0.4" />
            <circle cx="628" cy="48" r="1.1" opacity="0.45" />
            <circle cx="742" cy="76" r="1.4" opacity="0.5" />
            <circle cx="110" cy="285" r="1.2" opacity="0.35" />
            <circle cx="545" cy="312" r="1" opacity="0.35" />
          </g>

          {/* Siluetas de continentes en tono pergamino-sepia cálido con borde dorado */}
          <g
            fill="#3a2c24"
            fillOpacity="0.92"
            stroke="#c9922e"
            strokeOpacity="0.38"
            strokeWidth="1.1"
          >
            {/* Norteamérica y Centroamérica */}
            <path d="M82 72 L135 62 L215 68 L258 92 L246 118 L218 134 L196 164 L208 178 L224 186 L216 196 L192 184 L174 166 L154 148 L128 132 L112 108 L86 96 Z" />
            {/* Groenlandia */}
            <path d="M276 48 L322 44 L334 66 L308 82 L282 74 Z" />
            {/* Sudamérica */}
            <path d="M226 196 L262 198 L292 222 L284 256 L264 290 L246 318 L234 314 L232 274 L220 242 L216 214 Z" />
            {/* Europa */}
            <path d="M366 86 L402 74 L446 72 L462 92 L450 112 L426 118 L402 122 L378 120 L368 104 Z" />
            {/* África */}
            <path d="M372 132 L424 128 L466 144 L486 176 L472 226 L446 274 L424 278 L412 240 L402 206 L372 182 L364 156 Z" />
            {/* Asia */}
            <path d="M462 72 L552 62 L646 72 L688 94 L672 126 L640 156 L608 176 L576 166 L552 180 L526 162 L492 152 L468 132 L456 104 Z" />
            {/* Japón / Islas del Pacífico */}
            <path d="M686 116 L698 124 L692 142 L682 138 Z" />
            {/* Indonesia */}
            <path d="M598 196 L642 198 L658 208 L616 210 Z" />
            {/* Oceanía / Australia */}
            <path d="M644 234 L702 232 L724 258 L712 288 L668 292 L642 272 Z" />
            {/* Nueva Zelanda */}
            <path d="M744 290 L756 298 L748 312 L738 306 Z" />
          </g>

          {/* Resplandor cálido y estrella del Polo Norte */}
          <circle cx={POLO_NORTE_X} cy={POLO_NORTE_Y} r="32" fill="url(#northPoleGlow)" />
          <circle cx={POLO_NORTE_X} cy={POLO_NORTE_Y} r="5" fill="#fff6df" />
          <text
            x={POLO_NORTE_X}
            y={POLO_NORTE_Y - 12}
            textAnchor="middle"
            fill="#f7dca0"
            fontSize="10.5"
            fontWeight="700"
            letterSpacing="1.6"
            fontFamily="Georgia, serif"
          >
            ★ POLO NORTE
          </text>

          {/* Estelas doradas y luces cálidas de cada ciudad */}
          {puntos.map((punto) => {
            const midX = (punto.x + POLO_NORTE_X) / 2;
            const midY = Math.min(punto.y, POLO_NORTE_Y) - 24;
            const d = `M ${punto.x} ${punto.y} Q ${midX} ${midY} ${POLO_NORTE_X} ${POLO_NORTE_Y}`;

            return (
              <g key={punto.ciudad}>
                <path
                  d={d}
                  fill="none"
                  stroke={punto.destacada ? "#ffe8b3" : "url(#routeGrad)"}
                  strokeWidth={punto.destacada ? 2.2 : 1.3}
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  strokeOpacity={punto.destacada ? 0.95 : 0.65}
                  className="map-flight-arc"
                />

                {/* Halo cálido de vela */}
                <circle
                  cx={punto.x}
                  cy={punto.y}
                  r={punto.destacada ? 11 : 6.5}
                  fill={punto.destacada ? "#d4554f" : "#e6be70"}
                  fillOpacity={punto.destacada ? 0.35 : 0.22}
                />

                {/* Punto luminoso cálido */}
                <circle
                  cx={punto.x}
                  cy={punto.y}
                  r={punto.destacada ? 4.8 : 3.2}
                  fill={punto.destacada ? "#f48c7a" : "#f7dca0"}
                  stroke="#fff6df"
                  strokeWidth="1.2"
                >
                  <title>
                    {punto.ciudad} ({punto.cantidad}{" "}
                    {punto.cantidad === 1 ? "carta" : "cartas"})
                  </title>
                </circle>

                {/* Etiqueta para la ciudad destacada o si hay pocas ciudades */}
                {(punto.destacada || puntos.length <= 6) && (
                  <text
                    x={punto.x}
                    y={punto.y + 15}
                    textAnchor="middle"
                    fill={punto.destacada ? "#fff4dc" : "#e6d6c3"}
                    fontSize={punto.destacada ? "11" : "9.5"}
                    fontWeight={punto.destacada ? "700" : "600"}
                  >
                    {punto.ciudad}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Lista compacta de lugares recientes */}
      {origenes.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#bfa891]">
            Cartas desde:
          </span>
          {origenes.slice(0, 10).map((punto) => (
            <span
              key={punto.ciudad}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                punto.destacada
                  ? "border border-[#f3d494]/65 bg-[#8c1d24] text-[#fdf4e7]"
                  : "border border-[#d4a24c]/30 bg-[#261d19] text-[#e6d6c3]"
              }`}
            >
              {punto.ciudad}
              {punto.cantidad > 1 ? ` (${punto.cantidad})` : ""}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-2.5 text-xs text-[#bfa891]">
          Envía la primera carta para iluminar la primera ruta hacia el Polo
          Norte.
        </p>
      )}
    </section>
  );
}
