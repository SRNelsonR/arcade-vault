import { useSyncExternalStore } from "react";

const KEY = "av_player_name";

// Sin suscripción: React relee el snapshot en cada render.
const subscribe = () => () => {};

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function rememberPlayerName(name: string): void {
  try {
    window.localStorage.setItem(KEY, name);
  } catch {
    // localStorage bloqueado o lleno: se sigue sin recordar.
  }
}

/** Último nombre con el que se guardó una puntuación; null si no hay. */
export function useRememberedPlayerName(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
