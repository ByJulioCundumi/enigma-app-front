import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

import Star from "./Star";

const COLORS = ["#ffc928", "#ffffff", "#6ee6a3", "#c19bff", "#6fcdff"];
const PIECES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  color: COLORS[i % COLORS.length],
  angle: (i / 22) * Math.PI * 2 + ((i * 37) % 10) / 20,
  /** Hasta dónde llega, como parte de `reach`. */
  power: 0.45 + ((i * 61) % 56) / 100,
  size: 13 + ((i * 17) % 14),
  turns: i % 2 ? 1.5 : -1.2,
}));

type Props = {
  /** Centro de la explosión, en píxeles del contenedor. */
  x: number;
  y: number;
  /** Lo más lejos que salta una estrellita. */
  reach: number;
};

/** Estrellitas que saltan del centro. Todas siguen un solo reloj. */
export default function Confetti({ x, y, reach }: Props) {
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(withTiming(1, { duration: 1300, easing: Easing.linear }));
    return () => cancelAnimation(time);
  }, [time]);

  return (
    <View style={[styles.origin, { left: x, top: y }]}>
      {PIECES.map((piece) => (
        <Piece key={piece.id} {...piece} reach={reach} time={time} />
      ))}
    </View>
  );
}

type PieceProps = (typeof PIECES)[number] & { reach: number; time: SharedValue<number> };

function Piece({ color, angle, power, size, turns, reach, time }: PieceProps) {
  const style = useAnimatedStyle(() => {
    const t = time.get();
    const out = (1 - (1 - t) ** 3) * power * reach;
    return {
      opacity: t === 0 ? 0 : Math.min(1, (1 - t) * 2.5),
      transform: [
        { translateX: Math.cos(angle) * out - size / 2 },
        // Saltan y después caen.
        { translateY: Math.sin(angle) * out + t * t * reach * 0.45 - size / 2 },
        { rotate: `${t * 360 * turns}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.piece, style]}>
      <Star size={size} color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  origin: { position: "absolute", width: 0, height: 0, zIndex: 5, pointerEvents: "none" },
  piece: { position: "absolute", left: 0, top: 0 },
});
