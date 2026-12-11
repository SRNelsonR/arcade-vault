import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";

export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string; // dd/mm/aaaa
  gameId: string;
}

const SCORE_COLUMNS = "game_id, player_name, score, created_at";

function formatDate(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function toScoreRow(
  row: {
    game_id: string;
    player_name: string;
    score: number;
    created_at: string;
  },
  rank: number,
): ScoreRow {
  return {
    rank,
    name: row.player_name,
    score: row.score,
    date: formatDate(row.created_at),
    gameId: row.game_id,
  };
}

// Orden: score desc y, en empate, la puntuación más antigua primero.
function selectBestFirst(
  client: SupabaseClient<Database>,
  gameId: string | undefined,
) {
  const query = client
    .from("scores")
    .select(SCORE_COLUMNS)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true });
  return gameId ? query.eq("game_id", gameId) : query;
}

/** Mejores puntuaciones; sin `gameId`, las de todos los juegos. */
export async function fetchTopScores(
  client: SupabaseClient<Database>,
  { gameId, limit }: { gameId?: string; limit: number },
): Promise<ScoreRow[]> {
  const { data, error } = await selectBestFirst(client, gameId).limit(limit);
  if (error) {
    throw new Error(`No se pudieron leer las puntuaciones: ${error.message}`);
  }
  return data.map((row, i) => toScoreRow(row, i + 1));
}

/** Mejor puntuación guardada con ese nombre; su puesto es el de las puntuaciones mayores + 1. */
export async function fetchBestMark(
  client: SupabaseClient<Database>,
  { gameId, name }: { gameId?: string; name: string },
): Promise<ScoreRow | null> {
  const { data, error } = await selectBestFirst(client, gameId)
    .eq("player_name", toPlayerName(name))
    .limit(1);
  if (error) {
    throw new Error(`No se pudo leer la mejor marca: ${error.message}`);
  }
  const best = data[0];
  if (!best) return null;

  let higher = client
    .from("scores")
    .select("*", { count: "exact", head: true })
    .gt("score", best.score);
  if (gameId) higher = higher.eq("game_id", gameId);

  const { count, error: countError } = await higher;
  if (countError || count === null) {
    throw new Error(`No se pudo calcular el puesto: ${countError?.message}`);
  }
  return toScoreRow(best, count + 1);
}

// Recorta el nombre a 10 caracteres; si queda vacío se usa INVITADO.
export function toPlayerName(name: string): string {
  return name.trim().slice(0, 10).trim() || "INVITADO";
}

export async function insertScore(
  client: SupabaseClient<Database>,
  entry: { gameId: string; name: string; score: number },
): Promise<void> {
  const { error } = await client.from("scores").insert({
    game_id: entry.gameId,
    player_name: toPlayerName(entry.name),
    score: entry.score,
  });
  if (error) {
    throw new Error(`No se pudo guardar la puntuación: ${error.message}`);
  }
}
