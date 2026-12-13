import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Rect } from "react-native-svg";

import { colors, gradients } from "./theme";

type Props = { children: ReactNode; overlay?: ReactNode; look?: "home" | "game" };

/** Fondo azul con la pared de fichas y márgenes seguros. `overlay` cubre la pantalla entera. */
export default function Page({ children, overlay, look = "game" }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients[look]} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
      <TileWall />
      <View
        style={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 14),
            paddingBottom: Math.max(insets.bottom, 14),
            paddingLeft: Math.max(insets.left, 14),
            paddingRight: Math.max(insets.right, 14),
          },
        ]}
      >
        {children}
      </View>
      {overlay}
    </View>
  );
}

/** Anillos grandes y suaves alrededor del centro, como en Focus: el fondo de las pantallas de resultado. */
export const Backdrop = memo(function Backdrop() {
  const { width, height } = useWindowDimensions();
  const step = Math.hypot(width, height) / 9;
  return (
    <View style={styles.backdrop}>
      <Svg width={width} height={height}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Circle
            key={n} cx={width / 2} cy={height * 0.48} r={step * n} stroke="#fff" strokeOpacity={0.11 - n * 0.015}
            strokeWidth={step * 0.42} fill="none"
          />
        ))}
      </Svg>
    </View>
  );
});

/**
 * Fondo del inicio y de la partida: una pared de fichas en diagonal, solo el contorno y casi transparente, que se
 * apaga hacia abajo y se desliza muy despacio. Recuerda al teclado de fichas sin competir con el tablero.
 */
export const TileWall = memo(function TileWall() {
  const { width, height } = useWindowDimensions();
  const cell = Math.max(64, Math.min(96, width / 4.6));
  const side = cell * 0.78;
  // Lienzo cuadrado de sobra: girado y en movimiento, sigue cubriendo las esquinas.
  const reach = Math.ceil(Math.hypot(width, height)) + cell * 2;
  const count = Math.ceil(reach / cell) + 2;
  const shift = useSharedValue(0);

  useEffect(() => {
    // Avanza una ficha justa en cada vuelta: al reiniciar, la pared queda igual y no se nota el salto.
    shift.set(withRepeat(withTiming(1, { duration: 26000, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(shift);
  }, [shift]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: "-14deg" }, { translateX: -shift.get() * cell }],
  }));

  const tiles = [];
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      const x = (c - 1) * cell + (r % 2 ? cell / 2 : 0);
      const y = r * cell;
      // Más visible arriba, donde hay más aire; casi nada detrás del teclado.
      const onScreen = y - (reach - height) / 2;
      const fade = Math.max(0, 1 - Math.max(0, onScreen) / (height * 1.1));
      tiles.push(
        <Rect
          key={`${r}-${c}`} x={x} y={y} width={side} height={side} rx={side * 0.26} fill="none" stroke="#fff"
          strokeWidth={3} strokeOpacity={0.02 + fade * 0.07}
        />
      );
    }
  }
  return (
    <View style={styles.backdrop}>
      <Animated.View
        style={[{ position: "absolute", width: reach, height: reach, left: (width - reach) / 2, top: (height - reach) / 2 }, style]}
      >
        <Svg width={reach} height={reach}>
          {tiles}
        </Svg>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1 },
  // Recorta la pared girada, más grande que la pantalla: en la web ensancharía la página y descentraría las ventanas.
  backdrop: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, overflow: "hidden", pointerEvents: "none" },
});
