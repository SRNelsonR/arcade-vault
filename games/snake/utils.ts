import { COLS, ROWS } from "./constants";
export interface Cell {
  x: number; // columna
  y: number; // fila
}
export const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
/** Celda al azar que no esté en `occupied`; null si el tablero está lleno. */
export function randomFreeCell(occupied: readonly Cell[]): Cell | null {
  const free: Cell[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = { x, y };
      if (!occupied.some((other) => sameCell(other, cell))) free.push(cell);
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? null;
}
