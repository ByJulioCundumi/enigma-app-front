import type { LanguageCode } from "@/data/languages";
import { hiddenClues, revealPrice } from "@/data/hidden";
import type { LanguageProgress } from "@/data/progress";
import { tryId } from "@/data/tries";
import { usedIn } from "@/data/used";
import { useAppSelector } from "@/store/store";

/** Las pistas de un nivel que siguen boca abajo. Las que ya se pagaron quedan a la vista hasta superar el nivel. */
export function useHiddenClues(language: LanguageCode, progress: Pick<LanguageProgress, "seed" | "resetAt">, number: number) {
  const id = tryId(progress, number - 1);
  const used = useAppSelector((s) => s.used);
  const { clues } = usedIn(used, language, id);
  const all = hiddenClues(progress.seed, number);
  const hidden = all.filter((i) => !clues.includes(i));
  const revealed = all.length - hidden.length;
  return { id, hidden, revealed, price: revealPrice(revealed), blind: all.length > 0 && hidden.length === all.length };
}
