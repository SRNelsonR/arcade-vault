# SPEC 06 — Leaderboard y catálogo de juegos en Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 04, SPEC 05
> **Fecha:** 2026-12-10
> **Objetivo:** Guardar el catálogo de juegos y las puntuaciones en Supabase, y mostrar un leaderboard compartido por juego y global.

---

## Por qué existe este spec

El catálogo es un array fijo en `lib/games.ts`, las puntuaciones viven en `localStorage` (`av_scores`) y cada navegador ve las suyas mezcladas con filas inventadas. No hay competencia real. SPEC 04 dejó Supabase conectado, sin tablas.

---

## Alcance

**Dentro:**

- Primera migración: tablas `games` y `scores`, vista `games_with_best`, políticas RLS y seed de los 9 juegos.
- Tipos TypeScript generados de la base.
- Biblioteca, Detalle, Home (vista previa de juegos), reproductores y Salón de la Fama leen el catálogo desde Supabase. Se elimina el array `GAMES`.
- `best` se calcula desde las puntuaciones guardadas. `plays` sigue siendo un texto fijo en la tabla.
- Leaderboard por juego (Detalle y pestañas del Salón) solo para los juegos reales y con puntuaciones reales. El Detalle de los juegos simulados no muestra leaderboard.
- Las pestañas del Salón son GLOBAL y los juegos reales (hoy ASTEROIDS).
- El modal de fin recuerda en `localStorage` (`av_player_name`) el último nombre guardado y lo precarga.
- Sin puntuaciones se muestra "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA".
- Pestaña **GLOBAL** en `/salon`, la primera y seleccionada por defecto: mejores puntuaciones individuales de todos los juegos, con el juego en cada fila.
- Solo los juegos reales (`playable`, hoy ASTEROIDS) guardan puntuaciones, con nombre libre y sin autenticación.
- El modal de fin de los juegos simulados deja de ofrecer guardar.
- Estados de carga, vacío y error con reintento, al leer y al guardar.
- Se eliminan las filas mock (`seededScores`) y el uso de `av_scores`.

**Fuera de alcance (para otros specs):**

- Supabase Auth y perfiles. `user_id` queda `null` en todas las puntuaciones; `av_user` sigue igual.
- Endurecimiento de seguridad (RLS avanzado), para un spec futuro. Este solo incluye el RLS mínimo del modelo de datos.
- Paginación del leaderboard: se muestra un top 10 fijo.
- Anti-trampas: validar partidas en servidor, límites de frecuencia, moderación de nombres.
- Realtime: los leaderboards se actualizan solo al cargar la página o cambiar de pestaña.
- Actualizar `best` y `plays` en la tabla `games`. `plays` es un campo estático y `best` no se almacena: se calcula al consultar desde `scores`.
- Migrar las puntuaciones ya guardadas en `av_scores`.
- Sustituir el ranking y la actividad inventados del Home (`lib/home.ts`).
- Panel de administración de juegos: `games` es de solo lectura desde la app.
- Tests automatizados.

---

## Modelo de datos

```sql
create table public.games (
  id         text primary key,
  title      text not null,
  short      text not null,
  long       text not null,
  cat        text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover      text not null,
  color      text not null check (color in ('cyan','magenta','yellow','green')),
  plays      text not null default '0',
  playable   boolean not null default false,
  sort_order integer not null unique
);

create table public.scores (
  id         bigint generated always as identity primary key,
  game_id    text not null references public.games (id),
  player_name text not null check (char_length(btrim(player_name)) between 1 and 10),
  user_id    uuid references auth.users (id) on delete set null, -- opcional; hoy siempre null
  score      integer not null check (score >= 0),
  created_at timestamptz not null default now()
);

create index scores_game_score_idx on public.scores (game_id, score desc);
create index scores_score_idx on public.scores (score desc);

-- games.* + best = coalesce(max(scores.score), 0)
create view public.games_with_best with (security_invoker = true) as ...;
```

RLS activado en ambas tablas, para `anon` y `authenticated`:

| Tabla    | `select` | `insert`                                                     | `update` / `delete` |
| -------- | -------- | ------------------------------------------------------------ | ------------------- |
| `games`  | sí       | no                                                           | no                  |
| `scores` | sí       | solo si el juego tiene `playable = true` y `user_id is null` | no                  |

El cliente no envía `id` ni `created_at` (se restringe con grants por columna: `insert (game_id, player_name, score, user_id)`).

`user_id` queda preparado para el spec de Auth. La política de `insert` exige además `user_id is null`, para que nadie pueda atribuir una puntuación a otra persona. En TypeScript, `name` corresponde a la columna `player_name`.

```ts
// lib/games.ts — solo tipos y helpers, sin datos
export interface Game {
  // campos actuales; best sale de games_with_best
}
export const CATS: readonly ["TODOS", "ARCADE", "PUZZLE", "SHOOTER", "VERSUS"];
export function getPlayHref(game: Game): string;

// lib/data/games.ts — servidor, con "use cache", cacheTag("games") y cacheLife("minutes")
export async function getGames(): Promise<Game[]>; // por sort_order
export async function getGame(id: string): Promise<Game | undefined>;

// lib/supabase/public.ts — cliente sin cookies, usable dentro de "use cache"
export function createPublicClient(): SupabaseClient<Database>;

// lib/scores.ts — reciben el cliente de navegador
export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string; // dd/mm/aaaa
  gameId: string;
}
export async function fetchTopScores(
  client: SupabaseClient<Database>,
  options: { gameId?: string; limit: number }, // sin gameId = global
): Promise<ScoreRow[]>;
export async function fetchBestMark(
  client: SupabaseClient<Database>,
  options: { gameId?: string; name: string },
): Promise<ScoreRow | null>; // rank = puntuaciones mayores + 1
export async function insertScore(
  client: SupabaseClient<Database>,
  entry: { gameId: string; name: string; score: number },
): Promise<void>; // recorta el nombre a 10; vacío → "INVITADO"; lanza si falla
```

Convenciones:

- Orden: `score` desc y, en empate, `created_at` asc.
- Un nombre puede ocupar varios puestos.
- Límite fijo de 10 filas en el Detalle y en el Salón (por juego y global).
- `lib/session.tsx` conserva solo el usuario; pierde `scores` y `saveScore`. La clave `av_scores` no se lee, escribe ni borra.
- Clave nueva `av_player_name`: se escribe al pulsar GUARDAR. El modal precarga ese nombre; si no existe, el de la sesión (`av_user`) y, si tampoco, "INVITADO". Si `localStorage` está bloqueado, se sigue sin recordar.

---

## Plan de implementación

1. **Esquema.** Crear `supabase/migrations/<timestamp>_games_y_scores.sql` con tablas, índices, vista, grants, RLS y el seed de los 9 juegos copiado de `GAMES` (sin `best`; `sort_order` según el orden actual). Aplicarla con el MCP (`apply_migration`). Verificar: `list_tables` muestra ambas tablas, `games` tiene 9 filas y `get_advisors` no reporta problemas de seguridad de severidad alta.
2. **Tipos y clientes.** Generar `lib/supabase/database.types.ts` (`generate_typescript_types`), tipar `client.ts` y `server.ts` y crear `lib/supabase/public.ts`. Verificar: `npx tsc --noEmit`.
3. **Catálogo desde la base.** Leer antes en `node_modules/next/dist/docs/` las guías de `use cache`, `cacheLife`, `generateStaticParams` y manejo de errores. Crear `lib/data/games.ts`. Las páginas (Server Components) leen el catálogo y lo pasan por props a `Library`, `HallOfFame` y `Leaderboard`. Quitar `GAMES` y el `getGame` síncrono de `lib/games.ts`. Añadir `app/error.tsx` con botón de reintentar. Verificar: `npm run build` pasa y las pantallas muestran los 9 juegos como antes.
4. **Guardado.** Añadir `insertScore`. `components/games/asteroids-player.tsx` guarda en Supabase; `GameOverModal` precarga y recuerda el nombre (`av_player_name`) y admite estados "guardando" (botón deshabilitado), "guardado" y "error" con REINTENTAR. En `components/game-player.tsx` el modal no muestra el input ni GUARDAR, y avisa "JUEGO SIMULADO: LA PUNTUACIÓN NO SE GUARDA". Verificar: terminar una partida de ASTEROIDS crea una fila en `scores`.
5. **Leaderboard por juego.** `fetchTopScores` y `fetchBestMark`; `Leaderboard` y las pestañas de juego del Salón leen de Supabase, con carga, vacío ("SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA") y error con reintento. El Detalle solo renderiza `Leaderboard` si el juego es `playable`, y el Salón solo crea pestañas para esos juegos. Quitar `seededScores`, `mergeScores`, `SavedScore` y la parte de puntuaciones de `lib/session.tsx`. Verificar: la puntuación guardada en el paso 4 aparece en el Detalle y en el Salón desde otro navegador.
6. **Pestaña GLOBAL.** Añadirla en el Salón, primera y por defecto, con el título del juego en cada fila, podio y "TU MEJOR MARCA". Verificar: `/salon` abre en GLOBAL.
7. **Diseño y cierre.** Invocar `/frontend-design` para la pestaña global, la columna de juego y los estados de carga y error. Verificar: `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [x] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [x] La migración está en `supabase/migrations/` y aplicada en el proyecto remoto.
- [x] `games` tiene 9 filas; Biblioteca, Detalle y Home muestran los mismos juegos y en el mismo orden que antes.
- [x] No quedan referencias a `GAMES`, `seededScores`, `mergeScores` ni `av_scores` en `app/`, `components/` y `lib/`.
- [x] Cambiar el `title` de un juego en la base se refleja en la app sin tocar código, tras vencer la caché.
- [x] Con `scores` vacía, el Detalle de ASTEROIDS y el Salón muestran "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA" y `best` es 0.
- [x] El Salón tiene solo las pestañas GLOBAL y ASTEROIDS.
- [x] El Detalle de un juego simulado (por ejemplo, `/juegos/rocas`) no muestra leaderboard.
- [x] Tras guardar con un nombre, la siguiente partida (también después de recargar) muestra ese nombre en el modal y basta con pulsar GUARDAR.
- [x] Guardar una puntuación de ASTEROIDS crea una fila en `scores` con `game_id = 'asteroids'`.
- [x] Esa puntuación se ve desde otro navegador en el Detalle, en la pestaña ASTEROIDS y en GLOBAL al recargar.
- [x] El `best` de ASTEROIDS refleja la puntuación máxima como mucho unos minutos después.
- [x] Dos puntuaciones con el mismo nombre ocupan dos puestos.
- [x] `/salon` abre en GLOBAL y cada fila indica el juego.
- [x] Con sesión, "TU MEJOR MARCA" muestra la mejor puntuación guardada con ese nombre y su puesto.
- [x] Pulsar GUARDAR dos veces seguidas crea una sola fila.
- [x] Sin conexión, guardar muestra un error y conserva la puntuación; al volver la conexión, REINTENTAR la guarda.
- [x] Sin conexión, el leaderboard muestra error con reintento, no una tabla vacía.
- [x] El modal de `/jugar/rocas` no ofrece guardar.
- [x] Con la publishable key, un `insert` en `scores` para `rocas`, un nombre de más de 10 caracteres o una puntuación negativa es rechazado.
- [x] Las puntuaciones guardadas, con o sin sesión simulada, tienen `user_id` nulo.
- [x] Con la publishable key, un `insert` en `scores` con un `user_id` no nulo es rechazado.
- [x] Con la publishable key, `update` y `delete` en `scores` y cualquier escritura en `games` no modifican nada.

---

## Decisiones tomadas y descartadas

- **Sí:** catálogo completo en Supabase. Decisión del usuario.
- **No:** tabla `games` solo como referencia, con el catálogo en el código. Serían dos fuentes de verdad.
- **Sí:** leaderboard por juego y global. Decisión del usuario.
- **Sí:** global como mejores puntuaciones individuales. **No:** suma por jugador.
- **Sí:** global como pestaña del Salón. **No:** página nueva ni ranking del Home.
- **Sí:** nombre libre sin Auth. Mantiene el spec acotado; Auth va en el suyo.
- **Sí:** `user_id` opcional y nulo en `scores`. Decisión del usuario: no se exige jugar autenticado por ahora.
- **Sí:** la columna del nombre se llama `player_name`.
- **Sí:** solo puntuaciones reales. **No:** sembrar filas inventadas.
- **Sí:** pestañas y leaderboard solo para juegos reales. Decisión del usuario.
- **Sí:** recordar el nombre en `av_player_name`. Decisión del usuario: guardar con un solo clic.
- **No:** guardar la puntuación automáticamente al terminar. Se guarda al confirmar en el modal.
- **Sí:** solo guardan los juegos reales. La puntuación de los simulados sale de un timer.
- **Sí:** ocultar GUARDAR en los simulados. Un botón que no guarda engañaría.
- **Sí:** todas las puntuaciones en el top, también repetidas por nombre.
- **Sí:** ignorar `av_scores`. **No:** migrarlas ni usar `localStorage` de respaldo.
- **Sí:** `best` calculado con una vista, `plays` fijo.
- **Sí:** consultar al cargar o cambiar de pestaña. **No:** Realtime.
- **Sí:** insertar desde el navegador, protegido por RLS y constraints. **No:** Server Action; sin Auth no aporta validación real.
- **Sí:** catálogo en caché con `cacheLife("minutes")`. Cambia poco; a cambio, `best` puede llegar con unos minutos de retraso.
- **Sí:** RLS mínimo en este spec. **No:** dejar las tablas sin RLS; la publishable key permitiría borrar o modificar datos.
- **Sí:** top 10 fijo, sin paginación.
- **Sí:** conservar los 9 juegos en Supabase. **No:** retirar los simulados.
- **Sí:** error visible con reintento. **No:** fallo silencioso.

---

## Riesgos identificados

| Riesgo                                                                                   | Mitigación                                                                                 |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Cualquiera con la publishable key puede insertar puntuaciones falsas o nombres ofensivos | Se acepta en este spec; RLS y constraints limitan el daño. Anti-trampas y Auth van aparte. |
| El build necesita Supabase disponible para prerenderizar el catálogo                     | Variables configuradas en el hosting; el build falla de forma visible.                     |
| `cookies()` dentro de `"use cache"` rompe el build                                       | El catálogo usa `createPublicClient()`, sin cookies.                                       |
| Una respuesta lenta de otra pestaña pisa la tabla actual                                 | Descartar respuestas cuya pestaña ya no está activa.                                       |
| La respuesta de guardado llega tras reiniciar la partida                                 | Ignorarla si la partida ya cambió.                                                         |
| El proyecto gratuito de Supabase se pausa por inactividad                                | Reactivarlo desde el panel; la app muestra el error con reintento.                         |

---

## Lo que **no** está en este spec

- Supabase Auth y perfiles.
- RLS avanzado y paginación.
- Anti-trampas y moderación.
- Realtime y contador real de partidas.
- Migración de `av_scores`.
- Ranking y actividad del Home.
- Panel de administración del catálogo y tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
