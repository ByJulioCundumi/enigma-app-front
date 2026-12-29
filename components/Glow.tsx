import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { useFrame } from "@/hooks/useFrame";
import { finaleAt, starLands } from "./winTimes";

type Props = {
  /** Ancho y alto: ovalada, para que quepa sobre las tres estrellas sin que la corte el borde de la pantalla. */
  width: number;
  height: number;
  stars: number;
  go: boolean;
};

/** Luz dorada detrás de las estrellas: crece con cada una, estalla en el final y se queda respirando. En la imagen de compartir, quieta. */
export default function Glow({ width, height, stars, go }: Props) {
  const { still } = useFrame();
  const light = useSharedValue(0);
  useEffect(() => {
    if (!go || still) return;
    const first = starLands(0);
    const finale = finaleAt(stars);
    light.set(
      withDelay(
        first,
        withSequence(
          withTiming(0.55, { duration: finale - first }),
          withTiming(1.15, { duration: 180, easing: Easing.out(Easing.quad) }),
          withTiming(0.7, { duration: 700 }),
          withRepeat(withTiming(0.95, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true)
        )
      )
    );
    return () => cancelAnimation(light);
  }, [go, still, stars, light]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, light.get()), transform: [{ scale: 0.6 + light.get() * 0.4 }] }));
  const place = { width, height, marginLeft: -width / 2, marginTop: -height / 2 };
  const halo = (
    <Svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="glow" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#fff0b0" stopOpacity={0.95} />
          <Stop offset="0.4" stopColor="#ffd34d" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#ffc928" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill="url(#glow)" />
    </Svg>
  );
  if (still) return <View style={[styles.glow, place]}>{halo}</View>;
  return (
    <Animated.View renderToHardwareTextureAndroid style={[styles.glow, place, style]}>
      {halo}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ glow: { position: "absolute", left: "50%", top: "50%", pointerEvents: "none" } });
