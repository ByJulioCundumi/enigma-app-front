import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation, Easing, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, ZoomIn,
} from "react-native-reanimated";
import { Path } from "react-native-svg";

import { LAUNCH_MS } from "@/data/garyShot";
import { hushVoice, playEffect, type Effect } from "@/services/sound";
import { useAppSelector } from "@/store/store";
import Txt from "./Txt";
import { cloudPath, puffPath } from "./cloud";
import Svg from "./SharpSvg";
import { colors } from "./theme";

/** Los dibuja el mismo código de los videos (scripts/marca/gary.mjs): boca cerrada y boca abierta. */
const POSES = {
  idle: [require("@/assets/images/gary/idle.webp"), require("@/assets/images/gary/blink.webp")],
  wink: [require("@/assets/images/gary/wink.webp"), require("@/assets/images/gary/blink.webp")],
  nap: [require("@/assets/images/gary/doze.webp"), require("@/assets/images/gary/dozeMore.webp")],
  think: [require("@/assets/images/gary/think.webp"), require("@/assets/images/gary/thinkBlink.webp")],
  lookUp: [require("@/assets/images/gary/lookUp.webp"), require("@/assets/images/gary/lookUpBlink.webp")],
  lookDown: [require("@/assets/images/gary/lookDown.webp"), require("@/assets/images/gary/lookDownBlink.webp")],
  lookLeft: [require("@/assets/images/gary/lookLeft.webp"), require("@/assets/images/gary/lookLeftBlink.webp")],
  pointUp: [require("@/assets/images/gary/pointUp.webp"), require("@/assets/images/gary/pointUpMore.webp")],
  pointDown: [require("@/assets/images/gary/pointDown.webp"), require("@/assets/images/gary/pointDownMore.webp")],
  read: [require("@/assets/images/gary/read.webp"), require("@/assets/images/gary/readOpen.webp")],
  talk: [require("@/assets/images/gary/talk.webp"), require("@/assets/images/gary/talkOpen.webp")],
  panic: [require("@/assets/images/gary/panic.webp"), require("@/assets/images/gary/panicOpen.webp")],
  cheer: [require("@/assets/images/gary/cheer.webp"), require("@/assets/images/gary/cheerOpen.webp")],
  sad: [require("@/assets/images/gary/sad.webp"), require("@/assets/images/gary/sadOpen.webp")],
  wave: [require("@/assets/images/gary/wave.webp"), require("@/assets/images/gary/waveOpen.webp")],
  laugh: [require("@/assets/images/gary/laugh.webp"), require("@/assets/images/gary/laughOpen.webp")],
  wow: [require("@/assets/images/gary/wow.webp"), require("@/assets/images/gary/wowOpen.webp")],
  angry: [require("@/assets/images/gary/angry.webp"), require("@/assets/images/gary/angryOpen.webp")],
  dizzy: [require("@/assets/images/gary/dizzy.webp"), require("@/assets/images/gary/dizzyOpen.webp")],
  proud: [require("@/assets/images/gary/proud.webp"), require("@/assets/images/gary/proudOpen.webp")],
  cool: [require("@/assets/images/gary/cool.webp"), require("@/assets/images/gary/coolOpen.webp")],
  love: [require("@/assets/images/gary/love.webp"), require("@/assets/images/gary/loveOpen.webp")],
  sing: [require("@/assets/images/gary/sing.webp"), require("@/assets/images/gary/singOpen.webp")],
  yawn: [require("@/assets/images/gary/yawn.webp"), require("@/assets/images/gary/yawnOpen.webp")],
  idea: [require("@/assets/images/gary/idea.webp"), require("@/assets/images/gary/ideaOpen.webp")],
  shrug: [require("@/assets/images/gary/shrug.webp"), require("@/assets/images/gary/shrugOpen.webp")],
  facepalm: [require("@/assets/images/gary/facepalm.webp"), require("@/assets/images/gary/facepalmOpen.webp")],
  whisper: [require("@/assets/images/gary/whisper.webp"), require("@/assets/images/gary/whisperOpen.webp")],
  cry: [require("@/assets/images/gary/cry.webp"), require("@/assets/images/gary/cryOpen.webp")],
  clap: [require("@/assets/images/gary/clap.webp"), require("@/assets/images/gary/clapMore.webp")],
  hat: [require("@/assets/images/gary/hat.webp"), require("@/assets/images/gary/hatMore.webp")],
  twirl: [require("@/assets/images/gary/twirl.webp"), require("@/assets/images/gary/twirlMore.webp")],
  nervous: [require("@/assets/images/gary/nervous.webp"), require("@/assets/images/gary/nervousMore.webp")],
  toss: [require("@/assets/images/gary/toss.webp"), require("@/assets/images/gary/tossMore.webp")],
  sling: [require("@/assets/images/gary/sling.webp"), require("@/assets/images/gary/slingMore.webp")],
  // Con el palo: apunta, hace fuerza, vibra, mira caer el trozo, ve estrellas, se queda a cuadros al fallar y queda contento.
  whack: [require("@/assets/images/gary/whack.webp"), require("@/assets/images/gary/whack.webp")],
  strain: [require("@/assets/images/gary/strain.webp"), require("@/assets/images/gary/strainMore.webp")],
  shaken: [require("@/assets/images/gary/shaken.webp"), require("@/assets/images/gary/shakenMore.webp")],
  snapped: [require("@/assets/images/gary/snapped.webp"), require("@/assets/images/gary/snapped.webp")],
  bonked: [require("@/assets/images/gary/bonked.webp"), require("@/assets/images/gary/bonkedMore.webp")],
  missed: [require("@/assets/images/gary/missed.webp"), require("@/assets/images/gary/missedMore.webp")],
  whacked: [require("@/assets/images/gary/whackMore.webp"), require("@/assets/images/gary/whackMore.webp")],
  // Callado en el inicio.
  lookRight: [require("@/assets/images/gary/lookRight.webp"), require("@/assets/images/gary/lookRightBlink.webp")],
  glance: [require("@/assets/images/gary/glance.webp"), require("@/assets/images/gary/glanceMore.webp")],
  amazed: [require("@/assets/images/gary/amazed.webp"), require("@/assets/images/gary/amazedBlink.webp")],
  grin: [require("@/assets/images/gary/grin.webp"), require("@/assets/images/gary/grinMore.webp")],
  groove: [require("@/assets/images/gary/groove.webp"), require("@/assets/images/gary/grooveMore.webp")],
  dance: [require("@/assets/images/gary/dance.webp"), require("@/assets/images/gary/danceMore.webp")],
  inspect: [require("@/assets/images/gary/inspect.webp"), require("@/assets/images/gary/inspectMore.webp")],
  scratch: [require("@/assets/images/gary/scratch.webp"), require("@/assets/images/gary/scratchMore.webp")],
  drum: [require("@/assets/images/gary/drum.webp"), require("@/assets/images/gary/drumMore.webp")],
  stretch: [require("@/assets/images/gary/stretch.webp"), require("@/assets/images/gary/stretchMore.webp")],
  shades: [require("@/assets/images/gary/shades.webp"), require("@/assets/images/gary/shadesMore.webp")],
  adore: [require("@/assets/images/gary/adore.webp"), require("@/assets/images/gary/adoreMore.webp")],
  spark: [require("@/assets/images/gary/spark.webp"), require("@/assets/images/gary/sparkMore.webp")],
  peekaboo: [require("@/assets/images/gary/peekaboo.webp"), require("@/assets/images/gary/peekabooMore.webp")],
  phew: [require("@/assets/images/gary/phew.webp"), require("@/assets/images/gary/phewMore.webp")],
};
export type GaryMood = keyof typeof POSES;

/** Callado, mirando a un sitio u otro: parpadea. Con las manos ocupadas (señala, aplaude, saluda con el sombrero…), las mueve. */
const QUIET = ["wink", "nap", "think", "idle", "lookUp", "lookDown", "lookLeft", "pointUp", "pointDown", "clap", "hat", "twirl", "nervous", "toss", "sling", "whack", "strain", "shaken", "snapped", "bonked", "missed", "whacked",
  "lookRight", "glance", "amazed", "grin", "groove", "dance", "inspect", "scratch", "drum", "stretch", "shades", "adore", "spark", "peekaboo", "phew",
] as const;
type QuietMood = (typeof QUIET)[number];
/** Los gestos con los que puede hablar. */
export type SpokenMood = Exclude<GaryMood, QuietMood>;
const isQuiet = (mood: GaryMood): mood is QuietMood => (QUIET as readonly GaryMood[]).includes(mood);

/** Su voz en cada gesto: las sílabas y lo que dura cada una, las mismas que en el sonido (scripts/marca/melodia.py). */
const VOICES = {
  read: { sound: "garyRead", syllables: 14, ms: 130 },
  talk: { sound: "garyTalk", syllables: 8, ms: 130 },
  cheer: { sound: "garyCheer", syllables: 8, ms: 120 },
  sad: { sound: "garySad", syllables: 6, ms: 180 },
  panic: { sound: "garyPanic", syllables: 8, ms: 100 },
  wave: { sound: "garyHello", syllables: 7, ms: 130 },
  laugh: { sound: "garyLaugh", syllables: 8, ms: 110 },
  wow: { sound: "garyWow", syllables: 3, ms: 170 },
  angry: { sound: "garyAngry", syllables: 6, ms: 130 },
  dizzy: { sound: "garyDizzy", syllables: 7, ms: 170 },
  proud: { sound: "garyTalk", syllables: 8, ms: 130 },
  cool: { sound: "garyTalk", syllables: 8, ms: 130 },
  shrug: { sound: "garyTalk", syllables: 8, ms: 130 },
  love: { sound: "garyHello", syllables: 7, ms: 130 },
  idea: { sound: "garyCheer", syllables: 8, ms: 120 },
  facepalm: { sound: "garySad", syllables: 6, ms: 180 },
  cry: { sound: "garySad", syllables: 6, ms: 180 },
  sing: { sound: "garySing", syllables: 9, ms: 200 },
  yawn: { sound: "garyYawn", syllables: 6, ms: 240 },
  whisper: { sound: "garyWhisper", syllables: 10, ms: 110 },
} as const;
/** Lo que tarda en quedarse quieto antes de otro gesto, y en arrancar con él. */
const SETTLE_MS = 140;
/** Asustado, vuelve a gritar cada tanto. */
const PANIC_EVERY_MS = 3600;
/** Cómo se mueve en cada gesto: lo que dura media vuelta. En los demás, solo respira. */
const PACE: Partial<Record<GaryMood, number>> = {
  cheer: 190, panic: 45, laugh: 85, angry: 60, dizzy: 420, idea: 190, clap: 170, nervous: 50, cry: 80, sing: 400, love: 620, yawn: 1500, groove: 520, dance: 340, adore: 620, strain: 45, shaken: 38, bonked: 300,
};
const BREATH_MS = 1100;
const BLINK_EVERY_MS = 3200;
const BLINK_MS = 130;
/** Callado con las manos ocupadas: lo que tardan en ir, y en volver. */
const HANDS_MS: Partial<Record<GaryMood, number>> = { pointUp: 260, pointDown: 260, clap: 170, hat: 620, twirl: 240, nervous: 300, strain: 60, shaken: 60, bonked: 130, missed: 260,
  nap: 1100, glance: 800, grin: 460, groove: 520, dance: 340, inspect: 900, scratch: 170, drum: 200, stretch: 900, shades: 650, adore: 620, spark: 560, peekaboo: 850, phew: 430,
};

/** Lanza una vez y se queda así: no va y viene. */
const ONCE: readonly GaryMood[] = ["toss", "sling"];
/** Con el palo, de una cara a otra cambia al instante: van con los golpes. */
const STICK: readonly GaryMood[] = ["whack", "strain", "shaken", "snapped", "bonked", "missed", "whacked"];
/** Lo que lleva preparándose cuando ya se le ve con el gesto puesto. */
const AIM_MS = LAUNCH_MS - SETTLE_MS;

type Props = {
  /** Alto y ancho del dibujo: un busto con las manos en el borde de abajo. */
  size: number;
  mood: GaryMood;
  /** Lo que dice: al cambiar, vuelve a hablar. Sin valor, está callado (salvo asustado, que grita solo). */
  line?: string;
  /** Lo que espera antes de hablar, en ms. */
  wait?: number;
  /** Cuántas veces lo han tocado: con cada una da un respingo. */
  tap?: number;
  /** Cuántas ha lanzado: con cada una se prepara otra vez. */
  throws?: number;
  /** Hay algo encima de él: no suena. */
  mute?: boolean;
  /** Está en el inicio: tiene sus propios gestos callados. */
  home?: boolean;
};

/** Lo demás se monta cuando la pantalla ya está puesta. */
const LOAD_MS = 500;
const ALL = Object.keys(POSES) as GaryMood[];
/** Los que solo salen en el inicio o solo fuera de él: en el otro sitio no se cargan, para no gastar memoria. */
const HOME_ONLY: readonly GaryMood[] = ["nap", "lookRight", "glance", "amazed", "grin", "groove", "dance", "inspect", "scratch", "drum", "stretch", "shades", "adore", "spark", "peekaboo", "phew"];
const NOT_HOME: readonly GaryMood[] = ["nervous", ...ONCE, ...STICK];

/** Sus sonidos callan mientras sale un anuncio, y con `mute`. */
const useGarySound = (mute = false) => {
  const adShowing = useAppSelector((s) => s.ui.adShowing || s.ui.houseAd !== null);
  return (sound: Effect) => {
    if (!adShowing && !mute) playEffect(sound);
  };
};

/**
 * Gary, el de los videos. Respira y parpadea; contento, salta; con prisa, tiembla. La boca y la voz salen de aquí, sílaba a
 * sílaba: nunca mueve la boca en silencio.
 */
export default function Gary({ size, mood: wanted, line, wait = 0, tap = 0, throws = 0, mute, home = false }: Props) {
  /** El gesto de ahora: va detrás del que se le pide, porque antes termina el movimiento del anterior. */
  const [mood, setMood] = useState(wanted);
  const [second, setSecond] = useState(false);
  const move = useSharedValue(0);
  /** Cuánto se nota el movimiento, de 0 (quieto) a 1: baja antes de cambiar de gesto y sube después. */
  const force = useSharedValue(1);
  /** Los gestos que solo respiran comparten el movimiento: de uno a otro no se corta. */
  const motion = PACE[mood] ? mood : "idle";
  const squash = useSharedValue(0);

  const play = useEffectEvent(useGarySound(mute));
  const speaks = mood === wanted && (line !== undefined || mood === "panic");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let speaking = false;
    const hands = HANDS_MS[mood];
    /** Un parpadeo corto de vez en cuando; con las manos ocupadas, van y vienen. */
    const blink = (closed: boolean) => {
      setSecond(closed);
      timer = setTimeout(blink, hands ? hands : closed ? BLINK_MS : BLINK_EVERY_MS, !closed);
    };
    /** Media sílaba con la boca abierta y media cerrada. */
    const speak = (half: number) => {
      if (isQuiet(mood)) return;
      const { sound, syllables, ms } = VOICES[mood];
      if (half === 0) play(sound);
      const over = half >= syllables * 2;
      speaking = !over;
      setSecond(!over && half % 2 === 0);
      if (!over) timer = setTimeout(speak, ms / 2, half + 1);
      else if (mood === "panic") timer = setTimeout(speak, PANIC_EVERY_MS, 0);
    };
    if (ONCE.includes(mood)) timer = setTimeout(setSecond, AIM_MS, true);
    else if (isQuiet(mood)) timer = setTimeout(blink, hands ?? BLINK_EVERY_MS / 2, true);
    else if (speaks) timer = setTimeout(speak, wait, 0);
    return () => {
      clearTimeout(timer);
      setSecond(false);
      // Si cambia de gesto a media frase, la voz se corta con la boca.
      if (speaking && !isQuiet(mood)) hushVoice(VOICES[mood].sound);
    };
  }, [mood, line, speaks, wait, throws]);

  useEffect(() => {
    if (wanted === mood) {
      force.set(withTiming(1, { duration: SETTLE_MS }));
      return;
    }
    // De una mirada a otra no hay movimiento que terminar.
    const still = isQuiet(wanted) && isQuiet(mood) && (!PACE[mood] || (STICK.includes(wanted) && STICK.includes(mood)));
    if (!still) force.set(withTiming(0, { duration: SETTLE_MS, easing: Easing.out(Easing.quad) }));
    const timer = setTimeout(() => setMood(wanted), still ? 0 : SETTLE_MS);
    return () => clearTimeout(timer);
  }, [wanted, mood, force]);

  useEffect(() => {
    if (tap) squash.set(withSequence(withTiming(1, { duration: 70 }), withSpring(0, { mass: 1, damping: 7, stiffness: 260 })));
  }, [tap, squash]);
  // El trozo del palo, en el sombrero.
  useEffect(() => {
    if (mood === "bonked") squash.set(withSequence(withTiming(2, { duration: 60 }), withSpring(0, { mass: 1, damping: 6, stiffness: 240 })));
  }, [mood, squash]);

  useEffect(() => {
    move.set(0);
    move.set(withRepeat(withTiming(1, { duration: PACE[motion] ?? BREATH_MS, easing: motion === "cheer" || motion === "idea" ? Easing.out(Easing.quad) : Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(move);
  }, [motion, move]);
  const style = useAnimatedStyle(() => {
    const m = move.get();
    // El respingo: se aplasta y rebota. Aplastado es más ancho.
    const s = squash.get();
    const k = force.get();
    let x = 0, y = 0, turn = 0, tall = 1 - m * 0.018;
    if (mood === "cheer") [y, tall] = [-m * 0.07, 0.96 + m * 0.05];
    else if (mood === "panic") x = (m - 0.5) * 0.025;
    else if (mood === "laugh") [y, tall] = [-m * 0.03, 0.97 + m * 0.03];
    else if (mood === "angry") x = (m - 0.5) * 0.02;
    else if (mood === "dizzy") turn = (m - 0.5) * 14;
    else if (mood === "idea") [y, tall] = [-m * 0.04, 0.98 + m * 0.03];
    else if (mood === "clap") [y, tall] = [-m * 0.02, 0.98 + m * 0.02];
    else if (mood === "nervous") x = (m - 0.5) * 0.012;
    else if (mood === "cry") x = (m - 0.5) * 0.012;
    else if (mood === "sing") [turn, y] = [(m - 0.5) * 9, -Math.abs(m - 0.5) * 0.03];
    else if (mood === "love" || mood === "adore") turn = (m - 0.5) * 5;
    else if (mood === "groove") [turn, y] = [(m - 0.5) * 6, -Math.abs(m - 0.5) * 0.03];
    else if (mood === "dance") [turn, y] = [(m - 0.5) * 8, -Math.abs(m - 0.5) * 0.06];
    else if (mood === "strain") x = (m - 0.5) * 0.03;
    else if (mood === "shaken") [x, turn] = [(m - 0.5) * 0.11, (m - 0.5) * 5];
    else if (mood === "bonked") turn = (m - 0.5) * 16;
    else if (mood === "yawn") tall = 1 + m * 0.04;
    return {
      transform: [
        { translateX: k * x * size }, { translateY: k * y * size }, { rotate: `${k * turn}deg` }, { scaleX: 1 + s * 0.08 },
        { scaleY: (1 + k * (tall - 1)) * (1 - s * 0.16) },
      ],
    };
  });

  // Todos los gestos quedan montados: si cada uno se cargara al llegarle el turno, en Android desaparecería un instante.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), LOAD_MS);
    return () => clearTimeout(timer);
  }, []);
  const drawn = loaded ? ALL.filter((name) => name === mood || !(home ? NOT_HOME : HOME_ONLY).includes(name)) : [mood];
  return (
    <Animated.View style={[{ width: size, height: size, transformOrigin: "bottom" }, style]} pointerEvents="none">
      {drawn.map((name) =>
        POSES[name].map((source, i) => (
          <Image key={`${name}${i}`} source={source} style={[styles.pose, (name !== mood || (i === 1) !== second) && styles.off]} fadeDuration={0} />
        ))
      )}
    </Animated.View>
  );
}

/** Gary quieto, para las imágenes de compartir. */
export function GaryStill({ size, mood, onLoad }: { size: number; mood: GaryMood; onLoad?: () => void }) {
  return <Image source={POSES[mood][isQuiet(mood) ? 0 : 1]} style={{ width: size, height: size }} fadeDuration={0} onLoad={onLoad} />;
}

/** Lo que dura un paso, y cuánto se agacha en cada uno. */
const STEP_MS = 170;
const STEP_DIP = 0.07;
/** Desde aquí está fuera del todo. */
const FULL = 0.9;

type PeekProps = Props & {
  out?: boolean;
  rest?: number;
  delay?: number;
  /** Va andando: sube y baja con cada paso. */
  walking?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Lo tocan con el dedo; escondido no se puede. */
  onTouch?: () => void;
};

/**
 * Gary asomándose por detrás de un borde: sube con un rebote y, con `out`, vuelve a esconderse. Se coloca con el borde de
 * abajo donde está lo que lo tapa. `rest`: cuánto asoma, de 0 a 1.
 */
export function GaryPeek({ out = false, rest = 1, delay = 0, walking = false, style, onTouch, ...gary }: PeekProps) {
  const { size } = gary;
  const up = useSharedValue(0);
  const play = useEffectEvent(useGarySound(gary.mute));
  /** Lo que asomaba. Suena al salir del todo y al esconderse; un movimiento pequeño, no. */
  const level = useRef(0);
  useEffect(() => {
    const target = out ? 0 : rest;
    if (target === level.current) return;
    const rising = target > level.current;
    const heard = level.current === 0 || target === 0 || target >= FULL !== level.current >= FULL;
    const timer = setTimeout(() => {
      level.current = target;
      if (heard) play(rising ? "garyUp" : "garyDown");
    }, rising ? delay : 0);
    return () => clearTimeout(timer);
  }, [out, rest, delay]);
  useEffect(() => {
    up.set(out ? withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) }) : withDelay(delay, withSpring(rest, { mass: 1, damping: 13, stiffness: 190 })));
    return () => cancelAnimation(up);
  }, [out, rest, delay, up]);
  const step = useSharedValue(0);
  useEffect(() => {
    step.set(walking ? withRepeat(withTiming(1, { duration: STEP_MS, easing: Easing.inOut(Easing.quad) }), -1, true) : withTiming(0, { duration: STEP_MS }));
    return () => cancelAnimation(step);
  }, [walking, step]);
  // Lo que se pasa al rebotar no lo despega del borde: el dibujo se estira un poco en vez de subir.
  const rise = useAnimatedStyle(() => {
    const u = up.get();
    return { transform: [{ translateY: ((1 - Math.min(1, u)) * 1.05 + step.get() * STEP_DIP) * size }, { scaleY: Math.max(1, u) }] };
  });
  return (
    <View style={[{ width: size, height: size * 1.14 }, styles.window, style]} pointerEvents={onTouch && !out ? "box-none" : "none"}>
      {/* Se toca solo lo que asoma de él: lo de encima sigue siendo de lo que haya detrás. */}
      <Animated.View style={[{ transformOrigin: "bottom" }, rise]} pointerEvents="box-none">
        <Pressable accessibilityRole="button" accessibilityLabel="Gary" accessible={!!onTouch && !out} disabled={!onTouch || out} onPress={onTouch}>
          {/* Habla cuando ya se le ve la cara. */}
          <Gary {...gary} wait={delay + 200} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Lo que sobresale del globo por cada lado: las burbujas que llevan hasta él y la sombra. */
const SPILL = 20;

/** Lo que dice, en una nube de pensamiento con dos burbujas que llevan hasta él. */
export function GaryBubble({ text, side, size = 15, delay = 0, style }: { text: string; side: "left" | "right"; size?: number; delay?: number; style?: StyleProp<ViewStyle> }) {
  const [box, setBox] = useState<{ width: number; height: number }>();
  const shape = box && cloudPath(box.width, box.height) + puffPath(box.width, box.height, side);
  return (
    <Animated.View
      key={text} entering={ZoomIn.delay(delay).springify().mass(1).damping(15).stiffness(220)} exiting={FadeOut.duration(140)}
      onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      style={[styles.bubble, style]} pointerEvents="none" accessible accessibilityLiveRegion="polite" accessibilityLabel={`Gary: ${text}`}
    >
      {box && (
        <Svg style={styles.cloud} width={box.width + SPILL * 2} height={box.height + SPILL * 2} viewBox={`${-SPILL} ${-SPILL} ${box.width + SPILL * 2} ${box.height + SPILL * 2}`}>
          <Path d={shape} fill="#041033" stroke="#041033" strokeWidth={3} opacity={0.28} transform="translate(0 1.5)" />
          <Path d={shape} fill="#ffffff" />
        </Svg>
      )}
      {/* Sin su nube no se ve: nunca queda el texto suelto encima de las pistas. */}
      <Txt style={[styles.text, { fontSize: size, lineHeight: size * 1.25 }, !box && styles.off]} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.75}>
        {text}
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: "hidden", justifyContent: "flex-end" },
  pose: { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" },
  off: { opacity: 0 },
  bubble: { paddingVertical: 8, paddingHorizontal: 15 },
  cloud: { position: "absolute", left: -SPILL, top: -SPILL },
  text: { color: colors.navy, fontWeight: "900", textAlign: "center" },
});
