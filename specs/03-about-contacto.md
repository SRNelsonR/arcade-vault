# SPEC 03 — Página About y formulario de contacto con Resend

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-01
> **Objetivo:** Implementar en `/about` la página About de `references/templates/home-about/about.jsx`, con un formulario de contacto que envía un correo real al equipo mediante Resend desde una Server Action.

---

## Por qué existe este spec

El SPEC 02 dejó fuera About, el enlace "Acerca de" y su CSS. El template simula el envío (`setSent`) sin backend. Este spec porta la página tal cual y sustituye la simulación por un envío real con Resend. Es la primera vez que el proyecto tiene código de servidor con secretos, así que se fijan variables de entorno, validación y antispam.

---

## Alcance

**Dentro:**

- Ruta `/about` con: hero (`▸ ACERCA DE`, título, misión), 3 highlights con icono pixel (HEART, BROWSER, PLANT), divisor de 24 píxeles animados y sección de contacto (intro, 3 tips, formulario).
- Formulario con NOMBRE, CORREO ELECTRÓNICO y MENSAJE, copy y placeholders idénticos al template.
- Validación en cliente del template: campo vacío → animación `shake` sin enviar.
- Server Action `sendContactMessage` que valida en servidor y envía un correo de texto plano al equipo con Resend (`replyTo` = correo del usuario).
- Estado de envío: botón deshabilitado con texto `▶  TRANSMITIENDO…`.
- Éxito: panel `VAULT-OS // TERMINAL` del template con `GRACIAS, {NOMBRE}.` y botón "ENVIAR OTRO MENSAJE" que limpia el formulario.
- Error: se conservan los datos, `shake` y una línea `[ERROR] NO SE PUDO ENVIAR. INTÉNTALO DE NUEVO.` encima del botón.
- Honeypot: campo oculto `website`; si llega relleno se responde éxito sin llamar a Resend.
- Efecto `reveal` en el divisor y en la sección de contacto, reutilizando `components/home/reveal.tsx`.
- Enlace "Acerca de" (`/about`) en el nav de escritorio y en el panel móvil, después de "Salón de la Fama".
- CSS del bloque `ABOUT PAGE` de `references/templates/home-about/styles.css` (líneas ~1071–1146: `.about*`, `.highlight*`, `.div-*`, `pxblink`, `.contact-*`, `shake`, `.btn.press`, `.terminal-success`, `.term-*`).
- Dependencia `resend` y archivo `.env.example` documentando las variables.

**Fuera de alcance (para otros specs):**

- Correo de confirmación al usuario (requiere dominio verificado).
- Plantilla HTML / React Email.
- Rate limiting, CAPTCHA o Turnstile.
- Guardar los mensajes en base de datos o panel de administración.
- CSS del gamepad (`.gp-*`, `.dp-*`, `.gp-themer`), `tweaks` y `spinner`.
- Errores por campo en el formulario (solo mensaje general).
- Cambios de diseño respecto al template; no se vuelve a invocar `/frontend-design`.
- Tests automatizados e internacionalización.

---

## Modelo de datos

```ts
// app/about/actions.ts  ("use server")
export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }   // nombre recortado, para "GRACIAS, {NOMBRE}."
  | { status: "error" };

export async function sendContactMessage(
  prev: ContactState,
  formData: FormData,   // name, email, msg, website (honeypot)
): Promise<ContactState>;
```

```ts
// lib/about.ts
export type HighlightIcon = "HEART" | "BROWSER" | "PLANT";
export interface Highlight { icon: HighlightIcon; text: string; color: "magenta" | "cyan" | "green" }
export const HIGHLIGHTS: Highlight[];   // 3 elementos, literales del template
```

Variables de entorno (en `.env.local`, ignorado por `.gitignore`; documentadas en `.env.example`):

```
RESEND_API_KEY=re_xxx
CONTACT_TO_EMAIL=equipo@ejemplo.com
CONTACT_FROM_EMAIL="Arcade Vault <onboarding@resend.dev>"
```

Convenciones:

- Límites de validación en servidor tras `trim`: nombre 1–60, correo 1–120 con regex simple `^[^\s@]+@[^\s@]+\.[^\s@]+$`, mensaje 1–2000.
- Asunto: `[Arcade Vault] Mensaje de {nombre}`. Cuerpo en texto plano: nombre, correo y mensaje.
- Si falta alguna variable de entorno, la acción devuelve `{ status: "error" }` y registra `console.error` en servidor (nunca expone la causa al cliente).
- No se agrega ninguna clave a `localStorage`.

---

## Plan de implementación

1. **Dependencia y entorno.** `npm install resend`. Crear `.env.example` con las tres variables. Verificar: `npm run build` pasa.
2. **CSS de About.** Portar a `app/globals.css` el bloque `ABOUT PAGE` (~1071–1146 de `styles.css`), cotejando que `.field`, `blink` y `.reveal` ya existen para no duplicarlos. Añadir solo una regla para la línea de error (`.contact-error`, color magenta, fuente pixel) y para ocultar el honeypot. Verificar: build pasa.
3. **Datos e iconos.** Crear `lib/about.ts` (`HIGHLIGHTS`) y `components/about/highlight-icon.tsx` (Server Component, SVG del template con props React válidas). Verificar: `npx tsc --noEmit`.
4. **Reveal genérico.** Añadir a `components/home/reveal.tsx` una prop opcional `as?: "section" | "div"` (por defecto `section`) para el divisor. Verificar: el Home sigue igual.
5. **Server Action.** Crear `app/about/actions.ts` con `sendContactMessage`: honeypot → validación → `new Resend(key).emails.send({ from, to, replyTo, subject, text })` → `success` o `error` (también si Resend devuelve `error`). Consultar `node_modules/next/dist/docs/` sobre Server Actions y `useActionState` antes de escribir.
6. **Formulario.** Crear `components/about/contact-form.tsx` (Client) con `useActionState`: estado controlado de los 3 campos, `shake` si hay vacíos (sin enviar), botón `TRANSMITIENDO…` con `isPending`, línea de error con `shake` al recibir `error`, terminal de éxito con el nombre en mayúsculas y "ENVIAR OTRO MENSAJE" que vuelve a `idle` y limpia campos.
7. **Página `/about`.** Crear `app/about/page.tsx` (Server Component, `metadata` con título) con hero, highlights (`transitionDelay` i*80 ms), divisor en `<Reveal as="div">`, sección de contacto en `<Reveal>` con intro, tips y `<ContactForm />`. Verificar: `/about` renderiza igual al template.
8. **Nav.** En `components/nav.tsx` añadir `"about"` a `Section`, activo solo en `/about`, y el enlace "Acerca de" en escritorio y panel móvil tras "Salón de la Fama". Verificar: `npm run lint` y `npm run build` pasan.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [x] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [x] `/about` muestra `ACERCA DE ARCADE VAULT`, el párrafo de misión y 3 highlights (magenta, cyan, verde) con sus iconos.
- [x] El divisor muestra 24 píxeles parpadeando y aparece con `reveal` al hacer scroll, igual que la sección de contacto.
- [x] La sección de contacto muestra `CONTÁCTANOS`, los 3 tips con sus LEDs y los 3 campos con los placeholders del template.
- [x] Enviar con algún campo vacío hace `shake` y no ejecuta la Server Action (no hay petición de red).
- [x] Mientras se envía, el botón está deshabilitado y dice `▶  TRANSMITIENDO…`.
- [x] Con variables válidas, enviar el formulario entrega un correo en `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de {nombre}`, el mensaje en el cuerpo y `Reply-To` igual al correo escrito.
- [x] Tras el éxito se muestra el panel `VAULT-OS // TERMINAL` con `GRACIAS, {NOMBRE EN MAYÚSCULAS}.`.
- [x] "ENVIAR OTRO MENSAJE" vuelve al formulario con los 3 campos vacíos.
- [x] Sin `RESEND_API_KEY` (o con una inválida), el envío muestra `[ERROR] NO SE PUDO ENVIAR. INTÉNTALO DE NUEVO.`, hace `shake` y conserva lo escrito.
- [x] Un correo con formato inválido (p. ej. enviado saltando el `type="email"`) o un mensaje de más de 2000 caracteres devuelve error y no llama a Resend.
- [x] Rellenar el campo honeypot `website` muestra éxito y no se envía ningún correo.
- [x] `RESEND_API_KEY` no aparece en ningún bundle de cliente (buscar `re_` en `.next/static` tras el build).
- [x] El nav muestra "Inicio", "Biblioteca", "Salón de la Fama" y "Acerca de" en escritorio y en el panel móvil; "Acerca de" está resaltado solo en `/about`.
- [x] El Home sigue mostrando sus secciones con `reveal` igual que antes.
- [ ] En ancho ≤ 768 px `/about` no tiene scroll horizontal y la grilla de contacto pasa a una columna.
- [x] Recargar `/about` no produce errores de hydration en la consola.
- [x] `globals.css` no contiene reglas `.gp-*`, `.dp-*` ni `.gp-themer` nuevas.
- [x] `.env.example` existe con las 3 variables y `.env.local` no está versionado.

---

## Decisiones tomadas y descartadas

- **Sí:** ruta `/about`. Coincide con el template y con lo previsto en el SPEC 02.
- **No:** `/acerca`. Más coherente con `/salon`, pero el usuario eligió `/about`.
- **Sí:** Server Action con `useActionState`. Sin endpoint público, menos código y nativo del App Router.
- **No:** Route Handler `POST /api/contact`. Solo aporta si otro cliente necesitara el endpoint.
- **Sí:** un único correo al equipo con `replyTo` del usuario. Funciona con `onboarding@resend.dev` sin dominio verificado.
- **No:** acuse de recibo al usuario. Requiere dominio verificado; va en otro spec.
- **Sí:** remitente y destinatario por variables de entorno (`CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`). Cambiar a dominio propio no toca código.
- **Sí:** validación manual sin dependencias. Tres campos no justifican `zod`.
- **Sí:** honeypot como única medida antispam. Cero fricción y cero dependencias.
- **No:** rate limit en memoria. Poco fiable en serverless y amplía el alcance.
- **Sí:** correo en texto plano. Evita inyección HTML con el contenido del usuario.
- **No:** React Email. Más dependencias para un correo interno.
- **Sí:** error como línea en el formulario + `shake`, conservando los datos. Mínimo CSS nuevo fuera del template.
- **No:** terminal en modo `[FAIL]`. Más vistoso pero añade diseño no presente en el template.
- **Sí:** botón deshabilitado con `TRANSMITIENDO…` durante el envío. Evita dobles envíos sin CSS nuevo.
- **No:** animar la terminal durante el envío. Más estados para poco beneficio.
- **Sí:** reutilizar `Reveal` del Home con prop `as`. Evita duplicar el `IntersectionObserver` del template.
- **Sí:** enlace "Acerca de" tras "Salón de la Fama", como en `nav.jsx` del template.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| `onboarding@resend.dev` solo entrega a la casilla de la cuenta Resend | `CONTACT_TO_EMAIL` debe ser ese correo en desarrollo; con dominio verificado se cambia solo la variable. |
| Fuga de `RESEND_API_KEY` al cliente | La clave solo se lee en `app/about/actions.ts` (`"use server"`), nunca con prefijo `NEXT_PUBLIC_`; criterio de aceptación lo verifica en el bundle. |
| Cache Components o prerender intentan ejecutar Resend en build | El envío solo ocurre dentro de la Server Action; la página no lee env ni datos dinámicos. Consultar `node_modules/next/dist/docs/` antes de escribir. |
| Spam a pesar del honeypot | Aceptado en este spec; rate limit o CAPTCHA van en otro. |
| Inyección de cabeceras vía nombre en el asunto | Recortar a 60 caracteres y eliminar saltos de línea del nombre antes de usarlo en el asunto. |
| Clases CSS duplicadas (`.field`, `blink`, `.reveal`) | Cotejar cada selector con `app/globals.css` antes de pegar. |
| El `shake` no se reinicia si se dispara dos veces seguidas | Quitar la clase con `setTimeout` de 400 ms como en el template antes de volver a aplicarla. |

---

## Lo que **no** está en este spec

- Correo de confirmación al usuario y plantillas HTML.
- Rate limiting, CAPTCHA o almacenamiento de mensajes.
- CSS y componentes del gamepad.
- Errores por campo en el formulario.
- Tests automatizados e internacionalización.
- Cambios de diseño respecto al template.

Cada uno de esos puntos, si se aborda, va en su propio spec.
