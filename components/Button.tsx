import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import { playEffect } from "@/services/sound";
import Icon, { type IconName } from "./Icon";
import { colors } from "./theme";

type Props = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  color?: string;
  textColor?: string;
  /** Energía que cuesta; "free" con energía ilimitada. */
  cost?: number | "free";
  busy?: boolean;
  disabled?: boolean;
  /** Solo texto, sin fondo. */
  plain?: boolean;
  /** Botón principal: redondeado, con borde y brillo que lo recorre. */
  shine?: boolean;
};

export default function Button({
  label, onPress, icon, color = colors.blue, textColor = "#fff", cost, busy, disabled, plain, shine,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        plain ? styles.plain : { backgroundColor: color },
        shine && styles.main,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {shine && <Shine />}
      {busy ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={textColor} />}
          <Text style={[styles.label, plain && styles.plainLabel, shine && styles.mainLabel, { color: textColor }]}>
            {label}
          </Text>
          {cost !== undefined && (
            <View style={styles.cost}>
              <Icon name="bolt" size={13} color="#fff" />
              {cost === "free" ? (
                <Icon name="infinite" size={17} color="#fff" />
              ) : (
                <Text style={styles.costText}>-{cost}</Text>
              )}
            </View>
          )}
        </>
      )}
    </Pressable>
  );
}

function Shine() {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withRepeat(withTiming(1, { duration: 2500, easing: Easing.linear }), -1));
    return () => cancelAnimation(progress);
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.get(), [0, 1], [-260, 260]) }, { rotate: "25deg" }],
  }));

  return (
    <Animated.View style={[styles.shine, style]}>
      <LinearGradient
        colors={["rgba(255,255,255,0.27)", "rgba(255,255,255,0.05)", "rgba(255,255,255,0.27)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0.3)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.fill}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16,
  },
  main: { minHeight: 56, borderRadius: 24, borderWidth: 1, borderColor: "#ffffff6e", overflow: "hidden" },
  plain: { minHeight: 46 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  disabled: { opacity: 0.45 },
  label: { fontSize: 16, fontWeight: "900", textAlign: "center", flexShrink: 1 },
  mainLabel: { fontSize: 18, letterSpacing: 1 },
  plainLabel: { fontSize: 14, fontWeight: "700" },
  cost: {
    flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 10, backgroundColor: "rgba(0,0,0,0.25)",
  },
  costText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  shine: { position: "absolute", width: 20, height: 200, top: -72, pointerEvents: "none" },
  fill: { flex: 1 },
});
