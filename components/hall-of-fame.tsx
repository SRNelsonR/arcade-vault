"use client";

import Link from "next/link";
import { useState } from "react";
import { ScoresStatus } from "@/components/scores-status";
import type { Game } from "@/lib/games";
import type { ScoreRow } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { useScores } from "@/lib/use-scores";

const TOP_CLASS = ["top1", "top2", "top3"];
const fmt = (n: number) => n.toLocaleString("es-ES");
const pad = (n: number) => String(n).padStart(2, "0");

function PodiumSlot({
  row,
  gameTitle,
  className,
  place,
}: {
  row?: ScoreRow;
  gameTitle?: string; // solo en GLOBAL
  className: string;
  place: string;
}) {
  return (
    <div className={"podium-slot " + className}>
      <div className="rank-num">{place}</div>
      <div className="name">{row?.name ?? "—"}</div>
      {gameTitle && <div className="game">{gameTitle}</div>}
      <div className="score">{row ? fmt(row.score) : "—"}</div>
      <div className="date">{row?.date ?? "—"}</div>
    </div>
  );
}

export function HallOfFame({ games }: { games: Game[] }) {
  const { user } = useSession();
  // Solo los juegos reales tienen puntuaciones.
  const playable = games.filter((g) => g.playable);
  const [tab, setTab] = useState<string | null>(null); // null = GLOBAL
  const game = playable.find((g) => g.id === tab);
  const isGlobal = !game;
  // En GLOBAL cada puntuación indica de qué juego es.
  const titleOf = (row?: ScoreRow | null) =>
    isGlobal && row ? (games.find((g) => g.id === row.gameId)?.title ?? row.gameId) : undefined;

  const scores = useScores({ gameId: game?.id, bestName: user?.name });
  const rows = scores.status === "ready" ? scores.rows : [];
  const best = scores.status === "ready" ? scores.best : null;

  const [first, second, third] = rows;

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs">
        <button
          type="button"
          className={"chip" + (isGlobal ? " active" : "")}
          onClick={() => setTab(null)}
        >
          GLOBAL
        </button>
        {playable.map((g) => (
          <button
            key={g.id}
            type="button"
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      <div className="podium">
        <PodiumSlot row={second} gameTitle={titleOf(second)} className="silver" place="02" />
        <div className="podium-slot gold">
          <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>
            CAMPEÓN
          </div>
          <div className="rank-num" style={{ fontSize: 36, marginTop: 4 }}>01</div>
          <div className="name">{first?.name ?? "—"}</div>
          {titleOf(first) && <div className="game">{titleOf(first)}</div>}
          <div className="score" style={{ fontSize: 20 }}>{first ? fmt(first.score) : "—"}</div>
          <div className="date">{first?.date ?? "—"}</div>
        </div>
        <PodiumSlot row={third} gameTitle={titleOf(third)} className="bronze" place="03" />
      </div>

      <div className={"hall-table" + (isGlobal ? " with-game" : "")}>
        <div className="th">
          <div>RANGO</div>
          <div>JUGADOR</div>
          {isGlobal && <div>JUEGO</div>}
          <div>PUNTUACIÓN</div>
          <div>FECHA</div>
        </div>
        {rows.length === 0 && <ScoresStatus status={scores.status} onRetry={scores.retry} />}
        {rows.map((r, i) => (
          <div
            key={r.rank}
            className={"tr" + (i < 3 ? " " + TOP_CLASS[i] : "")}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="rk">#{pad(r.rank)}</div>
            <div className="pl">{r.name}</div>
            {isGlobal && <div className="gm">{titleOf(r)}</div>}
            <div className="sc">{fmt(r.score)}</div>
            <div className="dt">{r.date}</div>
          </div>
        ))}
        {user && scores.status === "ready" && (
          <>
            <div className="tr you-label">
              ▸ TU MEJOR MARCA {game ? `EN ${game.title}` : "GLOBAL"}
            </div>
            <div className="tr you" style={{ animationDelay: `${rows.length * 50 + 50}ms` }}>
              <div className="rk" style={{ color: "var(--yellow)" }}>
                {best ? `#${pad(best.rank)}` : "—"}
              </div>
              <div className="pl" style={{ color: "var(--yellow)" }}>{user.name}</div>
              {isGlobal && <div className="gm">{titleOf(best) ?? "—"}</div>}
              <div className="sc" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                {best ? fmt(best.score) : "—"}
              </div>
              <div className="dt">{best ? best.date : "SIN MARCA AÚN"}</div>
            </div>
          </>
        )}
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/games" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
