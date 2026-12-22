// Constantes portadas de references/started-games/03-tetris/game.js (mismos valores).
export const COLS = 10;
export const ROWS = 20;
export const BLOCK = 30;
/** Resolución lógica del canvas: COLS×BLOCK por ROWS×BLOCK (300×600). */
export const W = COLS * BLOCK;
export const H = ROWS * BLOCK;
export type Shape = number[][];
/**
 * Matrices de cada pieza, indexadas por tipo (1..8). El valor de cada celda es el tipo,
 * que a la vez es el índice de color. El índice 0 no se usa (0 = celda vacía).
 * Tipos: 1 I, 2 O, 3 T, 4 S, 5 Z, 6 J, 7 L, 8 N (tuerca).
 */
export const PIECES: readonly (Shape | null)[] = [
  null,
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], // I
  [
    [2, 2],
    [2, 2],
  ], // O
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ], // T
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ], // S
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ], // Z
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ], // J
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ], // L
  [
    [8, 8, 8],
    [8, 0, 8],
    [8, 8, 8],
  ], // N (tuerca)
];
/** Número de tipos de pieza: el original sortea 1..8 con la misma probabilidad. */
export const PIECE_TYPES = 8;
/** Puntos por 1, 2, 3 o 4 líneas a la vez; se multiplican por el nivel. */
export const LINE_SCORES = [0, 100, 300, 500, 800] as const;
/** Desplazamientos que prueba la rotación contra una pared, en este orden. */
export const KICKS = [0, -1, 1, -2, 2] as const;
export const LINES_PER_LEVEL = 10;
/** Intervalo de caída: max(MIN, BASE − (nivel − 1) × STEP), en ms. */
export const BASE_DROP_MS = 1000;
export const DROP_STEP_MS = 90;
export const MIN_DROP_MS = 100;
export const SOFT_DROP_POINTS = 1; // por fila
export const HARD_DROP_POINTS = 2; // por celda recorrida
export const GHOST_ALPHA = 0.2;
/** Lado de la cuadrícula de la vista previa NEXT (4×4 celdas). */
export const NEXT_GRID = 4;
