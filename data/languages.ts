export const LANGUAGES = [
  { code: "es", name: "Español" },
  { code: "en", name: "English" },
  { code: "pt", name: "Português" },
  { code: "fr", name: "Français" },
  { code: "it", name: "Italiano" },
  { code: "de", name: "Deutsch" },
  { code: "ru", name: "Русский" },
  { code: "ja", name: "日本語" },
  { code: "zh", name: "中文" },
  { code: "ko", name: "한국어" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const isLanguage = (value: unknown): value is LanguageCode =>
  LANGUAGES.some((l) => l.code === value);
