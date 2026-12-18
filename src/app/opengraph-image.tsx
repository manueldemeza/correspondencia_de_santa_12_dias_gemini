import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt = "La Correspondencia de Santa — Servicio Postal del Polo Norte";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #09131d 0%, #10252c 52%, #1d1115 100%)",
          color: "#f3e6d3",
          fontFamily: "Georgia, serif",
          position: "relative",
        }}
      >
        {/* Marco dorado exterior */}
        <div
          style={{
            position: "absolute",
            inset: "22px",
            border: "2px solid rgba(217, 173, 91, 0.45)",
            borderRadius: "24px",
            display: "flex",
          }}
        />

        {/* Cabecera */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(143, 28, 37, 0.85)",
              border: "1px solid rgba(240, 211, 154, 0.5)",
              color: "#f0d39a",
              fontSize: "20px",
              fontFamily: "sans-serif",
              fontWeight: 700,
              letterSpacing: "2px",
              textTransform: "uppercase",
            }}
          >
            ❄ SERVICIO POSTAL DEL POLO NORTE
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "110px",
              height: "110px",
              borderRadius: "999px",
              border: "3px dashed rgba(217, 173, 91, 0.7)",
              background: "rgba(125, 20, 29, 0.9)",
              color: "#f0d39a",
              fontFamily: "sans-serif",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 700 }}>POLO NORTE</div>
            <div style={{ fontSize: "24px", fontWeight: 800, color: "#fdf6e7" }}>
              24 DIC
            </div>
          </div>
        </div>

        {/* Centro */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "920px",
          }}
        >
          <div
            style={{
              fontSize: "74px",
              fontWeight: 700,
              lineHeight: 1.08,
              color: "#fdf6e7",
            }}
          >
            La Correspondencia de Santa
          </div>
          <div
            style={{
              fontSize: "30px",
              lineHeight: 1.4,
              color: "#d9ccbc",
              fontFamily: "sans-serif",
            }}
          >
            Envía tu carta al Polo Norte y abre tu postal mágica firmada por
            Santa Claus.
          </div>
        </div>

        {/* Pie */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(217, 173, 91, 0.3)",
            paddingTop: "22px",
            fontFamily: "sans-serif",
            fontSize: "20px",
            color: "#d4b686",
          }}
        >
          <div>Buzón navideño abierto · Respuesta personalizada al instante</div>
          <div style={{ color: "#f0d39a", fontWeight: 700 }}>
            Taller de Santa × Manuel Demeza
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
