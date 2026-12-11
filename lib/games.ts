export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type AccentColor = "cyan" | "magenta" | "yellow" | "green";

export interface Game {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;
  color: AccentColor;
  best: number;
  plays: string;
  playable?: boolean; // true = juego real con ruta propia en /games/{id}/play
}

export const CATS = ["TODOS", "ARCADE", "PUZZLE", "SHOOTER", "VERSUS"] as const;

export function getPlayHref(game: Game): string {
  return game.playable ? `/games/${game.id}/play` : `/jugar/${game.id}`;
}
