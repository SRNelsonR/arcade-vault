# Patrón técnico de un juego real en Arcade Vault

Referencia para escribir el spec. El ejemplo canónico es ASTEROIDS; si algo de aquí contradice el código actual, manda el código (verifícalo con `Read`/`Grep` antes de citarlo en el spec).

## 1. Qué crea un juego nuevo

| Pieza                          | Ruta                                             | Modelo a copiar                             |
| ------------------------------ | ------------------------------------------------ | ------------------------------------------- |
| Motor                          | `games/<id>/`                                    | `games/asteroids/*`                         |
| Reproductor (Client Component) | `components/games/<id>-player.tsx`               | `components/games/asteroids-player.tsx`     |
| Página                         | `app/games/<id>/play/page.tsx`                   | `app/games/asteroids/play/page.tsx`         |
| Fila del catálogo              | `supabase/migrations/<timestamp>_juego_<id>.sql` | seed de `20261211003333_games_y_scores.sql` |
| Portada                        | `.cover-<id>` en `app/globals.css`               | `.cover-asteroids`                          |

## 2. Motor (`games/<id>/`)

- `constants.ts`: resolución lógica fija (`W`, `H`) y todas las constantes del juego de referencia, con los mismos valores si es un port.
- `utils.ts`: helpers puros que usen las entidades.
- `entities.ts` (si aplica): clases con `update(dt)` y `draw(ctx)`; el contexto se recibe por parámetro, no hay globales.
- `input.ts`: `createInput(isActive)` con `keys` y `justPressed` ligados a `window` y `dispose()`. Hace `preventDefault` solo de las teclas del juego (flechas, Espacio…) y nunca si el foco está en un `input`/`textarea` ni si la partida ha terminado.
- `theme.ts`: colores neón del juego (definidos con `/frontend-design`).
- `engine.ts`: estado, `update`, `draw`, bucle y API pública.

Velocidades en unidades/segundo y `dt` con tope (50 ms en ASTEROIDS). Si el original usa ticks o intervalos, el spec dice cómo se convierten sin cambiar la dificultad.

### Contrato público (mismo para todos los juegos)

```ts
export interface <Id>Snapshot {
  score: number;
  lives: number;   // o el equivalente; documenta el mapeo si el juego no tiene vidas
  level: number;   // desde 1
  paused: boolean;
  // ...campos propios (p. ej. tripleShot en ASTEROIDS)
}

export interface <Id>Callbacks {
  onChange(snapshot: <Id>Snapshot): void; // solo cuando cambia algún campo
  onGameOver(finalScore: number): void;
}

export interface <Id>Game {
  pause(): void;
  resume(): void;
  togglePause(): void;
  end(): void;      // FIN: detiene el juego y dispara onGameOver
  restart(): void;  // JUGAR DE NUEVO
  destroy(): void;  // cancela rAF y quita todos los listeners
}

export function create<Id>Game(canvas: HTMLCanvasElement, callbacks: <Id>Callbacks): <Id>Game;
```

Requisitos del motor:

- `onChange` no se emite en cada frame: solo si cambia un campo (valores continuos, como un temporizador, redondeados).
- Pausa con P y Esc, con la API y con `visibilitychange` (al ocultar la pestaña).
- `destroy()` cancela `requestAnimationFrame`, llama a `input.dispose()` y quita `visibilitychange`. React Strict Mode monta dos veces en desarrollo: no puede quedar nada huérfano.
- Estados internos propios (en ASTEROIDS: `'playing' | 'dead' | 'gameover'` más la bandera `paused`).
- El HUD del canvas se conserva (precedente de SPEC 05) y la pantalla GAME OVER muestra la puntuación **sin** el texto de reinicio del original: el reinicio solo ocurre desde el modal. Espacio con el modal abierto no reinicia.
- Si el original usa HUD en el DOM, el spec indica cómo se pinta (canvas o React).

## 3. Reproductor (`components/games/<id>-player.tsx`)

Copia de `asteroids-player.tsx` cambiando solo lo propio del juego. Elementos que no se pueden olvidar:

- `"use client"`; el motor se crea en un `useEffect` con `canvasRef` y se destruye en el cleanup (el cleanup también hace `setFinalScore(null)` y reinicia el estado de guardado, porque Next conserva el estado de la ruta oculta).
- `PlayerHud` (`components/player/player-hud.tsx`) con `name`, `score`, `lives`, `level`, `paused`, `onTogglePause`, `onEnd`, `exitHref="/juegos/<id>"`.
- Estructura `.crt.crt-fit > .crt-screen > <canvas width={W} height={H}>` con el canvas absoluto al 100 %; overlay "EN PAUSA" cuando `snapshot.paused`; `.crt-bottom` con LED, nombre del juego y controles.
- `GameOverModal` (`components/player/game-over-modal.tsx`) cuando hay `finalScore` con `save={{ name, onNameChange, status, onSave }}` y `onRestart`.
- Guardado: `insertScore(createClient(), { gameId: "<id>", name: toPlayerName(name), score })` de `lib/scores.ts` y `lib/supabase/client.ts`; `rememberPlayerName` y `useRememberedPlayerName` de `lib/player-name.ts`; nombre por defecto `remembered ?? user?.name ?? "INVITADO"` recortado a 10.
- Anti-duplicados y carreras: `savingRef` (un solo insert por pulsación) y `roundRef` (se ignora la respuesta de otra partida).
- Estados de guardado `idle | saving | saved | error` con REINTENTAR (los renderiza `GameOverModal`).

## 4. Página (`app/games/<id>/play/page.tsx`)

Server Component con `metadata` (`title: "<TÍTULO> · Arcade Vault"`) que devuelve `<ReproductorDelJuego />`. No lee datos dinámicos (el motor solo corre en el cliente), así que no rompe Cache Components. **Antes de escribirla, leer `node_modules/next/dist/docs/`** (Next 16 tiene cambios incompatibles, ver `AGENTS.md`).

## 5. Base de datos

- Nueva migración con un único `insert into public.games (id, title, short, long, cat, cover, color, plays, playable, sort_order) values (...)`:
  - `playable = true` (la política RLS de `scores` solo acepta inserts de juegos con `playable = true`; sin esto, guardar falla);
  - `plays = '0'` (`best` no se almacena: sale de la vista `games_with_best`);
  - `sort_order` = máximo actual + 1 (es `unique`; el catálogo del contexto de sesión muestra los usados);
  - `cat` ∈ `ARCADE|PUZZLE|SHOOTER|VERSUS`, `color` ∈ `cyan|magenta|yellow|green` (constraints `check`);
  - `cover` = `cover-<id>`.
- Se aplica con el MCP de Supabase (`apply_migration`) y se verifica con `list_tables`/`execute_sql` (count de `games`) y `get_advisors`.
- No cambia el esquema, así que **no** hace falta regenerar `lib/supabase/database.types.ts`.
- El catálogo está cacheado (`getGames()` con `cacheLife("minutes")`): la fila nueva puede tardar unos minutos en aparecer en Biblioteca/Home en un servidor ya arrancado; en `next dev` reiniciar o esperar.

## 6. Lo que llega gratis (el spec lo verifica, no lo implementa)

- `lib/data/games.ts` (`getGames`, `getGame`): Biblioteca, Detalle y Home muestran el juego nuevo.
- `getPlayHref(game)` en `lib/games.ts`: JUGAR y JUGAR AHORA van a `/games/<id>/play` porque `playable` es `true`.
- `app/jugar/[id]/page.tsx` ya excluye los juegos `playable` de `generateStaticParams` y responde 404 con `notFound()`.
- El Detalle renderiza `Leaderboard` solo si `game.playable`.
- `components/hall-of-fame.tsx` crea una pestaña por cada juego `playable` y la pestaña GLOBAL incluye el juego en cada fila.
- `lib/scores.ts` (`fetchTopScores`, `fetchBestMark`, `insertScore`) ya funciona con cualquier `game_id` jugable.

Si al revisar el código estas piezas ya no se comportan así, el spec debe incluir el paso que lo corrija.

## 7. Portada y diseño

- Paso 1 del plan: `.cover-<id>` provisional copiando una portada existente, para que la app siga arrancable.
- Último paso del plan: invocar `/frontend-design` para `theme.ts` (paleta neón sobre el fondo oscuro del vault) y la portada definitiva (SVG inline como `.cover-asteroids`). La portada debe ser distinta de la de cualquier juego simulado parecido.

## 8. Verificación estándar

`npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores; partida completa en `/games/<id>/play`; guardado visible en Detalle, pestaña del juego y GLOBAL (usar Playwright, guardando capturas en `.playwright-screenshots/`, y apagar `next dev` y su `node` hijo al terminar).
