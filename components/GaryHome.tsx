import { useEffect, useEffectEvent, useRef, useState } from "react";
import { StyleSheet } from "react-native";

import { ENERGY_COST } from "@/data/energy";
import { CHATTER_MS, GREET_AGAIN_MS, greeting, hasMoved, mayMove, readingTime } from "@/data/gary";
import { LOW_REST, PEEK_REST } from "@/data/garyFit";
import { useAppActive } from "@/hooks/useAppActive";
import { useGary, type Spoken } from "@/hooks/useGary";
import { useGaryTaps } from "@/hooks/useGaryTaps";
import { useProgress } from "@/hooks/useProgress";
import { homeSeen } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { useTurns } from "@/hooks/useTurns";
import { type GaryMood } from "./Gary";
import GaryStage, { otherSide, SNEAK_MS, WALK_MS, type GarySide } from "./GaryStage";

/** Lo que dura su globo, como poco. */
const BUBBLE_MS = 4200;
/** Pensando, señalando o con las manos en algo, sale más: que se le vean. */
const HANDS_REST = 0.89;
const HANDS: readonly GaryMood[] = ["think", "pointUp", "pointDown", "hat", "twirl", "clap", "yawn"];
/** Callado, mira lo que hay en la pantalla (el logo, las pistas del tablero, el botón de jugar y a ti) y a veces lo señala. A la larga se duerme un rato. */
const LOOKS: readonly { mood: GaryMood; ms: number; /** Agachado, solo hasta los ojos. */ low?: boolean }[] = [
  { mood: "lookUp", ms: 2600 },
  { mood: "lookLeft", ms: 2800 },
  { mood: "lookDown", ms: 2400 },
  { mood: "idle", ms: 1800 },
  { mood: "wink", ms: 800 },
  { mood: "think", ms: 3400 },
  { mood: "pointDown", ms: 2100 },
  { mood: "twirl", ms: 2000 },
  { mood: "lookUp", ms: 2600 },
  { mood: "lookDown", ms: 2400 },
  { mood: "lookLeft", ms: 2800 },
  { mood: "pointUp", ms: 2100 },
  { mood: "lookUp", ms: 2400, low: true },
  { mood: "hat", ms: 1900 },
  { mood: "lookDown", ms: 2400 },
  { mood: "yawn", ms: 1700 },
  { mood: "nap", ms: 4200 },
  { mood: "idle", ms: 1600 },
];
/** De vez en cuando, tras una mirada, se va al otro lado del tablero: andando, o escondiéndose y asomando por allí. */
const MOVE_CHANCE = 0.12;
const SNEAK_CHANCE = 0.45;
/** Al llegar, a veces empieza por un recuerdo en vez de saludar. */
const RECALL_CHANCE = 0.35;
type Saying = Spoken & { /** La segunda parte, si es un chiste. */ then?: string };
/** Ya saludó desde que se abrió el juego: las siguientes veces solo acompaña y, si nadie hace nada, conversa. */
let greeted = false;

type Props = {
  size: number;
  completed: boolean;
  delay: number;
  busy: boolean;
  /** Avisa cuando sale más de lo normal, para hablar o señalar, y cuando vuelve a su sitio. */
  onRise: (raised: boolean) => void;
};

/**
 * Gary en el inicio, asomado por detrás del tablero: saluda al llegar, conversa si nadie hace nada y
 * reacciona cuando lo tocan. Mientras calla se queda asomado hasta el bigote, mirando lo que hay en la pantalla.
 */
export default function GaryHome({ size, completed, delay, busy, onRise }: Props) {
  const dispatch = useAppDispatch();
  const progress = useProgress();
  const gary = useGary(progress.level, progress);
  const [saying, setSaying] = useState<Saying>();
  const line = saying?.line;
  /** Cuántas veces ha hablado por su cuenta: la primera es el saludo. */
  const [spoken, setSpoken] = useState(0);
  const lowEnergy = useAppSelector((s) => !s.vip.isVip && s.energy.energy < ENERGY_COST);
  const seenAt = useAppSelector((s) => s.reminders.seenAt);
  const [look, setLook] = useState(0);
  const [side, setSide] = useState<GarySide>("right");
  const [strolling, setStrolling] = useState<"walk" | "sneak" | null>(null);
  const mood: GaryMood = saying?.mood ?? (strolling === "walk" ? "lookLeft" : LOOKS[look].mood);

  const tell = ({ line, mood }: Spoken) => {
    const [first, then] = line.split("|");
    setSaying({ line: first, then, mood });
  };
  const speak = useEffectEvent(() => {
    setSpoken(spoken + 1);
    if (completed && greeted) return tell(gary.say({ topic: "win" }));
    if (spoken > 0) return tell(gary.chat(true));
    const now = new Date();
    const topic = greeting({ index: progress.level, hour: now.getHours(), away: seenAt ? now.getTime() - seenAt : 0, lowEnergy, first: !greeted });
    greeted = true;
    dispatch(homeSeen(now.getTime()));
    if (topic === "hello") setSaying({ line: gary.hello, mood: "wave" });
    else tell(topic === "chat" ? gary.chat(true) : topic === "welcome" ? gary.recall(() => topic, RECALL_CHANCE) : gary.say({ topic }));
  });
  const taps = useGaryTaps(gary.react, false, line !== undefined);
  // Saluda al llegar y, si nadie hace nada, comenta algo de vez en cuando. Nunca debajo de una ventana o de un anuncio.
  const active = useAppActive();
  const leftAt = useRef(0);
  useEffect(() => {
    if (!active) {
      leftAt.current = Date.now();
      return;
    }
    if (!leftAt.current || Date.now() - leftAt.current < GREET_AGAIN_MS) return;
    greeted = false;
    const timer = setTimeout(() => setSpoken(0), 0);
    return () => clearTimeout(timer);
  }, [active]);
  const quiet = busy || !active || line !== undefined || !!taps.mood;
  useEffect(() => {
    if (quiet || spoken > CHATTER_MS.length) return;
    // Al volver de una partida ya está saludado: se queda mirando un buen rato antes de decir algo.
    const wait = spoken > 0 ? CHATTER_MS[spoken - 1] : greeted ? CHATTER_MS[0] : delay + 700;
    const timer = setTimeout(() => speak(), wait);
    return () => clearTimeout(timer);
  }, [quiet, spoken, delay]);
  useEffect(() => {
    // Si algo lo interrumpe de camino, al terminar ya está donde iba.
    if (quiet && !strolling) return;
    const timer = setTimeout(() => {
      if (quiet) return setStrolling(null);
      const move = strolling || !mayMove() || Math.random() >= MOVE_CHANCE ? null : Math.random() < SNEAK_CHANCE ? "sneak" : "walk";
      setStrolling(move);
      // Andando se le ve cruzar; escondido, cambia de lado antes de volver a salir.
      if (move === "walk" || strolling === "sneak") {
        setSide(otherSide);
        hasMoved();
      }
      if (!move) setLook((look + 1) % LOOKS.length);
    }, quiet ? 0 : strolling === "walk" ? WALK_MS : strolling ? SNEAK_MS : LOOKS[look].ms);
    return () => clearTimeout(timer);
  }, [quiet, look, strolling]);
  useEffect(() => {
    if (!saying) return;
    const { line, then } = saying;
    const timer = setTimeout(() => setSaying(then ? { line: then, mood: "laugh" } : undefined), then ? readingTime(line) : Math.max(BUBBLE_MS, readingTime(line)));
    return () => clearTimeout(timer);
  }, [saying]);

  const said = taps.mood ? taps.line : line;
  const low = size < 94;
  const rest = said || taps.mood ? 1 : HANDS.includes(mood) ? HANDS_REST : LOOKS[look].low && !strolling ? LOW_REST : PEEK_REST;
  const free = !said && !taps.mood;
  const walking = free && strolling === "walk";
  const hidden = free && strolling === "sneak";
  // Antes de hablar o de otra cosa, llega adonde iba.
  const now = useTurns({ mood: taps.mood ?? mood, line: said, rest, side, walking, hidden }, `${taps.mood ?? mood} ${said ?? ""} ${rest} ${side} ${walking} ${hidden}`, walking ? WALK_MS : 0);
  const raised = now.rest > PEEK_REST && !taps.hiding;
  useEffect(() => {
    onRise(raised);
    return () => onRise(false);
  }, [raised, onRise]);

  return (
    <GaryStage
      size={size} side={now.side} walking={now.walking} inset={low ? 1 : 14} textSize={low ? 13 : 15} talkStyle={low ? styles.lowTalk : [styles.talk, { height: size }]}
      mood={now.mood} line={now.line} rest={now.rest} out={taps.hiding || now.hidden} tap={taps.tap} onTouch={taps.touch}
    />
  );
}

const styles = StyleSheet.create({
  talk: { justifyContent: "center" },
  /** En pantallas bajas, apoyado abajo: si la frase es larga crece hacia arriba, no por detrás del tablero. */
  lowTalk: { paddingBottom: 6 },
});
