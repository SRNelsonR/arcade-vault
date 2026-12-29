// Tema de SNAKE (SPEC 09). Idea central: la serpiente es un solo tubo de neón que se
// apaga hacia la cola, y cada fruta comida se ve bajar por el cuerpo.
export const THEME = {
  background: "#05040f",
  tile: "#0a0a1c", // damero: ayuda a calcular filas y columnas
  wall: "#ff006e", // tocarlo termina la partida
  snake: "#00ff88",
  head: "#5cffb0",
  eye: "#ffffff",
  pupil: "#05040f",
  haloRgb: "255,240,200", // luz bajo la fruta, para que las oscuras no se pierdan
  fruit: "#ff006e", // círculo de reserva si el sprite no está disponible
  text: "#e6e9ff",
  title: "#ff006e",
  victory: "#f5ff00",
  overlay: "rgba(5,4,15,0.78)",
  glow: 10, // radio del resplandor de fósforo
  hudAlpha: 0.65,
  hudCoveredAlpha: 0.2, // con la serpiente o la fruta debajo
};

/** Color del cuerpo: 0 junto a la cabeza, 1 en la punta de la cola. */
export const bodyColor = (t: number) =>
  `hsl(${152 + t * 20} 100% ${50 - t * 27}%)`;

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
