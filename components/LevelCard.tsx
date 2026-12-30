import { memo, useEffect } from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";
import Reanimated, {
  cancelAnimation, Easing as REasing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import { Circle, Path } from "react-native-svg";

import type { Strike } from "@/data/garyShot";
import { useText } from "@/i18n/useText";
import ClueCard from "./ClueCard";
import Star from "./Star";
import Tile from "./Tile";
import Txt from "./Txt";
import Svg from "./SharpSvg";
import { CLUE_LOOKS, colors } from "./theme";

type Props = {
  number: number;
  clues: readonly string[];
  completed?: boolean;
  /** Pistas boca abajo; en la partida se tocan para voltearlas. */
  hidden?: readonly number[];
  onReveal?: (clue: number) => void;
  revealPrice?: number;
  /** Los golpes de Gary con el palo; el último es el de ahora. */
  strikes?: readonly Strike[];
  /** Dónde queda cada pista. */
  onPlace?: (clue: number, view: ViewInstance | null) => void;
  /** En el tutorial: la pista oculta que hay que tocar. */
  glow?: number;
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
 * se parta por la mitad («Calendari-o»).
 */
export const wordSize = (clue: string, size: number, width: number) => {
  const longest = Math.max(1, ...clue.split(/\s+/).map((w) => Array.from(w).reduce((sum, c) => sum + letterWidth(c), 0)));
  return Math.max(MIN_WORD, Math.min(size, width / longest));
};
/** Más pequeña no se leería; con 10 aún se partían palabras de 12 letras en las fichas del final. */
const MIN_WORD = 8;
/** Ancho medio de una letra gruesa respecto a su tamaño: las cirílicas son más anchas y las japonesas, chinas y coreanas ocupan el cuadro entero. */
const letterWidth = (c: string) => (c >= "\u1100" ? 1.02 : c >= "\u0400" && c <= "\u04ff" ? 0.7 : 0.62);

export default memo(function LevelCard({ number, clues, completed, hidden, onReveal, revealPrice, strikes, onPlace, glow, tilt, inset = 0, width, height }: Props) {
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
            // Con la palabra en la clave, un nivel nuevo reparte las cartas otra vez: boca abajo y volteándose.
            <ClueCard
              key={`${number}-${index}-${clue}`}
              {...positions[index]}
              width={boxWidth}
              height={boxHeight}
              turn={index}
              hidden={hidden?.includes(index) ?? false}
              onReveal={onReveal && (() => onReveal(index))}
              price={revealPrice}
              strike={strikes?.find(({ at }) => at === index)}
              jolt={strikes?.at(-1)?.at === index ? undefined : strikes?.at(-1)}
              place={onPlace && ((view) => onPlace(index, view))}
              glow={glow === index}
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
            </ClueCard>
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
  center: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center", zIndex: 100 },
  congrats: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center", padding: 20, gap: 10 },
  congratsTitle: { fontSize: 26, fontWeight: "900", color: colors.text, textAlign: "center" },
  congratsText: { fontSize: 15, fontWeight: "700", color: colors.muted, textAlign: "center" },
  mark: { position: "absolute", top: "11%", right: "8%", opacity: 0.3 },
  wordBox: { flex: 1, alignSelf: "stretch", justifyContent: "center", alignItems: "center", paddingHorizontal: 10 },
  word: {
    fontWeight: "900", textAlign: "center" },
});
