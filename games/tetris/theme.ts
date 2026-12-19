// PROVISIONAL (SPEC 07, paso 3): paleta basada en los tokens neón del vault.
// La definitiva se diseña con /frontend-design en el paso 7.
export const THEME = {
  background: "#05040f",
  /** Color por tipo de pieza (índice 1..8; el 0 no se usa). 8 = tuerca metálica. */
  pieces: [
    "",
    "#00f5ff", // 1 I
    "#f5ff00", // 2 O
    "#aa00ff", // 3 T
    "#00ff88", // 4 S
    "#ff006e", // 5 Z
    "#4d8dff", // 6 J
    "#ff7700", // 7 L
    "#9aa3b5", // 8 N (tuerca)
  ],
  highlight: "rgba(255,255,255,0.12)", // franja superior de cada bloque
  gridLine: "rgba(230,233,255,0.08)",
  text: "#e6e9ff",
  textDim: "rgba(230,233,255,0.7)",
  title: "#ff006e",
  overlay: "rgba(5,4,15,0.72)",
};
