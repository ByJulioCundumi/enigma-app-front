import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewInstance } from "react-native";
import Animated, {
  cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
  ZoomIn,
} from "react-native-reanimated";

import Pulse from "./Pulse";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors } from "./theme";

/** `removed`: la descartó una pista porque no está en la palabra; queda su hueco tachado y no se puede tocar. `hinted`: la puso una pista. `settled`: ya estaba así al entrar en el nivel, sin animación. */
export type Key = { letter: string; used: boolean; removed?: boolean; hinted?: boolean; settled?: boolean; /** Lo que tarda en irse: Gary le está apuntando (ms). */ wait?: number };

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
  /** Dónde queda una letra descartada, contando desde la primera. */
  onPlace?: (key: number, view: ViewInstance | null) => void;
};

const GAP = 6;
/** Lo que dura descartar una letra: la tecla que se cae y la línea que la tacha. */
const DISCARD_MS = 1100;
/** Relleno y borde de la bandeja: GameRoom los descuenta del ancho de las teclas. */
export const TRAY_PADDING = 10;
export const TRAY_BORDER = 2;

/**
 * Teclado de fichas blancas: al empezar el nivel caen una tras otra; al usar una deja su hueco con la letra en sombra,
 * para saber cuál falta, y al devolverla vuelve con un saltito.
 */
export default function GameKeyboard({ rows, width, maxKeyHeight = 54, disabled, glow = -1, onPressKey, onPlace }: Props) {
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
            if (key.removed) return <OffKey key={`${r}-${c}-off`} letter={key.letter} width={keyWidth} height={keyHeight} radius={radius} settled={key.settled} wait={key.wait} place={onPlace && ((view) => onPlace(order, view))} />;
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
                {key.hinted && !key.settled && <RisingKey letter={key.letter} width={keyWidth} height={keyHeight} />}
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

/** Cuánto lleva hecho un tramo de la animación: 0 antes de `from`, 1 después de `to`. */
const part = (p: number, from: number, to: number) => {
  "worklet";
  return Math.max(0, Math.min(1, (p - from) / (to - from)));
};

type OffKeyProps = {
  letter: string; width: number; height: number; radius: number; settled?: boolean; wait?: number;
  place?: (view: ViewInstance | null) => void;
};

/**
 * Una letra que descartó la pista, en dos tiempos: primero la tecla se pone roja, dice que no con la cabeza y se cae; después,
 * una línea tacha la letra que queda en su hueco. Ya no se puede tocar.
 */
function OffKey({ letter, width, height, radius, settled = false, wait = 0, place }: OffKeyProps) {
  const small = Math.min(width, height);
  const length = small * 0.88;
  const time = useSharedValue(settled ? 1 : 0);
  useEffect(() => {
    if (settled) return;
    time.set(withDelay(wait, withTiming(1, { duration: DISCARD_MS, easing: Easing.linear })));
  }, [time, settled, wait]);
  const body = useAnimatedStyle(() => {
    const shake = part(time.get(), 0, 0.34);
    const fall = part(time.get(), 0.34, 0.6);
    return {
      opacity: 1 - part(fall, 0.45, 1),
      transform: [
        { translateX: Math.sin(shake * Math.PI * 6) * (1 - shake) * 6 }, { translateY: fall * fall * height * 0.95 - Math.sin(fall * Math.PI) * 5 },
        { rotate: `${fall * 24}deg` }, { scale: 1 + Math.sin(shake * Math.PI) * 0.1 - fall * 0.2 },
      ],
    };
  });
  const red = useAnimatedStyle(() => ({ opacity: part(time.get(), 0, 0.07) }));
  // La línea crece desde abajo a la izquierda, como un trazo de lápiz.
  const line = useAnimatedStyle(() => {
    const drawn = part(time.get(), 0.68, 1);
    return { transform: [{ rotate: "-45deg" }, { translateX: (length * (drawn - 1)) / 2 }, { scaleX: drawn }] };
  });
  const stroke = { width: length, height: Math.max(3, small * 0.1), borderRadius: small * 0.05 };
  return (
    <View ref={place} style={styles.top} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.hole, { width, height, borderRadius: radius }]}>
        <Txt allowFontScaling={false} style={[styles.ghost, styles.offLetter, { fontSize: small * 0.46 }]}>{letter}</Txt>
      </View>
      <View style={styles.cross} pointerEvents="none">
        <Animated.View style={[styles.stroke, stroke, line]} />
      </View>
      <Animated.View style={[styles.over, body]} pointerEvents="none">
        <Tile flat size={width} height={height} letter={letter} />
        <Animated.View style={[styles.over, red]}>
          <Tile flat look="red" size={width} height={height} letter={letter} />
        </Animated.View>
      </Animated.View>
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
  // La letra tachada se lee algo mejor que la de una tecla usada: se sabe cuál se descartó.
  offLetter: { color: "#c6d8ff8c" },
  // Al pulsar, la ficha se encoge un poco y se hunde sobre su canto.
  pressed: { transform: [{ translateY: 2 }, { scale: 0.94 }] },
  tray: {
    padding: TRAY_PADDING, borderRadius: 24, overflow: "hidden", borderWidth: TRAY_BORDER, borderColor: "#a6c4ff59", marginTop: 2,
  },
  shine: { position: "absolute", top: -20, bottom: -20, left: 0, width: SHINE },
});
