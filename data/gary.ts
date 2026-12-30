import { getLevel, getLevels, levelIdAt, shuffle, totalLevels, type LevelOrder } from "./levels.ts";
import type { GaryTopic } from "../i18n/gary/index.ts";
import type { LanguageCode } from "./languages.ts";

/** Los niveles que vienen enseguida no los menciona: adelantaría su palabra. */
const SOON = 50;
/** Más larga no cabría en su globo. */
const MAX_LETTERS = 11;
/** Las últimas palabras que dijo, para no repetirlas. */
const RECENT = 300;
const recent: string[] = [];

/** Para comparar: sin tildes, mayúsculas ni signos. */
const plain = (text: string) => text.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

/** La palabra de cada nivel; `phrase`: son varias, y pegadas no se leerían. */
type WordAt = (index: number) => { word: string; letters: readonly string[]; clues?: readonly string[]; phrase?: boolean };
const wordsOf = (language: LanguageCode, order: LevelOrder): WordAt => {
  const levels = getLevels(language);
  return (at) => ({ ...getLevel(language, at, order), phrase: /\s/.test(levels[levelIdAt(at, levels.length, order)].word.trim()) });
};

/**
 * Una palabra de los niveles `[0, to)` de un juego de `total` que no sea la del nivel `index`, ni de las que vienen enseguida,
 * ni reciente. Tampoco una de sus pistas: podría ser una que sigue oculta.
 */
export const pickWord = (wordAt: WordAt, total: number, index: number, to: number, random: () => number = Math.random): string | null => {
  const level = index < total ? wordAt(index) : null;
  const banned = new Set([level?.word ?? "", ...(level?.clues ?? [])].map(plain));
  let spare: string | null = null;
  for (let i = 0; i < 40 && to > 0; i++) {
    const at = Math.floor(random() * to);
    if (at >= index && at <= index + SOON) continue;
    const { word, letters, phrase } = wordAt(at);
    if (phrase || banned.has(plain(word)) || letters.length > MAX_LETTERS) continue;
    if (recent.includes(word)) {
      spare = word;
      continue;
    }
    recent.push(word);
    if (recent.length > RECENT) recent.shift();
    return word;
  }
  return spare;
};

/**
 * La respuesta de Gary, el personaje de los videos: siempre muy seguro y siempre equivocado. Sale de los demás niveles del
 * juego, miles de palabras, y nunca es la del nivel.
 */
export const garyGuess = (language: LanguageCode, index: number, order: LevelOrder) => {
  const total = totalLevels(language);
  return pickWord(wordsOf(language, order), total, index, total);
};

/** Una palabra que el jugador ya acertó, para recordarla. */
export const garyMemory = (language: LanguageCode, index: number, order: LevelOrder) => {
  const total = totalLevels(language);
  return pickWord(wordsOf(language, order), total, index, Math.min(index, total));
};

/** Una frase al azar. No repite ninguna hasta haber dicho todas las de esa lista, y nunca dos veces seguidas la misma. */
export const pickLine = (lines: readonly string[], random: () => number = Math.random): string => {
  const said = history.get(lines) ?? { left: [], last: "" };
  if (said.left.length === 0) said.left = lines.length > 1 ? lines.filter((line) => line !== said.last) : [...lines];
  const [line] = said.left.splice(Math.floor(random() * said.left.length), 1);
  said.last = line;
  history.set(lines, said);
  return line;
};
const history = new WeakMap<readonly string[], { left: string[]; last: string }>();

/** Cuándo se nota que faltó: a los dos días. */
const AWAY_MS = 2 * 24 * 3600_000;

type Arrival = {
  index: number;
  hour: number;
  /** Lo que hace desde la última vez que saludó, en ms. */
  away: number;
  lowEnergy: boolean;
  /** Primera vez en el inicio desde que se abrió el juego. */
  first: boolean;
};

/** De qué habla Gary al llegar al inicio. `chat`: de lo que se le ocurra. */
export const greeting = ({ index, hour, away, lowEnergy, first }: Arrival, random: () => number = Math.random): "hello" | "chat" | GaryTopic => {
  if (index === 0) return "hello";
  if (first && away >= AWAY_MS) return "back";
  if (first && random() < 0.5) return "welcome";
  if (first) return hour < 5 || hour >= 20 ? "night" : hour < 12 ? "morning" : "afternoon";
  if (lowEnergy) return "lowEnergy";
  const number = index + 1;
  return number === 10 || number % 25 === 0 ? "milestone" : "chat";
};

/** Fuera de la app este rato, al volver saluda otra vez. */
export const GREET_AGAIN_MS = 20 * 60_000;

export type RoomTopic = "start" | "read" | "guess" | "playing" | "team" | "stuck";
/** Los momentos de la partida (de 0 a 1 del tiempo) en los que Gary puede decir algo por su cuenta. */
export const ROOM_MOMENTS = [0.04, 0.45, 0.75] as const;
/** Sin escribir nada este rato, el jugador está atascado. */
export const STUCK_MS = 12_000;

/**
 * De qué habla en ese momento, o null si se queda mirando: acompaña con la mirada y los gestos, y dice algo más o menos uno de
 * cada dos niveles. Si el jugador está atascado, algo más, para ofrecerle ayuda.
 */
export const roomTalk = (moment: number, stuck: boolean, random: () => number = Math.random): RoomTopic | null => {
  const dice = random();
  if (moment === 0) return dice < 0.12 ? "start" : null;
  if (moment === 1) return dice < 0.13 ? "read" : dice < 0.2 ? "guess" : dice < 0.26 ? "playing" : null;
  return stuck ? (dice < 0.42 ? "stuck" : null) : dice < 0.1 ? "team" : null;
};

/** Entre dos comentarios suyos pasa al menos este rato. */
const REST_MS = 22_000;
let talkedAt = 0;
/** Si puede hablar ya; si sí, lo da por hecho. Lo que dice cuando lo tocan no cuenta. */
export const hasRested = (now: number = Date.now()) => {
  if (now - talkedAt < REST_MS) return false;
  talkedAt = now;
  return true;
};
/** Tras cambiar de lado se queda ahí un buen rato, en el inicio y en la partida: si no, distrae. */
export const STAY_MS = 50_000;
let movedAt = Date.now();
/** Si ya puede cambiar de lado otra vez. */
export const mayMove = (now: number = Date.now()) => now - movedAt >= STAY_MS;
export const hasMoved = (now: number = Date.now()) => {
  movedAt = now;
};
/** Comenta lo que pasa pocas veces (`chance`, de 0 a 1); las demás basta un gesto. */
export const feelsLikeTalking = (chance = 0.2) => Math.random() < chance && hasRested();
/** Un fallo lo comenta algo más. */
export const WRONG_CHANCE = 0.3;
/** Fallos seguidos en un nivel, o partidas perdidas, desde los que ya no se burla: toca animar. */
const NO_JOKES_FROM = 4;
/** Qué dice ante el fallo número `fails` del nivel: la mitad de las veces se burla con cariño; si van muchos, anima. */
export const wrongTopic = (fails: number, random: () => number = Math.random): "tease" | "wrong" | "team" =>
  fails >= NO_JOKES_FROM ? (random() < 0.5 ? "team" : "wrong") : random() < 0.5 ? "tease" : "wrong";

/** Su gesto ante la palabra equivocada número `fails` del nivel: sorpresa, risa, pena y, a la cuarta, le da vueltas la cabeza. */
export const garyOnWrong = (fails: number) => (["dizzy", "wow", "laugh", "sad"] as const)[fails % 4];

/** Más largas no caben en su globo: una pista sola, o dos juntas. */
const MAX_CLUE = 18;
const MAX_PAIR = 24;
/** Una o dos pistas de las que están a la vista, para leerlas; ninguna si no caben. `pairs`: hay sitio para dos. Las ocultas no las menciona nunca. */
export const garyClues = (clues: readonly string[], hidden: readonly number[], pairs = true, random: () => number = Math.random): string[] => {
  const seen = shuffle(clues.filter((clue, i) => !hidden.includes(i) && clue.length <= MAX_CLUE), random);
  return pairs && seen.length > 1 && seen[0].length + seen[1].length <= MAX_PAIR && random() < 0.7
    ? // En el orden del tablero, como se leen.
      seen.slice(0, 2).sort((a, b) => clues.indexOf(a) - clues.indexOf(b))
    : seen.slice(0, 1);
};

/** Lo que dura su globo, según lo que hay que leer (ms). Un carácter chino, japonés o coreano se lee como dos letras. */
export const readingTime = (line: string) =>
  Math.min(4800, Math.max(2400, 1500 + 52 * Array.from(line).reduce((sum, c) => sum + (c > "\u2e80" ? 2 : 1), 0)));

/** Lo que tarda en volver a hablar si nadie hace nada en el inicio, cada vez más; después calla. */
export const CHATTER_MS = [40_000, 90_000, 180_000] as const;

/** De qué conversa en el inicio cuando no hay nada especial. `jokes`: puede contar un chiste, que va en dos globos. */
export const chatTopic = (jokes: boolean, random: () => number = Math.random): "guess" | "home" | "joke" | "tips" | "remember" => {
  const dice = random();
  if (jokes && dice < 0.2) return "joke";
  return dice < 0.55 ? "home" : dice < 0.72 ? "guess" : dice < 0.86 ? "tips" : "remember";
};

/** Si comenta el final del nivel. */
export const commentsEnd = () => Math.random() < 0.4;

/** Qué dice al superar un nivel o perderlo, según cómo fue. */
export const endTopic = (won: boolean, seconds: number, tries: number, random: () => number = Math.random): GaryTopic => {
  if (won) return tries >= 3 ? "winHard" : seconds <= 8 ? "winFast" : "win";
  const dice = random();
  // Tras varias derrotas ya no se burla: anima.
  return tries >= 3 ? (dice < 0.5 ? "loseMany" : "lose") : dice < 0.4 ? "teaseLose" : "lose";
};

/** Lo que hace al tocarlo: `guess` es soltar su respuesta; `clue`, comentar una pista; `team`, dar ánimos. */
export type GaryReaction = "laugh" | "wow" | "guess" | "angry" | "dizzy" | "clue" | "team";
const FIRST: readonly GaryReaction[] = ["laugh", "wow", "guess"];
/** En la partida es un compañero: ayuda antes que jugar. */
const FIRST_IN_ROOM: readonly GaryReaction[] = ["clue", "team", "guess"];

/**
 * La reacción al toque número `tap` de una serie seguida. Los tres primeros, en una rueda que empieza donde caiga. Al cuarto
 * se enfada (en la partida se ríe) y al quinto se marea y se esconde.
 */
export const reactionTo = (tap: number, last?: string, inRoom = false, random: () => number = Math.random): GaryReaction => {
  if (tap >= 5) return "dizzy";
  if (tap === 4) return inRoom ? "laugh" : "angry";
  const wheel = inRoom ? FIRST_IN_ROOM : FIRST;
  const at = wheel.indexOf(last as GaryReaction);
  return wheel[at === -1 ? Math.floor(random() * wheel.length) : (at + 1) % wheel.length];
};
