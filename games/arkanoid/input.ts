import { W } from "./constants";
// Solo las flechas que mueven la paleta se le quitan al navegador (scroll).
const SCROLL_KEYS = new Set(["ArrowLeft", "ArrowRight"]);
export interface Input {
  keys: Record<string, boolean>; // teclas mantenidas
  pressed(code: string): boolean; // pulsación puntual; se consume al leerla
  takeMouseX(): number | null; // última posición del ratón en coordenadas lógicas; se consume
  clear(): void;
  dispose(): void;
}
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
/** isActive devuelve false cuando los controles no pertenecen al juego (partida terminada). */
export function createInput(
  canvas: HTMLCanvasElement,
  isActive: () => boolean,
): Input {
  const keys: Record<string, boolean> = {};
  const justPressed: Record<string, boolean> = {};
  let mouseX: number | null = null;
  const onKeyDown = (e: KeyboardEvent) => {
    // Los atajos del navegador (Ctrl+P, Alt+←) no son del juego.
    if (!isActive() || isTyping(e.target) || e.ctrlKey || e.altKey || e.metaKey)
      return;
    if (SCROLL_KEYS.has(e.code)) e.preventDefault();
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  };
  // Soltar siempre se registra, para que ninguna tecla quede pegada.
  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = false;
  };
  // El canvas se escala por CSS: se convierte de píxeles de pantalla a lógicos.
  const onMouseMove = (e: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (!isActive() || rect.width === 0) return;
    mouseX = (e.clientX - rect.left) * (W / rect.width);
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("mousemove", onMouseMove);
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
    takeMouseX() {
      const value = mouseX;
      mouseX = null;
      return value;
    },
    clear() {
      reset(keys);
      reset(justPressed);
      mouseX = null;
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousemove", onMouseMove);
    },
  };
}
