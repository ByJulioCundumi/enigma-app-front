import { MAX_ENERGY } from "../data/energy.ts";
import { isLanguage } from "../data/languages.ts";

export const SAVE_VERSION = 1;

const whole = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;

/**
 * Pasa la partida guardada por la versión 1.0 al formato nuevo sin perder nivel,
 * energía, idioma ni compra VIP, y descarta lo que ya no se usa.
 */
export const migrateSavedGame = (saved: any) => {
  if (!saved || saved._persist?.version === SAVE_VERSION) return saved;
  return {
    energy: { energy: whole(saved.energy?.energy, MAX_ENERGY), cooldownEndsAt: null },
    ...(isLanguage(saved.language?.language) && { language: { language: saved.language.language } }),
    music: { enabled: saved.music?.enabled !== false },
    progress: { level: whole(saved.topics?.progress?.random?.currentLevel, 0) },
    // Quien ya jugaba no necesita el tutorial.
    tutorial: { seen: whole(saved.topics?.progress?.random?.currentLevel, 0) > 0 },
    vip: { isVip: saved.vip?.isVip === true },
    _persist: saved._persist,
  };
};
