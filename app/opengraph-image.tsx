import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { siteName } from "@/lib/site";

export const alt = "RuthyGlow, nail studio and press-on nails";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const root = process.cwd();
  const [regular, bold, photo] = await Promise.all([
    readFile(path.join(root, "app/fonts/heros-regular.otf")),
    readFile(path.join(root, "app/fonts/heros-bold.otf")),
    readFile(path.join(root, "public/images/hero-zebra.jpg")),
  ]);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#fff", padding: 28, fontFamily: "Heros" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560, padding: 24 }}>
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>{siteName}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 68, lineHeight: 1.12, letterSpacing: -2 }}>
            <span>Nail your style,</span><span>bold designs,</span><span style={{ color: "#858585" }}>perfect for you</span>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#555" }}>Book a visit or shop press-on nails</div>
        </div>
        <img alt="" src={`data:image/jpeg;base64,${photo.toString("base64")}`} width={584} height={574} style={{ objectFit: "cover", borderRadius: 24 }} />
      </div>
    ),
    { ...size, fonts: [{ name: "Heros", data: regular, weight: 400 }, { name: "Heros", data: bold, weight: 700 }] },
  );
}
