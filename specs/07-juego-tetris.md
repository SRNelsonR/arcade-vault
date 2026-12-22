# SPEC 07 — Juego TETRIS jugable en su propia ruta con leaderboard

> **Estado:** Implementado
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** 2026-12-18
> **Objetivo:** Portar a TypeScript el juego de `references/started-games/03-tetris/` como el juego nuevo `tetris` (TETRIS), jugable en `/games/tetris/play` con el HUD y el modal del vault y su leaderboard en Supabase.

---

## Por qué existe este spec

Es el segundo juego real de la plataforma, después de ASTEROIDS (SPEC 05), y el primero que usa el leaderboard de Supabase desde el día uno (SPEC 06). El juego de referencia es un único `game.js` con globales, un `keydown` en `document`, el estado suelto en variables de módulo y un panel lateral en el DOM (SCORE, LINES, LEVEL, NEXT, controles y toggle claro/oscuro): no se puede montar tal cual en un Client Component.

El catálogo ya tiene `caida` (CAÍDA), un juego simulado parecido. El usuario decidió que TETRIS es un juego distinto, con id, portada, ruta y puntuaciones propias, y que `caida` no se toca (ver SPEC 05: reutilizarlo mezclaría puntuaciones).

Dos particularidades del original condicionan el spec: `game.js` tiene **8 piezas** (la octava es la "N", una tuerca 3×3 que el `README` no menciona) y **no tiene vidas**.

---

## Alcance

**Dentro:**

- Fila nueva en `public.games` (migración): id `tetris`, título `TETRIS`, categoría `PUZZLE`, portada `cover-tetris`, color `cyan`, `plays: '0'`, `playable: true`, `sort_order: 10`, textos `short` y `long` propios.
- Motor en `games/tetris/` (TypeScript), port fiel de `game.js`: mismo tablero 10×20, las 8 piezas (I, O, T, S, Z, J, L y N-tuerca, cada una con probabilidad 1/8), rotación horaria con wall kicks `[0, -1, 1, -2, 2]`, pieza fantasma (`globalAlpha = 0.2`), puntuación, niveles y velocidad.
- API del motor `createTetrisGame(canvas, callbacks)` con `onChange` y `onGameOver` (ver Modelo de datos).
- Reproductor `components/games/tetris-player.tsx` con `PlayerHud`, botones PAUSA/REANUDAR, FIN y SALIR, CRT, overlay "EN PAUSA" y `GameOverModal` con guardado en Supabase.
- Ruta `app/games/tetris/play/page.tsx` (Server Component con `metadata`).
- Controles: ← / → mover, ↑ o X rotar, ↓ bajar (soft drop), Espacio caída instantánea (hard drop), P o Esc pausar/reanudar. Flechas y Espacio no hacen scroll mientras el juego está montado.
- Pausa automática al ocultarse la pestaña (`visibilitychange`).
- Al salir de la ruta se destruye el motor; la partida se pierde sin guardar.
- Layout dentro de `.crt-screen` (4:3): el canvas del tablero (300×600 lógicos) a altura completa y, a su derecha, el panel lateral del original reproducido tal cual en React: SCORE, LINES, LEVEL, NEXT y CONTROLS, en ese orden y con las mismas etiquetas. El grupo tablero + panel queda centrado en la pantalla.
- El canvas pinta solo el tablero, la cuadrícula, las piezas fijadas, la pieza actual, la fantasma y la pantalla GAME OVER con la puntuación, sin texto de reinicio. El HUD propio del juego es el panel lateral de React (se conserva tal cual está en el original); además se usa el `PlayerHud` del vault, así que puntuación y nivel aparecen en los dos.
- NEXT se dibuja en React con celdas HTML/CSS a partir de `snapshot.next` (sin segundo canvas), con el mismo centrado en una cuadrícula de 4×4 que el original.
- Mapeo al `PlayerHud`: Puntuación = `score`, Nivel = `level`, Vidas = `—` (el juego no tiene vidas). Para ello `PlayerHud` admite `lives: number | null` y muestra `—` cuando es `null`.
- Paleta neón (`theme.ts`) y portada `.cover-tetris` definitiva, diseñadas con `/frontend-design`. La pieza N-tuerca conserva un tono metálico/gris distinguible de las otras siete.

**Fuera de alcance (para otros specs):**

- Controles táctiles y soporte jugable en móvil.
- Sonido.
- Supabase Auth: `user_id` queda `null`.
- Anti-trampas, moderación de nombres y paginación del leaderboard.
- Calcular `plays` desde partidas reales.
- Ruta dinámica `/games/[id]/play` y registro de motores.
- Cambios en `caida` y en los demás juegos.
- Cambios de reglas, constantes o dificultad del original.
- Toggle claro/oscuro del original y su clave `tetris-theme` en `localStorage`.
- Los archivos ajenos al juego de la carpeta de referencia (`CLAUDE.md`, `.github/`, `.Claude/`).
- Tests automatizados.

---

## Modelo de datos

```sql
-- supabase/migrations/20261218000000_juego_tetris.sql
insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('tetris', 'TETRIS',
   'Encaja las piezas y limpia líneas antes de que el tablero se llene.',
   'Ocho piezas caen sobre un tablero de 10×20: siete geométricas y una tuerca metálica que llega cuando menos la esperas. Muévelas, rótalas y déjalas caer para completar líneas. Cada 10 líneas sube el nivel y la caída se acelera. Apunta con la pieza fantasma y planea con la vista previa.',
   'PUZZLE', 'cover-tetris', 'cyan', '0', true, 10);
```

Sin cambios de esquema, RLS ni tipos generados: `scores` ya acepta inserts para cualquier juego con `playable = true`.

```ts
// games/tetris/engine.ts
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
): TetrisGame;
```

Archivos del motor en `games/tetris/`:

- `constants.ts`: `COLS = 10`, `ROWS = 20`, `BLOCK = 30`, `W = 300`, `H = 600`, `PIECES` (8 matrices), `LINE_SCORES = [0, 100, 300, 500, 800]`, ritmo de caída (1000 ms, −90 ms por nivel, mínimo 100 ms), `KICKS = [0, -1, 1, -2, 2]`.
- `utils.ts`: `createBoard`, `randomPiece`, `rotateCW`, `collide`, funciones puras que reciben el tablero por parámetro.
- `input.ts`: `createInput(isActive, actions)` ligado a `window` con `dispose()`. Ejecuta cada `keydown` (incluida la repetición del teclado, como el original). Hace `preventDefault` solo de ← → ↑ ↓ y Espacio, y nunca si el foco está en un `input`/`textarea` ni si la partida ha terminado.
- `theme.ts`: colores neón por pieza (índices 1–8), cuadrícula, fantasma y GAME OVER.
- `engine.ts`: estado (`board`, `current`, `next`, `score`, `lines`, `level`), `update`, `draw`, bucle y API pública.

Componentes nuevos o modificados:

- `components/games/tetris-player.tsx`: reproductor; copia `asteroids-player.tsx` cambiando solo lo propio del juego.
- `components/games/tetris-next-piece.tsx`: dibuja la pieza `snapshot.next` en una cuadrícula 4×4 con los colores de `theme.ts`.
- `components/player/player-hud.tsx`: `lives: number | null`.
- `app/globals.css`: `.cover-tetris`, `.tetris-stage` (grupo tablero + panel) y `.tetris-panel` (SCORE, LINES, LEVEL, NEXT, CONTROLS).

Convenciones:

- Resolución lógica fija de 300×600. El canvas se escala por CSS a la altura completa de `.crt-screen` con proporción 1:2; el panel React ocupa el resto del ancho.
- Tiempo en ms con acumulador, como el original: `dropAccum += dt` y, al alcanzar `dropInterval`, la pieza baja una fila o se fija; a lo sumo una fila por frame. `lastTime` se reinicia al reanudar para no acumular el tiempo en pausa.
- Estados internos: `'playing' | 'gameover'`, más la bandera `paused`. El fin llega cuando una pieza recién generada colisiona al aparecer, o con `end()`.
- Puntuación: líneas `LINE_SCORES[n] × level` (con el nivel previo a recalcularlo, como el original), +2 por celda en hard drop, +1 por fila en soft drop. Si ↓ no puede bajar, fija la pieza sin sumar.
- `onChange` se emite solo si cambia `score`, `lines`, `level`, `next` o `paused`.
- Las puntuaciones se guardan con `insertScore(createClient(), { gameId: "tetris", name, score })` de `lib/scores.ts`.
- No se agrega ninguna clave nueva a `localStorage` (se reutiliza `av_player_name`).

---

## Plan de implementación

1. **Catálogo.** Crear la migración con la fila de `tetris`, aplicarla con el MCP (`apply_migration`) y añadir un `.cover-tetris` provisional copiando `.cover-tetro`. Verificar: `games` tiene 10 filas y la Biblioteca muestra la tarjeta.
2. **PlayerHud sin vidas.** En `components/player/player-hud.tsx`, aceptar `lives: number | null` y mostrar `—` cuando es `null`. Verificar: `npx tsc --noEmit` y `/games/asteroids/play` y `/jugar/caida` se ven igual.
3. **Motor, parte 1.** Crear `constants.ts`, `utils.ts`, `input.ts` y `theme.ts` provisional en `games/tetris/`, portados de `game.js` con tipos. Verificar: `npx tsc --noEmit`.
4. **Motor, parte 2.** Crear `engine.ts` con `createTetrisGame`: bucle, caída, rotación con wall kicks, hard y soft drop, limpieza de líneas, puntuación, niveles, pieza fantasma, pausa (P/Esc y API), `onChange`, `onGameOver`, `visibilitychange` y `destroy`. Portar la pantalla GAME OVER del canvas sin texto de reinicio. Verificar: `npx tsc --noEmit`.
5. **Reproductor y página.** Crear `components/games/tetris-player.tsx`, `components/games/tetris-next-piece.tsx`, `.tetris-stage` y `.tetris-panel` en `app/globals.css`, y `app/games/tetris/play/page.tsx`. Leer antes `node_modules/next/dist/docs/` sobre rutas y Client Components. Verificar: se juega una partida completa en `/games/tetris/play` y JUGAR AHORA navega allí.
6. **Leaderboard.** Comprobar que Detalle, pestaña del Salón y GLOBAL muestran el juego y la puntuación guardada; corregir lo que no. Verificar: guardar una partida crea una fila en `scores` con `game_id = 'tetris'`.
7. **Diseño.** Invocar `/frontend-design` para `theme.ts`, el panel lateral y la portada definitiva `.cover-tetris`. Verificar: `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

**Comunes a todo juego real:**

- [x] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [x] La migración está en `supabase/migrations/` y aplicada; `games` tiene 10 filas y `tetris` tiene `playable = true`.
- [x] La Biblioteca muestra 10 tarjetas; TETRIS aparece con el chip `PUZZLE` y su portada no es igual a la de CAÍDA.
- [x] `/juegos/tetris` muestra el Detalle y JUGAR AHORA navega a `/games/tetris/play`.
- [x] `/jugar/tetris` muestra la página 404 del vault.
- [x] Los juegos simulados siguen igual (`/jugar/caida` sin cambios y sin ofrecer guardar).
- [x] P, Esc y el botón PAUSA congelan el juego y muestran "EN PAUSA"; el botón cambia a REANUDAR; repetirlo reanuda.
- [x] Cambiar de pestaña del navegador pausa el juego.
- [x] Con el juego montado, las flechas y Espacio no hacen scroll de la página y escribir en el input del modal funciona.
- [x] Al terminar la partida, el canvas pinta GAME OVER con la puntuación y sin texto de reinicio.
- [x] Terminar la partida, o pulsar FIN, abre el modal "FIN DEL JUEGO" con la puntuación final.
- [x] GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id = 'tetris'` y `user_id` nulo.
- [x] Pulsar GUARDAR dos veces seguidas crea una sola fila.
- [x] Sin conexión, guardar muestra un error y conserva la puntuación; REINTENTAR la guarda al volver la conexión.
- [x] La puntuación guardada aparece en `/juegos/tetris`, en la pestaña `TETRIS` de `/salon` y en GLOBAL (con el juego indicado).
- [x] Sin puntuaciones, el Detalle y el Salón muestran "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA".
- [x] Las puntuaciones de `tetris` no aparecen en ningún otro juego, ni las de otros juegos en `tetris`.
- [x] El nombre guardado se precarga en la partida siguiente (`av_player_name`).
- [x] JUGAR DE NUEVO reinicia con tablero vacío, puntuación 0, 0 líneas y Nivel 01.
- [x] Espacio con el modal abierto no reinicia la partida.
- [x] Tras salir con SALIR, pulsar flechas o Espacio en otra página no lanza errores y la página hace scroll con normalidad.
- [x] Recargar `/games/tetris/play` no produce errores de hydration en la consola.

**Específicos del juego:**

- [x] El tablero tiene 10 columnas × 20 filas y el canvas lógico es de 300×600.
- [x] `PIECES` tiene 8 tipos y, en partidas largas, aparece la pieza N (anillo 3×3 gris) además de I, O, T, S, Z, J y L.
- [x] ← y → mueven la pieza una columna y no la sacan del tablero ni la meten en bloques fijados.
- [x] ↑ y X rotan la pieza en sentido horario; pegada a la pared, la rotación se resuelve con el desplazamiento de `[0, -1, 1, -2, 2]` si cabe.
- [x] ↓ baja la pieza una fila y suma 1 punto; si no puede bajar, la fija sin sumar.
- [x] Espacio deja caer la pieza hasta la fantasma, la fija y suma 2 puntos por cada celda recorrida.
- [x] La pieza fantasma se pinta con opacidad 0,2 en la posición donde aterrizaría la pieza actual.
- [x] Completar 1, 2, 3 y 4 líneas a la vez en Nivel 1 suma 100, 300, 500 y 800 puntos; en Nivel 2 suma el doble.
- [x] Cada línea completada se elimina, las superiores bajan y el HUD de LINES suma las líneas eliminadas.
- [x] Al llegar a 10 líneas el nivel pasa a 02 en el `PlayerHud`; el intervalo de caída es `max(100, 1000 − (nivel − 1) × 90)` ms.
- [x] Con una pieza cayendo, EN PAUSA detiene la caída y al reanudar la pieza no salta filas por el tiempo en pausa.
- [x] Si una pieza recién generada colisiona al aparecer, la partida termina y se abre el modal.
- [x] El panel NEXT muestra la misma pieza (y los mismos colores) que aparece después de fijar la actual.
- [x] El `PlayerHud` muestra Puntuación y Nivel iguales a los del estado del motor y Vidas como `—`.
- [x] El panel lateral muestra, en este orden, SCORE, LINES, LEVEL, NEXT y CONTROLS, con las etiquetas del original.
- [x] SCORE, LINES y LEVEL del panel coinciden con los del estado del motor, y SCORE y LEVEL con los del `PlayerHud`.
- [ ] CONTROLS lista ← → mover, ↑ rotar, ↓ bajar, Espacio caída y P pausa.
- [x] No existe toggle claro/oscuro y no se escribe `tetris-theme` en `localStorage`.

---

## Decisiones tomadas y descartadas

- **Sí:** juego nuevo `tetris` (TETRIS) con ruta, portada y puntuaciones propias. **No:** reutilizar o renombrar `caida`; mezclaría puntuaciones.
- **Sí:** el nombre `tetris` (id y título) es decisión explícita del usuario, confirmada dos veces. **No:** `cascada` o `apilador`, los nombres genéricos propuestos. Queda registrado que "Tetris" es una marca comercial y que el proyecto prefiere nombres genéricos para los juegos del vault; si hace falta, se puede renombrar con una migración y una portada nueva.
- **Sí:** página y reproductor propios (`app/games/tetris/play`, `components/games/tetris-player.tsx`). **No:** ruta dinámica con registro de motores.
- **Sí:** `/jugar/tetris` da 404. El juego real nunca pasa por el reproductor simulado.
- **Sí:** port a TypeScript con API `createTetrisGame`; permite limpiar listeners y rAF al desmontar. **No:** iframe con el juego estático.
- **Sí:** port fiel con las 8 piezas, incluida la N-tuerca (1/8 de probabilidad). **No:** quitarla para seguir el `README` (que dice 7): el código real es la referencia.
- **Sí:** canvas vertical de 300×600 con el panel lateral del original (SCORE, LINES, LEVEL, NEXT, CONTROLS) en React. **No:** canvas 800×600 con el panel pintado dentro; decisión del usuario.
- **Sí:** conservar el HUD propio del juego tal cual está en el original y adaptar solo lo necesario para el vault. Decisión del usuario: el panel no se recorta. Es el mismo patrón de doble HUD de SPEC 05 (HUD del juego + `PlayerHud`).
- **No:** dejar el panel solo con LINES y NEXT y mover score y level al `PlayerHud`: era la propuesta inicial y el usuario la rechazó.
- **Sí:** NEXT con celdas HTML/CSS desde `snapshot.next`. **No:** segundo canvas: evita otro ref, otro contexto y otro ciclo de dibujo.
- **Sí:** Vidas = `—` y `PlayerHud` con `lives: number | null`. **No:** inventar vidas ni ocultar el campo.
- **Sí:** solo flechas, X, Espacio y P del original, más Esc para pausar (patrón del vault). **No:** nuevas teclas.
- **Sí:** repetición del teclado del SO para mover y bajar, como el original (`keydown` directo). **No:** auto-repeat propio (DAS/ARR): sería cambiar la jugabilidad.
- **Sí:** tiempo en ms con acumulador, sin tope de `dt`, y `lastTime` reiniciado al reanudar. Conserva el ritmo exacto del original.
- **Sí:** conservar los valores del original, también `LINE_SCORES × nivel previo` al limpiar líneas. **No:** corregir cualquier peculiaridad del original.
- **Sí:** GAME OVER en el canvas, bajo el modal, sin el texto de reinicio. Espacio no reinicia.
- **Sí:** solo puntuaciones reales (Supabase), guardadas al confirmar en el modal. **No:** filas inventadas ni `localStorage`.
- **Sí:** pausa automática con `visibilitychange`; el modal no se cierra con Espacio.
- **No:** toggle claro/oscuro del original, controles táctiles ni sonido (otro spec).

---

## Riesgos identificados

| Riesgo                                                                           | Mitigación                                                                                                           |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Listeners o rAF que sobreviven al desmontar (Strict Mode monta dos veces)        | `destroy()` cancela el rAF y llama a `input.dispose()`; el motor se crea en `useEffect` y se destruye en su cleanup. |
| `onChange` en cada frame provoca 60 renders por segundo                          | Emitir solo cuando cambia `score`, `lines`, `level`, `next` o `paused`.                                              |
| Bloquear el scroll con `preventDefault` rompe la escritura en el input del modal | Ignorar las teclas cuando el foco está en un `input` o el juego está terminado.                                      |
| El catálogo está cacheado y la fila nueva tarda en verse                         | Aceptado (`cacheLife("minutes")`); verificar tras reiniciar o esperar.                                               |
| El tablero 1:2 no cabe bien en la pantalla CRT 4:3 en anchos pequeños            | El canvas toma la altura de `.crt-screen` y el panel se reduce; comprobar a 360 px y a escritorio.                   |
| Cambiar `PlayerHud` rompe ASTEROIDS o los reproductores simulados                | `lives: number \| null` es compatible hacia atrás; verificar `/games/asteroids/play` y `/jugar/caida` en el paso 2.  |
| La repetición del teclado hace subir de golpe la puntuación con ↓                | Es el comportamiento del original (+1 por pulsación o repetición); se conserva y se documenta en los criterios.      |
| Tiempo en pausa o pestaña oculta acumulado en `dropAccum`                        | Pausar con `visibilitychange` y reiniciar `lastTime` al reanudar.                                                    |

---

## Lo que **no** está en este spec

- Controles táctiles y sonido.
- Supabase Auth, anti-trampas y moderación.
- Contador real de partidas (`plays`).
- Ruta dinámica de juegos.
- Toggle claro/oscuro del original.
- Cambios en los demás juegos (incluido `caida`) y tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
