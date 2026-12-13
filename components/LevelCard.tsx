import { memo, useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Reanimated, {
  cancelAnimation, Easing as REasing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import { useText } from "@/i18n/useText";
import Star from "./Star";
import Tile from "./Tile";
import Txt from "./Txt";
import { CLUE_LOOKS, colors } from "./theme";

type Props = {
  number: number;
  clues: readonly string[];
  completed?: boolean;
  /** Inclinado, como el tablero de la portada de Focus. */
  tilt?: boolean;
  /** Espacio libre arriba, dentro del tablero (para la cinta del nivel). */
  inset?: number;
  /** Medidas del tablero; las calcula la pantalla según el espacio libre. */
  width: number;
  height: number;
};

/** Medidas de un tablero que quepa en el hueco dado (ancho x alto). */
export const cardSize = (maxWidth: number, maxHeight: number) => {
  // Casi cuadrado (alto = 90 % del ancho): si falta alto, se estrecha en vez de aplastarse.
  const height = Math.max(150, Math.min(maxWidth * 0.9, maxHeight, 430));
  const width = Math.min(maxWidth, 480, height / 0.9);
  return { width, height };
};

/** Tablero de las cuatro pistas: fichas de colores con su canto y el medallón de la lupa en el centro. */
/**
 * Tamaño de letra de una pista: la palabra más larga debe caber entera en una línea, para que nunca
 * se parta por la mitad («Calendari-o»). 0.62 es el ancho medio de una letra gruesa respecto a su tamaño.
 */
export const wordSize = (clue: string, size: number, width: number) => {
  const longest = Math.max(1, ...clue.split(/\s+/).map((w) => Array.from(w).length));
  return Math.max(10, Math.min(size, width / (longest * 0.62)));
};

export default memo(function LevelCard({ number, clues, completed, tilt, inset = 0, width, height }: Props) {
  const t = useText();
  const pad = Math.max(10, width * 0.045);
  const gap = Math.max(10, width * 0.04);
  const boxWidth = (width - pad * 2 - gap) / 2;
  const boxHeight = (height - inset - pad * 2 - gap) / 2;
  const scale = Math.min(1.4, Math.max(0.8, boxHeight / 95));

  const top = pad + inset;
  const positions = [
    { x: pad, y: top },
    { x: pad + boxWidth + gap, y: top },
    { x: pad + boxWidth + gap, y: top + boxHeight + gap },
    { x: pad, y: top + boxHeight + gap },
  ];

  // Cada pista guarda en qué hueco está; al cambiar de nivel giran una posición.
  const order = useRef([0, 1, 2, 3]);
  const [animated] = useState(() => positions.map((p) => new Animated.ValueXY(p)));
  const previous = useRef(number);

  // Si cambia el tamaño de la pantalla, las pistas se recolocan sin animación.
  useEffect(() => {
    order.current.forEach((item, slot) => animated[item].setValue(positions[slot]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);

  useEffect(() => {
    if (previous.current === number) return;
    previous.current = number;
    const prev = order.current;
    const next = [prev[3], prev[0], prev[1], prev[2]];
    order.current = next;
    Animated.parallel(
      next.map((item, slot) =>
        Animated.timing(animated[item], {
          toValue: positions[slot],
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        })
      )
    ).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [number]);

  return (
    <View style={[styles.board, { width, height }, tilt && styles.tilt]}>
      {completed ? (
        <View style={styles.congrats}>
          <Tile size={86} look="gold">
            <Star size={50} color={colors.navy} />
          </Tile>
          <Txt style={styles.congratsTitle}>{t("congrats")}</Txt>
          <Txt style={styles.congratsText}>{t("allDone")}</Txt>
        </View>
      ) : (
        clues.slice(0, 4).map((clue, index) => {
          const look = CLUE_LOOKS[index];
          return (
            <Animated.View
              key={index}
              style={[styles.clue, { transform: [{ translateX: animated[index].x }, { translateY: animated[index].y }] }]}
            >
              <Tile size={boxWidth} height={boxHeight} look={look}>
                <View style={styles.mark}>
                  <Lens size={22 * scale} color={look.ink} />
                </View>
                <View style={styles.wordBox}>
                  <Txt
                    style={[styles.word, { color: look.ink, fontSize: wordSize(clue, 18 * scale, boxWidth - 20) }]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {clue}
                  </Txt>
                </View>
              </Tile>
            </Animated.View>
          );
        })
      )}
      {!completed && (
        <View style={[StyleSheet.absoluteFill, { top: inset }]} pointerEvents="none">
          <Medallion size={Math.round(Math.max(40, Math.min(62, gap * 4.4)))} />
        </View>
      )}
    </View>
  );
});

/** Lupa pequeña y quieta en la esquina de cada pista: dice «esto es una pista» sin distraer. */
export function Lens({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={42} cy={42} r={28} fill="none" stroke={color} strokeWidth={12} />
      <Path d="M64 64L86 86" stroke={color} strokeWidth={16} strokeLinecap="round" />
    </Svg>
  );
}

/** Ficha dorada con «?» en el centro de las pistas, como la estrella de Focus: flota despacio. */
function Medallion({ size }: { size: number }) {
  const float = useSharedValue(0);

  useEffect(() => {
    float.set(withRepeat(withTiming(1, { duration: 2400, easing: REasing.inOut(REasing.sin) }), -1, true));
    return () => cancelAnimation(float);
  }, [float]);

  // Solo un vaivén lento: el medallón es lo único que se mueve en el tablero.
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: -2 + float.get() * 4 }, { rotate: "-6deg" }] }));
  return (
    <View style={styles.center} pointerEvents="none">
      <Reanimated.View style={body}>
        <Tile size={size} look="gold" letter="?" />
      </Reanimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    borderRadius: 30, backgroundColor: colors.well, borderWidth: 2.5, borderColor: "#ffffff2e",
  },
  tilt: { transform: [{ rotate: "-3deg" }] },
  clue: { position: "absolute", left: 0, top: 0 },
  center: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center", zIndex: 100 },
  congrats: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center", padding: 20, gap: 10 },
  congratsTitle: { fontSize: 26, fontWeight: "900", color: colors.text, textAlign: "center" },
  congratsText: { fontSize: 15, fontWeight: "700", color: colors.muted, textAlign: "center" },
  mark: { position: "absolute", top: "11%", right: "8%", opacity: 0.3 },
  wordBox: { flex: 1, alignSelf: "stretch", justifyContent: "center", alignItems: "center", paddingHorizontal: 10 },
  word: {
    fontWeight: "900", textAlign: "center" },
});
