import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet } from "react-native";

import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon from "./Icon";
import Shine from "./Shine";
import Txt from "./Txt";
import { colors } from "./theme";

/** El botón dorado de Plus. Quien ya lo tiene ve el mismo, redondo y solo con la corona. */
export default function VipButton() {
  const t = useText();
  const dispatch = useAppDispatch();
  const isVip = useAppSelector((s) => s.vip.isVip);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(isVip ? "plusOn" : "vipTitle")}
      hitSlop={6}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal("vip"));
      }}
      style={({ pressed }) => [styles.edge, pressed && styles.pressed]}
    >
      <LinearGradient colors={["#ffe27a", "#ffc928", "#ffb21f"]} style={[styles.face, isVip && styles.round]}>
        <Shine every={5200} width={16} />
        <Icon name="crown" size={isVip ? 21 : 18} color={colors.navy} />
        {!isVip && <Txt style={styles.text}>Plus</Txt>}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 20, backgroundColor: colors.goldEdge, paddingBottom: 3 },
  face: {
    height: 37, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1.5,
    borderColor: "#ffdc70", overflow: "hidden",
  },
  round: { width: 40, justifyContent: "center", paddingHorizontal: 0 },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.9 },
  text: { color: colors.navy, fontSize: 14, fontWeight: "900" },
});
