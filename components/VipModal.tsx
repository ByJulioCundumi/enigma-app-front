import { LinearGradient } from "expo-linear-gradient";
import { Image, StyleSheet, View } from "react-native";

import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { buyVip, DEFAULT_PRICE, restoreVip } from "@/services/vip";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button, { TextButton } from "./Button";
import { GiftCard } from "./FreeCard";
import Icon, { type IconName } from "./Icon";
import Message from "./Message";
import PlanCompare from "./PlanCompare";
import Popup from "./Popup";
import Shine from "./Shine";
import Txt from "./Txt";
import { colors } from "./theme";

/** Plus: sin comprar, qué cambia frente a jugar gratis; ya comprado, la tarjeta de miembro y el regalo. */
export default function VipModal({ onClose }: { onClose: () => void }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const isVip = useAppSelector((s) => s.vip.isVip);
  const { vipPrice, storeMessage, storeBusy } = useAppSelector((s) => s.ui);

  return (
    <Popup
      icon="crown"
      title={t("vipTitle")}
      subtitle={t(isVip ? "vipActive" : "vipSubtitle")}
      closable={!storeBusy}
      onClose={onClose}
    >
      {isVip ? (
        <>
          <MemberCard />
          <GiftCard />
          <View style={styles.perks}>
            {PERKS.map(({ icon, text }) => (
              <View key={text} style={styles.perk}>
                <Icon name={icon} size={20} color={colors.gold} />
                <Txt style={styles.perkText}>{t(text)}</Txt>
                <Icon name="check" size={20} color={colors.green} />
              </View>
            ))}
          </View>
        </>
      ) : (
        <PlanCompare />
      )}
      {storeMessage && <Message text={t(storeMessage.key)} ok={storeMessage.ok} />}
      {!isVip && (
        <View>
          <Button big label={t("buy", { p: vipPrice ?? DEFAULT_PRICE })} icon="crown" busy={storeBusy} onPress={() => dispatch(buyVip())} />
          <View style={styles.oneTime}>
            <Icon name="check" size={16} color={colors.green} />
            <Txt style={styles.oneTimeText}>{t("oneTime")}</Txt>
          </View>
          <TextButton label={t("restore")} disabled={storeBusy} onPress={() => dispatch(restoreVip())} />
        </View>
      )}
    </Popup>
  );
}

const PERKS: { icon: IconName; text: TextKey }[] = [
  { icon: "ban", text: "noAds" },
  { icon: "timer", text: "refillTitle" },
  { icon: "bolt", text: "boostTitle" },
];

/** La tarjeta de miembro: dorada, con el logo, y un brillo que la recorre. */
function MemberCard() {
  const t = useText();
  return (
    <View style={styles.cardEdge} accessible accessibilityLabel={`${t("plusOn")}. ${t("forever")}`}>
      <LinearGradient colors={["#fff0b3", "#ffcf3d", "#ffab1a"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.watermark}>
          <Icon name="crown" size={118} color="#ffffff59" />
        </View>
        <Shine every={4600} width={30} />
        <View style={styles.cardTop}>
          <Image source={require("../assets/images/logo.webp")} style={styles.logo} resizeMode="contain" />
          <View style={styles.active}>
            <Icon name="check" size={14} color={colors.green} />
            <Txt style={styles.activeText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t("plusOn")}</Txt>
          </View>
        </View>
        <Txt style={styles.forever} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t("forever")}</Txt>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  oneTime: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 9 },
  oneTimeText: { flexShrink: 1, color: colors.text, fontSize: 13, fontWeight: "800", textAlign: "center" },

  cardEdge: { borderRadius: 24, backgroundColor: colors.goldEdge, paddingBottom: 5 },
  card: {
    minHeight: 122, justifyContent: "space-between", padding: 15, borderRadius: 24, borderWidth: 2, borderColor: "#ffdc70", overflow: "hidden",
  },
  watermark: { position: "absolute", right: -14, bottom: -26, transform: [{ rotate: "-14deg" }] },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  logo: { width: 128, height: 128 * 0.3 },
  active: {
    flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12,
    backgroundColor: colors.navy,
  },
  activeText: { flexShrink: 1, color: "#fff", fontSize: 12, fontWeight: "900" },
  forever: { color: colors.navy, fontSize: 21, lineHeight: 27, fontWeight: "900" },

  perks: { borderRadius: 20, backgroundColor: colors.well, paddingHorizontal: 14, paddingVertical: 4 },
  perk: { minHeight: 42, flexDirection: "row", alignItems: "center", gap: 11 },
  perkText: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: "800" },
});
