import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from "react-native-reanimated";

import { useFrame } from "@/hooks/useFrame";
import BigStar from "./BigStar";
import { DROP_MS, finaleAt, starLands } from "./winTimes";

type Props = {
  /** Su puesto: 0, 1 o 2. */
  index: number;
  size: number;
  won: boolean;
  tilt: number;
  /** Cuántas se ganaron en total: el brillo de reposo empieza tras el final. */
  stars: number;
  /** Empieza la celebración. */
  go: boolean;
};

/**
 * Una estrella de la puntuación: el hueco está desde el principio y, si se ganó, la dorada cae encima, golpea con un aro de
 * luz y después late de vez en cuando.
 */
export default function StarDrop({ index, size, won, tilt, stars, go }: Props) {
  const { still } = useFrame();
  const drop = useSharedValue(0);
  const hit = useSharedValue(0);
  const beat = useSharedValue(0);

  useEffect(() => {
    if (!go || !won || still) return;
    const lands = starLands(index);
    drop.set(withDelay(lands - DROP_MS, withTiming(1, { duration: DROP_MS, easing: Easing.in(Easing.quad) })));
    hit.set(withDelay(lands, withTiming(1, { duration: 480, easing: Easing.out(Easing.quad) })));
    beat.set(
      withDelay(
        finaleAt(stars) + 1400 + index * 170,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 320, easing: Easing.inOut(Easing.quad) }),
            withTiming(0, { duration: 1900 })
          ),
          -1
        )
      )
    );
    return () => {
      cancelAnimation(drop);
      cancelAnimation(hit);
      cancelAnimation(beat);
    };
  }, [go, won, still, index, stars, drop, hit, beat]);

  const star = useAnimatedStyle(() => {
    const fall = drop.get();
    // Al golpear se aplasta y rebota.
    const squash = Math.sin(hit.get() * Math.PI * 2) * (1 - hit.get()) * 0.24;
    return {
      opacity: Math.min(1, fall * 3),
      transform: [{ rotate: `${(1 - fall) * -50}deg` }, { scale: (3 - fall * 2) * (1 - squash) + beat.get() * 0.09 }],
    };
  });
  const ring = useAnimatedStyle(() => ({
    opacity: hit.get() === 0 ? 0 : (1 - hit.get()) * 0.95, transform: [{ scale: 0.45 + hit.get() * 1.05 }],
  }));

  if (still) return <BigStar size={size} won={won} tilt={tilt} />;
  return (
    <View>
      <BigStar size={size} won={false} tilt={tilt} />
      {won && (
        <>
          <Animated.View style={[styles.over, styles.ring, { borderRadius: size, borderWidth: size * 0.09 }, ring]} />
          <Animated.View style={[styles.over, star]}>
            <BigStar size={size} won tilt={tilt} />
          </Animated.View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  over: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  ring: { borderColor: "#fff3c4" },
});
