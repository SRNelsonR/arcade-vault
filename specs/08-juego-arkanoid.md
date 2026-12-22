# SPEC 08 — Juego ARKANOID jugable en su propia ruta con leaderboard

> **Estado:** Implementado
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** 2026-12-21
> **Objetivo:** Portar a TypeScript el juego de `references/started-games/04-arkanoid/` como el juego nuevo `arkanoid` (ARKANOID), jugable en `/games/arkanoid/play` con el HUD y el modal del vault y su leaderboard en Supabase.

---

## Por qué existe este spec

Es el tercer juego real de la plataforma, después de ASTEROIDS (SPEC 05) y TETRIS (SPEC 07). El original usa variables globales, listeners en `document` y en el canvas, un bucle que nunca se cancela y un spritesheet cargado por ruta relativa: no se puede montar tal cual en un Client Component.

El catálogo ya tiene `bloque-buster` (BLOQUE BUSTER), un juego simulado parecido. ARKANOID es un juego distinto, con id, portada, ruta y puntuaciones propias, y `bloque-buster` no se toca (reutilizarlo mezclaría puntuaciones).

El original permite saltar de nivel desde la pausa. Eso deja repetir niveles y sumar puntos sin límite, así que el port no lo incluye.

---

## Alcance

**Dentro:**

- Fila nueva en `public.games` (migración): id `arkanoid`, título `ARKANOID`, categoría `ARCADE`, portada `cover-arkanoid`, color `yellow`, `plays: '0'`, `playable: true`, `sort_order: 11`, textos `short` y `long` propios.
- Motor en `games/arkanoid/` (TypeScript), port de `game.js` y `levels.js`: mismas medidas, velocidades, colisiones, vidas, puntuación y los 5 niveles.
- API del motor `createArkanoidGame(canvas, callbacks)` con `onChange` y `onGameOver` (ver Modelo de datos).
- Gráficos redibujados en neón sobre el canvas (paleta, pelota, bloques y explosiones de 4 fotogramas), sin spritesheet ni otros recursos externos.
- Reproductor `components/games/arkanoid-player.tsx` con `PlayerHud`, botones PAUSA/REANUDAR, FIN y SALIR, CRT, overlay "EN PAUSA" y `GameOverModal` con guardado en Supabase.
- Ruta `app/games/arkanoid/play/page.tsx` (Server Component con `metadata`).
- Controles: ratón o ← → para mover la paleta, P o Esc para pausar/reanudar. Las flechas no hacen scroll mientras el juego está montado.
- En pausa y con la partida terminada, ni el ratón ni las flechas mueven la paleta.
- Pausa automática al ocultarse la pestaña (`visibilitychange`).
- Al salir de la ruta se destruye el motor; la partida se pierde sin guardar.
- HUD del canvas (puntuación, nivel y vidas como iconos de pelota) además del `PlayerHud`.
- Mapeo al `PlayerHud`: Puntuación = `score`, Vidas = `lives`, Nivel = `level`.
- La partida termina sin vidas (GAME OVER) o al completar el nivel 5 (victoria). En ambos casos el canvas muestra la puntuación final y se abre el modal.
- Paleta neón (`theme.ts`) y portada `.cover-arkanoid` definitiva, diseñadas con `/frontend-design`.

**Fuera de alcance (para otros specs):**

- Sonido (los dos mp3 del original no se copian).
- Controles táctiles y soporte jugable en móvil.
- Selector de nivel del overlay de pausa.
- Spritesheet del original.
- Ángulo de rebote según el punto de impacto en la paleta.
- Niveles nuevos o bucle infinito tras el nivel 5.
- Supabase Auth: `user_id` queda `null`.
- Anti-trampas, moderación de nombres y paginación del leaderboard.
- Calcular `plays` desde partidas reales.
- Ruta dinámica `/games/[id]/play` y registro de motores.
- Cambios en `bloque-buster` y en los demás juegos.
- Los archivos ajenos al juego de la carpeta de referencia (`CLAUDE.md`, `.claude/`, `.agents/`, `specs/`).
- Tests automatizados.

---

## Modelo de datos

```sql
-- supabase/migrations/20261221000000_juego_arkanoid.sql
insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('arkanoid', 'ARKANOID',
   'Rompe los cinco muros sin dejar caer la pelota.',
   'Mueve la paleta con el ratón o las flechas y mantén la pelota en juego. Cada bloque vale 10 puntos. Cinco muros distintos, cada uno más rápido que el anterior, y solo tres vidas para derribarlos todos.',
   'ARCADE', 'cover-arkanoid', 'yellow', '0', true, 11);
```

Sin cambios de esquema, RLS ni tipos generados: `scores` ya acepta inserts para cualquier juego con `playable = true`.

```ts
// games/arkanoid/engine.ts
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

export function createArkanoidGame(
  canvas: HTMLCanvasElement,
  callbacks: ArkanoidCallbacks,
): ArkanoidGame;
```

Archivos del motor en `games/arkanoid/`:

- `constants.ts`: `W = 800`, `H = 600`; paleta 81×14 en `y = 560` a 400 px/s; pelota 16×16 con velocidad base `vx = 200`, `vy = -300`; bloques de 64×24 con origen en (80, 80); 3 vidas; 10 puntos por bloque; explosión de 150 ms.
- `levels.ts`: los 5 niveles de `levels.js`, con los mismos patrones, colores y multiplicadores de velocidad (1, 1.10, 1.21, 1.33, 1.46).
- `utils.ts`: colisión AABB y limitación de la paleta al ancho del canvas.
- `input.ts`: `createInput(canvas, isActive)` con las flechas y P/Esc en `window`, `mousemove` en el canvas y `dispose()`. Hace `preventDefault` solo de ← y →, y nunca si el foco está en un `input`/`textarea` ni si la partida ha terminado.
- `theme.ts`: colores neón de los 7 tipos de bloque (`red`, `yellow`, `cyan`, `magenta`, `hotpink`, `green`, `gray`), paleta, pelota, HUD y overlays.
- `engine.ts`: estado, `update`, `draw`, bucle y API pública.

Componentes nuevos o modificados:

- `components/games/arkanoid-player.tsx`: copia `asteroids-player.tsx` cambiando solo lo propio del juego.
- `app/games/arkanoid/play/page.tsx`.
- `app/globals.css`: `.cover-arkanoid`.

Convenciones:

- Resolución lógica fija de 800×600; el canvas se escala por CSS al ancho de `.crt-screen`. La posición del ratón se convierte a coordenadas lógicas.
- Velocidades en px/s y `dt` en segundos con tope de 50 ms.
- Estados internos: `'playing' | 'gameover' | 'win'`, más la bandera `paused`.
- Como en el original: la pelota sale sola al empezar, al cambiar de nivel y al perder una vida; los muros y el techo la reflejan; la paleta y los bloques solo invierten `vy`; se rompe como máximo un bloque por frame.
- El nivel 5 completo da 2080 puntos: 208 bloques en total.
- Las puntuaciones se guardan con `insertScore(createClient(), { gameId: "arkanoid", name, score })` de `lib/scores.ts`.
- No se agrega ninguna clave nueva a `localStorage` (se reutiliza `av_player_name`).

---

## Plan de implementación

1. **Catálogo.** Crear la migración con la fila de `arkanoid`, aplicarla con el MCP (`apply_migration`) y añadir un `.cover-arkanoid` provisional copiando `.cover-bricks`. Verificar: `games` tiene 11 filas y la Biblioteca muestra la tarjeta.
2. **Motor, parte 1.** Crear `constants.ts`, `levels.ts`, `utils.ts`, `input.ts` y un `theme.ts` provisional en `games/arkanoid/`. Verificar: `npx tsc --noEmit`.
3. **Motor, parte 2.** Crear `engine.ts` con `createArkanoidGame`: bucle, paleta, pelota, colisiones, vidas, niveles, victoria, pausa (P/Esc y API), `onChange`, `onGameOver`, `visibilitychange` y `destroy`. Verificar: `npx tsc --noEmit`.
4. **Dibujo.** En `engine.ts`, pintar bloques, paleta, pelota, explosiones, HUD y las pantallas GAME OVER y victoria con la puntuación. Verificar: `npx tsc --noEmit`.
5. **Reproductor y página.** Crear `components/games/arkanoid-player.tsx` y `app/games/arkanoid/play/page.tsx`. Leer antes `node_modules/next/dist/docs/` sobre rutas y Client Components. Verificar: se juega una partida completa en `/games/arkanoid/play` y JUGAR AHORA navega allí.
6. **Leaderboard.** Comprobar que Detalle, pestaña del Salón y GLOBAL muestran el juego y la puntuación guardada; corregir lo que no. Verificar: guardar una partida crea una fila en `scores` con `game_id = 'arkanoid'`.
7. **Diseño.** Invocar `/frontend-design` para `theme.ts`, el dibujo de las figuras y la portada definitiva `.cover-arkanoid`. Verificar: `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

**Comunes a todo juego real:**

- [x] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [x] La migración está en `supabase/migrations/` y aplicada; `games` tiene 11 filas y `arkanoid` tiene `playable = true`.
- [x] La Biblioteca muestra 11 tarjetas; ARKANOID aparece con el chip `ARCADE` y su portada no es igual a la de BLOQUE BUSTER.
- [x] `/juegos/arkanoid` muestra el Detalle y JUGAR AHORA navega a `/games/arkanoid/play`.
- [x] `/jugar/arkanoid` muestra la página 404 del vault.
- [x] Los juegos simulados siguen igual (`/jugar/bloque-buster` sin cambios y sin ofrecer guardar).
- [x] P, Esc y el botón PAUSA congelan el juego y muestran "EN PAUSA"; el botón cambia a REANUDAR; repetirlo reanuda.
- [x] Cambiar de pestaña del navegador pausa el juego.
- [x] Con el juego montado, las flechas no hacen scroll de la página y escribir en el input del modal funciona.
- [x] El HUD del canvas y el de React muestran la misma puntuación, nivel y vidas.
- [x] Al terminar la partida, el canvas muestra la puntuación final sin texto de reinicio.
- [x] Terminar la partida, o pulsar FIN, abre el modal "FIN DEL JUEGO" con la puntuación final.
- [x] GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id = 'arkanoid'` y `user_id` nulo.
- [x] Pulsar GUARDAR dos veces seguidas crea una sola fila.
- [x] Sin conexión, guardar muestra un error y conserva la puntuación; REINTENTAR la guarda al volver la conexión.
- [x] La puntuación guardada aparece en `/juegos/arkanoid`, en la pestaña `ARKANOID` de `/salon` y en GLOBAL (con el juego indicado).
- [x] Sin puntuaciones, el Detalle y el Salón muestran "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA".
- [x] Las puntuaciones de `arkanoid` no aparecen en ningún otro juego.
- [x] El nombre guardado se precarga en la partida siguiente (`av_player_name`).
- [x] JUGAR DE NUEVO reinicia con puntuación 0, 3 vidas, Nivel 01 y el muro completo.
- [x] Espacio con el modal abierto no reinicia la partida.
- [x] Tras salir con SALIR, pulsar flechas en otra página no lanza errores y la página hace scroll con normalidad.
- [x] Recargar `/games/arkanoid/play` no produce errores de hydration en la consola.

**Específicos del juego:**

- [x] Mover el ratón sobre el canvas centra la paleta bajo el cursor sin que salga de los bordes, también con el canvas escalado.
- [x] ← y → mueven la paleta a 400 px/s sin que salga de los bordes.
- [x] En pausa, ni el ratón ni las flechas mueven la paleta.
- [x] La pelota sale sola desde la paleta con `vx = 200` y `vy = -300`, multiplicadas por la velocidad del nivel.
- [x] La pelota rebota en los dos muros, el techo y la paleta; el rebote en la paleta no cambia `vx`.
- [x] Romper un bloque suma 10 puntos, invierte `vy` y muestra una explosión de 4 fotogramas durante 150 ms.
- [x] Perder la pelota resta 1 vida y la vuelve a lanzar desde la paleta; los bloques rotos siguen rotos.
- [x] Perder la tercera vida muestra "GAME OVER" y la puntuación.
- [x] Vaciar un nivel entre el 1 y el 4 carga el siguiente y conserva puntuación y vidas.
- [x] Los niveles 1 a 5 tienen 60, 40, 30, 39 y 39 bloques, con los patrones de `levels.js` y velocidades 1, 1.10, 1.21, 1.33 y 1.46.
- [x] Vaciar el nivel 5 muestra "¡Completaste el juego!" con la puntuación, dentro del ancho del canvas, y abre el modal.
- [x] El overlay de pausa no ofrece saltar de nivel y hacer clic en el canvas no cambia de nivel.
- [x] El juego no reproduce sonidos ni pide imágenes o audio por red.

---

## Decisiones tomadas y descartadas

- **Sí:** juego nuevo `arkanoid` (ARKANOID) con ruta, portada y puntuaciones propias. **No:** reutilizar o renombrar `bloque-buster`.
- **Sí:** nombre `arkanoid` por decisión del usuario. **No:** `rompemuros`. "Arkanoid" es una marca comercial de Taito; si hace falta, se renombra con una migración.
- **Sí:** página y reproductor propios. **No:** ruta dinámica con registro de motores.
- **Sí:** `/jugar/arkanoid` da 404.
- **Sí:** port a TypeScript con API `createArkanoidGame`. **No:** iframe con el juego estático.
- **No:** selector de nivel en la pausa. Permitía inflar la puntuación sin límite.
- **Sí:** completar el nivel 5 termina la partida. **No:** bucle infinito; cambiaría las reglas. Se acepta que habrá empates en 2080 puntos.
- **Sí:** físicas fieles, incluido el rebote sin ángulo en la paleta. **No:** ángulo según el punto de impacto.
- **Sí:** gráficos redibujados en neón. **No:** spritesheet original. No hay recursos en `public/` ni créditos que mostrar.
- **Sí:** las explosiones usan el color de su bloque, también en los grises (el original usa las rojas).
- **No:** sonido. Irá en otro spec, con control de silencio.
- **Sí:** el ratón no mueve la paleta en pausa. El original sí lo hace, y permitiría colocarla con la pelota congelada.
- **Sí:** tope de `dt` de 50 ms, como en ASTEROIDS. Evita que la pelota atraviese la paleta tras un parón del navegador.
- **Sí:** la puntuación se muestra también en la pantalla de fin y el texto de victoria se reduce para que quepa.
- **Sí:** conservar el HUD del canvas junto al `PlayerHud`.
- **Sí:** solo puntuaciones reales (Supabase), guardadas al confirmar en el modal.

---

## Riesgos identificados

| Riesgo                                                                    | Mitigación                                                                                                           |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Listeners o rAF que sobreviven al desmontar (Strict Mode monta dos veces) | `destroy()` cancela el rAF y llama a `input.dispose()`; el motor se crea en `useEffect` y se destruye en su cleanup. |
| `onChange` en cada frame provoca 60 renders por segundo                   | Emitir solo cuando cambia `score`, `lives`, `level` o `paused`.                                                      |
| Bloquear las flechas impide mover el cursor en el input del modal         | Ignorar las teclas cuando el foco está en un `input` o la partida ha terminado.                                      |
| La pelota atraviesa la paleta o un bloque a alta velocidad                | Tope de `dt` de 50 ms; comprobar el nivel 5.                                                                         |
| La pelota entra en un bucle sin tocar los bloques que quedan              | El jugador puede usar FIN. Se acepta como parte del port fiel.                                                       |
| Los colores neón se confunden entre sí                                    | Los 7 tipos de bloque deben distinguirse a la vista; revisarlo en el paso de diseño.                                 |
| El catálogo está cacheado y la fila nueva tarda en verse                  | Aceptado (`cacheLife("minutes")`); verificar tras reiniciar o esperar.                                               |

---

## Lo que **no** está en este spec

- Sonido y controles táctiles.
- Selector de nivel, niveles nuevos y ángulo de rebote.
- Supabase Auth, anti-trampas y moderación.
- Contador real de partidas (`plays`).
- Ruta dinámica de juegos.
- Cambios en los demás juegos y tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
