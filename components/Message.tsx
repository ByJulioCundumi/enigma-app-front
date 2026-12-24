import { StyleSheet, View } from "react-native";

import Icon from "./Icon";
import Txt from "./Txt";
import { colors } from "./theme";

/** Aviso dentro de una ventana: verde si salió bien, rosado si no. */
export default function Message({ text, ok }: { text: string; ok: boolean }) {
  const color = ok ? "#7dffb3" : "#ffc2c8";
  return (
    <View style={styles.message} accessibilityLiveRegion="polite">
      <Icon name={ok ? "check" : "alert"} size={18} color={color} />
      <Txt style={[styles.messageText, { color }]}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 10, borderRadius: 14,
    backgroundColor: colors.well,
  },
  messageText: { flexShrink: 1, fontSize: 14, fontWeight: "800", textAlign: "center" },
});
