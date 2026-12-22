import { PADDLE_W, W } from "./constants";
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Colisión AABB: los bordes que solo se tocan no cuentan. */
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** Mantiene la paleta dentro del ancho del canvas. */
export const clampPaddleX = (x: number) =>
  Math.max(0, Math.min(W - PADDLE_W, x));
