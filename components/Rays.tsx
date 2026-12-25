import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import Svg, { Defs, Path, RadialGradient, Stop } from "react-native-svg";

import { useFrame } from "@/hooks/useFrame";

const COUNT = 12;
/** Los rayos en una caja de 200 con centro en (100, 100): la mitad de cada porción, luz; la otra mitad, hueco. */
const PATH = Array.from({ length: COUNT }, (_, i) => {
  const at = (turn: number) => {
    const angle = (turn / COUNT) * Math.PI * 2;
    return `${(100 + Math.cos(angle) * 100).toFixed(2)} ${(100 + Math.sin(angle) * 100).toFixed(2)}`;
  };
  return `M100 100L${at(i)}L${at(i + 0.5)}Z`;
}).join("");

/** Rayos de luz que giran muy despacio detrás de la tarjeta de nivel superado y se apagan hacia fuera. */
export default function Rays() {
  const { width, height, still } = useFrame();
  const size = Math.max(width, height) * 1.25;
  const turn = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    turn.set(withRepeat(withTiming(1, { duration: 40000, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [turn, still]);

  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));
  return (
    <View style={styles.layer}>
      <Animated.View
        // En Android gira como una imagen ya dibujada: el SVG no se vuelve a pintar en cada fotograma.
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
        style={[{ position: "absolute", width: size, height: size, left: (width - size) / 2, top: height * 0.36 - size / 2 }, style]}
      >
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="rays" cx="100" cy="100" r="100" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#fff" stopOpacity={0.34} />
              <Stop offset="0.55" stopColor="#fff" stopOpacity={0.14} />
              <Stop offset="1" stopColor="#fff" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Path d={PATH} fill="url(#rays)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, overflow: "hidden", pointerEvents: "none" },
});
