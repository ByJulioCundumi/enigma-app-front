import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { COOLDOWN_MS, GIFT_REWARD, GIFT_TEXT, levelReward, VIP_COOLDOWN_MS } from "@/data/energy";
import { useText } from "@/i18n/useText";
import Icon, { type IconName } from "./Icon";
import Shine from "./Shine";
import Txt from "./Txt";
import { colors } from "./theme";

type Value = { icon: IconName; value?: string; text: string };

/** Dos planes, uno al lado del otro, con las mismas cuatro líneas a la misma altura. El de Plus, dorado y un poco más alto.
 * Sale en la ventana de Plus y en el anuncio propio. */
export default function PlanCompare() {
  const t = useText();
  const free: Value[] = [
    { icon: "play", text: t("withAds") },
    { icon: "timer", value: t("minutes", { n: COOLDOWN_MS / 60_000 }), text: t("cmpRefill") },
    { icon: "bolt", value: `+${levelReward(false)}`, text: t("cmpLevel") },
    { icon: "star", value: "0", text: t("cmpGift", GIFT_TEXT) },
  ];
  const plus: Value[] = [
    { icon: "ban", text: t("noAds") },
    { icon: "timer", value: t("seconds", { n: VIP_COOLDOWN_MS / 1000 }), text: t("cmpRefill") },
    { icon: "bolt", value: `+${levelReward(true)}`, text: t("cmpLevel") },
    { icon: "star", value: `+${GIFT_REWARD}`, text: t("cmpGift", GIFT_TEXT) },
  ];
  return (
    <View style={styles.plans}>
      <View style={styles.freePlan}>
        <View style={styles.planHead}>
          <Txt style={styles.freeName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t("free")}</Txt>
        </View>
        {free.map((line) => (
          <PlanLine key={line.text} {...line} />
        ))}
      </View>
      <View style={styles.plusEdge}>
        <LinearGradient colors={["#ffe27a", "#ffc928", "#ffb21f"]} style={styles.plusPlan}>
          <Shine every={4200} width={26} />
          <View style={[styles.planHead, styles.plusHead]}>
            <Icon name="crown" size={20} color={colors.gold} />
            <Txt style={styles.plusName}>Plus</Txt>
          </View>
          {plus.map((line) => (
            <PlanLine key={line.text} plus {...line} />
          ))}
        </LinearGradient>
      </View>
    </View>
  );
}

function PlanLine({ icon, value, text, plus }: Value & { plus?: boolean }) {
  return (
    <View style={[styles.line, plus && styles.plusLine]} accessible accessibilityLabel={value ? `${text}: ${value}` : text}>
      <Icon name={icon} size={plus ? 22 : 19} color={plus ? colors.navy : "#8fa9ea"} />
      <View style={styles.lineTexts}>
        {value !== undefined && (
          <Txt style={[styles.value, plus && styles.plusValue]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Txt>
        )}
        <Txt style={[styles.lineText, value === undefined && styles.loneText, plus && styles.plusText]} numberOfLines={2}>{text}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Las líneas miden lo mismo en los dos planes: así cada ventaja queda frente a la suya.
  plans: { flexDirection: "row", alignItems: "stretch", marginTop: 4 },
  freePlan: {
    flex: 1, marginTop: 8, marginBottom: 8, paddingBottom: 4, borderTopLeftRadius: 20, borderBottomLeftRadius: 20, backgroundColor: "#12297f",
    borderWidth: 1.5, borderRightWidth: 0, borderColor: colors.line,
  },
  plusEdge: { flex: 1.12, borderRadius: 22, backgroundColor: colors.goldEdge, paddingBottom: 5 },
  plusPlan: { flex: 1, borderRadius: 22, borderWidth: 2, borderColor: "#ffd34d", overflow: "hidden" },
  planHead: { height: 42, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 8 },
  plusHead: { height: 48, backgroundColor: colors.navy },
  freeName: { color: colors.muted, fontSize: 16, fontWeight: "900" },
  plusName: { color: colors.gold, fontSize: 20, fontWeight: "900" },
  line: { height: 62, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 10, borderTopWidth: 1, borderTopColor: colors.line },
  plusLine: { gap: 10, paddingHorizontal: 12, borderTopColor: "#d4870066" },
  lineTexts: { flex: 1 },
  value: { color: colors.muted, fontSize: 17, lineHeight: 21, fontWeight: "900", fontVariant: ["tabular-nums"] },
  plusValue: { color: colors.navy, fontSize: 21, lineHeight: 24 },
  lineText: { color: "#a9bdf2", fontSize: 11.5, lineHeight: 14, fontWeight: "700" },
  loneText: { fontSize: 14, lineHeight: 17, fontWeight: "900" },
  plusText: { color: colors.navy, fontWeight: "800" },
});
