---
name: nuevo-juego
description: Diseña el spec para añadir un juego real jugable con su leaderboard a Arcade Vault. Úsalo cuando se pida añadir, portar, crear o integrar un juego en la plataforma (desde references/started-games/ como tetris o arkanoid, o uno nuevo sin referencia). Solo genera el spec en specs/; no escribe código.
argument-hint: "<carpeta de references/started-games o nombre/descripción del juego>"
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*), Bash(grep:*)
---

# /nuevo-juego — Spec para integrar un juego real con leaderboard

## Contexto de sesión

Fecha de hoy (úsala en la cabecera del spec, nunca la adivines):
!`date +%F`

Specs existentes:
!`ls specs/ 2>/dev/null || echo "No existe la carpeta specs/"`

Juegos de referencia disponibles:
!`ls references/started-games/ 2>/dev/null || echo "No existe references/started-games/"`

Juegos reales ya integrados (motor y rutas):
!`ls games/ app/games/ 2>/dev/null`

Ids y títulos del catálogo en las migraciones (para `sort_order`, categoría y `playable` lee las migraciones completas con `Read`):
!`grep -hE "^\s+\('[a-z0-9-]+', '" supabase/migrations/*.sql 2>/dev/null | cut -c1-90`

---

Este skill convierte "quiero este juego en Arcade Vault" en un **spec** listo para `/spec-impl`. El patrón técnico ya está resuelto en SPEC 05 (ASTEROIDS) y SPEC 06 (catálogo y puntuaciones en Supabase); aquí se aplica a un juego concreto. **No escribes código, migraciones ni cambias Supabase.** Tu único entregable es `specs/NN-juego-<id>.md`.

Responde en el mismo idioma del prompt (en este proyecto, español).

## Fase 1 — Contexto

1. Lee `CLAUDE.md`.
2. **Lee el skill `/spec`** (`.claude/skills/spec/SKILL.md` y `.claude/skills/spec/template.md`). Es la referencia del método spec-driven del proyecto: orden de secciones, reglas de la cabecera (objetivo en una frase), criterios de aceptación booleanos, sección de decisiones, estados válidos, numeración y las reglas de guardado. Debes haberlo leído **antes de escribir el archivo del spec**; si no se puede leer, avisa al usuario y no escribas el spec.
3. Lee `integracion.md` y `plantilla-spec.md` (en este mismo directorio): son el patrón técnico y el esqueleto específico de un juego. Si `plantilla-spec.md` contradice a `/spec` en estructura o reglas generales, manda `/spec`; si contradice en el patrón técnico del juego, manda `integracion.md`.
4. Lee `specs/05-juego-asteroids.md` y `specs/06-leaderboard-y-tabla-juegos.md` para copiar idioma, estados (`Borrador`, `Implementado`…), tono y nivel de detalle. Si ya existe un spec posterior de otro juego, léelo también: es el precedente más reciente.
5. Si `$ARGUMENTS` está vacío, pide una descripción de una frase del juego o el nombre de la carpeta de referencia.

## Fase 2 — Localizar el origen del juego

1. **Busca primero en `references/started-games/`.** Compara `$ARGUMENTS` con los nombres de carpeta, el `README.md` y el `<title>` de `index.html`. Si hay varias coincidencias posibles, pregunta cuál.
2. **Con referencia:** lee `CLAUDE.md`, `README.md`, `index.html`, `game.js` y los archivos extra (`levels.js`, `style.css`, `assets/`, `specs/`). Antes de preguntar nada, resume al usuario lo que encontraste:
   - tamaño del canvas y bucle (`requestAnimationFrame`, `dt`);
   - constantes, físicas y reglas de puntuación;
   - controles y teclas que hacen scroll por defecto (flechas, Espacio);
   - vidas, niveles y condición de fin de partida;
   - pausa y reinicio (y el texto de reinicio que habría que quitar);
   - HUD: ¿pintado en el canvas o en el DOM? (p. ej. paneles laterales, "siguiente pieza");
   - recursos externos (imágenes, audio, fuentes) que habría que servir desde `public/`;
   - globales y listeners en `window`/`document` que hay que encapsular y poder soltar.
3. **Sin referencia:** diseña el juego por preguntas (Fase 3): mecánica, controles de teclado, puntuación, vidas/niveles, condición de fin, dificultad y resolución lógica. El juego debe ser **original**: no es una recreación de un juego comercial concreto, así que no uses su nombre, personajes, arte ni niveles; propón nombres genéricos.
4. **Comprueba choques con el catálogo** (lista del contexto de sesión). Ejemplos: tetris ↔ `caida`, arkanoid ↔ `bloque-buster`, snake ↔ `serpentina`. Un juego simulado existente **no se reutiliza ni se renombra** (mezclaría puntuaciones, ver SPEC 05): el juego real entra con id, portada, ruta y puntuaciones propios. Avisa del parecido y confírmalo con el usuario en las preguntas.

## Fase 3 — Preguntas

Haz preguntas en bloques de 3 a 5 con `AskUserQuestion`, con tu recomendación primero. **Pregunta solo lo que la referencia no responde** y no reabras las decisiones cerradas de SPEC 05/06 (ver Reglas duras).

Categorías a cubrir cuando falten datos:

- **Identidad:** id kebab-case (no puede coincidir con uno existente), título en mayúsculas, categoría (`ARCADE`, `PUZZLE`, `SHOOTER`, `VERSUS`), color de acento (`cyan`, `magenta`, `yellow`, `green`), textos `short` y `long`.
- **Fidelidad:** port fiel de constantes y reglas (por defecto) o cambios concretos.
- **HUD:** SPEC 05 conservó el HUD del canvas junto al `PlayerHud` de React. Decide qué campos del juego mapean a Puntuación, Vidas y Nivel; si el juego no tiene vidas o niveles, qué muestra `PlayerHud` (ocultar o `—`); y si un panel DOM del original (p. ej. "siguiente pieza") se pinta en el canvas o pasa a React.
- **Pausa y fin:** P/Esc, pausa al ocultar la pestaña, botón FIN, GAME OVER en el canvas sin texto de reinicio.
- **Recursos:** assets en `public/games/<id>/`; el sonido queda fuera salvo que el usuario lo pida.
- **Riesgos propios del juego:** teclas extra que hacen scroll, rendimiento, estado grande que provoque demasiados `onChange`.
- **Alcance:** si el usuario pide algo grande (táctil, multijugador, sonido, Auth), señala que merece su propio spec y propón dejarlo fuera.

Para y escribe cuando puedas responder **sin suponer** a tres cosas: qué archivos aparecen o cambian, cuál es el primer y el último paso, y cómo se verifica que está terminado. Si el usuario quiere saltarse las preguntas, avísale del coste una vez; si insiste, registra "Definición rápida sin aclaraciones detalladas" en la sección de decisiones.

Si la información está completa, escribe el spec entero sin pedir confirmación por secciones.

## Fase 4 — Escribir y guardar el spec

0. **Antes de escribir:** confirma que leíste `/spec` (`SKILL.md` y `template.md`) en la Fase 1 y aplica sus reglas de la Fase 3 y 4 (orden de secciones, estado por defecto, no marcar `Aprobado`, verificar dependencias, no pedir permiso para escribir el archivo, crear `specs/.spec-config.yml` con el contenido por defecto de `/spec` si no existe y no tocarlo si existe).
1. Número: el mayor `NN` de `specs/` más uno, con dos dígitos. Slug: `juego-<id>` → `specs/NN-juego-<id>.md`. Si el archivo ya existe, pregunta.
2. Rellena `plantilla-spec.md` con los datos reales del juego. Sustituye todos los marcadores `<...>`; no dejes ninguno. Cada criterio de aceptación debe ser verificable (booleano), nunca "funciona bien".
3. Cabecera: estado `Borrador`, `Depende de: SPEC 05, SPEC 06` (más los que apliquen), fecha del contexto de sesión, objetivo en **una sola frase**. Si no cabe en una frase, el alcance es demasiado grande: propón dividirlo.
4. Comprueba que cada spec citado en la cabecera exista en `specs/`.
5. Confirma al usuario: ruta del archivo, que está en `Borrador` y que debe revisarlo y pasarlo a `Aprobado`, y el siguiente paso `/spec-impl NN-juego-<id>`. **Detente ahí.**

## Reglas duras

- **Nunca escribas el spec sin haber leído antes `/spec`** (`.claude/skills/spec/SKILL.md` y `template.md`); es la referencia del formato.
- **Nunca escribas código, migraciones ni archivos fuera de `specs/`.** No apliques nada en Supabase.
- **No propongas implementar el spec** tras guardarlo; el usuario ejecuta `/spec-impl`.
- **No reabras decisiones cerradas** (SPEC 05/06): página y reproductor propios por juego (sin ruta dinámica `/games/[id]/play` ni registro de motores), `/jugar/<id>` da 404 para juegos reales, solo puntuaciones reales (sin filas mock), insert directo desde el navegador protegido por RLS, `user_id` nulo, nombre libre de hasta 10 caracteres recordado en `av_player_name`, top 10 fijo sin paginación, sin Realtime, sin controles táctiles ni sonido por defecto.
- **No inventes decisiones** que el usuario no confirmó; pregúntalas en la Fase 3.
- **No recrees un juego comercial** con su nombre, personajes, arte o niveles. Portar los juegos de `references/started-games/` o diseñar uno original está bien.
- Usa siempre `/frontend-design` para la portada y la paleta: indícalo en el plan del spec, no lo invoques aquí.
