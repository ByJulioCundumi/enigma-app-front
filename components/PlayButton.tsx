import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import Icon from "./Icon";

type Props = {
  label: string;
  /** Energía que cuesta; "free" para VIP. */
  cost: number | "free";
  disabled?: boolean;
  onPress: () => void;
};

export default function PlayButton({ label, cost, disabled, onPress }: Props) {
  const shine = useSharedValue(0);

  useEffect(() => {
    shine.set(withRepeat(withTiming(1, { duration: 2500, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(shine);
  }, [shine]);

  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(shine.get(), [0, 1], [-260, 260]) }, { rotate: "25deg" }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.outer, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <Animated.View pointerEvents="none" style={[styles.shineContainer, shineStyle]}>
        <LinearGradient
          colors={[
            "rgba(255,255,255,0.27)", "rgba(255,255,255,0.05)", "rgba(255,255,255,0.25)", "rgba(255,255,255,0.27)",
            "rgba(255,255,255,0.08)", "rgba(255,255,255,0.28)", "rgba(255,255,255,0.3)",
          ]}
          locations={[0, 0.2, 0.35, 0.5, 0.65, 0.8, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.shine}
        />
      </Animated.View>
      <View style={styles.content}>
        <Text style={styles.text}>{label}</Text>
        <View style={styles.cost}>
          <Icon name="bolt" size={14} color="#fff" />
          {cost === "free" ? (
            <Icon name="infinite" size={18} color="#fff" />
          ) : (
            <Text style={styles.costText}>{`-${cost}`}</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: 230, maxWidth: "100%", borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: "#ffffff6e",
    backgroundColor: "#ffc400", paddingVertical: 14, alignItems: "center", justifyContent: "center",
  },
  disabled: { opacity: 0.6 },
  pressed: { transform: [{ scale: 0.97 }] },
  content: { flexDirection: "row", alignItems: "center", gap: 10, zIndex: 2 },
  text: { color: "#fff", fontWeight: "900", fontSize: 18, letterSpacing: 1 },
  cost: {
    flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.25)", paddingHorizontal: 8,
    paddingVertical: 3, borderRadius: 10,
  },
  costText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  shineContainer: { position: "absolute", width: 20, height: 200, zIndex: 1 },
  shine: { flex: 1 },
});
