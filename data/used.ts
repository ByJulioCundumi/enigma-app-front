import type { LanguageCode } from "./languages.ts";

/** Lo que las pistas dejaron en el tablero: el teclado del nivel, las letras puestas y las teclas descartadas. */
export interface UsedHints {
  /** Para saber que el nivel sigue siendo la misma palabra si una versión nueva del juego lo cambia. */
  word: string;
  /** Las letras del teclado, en su orden: al volver es el mismo. */
  keys: readonly string[];
  /** Cada casilla que puso una pista y su tecla (null si no salió del teclado). */
  placed: readonly { box: number; key: number | null }[];
  /** Las teclas descartadas. */
  removed: readonly number[];
}

/** Lo ya pagado en un nivel: se queda puesto hasta superarlo, también al salir, al reintentar y al cerrar la app. */
export interface UsedInLevel {
  /** Qué nivel es (ver tryId): el de otro nivel no vale. */
  id: string;
  /** Pistas ocultas ya volteadas. */
  clues: readonly number[];
  hints: UsedHints | null;
}
export type Used = Partial<Record<LanguageCode, UsedInLevel>>;

/** Lo pagado en el nivel `id`; nada, si lo guardado es de otro. */
export const usedIn = (used: Used, language: LanguageCode, id: string): UsedInLevel => {
  const entry = used[language];
  return entry?.id === id ? entry : { id, clues: [], hints: null };
};

type Key = { letter: string; used: boolean; removed?: boolean; hinted?: boolean; settled?: boolean };

/** Lo que hay que guardar tras usar una pista. */
export const hintsOf = (word: string, keys: readonly Key[], locked: readonly boolean[], sources: readonly (number | null)[]): UsedHints => ({
  word,
  keys: keys.map((k) => k.letter),
  placed: locked.flatMap((on, box) => (on ? [{ box, key: sources[box] }] : [])),
  removed: keys.flatMap((k, i) => (k.removed ? [i] : [])),
});

/** Cuántas pistas son. */
export const hintCount = (hints: UsedHints | null) => (hints ? hints.placed.length + hints.removed.length : 0);

/**
 * El tablero con el que empieza el nivel de letras `letters`: las casillas y el teclado con las pistas que ya usó donde
 * quedaron. Sin pistas guardadas (o si ya no encajan), vacío y con el teclado que dé `deal`. `settled`: la tecla ya estaba así
 * al entrar y no repite su animación.
 */
export const startBoard = (word: string, letters: readonly string[], hints: UsedHints | null, deal: () => string[]) => {
  const boxes: string[] = letters.map(() => "");
  const sources: (number | null)[] = letters.map(() => null);
  const locked: boolean[] = letters.map(() => false);
  const fits = hints?.word === word && hints.placed.every(({ box, key }) => box < letters.length && (key === null || hints.keys[key] === letters[box]));
  if (!hints || !fits) return { boxes, sources, locked, keys: deal().map((letter): Key => ({ letter, used: false })), hints: 0 };
  const keys = hints.keys.map((letter, i): Key => (hints.removed.includes(i) ? { letter, used: false, removed: true, settled: true } : { letter, used: false }));
  for (const { box, key } of hints.placed) {
    boxes[box] = letters[box];
    sources[box] = key;
    locked[box] = true;
    if (key !== null) keys[key] = { letter: letters[box], used: true, hinted: true, settled: true };
  }
  return { boxes, sources, locked, keys, hints: hintCount(hints) };
};
