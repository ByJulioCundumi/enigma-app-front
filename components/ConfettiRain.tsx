import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

import { useScreen } from "@/hooks/useScreen";
import { colors } from "./theme";

/** Lo que dura, en segundos. Al final los papelitos ya han caído y se apagan. */
const DURATION = 2.6;
const COLORS = [colors.gold, "#ffffff", colors.green, colors.red, colors.sky, "#c19bff", "#ff9f43"];
/** Rozamiento del aire: frena el disparo y deja caer los papelitos despacio. */
const DRAG = 1.6;

/** Números fijos por papelito (sin azar, así cada nivel se ve igual de bien). */
const PIECES = Array.from({ length: 56 }, (_, i) => {
  const r = (n: number) => ((i * n) % 100) / 100;
  return {
    id: i,
    /** Sale del cañón de la izquierda (-1) o de la derecha (1). */
    side: i % 2 ? 1 : -1,
    color: COLORS[i % COLORS.length],
    /** Velocidad de salida, como parte del ancho y del alto de la pantalla. */
    vx: 0.35 + r(37) * 0.8,
    vy: 1.8 + r(53) * 0.9,
    delay: r(71) * 0.18,
    w: 7 + r(29) * 6,
    h: 11 + r(43) * 8,
    spin: (r(61) - 0.5) * 1400,
    flip: 7 + r(83) * 9,
    round: i % 5 === 0,
  };
});

type Piece = (typeof PIECES)[number];

/**
 * Confeti de celebración a pantalla completa: dos cañones en las esquinas de abajo disparan papelitos que suben,
 * se frenan y caen dando vueltas. Solo Views (nada de SVG): son muchos y se mueven a la vez.
 */
export default function ConfettiRain() {
  const { width, height } = useScreen();
  const time = useSharedValue(0);

  useEffect(() => {
    time.set(withTiming(DURATION, { duration: DURATION * 1000, easing: Easing.linear }));
    return () => cancelAnimation(time);
  }, [time]);

  return (
    <View style={styles.layer} pointerEvents="none">
      {PIECES.map((piece) => (
        <Paper key={piece.id} piece={piece} time={time} width={width} height={height} />
      ))}
    </View>
  );
}

function Paper({ piece, time, width, height }: { piece: Piece; time: SharedValue<number>; width: number; height: number }) {
  const { side, vx, vy, delay, w, h, spin, flip } = piece;
  const style = useAnimatedStyle(() => {
    const t = Math.max(0, time.get() - delay);
    // Movimiento con rozamiento proporcional a la velocidad.
    const e = 1 - Math.exp(-DRAG * t);
    const gravity = height * 2.2;
    const x = -side * vx * width * (e / DRAG);
    const y = -vy * height * (e / DRAG) + (gravity / DRAG) * t - (gravity / (DRAG * DRAG)) * e;
    const left = side < 0 ? 0 : width;
    const fade = Math.min(1, (DURATION - time.get()) / 0.4);
    return {
      opacity: t === 0 ? 0 : Math.max(0, fade),
      transform: [
        { translateX: left + x - w / 2 },
        { translateY: height + y },
        { rotate: `${t * spin}deg` },
        // Al girar en el aire se ven de canto: parpadean como papel de verdad.
        { scaleY: 0.25 + 0.75 * Math.abs(Math.cos(t * flip)) },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.paper,
        { width: w, height: piece.round ? w : h, backgroundColor: piece.color, borderRadius: piece.round ? w / 2 : 2 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, overflow: "hidden" },
  paper: { position: "absolute", left: 0, top: 0 },
});
