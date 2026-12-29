// Tema provisional de SNAKE (SPEC 09): la paleta definitiva sale del paso de diseño.
export const THEME = {
  background: "#05040f",
  grid: "rgba(0,255,136,0.08)",
  snake: "#00ff88",
  head: "#b8ffdc",
  fruit: "#ff006e", // círculo de reserva si el sprite no está disponible
  text: "#e6e9ff",
  title: "#ff006e",
  victory: "#f5ff00",
  overlay: "rgba(5,4,15,0.78)",
  glow: 10, // radio del resplandor de fósforo
};
/** Resplandor del color dado. Llamar entre save() y restore(). */
export function glow(
  ctx: CanvasRenderingContext2D,
  color: string,
  blur = THEME.glow,
) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}
/** Familia pixel del vault (--pixel en globals.css), para escribir en el canvas. */
export function pixelFontFamily(canvas: HTMLCanvasElement) {
  return (
    getComputedStyle(canvas).getPropertyValue("--pixel").trim() || "monospace"
  );
}
