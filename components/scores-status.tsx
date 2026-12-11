/** Carga, error con reintento o lista vacía de un leaderboard. */
export function ScoresStatus({
  status,
  onRetry,
}: {
  status: "loading" | "error" | "ready";
  onRetry: () => void;
}) {
  if (status === "error") {
    return (
      <div
        role="alert"
        className="scores-empty"
        style={{ color: "var(--magenta)" }}
      >
        <div style={{ marginBottom: 16 }}>
          NO SE PUDIERON CARGAR LAS PUNTUACIONES
        </div>
        <button type="button" className="btn" onClick={onRetry}>
          REINTENTAR
        </button>
      </div>
    );
  }
  return (
    <div className="scores-empty" aria-live="polite">
      {status === "loading"
        ? "CARGANDO PUNTUACIONES…"
        : "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA"}
    </div>
  );
}
