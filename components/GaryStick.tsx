import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";

import type { Spot } from "@/data/garyShot";
import { BOUNCE_MS, FALL_MS, GAG_MS, HIT_MS, pieceAt, stickAt, stickTo, type Gag } from "@/data/garyStick";
import { colors } from "./theme";

/** El palo va por trozos, para poder doblarse. Al partirse, se queda en la mano hasta este. */
const PARTS = 9;
const BROKEN = 4;
const THICK = 12;
const EDGE = 2;
const WOOD = "#b9793a";

type Props = {
  hand: Spot;
  goal: Spot;
  /** Lo alto de su sombrero. */
  hat: Spot;
  side: "left" | "right";
  /** Lo que mide su mano, que tapa la unión con el palo. */
  fist: number;
  gag: Gag;
  /** Cuándo empieza a salir (hora del reloj): así va a la vez que la tarjeta. */
  start: number;
  /** Gary ya está con otra cosa: el palo desaparece. */
  gone: boolean;
};

/** El palo de Gary: sale a tirones, golpea la tarjeta y acaba de una forma u otra (data/garyStick.ts). */
export default function GaryStick({ hand, goal, hat, side, fist, gag, start, gone }: Props) {
  const swing = stickTo(hand, goal, side);
  const clock = useSharedValue(0);
  const seen = useSharedValue(1);
  useEffect(() => {
    clock.set(withDelay(Math.max(0, start - Date.now()), withTiming(GAG_MS[gag], { duration: GAG_MS[gag], easing: Easing.linear })));
  }, [clock, gag, start]);
  useEffect(() => {
    if (gone) seen.set(withTiming(0, { duration: 120 }));
  }, [gone, seen]);
  const all = useAnimatedStyle(() => ({ opacity: seen.get() }));
  const arm = useAnimatedStyle(() => {
    const { turn, reach } = stickAt(clock.get(), gag, swing);
    return { opacity: reach > 0.03 ? 1 : 0, transform: [{ rotate: `${turn}deg` }] };
  });
  const grip = useAnimatedStyle(() => ({ opacity: stickAt(clock.get(), gag, swing).reach > 0.03 ? 1 : 0 }));
  const parts = Array.from({ length: PARTS }, (_, i) => i);
  return (
    <Animated.View style={[styles.spot, all]}>
      <View style={[styles.spot, { left: hand.x, top: hand.y }]}>
        <Animated.View style={[styles.spot, arm]}>
          {/* Primero todo el borde y encima la madera: así no se ven las uniones. */}
          {parts.map((i) => <Part key={`e${i}`} edge index={i} clock={clock} gag={gag} swing={swing} />)}
          {parts.map((i) => <Part key={i} index={i} clock={clock} gag={gag} swing={swing} />)}
        </Animated.View>
        <Animated.View style={[styles.fist, { left: -fist / 2, top: -fist / 2, width: fist, height: fist, borderRadius: fist / 2 }, grip]} />
      </View>
      {gag === "snap" && <Piece clock={clock} length={Math.max(26, (swing.length * (PARTS - BROKEN)) / PARTS)} hand={hand} goal={goal} hat={hat} out={side === "left" ? 1 : -1} />}
    </Animated.View>
  );
}

function Part({ index, edge, clock, gag, swing }: { index: number; edge?: boolean; clock: SharedValue<number>; gag: Gag; swing: ReturnType<typeof stickTo> }) {
  const thick = edge ? THICK : THICK - EDGE * 2;
  const step = swing.length / PARTS;
  const style = useAnimatedStyle(() => {
    const t = clock.get();
    const { reach, bend } = stickAt(t, gag, swing);
    // La punta es la que más se dobla.
    const s = index / PARTS, next = (index + 1) / PARTS;
    const y = bend * swing.length * s * s;
    const slope = Math.atan2(bend * swing.length * (next * next - s * s), step);
    return {
      opacity: gag === "snap" && t >= HIT_MS && index >= BROKEN ? 0 : 1,
      transform: [{ translateX: index * step * reach }, { translateY: y * reach }, { rotate: `${slope}rad` }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.part,
        {
          left: -thick / 2, top: -thick / 2, width: step + thick, height: thick, borderRadius: thick / 2, transformOrigin: `${thick / 2}px 50%`,
          backgroundColor: edge ? colors.navy : index === PARTS - 1 ? colors.gold : WOOD,
        },
        style,
      ]}
    >
      {!edge && index < PARTS - 1 && <View style={styles.shine} />}
    </Animated.View>
  );
}

/** El trozo que sale volando y le cae en el sombrero. */
function Piece({ clock, length, hand, goal, hat, out }: { clock: SharedValue<number>; length: number; hand: Spot; goal: Spot; hat: Spot; out: number }) {
  const k = (BROKEN / PARTS + 1) / 2;
  const from = { x: hand.x + (goal.x - hand.x) * k, y: hand.y + (goal.y - hand.y) * k };
  const start = (Math.atan2(goal.y - hand.y, goal.x - hand.x) * 180) / Math.PI;
  const style = useAnimatedStyle(() => {
    const t = clock.get() - HIT_MS;
    if (t < 0) return { opacity: 0 };
    const { x, y, turn, fade } = pieceAt(t <= FALL_MS ? t / FALL_MS : 1 + (t - FALL_MS) / BOUNCE_MS, from, hat, out, start);
    return { opacity: fade, transform: [{ translateX: x }, { translateY: y }, { rotate: `${turn}deg` }] };
  });
  return (
    <Animated.View style={[styles.spot, style]}>
      <View style={[styles.piece, { left: -length / 2, width: length }]}>
        <View style={styles.shine} />
        <View style={styles.tip} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Un punto: lo que lleva dentro se coloca respecto a él.
  spot: { position: "absolute", left: 0, top: 0, width: 0, height: 0 },
  part: { position: "absolute" },
  shine: { position: "absolute", left: 4, right: 4, top: 1, height: 2, borderRadius: 1, backgroundColor: "#e2ab6c" },
  fist: { position: "absolute", backgroundColor: "#fffdf5", borderWidth: 1.5, borderColor: colors.navy },
  piece: {
    position: "absolute", top: -THICK / 2, height: THICK, borderRadius: 4, backgroundColor: WOOD, borderWidth: EDGE, borderColor: colors.navy, overflow: "hidden",
  },
  tip: { position: "absolute", right: 0, top: 0, bottom: 0, width: 11, backgroundColor: colors.gold },
});
