// Reglas de SNAKE (SPEC 09). No hay juego de referencia: los valores salen del spec.
export const W = 800;
export const H = 600;
export const MAX_DT = 0.05; // s
// Tablero
export const CELL = 40;
export const COLS = W / CELL; // 20
export const ROWS = H / CELL; // 15
// Serpiente: empieza quieta, mirando a la derecha, con la cola hacia la izquierda.
export const START_HEAD = { x: 10, y: 7 };
export const START_LENGTH = 3;
export const MAX_QUEUED_TURNS = 2;
// Partida
export const FRUIT_POINTS = 10;
export const FRUITS_PER_LEVEL = 5;
export const BASE_SPEED = 8; // pasos/s en el nivel 1
export const SPEED_PER_LEVEL = 1; // pasos/s que suma cada nivel
export const MAX_SPEED = 18; // pasos/s
