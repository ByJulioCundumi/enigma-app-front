import { useEffect, useState } from "react";

/** Segundos que faltan para una hora dada. Solo corre mientras hay cuenta atrás. */
export const useCountdown = (endsAt: number | null) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => setNow(Date.now());
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [endsAt]);

  return endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
};
