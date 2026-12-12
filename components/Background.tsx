import { useEffect } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming,
} from "react-native-reanimated";
import Svg, { Polygon } from "react-native-svg";

const RAYS = 12;
const SIDE = 240;
const rays = Array.from({ length: RAYS }, (_, i) => {
  const point = (turn: number) => {
    const angle = (turn / (RAYS * 2)) * Math.PI * 2;
    return `${SIDE / 2 + Math.cos(angle) * SIDE},${SIDE / 2 + Math.sin(angle) * SIDE}`;
  };
  return `${SIDE / 2},${SIDE / 2} ${point(i * 2)} ${point(i * 2 + 1)}`;
});

/** Rayos giratorios. Se dibujan pequeños y se amplían para no gastar memoria. */
export function Sunburst({ color }: { color: string }) {
  const { width, height } = useWindowDimensions();
  const scale = (Math.hypot(width, height) * 1.3) / SIDE;
  const turn = useSharedValue(0);

  useEffect(() => {
    turn.set(withRepeat(withTiming(360, { duration: 60_000, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [turn]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale }, { rotate: `${turn.get()}deg` }] }));

  return (
    <Animated.View style={[styles.burst, { left: (width - SIDE) / 2, top: (height - SIDE) / 2 }, style]}>
      <Svg width={SIDE} height={SIDE}>
        {rays.map((points) => (
          <Polygon key={points} points={points} fill={color} />
        ))}
      </Svg>
    </Animated.View>
  );
}

const COLORS = ["#17ccbd", "#ffcc1a", "#f0565b", "#2a7ffd", "#b07bff", "#4ade80"];
const PIECES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  color: COLORS[i % COLORS.length],
  x: ((i * 61) % 100) / 100,
  delay: (i * 37) % 500,
  duration: 1900 + ((i * 83) % 1100),
  sway: ((i * 29) % 80) - 40,
  turns: 2 + (i % 4),
}));

export function Confetti() {
  return PIECES.map((piece) => <Piece key={piece.id} {...piece} />);
}

function Piece({ color, x, delay, duration, sway, turns }: (typeof PIECES)[number]) {
  const { width, height } = useWindowDimensions();
  const fall = useSharedValue(0);

  useEffect(() => {
    fall.set(withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) })));
    return () => cancelAnimation(fall);
  }, [fall, delay, duration]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(fall.get(), [0, 0.02, 0.85, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: x * width + sway * Math.sin(fall.get() * 6) },
      { translateY: interpolate(fall.get(), [0, 1], [-20, height]) },
      { rotate: `${fall.get() * 360 * turns}deg` },
    ],
  }));

  return <Animated.View style={[styles.piece, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  burst: { position: "absolute", width: SIDE, height: SIDE, pointerEvents: "none" },
  piece: { position: "absolute", left: 0, top: 0, width: 9, height: 14, borderRadius: 2, pointerEvents: "none" },
});
