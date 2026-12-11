import { cacheLife, cacheTag } from "next/cache";
import type { AccentColor, Category, Game } from "@/lib/games";
import type { Tables } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

// Postgres no propaga NOT NULL a las vistas y los CHECK no generan uniones:
// aquí se convierte cada fila al tipo de la app.
function toGame(row: Tables<"games_with_best">): Game {
  return {
    id: row.id!,
    title: row.title!,
    short: row.short!,
    long: row.long!,
    cat: row.cat as Category,
    cover: row.cover!,
    color: row.color as AccentColor,
    best: row.best ?? 0,
    plays: row.plays!,
    playable: row.playable ?? false,
  };
}

/** Catálogo completo, en el orden de `sort_order`. */
export async function getGames(): Promise<Game[]> {
  "use cache";
  cacheTag("games");
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("games_with_best")
    .select("*")
    .order("sort_order");

  if (error) {
    throw new Error(`No se pudo leer el catálogo: ${error.message}`);
  }
  return data.map(toGame);
}

export async function getGame(id: string): Promise<Game | undefined> {
  const games = await getGames();
  return games.find((g) => g.id === id);
}
