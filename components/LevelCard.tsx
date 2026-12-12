import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Reanimated, {
  cancelAnimation, Easing as REasing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import { useText } from "@/i18n/useText";
import Icon from "./Icon";

type Props = {
  number: number;
  clues: readonly string[];
  completed?: boolean;
  /** Insignia "Nv. n" encima de la tarjeta; en el juego va junto al tiempo. */
  showBadge?: boolean;
  /** Medidas de la tarjeta; las calcula la pantalla según el espacio libre. */
  width: number;
  height: number;
};

const CLUE_COLORS = [
  ["#84d4ff", "#3dc2ff"],
  ["#ffec8e", "#ffd54f"],
  ["#92ffb6", "#59e78f"],
  ["#d0a7ff", "#b388ff"],
] as const;

/** Medidas de una tarjeta que quepa en el hueco dado (ancho x alto, sin contar la insignia del nivel). */
export const cardSize = (maxWidth: number, maxHeight: number) => {
  // Casi cuadrada (alto = 90 % del ancho): si falta alto, se estrecha en vez de aplastarse.
  const height = Math.max(150, Math.min(maxWidth * 0.9, maxHeight, 430));
  const width = Math.min(maxWidth, 480, height / 0.9);
  return { width, height };
};

export const LEVEL_BADGE_HEIGHT = 46;

export default memo(function LevelCard({ number, clues, completed, showBadge = true, width, height }: Props) {
  const t = useText();
  const boxWidth = width * 0.42;
  const boxHeight = height * 0.4;
  const gapX = (width - boxWidth * 2) / 3;
  const gapY = (height - boxHeight * 2) / 3;
  const scale = Math.min(1.25, Math.max(0.8, boxHeight / 100));

  const positions = [
    { x: gapX, y: gapY },
    { x: gapX * 2 + boxWidth, y: gapY },
    { x: gapX * 2 + boxWidth, y: gapY * 2 + boxHeight },
    { x: gapX, y: gapY * 2 + boxHeight },
  ];

  // Cada tarjeta guarda en qué hueco está; al cambiar de nivel giran una posición.
  const order = useRef([0, 1, 2, 3]);
  const [animated] = useState(() => positions.map((p) => new Animated.ValueXY(p)));
  const previous = useRef(number);

  // Si cambia el tamaño de la pantalla, las tarjetas se recolocan sin animación.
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
    <View style={styles.wrapper}>
      {showBadge && <LevelBadge number={number} />}

      <View style={[styles.card, { width, height }]}>
        {completed ? (
          <View style={styles.congrats}>
            <Text style={styles.congratsTitle}>{`🎉 ${t("congrats")} 🎉`}</Text>
            <Text style={styles.congratsText}>{t("allDone")}</Text>
          </View>
        ) : (
          clues.slice(0, 4).map((clue, index) => (
            <Animated.View
              key={index}
              style={[
                styles.clue,
                {
                  width: boxWidth,
                  height: boxHeight,
                  borderRadius: 16 * scale,
                  transform: [{ translateX: animated[index].x }, { translateY: animated[index].y }],
                },
              ]}
            >
              <LinearGradient style={styles.gradient} colors={CLUE_COLORS[index]}>
                <View style={[styles.shine, { width: 50 * scale, height: 50 * scale, borderRadius: 25 * scale }]} />
                <View style={[styles.shineB, { width: 50 * scale, height: 50 * scale, borderRadius: 25 * scale }]} />
                <View style={styles.mark}>
                  <FloatingLens size={72 * scale} duration={1200 + index * 120} />
                </View>
                <View style={styles.wordBox}>
                  <Text
                    style={[styles.word, { fontSize: 16 * scale }]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {clue}
                  </Text>
                </View>
              </LinearGradient>
            </Animated.View>
          ))
        )}
        {!completed && <Medallion size={Math.round(Math.max(34, Math.min(54, Math.min(gapX, gapY) * 2.4)))} />}
      </View>
    </View>
  );
});

/** Insignia con el número de nivel. */
export function LevelBadge({ number, compact }: { number: number; compact?: boolean }) {
  const t = useText();
  return (
    <View style={[styles.badge, compact && styles.badgeCompact]}>
      <Icon name="rank" size={compact ? 13 : 15} color="#FFD700" />
      <View style={styles.levelChip}>
        <Text style={styles.levelText}>{t("levelShort", { n: number })}</Text>
      </View>
    </View>
  );
}

/** Lupa de fondo de cada pista: sube y baja sin fin, de ida y vuelta, sin saltos al repetir. */
function FloatingLens({ size, duration }: { size: number; duration: number }) {
  const float = useSharedValue(0);

  useEffect(() => {
    float.set(withRepeat(withTiming(1, { duration, easing: REasing.inOut(REasing.sin) }), -1, true));
    return () => cancelAnimation(float);
  }, [float, duration]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -5 + float.get() * 10 }, { scale: 0.95 + float.get() * 0.1 }],
  }));

  return (
    <Reanimated.View style={[styles.lens, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx={42} cy={42} r={30} fill="#fff" fillOpacity={0.35} stroke="#fff" strokeWidth={9} />
        <Path d="M25 41A17 17 0 0 1 41 25" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
        <Path d="M68 68L88 88" stroke="#fff" strokeWidth={14} strokeLinecap="round" />
      </Svg>
    </Reanimated.View>
  );
}

/** Medallón dorado con "?" en el centro de las pistas, como el del ícono: flota y brilla suavemente. */
function Medallion({ size }: { size: number }) {
  const float = useSharedValue(0);

  useEffect(() => {
    float.set(withRepeat(withTiming(1, { duration: 1600, easing: REasing.inOut(REasing.sin) }), -1, true));
    return () => cancelAnimation(float);
  }, [float]);

  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: -3 + float.get() * 6 }, { rotate: `${-6 + float.get() * 12}deg` }],
  }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.35 + float.get() * 0.4, transform: [{ scale: 1 + float.get() * 0.18 }] }));

  return (
    <View style={styles.center} pointerEvents="none">
      <Reanimated.View style={[styles.glow, { width: size * 1.5, height: size * 1.5, borderRadius: size }, glow]} />
      <Reanimated.View style={body}>
        <LinearGradient
          colors={["#25397a", "#0d1838"]}
          style={[styles.medallion, { width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(2.5, size / 16) }]}
        >
          <Text allowFontScaling={false} style={[styles.medallionText, { fontSize: size * 0.62, lineHeight: size * 0.78 }]}>
            ?
          </Text>
        </LinearGradient>
      </Reanimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: "center" },
  badge: {
    flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 12,
    borderRadius: 999, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)",
  },
  badgeCompact: { marginBottom: 0, paddingHorizontal: 8, paddingVertical: 4, gap: 6 },
  levelChip: { backgroundColor: "rgba(255,255,255,0.15)", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  levelText: { color: "#fff", fontSize: 11, fontWeight: "700", letterSpacing: 0.3 },
  card: {
    borderRadius: 26, overflow: "hidden", backgroundColor: "#ffffff18", borderWidth: 1, borderColor: "rgba(0,0,0,0.04)",
  },
  center: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center", zIndex: 100 },
  glow: { position: "absolute", backgroundColor: "#ffd70040" },
  medallion: {
    alignItems: "center", justifyContent: "center", borderColor: "#ffc400", elevation: 6,
    shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },
  medallionText: {
    color: "#ffd000", fontWeight: "900", textAlign: "center",
    textShadowColor: "#a35f00", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0,
  },
  congrats: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center", padding: 20 },
  congratsTitle: { fontSize: 25, fontWeight: "900", color: "#17ccbd", marginBottom: 10, textAlign: "center" },
  congratsText: { fontSize: 14, color: "#fff", textAlign: "center" },
  clue: { position: "absolute", overflow: "hidden", borderWidth: 2, borderColor: "rgba(255,255,255,0.85)" },
  gradient: { flex: 1 },
  mark: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center" },
  lens: { opacity: 0.4 },
  wordBox: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 10 },
  word: {
    fontWeight: "900", textAlign: "center", color: "#fff",
    textShadowColor: "rgba(0,0,0,0.16)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4,
  },
  shine: { position: "absolute", top: -20, left: -20, backgroundColor: "rgba(255,255,255,0.35)" },
  shineB: { position: "absolute", bottom: -18, right: -18, backgroundColor: "rgba(255,255,255,0.25)" },
});
