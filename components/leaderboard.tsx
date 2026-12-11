"use client";

import { ScoresStatus } from "@/components/scores-status";
import type { Game } from "@/lib/games";
import { useScores } from "@/lib/use-scores";

const TOP_CLASS = ["top1", "top2", "top3"];

export function Leaderboard({ game }: { game: Game }) {
  const scores = useScores({ gameId: game.id });
  const rows = scores.status === "ready" ? scores.rows : [];

  return (
    <div className="leaderboard">
      <h3>MEJORES PUNTUACIONES</h3>
      {rows.length === 0 && (
        <ScoresStatus status={scores.status} onRetry={scores.retry} />
      )}
      {rows.map((r, i) => (
        <div
          key={r.rank}
          className={"lb-row" + (i < 3 ? " " + TOP_CLASS[i] : "")}
        >
          <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
          <div className="pl">
            {r.name}
            <div
              style={{
                fontSize: 10,
                color: "var(--ink-faint)",
                letterSpacing: "0.1em",
              }}
            >
              {r.date}
            </div>
          </div>
          <div className="sc">{r.score.toLocaleString("es-ES")}</div>
        </div>
      ))}
    </div>
  );
}
