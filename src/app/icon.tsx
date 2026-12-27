import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** App icon: "45" on the brand blue (also used by the install manifest). */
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
          background: "linear-gradient(135deg, #1e40af 0%, #2563eb 60%, #3b82f6 100%)",
          color: "white",
          fontSize: 230,
          fontWeight: 800,
          letterSpacing: -8,
          borderRadius: 112,
        }}
      >
        45
      </div>
    ),
    size
  );
}
