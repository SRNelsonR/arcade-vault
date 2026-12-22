// Port de references/started-games/03-tetris/game.js: estado, reglas, dibujo y bucle.
import {
  BLOCK,
  COLS,
  GHOST_ALPHA,
  H,
  HARD_DROP_POINTS,
  KICKS,
  LINE_SCORES,
  ROWS,
  SOFT_DROP_POINTS,
  W,
  type Shape,
} from "./constants";
import { createInput } from "./input";
import { THEME } from "./theme";
import {
  clearFullRows,
  collide,
  createBoard,
  dropIntervalFor,
  ghostY,
  levelFor,
  merge,
  randomPiece,
  rotateCW,
  type Board,
  type Piece,
} from "./utils";
export interface TetrisSnapshot {
  score: number;
  level: number; // desde 1; floor(lines / 10) + 1
  lines: number; // líneas completadas
  next: number; // tipo de la siguiente pieza, 1..8
  paused: boolean;
  // Sin `lives`: el juego no tiene vidas; el PlayerHud muestra "—".
}
export interface TetrisCallbacks {
  onChange(snapshot: TetrisSnapshot): void; // solo cuando cambia algún campo
  onGameOver(finalScore: number): void;
}
export interface TetrisGame {
  pause(): void;
  resume(): void;
  togglePause(): void;
  end(): void; // FIN: detiene el juego y dispara onGameOver
  restart(): void; // JUGAR DE NUEVO
  destroy(): void; // cancela rAF y quita listeners
}
export function createTetrisGame(
  canvas: HTMLCanvasElement,
  callbacks: TetrisCallbacks,
): TetrisGame {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;
  canvas.width = W;
  canvas.height = H;
  let board: Board = createBoard();
  let current: Piece = randomPiece();
  let next: Piece = randomPiece();
  let score = 0;
  let lines = 0;
  let level = 1;
  let dropInterval = dropIntervalFor(1);
  let dropAccum = 0; // ms acumulados desde la última bajada automática
  let state: "playing" | "gameover" = "playing";
  let paused = false;
  let frame = 0;
  let lastTime: number | null = null;
  let lastSnapshot: TetrisSnapshot | null = null;
  // ── Avisos a la interfaz ──────────────────────────────────────────────────
  function emit() {
    const snapshot: TetrisSnapshot = {
      score,
      level,
      lines,
      next: next.type,
      paused,
    };
    const prev = lastSnapshot;
    if (
      prev &&
      prev.score === snapshot.score &&
      prev.level === snapshot.level &&
      prev.lines === snapshot.lines &&
      prev.next === snapshot.next &&
      prev.paused === snapshot.paused
    ) {
      return;
    }
    lastSnapshot = snapshot;
    callbacks.onChange(snapshot);
  }
  function finish() {
    if (state === "gameover") return;
    state = "gameover";
    paused = false;
    emit();
    callbacks.onGameOver(score);
  }
  // ── Reglas ────────────────────────────────────────────────────────────────
  function spawn() {
    current = next;
    next = randomPiece();
    if (collide(board, current.shape, current.x, current.y)) finish();
  }
  function initGame() {
    board = createBoard();
    score = 0;
    lines = 0;
    level = 1;
    dropInterval = dropIntervalFor(1);
    dropAccum = 0;
    state = "playing";
    paused = false;
    next = randomPiece();
    spawn();
  }
  function lockPiece() {
    merge(board, current);
    const cleared = clearFullRows(board);
    if (cleared) {
      lines += cleared;
      score += (LINE_SCORES[cleared] ?? 0) * level; // con el nivel previo, como el original
      level = levelFor(lines);
      dropInterval = dropIntervalFor(level);
    }
    spawn();
  }
  function tryRotate() {
    const rotated: Shape = rotateCW(current.shape);
    for (const kick of KICKS) {
      if (!collide(board, rotated, current.x + kick, current.y)) {
        current.shape = rotated;
        current.x += kick;
        return;
      }
    }
  }
  function hardDrop() {
    const gy = ghostY(board, current);
    score += (gy - current.y) * HARD_DROP_POINTS;
    current.y = gy;
    lockPiece();
  }
  function softDrop() {
    if (!collide(board, current.shape, current.x, current.y + 1)) {
      current.y++;
      score += SOFT_DROP_POINTS;
    } else {
      lockPiece();
    }
  }
  const playing = () => state === "playing" && !paused;
  // Las acciones de teclado solo actúan con la partida en curso y sin pausa.
  const act = (action: () => void) => () => {
    if (!playing()) return;
    action();
    emit();
  };
  function update(dt: number) {
    dropAccum += dt;
    if (dropAccum < dropInterval) return;
    dropAccum = 0;
    if (!collide(board, current.shape, current.x, current.y + 1)) current.y++;
    else lockPiece();
  }
  // ── Draw ──────────────────────────────────────────────────────────────────
  function drawBlock(x: number, y: number, type: number, alpha = 1) {
    if (!type) return;
    ctx.globalAlpha = alpha;
    const px = x * BLOCK + 1;
    const py = y * BLOCK + 1;
    const size = BLOCK - 2;
    if (type === 8) {
      // La tuerca es de acero: degradado diagonal en vez de un color plano.
      const steel = ctx.createLinearGradient(px, py, px + size, py + size);
      steel.addColorStop(0, THEME.steel.light);
      steel.addColorStop(0.45, THEME.pieces[8]);
      steel.addColorStop(1, THEME.steel.dark);
      ctx.fillStyle = steel;
    } else {
      ctx.fillStyle = THEME.pieces[type];
    }
    ctx.fillRect(px, py, size, size);
    ctx.fillStyle = THEME.highlight;
    ctx.fillRect(px, py, size, 4);
    ctx.fillStyle = THEME.shade;
    ctx.fillRect(px, py + size - 3, size, 3);
    ctx.globalAlpha = 1;
  }
  function drawPiece(piece: Piece, y: number, alpha = 1) {
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        drawBlock(piece.x + c, y + r, piece.shape[r][c], alpha);
      }
    }
  }
  function drawGrid() {
    ctx.strokeStyle = THEME.gridLine;
    ctx.lineWidth = 0.5;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * BLOCK, 0);
      ctx.lineTo(c * BLOCK, ROWS * BLOCK);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * BLOCK);
      ctx.lineTo(COLS * BLOCK, r * BLOCK);
      ctx.stroke();
    }
  }
  function drawGameOver() {
    ctx.fillStyle = THEME.overlay;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.save();
    ctx.shadowColor = THEME.title;
    ctx.shadowBlur = 10;
    ctx.fillStyle = THEME.title;
    ctx.font = "bold 36px monospace";
    ctx.fillText("GAME OVER", W / 2, H / 2 - 14);
    ctx.restore();
    ctx.font = "18px monospace";
    ctx.fillStyle = THEME.textDim;
    ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 22);
  }
  function draw() {
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, W, H);
    drawGrid();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) drawBlock(c, r, board[r][c]);
    }
    if (state === "playing") {
      drawPiece(current, ghostY(board, current), GHOST_ALPHA);
      drawPiece(current, current.y);
    } else {
      drawGameOver();
    }
  }
  // ── Pausa y bucle ─────────────────────────────────────────────────────────
  function setPaused(value: boolean) {
    if (state === "gameover" || paused === value) return;
    paused = value;
    emit();
  }
  function loop(ts: number) {
    frame = requestAnimationFrame(loop);
    // lastTime avanza también en pausa: al reanudar no se acumula el tiempo parado.
    const dt = lastTime === null ? 0 : ts - lastTime;
    lastTime = ts;
    if (paused) return; // sin redibujar: la imagen queda congelada
    if (state === "playing") update(dt);
    draw();
    emit();
  }
  const onVisibilityChange = () => {
    if (document.hidden) setPaused(true);
  };
  const input = createInput(() => state !== "gameover", {
    moveLeft: act(() => {
      if (!collide(board, current.shape, current.x - 1, current.y)) current.x--;
    }),
    moveRight: act(() => {
      if (!collide(board, current.shape, current.x + 1, current.y)) current.x++;
    }),
    softDrop: act(softDrop),
    rotate: act(tryRotate),
    hardDrop: act(hardDrop),
    togglePause: () => setPaused(!paused),
  });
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
      if (state === "gameover") return;
      finish();
      draw(); // si estaba en pausa, pinta ya el GAME OVER
    },
    restart() {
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
