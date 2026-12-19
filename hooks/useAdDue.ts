import { useEffect, useState } from "react";

import { AD_EVERY_MS } from "@/services/ads";
import { useAppSelector } from "@/store/store";

/**
 * Toca anuncio: pasó un minuto desde el último de pantalla completa (o desde que se abrió el juego). El anuncio no
 * sale en ese momento: espera a que el jugador esté en una pausa (inicio, nivel perdido o nivel superado).
 */
export function useAdDue() {
  const readyAt = useAppSelector((s) => s.ui.adClockAt) + AD_EVERY_MS;
  // El minuto que ya se cumplió; con un anuncio nuevo readyAt cambia y vuelve a no tocar.
  const [reached, setReached] = useState<number | null>(null);
  useEffect(() => {
    const timeout = setTimeout(() => setReached(readyAt), Math.max(0, readyAt - Date.now()));
    return () => clearTimeout(timeout);
  }, [readyAt]);
  return reached === readyAt;
}
