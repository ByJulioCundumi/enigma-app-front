import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useMemo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useBottomSpace } from "@/hooks/useBottomSpace";
import { useFrame } from "@/hooks/useFrame";
import { useInsets } from "@/hooks/useScreen";
import { BlurredQuestions, questionAt } from "./Questions";
import Scaled from "./Scaled";
import { colors, gradients } from "./theme";

type Props = {
  children: ReactNode;
  overlay?: ReactNode;
  look?: "home" | "game";
};

/** Fondo azul con la pared de «?» y márgenes seguros. `overlay` cubre la pantalla entera. */
export default function Page({ children, overlay, look = "game" }: Props) {
  const insets = useInsets();
  const bottomSpace = useBottomSpace();
  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients[look]} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
      <Scaled>
        <TileWall />
        <View
          style={[
            styles.content,
            {
              paddingTop: Math.max(insets.top, 14),
              paddingBottom: bottomSpace,
              paddingLeft: Math.max(insets.left, 14),
              paddingRight: Math.max(insets.right, 14),
            },
          ]}
        >
          {children}
        </View>
        {overlay}
      </Scaled>
    </View>
  );
}

/**
 * Fondo de todas las pantallas (inicio, partida, resultados y anuncio propio): una pared de signos «?» en diagonal,
 * desenfocados y casi transparentes, que se apaga hacia abajo y se desliza muy despacio. Recuerda al teclado de fichas sin
 * competir con el tablero.
 */
export const TileWall = memo(function TileWall() {
  const { width, height, still } = useFrame();
  const cell = Math.max(64, Math.min(96, width / 4.6));
  const side = cell * 0.78;
  // Lienzo cuadrado de sobra: girado y en movimiento, sigue cubriendo las esquinas.
  const reach = Math.ceil(Math.hypot(width, height)) + cell * 2;
  const count = Math.ceil(reach / cell) + 2;
  const shift = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    // Avanza una casilla justa en cada vuelta: al reiniciar, la pared queda igual y no se nota el salto.
    shift.set(withRepeat(withTiming(1, { duration: 26000, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(shift);
  }, [shift, still]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: "-14deg" }, { translateX: -shift.get() * cell }],
  }));

  // Las figuras solo dependen del tamaño de la pantalla: se calculan una vez, no en cada render.
  const tiles = useMemo(() => {
    const tiles = [];
    for (let r = 0; r < count; r++) {
      // Más visible arriba, donde hay más aire; casi nada detrás del teclado.
      const y = r * cell;
      const onScreen = y - (reach - height) / 2;
      const fade = Math.max(0, 1 - Math.max(0, onScreen) / (height * 1.1));
      const opacity = 0.02 + fade * 0.07;
      // Todos los «?» de la fila en un solo trazo ya colocado y girado: Android no tiene que transformar cientos de piezas.
      let d = "";
      for (let c = 0; c < count; c++) {
        const x = (c - 1) * cell + (r % 2 ? cell / 2 : 0);
        d += questionAt(x, y, side, (r + c) % 2 ? 12 : -12);
      }
      tiles.push(<BlurredQuestions key={r} d={d} side={side} opacity={opacity} />);
    }
    return tiles;
  }, [count, cell, side, reach, height]);

  return (
    <View style={styles.backdrop}>
      <Animated.View
        // En Android se mueve como una imagen ya dibujada: el SVG no se vuelve a pintar en cada fotograma.
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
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
