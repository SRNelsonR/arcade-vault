export type Direction = "up" | "down" | "left" | "right";
const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};
export interface Input {
  takeDirections(): Direction[]; // en orden de pulsación; se consumen al leerlas
  takePause(): boolean; // P o Esc; se consume al leerla
  clear(): void;
  dispose(): void;
}
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
/** isActive devuelve false cuando el teclado no pertenece al juego (partida terminada). */
export function createInput(isActive: () => boolean): Input {
  let directions: Direction[] = [];
  let pause = false;
  const onKeyDown = (e: KeyboardEvent) => {
    // Los atajos del navegador (Ctrl+P, Alt+←) no son del juego.
    if (!isActive() || isTyping(e.target) || e.ctrlKey || e.altKey || e.metaKey)
      return;
    const direction = DIRECTION_KEYS[e.code];
    // También en las repeticiones: una flecha mantenida no debe hacer scroll.
    if (direction) e.preventDefault();
    if (e.repeat) return;
    if (direction) directions.push(direction);
    else if (e.code === "KeyP" || e.code === "Escape") pause = true;
  };
  window.addEventListener("keydown", onKeyDown);
  return {
    takeDirections() {
      const taken = directions;
      directions = [];
      return taken;
    },
    takePause() {
      const taken = pause;
      pause = false;
      return taken;
    },
    clear() {
      directions = [];
      pause = false;
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
