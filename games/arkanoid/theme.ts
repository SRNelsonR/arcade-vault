// Tema de ARKANOID (SPEC 08). Idea central: la pelota es la fuente de luz. Los bloques
// son vidrio tenue que se enciende cuando ella pasa cerca.
import type { BlockColor } from "./levels";

// Siete tonos separados: rojo tirando a bermellón, rosa claro, violeta y acero.
const blocks: Record<BlockColor, string> = {
  red: "#ff3b30",
  yellow: "#f5ff00",
  cyan: "#00f5ff",
  magenta: "#a24bff",
  hotpink: "#ff4fc8",
  green: "#00ff88",
  gray: "#b9c2dc",
};

export const THEME = {
  background: "#05040f",
  blocks,
  paddle: "#00f5ff",
  ball: "#f5ff00",
  core: "#ffffff", // filamentos y núcleo de la pelota
  wall: "rgba(0,245,255,0.28)", // paredes y techo: donde rebota
  lossRgb: "255,0,110", // borde inferior: donde se pierde
  text: "#e6e9ff",
  title: "#ff006e",
  victory: "#f5ff00",
  overlay: "rgba(5,4,15,0.78)",
  glow: 10, // radio del resplandor de fósforo
  lightRadius: 140, // alcance de la luz de la pelota, en px lógicos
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
