import { useEffect, useState } from "react";

import { dayOf, streakOn } from "@/data/progress";
import { useAppActive } from "./useAppActive";
import { useProgress } from "./useProgress";

/** Los días seguidos que lleva jugando, si hoy ya jugó y qué día es. Al volver a la app otro día se pone al día. */
export const useStreak = () => {
  const progress = useProgress();
  const active = useAppActive();
  const [day, setDay] = useState(() => dayOf(new Date()));
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setDay(dayOf(new Date())), 0);
    return () => clearTimeout(timer);
  }, [active, progress]);
  return { ...streakOn(progress, day), day, progress };
};
