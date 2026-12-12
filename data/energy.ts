export const MAX_ENERGY = 10;
/** Costo de jugar, reintentar o pedir tiempo. */
export const ENERGY_COST = 2;
/** Espera al quedarse sin energía. */
export const COOLDOWN_MS = 10 * 60 * 1000;
/** Energía por ver un anuncio (opcional). */
export const AD_REWARD = 10;

export interface EnergyState {
  energy: number;
  /** Momento (ms) en que vuelve la energía, o null si no hay espera. */
  cooldownEndsAt: number | null;
}

/**
 * Única regla de la espera: si no alcanza para jugar corre el reloj, y al terminar
 * la energía vuelve a MAX_ENERGY. Usa la hora real, así que cuenta con la app cerrada.
 */
export const settleEnergy = (state: EnergyState, now: number): EnergyState => {
  const energy = Number.isFinite(state.energy) ? Math.max(0, state.energy) : MAX_ENERGY;
  if (energy >= ENERGY_COST) return { energy, cooldownEndsAt: null };

  const endsAt = state.cooldownEndsAt;
  if (endsAt == null) return { energy, cooldownEndsAt: now + COOLDOWN_MS };
  if (now >= endsAt) return { energy: MAX_ENERGY, cooldownEndsAt: null };
  // Si atrasan el reloj del teléfono, la espera nunca pasa de 10 minutos.
  return { energy, cooldownEndsAt: Math.min(endsAt, now + COOLDOWN_MS) };
};
