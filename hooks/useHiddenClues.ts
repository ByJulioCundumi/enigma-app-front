import type { LanguageCode } from "@/data/languages";
import { hiddenClues, revealPrice } from "@/data/hidden";
import { useAppSelector } from "@/store/store";

/** Las pistas de un nivel que siguen boca abajo. Las que ya se pagaron quedan a la vista al reintentar o volver al inicio. */
export function useHiddenClues(language: LanguageCode, seed: number, number: number) {
  const id = `${language}-${seed}-${number}`;
  const revealed = useAppSelector((s) => s.ui.revealed);
  const all = hiddenClues(seed, number);
  const hidden = revealed.id === id ? all.filter((i) => !revealed.clues.includes(i)) : all;
  const price = revealPrice(all.length - hidden.length);
  return { id, hidden, price, blind: all.length > 0 && hidden.length === all.length };
}
