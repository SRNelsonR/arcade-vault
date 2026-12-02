export type HighlightIcon = "HEART" | "BROWSER" | "PLANT";

export interface Highlight {
  icon: HighlightIcon;
  text: string;
  color: "magenta" | "cyan" | "green";
}

export const HIGHLIGHTS: Highlight[] = [
  { icon: "HEART", text: "HECHO CON ❤️ PARA JUGADORES", color: "magenta" },
  { icon: "BROWSER", text: "JUEGOS EN HTML — CORREN EN CUALQUIER NAVEGADOR", color: "cyan" },
  { icon: "PLANT", text: "PROYECTO EN CONSTANTE CRECIMIENTO", color: "green" },
];
