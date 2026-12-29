import { useEffect, useRef, useState } from "react";

/**
 * Lo que toca enseñar, sin atropellos: cada cosa se queda al menos sus `ms` antes de dejar paso a la siguiente, y entonces va la
 * más nueva. `key` distingue una de otra. `rush`: esta no espera.
 */
export const useTurns = <T,>(want: T, key: string, ms: number, rush = false): T => {
  const [now, setNow] = useState({ want, key, ms });
  const since = useRef(0);
  useEffect(() => {
    since.current = Date.now();
  }, [now]);
  useEffect(() => {
    if (key === now.key) return;
    const wait = rush ? 0 : Math.max(0, since.current + now.ms - Date.now());
    const timer = setTimeout(() => setNow({ want, key, ms }), wait);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `want` va con su `key`.
  }, [key, ms, rush, now]);
  return now.want;
};
