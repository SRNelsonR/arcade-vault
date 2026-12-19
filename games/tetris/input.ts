// Teclas que el navegador usaría para hacer scroll.
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);
/** Acciones del juego. Cada keydown (incluida la repetición del teclado) llama a la suya, como en el original. */
export interface InputActions {
  moveLeft(): void;
  moveRight(): void;
  softDrop(): void;
  rotate(): void;
  hardDrop(): void;
  togglePause(): void;
}
export interface Input {
  dispose(): void;
}
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
/** isActive devuelve false cuando el teclado no pertenece al juego (partida terminada). */
export function createInput(
  isActive: () => boolean,
  actions: InputActions,
): Input {
  const ignore = (e: KeyboardEvent) => !isActive() || isTyping(e.target);
  const onKeyDown = (e: KeyboardEvent) => {
    // Los atajos del navegador (Ctrl+P, Alt+←) no son del juego.
    if (ignore(e) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (SCROLL_KEYS.has(e.code)) e.preventDefault();
    switch (e.code) {
      case "KeyP":
      case "Escape":
        actions.togglePause();
        break;
      case "ArrowLeft":
        actions.moveLeft();
        break;
      case "ArrowRight":
        actions.moveRight();
        break;
      case "ArrowDown":
        actions.softDrop();
        break;
      case "ArrowUp":
      case "KeyX":
        actions.rotate();
        break;
      case "Space":
        actions.hardDrop();
        break;
    }
  };
  // Evita que Espacio "pulse" el botón que tenga el foco (PAUSA, FIN…).
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === "Space" && !ignore(e)) e.preventDefault();
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  return {
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}
