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
  EXPLOSION_FRAMES,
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
import { glow, pixelFontFamily, THEME } from "./theme";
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
  const font = pixelFontFamily(canvas);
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
  /** 0..1: cuánta luz de la pelota recibe una figura. */
  function lightOn({ x, y, w, h }: Rect) {
    const d = Math.hypot(
      x + w / 2 - (ball.x + ball.w / 2),
      y + h / 2 - (ball.y + ball.h / 2),
    );
    return Math.max(0, 1 - d / THEME.lightRadius);
  }

  function drawCourt() {
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, W, H);

    // Paredes y techo, donde la pelota rebota.
    ctx.strokeStyle = THEME.wall;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, H);
    ctx.lineTo(1, 1);
    ctx.lineTo(W - 1, 1);
    ctx.lineTo(W - 1, H);
    ctx.stroke();

    // Abajo no hay pared: un resplandor avisa de que ahí se pierde.
    const loss = ctx.createLinearGradient(0, H - 26, 0, H);
    loss.addColorStop(0, `rgba(${THEME.lossRgb},0)`);
    loss.addColorStop(1, `rgba(${THEME.lossRgb},0.28)`);
    ctx.fillStyle = loss;
    ctx.fillRect(0, H - 26, W, 26);
  }

  function drawBlock(block: Block) {
    const { x, y, w, h } = block;
    const color = THEME.blocks[block.color];
    const light = lightOn(block);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 3);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.2 + light * 0.5;
    ctx.fill();
    ctx.globalAlpha = 0.75 + light * 0.25;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    glow(ctx, color, 4 + light * 14);
    ctx.stroke();

    // Reflejo en el canto superior del vidrio.
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.2 + light * 0.7;
    ctx.fillStyle = THEME.core;
    ctx.fillRect(x + 6, y + 5, w - 12, 2);
    ctx.restore();
  }

  /** Placa deflectora: la cara que golpea ocupa todo el ancho; por debajo va achaflanada. */
  function drawPaddle() {
    const { x, y, w, h } = paddle;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 1);
    ctx.lineTo(x + w - 1, y + 1);
    ctx.lineTo(x + w - 10, y + h - 1);
    ctx.lineTo(x + 10, y + h - 1);
    ctx.closePath();
    ctx.fillStyle = THEME.paddle;
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = THEME.paddle;
    ctx.lineWidth = 2;
    glow(ctx, THEME.paddle, 14);
    ctx.stroke();
    ctx.fillStyle = THEME.core;
    ctx.fillRect(x + 4, y + 1, w - 8, 2);
    ctx.restore();
  }

  function drawBall(x: number, y: number) {
    const r = BALL_SIZE / 2;
    ctx.save();
    glow(ctx, THEME.ball, 14);
    ctx.fillStyle = THEME.ball;
    ctx.beginPath();
    ctx.arc(x + r, y + r, r - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = THEME.core;
    ctx.beginPath();
    ctx.arc(x + r, y + r, r / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** La luz que la pelota derrama sobre la cancha. */
  function drawBallLight() {
    const cx = ball.x + ball.w / 2;
    const cy = ball.y + ball.h / 2;
    const radius = THEME.lightRadius / 2;
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    halo.addColorStop(0, "rgba(245,255,0,0.16)");
    halo.addColorStop(1, "rgba(245,255,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  /** El vidrio estalla: destello y esquirlas que se alejan y se apagan en 4 fotogramas. */
  function drawExplosion({ x, y, w, h, color, elapsed }: Explosion) {
    const step = Math.min(
      Math.floor((elapsed / EXPLOSION_MS) * EXPLOSION_FRAMES),
      EXPLOSION_FRAMES - 1,
    );
    const tint = THEME.blocks[color];
    const cx = x + w / 2;
    const cy = y + h / 2;

    ctx.save();
    glow(ctx, tint, 12);
    if (step === 0) {
      ctx.fillStyle = THEME.core;
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    }
    ctx.globalAlpha = 1 - step / EXPLOSION_FRAMES;
    ctx.fillStyle = tint;
    const size = 9 - step * 1.5;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const reach = 8 + step * 9;
      const px = cx + Math.cos(angle) * (reach + w / 5);
      const py = cy + Math.sin(angle) * reach;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(angle) * size, py + Math.sin(angle) * size);
      ctx.lineTo(
        px + Math.cos(angle + 2.4) * size,
        py + Math.sin(angle + 2.4) * size,
      );
      ctx.lineTo(
        px + Math.cos(angle - 2.4) * size,
        py + Math.sin(angle - 2.4) * size,
      );
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHUD() {
    ctx.fillStyle = THEME.text;
    ctx.font = `13px ${font}`;
    ctx.textBaseline = "middle";

    ctx.textAlign = "left";
    ctx.fillText(`SCORE ${score}`, 16, 24);

    ctx.textAlign = "center";
    ctx.fillText(`NIVEL ${level}`, W / 2, 24);

    // Vidas como iconos de pelota, alineadas a la derecha.
    for (let i = 0; i < lives; i++) {
      drawBall(W - 16 - (i + 1) * (BALL_SIZE + 6), 24 - BALL_SIZE / 2);
    }
  }

  function drawEndScreen(won: boolean) {
    ctx.fillStyle = THEME.overlay;
    ctx.fillRect(0, 0, W, H);

    const color = won ? THEME.victory : THEME.title;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.save();
    glow(ctx, color, 18);
    ctx.fillStyle = color;
    ctx.font = `${won ? 28 : 44}px ${font}`;
    ctx.fillText(
      won ? "¡Completaste el juego!" : "GAME OVER",
      W / 2,
      H / 2 - 24,
      W - 40,
    );
    ctx.restore();

    ctx.fillStyle = THEME.text;
    ctx.font = `16px ${font}`;
    ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 36);
  }

  function draw() {
    drawCourt();
    drawBallLight();
    for (const block of blocks) {
      if (block.alive) drawBlock(block);
    }
    explosions.forEach(drawExplosion);
    drawPaddle();
    drawBall(ball.x, ball.y);

    if (state === "playing") drawHUD();
    else drawEndScreen(state === "win");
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
