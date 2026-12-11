import Link from "next/link";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface SaveControls {
  name: string;
  onNameChange: (name: string) => void;
  status: SaveStatus;
  onSave: () => void;
}

interface GameOverModalProps {
  score: number;
  /** Sin él, la puntuación no se puede guardar (juegos simulados). */
  save?: SaveControls;
  onRestart: () => void;
}

export function GameOverModal({ score, save, onRestart }: GameOverModalProps) {
  return (
    <div className="modal-bd">
      <div className="modal">
        <h2>FIN DEL JUEGO</h2>
        <div className="final-label">PUNTUACIÓN FINAL</div>
        <div className="final">{score.toLocaleString("es-ES")}</div>
        {save ? (
          <SaveForm {...save} />
        ) : (
          <div className="final-label" style={{ marginTop: 18 }}>
            JUEGO SIMULADO: LA PUNTUACIÓN NO SE GUARDA
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onRestart}>
            JUGAR DE NUEVO
          </button>
          <Link href="/games" className="btn magenta">
            VOLVER AL VAULT
          </Link>
        </div>
      </div>
    </div>
  );
}

function SaveForm({ name, onNameChange, status, onSave }: SaveControls) {
  if (status === "saved") {
    return <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>;
  }

  const saving = status === "saving";
  return (
    <>
      <div className="input-row">
        <input
          value={name}
          onChange={(e) =>
            onNameChange(e.target.value.toUpperCase().slice(0, 10))
          }
          placeholder="TUS INICIALES"
          aria-label="Tus iniciales"
          disabled={saving}
        />
        <button
          type="button"
          className="btn yellow"
          onClick={onSave}
          disabled={saving}
        >
          {saving
            ? "GUARDANDO…"
            : status === "error"
              ? "REINTENTAR"
              : "GUARDAR PUNTUACIÓN"}
        </button>
      </div>
      {status === "error" && (
        <div
          role="alert"
          className="final-label"
          style={{ color: "var(--magenta)" }}
        >
          NO SE PUDO GUARDAR. REVISA TU CONEXIÓN.
        </div>
      )}
    </>
  );
}
