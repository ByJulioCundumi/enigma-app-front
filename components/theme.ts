/** Paleta original de Enigma. */
export const colors = {
  bg: "#0c1f48",
  card: "#0f172a",
  cardAlt: "#1B273E",
  panel: "#1e293b",
  line: "#334155",
  text: "#f1f5f9",
  muted: "#cbd5e1",
  gold: "#FFD700",
  amber: "#ffc400",
  energy: "#df405d",
  energyDark: "#be2a45",
  energyDeep: "#b41633",
  green: "#22c55e",
  red: "#ef4444",
  orange: "#f59e0b",
  teal: "#17ccbd",
  blue: "#2a7ffd",
  sky: "#00a2ff",
  dark: "#1a1a1a",
};

/** Turquesa claro para iconos sobre fondos oscuros o translúcidos (como en WordAlign). */
export const SOFT_TEAL = "#7ff0e4";

export const gradients = {
  // Translúcido sobre `colors.bg`, igual que en la versión 1.0.
  home: ["#0084ff7c", "#008cff9d", "#008cffc9", "#0084ffa6"],
  game: ["#0f1a31", "#0f172a", "#111829", "#141a29"],
  /** Cabecera destacada de los popups (energía, VIP), de azul a turquesa. */
  hero: ["#2a62d9", "#0b7f94"],
} as const;

export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
