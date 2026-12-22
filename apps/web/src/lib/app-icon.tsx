import { ImageResponse } from "next/og";

/** The product mark of `src/app/icon.svg` as a square PNG. The ring keeps the share of the 32-unit drawing times `scale`. */
export function appIcon(size: number, { rounded = false, scale = 1 } = {}) {
  const unit = (size / 32) * scale;
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: "#1e293b",
        borderRadius: rounded ? (size * 7) / 32 : 0,
      }}
    >
      <div style={{ width: 19.5 * unit, height: 19.5 * unit, border: `${3.5 * unit}px solid #f8fafc`, borderRadius: "50%" }} />
    </div>,
    { width: size, height: size },
  );
}
