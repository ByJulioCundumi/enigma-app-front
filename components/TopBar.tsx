import { Pressable, StyleSheet, Text, View } from "react-native";

import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal, type ModalName } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import EnergyStat from "./EnergyStat";
import VipButton from "./VipButton";
import { colors } from "./theme";
import Icon from "./Icon";

type Props = {
  /** En el juego, a la izquierda va el botón de volver en lugar de ajustes e idioma. */
  onBack?: () => void;
  /** En pantallas bajas los botones de ajustes e idioma van en fila. */
  compact?: boolean;
};

export default function TopBar({ onBack, compact }: Props) {
  const t = useText();
  const dispatch = useAppDispatch();
  const language = useAppSelector((s) => s.language.language);

  const open = (name: ModalName) => {
    playEffect("wind");
    dispatch(openModal(name));
  };

  return (
    <View style={styles.bar}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("back")}
          hitSlop={6}
          onPress={onBack}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Icon name="back" size={24} color="#fff" />
        </Pressable>
      ) : (
        <View style={compact ? styles.row : styles.column}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("settings")}
            onPress={() => open("settings")}
            style={({ pressed }) => [styles.settings, pressed && styles.pressed]}
          >
            <Icon name="settings" size={22} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("language")}
            onPress={() => open("language")}
            style={({ pressed }) => [styles.language, pressed && styles.pressed]}
          >
            <Icon name="language" size={18} color={colors.text} />
            <Text style={styles.code}>{language.toUpperCase()}</Text>
          </Pressable>
        </View>
      )}
      <View style={styles.status}>
        <VipButton />
        <EnergyStat />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: "100%", maxWidth: 550, alignSelf: "center", flexDirection: "row", justifyContent: "space-between",
    alignItems: "flex-start", zIndex: 2,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  column: { alignItems: "flex-start", gap: 10 },
  status: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  back: { padding: 10, borderRadius: 12, backgroundColor: colors.panel },
  settings: {
    width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  language: {
    height: 35, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  code: { color: colors.text, fontSize: 13, fontWeight: "700" },
  pressed: { opacity: 0.75 },
});
