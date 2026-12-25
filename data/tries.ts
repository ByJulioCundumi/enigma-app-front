import type { LanguageCode } from "./languages.ts";
import type { LanguageProgress } from "./progress.ts";

/** Los intentos del nivel que se está jugando en cada idioma. `id` dice qué nivel es: al pasar a otro, se cuenta de cero. */
export type Tries = Partial<Record<LanguageCode, { id: string; count: number }>>;

/** Un nivel concreto: cambia al avanzar, al borrar el progreso y al volver a empezar el juego. */
export const tryId = ({ seed, resetAt }: Pick<LanguageProgress, "seed" | "resetAt">, index: number) => `${seed}:${resetAt}:${index}`;

/** Empieza una partida del nivel `id`, desde el inicio, con «Reintentar» o al pasar al siguiente. */
export const countTry = (tries: Tries, language: LanguageCode, id: string): Tries => {
  const before = tries[language];
  return { ...tries, [language]: { id, count: before?.id === id ? before.count + 1 : 1 } };
};

/** Cuántas veces se ha empezado ese nivel; como poco, esta. */
export const triesOf = (tries: Tries, language: LanguageCode, id: string) => {
  const entry = tries[language];
  return entry?.id === id ? entry.count : 1;
};
