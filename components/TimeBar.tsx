import { StyleSheet, Text, View } from "react-native";

import { colors, formatTime } from "./theme";
import Icon from "./Icon";

type Props = { timeLeft: number; totalTime: number };

export default function TimeBar({ timeLeft, totalTime }: Props) {
  // Con tiempo extra el total crece, así la barra nunca pasa del 100 %.
  const progress = totalTime > 0 ? Math.min(1, Math.max(0, timeLeft / totalTime)) : 0;
  const color = progress > 0.5 ? colors.green : progress > 0.25 ? colors.orange : colors.red;

  return (
    <View style={styles.container} accessible accessibilityRole="timer" accessibilityLabel={formatTime(timeLeft)}>
      <Icon name="timer" size={19} color="#fff" />
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.time}>{formatTime(timeLeft)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  track: { flex: 1, height: 10, borderRadius: 10, overflow: "hidden", backgroundColor: colors.line },
  fill: { height: "100%", borderRadius: 10 },
  time: { minWidth: 42, color: "#fff", fontSize: 16, fontWeight: "700", textAlign: "right", fontVariant: ["tabular-nums"] },
});
