// Teclas que el navegador usaría para hacer scroll.
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);

export interface Input {
  keys: Record<string, boolean>; // teclas mantenidas
  pressed(code: string): boolean; // pulsación puntual; se consume al leerla
  clear(): void;
  dispose(): void;
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

/** isActive devuelve false cuando el teclado no pertenece al juego (partida terminada). */
export function createInput(isActive: () => boolean): Input {
  const keys: Record<string, boolean> = {};
  const justPressed: Record<string, boolean> = {};

  const ignore = (e: KeyboardEvent) => !isActive() || isTyping(e.target);

  const onKeyDown = (e: KeyboardEvent) => {
    // Los atajos del navegador (Ctrl+P, Alt+←) no son del juego.
    if (ignore(e) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (SCROLL_KEYS.has(e.code)) e.preventDefault();
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  };

  const onKeyUp = (e: KeyboardEvent) => {
    // Soltar siempre se registra, para que ninguna tecla quede pegada.
    keys[e.code] = false;
    // Evita que Espacio "pulse" el botón que tenga el foco.
    if (e.code === "Space" && !ignore(e)) e.preventDefault();
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const reset = (record: Record<string, boolean>) => {
    for (const code of Object.keys(record)) record[code] = false;
  };

  return {
    keys,
    pressed(code) {
      const value = justPressed[code] ?? false;
      justPressed[code] = false;
      return value;
    },
    clear() {
      reset(keys);
      reset(justPressed);
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}
