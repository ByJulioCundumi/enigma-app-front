import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation, Easing, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, ZoomIn,
} from "react-native-reanimated";

import { hushVoice, playEffect, type Effect } from "@/services/sound";
import { useAppSelector } from "@/store/store";
import Txt from "./Txt";
import { colors } from "./theme";

/** Los dibuja el mismo código de los videos (scripts/marca/gary.mjs): boca cerrada y boca abierta. */
const POSES = {
  idle: [require("@/assets/images/gary/idle.webp"), require("@/assets/images/gary/blink.webp")],
  wink: [require("@/assets/images/gary/wink.webp"), require("@/assets/images/gary/blink.webp")],
  nap: [require("@/assets/images/gary/blink.webp"), require("@/assets/images/gary/blink.webp")],
  think: [require("@/assets/images/gary/think.webp"), require("@/assets/images/gary/thinkBlink.webp")],
  lookUp: [require("@/assets/images/gary/lookUp.webp"), require("@/assets/images/gary/lookUpBlink.webp")],
  lookDown: [require("@/assets/images/gary/lookDown.webp"), require("@/assets/images/gary/lookDownBlink.webp")],
  lookLeft: [require("@/assets/images/gary/lookLeft.webp"), require("@/assets/images/gary/lookLeftBlink.webp")],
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
};
export type GaryMood = keyof typeof POSES;

/** Callado, mirando a un sitio u otro: parpadea. */
const QUIET = ["wink", "nap", "think", "idle", "lookUp", "lookDown", "lookLeft"] as const;
type QuietMood = (typeof QUIET)[number];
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
} as const;
/** Lo que tarda en quedarse quieto antes de otro gesto, y en arrancar con él. */
const SETTLE_MS = 140;
/** Asustado, vuelve a gritar cada tanto. */
const PANIC_EVERY_MS = 3600;
/** Cómo se mueve en cada gesto: lo que dura media vuelta. */
const PACE: Record<Exclude<GaryMood, Exclude<QuietMood, "idle">>, number> = { idle: 1100, talk: 1100, read: 1100, sad: 1100, wave: 1100, cheer: 190, panic: 45, laugh: 85, wow: 1100, angry: 60, dizzy: 420 };
const BLINK_EVERY_MS = 3200;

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
  /** Hay algo encima de él: no suena. */
  mute?: boolean;
};

/** Lo demás se monta cuando la pantalla ya está puesta. */
const LOAD_MS = 500;
const ALL = Object.keys(POSES) as GaryMood[];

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
export default function Gary({ size, mood: wanted, line, wait = 0, tap = 0, mute }: Props) {
  /** El gesto de ahora: va detrás del que se le pide, porque antes termina el movimiento del anterior. */
  const [mood, setMood] = useState(wanted);
  const [second, setSecond] = useState(false);
  const move = useSharedValue(0);
  /** Cuánto se nota el movimiento, de 0 (quieto) a 1: baja antes de cambiar de gesto y sube después. */
  const force = useSharedValue(1);
  const motion = isQuiet(mood) ? "idle" : mood;
  const squash = useSharedValue(0);

  const play = useEffectEvent(useGarySound(mute));
  const speaks = mood === wanted && (line !== undefined || mood === "panic");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let speaking = false;
    /** Un parpadeo corto de vez en cuando. */
    const blink = (closed: boolean) => {
      setSecond(closed);
      timer = setTimeout(blink, closed ? 130 : BLINK_EVERY_MS, !closed);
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
    if (isQuiet(mood)) timer = setTimeout(blink, BLINK_EVERY_MS / 2, true);
    else if (speaks) timer = setTimeout(speak, wait, 0);
    return () => {
      clearTimeout(timer);
      setSecond(false);
      // Si cambia de gesto a media frase, la voz se corta con la boca.
      if (speaking && !isQuiet(mood)) hushVoice(VOICES[mood].sound);
    };
  }, [mood, line, speaks, wait]);

  useEffect(() => {
    if (wanted === mood) {
      force.set(withTiming(1, { duration: SETTLE_MS }));
      return;
    }
    // De una mirada a otra no hay movimiento que terminar.
    const still = isQuiet(wanted) && isQuiet(mood);
    if (!still) force.set(withTiming(0, { duration: SETTLE_MS, easing: Easing.out(Easing.quad) }));
    const timer = setTimeout(() => setMood(wanted), still ? 0 : SETTLE_MS);
    return () => clearTimeout(timer);
  }, [wanted, mood, force]);

  useEffect(() => {
    if (tap) squash.set(withSequence(withTiming(1, { duration: 70 }), withSpring(0, { mass: 1, damping: 7, stiffness: 260 })));
  }, [tap, squash]);

  useEffect(() => {
    move.set(0);
    move.set(withRepeat(withTiming(1, { duration: PACE[motion], easing: motion === "cheer" ? Easing.out(Easing.quad) : Easing.inOut(Easing.quad) }), -1, true));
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
  const drawn = loaded ? ALL : [mood];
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

/** Desde aquí está fuera del todo. */
const FULL = 0.9;

type PeekProps = Props & {
  out?: boolean;
  rest?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  /** Lo tocan con el dedo; escondido no se puede. */
  onTouch?: () => void;
};

/**
 * Gary asomándose por detrás de un borde: sube con un rebote y, con `out`, vuelve a esconderse. Se coloca con el borde de
 * abajo donde está lo que lo tapa. `rest`: cuánto asoma, de 0 a 1.
 */
export function GaryPeek({ out = false, rest = 1, delay = 0, style, onTouch, ...gary }: PeekProps) {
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
  // Lo que se pasa al rebotar no lo despega del borde: el dibujo se estira un poco en vez de subir.
  const rise = useAnimatedStyle(() => {
    const u = up.get();
    return { transform: [{ translateY: (1 - Math.min(1, u)) * size * 1.05 }, { scaleY: Math.max(1, u) }] };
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

/** Lo que dice, en un globo blanco con el pico hacia él. */
export function GaryBubble({ text, side, size = 15, delay = 0, style }: { text: string; side: "left" | "right"; size?: number; delay?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View
      key={text} entering={ZoomIn.delay(delay).springify().mass(1).damping(15).stiffness(220)} exiting={FadeOut.duration(140)}
      style={[styles.bubble, style]} pointerEvents="none" accessible accessibilityLiveRegion="polite" accessibilityLabel={`Gary: ${text}`}
    >
      <View style={[styles.tail, side === "right" ? { right: -5 } : { left: -5 }]} />
      <Txt style={[styles.text, { fontSize: size, lineHeight: size * 1.25 }]} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.75}>
        {text}
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: "hidden", justifyContent: "flex-end" },
  pose: { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" },
  off: { opacity: 0 },
  bubble: { borderRadius: 15, paddingVertical: 5, paddingHorizontal: 12, backgroundColor: "#ffffff", boxShadow: "0 3px 10px #04103355" },
  tail: {
    position: "absolute", top: "50%", width: 13, height: 13, marginTop: -6.5, borderRadius: 3, backgroundColor: "#ffffff",
    transform: [{ rotate: "45deg" }],
  },
  text: { color: colors.navy, fontWeight: "900", textAlign: "center" },
});
