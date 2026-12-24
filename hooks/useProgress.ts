import { useMemo } from "react";

import type { LanguageCode } from "@/data/languages";
import { freshProgress, type LanguageProgress } from "@/data/progress";
import { useAppSelector } from "@/store/store";

/** El avance de un idioma (por defecto, el que se está usando). Uno sin empezar está en el nivel 1. */
export function useProgress(language?: LanguageCode): LanguageProgress {
  const current = useAppSelector((s) => s.language.language);
  const saved = useAppSelector((s) => s.progress.langs[language ?? current]);
  const seed = useAppSelector((s) => s.progress.seed);
  return useMemo(() => saved ?? freshProgress(seed), [saved, seed]);
}
