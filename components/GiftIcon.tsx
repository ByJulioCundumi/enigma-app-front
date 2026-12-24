import { useEffect } from "react";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming,
} from "react-native-reanimated";

import Icon from "./Icon";

const REST = 1500;
const HOP = 750;

/** Un regalo que pide que lo abran: cada pocos segundos da un saltito y se menea; el resto del tiempo está quieto. */
export default function GiftIcon({ size, color }: { size: number; color: string }) {
  // Un solo reloj para el salto y el meneo: con uno para cada uno se acabarían desfasando. En 0 y en 1 está en reposo.
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(withRepeat(withDelay(REST, withTiming(1, { duration: HOP, easing: Easing.linear })), -1));
    return () => cancelAnimation(clock);
  }, [clock]);
  const style = useAnimatedStyle(() => {
    const hop = Math.sin(clock.get() * Math.PI);
    const swing = Math.sin(clock.get() * Math.PI * 6) * hop;
    return { transform: [{ translateY: -hop * size * 0.1 }, { rotate: `${swing * 18}deg` }, { scale: 1 + hop * 0.24 }] };
  });
  return (
    <Animated.View style={style}>
      <Icon name="gift" size={size} color={color} />
    </Animated.View>
  );
}
