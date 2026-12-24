import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import { colors } from "./theme";

/** «Toca aquí»: un aro que late alrededor de lo que lo contiene y una flecha que bota encima. */
export default function Pulse({ radius }: { radius: number }) {
  const ring = useSharedValue(0);
  const bounce = useSharedValue(0);
  useEffect(() => {
    ring.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }), -1));
    bounce.set(withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => {
      cancelAnimation(ring);
      cancelAnimation(bounce);
    };
  }, [ring, bounce]);
  const wave = useAnimatedStyle(() => ({ opacity: 1 - ring.get(), transform: [{ scale: 1 + ring.get() * 0.22 }] }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ translateY: bounce.get() * -7 }] }));
  return (
    <View style={styles.box} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.ring, { borderRadius: radius + 4 }, wave]} />
      <View style={[styles.ring, { borderRadius: radius + 4 }]} />
      <Animated.View style={[styles.arrow, arrow]}>
        <View style={styles.stem} />
        <View style={styles.tip} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: "absolute", left: -4, right: -4, top: -4, bottom: -4, zIndex: 5 },
  ring: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderWidth: 3, borderColor: "#ffffff" },
  arrow: { position: "absolute", left: 0, right: 0, top: -25, alignItems: "center" },
  stem: { width: 9, height: 9, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: colors.gold },
  tip: {
    width: 0, height: 0, borderLeftWidth: 11, borderRightWidth: 11, borderTopWidth: 12, borderLeftColor: "transparent",
    borderRightColor: "transparent", borderTopColor: colors.gold,
  },
});
