/**
 * Paleta de Enigma, la misma familia que Focus y GridAlign: azul eléctrico, fichas blancas con canto azul,
 * paneles azul marino translúcidos y el dorado del «?».
 */
export const colors = {
  bg: "#0b1b63",
  navy: "#14256e",
  text: "#ffffff",
  muted: "#c3d3ff",
  /** Paneles sobre el azul. */
  well: "#07124a8c",
  /** Bandejas (respuesta, teclado): como los paneles. */
  tray: "#07124a8c",
  /** Huecos vacíos (casillas, teclas usadas, barra del reloj). */
  hole: "#050d3ab3",
  line: "#ffffff24",
  blue: "#3f86ff",
  blueEdge: "#1f4fc9",
  /** Botones secundarios: el azul de «Salvavidas» en Focus. */
  soft: "#2f62e6",
  softEdge: "#1a3a9e",
  sky: "#8fc1ff",
  gold: "#ffc928",
  goldEdge: "#d48700",
  tile: "#f3f7ff",
  tileEdge: "#9fbaf5",
  green: "#3ddc84",
  greenEdge: "#1c9a55",
  red: "#ff5a6b",
  redEdge: "#b3243a",
} as const;

/** Sin sombras: sobre el azul, los paneles se separan por color. */
export const shadow = {} as const;

export const gradients = {
  home: ["#4a8dff", "#2560f5", "#1a43cf", "#0f2a92"],
  // Violeta: la partida se distingue del inicio (azul) y del nivel perdido (rojo).
  game: ["#8a5cff", "#6a35e8", "#4a1fbd", "#2a0f80"],
  popup: ["#2c63f2", "#1b41c4", "#142f98"],
  win: ["#3fb6ff", "#2a6ef0", "#1a43cf"],
  // Nivel perdido: del coral al frambuesa, con la misma luz que los azules, para decir «fallaste» sin gritar.
  lose: ["#ff9c98", "#ee707b", "#d24c63", "#a5304e"],
  loseCard: ["#c9485f", "#ae3853", "#8a2843"],
} as const;

/** Las piezas que van sobre el rojo del nivel perdido (su pantalla y su imagen): sin azules, que ahí chocan. */
export const rose = {
  /** Fichas de las pistas. */
  clue: { face: "#fff9f8", edge: "#f4b0b8", ink: "#14256e" },
  /** Paneles y huecos. */
  well: "#5a112ca6",
  line: "#ffd9dd59",
  muted: "#ffe1e4",
  /** Lo que tiene que ser opaco: la insignia del nivel. */
  deep: "#701c37",
} as const;

/** Las cuatro pistas son fichas blancas, como las de Focus; el «?» dorado del centro es la ficha especial. */
const CLUE = { face: "#f3f7ff", edge: "#9fbaf5", ink: "#14256e", accent: "#14256e" } as const;
export const CLUE_LOOKS = [CLUE, CLUE, CLUE, CLUE] as const;

export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Número de nivel con coma de miles: 1,499 · 10,000. */
export const formatLevel = (n: number) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** Costo en energía abreviado para que quepa en el botón: 640, 1.3K, 10K, 164K… */
export const formatCost = (n: number) =>
  n < 1000
    ? String(n)
    : n < 10_000
      ? `${Math.round(n / 100) / 10}K`
      : n < 1_000_000
        ? `${Math.round(n / 1000)}K`
        : `${Math.round(n / 100_000) / 10}M`;

/** La energía que queda, para que quepa siempre en su botón: 9,999, 10K, 12K+, 999K+, 1M+… El «+» dice que hay algo más. */
export const formatNumber = (n: number) => {
  if (n < 10_000) return formatLevel(n);
  const [unit, letter] = n < 1_000_000 ? [1000, "K"] : [1_000_000, "M"];
  return `${Math.floor(n / unit)}${letter}${n % unit > 0 ? "+" : ""}`;
};
