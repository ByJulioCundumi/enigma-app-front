import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import type { CloudAction, CloudTone } from "@/data/cloudView";
import { useCloudView } from "@/hooks/useCloudView";
import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { checkCloud, connectCloud, syncCloudNow } from "@/services/cloud";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button from "./Button";
import Icon, { type IconName } from "./Icon";
import Message from "./Message";
import Txt from "./Txt";
import { colors, shadow } from "./theme";

const TONES: Record<CloudTone, { color: string; icon: IconName }> = {
  ok: { color: "#7dffb3", icon: "check" },
  info: { color: colors.sky, icon: "cloud" },
  warn: { color: "#ffd66b", icon: "alert" },
  bad: { color: "#ffb3bc", icon: "alert" },
};

const ACTIONS: Record<CloudAction, { label: TextKey; icon: IconName }> = {
  connect: { label: "cloudKeep", icon: "cloud" },
  restore: { label: "cloudRestore", icon: "retry" },
  recover: { label: "cloudRestore", icon: "retry" },
  save: { label: "cloudSave", icon: "cloud" },
  retry: { label: "retry", icon: "retry" },
};

/** En el inicio, siempre a la vista: la nube con su estado en una insignia. Abre la ventana del progreso. */
export function CloudButton() {
  const t = useText();
  const dispatch = useAppDispatch();
  const { status, tone, working } = useCloudView();
  const { color, icon } = TONES[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("cloudTitle")}: ${status}`}
      hitSlop={6}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal("progress"));
      }}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}
    >
      <Icon name="cloud" size={24} color={colors.text} />
      <View style={[styles.badge, { backgroundColor: color }]}>
        {working ? <ActivityIndicator size={12} color={colors.navy} /> : <Icon name={icon} size={12} color={colors.navy} />}
      </View>
    </Pressable>
  );
}

/**
 * El progreso en la nube, en Ajustes y en su ventana: cómo está y, solo cuando hace falta, el botón que toca (guardar,
 * recuperar, conectar o reintentar). Al verse comprueba si otro teléfono dejó en la nube un progreso más avanzado.
 */
export function CloudPanel({ title }: { title: string }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const { cloudBusy, cloudMessage } = useAppSelector((s) => s.ui);
  const { status, tone, hint, action, working } = useCloudView();
  const { color, icon } = TONES[tone];
  useEffect(() => void dispatch(checkCloud()), [dispatch]);

  return (
    <View style={styles.panel}>
      <View style={styles.line}>
        <View style={styles.tile}>
          <Icon name="cloud" size={18} color={colors.sky} />
        </View>
        <View style={styles.texts}>
          <Txt style={styles.title} numberOfLines={2}>
            {title}
          </Txt>
          <Txt style={[styles.status, { color }]} accessibilityLiveRegion="polite">
            {status}
          </Txt>
        </View>
        <View style={[styles.mark, { backgroundColor: `${color}2e` }]}>
          {working ? <ActivityIndicator size="small" color={color} /> : <Icon name={icon} size={15} color={color} />}
        </View>
      </View>
      {hint && <Txt style={styles.hint}>{t(hint)}</Txt>}
      {action && (
        <Button
          tight
          look="gold"
          icon={ACTIONS[action].icon}
          label={t(ACTIONS[action].label)}
          busy={cloudBusy}
          onPress={() => dispatch(action === "connect" || action === "restore" ? connectCloud() : syncCloudNow())}
        />
      )}
      {cloudMessage && <Message text={t(cloudMessage.key)} ok={cloudMessage.ok} />}
    </View>
  );
}

const styles = StyleSheet.create({
  round: {
    width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: colors.well,
    borderWidth: 2, borderColor: "#ffffff2e", ...shadow,
  },
  badge: {
    position: "absolute", top: -5, right: -5, width: 21, height: 21, borderRadius: 11, alignItems: "center", justifyContent: "center",
  },
  pressed: { opacity: 0.75 },
  panel: { gap: 10, paddingVertical: 12 },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  tile: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#3f86ff4d" },
  texts: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: 15, fontWeight: "800" },
  status: { fontSize: 13, lineHeight: 17, fontWeight: "800" },
  mark: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
});
