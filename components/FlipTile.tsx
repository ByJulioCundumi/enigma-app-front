import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { useFrame } from "@/hooks/useFrame";
import Tile from "./Tile";

/** Una letra de la palabra descubierta: empieza como el «?» dorado y, tras `delay` ms, se voltea a verde. */
export default function FlipTile({ letter, size, delay }: { letter: string; size: number; delay: number }) {
  const { still } = useFrame();
  const flip = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    flip.set(withDelay(delay, withTiming(1, { duration: 380, easing: Easing.inOut(Easing.cubic) })));
    return () => cancelAnimation(flip);
  }, [flip, delay, still]);

  // De canto (a la mitad) cambia el «?» por la letra, como las pistas del tablero.
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.sin(flip.get() * Math.PI) * 9 }] }));
  const back = useAnimatedStyle(() => ({
    opacity: flip.get() < 0.5 ? 1 : 0, transform: [{ perspective: 500 }, { rotateY: `${Math.min(0.5, flip.get()) * 180}deg` }],
  }));
  const front = useAnimatedStyle(() => ({
    opacity: flip.get() < 0.5 ? 0 : 1, transform: [{ perspective: 500 }, { rotateY: `${(Math.max(0.5, flip.get()) - 1) * 180}deg` }],
  }));
  if (still) return <Tile size={size} look="green" letter={letter} />;
  return (
    <Animated.View style={[{ width: size, height: size }, body]}>
      <Animated.View style={[styles.face, back]}>
        <Tile size={size} look="gold" letter="?" />
      </Animated.View>
      <Animated.View style={[styles.face, front]}>
        <Tile size={size} look="green" letter={letter} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ face: { position: "absolute", left: 0, top: 0 } });
