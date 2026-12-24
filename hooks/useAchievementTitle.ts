import type { Achievement } from "@/data/achievements";
import { FAST_SECONDS } from "@/data/progress";
import { TOTAL_LEVELS } from "@/data/levels";
import { useText } from "@/i18n/useText";
import { formatLevel } from "@/components/theme";

/** El nombre de un logro en el idioma de la app: «100 niveles superados». */
export function useAchievementTitle() {
  const t = useText();
  return ({ kind, goal }: Achievement) => {
    const n = formatLevel(goal);
    if (kind === "perfect") return t("achPerfect", { n });
    if (kind === "fast") return t("achFast", { n, s: FAST_SECONDS });
    if (kind === "streak") return t("achStreak", { n });
    return goal === 1 ? t("achFirst") : goal >= TOTAL_LEVELS ? t("achAll") : t("achLevels", { n });
  };
}
