import { giftTime } from "@/data/energy";
import { useAppSelector } from "@/store/store";
import { useCountdown } from "./useCountdown";

/** Segundos que faltan para el regalo de energía de Plus (0: listo para reclamar). */
export const useGiftCountdown = () => {
  const stored = useAppSelector((s) => s.energy.giftReadyAt ?? null);
  const readyAt = stored === null ? null : giftTime({ energy: 0, cooldownEndsAt: null, giftReadyAt: stored }, Date.now());
  return useCountdown(readyAt);
};
