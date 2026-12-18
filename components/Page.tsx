import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useMemo, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import Svg, { Path, Rect } from "react-native-svg";

import { useBottomSpace } from "@/hooks/useBottomSpace";
import { colors, gradients } from "./theme";

type Props = {
  children: ReactNode;
  overlay?: ReactNode;
  look?: "home" | "game";
  /** La pared se hace de signos «?» en vez de fichas (pantalla de juego). */
  symbols?: boolean;
};

/** Fondo azul con la pared de fichas y márgenes seguros. `overlay` cubre la pantalla entera. */
export default function Page({ children, overlay, look = "game", symbols }: Props) {
  const insets = useSafeAreaInsets();
  const bottomSpace = useBottomSpace();
  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients[look]} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
      <TileWall symbols={symbols} />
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
    </View>
  );
}

/**
 * Fondo de todas las pantallas (inicio, partida, resultados y anuncio propio): una pared de fichas en diagonal, solo el
 * contorno y casi transparente, que se apaga hacia abajo y se desliza muy despacio. Recuerda al teclado de fichas sin
 * competir con el tablero.
 */
export const TileWall = memo(function TileWall({ symbols = false }: { symbols?: boolean }) {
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

  // Las figuras solo dependen del tamaño de la pantalla: se calculan una vez, no en cada render.
  const tiles = useMemo(() => {
    const tiles = [];
    for (let r = 0; r < count; r++) {
      // Más visible arriba, donde hay más aire; casi nada detrás del teclado.
      const y = r * cell;
      const onScreen = y - (reach - height) / 2;
      const fade = Math.max(0, 1 - Math.max(0, onScreen) / (height * 1.1));
      const opacity = 0.02 + fade * 0.07;
      if (symbols) {
        // Todos los «?» de la fila en un solo trazo ya colocado y girado: Android no tiene que transformar cientos de piezas.
        let d = "";
        for (let c = 0; c < count; c++) {
          const x = (c - 1) * cell + (r % 2 ? cell / 2 : 0);
          d += questionAt(x, y, side, (r + c) % 2 ? 12 : -12);
        }
        tiles.push(
          <Path
            key={r} d={d} fill="none" stroke="#fff" strokeWidth={side * 0.15} strokeLinecap="round" strokeLinejoin="round"
            strokeOpacity={opacity * 1.4}
          />
        );
        continue;
      }
      for (let c = 0; c < count; c++) {
        const x = (c - 1) * cell + (r % 2 ? cell / 2 : 0);
        tiles.push(
          <Rect
            key={`${r}-${c}`} x={x} y={y} width={side} height={side} rx={side * 0.26} fill="none" stroke="#fff"
            strokeWidth={3} strokeOpacity={opacity}
          />
        );
      }
    }
    return tiles;
  }, [symbols, count, cell, side, reach, height]);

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

/** El «?» en una caja de 100: el gancho y el palo (curvas Q) y el punto, un trazo mínimo con punta redonda. */
const QUESTION: [string, number[]][] = [
  ["M", [28, 34]], ["Q", [28, 10, 50, 10]], ["Q", [72, 10, 72, 31]], ["Q", [72, 45, 58, 52]], ["Q", [50, 56, 50, 66]],
  ["M", [50, 87]], ["L", [50, 87.5]],
];

/** Los comandos de un «?» ya llevados a (x, y), escalados a `side` y girados sobre su centro: sin transformaciones. */
const questionAt = (x: number, y: number, side: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  const k = side / 100;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  let d = "";
  for (const [cmd, pts] of QUESTION) {
    d += cmd;
    for (let i = 0; i < pts.length; i += 2) {
      const px = pts[i] - 50;
      const py = pts[i + 1] - 50;
      d += `${(x + side / 2 + (px * cos - py * sin) * k).toFixed(1)} ${(y + side / 2 + (px * sin + py * cos) * k).toFixed(1)} `;
    }
  }
  return d;
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1 },
  // Recorta la pared girada, más grande que la pantalla: en la web ensancharía la página y descentraría las ventanas.
  backdrop: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, overflow: "hidden", pointerEvents: "none" },
});
