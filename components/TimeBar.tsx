import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import Icon from "./Icon";
import Txt from "./Txt";
import { formatTime } from "./theme";

type Props = { timeLeft: number; totalTime: number };

/** Cada tramo del reloj: el relleno (claro arriba), su canto y el color del icono. */
const LOOKS = {
  calm: { fill: ["#6ff0a8", "#25c06b"], edge: "#15854a", icon: "#15854a" },
  hurry: { fill: ["#ffdf70", "#ffb300"], edge: "#c47a00", icon: "#b36b00" },
  late: { fill: ["#ff8797", "#ee2f48"], edge: "#a3152b", icon: "#c81f38" },
} as const;

/**
 * El reloj de la partida: una sola cápsula a todo lo ancho que se vacía sin saltos, de verde a dorado y a rojo. El
 * cronómetro va dentro, a la izquierda, y la cifra grande en el centro, siempre en el mismo sitio.
 */
export default function TimeBar({ timeLeft, totalTime }: Props) {
  // Con tiempo extra el total crece, así la barra nunca pasa del 100 %.
  const progress = totalTime > 0 ? Math.min(1, Math.max(0, timeLeft / totalTime)) : 0;
  const stage = progress > 0.5 ? "calm" : progress > 0.25 ? "hurry" : "late";
  const look = LOOKS[stage];

  // La cifra cambia una vez por segundo; la barra recorre ese segundo poco a poco.
  const shown = useSharedValue(progress);
  useEffect(() => {
    shown.set(withTiming(progress, { duration: 1000, easing: Easing.linear }));
  }, [progress, shown]);
  // La barra no cambia de ancho: se desliza hacia la izquierda, por debajo del cronómetro. Cambiar el ancho obligaría a
  // recolocar la pantalla en cada fotograma durante todo el nivel.
  const full = useSharedValue(0);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (shown.get() - 1) * full.get() }] }));

  return (
    <View
      style={[styles.frame, stage === "late" && styles.lateFrame]}
      accessible
      accessibilityRole="timer"
      accessibilityLabel={formatTime(timeLeft)}
    >
      <View style={styles.channel}>
        {/* El relleno acaba siempre debajo del cronómetro: nunca queda una punta suelta. */}
        <View style={styles.range}>
          <Animated.View
            style={[styles.fill, { backgroundColor: look.edge }, fill]}
            onLayout={(e) => full.set(e.nativeEvent.layout.width)}
          >
            <LinearGradient colors={look.fill} style={styles.face} />
            <View style={styles.shine} />
          </Animated.View>
        </View>
        <View style={[styles.start, { backgroundColor: look.edge }]}>
          <LinearGradient colors={look.fill} style={styles.startFace} />
        </View>
      </View>
      <View style={styles.clock}>
        <Icon name="timer" size={22} color={look.icon} />
      </View>
      <View style={styles.center}>
        <Txt allowFontScaling={false} style={styles.time}>
          {formatTime(timeLeft)}
        </Txt>
      </View>
    </View>
  );
}

const HEIGHT = 44;
const BORDER = 3;
const INNER = HEIGHT - BORDER * 2;

const styles = StyleSheet.create({
  frame: { height: HEIGHT, borderRadius: HEIGHT / 2, borderWidth: BORDER, borderColor: "#ffffff", backgroundColor: "#170a4d" },
  lateFrame: { borderColor: "#ffc2ca" },
  channel: { ...StyleSheet.absoluteFill, borderRadius: INNER / 2, overflow: "hidden" },
  start: { position: "absolute", left: 0, top: 0, bottom: 0, width: INNER / 2 + 2, overflow: "hidden" },
  startFace: { height: INNER - 4 },
  range: { position: "absolute", left: INNER / 2, right: 0, top: 0, bottom: 0 },
  fill: { height: "100%", borderTopRightRadius: INNER / 2, borderBottomRightRadius: INNER / 2, overflow: "hidden" },
  // El canto oscuro asoma por abajo, como en las fichas y los botones.
  face: { height: INNER - 4, borderBottomRightRadius: INNER / 2 },
  shine: { position: "absolute", top: 5, left: INNER / 2 + 2, right: 14, height: 5, borderRadius: 3, backgroundColor: "#ffffff73" },
  clock: {
    position: "absolute", left: 3, top: 3, width: INNER - 6, height: INNER - 6, borderRadius: INNER / 2, alignItems: "center",
    justifyContent: "center", backgroundColor: "#fff",
  },
  center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  time: {
    color: "#fff", fontSize: 23, lineHeight: 29, fontWeight: "900", letterSpacing: 0.5, fontVariant: ["tabular-nums"],
    textShadowColor: "#170a4dcc", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3,
  },
});
