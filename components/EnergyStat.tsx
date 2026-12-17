import { Pressable, StyleSheet, View } from "react-native";

import { useCountdown } from "@/hooks/useCountdown";
import { useGiftCountdown } from "@/hooks/useGiftCountdown";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon from "./Icon";
import Txt from "./Txt";
import { colors, formatNumber, formatTime, shadow } from "./theme";

/** Contador de energía. Durante la espera muestra el tiempo que falta (con VIP, como mucho 10 segundos). */
export default function EnergyStat() {
  const t = useText();
  const dispatch = useAppDispatch();
  const { energy, cooldownEndsAt } = useAppSelector((s) => s.energy);
  const seconds = useCountdown(cooldownEndsAt);
  const isVip = useAppSelector((s) => s.vip.isVip);
  // Punto dorado, discreto: avisa de que el regalo de Plus está listo: se reclama a mano en la ventana de energía.
  const giftSeconds = useGiftCountdown();
  const giftReady = isVip && giftSeconds === 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("energy")}: ${energy}`}
      hitSlop={6}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal("energy"));
      }}
      style={({ pressed }) => [styles.badge, pressed && styles.pressed]}
    >
      <Icon name="bolt" size={16} color={colors.gold} />
      <Txt style={styles.value}>{cooldownEndsAt === null ? formatNumber(energy) : formatTime(seconds)}</Txt>
      <View style={styles.plus}>
        <Icon name="add" size={15} color="#fff" />
      </View>
      {giftReady && <View style={styles.dot} accessibilityLabel={t("claimGift")} />}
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
  dot: {
    position: "absolute", top: 0, right: 2, width: 11, height: 11, borderRadius: 6, backgroundColor: colors.gold,
    borderWidth: 2, borderColor: colors.navy,
  },
  plus: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue },
});
