import { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import Reanimated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, ZoomIn,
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
        style={[styles.cell, { width: side + 6, height: side + 6, borderRadius: side * 0.24 + 3 }, selected && letter !== "" && styles.selected]}
      >
        {letter && locked[index] ? (
          <HintLetter key={`hint-${letter}`} letter={letter} side={side} look={lookOf(index)} />
        ) : letter ? (
          // Cada letra entra con un saltito; la clave cambia con la letra para repetirlo.
          <Reanimated.View key={letter} entering={ZoomIn.duration(160)}>
            <Tile flat size={side} look={lookOf(index)} letter={letter} />
          </Reanimated.View>
        ) : (
          <View style={[styles.slot, selected && styles.selectedSlot, { width: side, height: side, borderRadius: side * 0.24 }]}>
            {selected && <Caret height={side * 0.46} />}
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

/** La letra de una pista: cae desde arriba con rebote justo cuando su tecla ha subido, y suelta un anillo dorado. */
function HintLetter({ letter, side, look }: { letter: string; side: number; look: TileLook }) {
  const drop = useSharedValue(0);
  const ring = useSharedValue(0);
  useEffect(() => {
    drop.set(withDelay(240, withSpring(1, { damping: 9, stiffness: 170, mass: 0.7 })));
    ring.set(withDelay(420, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) })));
  }, [drop, ring]);
  const tile = useAnimatedStyle(() => {
    const p = drop.get();
    return { opacity: Math.min(1, p * 4), transform: [{ translateY: (p - 1) * side * 0.9 }, { scale: 1.6 - p * 0.6 }] };
  });
  const pulse = useAnimatedStyle(() => {
    const p = ring.get();
    return { opacity: p === 0 ? 0 : 1 - p, transform: [{ scale: 0.9 + p * 0.75 }] };
  });
  return (
    <View>
      <Reanimated.View pointerEvents="none" style={[styles.ring, { borderRadius: side * 0.28 }, pulse]} />
      <Reanimated.View style={tile}>
        <Tile flat size={side} look={look} letter={letter} />
      </Reanimated.View>
    </View>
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
  selected: { borderColor: colors.gold },
  // Casilla vacía: clara y con contorno, para que se vea de un vistazo cuántas letras faltan. La elegida, en dorado.
  slot: {
    alignItems: "center", justifyContent: "center", backgroundColor: "#a9c4ff24", borderWidth: 2, borderColor: "#a9c4ff73",
  },
  selectedSlot: { backgroundColor: "#ffc92833", borderColor: colors.gold, borderWidth: 2.5 },
  ring: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderWidth: 4, borderColor: colors.gold },
  caret: { width: 3, borderRadius: 2, backgroundColor: colors.gold },
});
