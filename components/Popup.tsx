import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { useText } from "@/i18n/useText";
import Icon, { type IconName } from "./Icon";
import Scaled from "./Scaled";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, gradients } from "./theme";

type Props = {
  title: string;
  subtitle?: string;
  /** Icono de la ficha dorada que asoma arriba. */
  icon: IconName;
  /** Mientras es false, ni el fondo ni la X cierran la ventana (p. ej. cargando un anuncio). */
  closable?: boolean;
  /** Hay que elegir una opción: ni siquiera se dibuja la X. */
  mustChoose?: boolean;
  /** Menos aire por dentro: para que quepa entera en pantallas bajas. */
  compact?: boolean;
  onClose: () => void;
  /** Por encima de toda la ventana (el confeti). */
  overlay?: ReactNode;
  children: ReactNode;
};

const MEDAL = 72;

/** Ventana añil con una ficha dorada asomando por arriba. */
export default function Popup({ title, subtitle, icon, mustChoose = false, closable = !mustChoose, compact, onClose, overlay, children }: Props) {
  const t = useText();
  const close = () => {
    if (closable) onClose();
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <Scaled>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityElementsHidden importantForAccessibility="no" />
          <View style={[styles.wrap, compact && styles.compactWrap]}>
            <View style={styles.card}>
              <LinearGradient colors={gradients.popup} style={StyleSheet.absoluteFill} />
              <ScrollView bounces={false} contentContainerStyle={[styles.body, compact && styles.compactBody]}>
                <Txt style={[styles.title, compact && styles.compactTitle]}>{title}</Txt>
                {subtitle && <Txt style={styles.subtitle}>{subtitle}</Txt>}
                {children}
              </ScrollView>
            </View>
            <View style={styles.medal}>
              <Tile size={MEDAL} look="gold">
                <Icon name={icon} size={MEDAL * 0.5} color={colors.navy} />
              </Tile>
            </View>
            {!mustChoose && <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("close")}
              accessibilityState={{ disabled: !closable }}
              hitSlop={10}
              disabled={!closable}
              onPress={close}
              style={({ pressed }) => [styles.close, (pressed || !closable) && styles.dim]}
            >
              <Icon name="close" size={20} color={colors.text} />
            </Pressable>}
          </View>
          {overlay}
        </View>
      </Scaled>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20, backgroundColor: "#040a30cc" },
  wrap: { width: "100%", maxWidth: 390, maxHeight: "94%", paddingTop: MEDAL / 2 },
  card: {
    flexShrink: 1, borderRadius: 34, borderWidth: 2.5, borderColor: "#7fa6ffb3", backgroundColor: "#1b41c4", overflow: "hidden",
  },
  body: { paddingTop: MEDAL / 2 + 14, paddingHorizontal: 18, paddingBottom: 18, gap: 12 },
  compactWrap: { maxHeight: "98%" },
  compactBody: { paddingTop: MEDAL / 2 + 6, paddingBottom: 12, gap: 7 },
  compactTitle: { fontSize: 20, lineHeight: 25 },
  medal: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center", pointerEvents: "none" },
  title: { color: colors.text, fontSize: 24, fontWeight: "900", textAlign: "center" },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 21, textAlign: "center", marginTop: -4 },
  close: {
    position: "absolute", top: MEDAL / 2 + 12, right: 12, width: 34, height: 34, borderRadius: 17, alignItems: "center",
    justifyContent: "center", backgroundColor: colors.navy,
  },
  dim: { opacity: 0.5 },
});
