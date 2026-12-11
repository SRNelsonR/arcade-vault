"use client"; // Los error boundaries deben ser Client Components

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      className="fade-in"
      style={{ textAlign: "center", padding: "96px 16px" }}
    >
      <div
        className="pixel neon-magenta flicker"
        style={{ fontSize: 14, marginBottom: 20 }}
      >
        ERROR DE CONEXIÓN
      </div>
      <h1
        className="pixel neon-cyan"
        style={{ fontSize: 28, marginBottom: 16 }}
      >
        EL VAULT NO RESPONDE
      </h1>
      <p style={{ color: "var(--ink-faint)", marginBottom: 32 }}>
        No se pudo cargar esta pantalla. Revisa tu conexión e inténtalo de
        nuevo.
      </p>
      <div
        style={{
          display: "flex",
          gap: 16,
          justifyContent: "center",
          flexWrap: "wrap",
        }}
      >
        <button type="button" className="btn lg" onClick={() => retry()}>
          REINTENTAR
        </button>
        <Link href="/" className="btn ghost lg">
          IR AL INICIO
        </Link>
      </div>
    </div>
  );
}
