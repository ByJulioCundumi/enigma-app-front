import type { LanguageProgress } from "./progress.ts";

/** Qué mide cada familia de logros. Todos salen del avance del idioma: no hay nada más que guardar. */
export type AchievementKind = "levels" | "perfect" | "fast" | "streak";
export type Tier = "bronze" | "silver" | "gold" | "diamond" | "legend";

export interface Achievement {
  id: string;
  kind: AchievementKind;
  goal: number;
  tier: Tier;
}

const family = (kind: AchievementKind, goals: [number, Tier][]): Achievement[] =>
  goals.map(([goal, tier]) => ({ id: `${kind}-${goal}`, kind, goal, tier }));

/** El último de «levels» es completar el juego: su meta es TOTAL_LEVELS (lo comprueba tests/progress.test.ts). */
export const ACHIEVEMENTS: readonly Achievement[] = [
  ...family("levels", [
    [1, "bronze"], [10, "bronze"], [50, "bronze"], [100, "silver"], [250, "silver"], [500, "gold"], [1000, "gold"],
    [2500, "diamond"], [5000, "diamond"], [10000, "legend"],
  ]),
  ...family("perfect", [[10, "bronze"], [50, "silver"], [250, "gold"], [1000, "diamond"]]),
  ...family("fast", [[10, "bronze"], [50, "silver"], [250, "gold"], [1000, "diamond"]]),
  ...family("streak", [[10, "bronze"], [25, "silver"], [50, "gold"], [100, "diamond"]]),
];

/**
 * Energía de cada logro. Es un extra pequeño: la energía de verdad viene de los anuncios (10 cada uno), de Plus y de los
 * paquetes. Los de bronce son 7 y se consiguen al empezar; todos los de un idioma, con 10 000 niveles, dan menos que el
 * paquete más barato (lo comprueba tests/progress.test.ts).
 */
export const TIER_REWARD: Record<Tier, number> = { bronze: 2, silver: 4, gold: 8, diamond: 15, legend: 50 };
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
