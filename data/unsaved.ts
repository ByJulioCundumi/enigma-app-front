import type { LanguageCode } from "./languages.ts";
import { solved, type ProgressMap } from "./progress.ts";

/** Lo último que se confirmó en la nube: de cada idioma, los niveles superados y a qué vuelta (`resetAt`) pertenecen. */
export type SavedMark = Partial<Record<LanguageCode, { solved: number; resetAt: number }>>;

export const markOf = (langs: ProgressMap): SavedMark =>
  Object.fromEntries(Object.entries(langs).map(([code, p]) => [code, { solved: solved(p), resetAt: p.resetAt }]));

/** Cuántos niveles superados en este teléfono no han llegado a la nube. */
export const unsavedLevels = (langs: ProgressMap, mark: SavedMark): number =>
  Object.entries(langs).reduce((sum, [code, p]) => {
    const last = mark[code as LanguageCode];
    // Empezó de cero después de guardar: solo cuenta lo que lleva desde entonces.
    return sum + (!last ? solved(p) : last.resetAt === p.resetAt ? Math.max(0, solved(p) - last.solved) : p.level);
  }, 0);
