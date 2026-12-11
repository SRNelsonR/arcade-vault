# SPEC 05 — Juego ASTEROIDS jugable en su propia ruta

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-09
> **Objetivo:** Portar a TypeScript el juego de `references/started-games/02-asteroids/` como el juego nuevo `asteroids` (ASTEROIDS), jugable en `/games/asteroids/play` con el HUD y el modal de fin del vault, sin mezclarse con el juego simulado `rocas`.

---

## Por qué existe este spec

Es el primer juego real de la plataforma. Hasta ahora `/jugar/[id]` solo simula una partida con un timer. El juego de referencia es un único `game.js` con globales, listeners en `window` y HUD pintado en el canvas: no se puede montar tal cual en un Client Component. El catálogo ya tiene `rocas`, un juego mock parecido. El usuario decidió que ASTEROIDS es un juego distinto, con id, portada, ruta y puntuaciones propias, y que cada juego real viva aislado en su propia carpeta y su propia página.

---

## Alcance

**Dentro:**

- Entrada nueva en `GAMES`: id `asteroids`, título `ASTEROIDS`, categoría `SHOOTER`, portada `cover-asteroids`, `best: 0`, `plays: "0"`, textos `short` y `long` propios.
- Campo opcional `playable?: true` en `Game` y helper `getPlayHref(game)`: `/games/{id}/play` si es jugable, `/jugar/{id}` si no.
- Ruta propia `app/games/asteroids/play/page.tsx`.
- `/jugar/asteroids` responde 404; `generateStaticParams` de `/jugar/[id]` excluye los juegos jugables.
- Motor en `games/asteroids/` (TypeScript), port fiel de `game.js`: mismas constantes, físicas, colisiones, niveles, partículas y power-up 3x.
- El canvas conserva su HUD (puntuación, nivel, iconos de vidas y contador 3x) y su pantalla de GAME OVER con la puntuación, sin el texto "ESPACIO PARA REINICIAR". Además, el motor notifica a React puntuación, vidas, nivel, pausa y fin de partida. Se usan los dos HUD.
- Componente cliente `components/games/asteroids-player.tsx` con el HUD del reproductor (Jugador, Puntuación, Vidas reales, Nivel), botones PAUSA/REANUDAR, FIN y SALIR, el CRT y el modal "FIN DEL JUEGO" con guardado en `av_scores`.
- Controles de teclado: flechas para girar y acelerar, Espacio para disparar, P o Esc para pausar/reanudar. Esas teclas no hacen scroll de la página mientras el juego está montado.
- Pausa automática al ocultarse la pestaña (`visibilitychange`).
- Al salir de la ruta se destruye el motor: sin `requestAnimationFrame` ni listeners huérfanos. La partida se pierde sin guardar.
- Recoloreado del juego a la paleta neón del vault, definido con `/frontend-design`.
- Portada CSS nueva `.cover-asteroids` en `app/globals.css`, diseñada con `/frontend-design`.
- El botón JUGAR AHORA del Detalle y el botón JUGAR de la tarjeta usan `getPlayHref`.
- Puntuaciones de juegos jugables sin filas mock: el Detalle y el Salón de la Fama muestran solo lo guardado en `av_scores`, con estado vacío si no hay nada.
- Extraer el HUD y el modal de `components/game-player.tsx` a componentes compartidos, sin cambios visuales en el reproductor simulado.

**Fuera de alcance (para otros specs):**

- Controles táctiles y soporte jugable en móvil.
- Sonido.
- Guardar puntuaciones en Supabase; siguen en `localStorage` (`av_scores`).
- Calcular `best` y `plays` desde las puntuaciones reales; quedan en `0` fijos.
- Portar otros juegos o crear un registro dinámico `/games/[id]/play`.
- Cambiar reglas, constantes o dificultad del juego de referencia.
- OVNIs (los menciona la descripción de `rocas`, no existen en el original).
- Cambios en `rocas` o en los otros 7 juegos simulados.
- Actualizar el contador "8 JUEGOS" de `lib/home.ts` y la vista previa del Home.
- Tests automatizados.

---

## Modelo de datos

```ts
// lib/games.ts
export interface Game {
  // ...campos actuales sin cambios
  playable?: true; // true = juego real con ruta propia en /games/{id}/play
}

export function getPlayHref(game: Game): string; // "/games/asteroids/play" | "/jugar/{id}"
```

```ts
// games/asteroids/engine.ts
export interface AsteroidsSnapshot {
  score: number;
  lives: number; // 0..3
  level: number; // desde 1
  paused: boolean;
  tripleShot: number; // segundos restantes del power-up, 0 si no está activo
}

export interface AsteroidsCallbacks {
  onChange(snapshot: AsteroidsSnapshot): void; // solo cuando cambia algún campo (tripleShot redondeado a 0.1 s)
  onGameOver(finalScore: number): void;
}

export interface AsteroidsGame {
  pause(): void;
  resume(): void;
  togglePause(): void;
  end(): void; // FIN: detiene el juego y dispara onGameOver
  restart(): void; // JUGAR DE NUEVO
  destroy(): void; // cancela rAF y quita listeners
}

export function createAsteroidsGame(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
): AsteroidsGame;
```

Archivos del motor en `games/asteroids/`:

- `constants.ts`: `W = 800`, `H = 600` y todas las constantes de `game.js` (`RADII`, `SPEEDS`, `POINTS`, power-up, nave, balas).
- `utils.ts`: `wrap`, `dist`, `rand`, `randInt`.
- `entities.ts`: clases `Bullet`, `Asteroid`, `PowerUp`, `Ship`, `Particle`; `draw(ctx)` recibe el contexto en vez de usar una global.
- `input.ts`: `keys` y `justPressed` ligados a `window`, con `dispose()`.
- `theme.ts`: colores neón del juego.
- `engine.ts`: estado, `update`, `draw`, bucle y la API pública.

Convenciones:

- Resolución lógica fija de 800×600; el canvas se escala por CSS al ancho de `.crt-screen` (4:3).
- Velocidades en px/s y `dt` con tope de 50 ms, como el original.
- Estados internos: `'playing' | 'dead' | 'gameover'`, más la bandera `paused`.
- Las puntuaciones se guardan con `saveScore({ game: "asteroids", score, name })` de `lib/session.tsx`.
- No se agrega ninguna clave nueva a `localStorage`.

---

## Plan de implementación

1. **Catálogo.** Añadir `playable` y `getPlayHref` en `lib/games.ts` y la entrada `asteroids` con `cover: "cover-asteroids"`. Añadir un `.cover-asteroids` provisional que copie `.cover-rocas`. Verificar: la Biblioteca muestra 9 tarjetas y `/juegos/asteroids` carga.
2. **Rutas aisladas.** En `app/jugar/[id]/page.tsx`, excluir los jugables de `generateStaticParams` y llamar a `notFound()` si `game.playable`. Usar `getPlayHref` en `app/juegos/[id]/page.tsx` y `components/game-card.tsx`. Verificar: `/jugar/asteroids` da 404 y JUGAR apunta a `/games/asteroids/play`.
3. **Puntuaciones solo reales.** En `components/leaderboard.tsx` y `components/hall-of-fame.tsx`, no usar `seededScores` si el juego es jugable. Mostrar "SIN PUNTUACIONES AÚN" con la tabla vacía y `—` en los huecos del podio. Verificar: el Detalle y la pestaña ASTEROIDS del Salón no muestran filas inventadas ni fallan sin datos.
4. **Componentes compartidos.** Extraer el HUD y el modal de `components/game-player.tsx` a `components/player/player-hud.tsx` y `components/player/game-over-modal.tsx`. Verificar: `/jugar/rocas` se ve y funciona igual.
5. **Motor, parte 1.** Crear `constants.ts`, `utils.ts`, `input.ts` y `entities.ts` en `games/asteroids/`, portados de `game.js` con tipos. Verificar: `npx tsc --noEmit`.
6. **Motor, parte 2.** Crear `engine.ts` con `createAsteroidsGame`: bucle, colisiones, niveles, power-up, pausa (P/Esc y API), `onChange`, `onGameOver`, `visibilitychange` y `destroy`. Portar `drawHUD`, `drawLifeIcon` y `drawOverlay` (GAME OVER sin el texto de reinicio). Verificar: `npx tsc --noEmit`.
7. **Página del juego.** Crear `components/games/asteroids-player.tsx` (Client): monta el motor en un `useEffect` y lo destruye en el cleanup. Conecta el HUD, PAUSA/REANUDAR, FIN, el overlay "EN PAUSA" y el modal (guardar, JUGAR DE NUEVO con `restart()`, VOLVER AL VAULT). Crear `app/games/asteroids/play/page.tsx` (Server Component, `metadata`). Leer antes `node_modules/next/dist/docs/` sobre rutas estáticas y Client Components. Verificar: se juega una partida completa en `/games/asteroids/play`.
8. **Diseño.** Invocar `/frontend-design` para la paleta neón del canvas (`theme.ts`) y la portada definitiva `.cover-asteroids`. Verificar: `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [x] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [x] La Biblioteca muestra 9 tarjetas; ASTEROIDS aparece con el chip `SHOOTER` y su portada no es igual a la de ROCAS.
- [x] `/juegos/asteroids` muestra el Detalle de ASTEROIDS y JUGAR AHORA navega a `/games/asteroids/play`.
- [x] `/jugar/asteroids` muestra la página 404 del vault.
- [x] `/jugar/rocas` sigue siendo el reproductor simulado y se ve igual que antes.
- [x] En `/games/asteroids/play` las flechas giran y aceleran la nave, y Espacio dispara.
- [x] Destruir un asteroide grande, mediano y pequeño suma 20, 50 y 100 puntos, y el HUD lo muestra al instante.
- [x] Perder una vida reduce los ♥ del HUD de 3 a 2.
- [x] Al vaciar la pantalla de asteroides, el HUD pasa a Nivel 02.
- [x] P, Esc y el botón PAUSA congelan el juego y muestran "EN PAUSA"; el botón cambia a REANUDAR. Repetirlo lo reanuda.
- [x] Cambiar de pestaña del navegador pausa el juego.
- [x] Con el juego montado, flechas y Espacio no hacen scroll de la página.
- [x] El HUD del canvas y el de React muestran la misma puntuación, nivel y vidas.
- [x] Al terminar la partida, el canvas pinta GAME OVER con la puntuación y no muestra "ESPACIO PARA REINICIAR".
- [x] Perder la última vida, o pulsar FIN, abre el modal "FIN DEL JUEGO" con la puntuación final.
- [x] GUARDAR PUNTUACIÓN escribe en `av_scores` una entrada con `game: "asteroids"`.
- [x] La puntuación guardada aparece en `/juegos/asteroids` y en la pestaña ASTEROIDS de `/salon`.
- [x] Sin puntuaciones guardadas, el Detalle y el Salón de ASTEROIDS muestran "SIN PUNTUACIONES AÚN" sin errores en consola.
- [x] Las puntuaciones de ASTEROIDS no aparecen en ROCAS, ni las de ROCAS en ASTEROIDS.
- [x] JUGAR DE NUEVO reinicia con puntuación 0, 3 vidas y Nivel 01.
- [x] Espacio con el modal abierto no reinicia la partida.
- [x] Tras salir de `/games/asteroids/play` con SALIR, pulsar flechas o Espacio en otra página no lanza errores y la página hace scroll con normalidad.
- [x] Recargar `/games/asteroids/play` no produce errores de hydration en la consola.

---

## Decisiones tomadas y descartadas

- **Sí:** juego nuevo `asteroids` (ASTEROIDS). Decisión del usuario: no es `rocas` y no deben mezclarse.
- **No:** reutilizar o renombrar `rocas`. Mezclaría puntuaciones y rompería `av_scores` existentes.
- **Sí:** página propia `app/games/asteroids/play/page.tsx` y código en `games/asteroids/`. Cada juego real queda aislado.
- **No:** ruta dinámica `/games/[id]/play` con registro de motores. Se decidirá cuando haya un segundo juego real.
- **Sí:** `/jugar/asteroids` da 404. El juego real nunca pasa por el reproductor simulado.
- **No:** redirigir `/jugar/asteroids`. Mantiene viva una ruta que no se debe usar.
- **Sí:** port a TypeScript con API `createAsteroidsGame`. Permite limpiar listeners y rAF al desmontar.
- **No:** iframe con el juego estático. Peor manejo de foco y teclado, y comunicación por `postMessage`.
- **Sí:** el motor notifica a React (`onChange`, `onGameOver`), incluida la pausa.
- **Sí:** conservar el HUD del canvas junto al HUD de React. Decisión del usuario: el juego mantiene su propio HUD.
- **Sí:** conservar GAME OVER en el canvas, bajo el modal, sin el texto de reinicio. Espacio no reinicia.
- **No:** eliminar `drawHUD` y dejar React como única capa de interfaz.
- **Sí:** reglas y constantes idénticas a `game.js`, con power-up 3x incluido.
- **Sí:** paleta neón y portada nueva con `/frontend-design`. Integra el juego en el vault y lo distingue de ROCAS.
- **Sí:** solo puntuaciones reales, con `best` y `plays` a 0. Un juego real no debe tener récords inventados.
- **Sí:** el modal no se cierra con Espacio. Evita reinicios accidentales al disparar.
- **Sí:** pausa automática con `visibilitychange`. Evita morir con la pestaña oculta.
- **Sí:** extraer HUD y modal a componentes compartidos. Evita duplicar el marcado del reproductor.
- **No:** controles táctiles. Van en otro spec.

---

## Riesgos identificados

| Riesgo                                                                                      | Mitigación                                                                                                                       |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Listeners de teclado o rAF que sobreviven al desmontar (Strict Mode monta dos veces en dev) | `destroy()` cancela el rAF y llama a `input.dispose()`; se crea el motor en `useEffect` y se destruye en su cleanup.             |
| `onChange` en cada frame provoca 60 renders por segundo                                     | Emitir solo cuando cambia un campo; `tripleShot` se redondea a 0.1 s.                                                            |
| El podio y la tabla del Salón asumen al menos 3 filas                                       | Renderizar huecos con `—` y el estado vacío cuando faltan filas.                                                                 |
| Bloquear el scroll con `preventDefault` rompe la escritura en el input del modal            | Ignorar las teclas cuando el foco está en un `input` o el juego está terminado.                                                  |
| El canvas escalado por CSS se ve borroso                                                    | Mantener 800×600 lógicos y escalar con `width: 100%`; ajustar por `devicePixelRatio` solo si se nota.                            |
| Cache Components marca la página como dinámica                                              | La página no lee datos dinámicos; el motor solo corre en el cliente. Consultar `node_modules/next/dist/docs/` antes de escribir. |
| La categoría `SHOOTER` ahora tiene 3 juegos                                                 | Se acepta; el criterio del SPEC 01 sobre `SHOOTER` queda superado por este spec.                                                 |

---

## Lo que **no** está en este spec

- Controles táctiles y sonido.
- Puntuaciones en Supabase.
- `best` y `plays` calculados desde puntuaciones reales.
- Otros juegos y ruta dinámica de juegos.
- Cambios en `rocas`, en los demás juegos simulados y en el Home.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
