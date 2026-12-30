import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import { Path } from "react-native-svg";

import type { Spot } from "@/data/garyShot";
import Star from "./Star";
import Svg from "./SharpSvg";
import { colors } from "./theme";

const SIZE = 118;
/** El fogonazo de los tebeos: puntas largas y cortas, desiguales. */
const spikes = (grow: number) => {
  const LONG = [48, 40, 46, 38, 49, 41, 45, 39, 47, 42, 44];
  const points = LONG.flatMap((long, i) => [long, 24].map((r, half) => {
    const a = ((i + half / 2) / LONG.length) * Math.PI * 2;
    return `${(50 + Math.cos(a) * r * grow).toFixed(1)} ${(50 + Math.sin(a) * r * grow).toFixed(1)}`;
  }));
  return `M${points.join("L")}Z`;
};
const OUTER = spikes(1);
const INNER = spikes(0.62);
const STARS = [{ a: -100, d: 92, s: 22 }, { a: -28, d: 76, s: 16 }, { a: 38, d: 84, s: 19 }, { a: 120, d: 74, s: 15 }, { a: -160, d: 88, s: 20 }];
const LIFE_MS = 620;

/** El golpe del palo: un fogonazo de tebeo y estrellas que salen despedidas. `small`: el del trozo en el sombrero. `start`: la hora. */
export default function GaryBurst({ at, start, small }: { at: Spot; start: number; small?: boolean }) {
  const life = useSharedValue(0);
  useEffect(() => {
    life.set(withDelay(Math.max(0, start - Date.now()), withTiming(1, { duration: LIFE_MS, easing: Easing.linear })));
  }, [life, start]);
  const flash = useAnimatedStyle(() => {
    const p = life.get();
    const grow = Math.min(1, p / 0.14);
    return { opacity: p <= 0 ? 0 : p < 0.34 ? 1 : Math.max(0, 1 - (p - 0.34) / 0.16), transform: [{ scale: 0.35 + grow * 0.75 + p * 0.15 }, { rotate: `${p * 24 - 8}deg` }] };
  });
  return (
    <Animated.View style={[styles.spot, { left: at.x, top: at.y, transform: [{ scale: small ? 0.42 : 1 }] }]}>
      <Animated.View style={[styles.flash, flash]}>
        <Svg width={SIZE} height={SIZE} viewBox="-3 -3 106 106">
          <Path d={OUTER} fill={colors.gold} stroke={colors.navy} strokeWidth={3} strokeLinejoin="round" />
          <Path d={INNER} fill="#ffffff" />
        </Svg>
      </Animated.View>
      {STARS.map((star) => <Flying key={star.a} {...star} life={life} />)}
    </Animated.View>
  );
}

function Flying({ a, d, s, life }: { a: number; d: number; s: number; life: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = life.get(), out = 1 - (1 - p) ** 3, angle = (a * Math.PI) / 180;
    return {
      opacity: p <= 0 ? 0 : Math.min(1, (1 - p) * 3),
      transform: [{ translateX: Math.cos(angle) * d * out }, { translateY: Math.sin(angle) * d * out + 46 * p * p }, { rotate: `${p * 300}deg` }],
    };
  });
  return <Animated.View style={[{ position: "absolute", left: -s / 2, top: -s / 2 }, style]}><Star size={s} color={colors.gold} /></Animated.View>;
}

const styles = StyleSheet.create({
  spot: { position: "absolute", width: 0, height: 0 },
  flash: { position: "absolute", left: -SIZE / 2, top: -SIZE / 2 },
});
