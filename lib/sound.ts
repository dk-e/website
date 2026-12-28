import {
  isEnabled,
  play,
  setEnabled,
  setVolume,
  unlock,
} from "@anaarsonist/ruido";

export { play };

const KEY = "sound";
const listeners = new Set<() => void>();

// Reading or writing localStorage throws where the browser blocks site data.
function saved() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

if (typeof window !== "undefined") {
  setVolume(0.5);
  setEnabled(saved() !== "off");
}

export function setSound(on: boolean) {
  setEnabled(on);
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  for (const listener of listeners) listener();
  if (on) play("toggle");
}

export function onSoundChange(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Call in the click itself when the sound comes later: Safari only starts audio during a gesture. */
export function readySound() {
  if (isEnabled()) void unlock();
}

export { isEnabled as soundOn };
