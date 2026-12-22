import Link from "next/link";
interface PlayerHudProps {
  name: string;
  score: number;
  lives: number | null; // null = el juego no tiene vidas (se muestra "—")
  level: number;
  paused: boolean;
  onTogglePause: () => void;
  onEnd: () => void;
  exitHref: string;
}
export function PlayerHud({
  name,
  score,
  lives,
  level,
  paused,
  onTogglePause,
  onEnd,
  exitHref,
}: PlayerHudProps) {
  return (
    <div className="player-hud">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div className="hud-stat">
          <div className="l">Jugador</div>
          <div className="v" style={{ color: "var(--ink)" }}>
            {name}
          </div>
        </div>
        <div className="hud-stat">
          <div className="l">Puntuación</div>
          <div className="v">{score.toLocaleString("es-ES")}</div>
        </div>
        <div className="hud-stat lives">
          <div className="l">Vidas</div>
          <div className="v">
            {lives === null ? "—" : "♥ ".repeat(lives).trim()}
          </div>
        </div>
        <div className="hud-stat level">
          <div className="l">Nivel</div>
          <div className="v">{String(level).padStart(2, "0")}</div>
        </div>
      </div>
      <div className="hud-actions">
        <button type="button" className="btn yellow" onClick={onTogglePause}>
          {paused ? "REANUDAR" : "PAUSA"}
        </button>
        <button type="button" className="btn magenta" onClick={onEnd}>
          FIN
        </button>
        <Link href={exitHref} className="btn ghost">
          SALIR
        </Link>
      </div>
    </div>
  );
}
