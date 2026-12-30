import type { LanguageCode } from "./languages.ts";
import type { LanguageProgress } from "./progress.ts";

/**
 * Los intentos del nivel que se está jugando en cada idioma. `id` dice qué nivel es: al pasar a otro, se cuenta de cero.
 * `past`: los segundos de las partidas anteriores; `current`: los de esta, según se apuntó por última vez. Faltan en lo
 * guardado por versiones anteriores.
 */
export type Tries = Partial<Record<LanguageCode, { id: string; count: number; past?: number; current?: number }>>;

/** Un nivel concreto: cambia al avanzar, al borrar el progreso y al volver a empezar el juego. */
export const tryId = ({ seed, resetAt }: Pick<LanguageProgress, "seed" | "resetAt">, index: number) => `${seed}:${resetAt}:${index}`;

/** Empieza una partida del nivel `id`, desde el inicio, con «Reintentar» o al pasar al siguiente. */
export const countTry = (tries: Tries, language: LanguageCode, id: string): Tries => {
  const before = tries[language];
  if (before?.id !== id) return { ...tries, [language]: { id, count: 1 } };
  return { ...tries, [language]: { id, count: before.count + 1, past: (before.past ?? 0) + (before.current ?? 0) } };
};

/** Apunta cuánto lleva la partida de ahora. Se puede repetir: cuenta lo último, no se suma. */
export const keepTime = (tries: Tries, language: LanguageCode, id: string, seconds: number): Tries => {
  const entry = tries[language];
  return entry?.id === id ? { ...tries, [language]: { ...entry, current: seconds } } : tries;
};

/** Los segundos de las partidas anteriores de ese nivel, sin la de ahora. */
export const pastTime = (tries: Tries, language: LanguageCode, id: string) => {
  const entry = tries[language];
  return entry?.id === id ? entry.past ?? 0 : 0;
};

/** Cuántas veces se ha empezado ese nivel; como poco, esta. */
export const triesOf = (tries: Tries, language: LanguageCode, id: string) => {
  const entry = tries[language];
  return entry?.id === id ? entry.count : 1;
};
