import { useAppSelector } from "@/store/store";
import { TEXTS, type TextKey } from "./texts";

/** const t = useText(); t("level", { n: 5 }) */
export const useText = () => {
  const texts = TEXTS[useAppSelector((s) => s.language.language)];
  return (key: TextKey, values: Record<string, string | number> = {}) =>
    texts[key].replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ""));
};
