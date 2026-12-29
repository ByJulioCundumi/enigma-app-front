import { useEffect, useEffectEvent, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ENERGY_COST } from "@/data/energy";
import { CHATTER_MS, GREET_AGAIN_MS, greeting } from "@/data/gary";
import { useAppActive } from "@/hooks/useAppActive";
import { useGary } from "@/hooks/useGary";
import { useGaryTaps } from "@/hooks/useGaryTaps";
import { useProgress } from "@/hooks/useProgress";
import { homeSeen } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { GaryBubble, GaryPeek, type GaryMood } from "./Gary";

/** Lo que tarda en irse su globo. */
const BUBBLE_MS = 4200;
/** Lo que asoma callado: hasta los ojos, sin tapar el lema. */
const REST = 0.72;
/** Callado, mira lo que hay en la pantalla: el logo, las pistas del tablero, el botón de jugar y a ti. */
const LOOKS: readonly { mood: GaryMood; ms: number }[] = [
  { mood: "lookUp", ms: 2600 },
  { mood: "lookLeft", ms: 2800 },
  { mood: "lookDown", ms: 2400 },
  { mood: "idle", ms: 1800 },
];
/** Ya saludó desde que se abrió el juego: las siguientes veces solo acompaña y, si nadie hace nada, conversa. */
let greeted = false;

/**
 * Gary en el inicio, asomado por detrás del tablero: saluda al llegar, conversa si nadie hace nada y
 * reacciona cuando lo tocan. Mientras calla se queda asomado hasta los ojos, mirando lo que hay en la pantalla.
 */
export default function GaryHome({ size, completed, delay, busy }: { size: number; completed: boolean; delay: number; busy: boolean }) {
  const dispatch = useAppDispatch();
  const progress = useProgress();
  const gary = useGary(progress.level, progress);
  const [line, setLine] = useState<string>();
  /** Cuántas veces ha hablado por su cuenta: la primera es el saludo. */
  const [spoken, setSpoken] = useState(0);
  const lowEnergy = useAppSelector((s) => !s.vip.isVip && s.energy.energy < ENERGY_COST);
  const seenAt = useAppSelector((s) => s.reminders.seenAt);
  const [welcoming, setWelcoming] = useState(false);
  const [look, setLook] = useState(0);
  const mood: GaryMood = !line ? LOOKS[look].mood : welcoming ? "wave" : completed ? "cheer" : "talk";

  const speak = useEffectEvent(() => {
    setSpoken(spoken + 1);
    setWelcoming(!greeted);
    if (completed && greeted) return setLine(gary.say("win"));
    if (spoken > 0) return setLine(gary.chat());
    const now = new Date();
    const topic = greeting({ index: progress.level, hour: now.getHours(), away: seenAt ? now.getTime() - seenAt : 0, lowEnergy, first: !greeted });
    greeted = true;
    dispatch(homeSeen(now.getTime()));
    setLine(topic === "hello" ? gary.hello : topic === "chat" ? gary.chat() : gary.say(topic));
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
    if (quiet) return;
    const timer = setTimeout(() => setLook((look + 1) % LOOKS.length), LOOKS[look].ms);
    return () => clearTimeout(timer);
  }, [quiet, look]);
  useEffect(() => {
    if (!line) return;
    const timer = setTimeout(() => setLine(undefined), BUBBLE_MS);
    return () => clearTimeout(timer);
  }, [line]);

  const said = taps.mood ? taps.line : line;

  return (
    <View style={[styles.row, { height: size }, size < 80 && styles.corner]} pointerEvents="box-none">
      <View style={styles.talk} pointerEvents="none">
        {said && <GaryBubble text={said} side="right" />}
      </View>
      <GaryPeek
        size={size} mood={taps.mood ?? mood} line={said} rest={said || taps.mood ? 1 : REST} out={taps.hiding} tap={taps.tap} onTouch={taps.touch}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: "absolute", left: 0, right: 0, bottom: "100%", flexDirection: "row", alignItems: "flex-end", justifyContent: "flex-end", paddingRight: 14,
  },
  /** En pantallas bajas, en la esquina: así no tapa el lema. */
  corner: { paddingRight: 1 },
  talk: { flex: 1, height: "100%", alignItems: "flex-end", justifyContent: "center", paddingLeft: 10, paddingRight: 4 },
});
