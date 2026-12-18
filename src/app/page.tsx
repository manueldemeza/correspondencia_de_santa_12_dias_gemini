"use client";

import {
  CSSProperties,
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CartaRegistro } from "@/lib/santa";
import MapaPoloNorte from "@/components/MapaPoloNorte";

const MAX_CARTA_LENGTH = 500;

interface CopoNieve {
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  soloEscritorio?: boolean;
}

const COPOS_NIEVE: CopoNieve[] = [
  { left: "3%", size: 7, duration: "14s", delay: "-2s", drift: "18px", opacity: 0.92 },
  { left: "8%", size: 5, duration: "19s", delay: "-11s", drift: "-14px", opacity: 0.72, soloEscritorio: true },
  { left: "13%", size: 8, duration: "16s", delay: "-5s", drift: "22px", opacity: 0.86 },
  { left: "19%", size: 5, duration: "22s", delay: "-14s", drift: "-18px", opacity: 0.68, soloEscritorio: true },
  { left: "24%", size: 6, duration: "15s", delay: "-7s", drift: "16px", opacity: 0.84 },
  { left: "30%", size: 4, duration: "21s", delay: "-12s", drift: "-12px", opacity: 0.65, soloEscritorio: true },
  { left: "36%", size: 8, duration: "17s", delay: "-3s", drift: "20px", opacity: 0.82 },
  { left: "42%", size: 5, duration: "23s", delay: "-16s", drift: "-16px", opacity: 0.7, soloEscritorio: true },
  { left: "48%", size: 7, duration: "14s", delay: "-6s", drift: "18px", opacity: 0.88 },
  { left: "54%", size: 5, duration: "19s", delay: "-10s", drift: "-15px", opacity: 0.72, soloEscritorio: true },
  { left: "60%", size: 9, duration: "16s", delay: "-4s", drift: "16px", opacity: 0.85 },
  { left: "66%", size: 5, duration: "21s", delay: "-15s", drift: "-20px", opacity: 0.72, soloEscritorio: true },
  { left: "72%", size: 7, duration: "15s", delay: "-8s", drift: "15px", opacity: 0.9 },
  { left: "78%", size: 6, duration: "20s", delay: "-13s", drift: "-14px", opacity: 0.78 },
  { left: "84%", size: 5, duration: "24s", delay: "-18s", drift: "12px", opacity: 0.68, soloEscritorio: true },
  { left: "89%", size: 8, duration: "17s", delay: "-9s", drift: "-18px", opacity: 0.86 },
  { left: "94%", size: 6, duration: "22s", delay: "-17s", drift: "14px", opacity: 0.76, soloEscritorio: true },
  { left: "97%", size: 7, duration: "18s", delay: "-1s", drift: "-12px", opacity: 0.88 },
  { left: "16%", size: 4, duration: "23s", delay: "-19s", drift: "14px", opacity: 0.62, soloEscritorio: true },
  { left: "51%", size: 6, duration: "18s", delay: "-13s", drift: "-16px", opacity: 0.78 },
  { left: "68%", size: 4, duration: "24s", delay: "-6s", drift: "15px", opacity: 0.64, soloEscritorio: true },
  { left: "82%", size: 7, duration: "16s", delay: "-11s", drift: "-14px", opacity: 0.84 },
];

interface SugerenciaChip {
  etiqueta: string;
  texto: string;
}

const SUGERENCIAS_RAPIDAS: SugerenciaChip[] = [
  {
    etiqueta: "Paz y salud familiar",
    texto:
      "Querido Santa, este año me he esforzado mucho y mi mayor deseo es salud, alegría y momentos muy especiales junto a mi familia.",
  },
  {
    etiqueta: "Saludo a los elfos y Rodolfo",
    texto:
      "¡Hola Santa! Gracias por toda la magia de cada diciembre. Mándale un abrazo enorme a los elfos del taller y una zanahoria extra a Rodolfo.",
  },
  {
    etiqueta: "Regalo creativo",
    texto:
      "Querido Santa, me encantaría recibir un libro de aventuras o un juego creativo para compartir risas en casa esta Navidad.",
  },
  {
    etiqueta: "Agradecimiento",
    texto:
      "Querido Santa, solo quería agradecerte por mantener viva la ilusión navideña y desearte un viaje seguro en el trineo esta Nochebuena.",
  },
];

type TabActiva = "postal" | "recientes";

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

interface CuentaRegresiva {
  titulo: string;
  subtitulo: string;
}

function calcularCuentaRegresiva(): CuentaRegresiva {
  const ahora = new Date();
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const mes = ahora.getMonth();
  const dia = ahora.getDate();

  if (mes === 11 && dia === 24) {
    return {
      titulo: "¡Hoy es Nochebuena!",
      subtitulo: "El trineo despega esta noche",
    };
  }

  if (mes === 11 && dia === 25) {
    return {
      titulo: "¡Feliz Navidad!",
      subtitulo: "El buzón sigue recibiendo cartas",
    };
  }

  let anioObjetivo = ahora.getFullYear();
  const nochebuenaEsteAnio = new Date(anioObjetivo, 11, 24);
  if (hoy > nochebuenaEsteAnio) {
    anioObjetivo += 1;
  }

  const objetivo = new Date(anioObjetivo, 11, 24);
  const diffMs = objetivo.getTime() - hoy.getTime();
  const dias = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));

  return {
    titulo:
      dias === 1
        ? "Falta 1 día para Nochebuena"
        : `Faltan ${dias} días para Nochebuena`,
    subtitulo: "Buzón abierto · Taller de los elfos",
  };
}

function separarFirmaSanta(respuesta: string): {
  cuerpo: string;
  firma: string;
} {
  const lineas = respuesta.trim().split("\n");
  const ultima = lineas[lineas.length - 1]?.trim() ?? "";

  if (ultima.toLowerCase().includes("santa claus")) {
    return {
      cuerpo: lineas.slice(0, -1).join("\n").trim(),
      firma: ultima,
    };
  }

  return {
    cuerpo: respuesta.trim(),
    firma: "Santa Claus",
  };
}

function envolverLineasCanvas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  maxWidth: number
): string[] {
  const resultado: string[] = [];
  const parrafos = texto.split("\n");

  for (const parrafo of parrafos) {
    if (!parrafo.trim()) {
      resultado.push("");
      continue;
    }

    const palabras = parrafo.split(/\s+/);
    let lineaActual = "";

    for (const palabra of palabras) {
      const prueba = lineaActual ? `${lineaActual} ${palabra}` : palabra;
      if (ctx.measureText(prueba).width > maxWidth && lineaActual) {
        resultado.push(lineaActual);
        lineaActual = palabra;
      } else {
        lineaActual = prueba;
      }
    }

    if (lineaActual) {
      resultado.push(lineaActual);
    }
  }

  return resultado;
}

function descargarPostalComoImagen(registro: CartaRegistro) {
  const width = 1200;
  const height = 820;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Fondo exterior con franjas diagonales de correo aéreo
  ctx.fillStyle = "#1e1b18";
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  const stripeColors = ["#821922", "#2b2520", "#1b4937", "#2b2520"];
  const stripeW = 22;
  for (let x = -height; x < width + height; x += stripeW) {
    const idx =
      ((Math.floor((x + height) / stripeW) % stripeColors.length) +
        stripeColors.length) %
      stripeColors.length;
    ctx.fillStyle = stripeColors[idx];
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW - height, height);
    ctx.lineTo(x - height, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Hoja interior sepia oscura cálida
  const pad = 18;
  ctx.fillStyle = "#1e1b18";
  ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2);

  // Marco interior dorado sutil
  ctx.strokeStyle = "rgba(201, 146, 46, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(pad + 18, pad + 18, width - (pad + 18) * 2, height - (pad + 18) * 2);

  // Cabecera
  ctx.fillStyle = "#d9ad5b";
  ctx.font = "bold 18px 'Segoe UI', sans-serif";
  ctx.fillText("CORREO AÉREO  •  POLO NORTE", 72, 92);

  ctx.fillStyle = "#f3e6d3";
  ctx.font = "italic 54px Georgia, serif";
  ctx.fillText("Postal Oficial de Santa", 72, 156);

  ctx.fillStyle = "#bfb2a0";
  ctx.font = "22px 'Segoe UI', sans-serif";
  ctx.fillText(`Para: ${registro.nombre}  ·  ${registro.ciudad}`, 72, 198);

  // Matasellos circular superior derecho
  ctx.save();
  ctx.translate(1055, 130);
  ctx.strokeStyle = "rgba(217, 173, 91, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f0d39a";
  ctx.textAlign = "center";
  ctx.font = "bold 13px 'Segoe UI', sans-serif";
  ctx.fillText("POLO NORTE", 0, -10);
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("24 DIC", 0, 14);
  ctx.font = "11px 'Segoe UI', sans-serif";
  ctx.fillText("CORREO REAL", 0, 30);
  ctx.restore();

  // Separador punteado
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = "rgba(201, 146, 46, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(72, 224);
  ctx.lineTo(1128, 224);
  ctx.stroke();
  ctx.restore();

  // Cuerpo de la carta
  const { cuerpo, firma } = separarFirmaSanta(registro.respuesta);
  ctx.fillStyle = "#efe2cf";
  ctx.font = "25px Georgia, serif";
  const lineas = envolverLineasCanvas(ctx, cuerpo, 1040);
  let y = 276;
  for (const linea of lineas.slice(0, 12)) {
    if (linea) {
      ctx.fillText(linea, 72, y);
    }
    y += 34;
  }

  // Firma manuscrita y sello de lacre rojo
  const sigY = Math.min(Math.max(y + 28, 635), 710);
  ctx.fillStyle = "#f0d39a";
  ctx.font = "italic bold 44px Georgia, serif";
  ctx.fillText(firma, 72, sigY);

  // Sello de lacre rojo con estrella dorada
  ctx.save();
  ctx.translate(1065, sigY - 12);
  const grad = ctx.createRadialGradient(-10, -10, 6, 0, 0, 44);
  grad.addColorStop(0, "#b82532");
  grad.addColorStop(0.7, "#7d141d");
  grad.addColorStop(1, "#4f0b11");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(240, 211, 154, 0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f0d39a";
  ctx.textAlign = "center";
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillText("★", 0, 9);
  ctx.restore();

  // Pie de la postal
  ctx.fillStyle = "rgba(191, 178, 160, 0.7)";
  ctx.font = "16px 'Segoe UI', sans-serif";
  ctx.fillText(
    "La Correspondencia de Santa · Servicio Postal del Polo Norte",
    72,
    766
  );

  const slug = registro.nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const enlace = document.createElement("a");
  enlace.download = `postal-de-santa-${slug || "navidad"}.png`;
  enlace.href = canvas.toDataURL("image/png");
  enlace.click();
}

/**
 * Reproduce un sonido realista de sello de lacre rompiéndose y papel grueso
 * rasgándose al abrir el sobre, usando Web Audio API (sin permisos ni MP3).
 */
function reproducirSonidoAbrirSobre() {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const sr = ctx.sampleRate;

    // 1. Chasquido seco del sello de lacre al desprenderse (0 - 45ms)
    const snapLen = Math.floor(sr * 0.045);
    const snapBuf = ctx.createBuffer(1, snapLen, sr);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      const env = Math.pow(1 - i / snapLen, 3.2);
      snapData[i] = (Math.random() * 2 - 1) * env;
    }

    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = snapBuf;

    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = "bandpass";
    snapFilter.frequency.setValueAtTime(2400, now);
    snapFilter.Q.setValueAtTime(1.8, now);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.32, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    snapSrc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapSrc.start(now);

    // 2. Rasgado de papel grueso con micro-vibración de fibras (35ms - 430ms)
    const ripDuration = 0.4;
    const ripLen = Math.floor(sr * ripDuration);
    const ripBuf = ctx.createBuffer(1, ripLen, sr);
    const ripData = ripBuf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < ripLen; i++) {
      const t = i / ripLen;
      // Envolvente con ataque rápido y caída natural
      const macroEnv = Math.sin(Math.pow(t, 0.7) * Math.PI);
      // Modulación irregular que imita las fibras del papel rasgándose
      const fiberFlutter =
        0.55 +
        0.45 *
          Math.abs(
            Math.sin(t * 95 + Math.sin(t * 23) * 2.5) *
              Math.cos(t * 47 + 0.8)
          );
      const white = Math.random() * 2 - 1;
      // Ligero diferenciado para textura crujiente de papel
      const crisp = white - prev * 0.65;
      prev = white;
      ripData[i] = crisp * macroEnv * fiberFlutter;
    }

    const ripSrc = ctx.createBufferSource();
    ripSrc.buffer = ripBuf;

    const ripBand = ctx.createBiquadFilter();
    ripBand.type = "bandpass";
    ripBand.frequency.setValueAtTime(1400, now + 0.035);
    ripBand.frequency.linearRampToValueAtTime(3100, now + 0.2);
    ripBand.frequency.linearRampToValueAtTime(1600, now + 0.43);
    ripBand.Q.setValueAtTime(0.85, now + 0.035);

    const ripHighpass = ctx.createBiquadFilter();
    ripHighpass.type = "highpass";
    ripHighpass.frequency.setValueAtTime(700, now + 0.035);

    const ripGain = ctx.createGain();
    ripGain.gain.setValueAtTime(0.001, now + 0.035);
    ripGain.gain.linearRampToValueAtTime(0.36, now + 0.08);
    ripGain.gain.setValueAtTime(0.32, now + 0.26);
    ripGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    ripSrc.connect(ripHighpass);
    ripHighpass.connect(ripBand);
    ripBand.connect(ripGain);
    ripGain.connect(ctx.destination);
    ripSrc.start(now + 0.035);

    // 3. Crujido suave al desdoblar la postal (330ms - 540ms)
    const foldLen = Math.floor(sr * 0.21);
    const foldBuf = ctx.createBuffer(1, foldLen, sr);
    const foldData = foldBuf.getChannelData(0);
    for (let i = 0; i < foldLen; i++) {
      const t = i / foldLen;
      const env = Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(t * 36));
      foldData[i] = (Math.random() * 2 - 1) * env;
    }

    const foldSrc = ctx.createBufferSource();
    foldSrc.buffer = foldBuf;

    const foldFilter = ctx.createBiquadFilter();
    foldFilter.type = "bandpass";
    foldFilter.frequency.setValueAtTime(950, now + 0.33);
    foldFilter.Q.setValueAtTime(0.7, now + 0.33);

    const foldGain = ctx.createGain();
    foldGain.gain.setValueAtTime(0.14, now + 0.33);
    foldGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);

    foldSrc.connect(foldFilter);
    foldFilter.connect(foldGain);
    foldGain.connect(ctx.destination);
    foldSrc.start(now + 0.33);

    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Si el navegador bloquea audio, la apertura continúa normalmente
  }
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [tabActiva, setTabActiva] = useState<TabActiva>("postal");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [postalActual, setPostalActual] = useState<CartaRegistro | null>(null);
  const [sobreAbierto, setSobreAbierto] = useState(true);
  const [cartasRecientes, setCartasRecientes] = useState<CartaRegistro[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [cuentaRegresiva, setCuentaRegresiva] =
    useState<CuentaRegresiva | null>(null);
  const [copiado, setCopiado] = useState(false);

  const [cargandoVoz, setCargandoVoz] = useState(false);
  const [reproduciendoVoz, setReproduciendoVoz] = useState(false);
  const [avisoVoz, setAvisoVoz] = useState<string | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const detenerVoz = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setReproduciendoVoz(false);
  }, []);

  useEffect(() => {
    return () => {
      detenerVoz();
      audioCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      audioCacheRef.current.clear();
    };
  }, [detenerVoz]);

  const cargarCartasRecientes = useCallback(async () => {
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaRegistro[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Silencioso al iniciar para no interrumpir la experiencia
    } finally {
      setCargandoRecientes(false);
    }
  }, []);

  useEffect(() => {
    void cargarCartasRecientes();
    setCuentaRegresiva(calcularCuentaRegresiva());
  }, [cargarCartasRecientes]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError(
        "Por favor completa tu nombre, tu ciudad y tu carta antes de enviarla al Polo Norte."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setError(
        `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const [res] = await Promise.all([
        fetch("/api/carta", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: nombreLimpio,
            ciudad: ciudadLimpia,
            carta: cartaLimpia,
          }),
        }),
        // Breve pausa para mostrar el mensaje de los elfos entregando la carta
        new Promise((resolve) => setTimeout(resolve, 750)),
      ]);

      const rawText = await res.text();
      let data: {
        respuesta?: string;
        carta?: CartaRegistro;
        error?: string;
      } = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText) as {
            respuesta?: string;
            carta?: CartaRegistro;
            error?: string;
          };
        } catch {
          console.error(
            "Respuesta no JSON desde /api/carta:",
            res.status,
            rawText.slice(0, 200)
          );
          setError(
            `El servidor devolvió una respuesta inesperada (HTTP ${res.status}). Revisa la terminal donde corre npm run dev.`
          );
          return;
        }
      }

      const respuestaTexto = data.respuesta ?? data.carta?.respuesta;

      if (!res.ok || !respuestaTexto) {
        setError(
          data.error ??
            `No pudimos entregar tu carta en este momento (HTTP ${res.status}). Intenta nuevamente.`
        );
        return;
      }

      const registroFinal: CartaRegistro = data.carta ?? {
        id: crypto.randomUUID(),
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
        respuesta: respuestaTexto,
        creadaEn: new Date().toISOString(),
      };

      setPostalActual(registroFinal);
      setSobreAbierto(false);
      setCartasRecientes((prev) => [
        registroFinal,
        ...prev.filter((item) => item.id !== registroFinal.id),
      ]);
      setCarta("");
    } catch (err) {
      console.error("Error al conectar con /api/carta:", err);
      setError(
        "No se pudo conectar con el servidor del Polo Norte. Asegúrate de que el servidor (npm run dev) siga encendido en tu terminal e inténtalo de nuevo."
      );
    } finally {
      setEnviando(false);
    }
  }

  function aplicarSugerencia(texto: string) {
    setCarta(texto.slice(0, MAX_CARTA_LENGTH));
    setError(null);
  }

  function abrirEnPostal(registro: CartaRegistro) {
    detenerVoz();
    setAvisoVoz(null);
    setPostalActual(registro);
    setSobreAbierto(true);
    setCopiado(false);
    setTabActiva("postal");
  }

  function abrirSobreSellado() {
    reproducirSonidoAbrirSobre();
    setSobreAbierto(true);
  }

  async function escucharPostal(registro: CartaRegistro) {
    if (reproduciendoVoz) {
      detenerVoz();
      return;
    }

    setAvisoVoz(null);

    const reproducirUrl = (blobUrl: string) => {
      detenerVoz();
      const audio = new Audio(blobUrl);
      audioPlayerRef.current = audio;
      audio.onended = () => {
        setReproduciendoVoz(false);
        audioPlayerRef.current = null;
      };
      audio.onerror = () => {
        setReproduciendoVoz(false);
        audioPlayerRef.current = null;
        setAvisoVoz("No se pudo reproducir el audio en este navegador.");
      };
      setReproduciendoVoz(true);
      void audio.play().catch(() => {
        setReproduciendoVoz(false);
        setAvisoVoz("Toca nuevamente el botón para permitir la reproducción.");
      });
    };

    // Si ya se generó el audio de esta postal, lo reutilizamos sin llamar a la API
    const cachedUrl = audioCacheRef.current.get(registro.id);
    if (cachedUrl) {
      reproducirUrl(cachedUrl);
      return;
    }

    setCargandoVoz(true);

    try {
      const res = await fetch("/api/voz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto: registro.respuesta }),
      });

      if (res.ok && res.headers.get("content-type")?.startsWith("audio/")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        audioCacheRef.current.set(registro.id, url);
        reproducirUrl(url);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fallbackNavegador?: boolean;
      };

      // Respaldo con voz del navegador si se alcanzó el tope de presupuesto ($2) o falló la nube
      if (
        data.fallbackNavegador &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        setAvisoVoz(
          data.error ??
            "Usando lectura del navegador mientras Santa descansa su voz."
        );
        const utter = new SpeechSynthesisUtterance(registro.respuesta);
        utter.lang = "es-MX";
        utter.rate = 0.92;
        utter.pitch = 0.85;
        utter.onend = () => setReproduciendoVoz(false);
        utter.onerror = () => setReproduciendoVoz(false);
        setReproduciendoVoz(true);
        window.speechSynthesis.speak(utter);
        return;
      }

      setAvisoVoz(
        data.error ?? "No se pudo cargar la voz de Santa en este momento."
      );
    } catch {
      setAvisoVoz("Hubo un problema al conectar con la voz de Santa.");
    } finally {
      setCargandoVoz(false);
    }
  }

  async function copiarPostal(registro: CartaRegistro) {
    const texto = `Postal Oficial de Santa (Polo Norte)\nPara: ${registro.nombre} (${registro.ciudad})\n\n${registro.respuesta}`;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  }

  function compartirEnRed(
    red: "whatsapp" | "telegram" | "facebook",
    registro: CartaRegistro
  ) {
    const urlSitio =
      typeof window !== "undefined" ? window.location.origin : "";
    const mensaje = `🎅 ¡Santa Claus me respondió desde el Polo Norte!\n\n${registro.respuesta}\n\nEscribe tu propia carta aquí: ${urlSitio}`;

    let shareUrl = "";
    if (red === "whatsapp") {
      shareUrl = `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
    } else if (red === "telegram") {
      shareUrl = `https://t.me/share/url?url=${encodeURIComponent(urlSitio)}&text=${encodeURIComponent(`🎅 ¡Santa Claus me respondió desde el Polo Norte!\n\n${registro.respuesta}`)}`;
    } else {
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(urlSitio)}&quote=${encodeURIComponent(`🎅 ¡Santa Claus respondió mi carta desde el Polo Norte! — Para ${registro.nombre} (${registro.ciudad})`)}`;
    }

    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Capa de nieve sutil en el fondo (no bloquea clics ni tapa las tarjetas) */}
      <div
        aria-hidden="true"
        className="snow-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {COPOS_NIEVE.map((copo, idx) => (
          <span
            key={idx}
            className={`snowflake ${copo.soloEscritorio ? "hidden sm:block" : ""}`}
            style={
              {
                left: copo.left,
                width: `${copo.size}px`,
                height: `${copo.size}px`,
                "--snow-duration": copo.duration,
                "--snow-delay": copo.delay,
                "--snow-drift": copo.drift,
                "--snow-opacity": copo.opacity,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Encabezado festivo en rojo terciopelo cálido de Santa con guirnalda de lucecitas */}
      <header className="santa-header relative z-10 overflow-hidden border-b border-[#e6be70]/35 text-[#fdf5e6] shadow-lg shadow-black/35">
        {/* Guirnalda minimalista de lucecitas navideñas cálidas */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex items-center justify-around border-b border-[#f0d39a]/15 bg-black/15 px-4 py-1.5"
        >
          {[
            { color: "#ffe39f", dur: "2.8s", delay: "0s" },
            { color: "#f6b29a", dur: "3.4s", delay: "-1.1s" },
            { color: "#fde8b2", dur: "3.0s", delay: "-0.5s" },
            { color: "#b6e3c6", dur: "3.6s", delay: "-1.8s" },
            { color: "#ffe39f", dur: "2.9s", delay: "-0.9s" },
            { color: "#f6b29a", dur: "3.2s", delay: "-2.1s" },
            { color: "#fde8b2", dur: "3.5s", delay: "-0.3s" },
            { color: "#b6e3c6", dur: "3.1s", delay: "-1.5s" },
            { color: "#ffe39f", dur: "2.7s", delay: "-0.7s" },
            { color: "#f6b29a", dur: "3.3s", delay: "-1.9s" },
          ].map((luz, i) => (
            <span
              key={i}
              className="fairy-light h-2 w-2 rounded-full"
              style={
                {
                  backgroundColor: luz.color,
                  boxShadow: `0 0 8px ${luz.color}`,
                  "--twinkle-dur": luz.dur,
                  "--twinkle-delay": luz.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>

        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#f0d39a]/35 bg-black/20 px-3 py-1 text-xs font-semibold tracking-wider uppercase text-[#f7dca0]">
                <span aria-hidden="true">❄</span>
                Servicio Postal del Polo Norte
              </p>
              <h1 className="font-serif text-2xl font-bold tracking-tight text-[#fff6e6] sm:text-3xl lg:text-4xl">
                La Correspondencia de Santa
              </h1>
              <p className="max-w-xl text-sm text-[#f5e1c8] sm:text-base">
                Escribe tus deseos navideños y recibe al instante una postal
                cálida firmada por Santa Claus.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#f0d39a]/35 bg-[#3d0e12]/55 px-4 py-3 text-sm shadow-inner backdrop-blur-xs">
              <span className="text-2xl" aria-hidden="true">
                📮
              </span>
              <div>
                <p className="font-semibold text-[#fff3d6]">
                  {cuentaRegresiva
                    ? cuentaRegresiva.titulo
                    : "Buzón abierto"}
                </p>
                <p className="text-xs text-[#f0d9bc]">
                  {cuentaRegresiva
                    ? cuentaRegresiva.subtitulo
                    : "Envío directo al taller de los elfos"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
          {/* PANEL IZQUIERDO: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="rounded-2xl border border-[#c9922e]/25 bg-[#122029]/95 p-5 shadow-xl shadow-black/45 backdrop-blur-xs sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-3 border-b border-[#c9922e]/20 pb-4">
              <div>
                <h2
                  id="titulo-formulario"
                  className="font-serif text-xl font-bold text-[#f3e6d3] sm:text-2xl"
                >
                  Escribe tu carta
                </h2>
                <p className="mt-1 text-sm text-[#bfb2a0]">
                  Cuéntale a Santa quién eres, desde dónde escribes y tus deseos
                  para esta Navidad.
                </p>
              </div>
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#c9922e]/30 bg-[#1a2c38] text-xl"
                aria-hidden="true"
              >
                ✉️
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="nombre"
                    className="mb-1.5 block text-sm font-semibold text-[#ede0cd]"
                  >
                    Tu nombre
                  </label>
                  <input
                    id="nombre"
                    name="nombre"
                    type="text"
                    autoComplete="given-name"
                    required
                    maxLength={80}
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Sofía García"
                    className="w-full rounded-xl border border-[#c9922e]/25 bg-[#0c161d] px-3.5 py-2.5 text-base text-[#f3e6d3] placeholder:text-[#7f909b] focus:border-[#d4a24c] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ciudad"
                    className="mb-1.5 block text-sm font-semibold text-[#ede0cd]"
                  >
                    Tu ciudad y país
                  </label>
                  <input
                    id="ciudad"
                    name="ciudad"
                    type="text"
                    autoComplete="address-level2"
                    required
                    maxLength={80}
                    value={ciudad}
                    onChange={(e) => setCiudad(e.target.value)}
                    placeholder="Ej. Iguala, México"
                    className="w-full rounded-xl border border-[#c9922e]/25 bg-[#0c161d] px-3.5 py-2.5 text-base text-[#f3e6d3] placeholder:text-[#7f909b] focus:border-[#d4a24c] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/30"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#ede0cd]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-medium ${
                      caracteresRestantes <= 40
                        ? "text-[#f29999]"
                        : "text-[#d4b686]"
                    }`}
                    aria-live="polite"
                  >
                    {carta.length} / {MAX_CARTA_LENGTH}
                  </span>
                </div>

                <textarea
                  id="carta"
                  name="carta"
                  rows={5}
                  required
                  maxLength={MAX_CARTA_LENGTH}
                  value={carta}
                  onChange={(e) => setCarta(e.target.value)}
                  placeholder="Querido Santa, este año me gustaría pedirte..."
                  className="w-full resize-y rounded-xl border border-[#c9922e]/25 bg-[#0c161d] px-3.5 py-3 text-base leading-relaxed text-[#f3e6d3] placeholder:text-[#7f909b] focus:border-[#d4a24c] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/30"
                />
              </div>

              {/* Chips de sugerencias rápidas */}
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide uppercase text-[#d4b686]">
                  Sugerencias rápidas para tu carta:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((chip) => (
                    <button
                      key={chip.etiqueta}
                      type="button"
                      onClick={() => aplicarSugerencia(chip.texto)}
                      className="rounded-full border border-[#2d6952]/55 bg-[#15352a] px-3 py-1.5 text-xs font-medium text-[#d8ece2] transition-colors hover:border-[#d4a24c]/60 hover:bg-[#1e4a3b] hover:text-[#fdf6e7] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/40"
                    >
                      + {chip.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#a8323c]/60 bg-[#3a1218] px-4 py-3 text-sm font-medium text-[#f8d2d6]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#d4a24c]/35 bg-[#8f1c25] px-5 py-3 text-base font-semibold text-[#fdf4e7] shadow-md transition-colors hover:bg-[#a6222c] focus:outline-none focus:ring-2 focus:ring-[#d4a24c] focus:ring-offset-2 focus:ring-offset-[#122029] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {enviando ? (
                  <>
                    <span
                      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#f3e6d3] border-t-transparent"
                      aria-hidden="true"
                    />
                    Enviando al Polo Norte...
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">🛷</span>
                    Enviar carta al Polo Norte
                  </>
                )}
              </button>
            </form>
          </section>

          {/* PANEL DERECHO: Buzón postal navideño */}
          <section
            aria-label="Buzón postal navideño"
            className="rounded-2xl border border-[#c9922e]/25 bg-[#122029]/95 p-5 shadow-xl shadow-black/45 backdrop-blur-xs sm:p-7"
          >
            {/* Pestañas */}
            <div
              role="tablist"
              aria-label="Vistas del buzón"
              className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-[#c9922e]/20 bg-[#0b151c] p-1.5"
            >
              <button
                id="tab-postal"
                role="tab"
                type="button"
                aria-selected={tabActiva === "postal"}
                aria-controls="panel-postal"
                onClick={() => setTabActiva("postal")}
                className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/40 ${
                  tabActiva === "postal"
                    ? "bg-[#8f1c25] text-[#fdf4e7] shadow-xs"
                    : "text-[#c4b7a6] hover:bg-white/5 hover:text-[#f3e6d3]"
                }`}
              >
                Postal de Santa
              </button>

              <button
                id="tab-recientes"
                role="tab"
                type="button"
                aria-selected={tabActiva === "recientes"}
                aria-controls="panel-recientes"
                onClick={() => setTabActiva("recientes")}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/40 ${
                  tabActiva === "recientes"
                    ? "bg-[#1a4736] text-[#fdf4e7] shadow-xs"
                    : "text-[#c4b7a6] hover:bg-white/5 hover:text-[#f3e6d3]"
                }`}
              >
                <span>Cartas recientes</span>
                <span
                  className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-bold ${
                    tabActiva === "recientes"
                      ? "bg-white/15 text-[#fdf4e7]"
                      : "bg-white/10 text-[#d4b686]"
                  }`}
                >
                  {cartasRecientes.length}
                </span>
              </button>
            </div>

            {/* PESTAÑA 1: Postal de Santa */}
            {tabActiva === "postal" && (
              <div
                id="panel-postal"
                role="tabpanel"
                aria-labelledby="tab-postal"
              >
                {enviando ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#c9922e]/40 bg-[#0e1a22] px-6 py-10 text-center"
                  >
                    <div
                      className="animate-float-slow mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#c9922e]/30 bg-[#1a2c38] text-3xl"
                      aria-hidden="true"
                    >
                      🧝‍♂️
                    </div>
                    <p className="font-serif text-lg font-bold text-[#f3e6d3]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-xs text-sm text-[#bfb2a0]">
                      Cruzando las nubes hacia el taller del Polo Norte para que
                      Santa la lea junto a la chimenea.
                    </p>
                  </div>
                ) : postalActual && !sobreAbierto ? (
                  /* Sobre cerrado interactivo con sello de lacre rojo */
                  <div className="postcard-reveal flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-[#c9922e]/35 bg-gradient-to-b from-[#1a1613] to-[#121c24] p-6 text-center shadow-lg shadow-black/40">
                    <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#d9ad5b]">
                      Correo Aéreo · Polo Norte
                    </p>
                    <h3 className="mt-1.5 font-script text-3xl font-bold text-[#f3e6d3] sm:text-4xl">
                      ¡Llegó una carta para {postalActual.nombre}!
                    </h3>
                    <p className="mt-1 text-xs text-[#bfb2a0]">
                      Destino: {postalActual.ciudad} · Sellada en el taller de
                      Santa
                    </p>

                    <button
                      type="button"
                      onClick={abrirSobreSellado}
                      aria-label="Tocar el sello de lacre rojo para abrir tu postal de Santa"
                      className="group relative mt-6 w-full max-w-sm overflow-hidden rounded-xl border border-[#c9922e]/45 bg-[#231d18] p-6 shadow-xl transition-transform duration-200 hover:-translate-y-1 hover:border-[#f0d39a]/75 focus:outline-none focus:ring-2 focus:ring-[#d4a24c]"
                    >
                      {/* Solapa triangular del sobre */}
                      <svg
                        viewBox="0 0 320 120"
                        className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M0 0 L160 88 L320 0 Z"
                          fill="#2e251e"
                          stroke="#c9922e"
                          strokeOpacity="0.35"
                          strokeWidth="1.5"
                        />
                      </svg>

                      {/* Sello de lacre interactivo */}
                      <div className="relative z-10 flex flex-col items-center pt-5">
                        <svg
                          viewBox="0 0 72 72"
                          className="h-18 w-18 drop-shadow-lg transition-transform duration-200 group-hover:scale-110"
                          aria-hidden="true"
                        >
                          <defs>
                            <radialGradient
                              id="sealedWaxGrad"
                              cx="35%"
                              cy="30%"
                              r="70%"
                            >
                              <stop offset="0%" stopColor="#d13240" />
                              <stop offset="65%" stopColor="#851620" />
                              <stop offset="100%" stopColor="#4f0a11" />
                            </radialGradient>
                          </defs>
                          <path
                            d="M36 5 C45 4, 54 8, 60 15 C66 22, 68 31, 66 40 C65 50, 60 59, 51 64 C42 68, 30 68, 21 63 C12 58, 6 49, 6 39 C5 29, 9 19, 17 13 C23 8, 29 6, 36 5 Z"
                            fill="url(#sealedWaxGrad)"
                          />
                          <circle
                            cx="36"
                            cy="36"
                            r="22"
                            fill="none"
                            stroke="#f0d39a"
                            strokeOpacity="0.7"
                            strokeWidth="1.5"
                          />
                          <path
                            d="M36 22 L39.2 31.4 L49 31.8 L41.2 37.8 L44 47.2 L36 41.6 L28 47.2 L30.8 37.8 L23 31.8 L32.8 31.4 Z"
                            fill="#f0d39a"
                          />
                        </svg>

                        <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#d4a24c]/45 bg-[#8f1c25] px-4 py-1.5 text-xs font-semibold text-[#fdf6e7] shadow-sm transition-colors group-hover:bg-[#a6222c]">
                          Toca el sello para abrir tu postal
                        </span>
                      </div>
                    </button>
                  </div>
                ) : postalActual ? (
                  (() => {
                    const { cuerpo, firma } = separarFirmaSanta(
                      postalActual.respuesta
                    );
                    return (
                      <article
                        key={postalActual.id}
                        className="postcard-reveal airmail-border rounded-2xl p-[4px]"
                      >
                        <div className="rounded-[13px] bg-[#1e1b18] p-5 sm:p-6">
                          {/* Cabecera de la postal con matasellos SVG */}
                          <div className="mb-4 flex items-start justify-between gap-3 border-b border-dashed border-[#c9922e]/30 pb-4">
                            <div>
                              <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#d9ad5b]">
                                Correo Aéreo • Polo Norte
                              </p>
                              <h3 className="mt-1 font-script text-3xl font-bold leading-tight text-[#f3e6d3] sm:text-4xl">
                                Postal Oficial de Santa
                              </h3>
                              <p className="mt-1 text-xs text-[#bfb2a0]">
                                Para:{" "}
                                <span className="font-semibold text-[#f3e6d3]">
                                  {postalActual.nombre}
                                </span>{" "}
                                · {postalActual.ciudad}
                              </p>
                            </div>

                            {/* Matasellos circular del Polo Norte en SVG */}
                            <svg
                              viewBox="0 0 116 88"
                              className="h-16 w-22 shrink-0 text-[#d9ad5b] sm:h-18 sm:w-24"
                              aria-label="Matasellos del Polo Norte 24 de diciembre"
                              role="img"
                            >
                              {/* Líneas onduladas de cancelación */}
                              <path
                                d="M4 26 Q 16 20, 28 26 T 52 26"
                                fill="none"
                                stroke="currentColor"
                                strokeOpacity="0.4"
                                strokeWidth="1.4"
                              />
                              <path
                                d="M4 44 Q 16 38, 28 44 T 52 44"
                                fill="none"
                                stroke="currentColor"
                                strokeOpacity="0.4"
                                strokeWidth="1.4"
                              />
                              <path
                                d="M4 62 Q 16 56, 28 62 T 52 62"
                                fill="none"
                                stroke="currentColor"
                                strokeOpacity="0.4"
                                strokeWidth="1.4"
                              />
                              {/* Sello circular */}
                              <circle
                                cx="76"
                                cy="44"
                                r="34"
                                fill="#251d17"
                                fillOpacity="0.7"
                                stroke="currentColor"
                                strokeOpacity="0.75"
                                strokeWidth="1.8"
                              />
                              <circle
                                cx="76"
                                cy="44"
                                r="27"
                                fill="none"
                                stroke="currentColor"
                                strokeOpacity="0.45"
                                strokeDasharray="3 2.5"
                                strokeWidth="1.1"
                              />
                              <text
                                x="76"
                                y="31"
                                textAnchor="middle"
                                fill="currentColor"
                                fontSize="6.8"
                                fontWeight="700"
                                letterSpacing="0.9"
                              >
                                POLO NORTE
                              </text>
                              <text
                                x="76"
                                y="49"
                                textAnchor="middle"
                                fill="#f3e6d3"
                                fontSize="12"
                                fontWeight="700"
                                fontFamily="Georgia, serif"
                              >
                                24 DIC
                              </text>
                              <text
                                x="76"
                                y="61"
                                textAnchor="middle"
                                fill="currentColor"
                                fillOpacity="0.85"
                                fontSize="5.8"
                                fontWeight="600"
                                letterSpacing="0.8"
                              >
                                CORREO REAL
                              </text>
                            </svg>
                          </div>

                          {/* Cuerpo de la respuesta de Santa */}
                          <div className="font-serif text-base leading-relaxed whitespace-pre-line text-[#efe2cf]">
                            {cuerpo}
                          </div>

                          {/* Firma manuscrita y sello de lacre rojo */}
                          <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#c9922e]/20 pt-4">
                            <div>
                              <p className="text-[11px] uppercase tracking-[0.16em] text-[#bfb2a0]">
                                Firmado en el taller nevado
                              </p>
                              <p className="font-script text-3xl font-bold text-[#f0d39a] sm:text-4xl">
                                {firma}
                              </p>
                            </div>

                            {/* Sello de lacre rojo con relieve dorado */}
                            <svg
                              viewBox="0 0 72 72"
                              className="h-14 w-14 shrink-0 drop-shadow-md sm:h-16 sm:w-16"
                              aria-label="Sello de lacre rojo de Santa Claus"
                              role="img"
                            >
                              <defs>
                                <radialGradient
                                  id="waxSealGrad"
                                  cx="35%"
                                  cy="30%"
                                  r="70%"
                                >
                                  <stop offset="0%" stopColor="#c42b38" />
                                  <stop offset="65%" stopColor="#851620" />
                                  <stop offset="100%" stopColor="#4f0a11" />
                                </radialGradient>
                              </defs>
                              {/* Forma orgánica de lacre */}
                              <path
                                d="M36 5 C45 4, 54 8, 60 15 C66 22, 68 31, 66 40 C65 50, 60 59, 51 64 C42 68, 30 68, 21 63 C12 58, 6 49, 6 39 C5 29, 9 19, 17 13 C23 8, 29 6, 36 5 Z"
                                fill="url(#waxSealGrad)"
                              />
                              <circle
                                cx="36"
                                cy="36"
                                r="22"
                                fill="none"
                                stroke="#f0d39a"
                                strokeOpacity="0.65"
                                strokeWidth="1.5"
                              />
                              <circle
                                cx="36"
                                cy="36"
                                r="18"
                                fill="none"
                                stroke="#f0d39a"
                                strokeOpacity="0.3"
                                strokeWidth="1"
                              />
                              {/* Estrella navideña en relieve */}
                              <path
                                d="M36 22 L39.2 31.4 L49 31.8 L41.2 37.8 L44 47.2 L36 41.6 L28 47.2 L30.8 37.8 L23 31.8 L32.8 31.4 Z"
                                fill="#f0d39a"
                                fillOpacity="0.92"
                              />
                            </svg>
                          </div>

                          {/* Acciones: Escuchar voz, guardar imagen, copiar y compartir */}
                          <div className="mt-4 space-y-3 border-t border-[#c9922e]/15 pt-4">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={cargandoVoz}
                                onClick={() =>
                                  void escucharPostal(postalActual)
                                }
                                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#d4a24c]/55 bg-[#8f1c25] px-3.5 py-2 text-xs font-semibold text-[#fdf6e7] transition-colors hover:bg-[#a6222c] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/50 disabled:cursor-not-allowed disabled:opacity-70"
                              >
                                {cargandoVoz ? (
                                  <>
                                    <span
                                      className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#fdf6e7] border-t-transparent"
                                      aria-hidden="true"
                                    />
                                    Preparando voz de Santa...
                                  </>
                                ) : reproduciendoVoz ? (
                                  <>
                                    <span aria-hidden="true">⏹️</span>
                                    Detener voz
                                  </>
                                ) : (
                                  <>
                                    <span aria-hidden="true">🔊</span>
                                    Escuchar postal
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  descargarPostalComoImagen(postalActual)
                                }
                                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#2d6952]/65 bg-[#15352a] px-3.5 py-2 text-xs font-semibold text-[#e6f4ec] transition-colors hover:border-[#d4a24c]/70 hover:bg-[#1e4a3b] hover:text-[#fdf6e7] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/40"
                              >
                                <svg
                                  viewBox="0 0 20 20"
                                  fill="currentColor"
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                >
                                  <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
                                  <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
                                </svg>
                                Descargar imagen de la postal
                              </button>

                              <button
                                type="button"
                                onClick={() => void copiarPostal(postalActual)}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#c9922e]/35 bg-[#151210] px-3.5 py-2 text-xs font-semibold text-[#f0d39a] transition-colors hover:border-[#d4a24c] hover:bg-[#2a231c] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/40"
                              >
                                <span aria-hidden="true">
                                  {copiado ? "✓" : "📋"}
                                </span>
                                {copiado ? "¡Texto copiado!" : "Copiar texto"}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#bfb2a0]">
                                Compartir:
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  compartirEnRed("whatsapp", postalActual)
                                }
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#25d366]/35 bg-[#123020] px-3 py-1.5 text-xs font-semibold text-[#b8f3cc] transition-colors hover:border-[#25d366]/70 hover:bg-[#18442c] focus:outline-none focus:ring-2 focus:ring-[#25d366]/40"
                              >
                                WhatsApp
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  compartirEnRed("telegram", postalActual)
                                }
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#38bdf8]/35 bg-[#112838] px-3 py-1.5 text-xs font-semibold text-[#bae6fd] transition-colors hover:border-[#38bdf8]/70 hover:bg-[#17384e] focus:outline-none focus:ring-2 focus:ring-[#38bdf8]/40"
                              >
                                Telegram
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  compartirEnRed("facebook", postalActual)
                                }
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#60a5fa]/35 bg-[#13233b] px-3 py-1.5 text-xs font-semibold text-[#bfdbfe] transition-colors hover:border-[#60a5fa]/70 hover:bg-[#1b3254] focus:outline-none focus:ring-2 focus:ring-[#60a5fa]/40"
                              >
                                Facebook
                              </button>
                            </div>

                            {avisoVoz && (
                              <p
                                role="status"
                                className="text-[11px] font-medium text-[#f0d39a]"
                              >
                                {avisoVoz}
                              </p>
                            )}

                            <p className="text-[11px] text-[#a99b89]">
                              Tip: guarda la imagen de la postal para subirla a
                              tus estados de WhatsApp o historias.
                            </p>
                          </div>

                          {/* Referencia a la carta enviada */}
                          <div className="mt-4 rounded-xl border border-[#c9922e]/20 bg-[#151210] p-3.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#d4b686]">
                              Tu carta recibida (
                              {formatearFecha(postalActual.creadaEn)}):
                            </p>
                            <p className="mt-1 text-sm italic text-[#d2c3b0]">
                              &ldquo;{postalActual.carta}&rdquo;
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })()
                ) : (
                  <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#c9922e]/30 bg-[#0e1a22] px-6 py-10 text-center">
                    <div
                      className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#2d6952]/40 bg-[#15352a] text-3xl"
                      aria-hidden="true"
                    >
                      🎄
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#f3e6d3]">
                      Tu postal aparecerá aquí
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#bfb2a0]">
                      Completa el formulario de la izquierda y presiona{" "}
                      <strong className="text-[#f0d39a]">
                        &ldquo;Enviar carta al Polo Norte&rdquo;
                      </strong>{" "}
                      para recibir la respuesta personalizada de Santa Claus.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* PESTAÑA 2: Cartas recientes */}
            {tabActiva === "recientes" && (
              <div
                id="panel-recientes"
                role="tabpanel"
                aria-labelledby="tab-recientes"
              >
                {cargandoRecientes ? (
                  <div className="flex min-h-[340px] items-center justify-center text-sm text-[#bfb2a0]">
                    Revisando el buzón del Polo Norte...
                  </div>
                ) : cartasRecientes.length === 0 ? (
                  <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#c9922e]/30 bg-[#0e1a22] px-6 py-10 text-center">
                    <span className="mb-3 text-3xl" aria-hidden="true">
                      📬
                    </span>
                    <h3 className="font-serif text-lg font-bold text-[#f3e6d3]">
                      Aún no hay cartas en el buzón
                    </h3>
                    <p className="mt-1.5 max-w-xs text-sm text-[#bfb2a0]">
                      ¡Sé la primera persona en enviar una carta a Santa desde
                      tu ciudad!
                    </p>
                  </div>
                ) : (
                  <ul className="max-h-[520px] space-y-3.5 overflow-y-auto pr-1">
                    {cartasRecientes.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-[#c9922e]/20 bg-[#0e1a22] p-4 transition-colors hover:border-[#d4a24c]/45"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#f3e6d3]">
                              {item.nombre}
                            </p>
                            <p className="text-xs text-[#9fb0ba]">
                              {item.ciudad} · {formatearFecha(item.creadaEn)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => abrirEnPostal(item)}
                            className="rounded-lg border border-[#c9922e]/35 bg-[#192a35] px-3 py-1.5 text-xs font-semibold text-[#f0d39a] transition-colors hover:border-[#d4a24c] hover:bg-[#8f1c25] hover:text-[#fdf4e7] focus:outline-none focus:ring-2 focus:ring-[#d4a24c]/40"
                          >
                            Ver postal
                          </button>
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-[#d9ccbc]">
                          &ldquo;{item.carta}&rdquo;
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Radar Postal Mundial con rutas luminosas al Polo Norte */}
        <div className="mt-6 lg:mt-8">
          <MapaPoloNorte
            cartas={cartasRecientes}
            ciudadActiva={postalActual?.ciudad}
            nombreActivo={postalActual?.nombre}
          />
        </div>
      </main>

      <footer className="relative z-10 border-t border-amber-200/15 bg-[#071018]/90 px-4 py-4 text-center text-xs text-amber-100/80">
        La Correspondencia de Santa · Servicio Postal del Polo Norte · Una
        misión navideña encomendada por Santa a{" "}
        <span className="font-semibold text-[#f0d39a]">Manuel Demeza</span>
      </footer>
    </div>
  );
}
