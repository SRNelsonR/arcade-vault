const GHOST_ROWS = [1, 2, 3, 4, 5];

/** Carga, error con reintento o lista vacía de un leaderboard. */
export function ScoresStatus({
  status,
  onRetry,
}: {
  status: "loading" | "error" | "ready";
  onRetry: () => void;
}) {
  if (status === "loading") {
    // Filas fantasma: anticipan la tabla de récords mientras llega.
    return (
      <div className="scores-loading" role="status">
        <span className="sr-only">CARGANDO PUNTUACIONES…</span>
        {GHOST_ROWS.map((n) => (
          <div key={n} className="ghost-row" aria-hidden="true">
            <span className="ghost-rk">#{String(n).padStart(2, "0")}</span>
            <span className="ghost-bar" />
            <span className="ghost-bar short" />
          </div>
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="scores-empty error">
        <div>NO SE PUDIERON CARGAR LAS PUNTUACIONES</div>
        <p>Revisa tu conexión y vuelve a intentarlo.</p>
        <button type="button" className="btn" onClick={onRetry}>
          REINTENTAR
        </button>
      </div>
    );
  }

  return <div className="scores-empty">SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA</div>;
}
