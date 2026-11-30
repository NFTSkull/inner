import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f1e4d0", color: "#695537", padding: 58, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", border: "2px solid #c6b99f", borderRadius: 32, padding: "44px 54px", width: "100%", position: "relative", overflow: "hidden", background: "#faf6ed" }}>
          <div style={{ display: "flex", position: "absolute", top: -90, right: -80, width: 380, height: 380, background: "#c7d2ab", borderRadius: "50%" }} />
          <div style={{ display: "flex", position: "absolute", bottom: -145, right: -50, width: 335, height: 335, border: "2px solid #76805d", borderRadius: "50%" }} />
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 5, color: "#3a5659" }}>INNER FLOW</div>
          <div style={{ display: "flex", fontSize: 19, letterSpacing: 3, marginTop: 35, color: "#76805d" }}>UN MOMENTO PARA ESCUCHARTE</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 76, lineHeight: 1.08, letterSpacing: -3, marginTop: 18 }}>
            <span>Tu experiencia</span>
            <span style={{ color: "#76805d" }}>importa.</span>
          </div>
          <div style={{ display: "flex", fontSize: 25, marginTop: 25, maxWidth: 700, lineHeight: 1.4 }}>Tu voz nos ayuda a seguir creando experiencias significativas.</div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 20, color: "#3a5659" }}>18 preguntas · A tu propio ritmo · Respuestas privadas</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
