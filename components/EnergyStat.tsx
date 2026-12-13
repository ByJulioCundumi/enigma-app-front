import { Pressable, StyleSheet, View } from "react-native";

import { useCountdown } from "@/hooks/useCountdown";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon from "./Icon";
import Txt from "./Txt";
import { colors, formatNumber, formatTime, shadow } from "./theme";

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
      <Icon name="bolt" size={16} color={colors.gold} />
      {isVip ? (
        <Icon name="infinite" size={22} color={colors.text} />
      ) : (
        <>
          <Txt style={styles.value}>{cooldownEndsAt === null ? formatNumber(energy) : formatTime(seconds)}</Txt>
          <View style={styles.plus}>
            <Icon name="add" size={15} color="#fff" />
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    height: 40, minWidth: 78, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingLeft: 11,
    paddingRight: 8, borderRadius: 20, backgroundColor: colors.well, borderWidth: 1, borderColor: colors.line, ...shadow,
  },
  pressed: { opacity: 0.8 },
  value: { color: colors.text, fontSize: 15, fontWeight: "900", fontVariant: ["tabular-nums"] },
  plus: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue },
});
