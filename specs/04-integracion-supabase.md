# SPEC 04 — Integración base con Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 03 (debe estar fusionado en `main`)
> **Fecha:** 2026-12-07
> **Objetivo:** Dejar Supabase conectado a la app de Next.js (SDK, variables de entorno, clientes de navegador y servidor, proxy de sesión y comando de verificación) para que los specs futuros lo usen, sin cambios visibles.

---

## Por qué existe este spec

La sesión (`av_user`) es simulada y las puntuaciones (`av_scores`) viven en `localStorage`. El proyecto de Supabase (`voqwoknylykxbcafhoes`) existe y está vacío: sin tablas ni migraciones. Más adelante se usarán base de datos, Auth, Realtime y Edge Functions, cada uno en su propio spec. Este solo deja la integración común a todos.

---

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, documentadas en `.env.template`.
- `lib/supabase/client.ts`: cliente para Client Components.
- `lib/supabase/server.ts`: cliente para Server Components, Server Actions y Route Handlers.
- `lib/supabase/proxy.ts` y `proxy.ts` en la raíz: refresco de la sesión en cada petición, sin proteger ni redirigir ninguna ruta.
- Script `npm run supabase:check` que verifica la conexión con las variables de `.env.local`.

**Fuera de alcance (para otros specs):**

- Tablas, migraciones, políticas RLS y tipos generados.
- Qué datos se persisten (puntuaciones, perfiles, progreso).
- Autenticación: `/acceso`, `lib/session.tsx` y el nav no cambian.
- Migrar `av_user` y `av_scores` desde `localStorage`.
- Realtime, Edge Functions y Storage.
- Supabase CLI y stack local con Docker.
- Cliente con `service_role` o secret key.
- Cambios de interfaz; no se invoca `/frontend-design`.
- Tests automatizados.

---

## Modelo de datos

Este spec no introduce tablas ni estructuras de datos. Solo la configuración y estas firmas:

```ts
// lib/supabase/client.ts
export function createClient(): SupabaseClient; // createBrowserClient

// lib/supabase/server.ts
export async function createClient(): Promise<SupabaseClient>; // createServerClient + await cookies()

// lib/supabase/proxy.ts
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse>;
```

Variables de entorno (valores reales en `.env.local`, no versionado):

```
NEXT_PUBLIC_SUPABASE_URL=https://voqwoknylykxbcafhoes.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
```

Convenciones:

- Se crea un cliente nuevo en cada llamada; no se guarda en una variable global del servidor.
- Se usa la publishable key, no la `anon` key heredada.
- `SUPABASE_DB_PASSWORD`, ya presente en `.env.template`, se conserva; el código de la app no la lee.
- No se agrega ninguna clave a `localStorage`.

---

## Plan de implementación

1. **Requisito previo.** Comprobar que SPEC 03 está en `main`. Si no lo está, detenerse y avisar; la fusión la hace el usuario.
2. **Dependencias y entorno.** `npm install @supabase/supabase-js @supabase/ssr`. Añadir las dos variables a `.env.template` y a `.env.local` (valores obtenidos con el MCP: `get_project_url` y `get_publishable_keys`). Si SPEC 03 dejó `.env.example`, añadirlas también ahí. Verificar: `npm run build` pasa.
3. **Verificación de conexión.** Crear `scripts/check-supabase.mjs` y el script `"supabase:check": "node --env-file=.env.local scripts/check-supabase.mjs"`. Consulta `GET {URL}/auth/v1/settings` con la cabecera `apikey`; imprime OK y sale con código 0, o imprime la causa (variable ausente, error de red, estado HTTP) y sale con código 1. Nunca imprime la clave. Verificar: `npm run supabase:check` da OK.
4. **Clientes.** Crear `lib/supabase/client.ts` y `lib/supabase/server.ts` según la guía oficial de `@supabase/ssr`. El `setAll` del servidor ignora el error de escribir cookies desde un Server Component. Verificar: `npx tsc --noEmit`.
5. **Proxy.** Leer `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md` y su referencia de API. Crear `lib/supabase/proxy.ts` (`updateSession`, que llama a `supabase.auth.getClaims()` justo después de crear el cliente y aplica a la respuesta las cookies y cabeceras que entregue `setAll`) y `proxy.ts` con un `matcher` que excluya `_next/static`, `_next/image`, `favicon.ico` e imágenes. Verificar: todas las rutas siguen respondiendo igual.
6. **Cierre.** Verificar: `npm run lint`, `npx tsc --noEmit`, `npm run build` y `npm run supabase:check` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [x] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [x] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr`.
- [x] `.env.template` documenta las dos variables sin valores secretos y `.env.local` no está versionado.
- [x] `npm run supabase:check` con variables válidas imprime OK y sale con código 0.
- [x] Con una clave inválida o una variable ausente, el script indica la causa, sale con código 1 y no imprime la clave.
- [x] Existen `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/proxy.ts` y `proxy.ts`.
- [x] El build reporta el proxy como activo.
- [ ] `/`, `/games`, `/juegos/[id]`, `/jugar/[id]`, `/salon`, `/acceso` y `/about` cargan sin errores en consola ni en el terminal.
- [x] El proxy no redirige ni bloquea ninguna ruta.
- [x] El acceso simulado y el guardado de puntuaciones funcionan igual que antes.
- [x] No hay ninguna secret key ni `service_role` en el repo, ni `SUPABASE_DB_PASSWORD` en `.next/static`.
- [x] El proyecto de Supabase sigue sin tablas ni migraciones.

### Error conocido (anterior a este spec)

El criterio sin marcar no se cumple cuando hay una sesión simulada (`av_user` en `localStorage`): la consola muestra un error de hidratación de React (#418 en producción). Como invitado no aparece. Las rutas responden bien y el terminal no muestra errores.

Se reproduce en `main`, sin el código de este spec.

Causa probable, sin verificar con un arreglo: `<Nav>` está dentro de un `<Suspense>` en `app/layout.tsx` y se hidrata después de que `SessionProvider` ya leyó la sesión, así que el cliente pinta el botón del usuario donde el servidor puso el enlace "Iniciar Sesión".

Queda para un spec aparte: este no cambia el nav ni `lib/session.tsx`.

---

## Decisiones tomadas y descartadas

- **Sí:** spec limitado a la integración. Decisión del usuario; datos, Auth, Realtime y Edge Functions van en specs propios.
- **No:** incluir Auth o puntuaciones aquí. Spec demasiado grande.
- **Sí:** `@supabase/ssr` con sesión en cookies. Funciona en servidor y navegador.
- **No:** solo `supabase-js` con sesión en `localStorage`. El servidor no podría leer la sesión.
- **Sí:** incluir el proxy ahora. El spec de Auth queda centrado en pantallas y lógica.
- **Sí:** verificar con un script npm. No añade rutas a la app.
- **No:** `/api/health`. Quedaría publicado en producción.
- **Sí:** fusionar SPEC 03 antes de implementar. Ambos tocan `package.json` y `.env.template`.

Acordado para specs futuros (no se implementa aquí):

- **Auth:** correo y contraseña, sin confirmación de correo. Google y GitHub no entran por ahora.
- **Esquema:** SQL versionado en `supabase/migrations/` y aplicado al proyecto remoto con el MCP, sin Docker.

---

## Riesgos identificados

| Riesgo                                                                                                    | Mitigación                                                                                            |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Con `cacheComponents`, usar el cliente de servidor (lee `cookies()`) fuera de `<Suspense>` rompe el build | En este spec ninguna página lo usa; los specs que lo hagan deben envolverlo en `<Suspense>`.          |
| El cliente de servidor no se ejercita hasta que un spec lo use                                            | Se acepta; `tsc` y el build validan tipos e imports.                                                  |
| El proxy corre en cada petición y falla si faltan las variables en el despliegue                          | Configurar ambas variables en el hosting antes de desplegar y en `.env.local` antes de `npm run dev`. |
| La guía de Supabase difiere de la convención de Next 16.4                                                 | Contrastar con `node_modules/next/dist/docs/` antes de escribir, según `CLAUDE.md`.                   |
| Exponer una clave con privilegios al navegador                                                            | Solo la publishable key lleva `NEXT_PUBLIC_`. Toda tabla futura se crea con RLS activado.             |

---

## Lo que **no** está en este spec

- Tablas, RLS, migraciones y tipos.
- Autenticación real y cambios en `/acceso`.
- Puntuaciones en base de datos.
- Realtime, Edge Functions y Storage.
- Cambios de interfaz y tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
