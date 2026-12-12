import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

/**
 * Reloj del nivel. Se detiene con `running = false` (ventana abierta, anuncio,
 * app en segundo plano) y sigue donde iba.
 */
export const useLevelTimer = (seconds: number, running: boolean, onExpire: () => void) => {
  const clock = useRef({ ms: seconds * 1000, since: null as number | null });
  const [left, setLeft] = useState(seconds);
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (!running) return;
    const state = clock.current;
    const remaining = () => Math.max(0, state.ms - (Date.now() - (state.since ?? Date.now())));
    state.since = Date.now();

    const interval = setInterval(() => {
      const ms = remaining();
      setLeft(Math.ceil(ms / 1000));
      if (ms === 0) {
        clearInterval(interval);
        expire();
      }
    }, 200);

    return () => {
      clearInterval(interval);
      state.ms = remaining();
      state.since = null;
    };
  }, [running]);

  const reset = useCallback((value: number) => {
    clock.current.ms = value * 1000;
    if (clock.current.since !== null) clock.current.since = Date.now();
    setLeft(value);
  }, []);

  const add = useCallback((value: number) => {
    clock.current.ms += value * 1000;
    setLeft((current) => current + value);
  }, []);

  return { left, reset, add };
};
