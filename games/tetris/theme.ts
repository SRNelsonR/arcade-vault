// Paleta neón del vault (tokens de app/globals.css). Siete piezas con un tono cada una
// y una excepción deliberada: la tuerca N es de acero, la única pieza metálica.
export const THEME = {
  background: "#05040f",
  /** Color por tipo de pieza (índice 1..8; el 0 no se usa). */
  pieces: [
    "",
    "#00f5ff", // 1 I
    "#f5ff00", // 2 O
    "#b24dff", // 3 T
    "#00ff88", // 4 S
    "#ff006e", // 5 Z
    "#4d8dff", // 6 J
    "#ff7a1a", // 7 L
    "#aab4c8", // 8 N (tuerca de acero)
  ],
  /** Extremos del degradado diagonal de la tuerca: reflejo y sombra del acero. */
  steel: { light: "#eef3ff", dark: "#566075" },
  highlight: "rgba(255,255,255,0.28)", // franja superior de cada bloque
  shade: "rgba(0,0,0,0.22)", // franja inferior de cada bloque
  gridLine: "rgba(0,245,255,0.07)",
  text: "#e6e9ff",
  textDim: "rgba(230,233,255,0.7)",
  title: "#ff006e",
  overlay: "rgba(5,4,15,0.72)",
};
/** Mismo tono que usa el panel NEXT (React) para pintar la pieza. */
export function pieceBackground(type: number): string {
  if (type === 8) {
    return `linear-gradient(135deg, ${THEME.steel.light}, ${THEME.pieces[8]} 45%, ${THEME.steel.dark})`;
  }
  return THEME.pieces[type];
}
