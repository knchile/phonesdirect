import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Phones Direct. Quality iPhones. Direct to You.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const phone = (hex: string, right: number, top: number, rotate: string) => (
  <div style={{ position: "absolute", right, top, width: 250, height: 512, borderRadius: 48, background: hex, transform: rotate, display: "flex", border: "3px solid rgba(255,255,255,.35)" }}>
    <div style={{ position: "absolute", left: 10, top: 10, width: 224, height: 120, borderRadius: 38, background: "rgba(255,255,255,.18)", display: "flex" }}>
      {[[16, 12], [16, 64], [70, 38]].map(([l, t]) => <div key={`${l}${t}`} style={{ position: "absolute", left: l, top: t, width: 44, height: 44, borderRadius: 22, background: "#11121a", border: "4px solid #8d8f95" }} />)}
    </div>
  </div>
);
export default async function OgImage() {
  const logo = `data:image/svg+xml;base64,${await readFile(join(process.cwd(), "public/brand/logo-white.svg"), "base64")}`;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#100058", color: "#fff", padding: 80, position: "relative" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 600 }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src={logo} width={294} height={120} />
        <div style={{ fontSize: 76, lineHeight: 1.05, marginTop: 18, letterSpacing: -2 }}>Quality iPhones. Direct to You.</div>
        <div style={{ fontSize: 28, opacity: 0.75, marginTop: 26 }}>Prices in Kwacha. Airtel Money and MTN MoMo.</div>
      </div>
      {phone("#3c4d70", 290, 90, "rotate(-7deg)")}{phone("#dd7a3f", 90, 60, "rotate(5deg)")}
    </div>, size);
}
