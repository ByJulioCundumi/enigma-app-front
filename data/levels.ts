import type { LanguageCode } from "./languages.ts";

/** Un nivel tal como está escrito en assets/data/topics. */
export interface LevelData {
  id: number;
  word: string;
  words: readonly string[];
}

/** Niveles de cada idioma (la primera versión tenía 1000). Lo fija scripts/niveles/construir.mjs: solo bloques de 500 completos en los 10 idiomas. */
export const TOTAL_LEVELS = 10000;

/**
 * Cada idioma se carga solo cuando se usa: así abrir la app no evalúa los 15 000 niveles.
 * Español e inglés conservan sus 1000 niveles originales y suman 500 al final; desde el 1501 vienen de moreLevels*.
 */
const LOADERS: Record<LanguageCode, () => readonly LevelData[]> = {
  es: () => [
    ...require("../assets/data/topics/es/randomLevelsEs").randomLevelsEs,
    ...require("../assets/data/topics/es/extraLevelsEs").extraLevelsEs,
    ...require("../assets/data/topics/es/moreLevelsEs").moreLevelsEs,
  ],
  en: () => [
    ...require("../assets/data/topics/en/randomLevelsEn").randomLevelsEn,
    ...require("../assets/data/topics/en/extraLevelsEn").extraLevelsEn,
    ...require("../assets/data/topics/en/moreLevelsEn").moreLevelsEn,
  ],
  pt: () => [
    ...require("../assets/data/topics/pt/randomLevelsPt").randomLevelsPt,
    ...require("../assets/data/topics/pt/moreLevelsPt").moreLevelsPt,
  ],
  fr: () => [
    ...require("../assets/data/topics/fr/randomLevelsFr").randomLevelsFr,
    ...require("../assets/data/topics/fr/moreLevelsFr").moreLevelsFr,
  ],
  it: () => [
    ...require("../assets/data/topics/it/randomLevelsIt").randomLevelsIt,
    ...require("../assets/data/topics/it/moreLevelsIt").moreLevelsIt,
  ],
  de: () => [
    ...require("../assets/data/topics/de/randomLevelsDe").randomLevelsDe,
    ...require("../assets/data/topics/de/moreLevelsDe").moreLevelsDe,
  ],
  ru: () => [
    ...require("../assets/data/topics/ru/randomLevelsRu").randomLevelsRu,
    ...require("../assets/data/topics/ru/moreLevelsRu").moreLevelsRu,
  ],
  ja: () => [
    ...require("../assets/data/topics/ja/randomLevelsJa").randomLevelsJa,
    ...require("../assets/data/topics/ja/moreLevelsJa").moreLevelsJa,
  ],
  zh: () => [
    ...require("../assets/data/topics/zh/randomLevelsZh").randomLevelsZh,
    ...require("../assets/data/topics/zh/moreLevelsZh").moreLevelsZh,
  ],
  ko: () => [
    ...require("../assets/data/topics/ko/randomLevelsKo").randomLevelsKo,
    ...require("../assets/data/topics/ko/moreLevelsKo").moreLevelsKo,
  ],
};

const LATIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Letras de relleno del teclado. En ja, zh y ko se sacan de las respuestas del idioma. */
const ALPHABETS: Partial<Record<LanguageCode, string>> = {
  es: "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ",
  en: LATIN,
  pt: LATIN + "ÇÃ",
  fr: LATIN,
  it: LATIN,
  de: LATIN + "ÄÖÜ",
  ru: "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЬЭЮЯ",
};

const levelCache = new Map<LanguageCode, readonly LevelData[]>();

export const getLevels = (language: LanguageCode): readonly LevelData[] => {
  let levels = levelCache.get(language);
  if (!levels) {
    levels = LOADERS[language]().slice(0, TOTAL_LEVELS);
    levelCache.set(language, levels);
  }
  return levels;
};

const fillerCache = new Map<LanguageCode, string[]>();

export const getFillers = (language: LanguageCode): string[] => {
  let fillers = fillerCache.get(language);
  if (!fillers) {
    const source = ALPHABETS[language] ?? getLevels(language).map((l) => l.word).join("");
    fillers = [...new Set(Array.from(source.replace(/\s/g, "")))];
    fillerCache.set(language, fillers);
  }
  return fillers;
};

export const totalLevels = (language: LanguageCode) => getLevels(language).length;

export const isGameCompleted = (language: LanguageCode, index: number) => index >= totalLevels(language);

export interface Level {
  index: number;
  number: number;
  /** Respuesta en mayúsculas, sin espacios. */
  word: string;
  /** Letras de la respuesta (en japonés, chino y coreano, un carácter por casilla). */
  letters: string[];
  clues: readonly string[];
}

/* ---------- Orden de los niveles ---------- */

/**
 * Orden propio de cada jugador: el contador avanza 1, 2, 3… pero la palabra de cada posición sale de una
 * mezcla según su semilla. Se mezcla por bloques de 500 niveles, en orden: al añadir niveles al final
 * (en grupos de 500) nadie ve cambiar el orden de los que ya tiene por delante.
 */
export interface LevelOrder {
  /** Semilla del jugador; se guarda con su progreso y viaja con él a la nube. */
  seed: number;
  /** Posiciones por debajo de esta se jugaron en orden fijo (antes de que existiera la mezcla). */
  base: number;
}
export const ORDER_BLOCK = 500;

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Generador pseudoaleatorio con semilla (mulberry32): da siempre la misma secuencia. */
const seeded = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const blockCache = new Map<string, number[]>();
const blockOrder = (seed: number, start: number, size: number) => {
  const key = `${seed}:${start}:${size}`;
  let order = blockCache.get(key);
  if (!order) {
    order = shuffle(Array.from({ length: size }, (_, i) => i), seeded(seed ^ Math.imul(start + 1, 0x9e3779b1)));
    blockCache.set(key, order);
  }
  return order;
};

/** Qué nivel (por su posición en el archivo) toca en la posición `position` del jugador. */
export const levelIdAt = (position: number, total: number, order?: LevelOrder) => {
  if (!order || position < order.base || position >= total) return position;
  const offset = position - order.base;
  const start = order.base + Math.floor(offset / ORDER_BLOCK) * ORDER_BLOCK;
  const size = Math.min(ORDER_BLOCK, total - start);
  return start + blockOrder(order.seed, start, size)[offset % ORDER_BLOCK];
};

/**
 * Nivel por posición del jugador; fuera de rango devuelve el primero o el último.
 * El número es la posición (siempre seguido); la palabra sale de su orden propio.
 */
export const getLevel = (language: LanguageCode, index: number, order?: LevelOrder): Level => {
  const levels = getLevels(language);
  const safe = Number.isFinite(index) ? Math.min(levels.length - 1, Math.max(0, Math.floor(index))) : 0;
  const data = levels[levelIdAt(safe, levels.length, order)];
  const word = data.word.replace(/\s/g, "").toLocaleUpperCase();
  return { index: safe, number: safe + 1, word, letters: Array.from(word), clues: data.words };
};

/** Segundos para resolver: las palabras largas dan algo más de tiempo. */
export const levelTime = (letters: number) => (letters <= 5 ? 60 : letters <= 8 ? 75 : 90);

/** Fichas del teclado: 8 + 8 + 6. */
export const KEYBOARD_ROWS = [8, 8, 6];
const KEY_COUNT = KEYBOARD_ROWS.reduce((a, b) => a + b, 0);

export const shuffle = <T,>(items: readonly T[], random: () => number = Math.random): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * Las letras de la respuesta más relleno hasta 22 fichas, sin repetir demasiado ninguna.
 * Si la respuesta tuviera más de 22 letras, el teclado crece para que siempre se pueda resolver.
 */
export const buildKeyboard = (letters: readonly string[], fillers: readonly string[], random = Math.random): string[] => {
  const pool = [...letters];
  const count = (l: string) => pool.filter((x) => x === l).length;
  let guard = 0;
  while (pool.length < KEY_COUNT && guard++ < 500) {
    const letter = fillers[Math.floor(random() * fillers.length)];
    if (letter && count(letter) < 2) pool.push(letter);
  }
  return shuffle(pool, random);
};
