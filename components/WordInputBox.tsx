import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance, type ViewInstance } from "react-native";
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
  /** Alto y ancho máximos de cada casilla (pantallas bajas). */
  maxSide?: number;
  /** En su bandeja: las palabras cortas se ensanchan hasta llenarla. */
  fill?: boolean;
  disabled?: boolean;
  onPressBox: (index: number) => void;
  /** Dónde queda cada casilla. */
  onPlace?: (box: number, view: ViewInstance | null) => void;
  /** Lo que tarda en llegar la letra que está lanzando Gary (ms); sin valor, la letra de la pista cae sola. */
  landing?: number;
  shakeAnim: Animated.Value;
};

/** Cuantas menos letras, más aire entre ellas. */
const gapOf = (letters: number) => (letters <= 4 ? 10 : letters <= 6 ? 7 : 4);
/** Lo que sobresale de cada casilla el aro de la elegida. */
const RING = 2.5;
const ARROW = 40;
/** Lo más estrecha que puede ser una casilla: con doce letras aún caben todas a la vista en un teléfono. */
const MIN_SIDE = 20;
/** Con muchas letras las casillas se estrechan, pero siguen altas, como las teclas: la palabra se lee mejor. */
const TALL = 1.28;
/** Con pocas letras se ensanchan hasta esto: una palabra corta también llena la bandeja, en vez de perderse en medio. */
const WIDE = 2.7;

/** Borde de la bandeja, y lo que le quita de ancho a la palabra por los dos lados. */
const TRAY_EDGE = 2;
export const WORD_TRAY_SPACE = 2 * (TRAY_EDGE + 5);

type Box = { width: number; height: number; letter: number; radius: number };

/** La palabra: huecos donde caen las fichas. Doradas las de las pistas, verdes al acertar, rojas al fallar. */
export default function WordInputBox({
  letters, locked, selectedIndex, validationState, width, maxSide = 50, fill, disabled, onPressBox, onPlace, landing, shakeAnim,
}: Props) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const inner = Math.min(width, 500);
  // Casillas grandes si caben; si no, se estrechan y, como último recurso, hay flechas.
  const gap = gapOf(letters.length);
  const fit = inner / letters.length - gap;
  const side = Math.max(MIN_SIDE, Math.min(maxSide * (fill ? WIDE : 1), fit));
  const scrolls = fit < MIN_SIDE;
  const item = side + gap;
  const high = Math.min(maxSide, Math.max(34, side * TALL));
  const box: Box = { width: side, height: high, letter: Math.min(side * 0.74, high * 0.66), radius: Math.min(side, high) * 0.24 };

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
        ref={onPlace && ((view) => onPlace(index, view))}
        accessibilityRole="button"
        accessibilityLabel={letter || "_"}
        accessibilityState={{ selected }}
        disabled={disabled}
        onPress={() => onPressBox(index)}
        style={{ width: item, height: high + RING * 2, alignItems: "center", justifyContent: "center" }}
      >
        {letter && locked[index] ? (
          <HintLetter key={`hint-${letter}`} letter={letter} box={box} look={lookOf(index)} landing={landing} />
        ) : letter ? (
          // Cada letra entra con un saltito; la clave cambia con la letra para repetirlo.
          <Reanimated.View key={letter} entering={ZoomIn.duration(160)}>
            <Tile flat size={side} height={high} look={lookOf(index)} letter={letter} letterSize={box.letter} />
          </Reanimated.View>
        ) : (
          <Slot box={box} selected={selected} />
        )}
        {selected && letter !== "" && (
          <View
            pointerEvents="none"
            style={[styles.selected, { width: side + RING * 2, height: high + RING * 2, borderRadius: box.radius + RING }]}
          />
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

/** Un hueco hundido en la bandeja, con la forma de la ficha que espera. El elegido se enciende en dorado. */
function Slot({ box, selected }: { box: Box; selected: boolean }) {
  return (
    <View style={[styles.slot, selected && styles.selectedSlot, { width: box.width, height: box.height, borderRadius: box.radius }]}>
      {selected && <Caret height={box.letter * 0.95} />}
    </View>
  );
}

/** La bandeja de la palabra: del mismo azul que la del teclado, para que se lea que las letras van de una a otra. Al acertar, su borde se pone verde; al fallar no cambia: ya lo dicen las fichas. */
export function WordTray({ state, children }: { state: ValidationState; children: ReactNode }) {
  return (
    <View style={[styles.tray, state === "correct" && styles.right]}>
      <LinearGradient colors={["#0c2273", "#13309a"]} style={[StyleSheet.absoluteFill, styles.trayFill]} />
      {children}
    </View>
  );
}

/** La letra de una pista: cae desde arriba con rebote justo cuando su tecla ha subido, y suelta un anillo dorado. */
function HintLetter({ letter, box, look, landing }: { letter: string; box: Box; look: TileLook; landing?: number }) {
  /** Cómo llegó esta letra: ya no cambia, aunque después lance otra. */
  const [thrown] = useState(landing);
  const drop = useSharedValue(0);
  const ring = useSharedValue(0);
  useEffect(() => {
    drop.set(withDelay(thrown ?? 240, withSpring(1, { damping: 9, stiffness: 170, mass: 0.7 })));
    ring.set(withDelay(thrown ?? 420, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) })));
  }, [drop, ring, thrown]);
  const tile = useAnimatedStyle(() => {
    const p = drop.get();
    // La que lanza Gary ya viene volando: solo rebota en su sitio.
    if (thrown !== undefined) return { opacity: p > 0 ? 1 : 0, transform: [{ scale: 1.22 - p * 0.22 }] };
    return { opacity: Math.min(1, p * 4), transform: [{ translateY: (p - 1) * box.height * 0.9 }, { scale: 1.6 - p * 0.6 }] };
  });
  const pulse = useAnimatedStyle(() => {
    const p = ring.get();
    return { opacity: p === 0 ? 0 : 1 - p, transform: [{ scale: 0.9 + p * 0.75 }] };
  });
  return (
    <View>
      <View style={styles.under}><Slot box={box} selected={false} /></View>
      <Reanimated.View pointerEvents="none" style={[styles.ring, { borderRadius: box.radius }, pulse]} />
      <Reanimated.View style={tile}>
        <Tile flat size={box.width} height={box.height} look={look} letter={letter} letterSize={box.letter} />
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
  row: { flexDirection: "row", alignItems: "center" },
  arrow: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, justifyContent: "center", alignItems: "center",
    marginHorizontal: 3,
  },
  selected: { position: "absolute", borderWidth: RING, borderColor: colors.gold },
  // Casilla vacía: clara y con la sombra arriba, para que se vea hundida y de un vistazo cuántas letras faltan. La elegida, en dorado.
  slot: {
    alignItems: "center", justifyContent: "center", backgroundColor: "#4169d2", borderWidth: 1.5, borderColor: "#9dbbff",
    borderTopWidth: 3, borderTopColor: "#2546a8",
  },
  selectedSlot: { backgroundColor: "#5f88f0", borderColor: colors.gold, borderWidth: 2.5, borderTopWidth: 2.5, borderTopColor: colors.gold },
  tray: { paddingVertical: 8, borderRadius: 24, borderWidth: TRAY_EDGE, borderColor: "#a6c4ff59" },
  trayFill: { borderRadius: 24 - TRAY_EDGE },
  right: { borderColor: colors.green },
  under: { position: "absolute", left: 0, top: 0 },
  ring: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderWidth: 4, borderColor: colors.gold },
  caret: { width: 3, borderRadius: 2, backgroundColor: colors.gold },
});
