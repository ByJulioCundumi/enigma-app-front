import type { LanguageCode } from "@/data/languages";

export const FLAGS: Record<LanguageCode, number> = {
  es: require("@/assets/images/flags/es.png"),
  en: require("@/assets/images/flags/en.png"),
  pt: require("@/assets/images/flags/pt.png"),
  fr: require("@/assets/images/flags/fr.png"),
  it: require("@/assets/images/flags/it.png"),
  de: require("@/assets/images/flags/de.png"),
  ru: require("@/assets/images/flags/ru.png"),
  ja: require("@/assets/images/flags/ja.png"),
  zh: require("@/assets/images/flags/zh.png"),
  ko: require("@/assets/images/flags/ko.png"),
};
