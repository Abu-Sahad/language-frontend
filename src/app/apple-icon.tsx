import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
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
          fontSize: 74,
          fontWeight: 800,
          letterSpacing: -3,
        }}
      >
        E45
      </div>
    ),
    size
  );
}
