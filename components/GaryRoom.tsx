import { useEffect, useEffectEvent, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { hasRested, readingTime, ROOM_MOMENTS, roomTalk, STUCK_MS, type GaryReaction, type RoomTopic } from "@/data/gary";
import { useGaryTaps } from "@/hooks/useGaryTaps";
import { useTurns } from "@/hooks/useTurns";
import { GaryBubble, GaryPeek, type GaryMood } from "./Gary";

/** Con estos segundos por delante le entra el pánico. */
const PANIC_AT = 10;
/** Lo que asoma callado: hasta los ojos. */
const REST = 0.72;
/**
 * Callado, sigue la partida con la mirada: las pistas de arriba, las letras de abajo, se estira a mirar mejor (o se queda
 * pensando, con la mano en la barbilla) y te mira a ti.
 * Cuando el jugador escribe lo acompaña de cerca: mira la tecla y luego la casilla donde cayó la letra.
 */
const LOOKS: readonly { mood: GaryMood; rest: number; ms: number; next: number }[] = [
  { mood: "lookUp", rest: REST, ms: 3000, next: 1 },
  { mood: "lookDown", rest: REST, ms: 2000, next: 2 },
  { mood: "lookUp", rest: 0.94, ms: 2400, next: 3 },
  { mood: "idle", rest: REST, ms: 1500, next: 0 },
  { mood: "lookDown", rest: 0.8, ms: 420, next: 5 },
  { mood: "lookLeft", rest: 0.8, ms: 1700, next: 0 },
  { mood: "wink", rest: 0.86, ms: 750, next: 0 },
  { mood: "think", rest: 0.96, ms: 3400, next: 3 },
];
/** La mirada cuando el jugador acaba de escribir; desde esta, está pendiente de lo que escribe. */
const TYPING = 4;
/** De vez en cuando, tras mirarte, te guiña un ojo. */
const YOU = 3;
const WINK = 6;
const WINK_CHANCE = 0.4;
/** Tras mirar las letras, la mitad de las veces lo piensa. */
const LETTERS = 1;
const THINK = 7;
const THINK_CHANCE = 0.5;
/** La mirada que sigue a esta. */
const after = (look: number) =>
  look === YOU && Math.random() < WINK_CHANCE ? WINK : look === LETTERS && Math.random() < THINK_CHANCE ? THINK : LOOKS[look].next;

/** Lo que hace ante algo de la partida: con `line` lo dice; sin ella, es solo un gesto. `stale`: era del nivel anterior. */
export type GaryCue = { id: number; mood: "talk" | "read" | "wow" | "sad" | "dizzy" | "laugh" | "cheer" | "wave"; line?: string; stale?: boolean };
/** Lo que dura un gesto. */
const GESTURE_MS = 1500;
/** Lo mínimo que dura una mirada, y un susto con su grito. */
const LOOK_MS = 450;
const PANIC_MS = 1100;
/** Lo que espera su turno más que esto ya no viene a cuento. */
const LATE_MS = 1200;

type Props = {
  size: number;
  /** Lo que le toca hacer ahora. */
  cue: GaryCue | null;
  timeLeft: number;
  playing: boolean;
  /** Hay una ventana, un anuncio o el resultado encima: espera callado. */
  covered: boolean;
  solved: boolean;
  /** Le toca hablar por su cuenta, de esto. */
  onTalk: (topic: RoomTopic) => void;
  /** Su frase cuando lo tocan. */
  react: (kind: GaryReaction) => string;
  /** Las letras puestas: al cambiar, mira cómo se escribe. */
  typed: string;
  /** Cuándo empezó y cuánto dura el nivel (ms); null si el reloj no corre. */
  clock: { from: number; total: number } | null;
};

/**
 * Gary en la partida, un compañero más: siempre asomado hasta los ojos por detrás de las casillas, siguiendo con la mirada las
 * pistas y lo que se escribe. Casi siempre calla: observa y reacciona con gestos a cómo se juega, y cada uno lo termina antes de
 * empezar otro. De vez en cuando dice algo; se asusta en los últimos segundos y salta al acertar. Reacciona si lo tocan.
 */
export default function GaryRoom({ size, cue, timeLeft, playing, covered, solved, onTalk, clock, react, typed }: Props) {
  /** Lo que está haciendo ahora. */
  const [acting, setActing] = useState<GaryCue | null>(null);
  /** Lo siguiente, si llegó mientras hacía otra cosa: solo lo último. */
  const waiting = useRef<{ cue: GaryCue; at: number } | null>(null);
  const [look, setLook] = useState(0);
  const from = clock?.from ?? 0;
  const total = clock?.total ?? 0;
  const typedAt = useRef(0);
  const before = useRef({ typed, from });
  useEffect(() => {
    typedAt.current = Date.now();
    const last = before.current;
    before.current = { typed, from };
    if (last.typed === typed && last.from === from) return;
    // Al empezar otro nivel las casillas se vacían solas: nadie ha escrito, y mira las pistas nuevas.
    const timer = setTimeout(() => setLook(last.from === from ? TYPING : 0), 0);
    return () => clearTimeout(timer);
  }, [typed, from]);
  /** El nivel (por la hora a la que empezó) que ya saludó: con más tiempo no vuelve a empezar. */
  const opened = useRef(0);
  const talk = useEffectEvent((moment: number) => {
    if (covered || (moment === 0 && opened.current === from)) return;
    if (moment === 0) opened.current = from;
    const topic = roomTalk(moment, Date.now() - typedAt.current > STUCK_MS);
    if (topic && hasRested()) onTalk(topic);
  });
  useEffect(() => {
    if (!total) return;
    const now = Date.now();
    const timers = ROOM_MOMENTS.map((at, moment) => ({ moment, wait: from + at * total - now }))
      .filter(({ wait }) => wait > 0)
      .map(({ moment, wait }) => setTimeout(() => talk(moment), wait));
    return () => timers.forEach(clearTimeout);
  }, [from, total]);

  const taps = useGaryTaps(react, true, acting !== null);
  const free = acting === null && !taps.mood;
  useEffect(() => {
    waiting.current = cue && !cue.stale ? { cue, at: Date.now() } : null;
    if (!cue?.stale) return;
    const timer = setTimeout(() => setActing(null), 0);
    return () => clearTimeout(timer);
  }, [cue]);
  // Termina lo que hace y entonces va con lo que esperaba.
  useEffect(() => {
    const next = waiting.current;
    if (!free || !next) return;
    waiting.current = null;
    if (Date.now() - next.at < LATE_MS) setTimeout(() => setActing(next.cue), 0);
  }, [free, cue]);
  useEffect(() => {
    if (!acting) return;
    const timer = setTimeout(() => setActing(null), acting.line ? readingTime(acting.line) : GESTURE_MS);
    return () => clearTimeout(timer);
  }, [acting]);

  const active = playing && !covered;
  const busy = active && !taps.mood && acting !== null && !cue?.stale;
  const watching = look >= TYPING && look !== WINK && look !== THINK;
  // Hasta con el pánico se fija en lo que se escribe.
  const panic = active && !watching && timeLeft > 0 && timeLeft <= PANIC_AT;
  const quiet = active && !busy && !panic && !taps.mood;
  useEffect(() => {
    if (!quiet) return;
    const timer = setTimeout(() => setLook(after(look)), LOOKS[look].ms);
    return () => clearTimeout(timer);
  }, [quiet, look, typed]);

  const mood: GaryMood = taps.mood ? taps.mood : solved ? "cheer" : busy ? acting.mood : panic ? "panic" : LOOKS[look].mood;
  const up = solved || busy || panic || !!taps.mood;
  const rest = up ? 1 : LOOKS[look].rest;
  const line = taps.mood ? taps.line : busy ? acting.line : undefined;
  const ms = busy && !line ? GESTURE_MS : mood === "panic" ? PANIC_MS : LOOK_MS;
  // Al ganar, o con algo encima, no hay nada que terminar.
  const now = useTurns({ mood, rest, line }, `${mood} ${rest} ${line ?? ""}`, ms, solved || !active);
  // En pantallas bajas el globo se pega a las casillas, para no tapar las pistas.
  const short = size < 70;
  return (
    <View style={styles.layer} pointerEvents="box-none">
      <View style={[styles.talk, short && styles.low]} pointerEvents="none">
        {now.line && <GaryBubble text={now.line} side="right" size={short ? 13 : 14} style={short && styles.slim} />}
      </View>
      <GaryPeek
        size={size} mood={now.mood} line={now.line} out={taps.hiding} rest={now.rest} tap={taps.tap} onTouch={taps.touch} mute={covered}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 0, right: 0, bottom: "100%", flexDirection: "row", alignItems: "flex-end", justifyContent: "flex-end", paddingRight: 12 },
  talk: { flex: 1, alignItems: "flex-end", paddingLeft: 12, paddingRight: 4, paddingBottom: 10 },
  low: { paddingBottom: 1 },
  slim: { paddingVertical: 4 },
});
