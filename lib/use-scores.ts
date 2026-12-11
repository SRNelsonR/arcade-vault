import { useEffect, useState } from "react";
import { fetchBestMark, fetchTopScores, type ScoreRow } from "./scores";
import { createClient } from "./supabase/client";

const LIMIT = 10;

type ScoresState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; rows: ScoreRow[]; best: ScoreRow | null };

/**
 * Top 10 de un juego (sin `gameId`, global) y, si se pasa `bestName`, la mejor
 * marca de ese nombre. Se consulta al montar y al cambiar de juego.
 */
export function useScores({
  gameId,
  bestName,
}: {
  gameId?: string;
  bestName?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([gameId ?? null, bestName ?? null, attempt]);
  const [result, setResult] = useState<{
    key: string;
    state: ScoresState;
  } | null>(null);

  useEffect(() => {
    // Una respuesta que llega tras cambiar de pestaña se descarta.
    let active = true;
    const client = createClient();

    Promise.all([
      fetchTopScores(client, { gameId, limit: LIMIT }),
      bestName ? fetchBestMark(client, { gameId, name: bestName }) : null,
    ]).then(
      ([rows, best]) => {
        if (active) setResult({ key, state: { status: "ready", rows, best } });
      },
      (error) => {
        console.error(error);
        if (active) setResult({ key, state: { status: "error" } });
      },
    );

    return () => {
      active = false;
    };
  }, [gameId, bestName, key]);

  const state: ScoresState =
    result?.key === key ? result.state : { status: "loading" };
  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
