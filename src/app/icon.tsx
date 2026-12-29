import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** The app's icon: the yellow page flag of the logo with "45" in ink (also used by the install manifest). */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffc93c", color: "#151936", fontSize: 290, fontWeight: 800, letterSpacing: -12, borderRadius: 96 }}>
        45
      </div>
    ),
    size
  );
}
