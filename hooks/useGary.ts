import { garyGuess, garyMemory, pickLine, type GaryReaction } from "@/data/gary";
import type { LevelOrder } from "@/data/levels";
import { GARY, type GaryTopic } from "@/i18n/gary";
import { useText } from "@/i18n/useText";
import { useAppSelector } from "@/store/store";

/** Lo que dice Gary en el nivel `index` del idioma del juego. */
export const useGary = (index: number, order: LevelOrder) => {
  const t = useText();
  const language = useAppSelector((s) => s.language.language);
  const texts = GARY[language];
  const fill = (line: string, word = "") =>
    line.replace("{w}", word).replace("{n}", String(index + 1)).replace("{time}", t("moreTime")).replace("{share}", t("shareShort"));
  /** Una frase de ese tema. */
  const say = (topic: GaryTopic): string => {
    if (topic !== "guess" && topic !== "remember") return fill(pickLine(texts[topic]));
    // Los recuerdos necesitan niveles superados; si aún no hay, dice cualquier cosa.
    const word = (topic === "guess" ? garyGuess : garyMemory)(language, index, order);
    return word ? fill(pickLine(texts[topic]), word) : say("home");
  };
  /** Conversación: su respuesta, una ocurrencia, un consejo o un recuerdo. */
  const chat = () => {
    const dice = Math.random();
    return say(dice < 0.35 ? "guess" : dice < 0.65 ? "home" : dice < 0.87 ? "tips" : "remember");
  };
  /** Lee una o dos pistas y se pregunta qué será; sin ninguna a la vista, piensa en voz alta. */
  const about = ([one, two]: readonly string[]) =>
    two ? pickLine(texts.read).replace("{c}", one).replace("{d}", two) : one ? pickLine(texts.clue).replace("{c}", one) : say("playing");
  /** Fuera de la partida, cuando lo tocan. */
  const react = (kind: GaryReaction) => (kind === "guess" ? chat() : say(kind));
  return { about, react, hello: texts.hello, say, chat };
};
