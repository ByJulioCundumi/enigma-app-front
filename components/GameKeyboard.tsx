import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
  ZoomIn,
} from "react-native-reanimated";

import Pulse from "./Pulse";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors } from "./theme";

/** `removed`: la descartó una pista porque no está en la palabra; se ve apagada y no se puede tocar. `hinted`: la puso una pista. */
export type Key = { letter: string; used: boolean; removed?: boolean; hinted?: boolean };

type Props = {
  rows: Key[][];
  /** Ancho disponible; las teclas se ajustan para que quepan 8 por fila. */
  width: number;
  /** Alto máximo de cada tecla (pantallas bajas). */
  maxKeyHeight?: number;
  disabled?: boolean;
  /** En el tutorial: la tecla (contando desde la primera) que hay que tocar. */
  glow?: number;
  onPressKey: (row: number, col: number) => void;
};

const GAP = 6;
/** Las letras descartadas: se leen, pero está claro que ya no cuentan. */
const OFF_OPACITY = 0.42;
/** Relleno y borde de la bandeja: GameRoom los descuenta del ancho de las teclas. */
export const TRAY_PADDING = 10;
export const TRAY_BORDER = 2;

/**
 * Teclado de fichas blancas: al empezar el nivel caen una tras otra; al usar una deja su hueco con la letra en sombra,
 * para saber cuál falta, y al devolverla vuelve con un saltito.
 */
export default function GameKeyboard({ rows, width, maxKeyHeight = 54, disabled, glow = -1, onPressKey }: Props) {
  const perRow = Math.max(8, ...rows.map((r) => r.length));
  const keyWidth = Math.max(26, Math.min(52, (Math.min(width, 500) + GAP) / perRow - GAP));
  const keyHeight = Math.max(32, Math.min(keyWidth * 1.12, maxKeyHeight));
  const radius = Math.min(keyWidth, keyHeight) * 0.24;

  // La entrada escalonada solo al montar el teclado; después cada tecla entra sola.
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setIntro(false), 900);
    return () => clearTimeout(timer);
  }, []);

  let index = 0;

  return (
    <View style={styles.container}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, glow >= 0 && row.includes(rows.flat()[glow]) && styles.top]}>
          {row.map((key, c) => {
            const order = index++;
            if (key.removed) return <OffKey key={`${r}-${c}-off`} letter={key.letter} width={keyWidth} height={keyHeight} />;
            return key.used ? (
              <Animated.View
                key={`${r}-${c}-hole`}
                entering={FadeIn.duration(180)}
                accessibilityElementsHidden
                style={[styles.hole, key.hinted && styles.top, { width: keyWidth, height: keyHeight, borderRadius: radius }]}
              >
                <Txt allowFontScaling={false} style={[styles.ghost, { fontSize: Math.min(keyWidth, keyHeight) * 0.46 }]}>
                  {key.letter}
                </Txt>
                {key.hinted && <RisingKey letter={key.letter} width={keyWidth} height={keyHeight} />}
              </Animated.View>
            ) : (
              <Animated.View
                key={`${r}-${c}-key`}
                style={order === glow && styles.top}
                entering={
                  intro
                    ? ZoomIn.delay(order * 22).duration(260).easing(Easing.out(Easing.back(2)))
                    : ZoomIn.duration(170).easing(Easing.out(Easing.back(2.4)))
                }
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={key.letter}
                  disabled={disabled}
                  onPress={() => onPressKey(r, c)}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <Tile flat size={keyWidth} height={keyHeight} letter={key.letter} />
                </Pressable>
                {order === glow && <Pulse radius={radius} />}
              </Animated.View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Una letra que descartó la pista: dice que no con la cabeza, en rojo, y se queda en su sitio apagada y tachada con una X. Ya no se puede tocar. */
function OffKey({ letter, width, height }: { letter: string; width: number; height: number }) {
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(withTiming(1, { duration: 760, easing: Easing.linear }));
  }, [time]);
  const body = useAnimatedStyle(() => {
    const p = time.get();
    const shake = Math.min(1, p / 0.6);
    const off = Math.max(0, (p - 0.55) / 0.45);
    return {
      opacity: 1 - off * (1 - OFF_OPACITY),
      transform: [{ translateX: Math.sin(shake * Math.PI * 6) * (1 - shake) * 6 }, { scale: 1 + Math.sin(shake * Math.PI) * 0.1 - off * 0.06 }],
    };
  });
  // El rojo aparece enseguida y se va mientras la tecla se apaga.
  const red = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, time.get() * 12, (1 - time.get()) / 0.4)) }));
  // Los dos trazos de la X, uno detrás de otro. Van fuera de la tecla para que no se apaguen con ella.
  const first = useAnimatedStyle(() => ({ transform: [{ rotate: "45deg" }, { scaleX: Math.max(0, Math.min(1, (time.get() - 0.5) / 0.22)) }] }));
  const second = useAnimatedStyle(() => ({ transform: [{ rotate: "-45deg" }, { scaleX: Math.max(0, Math.min(1, (time.get() - 0.72) / 0.22)) }] }));
  const small = Math.min(width, height);
  const stroke = { width: small * 0.78, height: Math.max(2.5, small * 0.075), borderRadius: small * 0.04 };
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={body}>
        <Tile flat size={width} height={height} letter={letter} />
        <Animated.View style={[styles.over, red]}>
          <Tile flat look="red" size={width} height={height} letter={letter} />
        </Animated.View>
      </Animated.View>
      <View style={styles.cross} pointerEvents="none">
        <Animated.View style={[styles.stroke, stroke, first]} />
        <Animated.View style={[styles.stroke, stroke, second]} />
      </View>
    </View>
  );
}

/** La tecla de la letra que puso la pista: se vuelve dorada y sube hacia la palabra; queda su hueco. */
function RisingKey({ letter, width, height }: { letter: string; width: number; height: number }) {
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) }));
  }, [rise]);
  const style = useAnimatedStyle(() => {
    const p = rise.get();
    return { opacity: 1 - p, transform: [{ translateY: -p * height * 1.3 }, { scale: 1 + Math.sin(p * Math.PI) * 0.25 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.over, style]}>
      <Tile flat look="gold" size={width} height={height} letter={letter} />
    </Animated.View>
  );
}

/**
 * La bandeja del teclado: violeta con relieve (canto oscuro abajo), como una ficha grande, y un brillo
 * que la cruza despacio cada pocos segundos para que no se vea quieta.
 */
export function KeyTray({ children }: { children: ReactNode }) {
  const [width, setWidth] = useState(0);
  const sweep = useSharedValue(0);

  useEffect(() => {
    sweep.set(
      withDelay(
        1200,
        withRepeat(
          withSequence(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }), withDelay(5200, withTiming(0, { duration: 0 }))),
          -1,
          false
        )
      )
    );
    return () => cancelAnimation(sweep);
  }, [sweep]);

  const shine = useAnimatedStyle(() => ({
    transform: [{ translateX: -SHINE + sweep.get() * (width + SHINE * 2) }, { skewX: "-20deg" }],
  }));

  return (
    <View style={styles.tray} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <LinearGradient colors={["#1d47c9", "#173aa6", "#102c82"]} style={StyleSheet.absoluteFill} />
      {width > 0 && (
        <Animated.View style={[styles.shine, shine]} pointerEvents="none">
          <LinearGradient
            colors={["#ffffff00", "#ffffff1c", "#ffffff00"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
      {children}
    </View>
  );
}

const SHINE = 90;

const styles = StyleSheet.create({
  container: { width: "100%", alignSelf: "center", gap: 8 },
  row: { flexDirection: "row", justifyContent: "center", gap: GAP },
  // La tecla usada deja un hueco hundido, con la letra apenas visible.
  hole: {
    alignItems: "center", justifyContent: "center", backgroundColor: "#06154d99", borderWidth: 1.5, borderColor: "#9cbcff26",
    borderTopColor: "#00000040", borderTopWidth: 2.5,
  },
  over: { position: "absolute", left: 0, top: 0 },
  top: { zIndex: 1 },
  cross: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  stroke: { position: "absolute", backgroundColor: colors.red },
  ghost: { color: "#c6d8ff47", fontWeight: "900" },
  // Al pulsar, la ficha se encoge un poco y se hunde sobre su canto.
  pressed: { transform: [{ translateY: 2 }, { scale: 0.94 }] },
  tray: {
    padding: TRAY_PADDING, borderRadius: 24, overflow: "hidden", borderWidth: TRAY_BORDER, borderColor: "#a6c4ff59", marginTop: 2,
    borderBottomWidth: TRAY_BORDER + 3, borderBottomColor: "#0a1d5e",
  },
  shine: { position: "absolute", top: -20, bottom: -20, left: 0, width: SHINE },
});
