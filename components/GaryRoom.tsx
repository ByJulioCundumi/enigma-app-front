import { useEffect, useEffectEvent, useRef, useState } from "react";
import { StyleSheet } from "react-native";

import { hasMoved, hasRested, mayMove, readingTime, ROOM_MOMENTS, roomTalk, STUCK_MS, type GaryReaction, type RoomTopic } from "@/data/gary";
import { LOW_REST, PEEK_REST, talkHeight } from "@/data/garyFit";
import { lasts, type Shot } from "@/data/garyShot";
import { FACES } from "@/data/garyStick";
import type { Spoken } from "@/hooks/useGary";
import { useGaryTaps } from "@/hooks/useGaryTaps";
import { useTurns } from "@/hooks/useTurns";
import { type GaryMood } from "./Gary";
import GaryStage, { otherSide, SNEAK_MS, WALK_MS, type GarySide } from "./GaryStage";

/** Con estos segundos por delante le entra el pánico. */
const PANIC_AT = 10;
/** Lo que asoma callado: solo hasta el bigote, sin la boca. Así se le ve casi siempre. */
const REST = PEEK_REST;
/** A veces se agacha más, hasta los ojos. */
const LOW = LOW_REST;
/**
 * Callado, sigue la partida con la mirada: las pistas de arriba, las letras de abajo, se estira a mirar mejor (o se queda
 * pensando, con la mano en la barbilla, o señala con el dedo) y te mira a ti. Muy de vez en cuando se esconde del todo un momento.
 * Cuando el jugador escribe lo acompaña de cerca: mira la tecla y luego la casilla donde cayó la letra.
 */
const LOOKS: readonly { mood: GaryMood; rest: number; ms: number; next: number }[] = [
  { mood: "lookUp", rest: REST, ms: 3000, next: 1 },
  { mood: "lookDown", rest: REST, ms: 2000, next: 2 },
  { mood: "lookUp", rest: 0.94, ms: 2400, next: 3 },
  { mood: "idle", rest: 0.94, ms: 1900, next: 0 },
  { mood: "lookDown", rest: REST, ms: 420, next: 5 },
  { mood: "lookLeft", rest: REST, ms: 1700, next: 0 },
  { mood: "wink", rest: REST, ms: 750, next: 0 },
  { mood: "think", rest: 0.96, ms: 3400, next: 3 },
  { mood: "pointUp", rest: 0.96, ms: 2100, next: 3 },
  { mood: "pointDown", rest: 0.96, ms: 2100, next: 2 },
  { mood: "idle", rest: 0, ms: 1600, next: 6 },
  { mood: "lookLeft", rest: REST, ms: WALK_MS, next: 0 },
  { mood: "idle", rest: 0, ms: SNEAK_MS, next: 3 },
  { mood: "hat", rest: 0.96, ms: 1900, next: 0 },
  { mood: "twirl", rest: 0.92, ms: 2000, next: 0 },
  { mood: "nervous", rest: 0.86, ms: 2200, next: 0 },
  { mood: "lookUp", rest: LOW, ms: 2600, next: 0 },
];
/** La mirada cuando el jugador acaba de escribir; desde esta, está pendiente de lo que escribe. */
const TYPING = 4;
/** De vez en cuando, tras mirarte, te guiña un ojo, se levanta el sombrero o se retuerce el bigote. */
const YOU = 3;
const WINK = 6;
/** Tras mirar las letras, a menudo lo piensa o las señala; tras estirarse a ver las pistas, a veces las señala. */
const LETTERS = 1;
const CLUES = 2;
const THINK = 7;
const POINT_UP = 8;
const POINT_DOWN = 9;
/** Escondido del todo: ni se le ve ni se le puede tocar. Vuelve guiñando un ojo, o antes si tiene algo que decir. */
const AWAY = 10;
/** Además de lo suyo, hasta esto más: nunca se sabe cuándo vuelve. */
const AWAY_EXTRA_MS = 1400;
/** A veces vuelve a salir por el otro lado. */
const AWAY_SWAP = 0.5;
/** Se va andando al otro lado. */
const WALK = 11;
/** Se agacha y, al momento, asoma por el otro lado. */
const SNEAK = 12;
const HAT = 13;
const TWIRL = 14;
/** Con poco tiempo, antes del pánico, se come las uñas. */
const NERVOUS = 15;
const NERVOUS_AT = 22;
/** Agachado, mirando las pistas solo con los ojos. */
const DUCK = 16;
const NERVOUS_CHANCE = 0.4;
const isHidden = (look: number) => look === AWAY || look === SNEAK;
/** Lo que puede hacer tras cada mirada, y con qué frecuencia; si no toca nada, la siguiente. */
const WHIMS: Partial<Record<number, readonly (readonly [look: number, chance: number])[]>> = {
  [YOU]: [[WINK, 0.15], [HAT, 0.12], [TWIRL, 0.15], [AWAY, 0.05], [DUCK, 0.2], [WALK, 0.15], [SNEAK, 0.15]],
  [LETTERS]: [[THINK, 0.35], [POINT_DOWN, 0.3]],
  [CLUES]: [[POINT_UP, 0.35], [DUCK, 0.15]],
};
/** La mirada que sigue a esta; `left`: los segundos que quedan. */
const after = (look: number, left: number) => {
  if (look !== NERVOUS && !isHidden(look) && left <= NERVOUS_AT && Math.random() < NERVOUS_CHANCE) return NERVOUS;
  let dice = Math.random();
  for (const [whim, chance] of WHIMS[look] ?? []) {
    if (dice < chance) return (whim === WALK || whim === SNEAK) && !mayMove() ? LOOKS[look].next : whim;
    dice -= chance;
  }
  return LOOKS[look].next;
};

/** Lo que hace ante algo de la partida: con `line` lo dice; sin ella, es solo un gesto. `stale`: era del nivel anterior. */
export type GaryCue = { id: number; mood: GaryMood; line?: string; stale?: boolean; /** Puede esperar a que termine de lanzar la pista. */ patient?: boolean };
/** Lo que dura un gesto. */
const GESTURE_MS = 1500;
/** Lo mínimo que dura una mirada, y un susto con su grito. */
const LOOK_MS = 450;
const PANIC_MS = 1100;
/** Lo que espera su turno más que esto ya no viene a cuento. */
const LATE_MS = 1200;
const PATIENCE_MS = 3000;
/** Lo que lo separa del canto. */
export const ROOM_INSET = 12;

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
  /** Lo que hace cuando lo tocan. */
  react: (kind: GaryReaction) => Spoken;
  /** La pista que está lanzando: va por delante de lo que esté haciendo, porque el jugador la acaba de pagar. */
  shot: Shot | null;
  /** Desde qué lado puede lanzar; null si ahora no puede (va andando, está mareado o hay algo encima). */
  onReady: (side: GarySide | null) => void;
  /** Las letras puestas: al cambiar, mira cómo se escribe. */
  typed: string;
  /** Cuándo empezó y cuánto dura el nivel (ms); null si el reloj no corre. */
  clock: { from: number; total: number } | null;
};

/**
 * Gary en la partida, un compañero más: siempre asomado, casi siempre hasta el bigote, por detrás de las casillas, siguiendo con la mirada las
 * pistas y lo que se escribe. Casi siempre calla: observa y reacciona con gestos a cómo se juega, y cada uno lo termina antes de
 * empezar otro. De vez en cuando dice algo; se asusta en los últimos segundos y salta al acertar. Reacciona si lo tocan.
 */
export default function GaryRoom({ size, cue, timeLeft, playing, covered, solved, onTalk, clock, react, typed, shot, onReady }: Props) {
  /** Lo que está haciendo ahora. */
  const [acting, setActing] = useState<GaryCue | null>(null);
  /** Lo siguiente, si llegó mientras hacía otra cosa: solo lo último. */
  const waiting = useRef<{ cue: GaryCue; at: number } | null>(null);
  const [look, setLook] = useState(0);
  const [side, setSide] = useState<GarySide>("right");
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
    // Escondido, no sale porque se escriba.
    const timer = setTimeout(() => setLook((now) => (last.from !== from ? 0 : isHidden(now) ? now : TYPING)), 0);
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
  /** La última que ya terminó de lanzar. */
  const [thrown, setThrown] = useState(0);
  /** Con el palo cambia de cara según le va. */
  const [face, setFace] = useState<{ id: number; mood: GaryMood } | null>(null);
  // Si aciertan a medio golpe, lo deja y lo celebra.
  const throwing = shot !== null && shot.id !== thrown && !(solved && shot.gag);
  useEffect(() => {
    if (!shot) return;
    const { id, gag } = shot;
    const timers = [
      setTimeout(() => setThrown(id), lasts(shot)),
      ...(gag ? FACES[gag] : []).map(([at, mood]) => setTimeout(() => setFace({ id, mood }), at)),
    ];
    return () => timers.forEach(clearTimeout);
  }, [shot]);
  const free = acting === null && !taps.mood && !throwing;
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
    if (Date.now() - next.at < (next.cue.patient ? PATIENCE_MS : LATE_MS)) setTimeout(() => setActing(next.cue), 0);
  }, [free, cue]);
  useEffect(() => {
    if (!acting) return;
    const timer = setTimeout(() => setActing(null), acting.line ? readingTime(acting.line) : GESTURE_MS);
    return () => clearTimeout(timer);
  }, [acting]);

  const active = playing && !covered;
  const busy = active && !taps.mood && acting !== null && !cue?.stale;
  const watching = look === TYPING || look === TYPING + 1;
  // Hasta con el pánico se fija en lo que se escribe.
  const panic = active && !watching && timeLeft > 0 && timeLeft <= PANIC_AT;
  const quiet = active && !busy && !panic && !taps.mood && !throwing;
  const away = isHidden(look);
  const follow = useEffectEvent((from: number) => after(from, timeLeft));
  /** Cada letra alarga la mirada a lo que se escribe, pero no el escondite. */
  const following = away ? "" : typed;
  useEffect(() => {
    // Si algo lo hizo salir de su escondite, o lo interrumpió de camino, después sigue donde esté.
    if (!quiet && !away && look !== WALK) return;
    const timer = setTimeout(() => {
      if (!quiet) return setLook(0);
      const next = follow(look);
      setLook(next);
      if (next === WALK || look === SNEAK || (look === AWAY && mayMove() && Math.random() < AWAY_SWAP)) {
        setSide(otherSide);
        hasMoved();
      }
    }, !quiet ? 0 : LOOKS[look].ms + (look === AWAY ? Math.random() * AWAY_EXTRA_MS : 0));
    return () => clearTimeout(timer);
  }, [quiet, look, away, following]);

  const mood: GaryMood = taps.mood ? taps.mood : solved ? "cheer" : busy ? acting.mood : panic ? "panic" : LOOKS[look].mood;
  const up = solved || busy || panic || !!taps.mood;
  const rest = up ? 1 : LOOKS[look].rest;
  const line = taps.mood ? taps.line : busy ? acting.line : undefined;
  const walking = !up && look === WALK;
  const ms = walking ? WALK_MS : busy && !line ? GESTURE_MS : mood === "panic" ? PANIC_MS : LOOK_MS;
  // Al ganar, o con algo encima, no hay nada que terminar.
  const now = useTurns({ mood, rest, line, side, walking }, `${mood} ${rest} ${side} ${walking} ${line ?? ""}`, ms, solved || !active);
  const ready = active && !now.walking && !taps.hiding && taps.mood !== "dizzy" ? now.side : null;
  useEffect(() => {
    onReady(ready);
    return () => onReady(null);
  }, [ready, onReady]);
  // Mientras lanza, lo que estaba diciendo se queda en su nube.
  const pose = throwing && shot ? { ...now, mood: face?.id === shot.id ? face.mood : shot.kind, rest: 1 } : now;
  // En pantallas bajas el globo se pega a las casillas, para no tapar las pistas.
  const short = size <= 80;
  return (
    <GaryStage
      size={size} side={now.side} walking={now.walking} inset={ROOM_INSET} throws={shot?.id} textSize={short ? 13 : 14}
      talkStyle={[short ? styles.low : styles.talk, { minHeight: talkHeight(size) }]} bubbleStyle={short && styles.slim}
      mood={pose.mood} line={now.line} out={taps.hiding || pose.rest === 0} rest={pose.rest} tap={taps.tap} onTouch={taps.touch} mute={covered}
    />
  );
}

const styles = StyleSheet.create({
  talk: { paddingBottom: 10 },
  low: { paddingBottom: 1 },
  slim: { paddingVertical: 7 },
});
