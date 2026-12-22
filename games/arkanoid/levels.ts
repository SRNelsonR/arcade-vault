// Los 5 niveles de references/started-games/04-arkanoid/levels.js, con los mismos
// patrones, colores y multiplicadores de velocidad.
export type BlockColor =
  "red" | "yellow" | "cyan" | "magenta" | "hotpink" | "green" | "gray";
export interface LevelBlock {
  col: number;
  row: number;
  color: BlockColor;
}
export interface Level {
  speed: number;
  blocks: readonly LevelBlock[];
}
const ROWS = 6;
const COLS = 10;
/** Recorre la cuadrícula por filas; colorAt devuelve null donde no hay bloque. */
function build(
  colorAt: (col: number, row: number) => BlockColor | null,
): LevelBlock[] {
  const blocks: LevelBlock[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const color = colorAt(col, row);
      if (color) blocks.push({ col, row, color });
    }
  }
  return blocks;
}
// Nivel 1: muro completo.
const ROW_COLORS_1: BlockColor[] = [
  "red",
  "yellow",
  "cyan",
  "magenta",
  "hotpink",
  "green",
];
const l1 = build((_col, row) => ROW_COLORS_1[row]);
// Nivel 2: pirámide.
const ROW_COLORS_2: BlockColor[] = [
  "gray",
  "cyan",
  "hotpink",
  "yellow",
  "magenta",
  "green",
];
const PYRAMID_START = [4, 3, 2, 1, 0, 0];
const PYRAMID_END = [5, 6, 7, 8, 9, 9];
const l2 = build((col, row) =>
  col >= PYRAMID_START[row] && col <= PYRAMID_END[row]
    ? ROW_COLORS_2[row]
    : null,
);
// Nivel 3: damero.
const l3 = build((col, row) =>
  (col + row) % 2 === 0 ? (row < 3 ? "yellow" : "magenta") : null,
);
// Nivel 4: muro con huecos.
const ROW_COLORS_4: BlockColor[] = [
  "cyan",
  "magenta",
  "green",
  "yellow",
  "hotpink",
  "red",
];
const GAPS_4 = [
  [2, 5, 8],
  [0, 4, 7, 9],
  [1, 3, 6],
  [2, 5, 8, 9],
  [0, 4, 7],
  [1, 3, 6, 9],
];
const l4 = build((col, row) =>
  GAPS_4[row].includes(col) ? null : ROW_COLORS_4[row],
);
// Nivel 5: marco con cruz.
const l5 = build((col, row) => {
  const isFrame = col === 0 || col === 9 || row === 0 || row === 5;
  const isCross = col === 4 || row === 2;
  if (!isFrame && !isCross) return null;
  return isCross && !isFrame ? "hotpink" : "cyan";
});
export const LEVELS: readonly Level[] = [
  { speed: 1.0, blocks: l1 },
  { speed: 1.1, blocks: l2 },
  { speed: 1.21, blocks: l3 },
  { speed: 1.33, blocks: l4 },
  { speed: 1.46, blocks: l5 },
];
