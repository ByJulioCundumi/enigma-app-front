import { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import Icon from "./Icon";

export type ValidationState = "idle" | "correct" | "incorrect";

type Props = {
  /** Una casilla por letra; "" si está vacía. */
  letters: string[];
  selectedIndex: number;
  validationState: ValidationState;
  /** Ancho disponible para las casillas. */
  width: number;
  disabled?: boolean;
  onPressBox: (index: number) => void;
  shakeAnim: Animated.Value;
};

const GAP = 6;
const ARROW = 40;

export default function WordInputBox({ letters, selectedIndex, validationState, width, disabled, onPressBox, shakeAnim }: Props) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const inner = Math.min(width, 500);
  // Casillas grandes si caben; si no, se achican hasta 28 y, como último recurso, hay flechas.
  const fit = (inner - GAP * letters.length) / letters.length;
  const boxWidth = Math.max(28, Math.min(50, fit));
  const scrolls = fit < 28;
  const item = boxWidth + GAP;

  useEffect(() => {
    if (!scrolls) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, selectedIndex * item - (inner - 2 * ARROW) / 2), animated: true });
  }, [selectedIndex, scrolls, item, inner]);

  const boxes = letters.map((letter, index) => (
    <Pressable
      key={index}
      accessibilityRole="button"
      accessibilityLabel={letter || "_"}
      disabled={disabled}
      onPress={() => onPressBox(index)}
      style={[
        styles.box,
        { width: boxWidth, height: boxWidth * 1.1 },
        selectedIndex === index && !disabled && styles.selected,
        validationState === "correct" && styles.correct,
        validationState === "incorrect" && styles.incorrect,
      ]}
    >
      <Text allowFontScaling={false} style={[styles.text, { fontSize: boxWidth * 0.46 }]}>
        {letter}
      </Text>
    </Pressable>
  ));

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
            <Icon name="prev" size={22} color="#fff" />
          </Pressable>
          <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {boxes}
          </ScrollView>
          <Pressable onPress={() => scrollRef.current?.scrollToEnd({ animated: true })} style={styles.arrow}>
            <Icon name="next" size={22} color="#fff" />
          </Pressable>
        </>
      ) : (
        <View style={styles.row}>{boxes}</View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", alignSelf: "center", maxWidth: 500,
  },
  full: { width: "100%" },
  row: { flexDirection: "row", alignItems: "center", gap: GAP },
  arrow: {
    width: 34, height: 34, borderRadius: 10, backgroundColor: "#1e293b", justifyContent: "center", alignItems: "center",
    marginHorizontal: 3,
  },
  box: {
    borderRadius: 10, backgroundColor: "#0b1222", borderWidth: 2, borderColor: "#ffffff1f", justifyContent: "center",
    alignItems: "center",
  },
  selected: { borderColor: "#7ff0e4", backgroundColor: "#17ccbd1f" },
  correct: { borderColor: "#22c55e94", backgroundColor: "#22c55e22" },
  incorrect: { borderColor: "#ef444477", backgroundColor: "#ef444422" },
  text: { color: "#fff", fontWeight: "700" },
});
