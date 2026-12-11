// Port de references/started-games/02-asteroids/game.js: estado, update, draw y bucle.
import {
  H,
  MAX_DT,
  POINTS,
  POWERUP_DROP_CHANCE,
  POWERUP_DURATION,
  POWERUP_GUARANTEED_KILLS,
  RESPAWN_DELAY,
  SAFE_SPAWN_DIST,
  SHIP_HIT_FACTOR,
  START_ASTEROIDS,
  START_LIVES,
  W,
} from "./constants";
import { Asteroid, Particle, PowerUp, Ship, type Bullet } from "./entities";
import { createInput } from "./input";
import { glow, THEME } from "./theme";
import { dist, rand } from "./utils";

export interface AsteroidsSnapshot {
  score: number;
  lives: number; // 0..3
  level: number; // desde 1
  paused: boolean;
  tripleShot: number; // segundos restantes del power-up, 0 si no está activo
}

export interface AsteroidsCallbacks {
  onChange(snapshot: AsteroidsSnapshot): void; // solo cuando cambia algún campo
  onGameOver(finalScore: number): void;
}

export interface AsteroidsGame {
  pause(): void;
  resume(): void;
  togglePause(): void;
  end(): void;
  restart(): void;
  destroy(): void;
}

export function createAsteroidsGame(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
): AsteroidsGame {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;
  canvas.width = W;
  canvas.height = H;

  let ship: Ship;
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let state: "playing" | "dead" | "gameover" = "playing";
  let paused = false;
  let deadTimer = 0;
  let powerUpSpawned = false;
  let killsSinceSpawn = 0;

  let frame = 0;
  let lastTime: number | null = null;
  let lastSnapshot: AsteroidsSnapshot | null = null;

  const input = createInput(() => state !== "gameover");

  // ── Avisos a la interfaz ──────────────────────────────────────────────────
  function emit() {
    const next: AsteroidsSnapshot = {
      score,
      lives,
      level,
      paused,
      tripleShot: Math.max(0, Math.round(ship.tripleShot * 10) / 10),
    };
    const prev = lastSnapshot;
    if (
      prev &&
      prev.score === next.score &&
      prev.lives === next.lives &&
      prev.level === next.level &&
      prev.paused === next.paused &&
      prev.tripleShot === next.tripleShot
    ) {
      return;
    }
    lastSnapshot = next;
    callbacks.onChange(next);
  }

  function finish() {
    state = "gameover";
    paused = false;
    input.clear();
    emit();
    callbacks.onGameOver(score);
  }

  // ── Estado del juego ──────────────────────────────────────────────────────
  function spawnAsteroids(count: number) {
    for (let i = 0; i < count; i++) {
      let x: number;
      let y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_SPAWN_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }

  function clearField() {
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
  }

  function initGame() {
    ship = new Ship();
    clearField();
    asteroids = [];
    score = 0;
    lives = START_LIVES;
    level = 1;
    state = "playing";
    paused = false;
    spawnAsteroids(START_ASTEROIDS);
  }

  function nextLevel() {
    level++;
    clearField();
    ship.reset();
    spawnAsteroids(3 + level);
  }

  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }

  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    if (lives <= 0) {
      finish();
    } else {
      state = "dead";
      deadTimer = RESPAWN_DELAY;
    }
  }

  // ── Update ────────────────────────────────────────────────────────────────
  function updateParticles(dt: number) {
    particles.forEach((p) => p.update(dt));
    particles = particles.filter((p) => !p.dead);
  }

  function update(dt: number) {
    if (state === "gameover") {
      updateParticles(dt);
      return;
    }

    if (state === "dead") {
      deadTimer -= dt;
      updateParticles(dt);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        state = "playing";
        ship.reset();
      }
      return;
    }

    // Disparar
    if (input.pressed("Space")) bullets.push(...ship.tryShoot());

    ship.update(dt, input.keys);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    updateParticles(dt);
    powerUps.forEach((p) => p.update(dt));

    bullets = bullets.filter((b) => !b.dead);
    powerUps = powerUps.filter((p) => !p.dead);

    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWERUP_DURATION;
      }
    }

    // Bala contra asteroide
    const fragments: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (a.dead || b.dead || dist(b, a) >= a.radius) continue;
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size];
        explode(a.x, a.y, a.size * 5);
        fragments.push(...a.split());
        if (!powerUpSpawned) {
          killsSinceSpawn++;
          const guaranteed = killsSinceSpawn >= POWERUP_GUARANTEED_KILLS;
          if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
            powerUps.push(new PowerUp(a.x, a.y));
            powerUpSpawned = true;
          }
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(fragments);
    bullets = bullets.filter((b) => !b.dead);

    // Nave contra asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * SHIP_HIT_FACTOR) {
          killShip();
          break;
        }
      }
    }

    // Nivel completado
    if (asteroids.length === 0) nextLevel();
  }

  // ── Draw ──────────────────────────────────────────────────────────────────
  function drawLifeIcon(x: number, y: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.strokeStyle = THEME.ship;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawHUD() {
    ctx.fillStyle = THEME.text;
    ctx.font = "15px monospace";

    ctx.textAlign = "left";
    ctx.fillText(`SCORE  ${score}`, 14, 26);

    ctx.textAlign = "center";
    ctx.fillText(`NIVEL ${level}`, W / 2, 26);

    for (let i = 0; i < lives; i++) drawLifeIcon(W - 16 - i * 22, 18);

    if (ship.tripleShot > 0) {
      ctx.textAlign = "left";
      ctx.fillStyle = THEME.powerUp;
      ctx.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 14, 46);
    }
  }

  function drawOverlay(title: string, sub: string) {
    ctx.textAlign = "center";
    ctx.save();
    glow(ctx, THEME.title);
    ctx.fillStyle = THEME.title;
    ctx.font = "bold 46px monospace";
    ctx.fillText(title, W / 2, H / 2 - 18);
    ctx.restore();
    ctx.font = "18px monospace";
    ctx.fillStyle = THEME.textDim;
    ctx.fillText(sub, W / 2, H / 2 + 22);
  }

  function draw() {
    ctx.fillStyle = THEME.background;
    ctx.fillRect(0, 0, W, H);

    particles.forEach((p) => p.draw(ctx));
    asteroids.forEach((a) => a.draw(ctx));
    powerUps.forEach((p) => p.draw(ctx));
    bullets.forEach((b) => b.draw(ctx));
    ship.draw(ctx);

    drawHUD();

    if (state === "gameover") drawOverlay("GAME OVER", `PUNTAJE: ${score}`);
  }

  // ── Pausa y bucle ─────────────────────────────────────────────────────────
  function setPaused(value: boolean) {
    if (state === "gameover" || paused === value) return;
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
      input.pressed("Space"); // un disparo pulsado en pausa no sale al reanudar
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
      if (state === "gameover") return;
      finish();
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
