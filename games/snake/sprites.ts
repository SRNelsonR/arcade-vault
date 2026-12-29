// Atlas de la fila pixel de public/games/snake/fruits.png (SPEC 09).
// Las coordenadas son las de references/source-assets/snake-assets/sprites.js;
// los nombres están corregidos para que coincidan con los dibujos.
export const FRUITS_SRC = "/games/snake/fruits.png";
export interface Sprite {
  x: number;
  y: number;
  w: number;
  h: number;
}
const sprite = (x: number, w: number): Sprite => ({ x, y: 136, w, h: 160 });
export const FRUIT_SPRITES = {
  manzana: sprite(34, 110),
  platano: sprite(186, 150),
  pina: sprite(378, 110),
  uva: sprite(540, 130),
  calabaza: sprite(712, 130),
  nabo: sprite(894, 110),
  berenjena: sprite(1066, 110),
  fresa: sprite(1228, 130),
  cereza: sprite(1400, 130),
  zanahoria: sprite(1582, 110),
  seta: sprite(1734, 150),
  brocoli: sprite(1906, 150),
  sandia: sprite(2068, 170),
  chile: sprite(2250, 140),
  kiwi: sprite(2432, 130),
  limon: sprite(2604, 130),
  naranja: sprite(2786, 110),
  durazno: sprite(2948, 130),
  cacahuate: sprite(3110, 150),
  frambuesa: sprite(3302, 110),
  tomate: sprite(3454, 150),
  ensalada: sprite(3637, 130),
} satisfies Record<string, Sprite>;
export type FruitName = keyof typeof FRUIT_SPRITES;
export const FRUIT_NAMES = Object.keys(FRUIT_SPRITES) as FruitName[];
