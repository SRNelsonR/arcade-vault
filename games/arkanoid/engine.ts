// Port de references/started-games/04-arkanoid/game.js: estado, update, draw y bucle.
import {
  BALL_SIZE,
  BALL_VX,
  BALL_VY,
  BLOCK_H,
  BLOCK_POINTS,
  BLOCK_W,
  BLOCKS_ORIGIN_X,
  BLOCKS_ORIGIN_Y,
  EXPLOSION_MS,
  H,
  MAX_DT,
  PADDLE_H,
  PADDLE_HIT_MARGIN,
  PADDLE_SPEED,
  PADDLE_W,
  PADDLE_Y,
  START_LIVES,
  W,
} from "./constants";
import { createInput } from "./input";
import { LEVELS, type BlockColor } from "./levels";
import { THEME } from "./theme";
import { clampPaddleX, overlaps, type Rect } from "./utils";
export interface ArkanoidSnapshot {
  score: number;
  lives: number; // 0..3
  level: number; // 1..5
  paused: boolean;
}
export interface ArkanoidCallbacks {
  onChange(snapshot: ArkanoidSnapshot): void; // solo cuando cambia algún campo
  onGameOver(finalScore: number): void; // derrota, victoria o FIN
}
export interface ArkanoidGame {
  pause(): void;
  resume(): void;
  togglePause(): void;
  end(): void; // FIN: detiene el juego y dispara onGameOver
  restart(): void; // JUGAR DE NUEVO
  destroy(): void; // cancela rAF y quita listeners
}
interface Block extends Rect {
  color: BlockColor;
  alive: boolean;
}
interface Explosion extends Rect {
  color: BlockColor;
  elapsed: number; // ms
}
export function createArkanoidGame(
  canvas: HTMLCanvasElement,
  callbacks: ArkanoidCallbacks,
): ArkanoidGame {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;
  canvas.width = W;
  canvas.height = H;
  const paddle: Rect = { x: 0, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H };
  const ball = { x: 0, y: 0, w: BALL_SIZE, h: BALL_SIZE, vx: 0, vy: 0 };
  let blocks: Block[] = [];
  let explosions: Explosion[] = [];
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let state: "playing" | "gameover" | "win" = "playing";
  let paused = false;
  let frame = 0;
  let lastTime: number | null = null;
  let lastSnapshot: ArkanoidSnapshot | null = null;
  const input = createInput(canvas, () => state === "playing");
  // ── Avisos a la interfaz ──────────────────────────────────────────────────
  function emit() {
    const next: ArkanoidSnapshot = { score, lives, level, paused };
    const prev = lastSnapshot;
    if (
      prev &&
      prev.score === next.score &&
      prev.lives === next.lives &&
      prev.level === next.level &&
      prev.paused === next.paused
    ) {
      return;
    }
    lastSnapshot = next;
    callbacks.onChange(next);
  }
  function finish(result: "gameover" | "win") {
    state = result;
    paused = false;
    input.clear();
    emit();
    callbacks.onGameOver(score);
  }
  // ── Estado del juego ──────────────────────────────────────────────────────
  /** Coloca la pelota sobre la paleta y la lanza a la velocidad del nivel. */
  function launchBall() {
    const { speed } = LEVELS[level - 1];
    ball.x = paddle.x + (paddle.w - ball.w) / 2;
    ball.y = paddle.y - ball.h;
    ball.vx = BALL_VX * speed;
    ball.vy = BALL_VY * speed;
  }
  function loadLevel(n: number) {
    level = n;
    blocks = LEVELS[n - 1].blocks.map(({ col, row, color }) => ({
      x: BLOCKS_ORIGIN_X + col * BLOCK_W,
      y: BLOCKS_ORIGIN_Y + row * BLOCK_H,
      w: BLOCK_W,
      h: BLOCK_H,
      color,
      alive: true,
    }));
    explosions = [];
    launchBall();
  }
  function initGame() {
    paddle.x = (W - paddle.w) / 2;
    score = 0;
    lives = START_LIVES;
    state = "playing";
    paused = false;
    loadLevel(1);
  }
  // ── Update ────────────────────────────────────────────────────────────────
  function movePaddle(dt: number) {
    const mouseX = input.takeMouseX();
    if (mouseX !== null) paddle.x = clampPaddleX(mouseX - paddle.w / 2);
    if (input.keys.ArrowLeft)
      paddle.x = clampPaddleX(paddle.x - PADDLE_SPEED * dt);
    if (input.keys.ArrowRight)
      paddle.x = clampPaddleX(paddle.x + PADDLE_SPEED * dt);
  }
  function bounceOffWalls() {
    if (ball.x <= 0) {
      ball.x = 0;
      ball.vx = Math.abs(ball.vx);
    }
    if (ball.x + ball.w >= W) {
      ball.x = W - ball.w;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y <= 0) {
      ball.y = 0;
      ball.vy = Math.abs(ball.vy);
    }
  }
  // El rebote solo invierte vy: el punto de impacto no cambia el ángulo.
  function bounceOffPaddle() {
    const bottom = ball.y + ball.h;
    if (
      ball.vy > 0 &&
      ball.x + ball.w > paddle.x &&
      ball.x < paddle.x + paddle.w &&
      bottom >= paddle.y &&
      bottom <= paddle.y + paddle.h + PADDLE_HIT_MARGIN
    ) {
      ball.y = paddle.y - ball.h;
      ball.vy = -Math.abs(ball.vy);
    }
  }
  function hitBlocks() {
    // Como mucho un bloque por frame.
    const block = blocks.find((b) => b.alive && overlaps(ball, b));
    if (!block) return;
    block.alive = false;
    const { x, y, w, h, color } = block;
    explosions.push({ x, y, w, h, color, elapsed: 0 });
    score += BLOCK_POINTS;
    ball.vy = -ball.vy;
    if (blocks.some((b) => b.alive)) return;
    if (level < LEVELS.length) loadLevel(level + 1);
    else finish("win");
  }
  function updateExplosions(dt: number) {
    for (const e of explosions) e.elapsed += dt * 1000;
    explosions = explosions.filter((e) => e.elapsed < EXPLOSION_MS);
  }
  function update(dt: number) {
    updateExplosions(dt); // también tras el final, para que la última no se congele
    if (state !== "playing") return;
    movePaddle(dt);
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    bounceOffWalls();
    bounceOffPaddle();
    hitBlocks();
    // Pelota perdida
    if (ball.y > H) {
      lives--;
      if (lives <= 0) finish("gameover");
      else launchBall();
    }
  }
  // ── Draw ──────────────────────────────────────────────────────────────────
  function draw() {
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, W, H);
  }
  // ── Pausa y bucle ─────────────────────────────────────────────────────────
  function setPaused(value: boolean) {
    if (state !== "playing" || paused === value) return;
    paused = value;
    emit();
  }
  function loop(ts: number) {
    frame = requestAnimationFrame(loop);
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_DT);
    lastTime = ts;
    // Se consumen las dos para que ninguna quede pendiente.
    const p = input.pressed("KeyP");
    const esc = input.pressed("Escape");
    if (p || esc) setPaused(!paused);
    if (paused) {
      input.takeMouseX(); // el ratón movido en pausa no coloca la paleta al reanudar
      return; // sin redibujar: la imagen queda congelada
    }
    update(dt);
    draw();
    emit();
  }
  const onVisibilityChange = () => {
    if (!document.hidden) return;
    // Con la pestaña oculta pueden perderse los keyup.
    input.clear();
    setPaused(true);
  };
  initGame();
  document.addEventListener("visibilitychange", onVisibilityChange);
  draw();
  emit();
  frame = requestAnimationFrame(loop);
  return {
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    togglePause: () => setPaused(!paused),
    end() {
      if (state !== "playing") return;
      finish("gameover");
      draw(); // si estaba en pausa, pinta ya el GAME OVER
    },
    restart() {
      input.clear();
      initGame();
      draw();
      emit();
    },
    destroy() {
      cancelAnimationFrame(frame);
      input.dispose();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}
