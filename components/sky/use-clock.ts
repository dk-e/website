import { useSyncExternalStore } from "react";

// Ticks every 15 s; null while rendering on the server, so the time is
// only ever shown once it's the reader's own clock.
const TICK_MS = 15_000;
const subscribe = (onTick: () => void) => {
  const id = setInterval(onTick, TICK_MS);
  return () => clearInterval(id);
};

/** The current time, refreshed every 15 seconds, or null before hydration. */
export function useClock() {
  const tick = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / TICK_MS),
    () => null,
  );
  return tick === null ? null : new Date();
}
