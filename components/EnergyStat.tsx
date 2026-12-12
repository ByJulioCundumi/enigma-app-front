import { Pressable, StyleSheet, Text, View } from "react-native";

import { useCountdown } from "@/hooks/useCountdown";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon from "./Icon";
import { colors, formatTime } from "./theme";

const compact = (n: number) => (n >= 10_000 ? `${Math.floor(n / 1000)}K` : String(n));

/** Contador de energía. Durante la espera muestra el tiempo que falta; con VIP, infinito. */
export default function EnergyStat() {
  const t = useText();
  const dispatch = useAppDispatch();
  const isVip = useAppSelector((s) => s.vip.isVip);
  const { energy, cooldownEndsAt } = useAppSelector((s) => s.energy);
  const seconds = useCountdown(isVip ? null : cooldownEndsAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("energy")}: ${isVip ? "∞" : energy}`}
      hitSlop={6}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal(isVip ? "vip" : "energy"));
      }}
      style={({ pressed }) => [styles.badge, pressed && styles.pressed]}
    >
      <View style={styles.round}>
        <Icon name="bolt" size={10} color="#fff" />
      </View>
      {isVip ? (
        <Icon name="infinite" size={22} color="#fff" />
      ) : (
        <>
          <Text style={styles.value}>{cooldownEndsAt === null ? compact(energy) : formatTime(seconds)}</Text>
          <View style={styles.plus}>
            <Icon name="add" size={13} color="#fff" />
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    height: 36, minWidth: 70, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingHorizontal: 10, borderRadius: 20, backgroundColor: colors.energy, borderWidth: 1,
    borderColor: "rgba(255,92,124,0.35)",
  },
  pressed: { opacity: 0.85 },
  round: {
    width: 17.5, height: 17.5, borderRadius: 10, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.energyDark,
  },
  value: { color: "#fff", fontSize: 13, fontWeight: "900", fontVariant: ["tabular-nums"] },
  plus: {
    width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.energyDeep,
  },
});
