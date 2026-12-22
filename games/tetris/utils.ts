import {
  BASE_DROP_MS,
  COLS,
  DROP_STEP_MS,
  LINES_PER_LEVEL,
  MIN_DROP_MS,
  PIECE_TYPES,
  PIECES,
  ROWS,
  type Shape,
} from "./constants";
export type Board = number[][]; // ROWS × COLS; 0 = vacía, 1..8 = tipo de pieza
export interface Piece {
  type: number; // 1..8
  shape: Shape;
  x: number; // columna de la esquina superior izquierda de la matriz
  y: number; // fila de la esquina superior izquierda de la matriz
}
export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
}
/** Copia de la matriz de un tipo de pieza (nunca se muta la de PIECES). */
export function shapeOf(type: number): Shape {
  return (PIECES[type] as Shape).map((row) => [...row]);
}
/** Pieza centrada en la fila 0, con el tipo sorteado entre 1 y PIECE_TYPES. */
export function randomPiece(): Piece {
  const type = Math.floor(Math.random() * PIECE_TYPES) + 1;
  const shape = shapeOf(type);
  return {
    type,
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
    y: 0,
  };
}
/** true si la forma, colocada en (ox, oy), sale del tablero o pisa un bloque fijado. */
export function collide(
  board: Board,
  shape: Shape,
  ox: number,
  oy: number,
): boolean {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}
/** Rotación horaria: transpuesta con las filas invertidas. */
export function rotateCW(shape: Shape): Shape {
  const rows = shape.length;
  const cols = shape[0].length;
  const result: Shape = Array.from({ length: cols }, () =>
    new Array<number>(rows).fill(0),
  );
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      result[c][rows - 1 - r] = shape[r][c];
    }
  }
  return result;
}
/** Fila donde aterrizaría la pieza si cayera en vertical. */
export function ghostY(board: Board, piece: Piece): number {
  let gy = piece.y;
  while (!collide(board, piece.shape, piece.x, gy + 1)) gy++;
  return gy;
}
/** Fija las celdas de la pieza en el tablero. */
export function merge(board: Board, piece: Piece): void {
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c])
        board[piece.y + r][piece.x + c] = piece.shape[r][c];
    }
  }
}
/** Elimina las filas completas (recorriendo de abajo arriba) y devuelve cuántas fueron. */
export function clearFullRows(board: Board): number {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every((v) => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array<number>(COLS).fill(0));
      cleared++;
      r++; // la fila que bajó ocupa ahora este mismo índice
    }
  }
  return cleared;
}
export const levelFor = (lines: number) =>
  Math.floor(lines / LINES_PER_LEVEL) + 1;
export const dropIntervalFor = (level: number) =>
  Math.max(MIN_DROP_MS, BASE_DROP_MS - (level - 1) * DROP_STEP_MS);
