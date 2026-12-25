import type { LanguageProgress } from "./progress.ts";

/** Qué mide cada familia de logros. Todos salen del avance del idioma: no hay nada más que guardar. */
export type AchievementKind = "levels" | "perfect" | "fast" | "streak";
export type Tier = "bronze" | "silver" | "gold" | "diamond" | "legend";

export interface Achievement {
  id: string;
  kind: AchievementKind;
  goal: number;
  tier: Tier;
  /** Energía que da al conseguirlo, una sola vez por idioma. */
  energy: number;
}

const family = (kind: AchievementKind, goals: [goal: number, tier: Tier, energy: number][]): Achievement[] =>
  goals.map(([goal, tier, energy]) => ({ id: `${kind}-${goal}`, kind, goal, tier, energy }));

/**
 * Los logros, con su meta, su medalla y la energía que dan, cada uno según lo que cuesta: los rápidos (10 segundos) dan más
 * que los de sin ayudas, y las rachas, mucho más por nivel. Son generosos (decisión del usuario), con los del principio más
 * contenidos porque se repiten en los 10 idiomas. Completar el juego regala 5000, lo pedido por el usuario; los demás, juntos,
 * dan menos de lo que cuesta jugar los 10 000 niveles, sin contar el extra por acertar a ciegas (tests/progress.test.ts).
 * El último de «levels» es completar el juego: su meta es TOTAL_LEVELS (también lo comprueba esa prueba).
 */
export const ACHIEVEMENTS: readonly Achievement[] = [
  ...family("levels", [
    [1, "bronze", 5], [10, "bronze", 15], [50, "bronze", 40], [100, "silver", 75], [250, "silver", 150], [500, "gold", 300],
    [1000, "gold", 500], [2500, "diamond", 1200], [5000, "diamond", 2500], [10000, "legend", 5000],
  ]),
  ...family("perfect", [[10, "bronze", 15], [50, "silver", 60], [250, "gold", 200], [1000, "diamond", 750]]),
  ...family("fast", [[10, "bronze", 20], [50, "silver", 80], [250, "gold", 300], [1000, "diamond", 1000]]),
  ...family("streak", [[10, "bronze", 15], [25, "silver", 50], [50, "gold", 150], [100, "diamond", 500]]),
];

/** De unos logros recién conseguidos, los que aún no se pagaron en ese idioma (se borró el progreso y se repiten: no). */
export const unpaid = (won: readonly Achievement[], p: LanguageProgress) => won.filter((a) => a.goal > (p.paid?.[a.kind] ?? 0));

const VALUE: Record<AchievementKind, (p: LanguageProgress) => number> = {
  // Quien ya completó el juego y volvió a empezar conserva todos los de niveles.
  levels: (p) => (p.wins > 0 ? Infinity : p.level),
  perfect: (p) => p.perfect,
  fast: (p) => p.fast,
  streak: (p) => p.best,
};

/** Cuánto lleva de un logro, sin pasar de la meta. */
export const achievementValue = (a: Achievement, p: LanguageProgress) => Math.min(a.goal, VALUE[a.kind](p));
export const isUnlocked = (a: Achievement, p: LanguageProgress) => VALUE[a.kind](p) >= a.goal;
export const unlockedCount = (p: LanguageProgress) => ACHIEVEMENTS.filter((a) => isUnlocked(a, p)).length;
/** Los que se consiguen al pasar de `before` a `after`. */
export const newlyUnlocked = (before: LanguageProgress, after: LanguageProgress) =>
  ACHIEVEMENTS.filter((a) => !isUnlocked(a, before) && isUnlocked(a, after));
