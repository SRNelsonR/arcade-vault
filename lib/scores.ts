import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";

export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string;
}

export interface SavedScore {
  game: string;
  score: number;
  name: string;
  at: number;
}

const PLAYERS = [
  "PX_KAI",
  "NEONFOX",
  "Z3R0COOL",
  "M00NRYU",
  "VAULT_07",
  "GLITCHA",
  "ATARI_KID",
  "CYBER_LU",
  "MAGENTA88",
  "SCANLINE",
  "BIT_LORD",
  "ARKADYA",
  "DROID_X",
  "RGB_QUEEN",
  "PIXEL_DAD",
  "RETROVIRA",
  "VECTORX",
  "JOY_STK",
];

// Determinista: mismo seed => mismas filas en servidor y cliente.
export function seededScores(seed: number, count = 12): ScoreRow[] {
  let s = seed;
  const rand = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const used = new Set<string>();
  const rows: ScoreRow[] = [];
  for (let i = 0; i < count; i++) {
    let name: string;
    do {
      name = PLAYERS[Math.floor(rand() * PLAYERS.length)];
    } while (used.has(name) && used.size < PLAYERS.length);
    used.add(name);
    const base = Math.floor(50000 + rand() * 250000);
    const score = base - i * Math.floor(2000 + rand() * 4000);
    const day = String(1 + Math.floor(rand() * 28)).padStart(2, "0");
    const mon = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
    rows.push({
      rank: i + 1,
      name,
      score: Math.max(score, 1000),
      date: `${day}/${mon}/2026`,
    });
  }
  return rows
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export function formatDate(ms: number): string {
  const d = new Date(ms);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

// Mezcla filas mock con los puntajes guardados de un juego, ordena por score desc y reasigna rank.
export function mergeScores(
  mock: ScoreRow[],
  saved: SavedScore[],
  gameId: string,
): ScoreRow[] {
  const mine: ScoreRow[] = saved
    .filter((s) => s.game === gameId)
    .map((s) => ({
      rank: 0,
      name: s.name,
      score: s.score,
      date: formatDate(s.at),
    }));
  return [...mock, ...mine]
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, rank: i + 1 }));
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
