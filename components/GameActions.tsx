import { Pressable, StyleSheet, Text, View } from "react-native";

import { useText } from "@/i18n/useText";
import Icon from "./Icon";

type Props = {
  /** Energía de cada ayuda; "free" para VIP. */
  cost: number | "free";
  disabled?: boolean;
  hintDisabled: boolean;
  timeDisabled: boolean;
  onClear: () => void;
  onHint: () => void;
  onAddTime: () => void;
};

export default function GameActions({ cost, disabled, hintDisabled, timeDisabled, onClear, onHint, onAddTime }: Props) {
  const t = useText();
  const price = (
    <View style={styles.badge}>
      <Icon name="bolt" size={10} color="#fff" />
      {cost === "free" ? <Icon name="infinite" size={13} color="#fff" /> : <Text style={styles.badgeText}>{cost}</Text>}
    </View>
  );

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("clear")}
        disabled={disabled}
        onPress={onClear}
        style={({ pressed }) => [styles.button, styles.clear, disabled && styles.off, pressed && styles.pressed]}
      >
        <Icon name="clearAll" size={24} color="#fff" />
      </Pressable>
      <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("hint")}
          disabled={disabled || hintDisabled}
          onPress={onHint}
          style={({ pressed }) => [styles.button, styles.hint, (disabled || hintDisabled) && styles.off, pressed && styles.pressed]}
        >
          <Icon name="hint" size={24} color="#fff" />
          {price}
        </Pressable>
      <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("moreTime")}
          disabled={disabled || timeDisabled}
          onPress={onAddTime}
          style={({ pressed }) => [styles.button, styles.time, (disabled || timeDisabled) && styles.off, pressed && styles.pressed]}
        >
          <Icon name="addTime" size={23} color="#fff" />
          {price}
        </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", gap: 10, width: "100%" },
  button: {
    flex: 1, height: 42, borderRadius: 12, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8,
    borderBottomWidth: 4,
  },
  clear: { backgroundColor: "#ef4444", borderBottomColor: "#b91c1c" },
  hint: { backgroundColor: "#f59e0b", borderBottomColor: "#b45309" },
  time: { backgroundColor: "#22c55e", borderBottomColor: "#15803d" },
  off: { backgroundColor: "#334155", borderBottomColor: "#1e293b", opacity: 0.6 },
  pressed: { opacity: 0.85, borderBottomWidth: 1, marginTop: 3 },
  badge: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2, paddingHorizontal: 7, paddingVertical: 2,
    borderRadius: 9, backgroundColor: "#00000033",
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
});
