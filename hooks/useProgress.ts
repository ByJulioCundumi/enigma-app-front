import { useMemo } from "react";

import type { LanguageCode } from "@/data/languages";
import { entryOf, type LanguageProgress } from "@/data/progress";
import { useAppSelector } from "@/store/store";

/** El avance de un idioma (por defecto, el que se está usando). Uno sin empezar está en el nivel 1. */
export function useProgress(language?: LanguageCode): LanguageProgress {
  const current = useAppSelector((s) => s.language.language);
  const langs = useAppSelector((s) => s.progress.langs);
  const seed = useAppSelector((s) => s.progress.seed);
  return useMemo(() => entryOf(langs, language ?? current, seed), [langs, language, current, seed]);
}
