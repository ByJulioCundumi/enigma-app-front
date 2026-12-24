import { LEGACY_VIP_GIFT, MAX_ENERGY } from "../data/energy.ts";
import { isLanguage, type LanguageCode } from "../data/languages.ts";
import { freshProgress } from "../data/progress.ts";

/**
 * 1: formato de la versión 1.1. 2: orden propio de niveles, VIP sin energía ilimitada y compras de energía.
 * 3: cada idioma con su propio avance.
 */
export const SAVE_VERSION = 3;

const whole = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;

/**
 * Pasa la partida guardada por la versión 1.0 al formato 1 sin perder nivel,
 * energía, idioma ni compra VIP, y descarta lo que ya no se usa.
 */
const fromFirstVersion = (saved: any) => ({
  energy: { energy: whole(saved.energy?.energy, MAX_ENERGY), cooldownEndsAt: null },
  ...(isLanguage(saved.language?.language) && { language: { language: saved.language.language } }),
  music: { enabled: saved.music?.enabled !== false },
  progress: { level: whole(saved.topics?.progress?.random?.currentLevel, 0) },
  // Quien ya jugaba no necesita el tutorial.
  tutorial: { seen: whole(saved.topics?.progress?.random?.currentLevel, 0) > 0 },
  vip: { isVip: saved.vip?.isVip === true },
  _persist: saved._persist,
});

/**
 * Formato 1 → 2.
 * - Los niveles ya jugados en orden fijo cuentan como base: de ahí en adelante el orden es propio del jugador,
 *   así nunca le sale uno que ya resolvió.
 * - El VIP ya no da energía ilimitada: recarga en 10 segundos y, como compensación, recibe un regalo único.
 */
const toSecondVersion = (saved: any, seed: number) => {
  const level = whole(saved.progress?.level, 0);
  const isVip = saved.vip?.isVip === true;
  const energy = whole(saved.energy?.energy, MAX_ENERGY);
  return {
    ...saved,
    progress: { level, seed, base: level },
    energy: {
      energy: energy + (isVip ? LEGACY_VIP_GIFT : 0),
      cooldownEndsAt: isVip ? null : (saved.energy?.cooldownEndsAt ?? null),
      fastRefill: isVip,
      credited: [],
    },
  };
};

/**
 * Formato 2 → 3. El avance único pasa al idioma que se estaba usando; los demás empiezan de cero, con su propio orden.
 * `fallback` es el idioma del teléfono, por si la partida era tan antigua que no guardaba ninguno.
 */
const toThirdVersion = (saved: any, seed: number, fallback: LanguageCode) => {
  const language = isLanguage(saved.language?.language) ? saved.language.language : fallback;
  const level = whole(saved.progress?.level, 0);
  const mine = whole(saved.progress?.seed, seed);
  const base = Math.min(whole(saved.progress?.base, 0), level);
  return {
    ...saved,
    progress: { seed: mine, langs: level > 0 ? { [language]: { ...freshProgress(mine), level, base } } : {} },
  };
};

export const migrateSavedGame = (saved: any, seed = Math.floor(Math.random() * 2 ** 31), fallback: LanguageCode = "en") => {
  if (!saved) return saved;
  const version = saved._persist?.version;
  if (version === SAVE_VERSION) return saved;
  const first = typeof version === "number" && version >= 1 ? saved : fromFirstVersion(saved);
  const second = version === 2 ? first : toSecondVersion(first, seed);
  return toThirdVersion(second, seed, fallback);
};
