export const MAX_ENERGY = 10;
/** Costo de jugar o reintentar. */
export const ENERGY_COST = 2;
/** Lo que cuesta una pista o un tiempo extra de partida (antes de duplicarse). */
export const HELP_COST = 5;
/** Tope del precio de una ayuda: por mucho que se use, nunca cuesta más que esto. */
export const MAX_HELP_COST = 100;
/** Precio de una ayuda según cuántas veces se usó ya en el nivel: se duplica con cada uso hasta el tope (5, 10, 20, 40, 80, 100…). */
export const helpPrice = (uses: number) => Math.min(MAX_HELP_COST, HELP_COST * 2 ** Math.min(uses, 30));

/**
 * Precio guardado de una ayuda: `last` es el escalón del último precio pagado (-1 si está en el inicial) y `clean`,
 * cuántos niveles seguidos se superaron sin usarla.
 */
export type HelpTrack = { last: number; clean: number };
export const FRESH_HELP: HelpTrack = { last: -1, clean: 0 };
/** Niveles superados seguidos sin usar una ayuda para que su precio vuelva a 5. */
export const HELP_RESET_LEVELS = 3;

/**
 * Escalón del precio de la próxima ayuda: el siguiente al último pagado. Al reintentar, salir o pasar de nivel sigue
 * en el que se alcanzó (el que ya mostraba el botón); nunca retrocede hasta los niveles limpios de helpAfterSolve.
 */
export const helpStep = (track: HelpTrack) => track.last + 1;

/** Al superar un nivel: si no usó la ayuda, suma un nivel limpio; con 3 seguidos vuelve al precio inicial. */
export const helpAfterSolve = (track: HelpTrack, used: boolean): HelpTrack => {
  if (used) return { last: track.last, clean: 0 };
  const clean = track.clean + 1;
  return clean >= HELP_RESET_LEVELS ? FRESH_HELP : { last: track.last, clean };
};
/** Espera al quedarse sin energía. */
export const COOLDOWN_MS = 10 * 60 * 1000;
/** Espera con VIP (Sin anuncios): 10 segundos, casi nada, pero sin volver la energía infinita (así los paquetes siguen teniendo sentido). */
export const VIP_COOLDOWN_MS = 10 * 1000;
/** Energía por cada nivel acertado; con VIP (Sin anuncios), cinco veces más. */
export const LEVEL_REWARD = 1;
export const VIP_LEVEL_MULTIPLIER = 5;
export const levelReward = (isVip: boolean) => LEVEL_REWARD * (isVip ? VIP_LEVEL_MULTIPLIER : 1);
/** Energía por ver un anuncio (opcional). */
export const AD_REWARD = 10;
/** Regalo de energía de Plus: como no ven anuncios con premio, cada cierto tiempo pueden reclamar esta energía a mano. */
export const GIFT_REWARD = 20;
export const GIFT_INTERVAL_MS = 30 * 1000;
/** Los datos del regalo para el texto «giftPerk». */
export const GIFT_TEXT = { r: GIFT_REWARD, s: GIFT_INTERVAL_MS / 1000 };
/** Regalo único para quien compró el VIP cuando incluía energía ilimitada. */
export const LEGACY_VIP_GIFT = 500;
/** Cuántas compras acreditadas se recuerdan para no sumar dos veces la misma. */
const CREDITED_LIMIT = 100;

/** Paquetes de energía: compras consumibles de Google Play, que se pueden repetir. */
// Los ID de Google Play conservan las cantidades antiguas (150, 500…): un ID no se puede cambiar, solo lo que da.
export const ENERGY_PACKS = [
  { id: "enigma_energy_150", energy: 250, price: "US$0.99" },
  { id: "enigma_energy_500", energy: 800, price: "US$2.99", tag: "popular" },
  { id: "enigma_energy_1200", energy: 2000, price: "US$5.99" },
  { id: "enigma_energy_3000", energy: 5000, price: "US$11.99", tag: "bestValue" },
] as const;
export type EnergyPack = (typeof ENERGY_PACKS)[number];
/** Partidas que da un paquete, sin contar ayudas. */
export const packPlays = (pack: EnergyPack) => Math.floor(pack.energy / ENERGY_COST);
/**
 * Cuánta energía de más da un paquete por el mismo dinero que el más pequeño, en %. Sale de los precios que cobra Google Play
 * en cada país (`values`); sin tienda, de los de referencia. Si falta algún precio, 0: no se promete nada.
 */
export const packExtra = (pack: EnergyPack, values: Record<string, number>): number => {
  const known = Object.keys(values).length > 0;
  const cost = (p: EnergyPack) => (known ? values[p.id] : Number(p.price.replace("US$", ""))) || 0;
  const base = ENERGY_PACKS[0];
  if (!cost(pack) || !cost(base)) return 0;
  return Math.max(0, Math.floor(((pack.energy / cost(pack)) / (base.energy / cost(base)) - 1) * 100));
};
export const findPack = (id: string) => ENERGY_PACKS.find((p) => p.id === id);

export interface EnergyState {
  energy: number;
  /** Momento (ms) en que vuelve la energía, o null si no hay espera. */
  cooldownEndsAt: number | null;
  /** Con VIP la espera dura 10 segundos. */
  fastRefill?: boolean;
  /** Compras de energía ya sumadas (id de la compra de Google Play). */
  credited?: string[];
  /** Momento (ms) desde el que se puede reclamar el regalo de Plus; null o ya pasado: listo. */
  giftReadyAt?: number | null;
}

/**
 * Única regla de la espera: si no alcanza para jugar corre el reloj, y al terminar
 * la energía vuelve a MAX_ENERGY. Usa la hora real, así que cuenta con la app cerrada.
 */
export const settleEnergy = (saved: EnergyState, now: number): EnergyState => {
  // Una espera de regalo más larga que el intervalo (guardada cuando era de 30 minutos, o con el reloj atrasado) se acorta.
  const state = (saved.giftReadyAt ?? 0) > now + GIFT_INTERVAL_MS ? { ...saved, giftReadyAt: now + GIFT_INTERVAL_MS } : saved;
  const energy = Number.isFinite(state.energy) ? Math.max(0, state.energy) : MAX_ENERGY;
  const wait = state.fastRefill ? VIP_COOLDOWN_MS : COOLDOWN_MS;
  if (energy >= ENERGY_COST) return { ...state, energy, cooldownEndsAt: null };

  const endsAt = state.cooldownEndsAt;
  if (endsAt == null) return { ...state, energy, cooldownEndsAt: now + wait };
  if (now >= endsAt) return { ...state, energy: MAX_ENERGY, cooldownEndsAt: null };
  // Si atrasan el reloj del teléfono (o se activa el VIP), la espera nunca pasa del plazo.
  return { ...state, energy, cooldownEndsAt: Math.min(endsAt, now + wait) };
};

/** Suma una compra de energía una sola vez, aunque Google Play la entregue de nuevo. */
export const creditPurchase = (state: EnergyState, purchaseId: string, amount: number, now: number): EnergyState => {
  const credited = state.credited ?? [];
  if (credited.includes(purchaseId)) return state;
  return settleEnergy(
    { ...state, energy: state.energy + amount, credited: [...credited, purchaseId].slice(-CREDITED_LIMIT) },
    now
  );
};

/** Cuándo estará listo el regalo. Si atrasan el reloj del teléfono, la espera nunca pasa del intervalo. */
export const giftTime = (state: EnergyState, now: number) => Math.min(state.giftReadyAt ?? 0, now + GIFT_INTERVAL_MS);

/** Reclama el regalo de Plus si ya está listo; si no, no cambia nada. */
export const claimGift = (state: EnergyState, now: number): EnergyState => {
  if (giftTime(state, now) > now) return state;
  return settleEnergy({ ...state, energy: state.energy + GIFT_REWARD, giftReadyAt: now + GIFT_INTERVAL_MS }, now);
};
