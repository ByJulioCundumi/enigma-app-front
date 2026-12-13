import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet } from "react-native";

import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon from "./Icon";
import Txt from "./Txt";
import { colors } from "./theme";

/** Botón azul «Plus», que abre la compra única. Con VIP muestra la insignia. */
export default function VipButton() {
  const t = useText();
  const dispatch = useAppDispatch();
  const isVip = useAppSelector((s) => s.vip.isVip);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("vipTitle")}
      hitSlop={6}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal("vip"));
      }}
      style={({ pressed }) => [styles.edge, pressed && styles.pressed]}
    >
      <LinearGradient colors={["#7fb0ff", "#3f86ff"]} style={styles.face}>
        <Icon name="crown" size={18} color="#fff" />
        <Txt style={styles.text}>{isVip ? "VIP" : "Plus"}</Txt>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 20, backgroundColor: colors.blueEdge, paddingBottom: 3 },
  face: {
    height: 37, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1,
    borderColor: "#ffffff73", overflow: "hidden",
  },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.9 },
  text: { color: "#fff", fontSize: 14, fontWeight: "900" },
});
