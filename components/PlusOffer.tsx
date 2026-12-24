import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, View } from "react-native";

import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { DEFAULT_PRICE } from "@/services/vip";
import { useAppSelector } from "@/store/store";
import Icon from "./Icon";
import Shine from "./Shine";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors } from "./theme";

/** La compra de Plus (sin anuncios, de por vida), con el aspecto del botón «Plus» y un brillo que la recorre. */
export default function PlusOffer({ disabled, onPress }: { disabled?: boolean; onPress: () => void }) {
  const t = useText();
  const price = useAppSelector((s) => s.ui.vipPrice) ?? DEFAULT_PRICE;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("noAds")}. ${t("lifetime")}. ${price}`}
      disabled={disabled}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={[styles.offerEdge, disabled && styles.dim]}
    >
      {({ pressed }) => (
        <LinearGradient
          colors={["#7fb0ff", "#4d8bff", "#2f63ef"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.offerFace, pressed && styles.offerPressed]}
        >
          <Shine />
          <Tile size={48} look="gold">
            <Icon name="crown" size={26} color={colors.navy} />
          </Tile>
          <View style={styles.offerTexts}>
            <Txt style={styles.offerTitle} numberOfLines={2}>
              {t("noAds")}
            </Txt>
            <View style={styles.offerPerk}>
              <Icon name="check" size={14} color={colors.gold} />
              <Txt style={styles.offerText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {t("lifetime")}
              </Txt>
            </View>
          </View>
          <View style={styles.pricePill}>
            <Txt style={styles.priceText}>{price}</Txt>
          </View>
        </LinearGradient>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  offerEdge: { borderRadius: 22, backgroundColor: colors.blueEdge, paddingBottom: 4 },
  offerFace: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 22,
    borderWidth: 1.5, borderColor: "#ffffff73", overflow: "hidden",
  },
  offerPressed: { transform: [{ translateY: 3 }] },
  dim: { opacity: 0.5 },
  offerTexts: { flex: 1, gap: 5, alignItems: "flex-start" },
  offerTitle: { color: "#fff", fontSize: 18, lineHeight: 22, fontWeight: "900" },
  offerPerk: {
    maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 7, paddingRight: 9, paddingVertical: 3,
    borderRadius: 10, backgroundColor: "#0b1b6399",
  },
  offerText: { flexShrink: 1, color: "#fff", fontSize: 13, lineHeight: 17, fontWeight: "800" },
  pricePill: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.gold, borderBottomWidth: 3,
    borderBottomColor: colors.goldEdge,
  },
  priceText: { color: colors.navy, fontSize: 14, fontWeight: "900" },
});
