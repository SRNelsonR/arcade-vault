// Tema provisional con los tokens de app/globals.css. La versión definitiva se
// diseña en el paso 7 del SPEC 08.
import type { BlockColor } from "./levels";
const blocks: Record<BlockColor, string> = {
  red: "#ff3b3b",
  yellow: "#f5ff00",
  cyan: "#00f5ff",
  magenta: "#c43bff",
  hotpink: "#ff006e",
  green: "#00ff88",
  gray: "#9aa3c7",
};
export const THEME = {
  background: "#05040f",
  blocks,
  paddle: "#00f5ff",
  ball: "#f5ff00",
  text: "#e6e9ff",
  title: "#ff006e",
  overlay: "rgba(5,4,15,0.7)",
  glow: 10, // radio del resplandor de fósforo
};
/** Resplandor del color dado. Llamar entre save() y restore(). */
export function glow(ctx: CanvasRenderingContext2D, color: string) {
  ctx.shadowColor = color;
  ctx.shadowBlur = THEME.glow;
}
