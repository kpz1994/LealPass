"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[LealPass] error global:", error);
  }, [error]);

  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#08060a",
          color: "#f5f3f7",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: "2rem",
        }}
      >
        <div
          style={{
            maxWidth: 480,
            width: "100%",
            textAlign: "center",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 24,
            padding: "2.5rem 2rem",
            background: "rgba(255,255,255,0.04)",
          }}
        >
          <p
            style={{
              display: "inline-block",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#fb9a38",
              border: "1px solid rgba(251,154,56,0.4)",
              borderRadius: 999,
              padding: "0.3rem 0.85rem",
            }}
          >
            LealPass
          </p>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginTop: 16 }}>
            La aplicación no pudo iniciarse
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: "rgba(245,243,247,0.65)", marginTop: 12 }}>
            Revisa la conexión a la base de datos y la variable{" "}
            <code style={{ fontFamily: "monospace", color: "#fdc071" }}>DATABASE_URL</code>. No se
            perdieron datos.
          </p>
          {error.digest && (
            <p style={{ fontFamily: "monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 12 }}>
              digest: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 24,
              borderRadius: 999,
              border: "none",
              padding: "0.85rem 1.6rem",
              fontWeight: 600,
              fontSize: 14,
              color: "#1a0f02",
              background: "linear-gradient(120deg, #fbbf24, #f97316 60%, #ea580c)",
              cursor: "pointer",
            }}
          >
            Reintentar
          </button>
        </div>
      </body>
    </html>
  );
}
