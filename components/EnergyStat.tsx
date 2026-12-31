import { Pressable, StyleSheet } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { useCountdown } from "@/hooks/useCountdown";
import { useFrame } from "@/hooks/useFrame";
import { useGiftCountdown } from "@/hooks/useGiftCountdown";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import GiftIcon from "./GiftIcon";
import Icon from "./Icon";
import Txt from "./Txt";
import { colors, formatNumber, formatTime, shadow } from "./theme";

/** Contador de energía. Durante la espera muestra el tiempo que falta (con VIP, como mucho 10 segundos). */
export default function EnergyStat({ background = colors.well, tight }: { background?: string; /** Con cuatro cifras o más, se aprieta: en la partida deja sitio al nivel. */ tight?: boolean }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const { still } = useFrame();
  const { energy, cooldownEndsAt } = useAppSelector((s) => s.energy);
  const seconds = useCountdown(cooldownEndsAt);
  const isVip = useAppSelector((s) => s.vip.isVip);
  // Con el regalo de Plus listo, el «+» se vuelve un regalo dorado hasta que se reclama en la ventana de energía.
  const giftSeconds = useGiftCountdown();
  const giftReady = isVip && giftSeconds === 0;
  const value = cooldownEndsAt === null ? formatNumber(energy) : formatTime(seconds);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("energy")}: ${energy}${giftReady ? `. ${t("claimGift")}` : ""}`}
      hitSlop={6}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal("energy"));
      }}
      style={({ pressed }) => [styles.badge, { backgroundColor: background }, tight && value.length > 3 && styles.tight, pressed && styles.pressed]}
    >
      <Icon name="bolt" size={16} color={colors.gold} />
      <Txt allowFontScaling={false} numberOfLines={1} style={styles.value}>{value}</Txt>
      <Animated.View key={giftReady ? "gift" : "add"} entering={still ? undefined : ZoomIn.duration(240)} style={[styles.plus, giftReady && styles.gift]}>
        {giftReady ? <GiftIcon size={15} color={colors.navy} /> : <Icon name="add" size={15} color="#fff" />}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    height: 40, minWidth: 78, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingLeft: 11,
    paddingRight: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.line, ...shadow,
  },
  tight: { gap: 4, paddingLeft: 8, paddingRight: 6 },
  pressed: { opacity: 0.8 },
  value: { color: colors.text, fontSize: 15, fontWeight: "900", fontVariant: ["tabular-nums"] },
  plus: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue },
  gift: { backgroundColor: colors.gold },
});
