import { ImageResponse } from "next/og";

/**
 * Imagen Open Graph por defecto (1200×630) para páginas sin foto propia.
 * /api/og?title=...&subtitle=...
 */
export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") ?? "Bocas by Locals").slice(0, 110);
  const subtitle = (searchParams.get("subtitle") ?? "Bocas del Toro · Panamá").slice(0, 120);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(160deg, #0B3C49 0%, #13505F 60%, #1F7A5C 100%)",
          color: "#FFFFFF",
          padding: "64px 72px",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", right: 90, top: 70, width: 180, height: 180, borderRadius: 999, background: "#FF8A5B" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 700 }}>
          <div style={{ width: 54, height: 54, borderRadius: 999, background: "#38C6B4", display: "flex" }} />
          <span>
            Bocas <span style={{ color: "#BFEDE7", marginLeft: 10 }}>by Locals</span>
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
          <div style={{ fontSize: 30, marginTop: 20, color: "#F6E7C8" }}>{subtitle}</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 26, background: "#38C6B4", display: "flex" }} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
