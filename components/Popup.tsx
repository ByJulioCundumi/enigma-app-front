import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useText } from "@/i18n/useText";
import Icon, { type IconName } from "./Icon";
import { colors, gradients } from "./theme";

type Props = {
  title: string;
  subtitle?: string;
  /** Icono de la cabecera destacada (energía y VIP). Sin él, la cabecera es una línea. */
  hero?: IconName;
  /** Mientras es false, ni el fondo ni la X cierran la ventana (p. ej. cargando un anuncio). */
  closable?: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** Ventana con los colores de WordAlign: tarjeta oscura y cabecera de azul a turquesa. */
export default function Popup({ title, subtitle, hero, closable = true, onClose, children }: Props) {
  const t = useText();
  const close = () => {
    if (closable) onClose();
  };
  const closeButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("close")}
      hitSlop={10}
      disabled={!closable}
      onPress={close}
      style={({ pressed }) => [styles.close, hero && styles.heroClose, pressed && styles.pressed]}
    >
      <Icon name="close" size={20} color="#fff" />
    </Pressable>
  );

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={t("close")} />
        <View style={styles.card}>
          {!hero && (
            <View style={styles.header}>
              <Text style={styles.title}>{title}</Text>
              {closeButton}
            </View>
          )}
          <ScrollView bounces={false}>
            {hero && (
              <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
                <View style={styles.medal}>
                  <Icon name={hero} size={34} color={colors.gold} />
                </View>
                <Text style={styles.heroTitle}>{title}</Text>
                {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
              </LinearGradient>
            )}
            <View style={[styles.body, hero && styles.heroBody]}>{children}</View>
          </ScrollView>
          {hero && closeButton}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: "center", justifyContent: "center", padding: 22, backgroundColor: "rgba(2,6,23,0.78)" },
  card: {
    width: "100%", maxWidth: 380, maxHeight: "94%", borderRadius: 26, borderWidth: 1, borderColor: "#ffffff1f",
    backgroundColor: colors.card, overflow: "hidden",
  },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 20,
    paddingTop: 18, paddingBottom: 14,
  },
  title: { flexShrink: 1, color: colors.text, fontSize: 20, fontWeight: "800" },
  close: {
    width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff1a",
  },
  heroClose: { position: "absolute", top: 12, right: 12, backgroundColor: "#0000003d" },
  pressed: { opacity: 0.6 },
  hero: { alignItems: "center", paddingTop: 26, paddingBottom: 22, paddingHorizontal: 28 },
  medal: {
    width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center", marginBottom: 12,
    backgroundColor: "#0f172a99", borderWidth: 1, borderColor: "#ffffff40",
  },
  heroTitle: { color: "#fff", fontSize: 23, fontWeight: "900", textAlign: "center" },
  subtitle: { color: "#e6f4ff", fontSize: 14, lineHeight: 20, textAlign: "center", marginTop: 6 },
  body: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  heroBody: { paddingTop: 20, gap: 14 },
});
