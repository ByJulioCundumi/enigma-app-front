import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";

import { getLevel } from "@/data/levels";
import { FIRST_HOUR, LAST_HOUR, reminderText } from "@/data/reminders";
import { useHiddenClues } from "@/hooks/useHiddenClues";
import { useProgress } from "@/hooks/useProgress";
import { useScreen } from "@/hooks/useScreen";
import { useText } from "@/i18n/useText";
import { askReminders } from "@/services/reminders";
import { remindersAsked, setReminders } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button, { TextButton } from "./Button";
import Icon, { type IconName } from "./Icon";
import Popup from "./Popup";
import Txt from "./Txt";
import { colors, gradients } from "./theme";

/**
 * Ofrece los avisos una sola vez, antes de la pregunta de Android: se ve llegar al teléfono uno de verdad, con el enigma que
 * tiene pendiente, y debajo lo que más preocupa (cuántos, a qué horas y cómo quitarlos).
 */
export default function RemindersModal({ onClose }: { onClose: () => void }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const language = useAppSelector((s) => s.language.language);
  const [busy, setBusy] = useState(false);
  // En pantallas bajas, solo el aviso, sin el teléfono: así los botones quedan siempre a la vista.
  const short = useScreen().height < 720;
  useEffect(() => void dispatch(remindersAsked()), [dispatch]);

  const clock = (hour: number) => new Date(2026, 0, 1, hour).toLocaleTimeString(language, { hour: "numeric", minute: "2-digit" });

  const accept = async () => {
    setBusy(true);
    dispatch(setReminders(await askReminders(t("reminders"))));
    onClose();
  };

  return (
    <Popup icon="bell" title={t("remindTitle")} subtitle={t("remindBody")} compact={short} closable={!busy} onClose={onClose}>
      {short ? <Notice /> : <Phone />}
      <View style={[styles.points, short && styles.shortPoints]}>
        <Point icon="bell" text={t("remindFew")} />
        <Point icon="timer" text={t("remindHours", { a: clock(FIRST_HOUR), b: clock(LAST_HOUR) })} />
        <Point icon="settings" text={t("remindOff")} />
      </View>
      <Button look="gold" big={!short} icon="bell" label={t("remindYes")} busy={busy} onPress={accept} />
      <TextButton label={t("notNow")} disabled={busy} onPress={onClose} />
    </Popup>
  );
}

/** La parte de arriba de un teléfono, con la hora de ahora, a la que le llega el aviso. */
function Phone() {
  const [now] = useState(() => new Date());
  const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
  return (
    <View style={styles.scene}>
      <View style={styles.phone}>
        <LinearGradient colors={gradients.home} style={StyleSheet.absoluteFill} />
        <View style={styles.camera} />
        <Notice />
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Txt allowFontScaling={false} style={styles.time}>
            {time}
          </Txt>
        </View>
      </View>
      {/* El teléfono se funde con la ventana: solo importa lo que llega arriba. */}
      <LinearGradient colors={["#1c43c800", "#1c43c8"]} style={styles.fade} />
    </View>
  );
}

/** El aviso tal como saldrá, bajando desde el borde como los del teléfono. */
function Notice() {
  const t = useText();
  const language = useAppSelector((s) => s.language.language);
  const progress = useProgress();
  const level = getLevel(language, progress.level, progress);
  const { hidden } = useHiddenClues(language, progress, level.number);
  const { title, body } = reminderText(level.clues, hidden, t("remindNotice"));
  const drop = useSharedValue(0);
  useEffect(() => {
    drop.set(withDelay(450, withSpring(1, { mass: 1, damping: 19, stiffness: 130 })));
    return () => cancelAnimation(drop);
  }, [drop]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, drop.get() * 3), transform: [{ translateY: (drop.get() - 1) * 130 }, { scale: 0.94 + drop.get() * 0.06 }],
  }));
  return (
    <Animated.View style={[styles.notice, style]} accessible>
      <Image source={require("@/assets/images/appIcon.png")} style={styles.icon} fadeDuration={0} />
      <View style={styles.texts}>
        <Txt style={styles.app}>Enigma</Txt>
        <Txt style={styles.title}>{title}</Txt>
        <Txt style={styles.body}>{body}</Txt>
      </View>
    </Animated.View>
  );
}

function Point({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.point}>
      <View style={styles.pointIcon}>
        <Icon name={icon} size={16} color={colors.gold} />
      </View>
      <Txt style={styles.pointText}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { marginTop: 4, marginHorizontal: 6 },
  phone: {
    paddingTop: 9, paddingHorizontal: 9, borderTopLeftRadius: 34, borderTopRightRadius: 34,
    borderWidth: 5, borderBottomWidth: 0, borderColor: "#0a1445", overflow: "hidden",
  },
  camera: { alignSelf: "center", width: 10, height: 10, borderRadius: 5, marginBottom: 9, backgroundColor: "#0a1445" },
  time: { color: "#ffffffd9", fontSize: 46, lineHeight: 54, fontWeight: "900", textAlign: "center", marginTop: 8, marginBottom: 6 },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 52 },
  notice: {
    flexDirection: "row", gap: 11, padding: 12, borderRadius: 20, backgroundColor: "#f4f7ff", boxShadow: "0 8px 18px #04103366",
  },
  icon: { width: 38, height: 38, borderRadius: 10 },
  texts: { flex: 1, gap: 1 },
  app: { color: "#5b6b95", fontSize: 12, fontWeight: "800" },
  title: { color: colors.navy, fontSize: 15, lineHeight: 20, fontWeight: "900" },
  body: { color: "#33426e", fontSize: 14, lineHeight: 19, fontWeight: "700" },
  points: { gap: 10, padding: 13, borderRadius: 20, backgroundColor: colors.well },
  shortPoints: { gap: 6, padding: 10 },
  point: { flexDirection: "row", alignItems: "center", gap: 11 },
  pointIcon: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: "#ffc92826" },
  pointText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: "800" },
});
