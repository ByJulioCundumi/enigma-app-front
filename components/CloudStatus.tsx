import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { saveCloudNow } from "@/services/cloud";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon, { type IconName } from "./Icon";
import Txt from "./Txt";
import { colors } from "./theme";

type Tone = "ok" | "info" | "warn" | "bad";
const TONES: Record<Tone, string> = { ok: "#7dffb3", info: colors.sky, warn: "#ffd66b", bad: "#ffc2c8" };

/** Qué decir según la nube: así el jugador sabe si su progreso está a salvo o si debe guardarlo. */
function useCloudState(): { text: TextKey; tone: Tone; icon: IconName; busy: boolean } {
  const { cloud, cloudSync } = useAppSelector((s) => s.ui);
  if (cloud === "unavailable") return { text: "syncLocal", tone: "warn", icon: "alert", busy: false };
  if (cloud === "signedOut") return { text: "syncSignedOut", tone: "warn", icon: "alert", busy: false };
  if (cloudSync === "saving") return { text: "syncSaving", tone: "info", icon: "cloud", busy: true };
  if (cloudSync === "saved") return { text: "syncSaved", tone: "ok", icon: "check", busy: false };
  if (cloudSync === "error") return { text: "syncError", tone: "bad", icon: "alert", busy: false };
  return { text: "syncPending", tone: "warn", icon: "cloud", busy: false };
}

/**
 * Indicador de la nube. En la portada es una píldora que se puede tocar: guarda si hay cambios
 * pendientes o abre Ajustes si falta conectar. En Ajustes (`inline`) es solo la línea de estado.
 */
export default function CloudStatus({ inline }: { inline?: boolean }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const cloud = useAppSelector((s) => s.ui.cloud);
  const { text, tone, icon, busy } = useCloudState();
  const color = TONES[tone];

  const content = inline ? (
    <>
      <View style={[styles.dot, { backgroundColor: color + "33" }]}>
        {busy ? <ActivityIndicator size="small" color={color} /> : <Icon name={icon} size={13} color={color} />}
      </View>
      <Txt style={[styles.text, { color }]} numberOfLines={2}>
        {t(text)}
      </Txt>
    </>
  ) : (
    // En la portada, solo el icono de la nube con un punto de color: el texto queda para lectores de pantalla y Ajustes.
    <View style={styles.cloud}>
      <Icon name="cloud" size={20} color={colors.text} />
      <View style={[styles.badge, { backgroundColor: color }]}>
        {busy ? <ActivityIndicator size={8} color={colors.navy} /> : <Icon name={icon} size={8} color={colors.navy} />}
      </View>
    </View>
  );

  // En la portada solo aparece cuando hay algo que no está en la nube.
  if (!inline && text === "syncSaved") return null;

  if (inline) {
    return (
      <View style={styles.inline} accessibilityLiveRegion="polite">
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(text)}
      hitSlop={12}
      onPress={() => {
        playEffect("wind");
        if (cloud === "ready" && !busy && text !== "syncSaved") dispatch(saveCloudNow());
        else dispatch(openModal("settings"));
      }}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // En la portada: solo un icono pequeño y tenue que no compite con el botón de jugar.
  pill: { alignSelf: "center", padding: 4, opacity: 0.75 },
  cloud: { width: 24, height: 22, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute", right: -3, bottom: -1, width: 12, height: 12, borderRadius: 6, alignItems: "center",
    justifyContent: "center", borderWidth: 1.5, borderColor: colors.bg,
  },
  inline: { flexDirection: "row", alignItems: "center", gap: 7 },
  pressed: { opacity: 0.45 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  text: { flexShrink: 1, fontSize: 12.5, fontWeight: "800" },
});
