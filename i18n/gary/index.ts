import type { LanguageCode } from "../../data/languages.ts";
import { de } from "./de.ts";
import { en } from "./en.ts";
import { es } from "./es.ts";
import { fr } from "./fr.ts";
import { it } from "./it.ts";
import { ja } from "./ja.ts";
import { ko } from "./ko.ts";
import { pt } from "./pt.ts";
import { ru } from "./ru.ts";
import { zh } from "./zh.ts";

/**
 * Todo lo que dice Gary: frases cortas, según lo que esté pasando. Las de la partida (`clue`, `team`, `stuck`, `playing`, `guess`, `wrong`, `tease`, `hint`, `time`,
 * `reveal`) son las más cortas: su globo sale junto a las casillas.
 */
export type GaryTexts = {
  hello: string;
  /** Saludos al abrir el juego: para cualquier hora, y según la hora. */
  welcome: readonly string[];
  morning: readonly string[];
  afternoon: readonly string[];
  night: readonly string[];
  /** Vuelve tras unos días sin jugar. */
  back: readonly string[];
  /** Ocurrencias en el inicio. */
  home: readonly string[];
  /** Chistes en dos partes, separadas por «|»: primero una y después la otra. */
  joke: readonly string[];
  /** Consejos de verdad: `{time}` y `{share}` son los nombres de esos botones. */
  tips: readonly string[];
  /** Se acuerda de una palabra que ya superó el jugador, `{w}`. */
  remember: readonly string[];
  /** Un nivel redondo, `{n}`. */
  milestone: readonly string[];
  /** No llega la energía para jugar. */
  lowEnergy: readonly string[];
  /** Compañero en la partida: al empezar, sobre una pista a la vista `{c}`, dando ánimos, cuando el jugador se atasca y pensando
   * en voz alta. */
  start: readonly string[];
  /** Lee en voz alta dos pistas a la vista, `{c}` y `{d}`, y se pregunta qué será. */
  read: readonly string[];
  clue: readonly string[];
  team: readonly string[];
  stuck: readonly string[];
  playing: readonly string[];
  /** Su respuesta, siempre equivocada, `{w}`. */
  guess: readonly string[];
  /** El jugador falla una palabra. */
  wrong: readonly string[];
  /** Lo mismo, pero se burla con cariño, como un amigo. */
  tease: readonly string[];
  /** Compra una pista, más tiempo o voltea una pista oculta. */
  hint: readonly string[];
  time: readonly string[];
  reveal: readonly string[];
  /** Nivel superado: se apunta el mérito. Muy rápido, o tras varios intentos. */
  win: readonly string[];
  winFast: readonly string[];
  winHard: readonly string[];
  /** Se acabó el tiempo; o ya van varias veces. */
  lose: readonly string[];
  loseMany: readonly string[];
  /** Se acabó el tiempo y se burla con cariño. */
  teaseLose: readonly string[];
  /** Lo tocan: cosquillas, susto, enfado y, si insisten, mareo. */
  laugh: readonly string[];
  wow: readonly string[];
  angry: readonly string[];
  dizzy: readonly string[];

  /** Conversación según el humor que tenga: datos curiosos de verdad, canciones, cariño, sueño, ideas, secretos, filosofía, presumir, pena. */
  fact: readonly string[];
  sing: readonly string[];
  love: readonly string[];
  yawn: readonly string[];
  idea: readonly string[];
  whisper: readonly string[];
  shrug: readonly string[];
  proud: readonly string[];
  cry: readonly string[];
  /** Se acuerda de un nivel concreto, `{w}`: rápido (`{s}` segundos), tras `{t}` intentos, con pistas o con las 3 estrellas. */
  memFast: readonly string[];
  memHard: readonly string[];
  memHints: readonly string[];
  memClean: readonly string[];
  /** El nivel que toca se quedó a medias. */
  memLost: readonly string[];
  /** Lleva `{k}` niveles seguidos con las 3 estrellas, sin perder, u hoy. */
  cleanRun: readonly string[];
  winRun: readonly string[];
  today: readonly string[];
  /** El nivel que toca, `{n}`. */
  nextLevel: readonly string[];
  /** Al empezar: la palabra es larga o corta (`{l}` letras), va por el intento `{t}`, o cómo fue el nivel anterior. */
  longWord: readonly string[];
  shortWord: readonly string[];
  tryAgain: readonly string[];
  afterFast: readonly string[];
  afterHard: readonly string[];
  afterHints: readonly string[];
  /** A media partida: quedan `{k}` casillas vacías, o `{s}` segundos. */
  missing: readonly string[];
  hurry: readonly string[];
  /** La palabra que acaba de fallar, `{x}`; o la misma otra vez. No dicen nunca si se acerca. */
  wrongWord: readonly string[];
  sameWrong: readonly string[];
  /** Nivel superado: su mejor tiempo (`{s}`), por los pelos (sobraban `{s}`), `{k}` seguidos con las 3 estrellas, o con ayuda. */
  winRecord: readonly string[];
  winTight: readonly string[];
  winClean: readonly string[];
  winHints: readonly string[];
  /** Perdido: casi lo tenía, en el intento `{t}`, o se corta una racha de `{k}`. */
  loseClose: readonly string[];
  loseAgain: readonly string[];
  loseRun: readonly string[];
};
export type GaryTopic = Exclude<keyof GaryTexts, "hello">;

export const GARY: Record<LanguageCode, GaryTexts> = { es, en, pt, fr, it, de, ru, ja, zh, ko };
