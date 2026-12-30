import { chatTopic, garyGuess, garyMemory, moodFor, pickLine, type GaryReaction } from "@/data/gary";
import { choose, diaryOf, gameOf, memories, type Holes, type Subject } from "@/data/garyMemory";
import type { LevelOrder } from "@/data/levels";
import { tryId } from "@/data/tries";
import type { GaryMood } from "@/components/Gary";
import { GARY, type GaryTopic } from "@/i18n/gary";
import { useText } from "@/i18n/useText";
import { useAppSelector } from "@/store/store";
import { useProgress } from "./useProgress";

/** Una frase y el gesto con el que la dice. */
export type Spoken = { line: string; mood: GaryMood };

/** Lo que dice Gary en el nivel `index` del idioma del juego. */
export const useGary = (index: number, order: LevelOrder) => {
  const t = useText();
  const language = useAppSelector((s) => s.language.language);
  const progress = useProgress();
  const diaries = useAppSelector((s) => s.diary);
  /** El nivel que toca ya se empezó alguna vez. */
  const pending = useAppSelector((s) => s.tries[language]?.id === tryId(progress, progress.level));
  /** Cómo le fue al jugador en sus últimos niveles. */
  const diary = diaryOf(diaries, language, gameOf(progress));
  const texts = GARY[language];
  const fill = (line: string, holes: Holes = {}) => {
    const values: Record<string, string | number | undefined> = { n: index + 1, time: t("moreTime"), share: t("shareShort"), ...holes };
    return line.replace(/\{(\w+)\}/g, (hole, name: string) => String(values[name] ?? hole));
  };
  /** Habla de eso. */
  const say = ({ topic, holes }: Subject): Spoken => {
    if (topic !== "guess" && topic !== "remember") return { line: fill(pickLine(texts[topic]), holes), mood: moodFor(topic) };
    // Los recuerdos necesitan niveles superados; si aún no hay, dice cualquier cosa.
    const word = (topic === "guess" ? garyGuess : garyMemory)(language, index, order);
    return word ? { line: fill(pickLine(texts[topic]), { w: word }), mood: moodFor(topic) } : say({ topic: "home" });
  };
  /** Fuera de la partida: lo que recuerda de este jugador o, si no, `other`. */
  const recall = (other: () => GaryTopic, chance?: number) => say(choose(memories(diary, progress.streak, pending, Date.now()), other, chance));
  /** Conversación. `jokes`: también chistes, que van en dos globos. */
  const chat = (jokes = false) => recall(() => chatTopic(jokes), 0.45);
  /** Lee una o dos pistas y se pregunta qué será; sin ninguna a la vista, piensa en voz alta. */
  const about = ([one, two]: readonly string[]): Spoken =>
    one
      ? { line: two ? pickLine(texts.read).replace("{c}", one).replace("{d}", two) : pickLine(texts.clue).replace("{c}", one), mood: "read" }
      : say({ topic: "playing" });
  /** Fuera de la partida, cuando lo tocan. */
  const react = (kind: GaryReaction) => (kind === "guess" ? chat() : say({ topic: kind }));
  return { about, react, hello: texts.hello, say, chat, recall, diary };
};
