// Valores portados sin cambios de references/started-games/04-arkanoid/game.js.
export const W = 800;
export const H = 600;
export const MAX_DT = 0.05; // s
// Paleta
export const PADDLE_W = 81;
export const PADDLE_H = 14;
export const PADDLE_Y = 560;
export const PADDLE_SPEED = 400; // px/s
export const PADDLE_HIT_MARGIN = 8; // tolerancia bajo la paleta al rebotar
// Pelota
export const BALL_SIZE = 16;
export const BALL_VX = 200; // px/s, antes del multiplicador del nivel
export const BALL_VY = -300;
// Bloques
export const BLOCK_COLS = 10;
export const BLOCK_W = 64;
export const BLOCK_H = 24;
export const BLOCKS_ORIGIN_X = (W - BLOCK_COLS * BLOCK_W) / 2; // 80
export const BLOCKS_ORIGIN_Y = 80;
// Partida
export const START_LIVES = 3;
export const BLOCK_POINTS = 10;
// Explosiones
export const EXPLOSION_MS = 150;
export const EXPLOSION_FRAMES = 4;
