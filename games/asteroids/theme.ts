// Paleta neón del vault (tokens de app/globals.css). El color indica el papel:
// cian = tu nave, amarillo = tus balas, magenta = amenaza, verde = bonus.
export const THEME = {
  background: "#05040f",
  ship: "#00f5ff",
  thrust: "#ffcf3a",
  bullet: "#f5ff00",
  asteroid: "#ff006e",
  powerUp: "#00ff88",
  particleRgb: "255,92,160",
  text: "#e6e9ff",
  textDim: "rgba(230,233,255,0.7)",
  title: "#ff006e",
  glow: 10, // radio del resplandor de fósforo
};

/** Resplandor del color dado. Llamar entre save() y restore(). */
export function glow(ctx: CanvasRenderingContext2D, color: string) {
  ctx.shadowColor = color;
  ctx.shadowBlur = THEME.glow;
}
