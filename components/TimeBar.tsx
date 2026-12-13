import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import Icon from "./Icon";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, formatTime } from "./theme";

type Props = { timeLeft: number; totalTime: number };

/** Cada tramo del reloj: cara y canto de la ficha, y el degradado de la barra (claro arriba). */
const LOOKS = {
  calm: { face: colors.green, edge: colors.greenEdge, fill: ["#8af5b8", colors.green] },
  hurry: { face: colors.gold, edge: colors.goldEdge, fill: ["#ffe58a", colors.gold] },
  late: { face: colors.red, edge: colors.redEdge, fill: ["#ff9aa5", colors.red] },
} as const;

/**
 * El reloj de la partida, a todo lo ancho: una ficha con el cronómetro y una barra en canal que pasa de verde a
 * dorado y a rojo. En el último cuarto, la cifra late para avisar sin asustar.
 */
export default function TimeBar({ timeLeft, totalTime }: Props) {
  // Con tiempo extra el total crece, así la barra nunca pasa del 100 %.
  const progress = totalTime > 0 ? Math.min(1, Math.max(0, timeLeft / totalTime)) : 0;
  const stage = progress > 0.5 ? "calm" : progress > 0.25 ? "hurry" : "late";
  const look = LOOKS[stage];
  const late = stage === "late" && timeLeft > 0;

  const beat = useSharedValue(0);
  useEffect(() => {
    if (!late) {
      cancelAnimation(beat);
      beat.set(withTiming(0, { duration: 150 }));
      return;
    }
    beat.set(withRepeat(withTiming(1, { duration: 500, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(beat);
  }, [late, beat]);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: 1 + beat.get() * 0.12 }] }));

  return (
    <View style={styles.panel} accessible accessibilityRole="timer" accessibilityLabel={formatTime(timeLeft)}>
      <Tile size={38} look={{ face: look.face, edge: look.edge, ink: colors.navy }}>
        <Icon name="timer" size={21} color={colors.navy} />
      </Tile>
      <View style={styles.track}>
        {progress > 0 && (
          <View style={[styles.fill, { width: `${progress * 100}%` }]}>
            <LinearGradient colors={look.fill} style={StyleSheet.absoluteFill} />
            <View style={styles.shine} />
          </View>
        )}
      </View>
      <Animated.View style={[styles.timeBox, pulse]}>
        <Txt style={[styles.time, late && styles.lateTime]}>{formatTime(timeLeft)}</Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7, paddingLeft: 7, paddingRight: 12,
    borderRadius: 24, backgroundColor: colors.well, borderWidth: 1.5, borderColor: "#ffffff1f",
  },
  // Canal hundido: fondo oscuro, borde claro y un hueco para que la barra no toque el borde.
  track: {
    flex: 1, height: 20, padding: 3, borderRadius: 10, backgroundColor: colors.hole, borderWidth: 1, borderColor: "#ffffff1a",
  },
  fill: { height: "100%", minWidth: 8, borderRadius: 7, overflow: "hidden" },
  shine: { position: "absolute", top: 2, left: 6, right: 6, height: 4, borderRadius: 2, backgroundColor: "#ffffff80" },
  timeBox: { minWidth: 52, alignItems: "flex-end" },
  time: { color: "#fff", fontSize: 21, fontWeight: "900", fontVariant: ["tabular-nums"] },
  lateTime: { color: "#ffb3bb" },
});
