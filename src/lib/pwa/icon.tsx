import { ImageResponse } from "next/og";

export function createGooseAppIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background:
            "linear-gradient(160deg, #FFF9EC 0%, #FCE7C8 48%, #F5C87A 100%)",
          color: "#2B2A28",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "center",
          position: "relative",
          width: "100%",
        }}
      >
        <div
          style={{
            alignItems: "center",
            background: "rgba(255,255,255,0.72)",
            border: "6px solid rgba(255,255,255,0.85)",
            borderRadius: size * 0.24,
            boxShadow: "0 24px 72px rgba(84, 60, 17, 0.18)",
            display: "flex",
            height: size * 0.68,
            justifyContent: "center",
            transform: "rotate(-4deg)",
            width: size * 0.68,
          }}
        >
          <div
            style={{
              alignItems: "center",
              color: "#7C4A0E",
              display: "flex",
              flexDirection: "column",
              gap: size * 0.03,
              justifyContent: "center",
            }}
          >
            <div
              style={{
                background: "#F59E0B",
                borderRadius: size * 0.16,
                height: size * 0.18,
                width: size * 0.26,
              }}
            />
            <div
              style={{
                display: "flex",
                fontSize: size * 0.19,
                fontWeight: 800,
                letterSpacing: size * 0.01,
              }}
            >
              GB
            </div>
            <div
              style={{
                background: "#D97706",
                borderRadius: size * 999,
                height: size * 0.05,
                width: size * 0.32,
              }}
            />
          </div>
        </div>
        <div
          style={{
            bottom: size * 0.12,
            display: "flex",
            fontFamily: "Georgia, serif",
            fontSize: size * 0.1,
            fontWeight: 700,
            letterSpacing: size * 0.01,
            opacity: 0.82,
            position: "absolute",
          }}
        >
          Goose Book
        </div>
      </div>
    ),
    {
      height: size,
      width: size,
    }
  );
}
