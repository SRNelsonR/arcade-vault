// Motor de SNAKE (SPEC 09): estado, update, draw y bucle. Sin juego de referencia.
import {
  BASE_SPEED,
  CELL,
  COLS,
  FRUIT_POINTS,
  FRUITS_PER_LEVEL,
  H,
  MAX_DT,
  MAX_QUEUED_TURNS,
  MAX_SPEED,
  ROWS,
  SPEED_PER_LEVEL,
  START_HEAD,
  START_LENGTH,
  W,
} from "./constants";
import { createInput, type Direction } from "./input";
import {
  FRUIT_NAMES,
  FRUIT_SPRITES,
  FRUITS_SRC,
  type FruitName,
} from "./sprites";
import { glow, pixelFontFamily, THEME } from "./theme";
import { randomFreeCell, sameCell, type Cell } from "./utils";
export interface SnakeSnapshot {
  score: number;
  lives: number; // 1 jugando, 0 tras chocar
  level: number; // desde 1
  paused: boolean;
}
export interface SnakeCallbacks {
  onChange(snapshot: SnakeSnapshot): void; // solo cuando cambia algún campo
  onGameOver(finalScore: number): void; // choque, tablero lleno o FIN
}
export interface SnakeGame {
  pause(): void;
  resume(): void;
  togglePause(): void;
  end(): void; // FIN: detiene el juego y dispara onGameOver
  restart(): void; // JUGAR DE NUEVO
  destroy(): void; // cancela rAF y quita listeners
}
interface Fruit extends Cell {
  name: FruitName;
}
const MOVES: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};
export function createSnakeGame(
  canvas: HTMLCanvasElement,
  callbacks: SnakeCallbacks,
): SnakeGame {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false; // los sprites son pixel art
  const font = pixelFontFamily(canvas);
  const fruits = new Image();
  let snake: Cell[] = []; // la cabeza es el primer elemento
  let fruit: Fruit | null = null;
  let direction: Direction = "right";
  let turns: Direction[] = []; // giros pendientes, uno por paso
  let score = 0;
  let lives = 1;
  let level = 1;
  let eaten = 0;
  let state: "ready" | "playing" | "gameover" | "win" = "ready";
  let paused = false;
  let accumulator = 0; // s sin convertir en pasos
  let frame = 0;
  let lastTime: number | null = null;
  let lastSnapshot: SnakeSnapshot | null = null;
  const isRunning = () => state === "ready" || state === "playing";
  const input = createInput(isRunning);
  // ── Avisos a la interfaz ──────────────────────────────────────────────────
  function emit() {
    const next: SnakeSnapshot = { score, lives, level, paused };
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
  /** Fruta al azar en una celda libre; null si el tablero está lleno. */
  function spawnFruit(): Fruit | null {
    const cell = randomFreeCell(snake);
    if (!cell) return null;
    const name = FRUIT_NAMES[Math.floor(Math.random() * FRUIT_NAMES.length)];
    return { ...cell, name };
  }
  function initGame() {
    snake = Array.from({ length: START_LENGTH }, (_, i) => ({
      x: START_HEAD.x - i,
      y: START_HEAD.y,
    }));
    direction = "right";
    turns = [];
    score = 0;
    lives = 1;
    level = 1;
    eaten = 0;
    state = "ready";
    paused = false;
    accumulator = 0;
    fruit = spawnFruit();
  }
  // ── Update ────────────────────────────────────────────────────────────────
  function steer(next: Direction) {
    if (state === "ready") {
      // La cola está a la izquierda: hacia allí no se puede arrancar.
      if (next === "left") return;
      state = "playing";
    }
    // Se compara con el último giro pendiente, no con el rumbo del paso actual.
    const last = turns.at(-1) ?? direction;
    if (next === last || next === OPPOSITE[last]) return;
    if (turns.length < MAX_QUEUED_TURNS) turns.push(next);
  }
  const stepsPerSecond = () =>
    Math.min(BASE_SPEED + (level - 1) * SPEED_PER_LEVEL, MAX_SPEED);
  function crash() {
    lives = 0;
    finish("gameover");
  }
  /** Avanza una celda. */
  function step() {
    direction = turns.shift() ?? direction;
    const move = MOVES[direction];
    const head = { x: snake[0].x + move.x, y: snake[0].y + move.y };
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      return crash();
    }
    const eating = fruit !== null && sameCell(head, fruit);
    // Si no come, la cola se mueve en este mismo paso y su celda queda libre.
    const body = eating ? snake : snake.slice(0, -1);
    if (body.some((cell) => sameCell(cell, head))) return crash();
    snake.unshift(head);
    if (!eating) {
      snake.pop();
      return;
    }
    score += FRUIT_POINTS;
    eaten++;
    level = 1 + Math.floor(eaten / FRUITS_PER_LEVEL);
    fruit = spawnFruit();
    if (!fruit) finish("win");
  }
  function update(dt: number) {
    for (const next of input.takeDirections()) steer(next);
    if (state !== "playing") return;
    accumulator += dt;
    while (state === "playing" && accumulator >= 1 / stepsPerSecond()) {
      accumulator -= 1 / stepsPerSecond();
      step();
    }
  }
  // ── Draw ──────────────────────────────────────────────────────────────────
  function drawBoard() {
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = THEME.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = CELL; x < W; x += CELL) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = CELL; y < H; y += CELL) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();
  }

  function drawSnake() {
    // De la cola a la cabeza, para que la cabeza quede encima.
    for (let i = snake.length - 1; i >= 0; i--) {
      const { x, y } = snake[i];
      ctx.fillStyle = i === 0 ? THEME.head : THEME.snake;
      ctx.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
    }
  }

  function drawFruit() {
    if (!fruit) return;
    const cx = fruit.x * CELL + CELL / 2;
    const cy = fruit.y * CELL + CELL / 2;

    // Sin imagen (cargando o con error) la fruta es un círculo.
    if (!fruits.complete || fruits.naturalWidth === 0) {
      ctx.fillStyle = THEME.fruit;
      ctx.beginPath();
      ctx.arc(cx, cy, CELL / 2 - 6, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const { x, y, w, h } = FRUIT_SPRITES[fruit.name];
    const scale = CELL / Math.max(w, h);
    const dw = w * scale;
    const dh = h * scale;
    ctx.drawImage(fruits, x, y, w, h, cx - dw / 2, cy - dh / 2, dw, dh);
  }

  // Semitransparente: ocupa la fila superior del tablero.
  function drawHUD() {
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = THEME.text;
    ctx.font = `13px ${font}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(`SCORE ${score}`, 16, CELL / 2);
    ctx.textAlign = "right";
    ctx.fillText(`NIVEL ${level}`, W - 16, CELL / 2);
    ctx.restore();
  }

  /** Aviso bajo la serpiente mientras está quieta. */
  function drawStartHint() {
    ctx.fillStyle = THEME.text;
    ctx.font = `14px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PULSA UNA FLECHA O WASD", W / 2, H * 0.7, W - 40);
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
    ctx.font = `44px ${font}`;
    ctx.fillText(won ? "¡VICTORIA!" : "GAME OVER", W / 2, H / 2 - 24, W - 40);
    ctx.restore();

    ctx.fillStyle = THEME.text;
    ctx.font = `16px ${font}`;
    ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 36);
  }

  function draw() {
    drawBoard();
    drawFruit();
    drawSnake();

    if (state === "gameover" || state === "win") {
      drawEndScreen(state === "win");
      return;
    }
    drawHUD();
    if (state === "ready") drawStartHint();
  }

  // ── Pausa y bucle ─────────────────────────────────────────────────────────
  function setPaused(value: boolean) {
    if (!isRunning() || paused === value) return;
    paused = value;
    emit();
  }
  function loop(ts: number) {
    frame = requestAnimationFrame(loop);
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_DT);
    lastTime = ts;
    if (input.takePause()) setPaused(!paused);
    if (paused) {
      input.takeDirections(); // las flechas pulsadas en pausa no cuentan
      return; // sin redibujar: la imagen queda congelada
    }
    update(dt);
    draw();
    emit();
  }
  const onVisibilityChange = () => {
    if (!document.hidden) return;
    input.clear();
    setPaused(true);
  };
  initGame();
  // En pausa el bucle no redibuja: se repinta al llegar la imagen.
  fruits.onload = () => draw();
  fruits.src = FRUITS_SRC;
  document.addEventListener("visibilitychange", onVisibilityChange);
  draw();
  emit();
  frame = requestAnimationFrame(loop);
  return {
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    togglePause: () => setPaused(!paused),
    end() {
      if (!isRunning()) return;
      finish("gameover");
      draw(); // si estaba en pausa, pinta ya la pantalla final
    },
    restart() {
      input.clear();
      initGame();
      draw();
      emit();
    },
    destroy() {
      cancelAnimationFrame(frame);
      fruits.onload = null;
      input.dispose();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}
