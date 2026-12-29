import { useCallback, useEffect, useEffectEvent, useState } from "react";

import { secondsLeft, type Clock } from "@/data/clock";

/**
 * Reloj del nivel. Guarda la hora a la que se acaba el tiempo, no lo que queda: por eso no se detiene nunca, ni con una
 * ventana abierta, ni al compartir, ni con la app en segundo plano. `playing = false` es el fin del nivel.
 */
export const useLevelTimer = (initial: Clock, playing: boolean, onExpire: () => void) => {
  const [clock, setClock] = useState(initial);
  const [now, setNow] = useState(() => Date.now());
  const expire = useEffectEvent(onExpire);
  const { endsAt, total } = clock;

  useEffect(() => {
    if (!playing || endsAt === null) return;
    let interval: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      // La pantalla solo se vuelve a dibujar cuando cambia el segundo, no en cada comprobación.
      const time = Date.now();
      setNow((shown) => (secondsLeft({ endsAt, total }, shown) === secondsLeft({ endsAt, total }, time) ? shown : time));
      if (secondsLeft({ endsAt, total }, Date.now()) > 0) return;
      clearInterval(interval);
      expire();
    };
    interval = setInterval(tick, 200);
    tick();
    return () => clearInterval(interval);
  }, [playing, endsAt, total]);

  /** Empieza a contar desde `seconds`. */
  const start = useCallback((seconds: number) => {
    setNow(Date.now());
    setClock({ endsAt: Date.now() + seconds * 1000, total: seconds });
  }, []);

  const add = useCallback((seconds: number) => {
    setClock((c) => ({ endsAt: (c.endsAt ?? Date.now()) + seconds * 1000, total: c.total + seconds }));
  }, []);

  return { clock, left: secondsLeft(clock, now), start, add };
};
