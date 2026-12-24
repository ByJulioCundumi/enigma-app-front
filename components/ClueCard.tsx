import { useEffect, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from "react-native-reanimated";

import { useText } from "@/i18n/useText";
import ClueBack from "./ClueBack";
import Icon from "./Icon";
import Pulse from "./Pulse";
import Txt from "./Txt";
import { colors } from "./theme";

const FLIP_MS = 460;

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
  /** El tutorial pide tocarla. */
  glow?: boolean;
  children: ReactNode;
};

/**
 * Una pista del tablero. Empieza boca abajo y se voltea al empezar el nivel; las ocultas se quedan con el «?» y, en la
 * partida, se balancean de vez en cuando y enseñan lo que cuesta descubrirlas.
 */
export default function ClueCard({ x, y, width, height, turn, hidden, onReveal, price = 0, glow, children }: Props) {
  const t = useText();
  const flip = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const inviting = hidden && onReveal !== undefined;

  // El turno solo cuenta al repartir: una pista pagada se voltea al momento.
  const dealt = useRef(false);
  useEffect(() => {
    const delay = dealt.current ? 0 : 120 + turn * 90;
    dealt.current = true;
    if (!hidden) flip.set(withDelay(delay, withTiming(1, { duration: FLIP_MS, easing: Easing.inOut(Easing.cubic) })));
  }, [hidden, flip, turn]);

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
  const body = useAnimatedStyle(() => ({
    transform: [
      { translateY: -Math.sin(flip.get() * Math.PI) * 10 }, { scale: 1 + Math.sin(flip.get() * Math.PI) * 0.06 },
      { rotate: `${wiggle.get() * 2.2}deg` },
    ],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: flip.get() < 0.5 ? 1 : 0, transform: [{ perspective: 700 }, { rotateY: `${Math.min(0.5, flip.get()) * 180}deg` }],
  }));
  const front = useAnimatedStyle(() => ({
    opacity: flip.get() < 0.5 ? 0 : 1, transform: [{ perspective: 700 }, { rotateY: `${(Math.max(0.5, flip.get()) - 1) * 180}deg` }],
  }));

  return (
    <Animated.View style={[styles.card, { left: x, top: y, width, height }, glow && styles.glow, body]}>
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
