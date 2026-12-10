import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** App icon: "E45" on the brand gradient (also used by the install manifest). */
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #2456d6 0%, #7048e8 100%)",
          color: "white",
          fontSize: 210,
          fontWeight: 800,
          letterSpacing: -8,
          borderRadius: 112,
        }}
      >
        E45
      </div>
    ),
    size
  );
}
