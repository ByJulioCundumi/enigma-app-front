import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewInstance } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";

import type { Strike } from "@/data/garyShot";
import { useText } from "@/i18n/useText";
import ClueBack from "./ClueBack";
import Icon from "./Icon";
import Pulse from "./Pulse";
import Txt from "./Txt";
import { colors } from "./theme";

const FLIP_MS = 460;
/** Con el palo: lo que se queda aplastada, lo que pasa en el aire y las medias vueltas que da (impares: acaba de cara). */
const FLAT_MS = 90;
const AIR_MS = 640;
const SPINS = 5;

type Props = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Turno al repartir: se voltean una detrás de otra. */
  turn: number;
  hidden: boolean;
  /** Tocar la pista oculta para voltearla (en la partida). */
  onReveal?: () => void;
  /** Lo que cuesta voltearla. */
  price?: number;
  /** Gary le está dando con el palo: se voltea al recibir el golpe. */
  strike?: Strike;
  /** El golpe se lo lleva otra. */
  jolt?: Strike;
  /** Dónde queda. */
  place?: (view: ViewInstance | null) => void;
  /** El tutorial pide tocarla. */
  glow?: boolean;
  children: ReactNode;
};

/** Una cara de la tarjeta tras `p` medias vueltas: solo se ve la que mira hacia delante, y nunca al revés. */
const face = (p: number, front: boolean) => {
  "worklet";
  const side = Math.round(p);
  const seen = (side % 2 === 1) === front;
  return { opacity: seen ? 1 : 0, transform: [{ perspective: 700 }, { rotateY: `${seen ? (p - side) * 180 : 90}deg` }] };
};

/**
 * Una pista del tablero. Empieza boca abajo y se voltea al empezar el nivel; las ocultas se quedan con el «?» y, en la
 * partida, se balancean de vez en cuando y enseñan lo que cuesta descubrirlas.
 */
export default function ClueCard({ x, y, width, height, turn, hidden, onReveal, price = 0, strike, jolt, place, glow, children }: Props) {
  const t = useText();
  const flip = useSharedValue(0);
  const wiggle = useSharedValue(0);
  /** Con el palo: lo aplastada que está, su vuelo (de 0 a 1) y el respingo por el golpe a otra. */
  const squash = useSharedValue(0);
  const leap = useSharedValue(0);
  const hop = useSharedValue(0);
  const inviting = hidden && onReveal !== undefined;

  // El turno solo cuenta al repartir: una pista pagada se voltea al momento, o al recibir el golpe de Gary.
  const dealt = useRef(false);
  const turnOver = useEffectEvent(() => {
    const first = !dealt.current;
    dealt.current = true;
    if (hidden) return;
    if (first || !strike) return flip.set(withDelay(first ? 120 + turn * 90 : 0, withTiming(1, { duration: FLIP_MS, easing: Easing.inOut(Easing.cubic) })));
    // Un golpe fuerte la aplasta un instante y sale por los aires dando vueltas; con uno flojo, se cae sola.
    const air = strike.strong ? AIR_MS : FLIP_MS;
    const wait = strike.wait + (strike.strong ? FLAT_MS : 0);
    flip.set(withDelay(wait, withTiming(strike.strong ? SPINS : 1, { duration: air, easing: strike.strong ? Easing.out(Easing.quad) : Easing.inOut(Easing.cubic) })));
    if (strike.strong) leap.set(withDelay(wait, withTiming(1, { duration: air, easing: Easing.linear })));
    squash.set(withDelay(strike.wait, withSequence(
      withTiming(strike.strong ? 1 : 0.25, { duration: 45 }), withDelay(FLAT_MS - 45, withTiming(0, { duration: 110 })),
      withDelay(air - 110, withTiming(strike.strong ? 0.6 : 0.3, { duration: 60 })), withSpring(0, { mass: 1, damping: 7, stiffness: 260 }),
    )));
  });
  useEffect(() => turnOver(), [hidden]);

  // El golpe a otra tarjeta hace saltar a esta.
  const jump = useEffectEvent(() => {
    if (jolt?.strong) hop.set(withDelay(jolt.wait + 20 + turn * 25, withSequence(withTiming(1, { duration: 80, easing: Easing.out(Easing.quad) }), withSpring(0, { mass: 1, damping: 8, stiffness: 300 }))));
  });
  useEffect(() => jump(), [jolt?.id]);

  useEffect(() => {
    if (!inviting) return;
    const swing = (to: number) => withTiming(to, { duration: 90, easing: Easing.inOut(Easing.quad) });
    wiggle.set(withDelay(900 + turn * 160, withRepeat(withSequence(swing(1), swing(-1), swing(0.6), swing(0), withDelay(2600, swing(0))), -1)));
    return () => {
      cancelAnimation(wiggle);
      wiggle.set(0);
    };
  }, [inviting, turn, wiggle]);

  // Se levanta un poco al girar. De canto (a la mitad) cambia el dorso por la pista.
  const body = useAnimatedStyle(() => {
    const up = Math.sin(leap.get() * Math.PI), s = squash.get();
    // Con una sola vuelta, el salto es el de siempre.
    const lift = leap.get() > 0 ? 0 : Math.sin(Math.min(1, flip.get()) * Math.PI);
    return {
      zIndex: leap.get() > 0 && leap.get() < 1 ? 2 : 0,
      transform: [
        { translateY: -lift * 10 - up * height * 0.42 - hop.get() * 9 }, { scale: 1 + lift * 0.06 + up * 0.16 },
        { rotate: `${wiggle.get() * 2.2 + up * 13 + hop.get() * (turn % 2 ? 2.5 : -2.5)}deg` }, { scaleX: 1 + s * 0.16 }, { scaleY: 1 - s * 0.42 },
      ],
    };
  });
  const back = useAnimatedStyle(() => face(flip.get(), false));
  const front = useAnimatedStyle(() => face(flip.get(), true));

  return (
    <Animated.View ref={place} style={[styles.card, { left: x, top: y, width, height }, glow && styles.glow, body]}>
      <Animated.View style={[styles.face, back]} pointerEvents={inviting ? "auto" : "none"} aria-hidden={!hidden}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("revealClue")}. ${t("energy")}: ${price}`}
          accessible={inviting}
          disabled={!inviting}
          onPress={onReveal}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ClueBack width={width} height={height}>
            {inviting && (
              <View style={styles.price}>
                <Icon name="bolt" size={13} color={colors.gold} />
                <Txt allowFontScaling={false} style={styles.priceText}>{`-${price}`}</Txt>
              </View>
            )}
          </ClueBack>
        </Pressable>
        {glow && <Pulse radius={Math.min(width, height) * 0.24} />}
      </Animated.View>
      <Animated.View style={[styles.face, front]} pointerEvents="none" aria-hidden={hidden}>
        {hidden ? null : children}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { position: "absolute" },
  glow: { zIndex: 5 },
  face: { position: "absolute", left: 0, top: 0 },
  price: {
    flexDirection: "row", alignItems: "center", gap: 2, paddingLeft: 6, paddingRight: 9, paddingVertical: 2, borderRadius: 999,
    backgroundColor: colors.navy, borderWidth: 1.5, borderColor: "#cfe0ff80",
  },
  priceText: { color: "#fff", fontSize: 13, lineHeight: 17, fontWeight: "900", fontVariant: ["tabular-nums"] },
  pressed: { transform: [{ scale: 0.96 }] },
});
