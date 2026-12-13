import { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import Reanimated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn,
} from "react-native-reanimated";

import Icon from "./Icon";
import Tile, { type TileLook } from "./Tile";
import { colors } from "./theme";

export type ValidationState = "idle" | "correct" | "incorrect";

type Props = {
  /** Una casilla por letra; "" si está vacía. */
  letters: string[];
  /** Casillas que llenó una pista: salen doradas. */
  locked: boolean[];
  selectedIndex: number;
  validationState: ValidationState;
  /** Ancho disponible para las casillas. */
  width: number;
  /** Lado máximo de cada casilla (pantallas bajas). */
  maxSide?: number;
  disabled?: boolean;
  onPressBox: (index: number) => void;
  shakeAnim: Animated.Value;
};

const GAP = 6;
const ARROW = 40;

/** La palabra: huecos donde caen las fichas. Doradas las de las pistas, verdes al acertar, rojas al fallar. */
export default function WordInputBox({
  letters, locked, selectedIndex, validationState, width, maxSide = 50, disabled, onPressBox, shakeAnim,
}: Props) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const inner = Math.min(width, 500);
  // Casillas grandes si caben; si no, se achican hasta 28 y, como último recurso, hay flechas.
  const fit = (inner - GAP * letters.length) / letters.length;
  const side = Math.max(28, Math.min(maxSide, fit));
  const scrolls = fit < 28;
  const item = side + GAP;

  useEffect(() => {
    if (!scrolls) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, selectedIndex * item - (inner - 2 * ARROW) / 2), animated: true });
  }, [selectedIndex, scrolls, item, inner]);

  const lookOf = (index: number): TileLook =>
    validationState === "correct" ? "green" : validationState === "incorrect" ? "red" : locked[index] ? "gold" : "blank";

  const boxes = letters.map((letter, index) => {
    const selected = selectedIndex === index && !disabled;
    return (
      <Pressable
        key={index}
        accessibilityRole="button"
        accessibilityLabel={letter || "_"}
        accessibilityState={{ selected }}
        disabled={disabled}
        onPress={() => onPressBox(index)}
        style={[styles.cell, { width: side + 6, height: side + 6, borderRadius: side * 0.3 }, selected && styles.selected]}
      >
        {letter ? (
          // Cada letra entra con un saltito; la clave cambia con la letra para repetirlo.
          <Reanimated.View key={letter} entering={ZoomIn.duration(160)}>
            <Tile size={side} look={lookOf(index)} letter={letter} />
          </Reanimated.View>
        ) : (
          <View style={[styles.slot, { width: side, height: side, borderRadius: side * 0.24 }]}>
            {selected ? <Caret height={side * 0.46} /> : <View style={[styles.dash, { width: side * 0.34 }]} />}
          </View>
        )}
      </Pressable>
    );
  });

  return (
    <Animated.View
      style={[
        styles.container,
        scrolls && styles.full,
        {
          transform: [
            { translateX: shakeAnim.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -12, 12, -8, 0] }) },
          ],
        },
      ]}
    >
      {scrolls ? (
        <>
          <Pressable onPress={() => scrollRef.current?.scrollTo({ x: 0, animated: true })} style={styles.arrow}>
            <Icon name="prev" size={22} color={colors.text} />
          </Pressable>
          <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {boxes}
          </ScrollView>
          <Pressable onPress={() => scrollRef.current?.scrollToEnd({ animated: true })} style={styles.arrow}>
            <Icon name="next" size={22} color={colors.text} />
          </Pressable>
        </>
      ) : (
        <View style={styles.row}>{boxes}</View>
      )}
    </Animated.View>
  );
}

/** Cursor dorado que parpadea suave en la casilla vacía elegida: ahí cae la próxima letra. */
function Caret({ height }: { height: number }) {
  const blink = useSharedValue(1);
  useEffect(() => {
    blink.set(withRepeat(withTiming(0.2, { duration: 520, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(blink);
  }, [blink]);
  const style = useAnimatedStyle(() => ({ opacity: blink.get() }));
  return <Reanimated.View style={[styles.caret, { height }, style]} />;
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", alignItems: "center", justifyContent: "center", alignSelf: "center", maxWidth: 520 },
  full: { width: "100%" },
  row: { flexDirection: "row", alignItems: "center", gap: GAP - 6 },
  arrow: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, justifyContent: "center", alignItems: "center",
    marginHorizontal: 3,
  },
  cell: { alignItems: "center", justifyContent: "center", borderWidth: 2.5, borderColor: "transparent" },
  selected: { borderColor: colors.gold, backgroundColor: "#ffc92826" },
  // Hueco hundido: más oscuro arriba (la sombra del borde) y una raya donde va la letra.
  slot: {
    alignItems: "center", justifyContent: "flex-end", paddingBottom: "18%", backgroundColor: colors.hole,
    borderWidth: 1.5, borderColor: "#ffffff24", borderTopColor: "#00000040", borderTopWidth: 3,
  },
  dash: { height: 3, borderRadius: 2, backgroundColor: "#ffffff38" },
  caret: { position: "absolute", top: "27%", width: 3, borderRadius: 2, backgroundColor: colors.gold },
});
