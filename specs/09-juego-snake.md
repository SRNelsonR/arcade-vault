# SPEC 09 — Juego SNAKE jugable en su propia ruta con leaderboard

> **Estado:** Implementado
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** 2026-12-28
> **Objetivo:** Crear el juego `snake` (SNAKE) con los sprites de frutas de `references/source-assets/snake-assets/`, jugable en `/games/snake/play` con el HUD y el modal del vault y su leaderboard en Supabase.

---

## Por qué existe este spec

Es el cuarto juego real de la plataforma, después de ASTEROIDS (SPEC 05), TETRIS (SPEC 07) y ARKANOID (SPEC 08). Es el primero sin juego de referencia: las reglas se definen en este spec. Solo se reciben `fruits.png` y `sprites.js`.

El catálogo ya tiene `serpentina` (SERPENTINA), un juego simulado parecido. SNAKE es un juego distinto, con id, portada, ruta y puntuaciones propias, y `serpentina` no se toca.

`sprites.js` no se puede usar tal cual. Escribe una global en `window` y sus 22 nombres no coinciden con los dibujos (por ejemplo, `banana` recorta una manzana). Las coordenadas sí son correctas.

---

## Alcance

**Dentro:**

- Fila nueva en `public.games` (migración): id `snake`, título `SNAKE`, categoría `ARCADE`, portada `cover-snake-frutas`, color `green`, `plays: '0'`, `playable: true`, `sort_order: 12`, textos `short` y `long` propios.
- Motor en `games/snake/` (TypeScript) con las reglas descritas en este spec.
- API del motor `createSnakeGame(canvas, callbacks)` con `onChange` y `onGameOver` (ver Modelo de datos).
- Copia de `fruits.png` a `public/games/snake/fruits.png`.
- Atlas tipado en `games/snake/sprites.ts` con los 22 recortes y sus nombres corregidos.
- Reproductor `components/games/snake-player.tsx` con `PlayerHud`, botones PAUSA/REANUDAR, FIN y SALIR, CRT, overlay "EN PAUSA" y `GameOverModal` con guardado en Supabase.
- Ruta `app/games/snake/play/page.tsx` (Server Component con `metadata`).
- Controles: flechas y WASD para girar, P o Esc para pausar/reanudar. Las flechas no hacen scroll mientras el juego está montado.
- Pausa automática al ocultarse la pestaña (`visibilitychange`).
- Al salir de la ruta se destruye el motor; la partida se pierde sin guardar.
- HUD del canvas (puntuación y nivel) además del `PlayerHud`.
- Mapeo al `PlayerHud`: Puntuación = `score`, Vidas = `lives` (1 jugando, 0 tras chocar), Nivel = `level`.
- Paleta neón (`theme.ts`) y portada `.cover-snake-frutas` definitiva, diseñadas con `/frontend-design`.

**Fuera de alcance (para otros specs):**

- Sonido.
- Controles táctiles y soporte jugable en móvil.
- Frutas con distinto valor, frutas temporales y power-ups.
- Obstáculos, mapas y selector de dificultad.
- Las filas suave y fotográfica de `fruits.png` como gráficos del juego.
- Supabase Auth: `user_id` queda `null`.
- Anti-trampas, moderación de nombres y paginación del leaderboard.
- Calcular `plays` desde partidas reales.
- Ruta dinámica `/games/[id]/play` y registro de motores.
- Cambios en `serpentina`, en `.cover-snake` y en los demás juegos.
- Tests automatizados.

---

## Modelo de datos

```sql
-- supabase/migrations/20261228000000_juego_snake.sql
insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('snake', 'SNAKE',
   'Come fruta, crece y no te estrelles.',
   'Guía la serpiente con las flechas o WASD y come toda la fruta que puedas. Cada pieza vale 10 puntos y te alarga un tramo. Cada 5 frutas sube el nivel y todo va más rápido. Si tocas un muro o te muerdes, se acabó.',
   'ARCADE', 'cover-snake-frutas', 'green', '0', true, 12);
```

Sin cambios de esquema, RLS ni tipos generados: `scores` ya acepta inserts para cualquier juego con `playable = true`.

```ts
// games/snake/engine.ts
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

export function createSnakeGame(
  canvas: HTMLCanvasElement,
  callbacks: SnakeCallbacks,
): SnakeGame;
```

Recortes de `fruits.png` (fila pixel: `y = 136`, `h = 160`), de izquierda a derecha:

| `x` / `w`  | Nombre    | `x` / `w`  | Nombre    |
| ---------- | --------- | ---------- | --------- |
| 34 / 110   | manzana   | 1906 / 150 | brocoli   |
| 186 / 150  | platano   | 2068 / 170 | sandia    |
| 378 / 110  | pina      | 2250 / 140 | chile     |
| 540 / 130  | uva       | 2432 / 130 | kiwi      |
| 712 / 130  | calabaza  | 2604 / 130 | limon     |
| 894 / 110  | nabo      | 2786 / 110 | naranja   |
| 1066 / 110 | berenjena | 2948 / 130 | durazno   |
| 1228 / 130 | fresa     | 3110 / 150 | cacahuate |
| 1400 / 130 | cereza    | 3302 / 110 | frambuesa |
| 1582 / 110 | zanahoria | 3454 / 150 | tomate    |
| 1734 / 150 | seta      | 3637 / 130 | ensalada  |

Archivos del motor en `games/snake/`:

- `constants.ts`: `W = 800`, `H = 600`, `CELL = 40`, tablero de 20×15, longitud inicial 3, 10 puntos por fruta, 5 frutas por nivel, velocidad inicial 8 pasos/s, +1 por nivel, tope 18.
- `sprites.ts`: atlas de los 22 recortes.
- `utils.ts`: elegir una celda libre al azar y comparar celdas.
- `input.ts`: `createInput(isActive)` con flechas, WASD y P/Esc en `window` y `dispose()`. Hace `preventDefault` solo de las teclas de dirección, y nunca si el foco está en un `input`/`textarea` ni si la partida ha terminado.
- `theme.ts`: colores neón del tablero, la serpiente, el HUD y los overlays.
- `engine.ts`: estado, `update`, `draw`, carga de la imagen, bucle y API pública.

Componentes nuevos o modificados:

- `components/games/snake-player.tsx`: copia `asteroids-player.tsx` cambiando solo lo propio del juego.
- `app/games/snake/play/page.tsx`.
- `app/globals.css`: `.cover-snake-frutas`.

Reglas y convenciones:

- Resolución lógica fija de 800×600; el canvas se escala por CSS al ancho de `.crt-screen`.
- La serpiente empieza quieta con 3 segmentos: cabeza en la celda (10, 7), cola hacia la izquierda. La primera tecla de dirección la pone en marcha. La dirección izquierda se ignora al arrancar.
- Avanza por pasos con un acumulador de tiempo; `dt` en segundos con tope de 50 ms.
- No se puede girar 180 grados. Se encolan como máximo 2 giros, uno por paso, para no perder pulsaciones rápidas.
- La partida termina si la cabeza sale del tablero o entra en el cuerpo. Entrar en la celda que la cola deja libre en ese mismo paso está permitido.
- Hay una sola fruta en el tablero, en una celda libre, con un sprite al azar entre los 22.
- Comer suma 10 puntos y 1 segmento. `level = 1 + floor(frutas / 5)`.
- Si no quedan celdas libres, la partida termina como victoria.
- El sprite se escala a la celda conservando su proporción, con `imageSmoothingEnabled = false`.
- Mientras la imagen no está cargada, o si falla, la fruta se pinta como un círculo.
- Estados internos: `'ready' | 'playing' | 'gameover' | 'win'`, más la bandera `paused`.
- Las puntuaciones se guardan con `insertScore(createClient(), { gameId: "snake", name, score })` de `lib/scores.ts`.
- No se agrega ninguna clave nueva a `localStorage` (se reutiliza `av_player_name`).

---

## Plan de implementación

1. **Catálogo.** Crear la migración con la fila de `snake`, aplicarla con el MCP (`apply_migration`) y añadir un `.cover-snake-frutas` provisional copiando `.cover-snake`. Verificar: `games` tiene 12 filas y la Biblioteca muestra la tarjeta.
2. **Motor, parte 1.** Copiar `fruits.png` a `public/games/snake/`. Crear `constants.ts`, `sprites.ts`, `utils.ts`, `input.ts` y un `theme.ts` provisional en `games/snake/`. Verificar: `npx tsc --noEmit`.
3. **Motor, parte 2.** Crear `engine.ts` con `createSnakeGame`: bucle, movimiento, giros, fruta, colisiones, niveles, pausa (P/Esc y API), `onChange`, `onGameOver`, `visibilitychange` y `destroy`. Verificar: `npx tsc --noEmit`.
4. **Dibujo.** En `engine.ts`, pintar tablero, serpiente, fruta, HUD, aviso de inicio y las pantallas GAME OVER y victoria con la puntuación. Verificar: `npx tsc --noEmit`.
5. **Reproductor y página.** Crear `components/games/snake-player.tsx` y `app/games/snake/play/page.tsx`. Leer antes `node_modules/next/dist/docs/` sobre rutas y Client Components. Verificar: se juega una partida completa en `/games/snake/play` y JUGAR AHORA navega allí.
6. **Leaderboard.** Comprobar que Detalle, pestaña del Salón y GLOBAL muestran el juego y la puntuación guardada; corregir lo que no. Verificar: guardar una partida crea una fila en `scores` con `game_id = 'snake'`.
7. **Diseño.** Invocar `/frontend-design` para `theme.ts`, el dibujo de la serpiente y la portada definitiva `.cover-snake-frutas`. Verificar: `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

**Comunes a todo juego real:**

- [x] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [x] La migración está en `supabase/migrations/` y aplicada; `games` tiene 12 filas y `snake` tiene `playable = true`.
- [x] La Biblioteca muestra 12 tarjetas; SNAKE aparece con el chip `ARCADE` y su portada no es igual a la de SERPENTINA.
- [x] `/juegos/snake` muestra el Detalle y JUGAR AHORA navega a `/games/snake/play`.
- [x] `/jugar/snake` muestra la página 404 del vault.
- [x] Los juegos simulados siguen igual (`/jugar/serpentina` sin cambios y sin ofrecer guardar).
- [x] P, Esc y el botón PAUSA congelan el juego y muestran "EN PAUSA"; el botón cambia a REANUDAR; repetirlo reanuda.
- [x] Cambiar de pestaña del navegador pausa el juego.
- [x] Con el juego montado, las flechas no hacen scroll de la página, y en el input del modal se pueden escribir W, A, S, D y P.
- [x] El HUD del canvas y el de React muestran la misma puntuación y nivel.
- [x] Al terminar la partida, el canvas muestra la puntuación final sin texto de reinicio.
- [x] Terminar la partida, o pulsar FIN, abre el modal "FIN DEL JUEGO" con la puntuación final.
- [x] GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id = 'snake'` y `user_id` nulo.
- [x] Pulsar GUARDAR dos veces seguidas crea una sola fila.
- [x] Sin conexión, guardar muestra un error y conserva la puntuación; REINTENTAR la guarda al volver la conexión.
- [x] La puntuación guardada aparece en `/juegos/snake`, en la pestaña `SNAKE` de `/salon` y en GLOBAL (con el juego indicado).
- [x] Sin puntuaciones, el Detalle y el Salón muestran "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA".
- [x] Las puntuaciones de `snake` no aparecen en ningún otro juego.
- [x] El nombre guardado se precarga en la partida siguiente (`av_player_name`).
- [x] JUGAR DE NUEVO reinicia con puntuación 0, Vidas 1, Nivel 01 y la serpiente quieta con 3 segmentos.
- [x] Espacio con el modal abierto no reinicia la partida.
- [x] Tras salir con SALIR, pulsar flechas en otra página no lanza errores y la página hace scroll con normalidad.
- [x] Recargar `/games/snake/play` no produce errores de hydration en la consola.

**Específicos del juego:**

- [x] Al cargar, la serpiente tiene 3 segmentos y no se mueve hasta pulsar una tecla de dirección.
- [x] Al arrancar, ← y A no hacen nada.
- [x] Las flechas y WASD giran la serpiente.
- [x] Pulsar la dirección contraria a la actual no la gira.
- [x] Pulsar dos giros seguidos dentro de un mismo paso aplica ambos, en pasos consecutivos.
- [x] Salir por cualquiera de los cuatro bordes termina la partida.
- [x] Morderse el cuerpo termina la partida; seguir a la punta de la cola no.
- [x] Comer una fruta suma 10 puntos y alarga la serpiente 1 segmento.
- [x] La fruta nueva aparece siempre en una celda no ocupada por la serpiente.
- [x] La 5.ª fruta sube a Nivel 02; la velocidad es de 8 pasos/s en el nivel 1, sube 1 por nivel y no pasa de 18.
- [x] Cada fruta muestra un solo sprite completo de la fila pixel, sin deformar ni recortes del vecino.
- [x] `/games/snake/fruits.png` carga sin 404.
- [x] El juego no reproduce sonidos.

---

## Decisiones tomadas y descartadas

- **Sí:** juego nuevo `snake` (SNAKE) con ruta y puntuaciones propias. **No:** reutilizar o renombrar `serpentina`, ni llamarlo `vibora`.
- **Sí:** portada `cover-snake-frutas`. La clase `.cover-snake` ya la usa `serpentina`, así que no se sigue la convención `cover-<id>`.
- **Sí:** página y reproductor propios. **No:** ruta dinámica con registro de motores.
- **Sí:** `/jugar/snake` da 404.
- **Sí:** chocar con un muro termina la partida. **No:** atravesar al lado opuesto.
- **Sí:** toda fruta vale 10 puntos. **No:** valores distintos ni frutas temporales.
- **Sí:** nivel cada 5 frutas, con más velocidad.
- **Sí:** una sola vida. **No:** tres vidas.
- **Sí:** flechas y WASD.
- **Sí:** tablero de 20×15 con celdas de 40 px. **No:** 32×24.
- **Sí:** la partida empieza con la primera tecla.
- **Sí:** usar la fila pixel de `fruits.png`. **No:** frutas dibujadas en el canvas. Los sprites proceden del Snake de Google (Spriters Resource); el usuario lo sabe y asume el riesgo de copyright.
- **Sí:** nombres de sprites corregidos en `sprites.ts`. `references/` no se modifica.
- **Sí:** se usan los 22 sprites, incluidas verduras, seta y ensalada.
- **Sí:** tablero lleno cuenta como victoria.
- **Sí:** conservar el HUD del canvas junto al `PlayerHud`; GAME OVER sin texto de reinicio.
- **Sí:** solo puntuaciones reales (Supabase), guardadas al confirmar en el modal.
- **No:** controles táctiles ni sonido (otro spec).

---

## Riesgos identificados

| Riesgo                                                                    | Mitigación                                                                                                           |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Los sprites son arte de Google                                            | Aceptado por el usuario. Cambiarlos solo afecta a `sprites.ts`, al PNG y al dibujo de la fruta.                      |
| Listeners o rAF que sobreviven al desmontar (Strict Mode monta dos veces) | `destroy()` cancela el rAF y llama a `input.dispose()`; el motor se crea en `useEffect` y se destruye en su cleanup. |
| `onChange` en cada frame provoca 60 renders por segundo                   | Emitir solo cuando cambia `score`, `lives`, `level` o `paused`.                                                      |
| Capturar flechas y WASD rompe la escritura en el input del modal          | Ignorar las teclas cuando el foco está en un `input` o la partida ha terminado.                                      |
| La imagen tarda o falla al cargar                                         | La fruta se pinta como un círculo y el juego sigue.                                                                  |
| El HUD del canvas tapa la fila superior del tablero                       | Pintarlo semitransparente; revisarlo en el paso de diseño.                                                           |
| El catálogo está cacheado y la fila nueva tarda en verse                  | Aceptado (`cacheLife("minutes")`); verificar tras reiniciar o esperar.                                               |

---

## Lo que **no** está en este spec

- Sonido y controles táctiles.
- Frutas especiales, power-ups, obstáculos y selector de dificultad.
- Supabase Auth, anti-trampas y moderación.
- Contador real de partidas (`plays`).
- Ruta dinámica de juegos.
- Cambios en los demás juegos y tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
