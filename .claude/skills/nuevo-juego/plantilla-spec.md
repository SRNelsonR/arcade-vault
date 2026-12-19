# Plantilla del spec de un juego real

Esqueleto que rellena `/nuevo-juego`. Todo lo que está entre `<...>` se sustituye por datos reales del juego; las secciones genéricas se conservan y se adaptan. El formato, los estados y el tono siguen `specs/05-juego-asteroids.md` y `specs/06-leaderboard-y-tabla-juegos.md`. Las líneas `<!-- ... -->` son instrucciones: no van en el spec final.

---

````markdown
# SPEC NN — Juego <TÍTULO> jugable en su propia ruta con leaderboard

> **Estado:** Borrador
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** <YYYY-MM-DD>
> **Objetivo:** <Una sola frase: portar/crear el juego `<id>` (<TÍTULO>), jugable en `/games/<id>/play` con el HUD y el modal del vault y su leaderboard en Supabase.>

---

## Por qué existe este spec

<!-- 3-5 líneas: origen del juego (carpeta de references/started-games/<carpeta> o diseño nuevo), por qué el código original no se puede montar tal cual (globales, listeners, DOM), y la decisión de que es un juego distinto de <juego simulado parecido, si lo hay>. -->

---

## Alcance

**Dentro:**

- Fila nueva en `public.games` (migración): id `<id>`, título `<TÍTULO>`, categoría `<CAT>`, portada `cover-<id>`, color `<color>`, `plays: '0'`, `playable: true`, `sort_order: <n>`, textos `short` y `long` propios.
- Motor en `games/<id>/` (TypeScript), <port fiel de `<carpeta>/game.js`: mismas constantes, reglas y puntuación | juego original con las reglas descritas en este spec>.
- API del motor `create<Id>Game(canvas, callbacks)` con `onChange` y `onGameOver` (ver Modelo de datos).
- Reproductor `components/games/<id>-player.tsx` con `PlayerHud`, botones PAUSA/REANUDAR, FIN y SALIR, CRT, overlay "EN PAUSA" y `GameOverModal` con guardado en Supabase.
- Ruta `app/games/<id>/play/page.tsx` (Server Component con `metadata`).
- Controles: <teclas>. Esas teclas no hacen scroll mientras el juego está montado. P o Esc pausan/reanudan.
- Pausa automática al ocultarse la pestaña (`visibilitychange`).
- Al salir de la ruta se destruye el motor; la partida se pierde sin guardar.
- HUD del canvas (<campos>) y GAME OVER con la puntuación, sin texto de reinicio. Se usan los dos HUD.
- Mapeo al `PlayerHud`: Puntuación = <…>, Vidas = <…|—>, Nivel = <…|—>.
- Paleta neón (`theme.ts`) y portada `.cover-<id>` definitiva, diseñadas con `/frontend-design`.
- <!-- Específico del juego: assets en public/games/<id>/, niveles, power-ups, etc. -->

**Fuera de alcance (para otros specs):**

- Controles táctiles y soporte jugable en móvil.
- Sonido.
- Supabase Auth: `user_id` queda `null`.
- Anti-trampas, moderación de nombres y paginación del leaderboard.
- Calcular `plays` desde partidas reales.
- Ruta dinámica `/games/[id]/play` y registro de motores.
- Cambios en `<juego simulado parecido>` y en los demás juegos.
- Cambios de reglas, constantes o dificultad del original.
- Tests automatizados.
- <!-- Específico: lo que el original tiene y se deja fuera -->

---

## Modelo de datos

```sql
-- supabase/migrations/<timestamp>_juego_<id>.sql
insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('<id>', '<TÍTULO>', '<short>', '<long>', '<CAT>', 'cover-<id>', '<color>', '0', true, <n>);
```

Sin cambios de esquema, RLS ni tipos generados: `scores` ya acepta inserts para cualquier juego con `playable = true`.

```ts
// games/<id>/engine.ts
export interface <Id>Snapshot {
  score: number;
  lives: number;
  level: number;
  paused: boolean;
  // <campos propios>
}

export interface <Id>Callbacks {
  onChange(snapshot: <Id>Snapshot): void; // solo cuando cambia algún campo
  onGameOver(finalScore: number): void;
}

export interface <Id>Game {
  pause(): void;
  resume(): void;
  togglePause(): void;
  end(): void; // FIN: detiene el juego y dispara onGameOver
  restart(): void; // JUGAR DE NUEVO
  destroy(): void; // cancela rAF y quita listeners
}

export function create<Id>Game(canvas: HTMLCanvasElement, callbacks: <Id>Callbacks): <Id>Game;
```

Archivos del motor en `games/<id>/`: <lista con la responsabilidad de cada uno: `constants.ts`, `utils.ts`, `entities.ts`, `input.ts`, `theme.ts`, `engine.ts`>.

Convenciones:

- Resolución lógica fija de <W>×<H>; el canvas se escala por CSS al ancho de `.crt-screen`.
- <Unidades de tiempo y tope de `dt`.>
- <Estados internos.>
- Las puntuaciones se guardan con `insertScore(createClient(), { gameId: "<id>", name, score })` de `lib/scores.ts`.
- No se agrega ninguna clave nueva a `localStorage` (se reutiliza `av_player_name`).

---

## Plan de implementación

1. **Catálogo.** Crear la migración con la fila de `<id>`, aplicarla con el MCP (`apply_migration`) y añadir un `.cover-<id>` provisional copiando `.cover-<referencia>`. Verificar: `games` tiene <N> filas y la Biblioteca muestra la tarjeta.
2. **Motor, parte 1.** Crear `constants.ts`, `utils.ts`, `input.ts` y `entities.ts` en `games/<id>/`, portados con tipos. Verificar: `npx tsc --noEmit`.
3. **Motor, parte 2.** Crear `engine.ts` con `create<Id>Game`: bucle, <reglas del juego>, pausa (P/Esc y API), `onChange`, `onGameOver`, `visibilitychange` y `destroy`. Portar el HUD del canvas y GAME OVER sin texto de reinicio. Verificar: `npx tsc --noEmit`.
4. **Reproductor y página.** Crear `components/games/<id>-player.tsx` copiando `asteroids-player.tsx` y `app/games/<id>/play/page.tsx`. Leer antes `node_modules/next/dist/docs/` sobre rutas y Client Components. Verificar: se juega una partida completa en `/games/<id>/play` y JUGAR AHORA navega allí.
5. **Leaderboard.** Comprobar que Detalle, pestaña del Salón y GLOBAL muestran el juego y la puntuación guardada; corregir lo que no. Verificar: guardar una partida crea una fila en `scores` con `game_id = '<id>'`.
6. **Diseño.** Invocar `/frontend-design` para `theme.ts` y la portada definitiva `.cover-<id>`. Verificar: `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

**Comunes a todo juego real:**

- [ ] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [ ] La migración está en `supabase/migrations/` y aplicada; `games` tiene <N> filas y `<id>` tiene `playable = true`.
- [ ] La Biblioteca muestra <N> tarjetas; `<TÍTULO>` aparece con el chip `<CAT>` y su portada no es igual a la de otro juego.
- [ ] `/juegos/<id>` muestra el Detalle y JUGAR AHORA navega a `/games/<id>/play`.
- [ ] `/jugar/<id>` muestra la página 404 del vault.
- [ ] Los juegos simulados siguen igual (`/jugar/<simulado>` sin cambios y sin ofrecer guardar).
- [ ] P, Esc y el botón PAUSA congelan el juego y muestran "EN PAUSA"; el botón cambia a REANUDAR; repetirlo reanuda.
- [ ] Cambiar de pestaña del navegador pausa el juego.
- [ ] Con el juego montado, las teclas del juego no hacen scroll de la página y escribir en el input del modal funciona.
- [ ] El HUD del canvas y el de React muestran la misma puntuación<, nivel y vidas>.
- [ ] Al terminar la partida, el canvas pinta GAME OVER con la puntuación y sin texto de reinicio.
- [ ] Terminar la partida, o pulsar FIN, abre el modal "FIN DEL JUEGO" con la puntuación final.
- [ ] GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id = '<id>'` y `user_id` nulo.
- [ ] Pulsar GUARDAR dos veces seguidas crea una sola fila.
- [ ] Sin conexión, guardar muestra un error y conserva la puntuación; REINTENTAR la guarda al volver la conexión.
- [ ] La puntuación guardada aparece en `/juegos/<id>`, en la pestaña `<TÍTULO>` de `/salon` y en GLOBAL (con el juego indicado).
- [ ] Sin puntuaciones, el Detalle y el Salón muestran "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA".
- [ ] Las puntuaciones de `<id>` no aparecen en ningún otro juego.
- [ ] El nombre guardado se precarga en la partida siguiente (`av_player_name`).
- [ ] JUGAR DE NUEVO reinicia con puntuación 0 y el estado inicial del juego.
- [ ] Espacio con el modal abierto no reinicia la partida.
- [ ] Tras salir con SALIR, pulsar las teclas del juego en otra página no lanza errores y la página hace scroll con normalidad.
- [ ] Recargar `/games/<id>/play` no produce errores de hydration en la consola.

**Específicos del juego:**

<!-- Un criterio booleano por regla verificable: puntos por acción, pérdida de vida, cambio de nivel, controles, condición de fin, power-ups, etc. Con valores numéricos concretos del original. -->

- [ ] <…>

---

## Decisiones tomadas y descartadas

- **Sí:** juego nuevo `<id>` (<TÍTULO>) con ruta, portada y puntuaciones propias. **No:** reutilizar o renombrar `<juego simulado parecido>`.
- **Sí:** página y reproductor propios (`app/games/<id>/play`, `components/games/<id>-player.tsx`). **No:** ruta dinámica con registro de motores.
- **Sí:** `/jugar/<id>` da 404. El juego real nunca pasa por el reproductor simulado.
- **Sí:** port a TypeScript con API `create<Id>Game`; permite limpiar listeners y rAF al desmontar. **No:** iframe con el juego estático.
- **Sí:** conservar el HUD del canvas junto al `PlayerHud`; GAME OVER sin texto de reinicio.
- **Sí:** solo puntuaciones reales (Supabase), guardadas al confirmar en el modal. **No:** filas inventadas ni `localStorage`.
- **Sí:** pausa automática con `visibilitychange`; el modal no se cierra con Espacio.
- **No:** controles táctiles ni sonido (otro spec).
- <!-- Decisiones propias del juego confirmadas en las preguntas, con su justificación breve. -->

---

## Riesgos identificados

| Riesgo                                                                           | Mitigación                                                                                                           |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Listeners o rAF que sobreviven al desmontar (Strict Mode monta dos veces)        | `destroy()` cancela el rAF y llama a `input.dispose()`; el motor se crea en `useEffect` y se destruye en su cleanup. |
| `onChange` en cada frame provoca 60 renders por segundo                          | Emitir solo cuando cambia un campo; valores continuos redondeados.                                                   |
| Bloquear el scroll con `preventDefault` rompe la escritura en el input del modal | Ignorar las teclas cuando el foco está en un `input` o el juego está terminado.                                      |
| El catálogo está cacheado y la fila nueva tarda en verse                         | Aceptado (`cacheLife("minutes")`); verificar tras reiniciar o esperar.                                               |
| <!-- Riesgos propios del juego -->                                               | <…>                                                                                                                  |

---

## Lo que **no** está en este spec

- Controles táctiles y sonido.
- Supabase Auth, anti-trampas y moderación.
- Contador real de partidas (`plays`).
- Ruta dinámica de juegos.
- Cambios en los demás juegos y tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
````

---

## Notas para quien rellena la plantilla

- Los números (`<N>` filas, `sort_order`) salen del catálogo del contexto de sesión: máximo `sort_order` + 1 y recuento actual + 1.
- Quita de "Dentro" y de los criterios lo que no aplique (p. ej. vidas o niveles si el juego no los tiene) en lugar de dejar criterios imposibles.
- Si el juego trae assets externos, añade al alcance copiarlos a `public/games/<id>/` y un criterio de que cargan sin 404.
- Si el original tiene varios modos o niveles en archivos propios (`levels.js`), el spec decide si se portan todos o un subconjunto, y lo registra en decisiones.
