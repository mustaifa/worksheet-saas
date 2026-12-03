import { ImageResponse } from "next/og";

// Social-share image for /bloom (WhatsApp, X, Facebook…). English only: the
// default image font has no Arabic letters.
export const alt = "Aethel Bloom — calm, step-by-step picture routines for home practice";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STEPS = ["Pick up toothbrush", "Add toothpaste", "Brush teeth", "Rinse"];
const COLORS = ["#f59e0b", "#0ea5e9", "#ec4899", "#10b981"];

export default function BloomOgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f0fdf4", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", color: "#047857", fontSize: 34, fontWeight: 700 }}>
          Aethel Bloom
          <span style={{ color: "#64748b", fontSize: 26, fontWeight: 400, marginLeft: 16 }}>by Aethel Systems</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ color: "#0f172a", fontSize: 66, fontWeight: 800, lineHeight: 1.1 }}>Everyday routines,</div>
          <div style={{ color: "#0f172a", fontSize: 66, fontWeight: 800, lineHeight: 1.1 }}>one small step at a time</div>
          <div style={{ color: "#475569", fontSize: 30, marginTop: 24 }}>Picture guides with your own photos and voice · English & Arabic</div>
        </div>
        <div style={{ display: "flex" }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ display: "flex", alignItems: "center", background: "white", border: "3px solid #1e293b", borderRadius: 18, padding: "14px 22px", marginRight: 18, fontSize: 24, color: "#0f172a" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 20, background: COLORS[i], color: "white", fontWeight: 800, marginRight: 12 }}>{i + 1}</div>
              {s}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
