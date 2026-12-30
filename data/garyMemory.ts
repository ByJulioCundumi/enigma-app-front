import type { GaryTopic } from "../i18n/gary/index.ts";
import type { LanguageCode } from "./languages.ts";
import type { LanguageProgress } from "./progress.ts";

/** Lo que Gary recuerda de un nivel superado. */
export interface Played {
  /** Vacía si son varias palabras: pegadas no se leerían. */
  word: string;
  /** Los segundos de todas las partidas que llevó. */
  seconds: number;
  tries: number;
  /** Pistas usadas, con las ocultas que volteó. */
  hints: number;
  stars: number;
}

/** Su diario en un idioma. Se queda en el teléfono. */
export interface Diary {
  /** De qué partida es: al empezar de cero no vale, porque sus palabras volverán a salir. */
  game: string;
  /** Los últimos niveles, del más viejo al más nuevo. */
  played: readonly Played[];
  /** Cuántos seguidos lleva con las 3 estrellas. */
  clean: number;
  /** El día del último y cuántos lleva ese día. */
  day: string;
  today: number;
}
export type Diaries = Partial<Record<LanguageCode, Diary>>;

/** Los niveles que recuerda. */
const REMEMBERED = 40;
type Game = Pick<LanguageProgress, "seed" | "resetAt">;
export const gameOf = ({ seed, resetAt }: Game) => `${seed}:${resetAt}`;
const dayOf = (now: number) => new Date(now).toDateString();
const blank = (game: string): Diary => ({ game, played: [], clean: 0, day: "", today: 0 });

/** El diario de esa partida; en blanco, si lo guardado es de otra. */
export const diaryOf = (diaries: Diaries, language: LanguageCode, game: string): Diary => {
  const diary = diaries[language];
  return diary?.game === game ? diary : blank(game);
};

/** Apunta un nivel superado. */
export const writeDown = (diary: Diary, level: Played, now: number): Diary => ({
  ...diary,
  played: [...diary.played, level].slice(-REMEMBERED),
  clean: level.stars === 3 ? diary.clean + 1 : 0,
  day: dayOf(now),
  today: diary.day === dayOf(now) ? diary.today + 1 : 1,
});

/** Los huecos de una frase: una palabra ya superada, la que acaba de escribir el jugador, segundos, intentos, veces seguidas y letras. */
export type Holes = { w?: string; x?: string; s?: number; t?: number; k?: number; l?: number };
/** Algo de lo que puede hablar, con los datos de verdad de este jugador. */
export type Subject = { topic: GaryTopic; holes?: Holes };

/** Más larga no cabe en su globo. */
const MAX_WORD = 11;
const FAST = 12;
const HARD_TRIES = 3;
/** Con estos segundos o menos, el tiempo aprieta. */
const HURRY_AT = 20;
const fits = (word: string) => word !== "" && Array.from(word).length <= MAX_WORD;
const any = <T,>(items: readonly T[], random: () => number): T | undefined => items[Math.floor(random() * items.length)];
/** Las cifras de una frase van siempre en plural. */
const many = (n: number) => n >= 2;

/** De qué se acuerda en el inicio: niveles concretos y cómo va la racha. `pending`: el nivel que toca ya se le resistió. */
export const memories = (diary: Diary, streak: number, pending: boolean, now: number, random: () => number = Math.random): Subject[] => {
  const subjects: Subject[] = [];
  const recall = (topic: GaryTopic, test: (p: Played) => boolean, holes: (p: Played) => Holes) => {
    const level = any(diary.played.filter((p) => fits(p.word) && test(p)), random);
    if (level) subjects.push({ topic, holes: holes(level) });
  };
  recall("memFast", (p) => p.tries === 1 && p.seconds <= FAST && many(p.seconds), (p) => ({ w: p.word, s: p.seconds }));
  recall("memHard", (p) => p.tries >= HARD_TRIES, (p) => ({ w: p.word, t: p.tries }));
  recall("memHints", (p) => p.hints >= 2, (p) => ({ w: p.word }));
  recall("memClean", (p) => p.stars === 3 && p.tries === 1 && p.seconds > FAST, (p) => ({ w: p.word }));
  if (pending) subjects.push({ topic: "memLost" });
  if (diary.clean >= 3) subjects.push({ topic: "cleanRun", holes: { k: diary.clean } });
  if (streak >= 4) subjects.push({ topic: "winRun", holes: { k: streak } });
  if (diary.today >= 3 && diary.day === dayOf(now)) subjects.push({ topic: "today", holes: { k: diary.today } });
  return subjects;
};

/** Desde cuántas letras una palabra es larga en ese idioma, y hasta cuántas es corta. */
const LONG: Partial<Record<LanguageCode, number>> = { ja: 6, zh: 4, ko: 5 };
const SHORT: Partial<Record<LanguageCode, number>> = { ja: 3, zh: 2, ko: 2 };

/** Al empezar un nivel: si ya lo intentó, cómo es la palabra y cómo le fue en el anterior. */
export const openings = (diary: Diary, language: LanguageCode, letters: number, tries: number): Subject[] => {
  if (tries >= 2) return [{ topic: "tryAgain", holes: { t: tries } }];
  const subjects: Subject[] = [];
  const last = diary.played.at(-1);
  if (last && last.tries >= HARD_TRIES) subjects.push({ topic: "afterHard" });
  else if (last && last.hints >= 2) subjects.push({ topic: "afterHints" });
  else if (last && last.tries === 1 && last.seconds <= FAST) subjects.push({ topic: "afterFast" });
  if (letters >= (LONG[language] ?? 10)) subjects.push({ topic: "longWord", holes: { l: letters } });
  if (letters <= (SHORT[language] ?? 4) && many(letters)) subjects.push({ topic: "shortWord", holes: { l: letters } });
  return subjects;
};

/** A media partida: cuántas casillas quedan vacías, si ya puso alguna letra. */
export const midway = (empty: number, letters: number): Subject[] =>
  many(empty) && empty < letters ? [{ topic: "missing", holes: { k: empty } }] : [];

/** Con el tiempo justo: los segundos que quedan. */
export const hurry = (left: number): Subject[] => (many(left) && left <= HURRY_AT ? [{ topic: "hurry", holes: { s: left } }] : []);

/** Ante una palabra equivocada: la repite, asombrado; `before`: las que ya probó en este nivel. */
export const onWrongWord = (word: string, before: readonly string[]): Subject[] =>
  fits(word) ? [{ topic: before.includes(word) ? "sameWrong" : "wrongWord", holes: { x: word } }] : [];

/** Al superar un nivel, ya apuntado en el diario. `left`: los segundos que sobraban. */
export const victories = (diary: Diary, left: number): Subject[] => {
  const subjects: Subject[] = [];
  const last = diary.played.at(-1);
  if (!last) return subjects;
  const others = diary.played.slice(0, -1).map((p) => p.seconds);
  if (many(left) && left <= 6) subjects.push({ topic: "winTight", holes: { s: left } });
  if (others.length >= 5 && last.tries === 1 && many(last.seconds) && last.seconds < Math.min(...others)) subjects.push({ topic: "winRecord", holes: { s: last.seconds } });
  if (diary.clean >= 3) subjects.push({ topic: "winClean", holes: { k: diary.clean } });
  if (last.hints >= 2) subjects.push({ topic: "winHints" });
  return subjects;
};

/** Al perder. `run`: los niveles que llevaba seguidos; `empty`: las casillas que le quedaron vacías. */
export const defeats = (run: number, empty: number, tries: number): Subject[] => {
  const subjects: Subject[] = [];
  if (run >= 4) subjects.push({ topic: "loseRun", holes: { k: run } });
  if (empty === 1 || empty === 2) subjects.push({ topic: "loseClose" });
  if (tries >= HARD_TRIES) subjects.push({ topic: "loseAgain", holes: { t: tries } });
  return subjects;
};

/** Los últimos temas de los que habló: no vuelve enseguida a lo mismo. */
const RECENT = 3;
const recent: GaryTopic[] = [];
/** Lo que mejor viene a cuento: algo de este jugador, con frecuencia `chance`, o un tema cualquiera. */
export const choose = (subjects: readonly Subject[], other: () => GaryTopic, chance = 0.65, random: () => number = Math.random): Subject => {
  const fresh = subjects.filter(({ topic }) => !recent.includes(topic));
  const subject = (random() < chance ? any(fresh, random) : undefined) ?? { topic: other() };
  recent.push(subject.topic);
  if (recent.length > RECENT) recent.shift();
  return subject;
};
