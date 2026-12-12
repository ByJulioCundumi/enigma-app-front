import { Pressable, StyleSheet, Text } from "react-native";

import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon from "./Icon";
import { SOFT_TEAL } from "./theme";

/** Botón "Plus" que abre la compra única, con el estilo de WordAlign. Con VIP muestra la insignia. */
export default function VipButton() {
  const t = useText();
  const dispatch = useAppDispatch();
  const isVip = useAppSelector((s) => s.vip.isVip);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("vipTitle")}
      hitSlop={8}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal("vip"));
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name={isVip ? "member" : "basket"} size={isVip ? 18 : 14} color={SOFT_TEAL} />
      <Text style={styles.text}>{isVip ? "VIP" : "Plus"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 36, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 11,
    borderRadius: 18, backgroundColor: "#17ccbd2e", borderWidth: 1, borderColor: "#17ccbd73",
  },
  pressed: { opacity: 0.8 },
  text: { color: "#e6fffb", fontSize: 13, fontWeight: "800" },
});
