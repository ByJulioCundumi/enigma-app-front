import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { GIFT_REWARD, GIFT_TEXT } from "@/data/energy";
import { useGiftCountdown } from "@/hooks/useGiftCountdown";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { claimEnergyGift } from "@/store/slices";
import { useAppDispatch } from "@/store/store";
import Icon, { type IconName } from "./Icon";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, formatTime } from "./theme";

type FreeProps = {
  icon: IconName;
  title: string;
  detail: string;
  reward: number;
  /** Lo que dice el botón: gratis, reclamar o lo que falta. */
  action: string;
  label: string;
  /** El regalo aún no está listo: se ve tranquilo, no roto. */
  resting?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** La energía que no cuesta dinero. Una ficha azul muy clara, de la familia de las pistas: destaca y no se confunde con la tienda, que es dorada. */
export default function FreeCard({ icon, title, detail, reward, action, label, resting, busy, disabled, onPress }: FreeProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.freeEdge, resting && styles.restingEdge]}
    >
      {({ pressed }) => (
        <View style={[styles.freeFace, resting && styles.restingFace, pressed && styles.pressed]}>
          <View>
            <Tile size={52} look="gold">
              <Icon name={icon} size={27} color={colors.navy} />
            </Tile>
            <View style={styles.reward}>
              <Txt style={styles.rewardText}>{`+${reward}`}</Txt>
            </View>
          </View>
          <View style={styles.freeTexts}>
            <Txt style={[styles.freeTitle, resting && styles.restingText]} numberOfLines={2}>{title}</Txt>
            <Txt style={[styles.freeDetail, resting && styles.restingText]} numberOfLines={4}>{detail}</Txt>
          </View>
          <View style={styles.freeAction}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Txt style={styles.freeActionText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{action}</Txt>
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** El regalo de Plus: se reclama a mano cada cierto tiempo; mientras tanto enseña lo que falta. */
export function GiftCard({ disabled }: { disabled?: boolean }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const seconds = useGiftCountdown();
  const resting = seconds > 0;
  return (
    <FreeCard
      icon="star"
      title={t("gift")}
      detail={t("giftPerk", GIFT_TEXT)}
      reward={GIFT_REWARD}
      action={resting ? formatTime(seconds) : t("claim")}
      label={resting ? t("nextGift", { t: formatTime(seconds) }) : t("claimGift")}
      resting={resting}
      disabled={resting || disabled}
      onPress={() => {
        playEffect("win");
        dispatch(claimEnergyGift());
      }}
    />
  );
}

const styles = StyleSheet.create({
  pressed: { transform: [{ translateY: 3 }] },
  freeEdge: { borderRadius: 22, backgroundColor: "#7f9ee6", paddingBottom: 5 },
  freeFace: {
    flexDirection: "row", alignItems: "center", gap: 15, padding: 10, paddingLeft: 12, borderRadius: 22, backgroundColor: "#cfddff",
  },
  restingEdge: { backgroundColor: colors.softEdge },
  restingFace: { backgroundColor: colors.soft },
  restingText: { color: "#fff" },
  reward: {
    position: "absolute", right: -10, bottom: -5, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 9, backgroundColor: colors.navy,
  },
  rewardText: { color: colors.gold, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  freeTexts: { flex: 1, gap: 1 },
  freeTitle: { color: colors.navy, fontSize: 16, lineHeight: 20, fontWeight: "900" },
  freeDetail: { color: colors.navy, fontSize: 12, lineHeight: 15, fontWeight: "700" },
  freeAction: {
    minWidth: 62, maxWidth: 96, minHeight: 36, alignItems: "center", justifyContent: "center", paddingHorizontal: 10, borderRadius: 13,
    backgroundColor: colors.blue, borderBottomWidth: 3, borderBottomColor: colors.blueEdge,
  },
  freeActionText: { color: "#fff", fontSize: 14, fontWeight: "900", fontVariant: ["tabular-nums"] },
});
