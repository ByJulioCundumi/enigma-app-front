import type { AchievementKind } from "./achievements.ts";
import { LANGUAGES, type LanguageCode } from "./languages.ts";
import { TOTAL_LEVELS } from "./levels.ts";

/** El avance de un idioma. Cada idioma lleva el suyo: cambiar de idioma no mueve los niveles de otro. */
export interface LanguageProgress {
  /** Niveles superados (el que toca es este + 1). */
  level: number;
  /** Orden propio de los niveles (ver data/levels.ts). */
  seed: number;
  base: number;
  /** Superados sin pistas ni tiempo extra. */
  perfect: number;
  /** Superados en FAST_SECONDS o menos. */
  fast: number;
  /** Seguidos sin que se acabe el tiempo: la racha de ahora y la mejor. */
  streak: number;
  best: number;
  /** Cuándo se borró por última vez (ms): así la nube no devuelve lo que el jugador borró. */
  resetAt: number;
  /** La meta más alta ya pagada con energía en cada familia de logros. No se borra: empezar de cero no la paga otra vez. */
  paid: Paid;
  /** Cuántas veces completó el juego y volvió a empezar: esos logros de niveles se quedan para siempre. */
  wins: number;
  /** Días seguidos jugando (ganara o perdiera): la racha de ahora, la mejor y el último día. */
  days: number;
  bestDays: number;
  lastDay: number;
  /** Niveles distintos que compartió, y el último: compartirlo otra vez no suma. */
  shared: number;
  lastShared: number;
  /** Días en los que compartió el juego, y el último: varias veces el mismo día cuentan una. */
  invites: number;
  lastInvite: number;
}
export type Paid = Partial<Record<AchievementKind, number>>;
export type ProgressMap = Partial<Record<LanguageCode, LanguageProgress>>;

export const FAST_SECONDS = 10;

export const freshProgress = (seed: number, resetAt = 0, paid: Paid = {}): LanguageProgress => ({
  level: 0, seed, base: 0, perfect: 0, fast: 0, streak: 0, best: 0, resetAt, paid, wins: 0, days: 0, bestDays: 0, lastDay: 0, shared: 0, lastShared: 0, invites: 0, lastInvite: 0,
});

export interface Solve {
  index: number;
  /** Sin pistas ni tiempo extra. */
  perfect: boolean;
  seconds: number;
}

/** El avance tras superar el nivel `index`. Repetir uno ya superado no suma. */
export const afterSolve = (p: LanguageProgress, { index, perfect, seconds }: Solve): LanguageProgress => {
  if (index < p.level) return p;
  const streak = p.streak + 1;
  return {
    ...p,
    level: index + 1,
    perfect: p.perfect + (perfect ? 1 : 0),
    fast: p.fast + (seconds <= FAST_SECONDS ? 1 : 0),
    streak,
    best: Math.max(p.best, streak),
  };
};

/** El número de un día en el calendario del jugador: el siguiente es uno más, también al cambiar de mes o de hora. */
export const dayOf = (date: Date) => Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);

/** El avance tras jugar en esa fecha: un día sin jugar corta la racha. */
export const afterPlay = (p: LanguageProgress, date: Date): LanguageProgress => {
  const day = dayOf(date);
  if (day === p.lastDay) return p;
  const days = day === (p.lastDay ?? 0) + 1 ? (p.days ?? 0) + 1 : 1;
  return { ...p, days, bestDays: Math.max(p.bestDays ?? 0, days), lastDay: day };
};

/** El avance tras compartir el nivel `number`. */
export const afterShare = (p: LanguageProgress, number: number): LanguageProgress =>
  number === p.lastShared ? p : { ...p, shared: (p.shared ?? 0) + 1, lastShared: number };

/** El avance tras compartir el juego en esa fecha. */
export const afterInvite = (p: LanguageProgress, date: Date): LanguageProgress => {
  const day = dayOf(date);
  return day === p.lastInvite ? p : { ...p, invites: (p.invites ?? 0) + 1, lastInvite: day };
};

/**
 * Volver a jugar tras completar el idioma: los niveles empiezan de cero en otro orden y los logros se quedan (también lo
 * que llevaba de los que le faltan). La fecha hace que la nube no devuelva la vuelta anterior.
 */
export const replay = (p: LanguageProgress, seed: number, at: number): LanguageProgress =>
  p.level < TOTAL_LEVELS ? p : { ...p, level: 0, seed, base: 0, resetAt: at, wins: p.wins + 1 };

const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null);

const KINDS: readonly AchievementKind[] = ["levels", "perfect", "fast", "streak", "days", "shared", "invites"];
/** Lo pagado en dos partidas: lo más alto de cada familia. */
const joinPaid = (a: Paid | undefined, b: Paid | undefined): Paid => {
  const out: Paid = {};
  for (const kind of KINDS) {
    const goal = Math.max(whole(a?.[kind]) ?? 0, whole(b?.[kind]) ?? 0);
    if (goal > 0) out[kind] = goal;
  }
  return out;
};

/** Un avance leído de fuera (nube o versión anterior): descarta lo que no tenga sentido. */
export const cleanProgress = (raw: any): LanguageProgress | null => {
  const level = whole(raw?.level);
  const seed = whole(raw?.seed);
  if (level === null || seed === null) return null;
  return {
    level, seed, base: Math.min(whole(raw.base) ?? 0, level), perfect: whole(raw.perfect) ?? 0, fast: whole(raw.fast) ?? 0,
    streak: whole(raw.streak) ?? 0, best: whole(raw.best) ?? 0, resetAt: whole(raw.resetAt) ?? 0, paid: joinPaid(raw.paid, undefined),
    wins: whole(raw.wins) ?? 0, days: whole(raw.days) ?? 0, bestDays: whole(raw.bestDays) ?? 0, lastDay: whole(raw.lastDay) ?? 0,
    shared: whole(raw.shared) ?? 0, lastShared: whole(raw.lastShared) ?? 0, invites: whole(raw.invites) ?? 0,
    lastInvite: whole(raw.lastInvite) ?? 0,
  };
};

export const cleanMap = (raw: any): ProgressMap => {
  const map: ProgressMap = {};
  for (const { code } of LANGUAGES) {
    const entry = cleanProgress(raw?.[code]);
    if (entry) map[code] = entry;
  }
  return map;
};

/** Niveles superados contando las vueltas completas. */
export const solved = (p: LanguageProgress) => p.wins * TOTAL_LEVELS + p.level;

/** ¿`other` va por delante de `mine`? Manda el borrado (o la vuelta a empezar) más reciente; si no, quien lleva más vueltas y más niveles. */
const isAhead = (mine: LanguageProgress | undefined, other: LanguageProgress) =>
  !mine || (other.resetAt !== mine.resetAt ? other.resetAt > mine.resetAt : solved(other) > solved(mine));

/** Los días y lo compartido no avanzan con los niveles: entre dos copias de la misma partida, lo más alto. Tras un borrado, solo lo nuevo. */
const joinHabits = (mine: LanguageProgress | undefined, theirs: LanguageProgress) => {
  if (!mine || mine.resetAt !== theirs.resetAt) return {};
  const { days = 0, bestDays = 0, lastDay = 0, shared = 0, lastShared = 0, invites = 0, lastInvite = 0 } = mine;
  return {
    ...(lastDay > (theirs.lastDay ?? 0) && { days, lastDay }),
    bestDays: Math.max(bestDays, theirs.bestDays ?? 0),
    ...(shared > (theirs.shared ?? 0) && { shared, lastShared }),
    ...(invites > (theirs.invites ?? 0) && { invites, lastInvite }),
  };
};

type Habits = Pick<LanguageProgress, "days" | "bestDays" | "lastDay" | "invites" | "lastInvite">;
/**
 * Los días seguidos y las veces que compartió el juego son del jugador, no de un idioma: cambiar de idioma no corta la racha
 * ni la empieza de nuevo. Se guardan en el idioma en el que jugaba, y valen los del que va por delante.
 */
export const habitsOf = (langs: ProgressMap): Habits => {
  const out: Habits = { days: 0, bestDays: 0, lastDay: 0, invites: 0, lastInvite: 0 };
  for (const p of Object.values(langs)) {
    const { days = 0, bestDays = 0, lastDay = 0, invites = 0, lastInvite = 0 } = p ?? {};
    if (lastDay > out.lastDay || (lastDay === out.lastDay && days > out.days)) Object.assign(out, { days, lastDay });
    if (invites > out.invites) Object.assign(out, { invites, lastInvite });
    out.bestDays = Math.max(out.bestDays, bestDays);
  }
  return out;
};

/** El avance de un idioma con lo que es de todos, también lo ya pagado: un logro del jugador se cobra una vez, no una por idioma. */
export const entryOf = (langs: ProgressMap, code: LanguageCode, seed: number): LanguageProgress => {
  const mine = langs[code] ?? freshProgress(seed);
  const paid = Object.values(langs).reduce<Paid>((all, p) => joinPaid(all, { days: p?.paid?.days, invites: p?.paid?.invites }), mine.paid ?? {});
  return { ...mine, ...habitsOf(langs), paid };
};

/** La racha de días en ese día. `today`: ya jugó; si no, aún está a tiempo de seguirla. */
export const streakOn = ({ days, lastDay }: Pick<Habits, "days" | "lastDay">, day: number) =>
  ({ days: lastDay >= day - 1 ? days : 0, today: lastDay === day });

/** Junta dos partidas idioma por idioma, quedándose en cada uno con el que va por delante. */
export const mergeProgress = (mine: ProgressMap, other: ProgressMap): ProgressMap => {
  const out: ProgressMap = { ...mine };
  for (const { code } of LANGUAGES) {
    const theirs = other[code];
    if (theirs && isAhead(mine[code], theirs)) out[code] = { ...theirs, ...joinHabits(mine[code], theirs), paid: joinPaid(mine[code]?.paid, theirs.paid) };
  }
  return out;
};

/** ¿Trae `other` algo que `mine` no tiene? */
export const bringsProgress = (mine: ProgressMap, other: ProgressMap) =>
  LANGUAGES.some(({ code }) => {
    const theirs = other[code];
    return !!theirs && isAhead(mine[code], theirs) && (solved(theirs) > 0 || solved(mine[code] ?? freshProgress(0)) > 0);
  });

/** Niveles superados entre todos los idiomas. */
export const solvedTotal = (map: ProgressMap) => Object.values(map).reduce((sum, p) => sum + (p ? solved(p) : 0), 0);
