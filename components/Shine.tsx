import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

/** Un brillo que cruza lo que lo contiene y descansa fuera hasta la siguiente vuelta (`every` ms). */
export default function Shine({ every = 2800, width: beam = 36 }: { every?: number; width?: number }) {
  const [width, setWidth] = useState(0);
  const time = useSharedValue(0);

  useEffect(() => {
    time.set(withRepeat(withTiming(1, { duration: every, easing: Easing.linear }), -1));
    return () => cancelAnimation(time);
  }, [time, every]);

  // Cruza siempre a la misma velocidad: lo que cambia con `every` es el descanso.
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(time.get(), [0, 1100 / every], [-beam * 2, width + beam], "clamp") }, { rotate: "18deg" }],
  }));

  return (
    <View style={styles.box} pointerEvents="none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && <Animated.View style={[styles.beam, { width: beam }, style]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, overflow: "hidden" },
  beam: { position: "absolute", top: -30, bottom: -30, left: 0, backgroundColor: "#ffffff4d" },
});
