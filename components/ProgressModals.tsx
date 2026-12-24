import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";

import { unlockedCount } from "@/data/achievements";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { TOTAL_LEVELS } from "@/data/levels";
import { solved, type LanguageProgress, type ProgressMap } from "@/data/progress";
import { useText } from "@/i18n/useText";
import { connectCloud, eraseProgress, openAccountSettings, resolveConflict } from "@/services/cloud";
import { playEffect } from "@/services/sound";
import { closeModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button from "./Button";
import CloudStatus from "./CloudStatus";
import { FLAGS } from "./flags";
import Icon, { type IconName } from "./Icon";
import Popup from "./Popup";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

type ModalProps = { onClose: () => void };

/** Los idiomas con algún nivel superado, en el orden de siempre. */
const played = (langs: ProgressMap) =>
  LANGUAGES.flatMap(({ code, name }) => {
    const p = langs[code];
    return p && solved(p) > 0 ? [{ code, name, p }] : [];
  });

/** El nivel que toca, o la palabra «completado». */
const useLevelText = () => {
  const t = useText();
  return (p: LanguageProgress) => (p.level >= TOTAL_LEVELS ? t("finished") : t("level", { n: formatLevel(p.level + 1) }));
};

/** Gestionar el progreso: en qué cuenta se guarda, cómo cambiarla y empezar de cero en un idioma o en todos. */
export function ProgressModal({ onClose }: ModalProps) {
  const t = useText();
  const levelText = useLevelText();
  const dispatch = useAppDispatch();
  const langs = useAppSelector((s) => s.progress.langs);
  const { cloud, cloudBusy, cloudPlayer } = useAppSelector((s) => s.ui);
  const [erasing, setErasing] = useState<LanguageCode | "all" | null>(null);
  const [steps, setSteps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const list = played(langs);

  if (erasing) {
    const one = list.find((l) => l.code === erasing);
    return (
      <Popup icon="trash" title={t("eraseTitle")} closable={!busy} onClose={() => setErasing(null)}>
        <Txt style={styles.warning}>
          {one ? t("eraseOne", { l: one.name, n: formatLevel(Math.min(one.p.level + 1, TOTAL_LEVELS)) }) : t("eraseEvery")}
        </Txt>
        <Button
          look="red"
          icon="trash"
          label={t("erase")}
          busy={busy}
          onPress={async () => {
            setBusy(true);
            await dispatch(eraseProgress(erasing));
            setBusy(false);
            setDone(true);
            setErasing(null);
          }}
        />
        <Button look="soft" label={t("cancel")} disabled={busy} onPress={() => setErasing(null)} />
      </Popup>
    );
  }

  return (
    <Popup icon="cloud" title={t("progressManage")} onClose={onClose}>
      <View style={styles.group}>
        <View style={styles.line}>
          <Round icon="person" />
          <View style={styles.texts}>
            <Txt style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {cloud === "ready" && cloudPlayer ? t("cloudAccountName", { n: cloudPlayer }) : t("cloudTitle")}
            </Txt>
            <CloudStatus inline />
          </View>
          {cloudBusy && <ActivityIndicator color={colors.gold} />}
        </View>
        {cloud === "signedOut" && (
          <Button tight look="gold" icon="cloud" label={t("cloudConnect")} disabled={cloudBusy} onPress={() => dispatch(connectCloud())} />
        )}
        {cloud !== "unavailable" && (
          <Button tight look="soft" icon="person" label={t("cloudSwitch")} onPress={() => setSteps(!steps)} />
        )}
        {steps && (
          <View style={styles.steps}>
            <Txt style={styles.stepsTitle}>{t("switchHow")}</Txt>
            {(["switch1", "switch2", "switch3"] as const).map((key, i) => (
              <View key={key} style={styles.step}>
                <View style={styles.stepNumber}>
                  <Txt style={styles.stepNumberText}>{i + 1}</Txt>
                </View>
                <Txt style={styles.stepText}>{t(key)}</Txt>
              </View>
            ))}
            <Button tight look="gold" icon="play" label={t("openPlayStore")} onPress={openAccountSettings} />
          </View>
        )}
      </View>

      <Txt style={styles.section}>{t("perLanguage")}</Txt>
      {list.length === 0 && <Txt style={styles.empty}>{done ? t("erased") : t("langHint")}</Txt>}
      {list.length > 0 && (
        <View style={styles.group}>
          {list.map(({ code, name, p }, i) => (
            <View key={code} style={[styles.row, i > 0 && styles.divider]}>
              <Image source={FLAGS[code]} style={styles.flag} fadeDuration={0} />
              <View style={styles.texts}>
                <Txt style={styles.name}>{name}</Txt>
                <Txt style={styles.detail}>{`${levelText(p)} · ${t("achievements")}: ${unlockedCount(p)}`}</Txt>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t("erase")}: ${name}`}
                hitSlop={6}
                onPress={() => {
                  playEffect("wind");
                  setErasing(code);
                }}
                style={({ pressed }) => [styles.trash, pressed && styles.pressed]}
              >
                <Icon name="trash" size={19} color="#ffb3bc" />
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {list.length > 0 && <Button look="red" icon="trash" label={t("eraseAll")} onPress={() => setErasing("all")} />}
    </Popup>
  );
}

/** Cambió la cuenta de Play Juegos y las dos partidas tienen avance: elegir con cuál seguir. */
export function AccountModal({ onClose }: ModalProps) {
  const t = useText();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const langs = useAppSelector((s) => s.progress.langs);
  const conflict = useAppSelector((s) => s.ui.cloudConflict);
  const player = useAppSelector((s) => s.ui.cloudPlayer);
  const [busy, setBusy] = useState(false);

  // Ya resuelto (o abierta sin nada que elegir): no hay ventana que mostrar.
  useEffect(() => {
    if (!conflict && !busy) dispatch(closeModal());
  }, [conflict, busy, dispatch]);

  const choose = async (keep: "cloud" | "phone") => {
    setBusy(true);
    await dispatch(resolveConflict(keep)).catch(() => {});
    dispatch(closeModal());
    // Una partida abierta sería del progreso anterior: se vuelve al inicio.
    router.replace("/");
  };

  return (
    <Popup icon="person" title={t("conflictTitle")} subtitle={t("conflictBody")} mustChoose onClose={onClose}>
      <Choice icon="cloud" title={t("conflictCloud")} detail={player} langs={conflict?.progress.langs ?? {}} disabled={busy} onPress={() => choose("cloud")} />
      <Choice icon="phone" title={t("conflictPhone")} langs={langs} disabled={busy} onPress={() => choose("phone")} />
      {busy && <ActivityIndicator color={colors.gold} />}
    </Popup>
  );
}

type ChoiceProps = { icon: IconName; title: string; detail?: string | null; langs: ProgressMap; disabled: boolean; onPress: () => void };

function Choice({ icon, title, detail, langs, disabled, onPress }: ChoiceProps) {
  const levelText = useLevelText();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={({ pressed }) => [styles.choice, (pressed || disabled) && styles.pressed]}
    >
      <View style={styles.line}>
        <Round icon={icon} />
        <View style={styles.texts}>
          <Txt style={styles.name}>{title}</Txt>
          {detail && <Txt style={styles.detail}>{detail}</Txt>}
        </View>
        <Icon name="next" size={20} color={colors.gold} />
      </View>
      <View style={styles.levels}>
        {played(langs).map(({ code, p }) => (
          <View key={code} style={styles.levelChip}>
            <Image source={FLAGS[code]} style={styles.smallFlag} fadeDuration={0} />
            <Txt style={styles.levelText}>{levelText(p)}</Txt>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function Round({ icon }: { icon: IconName }) {
  return (
    <View style={styles.round}>
      <Icon name={icon} size={18} color={colors.sky} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: colors.well },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  round: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#3f86ff4d" },
  texts: { flex: 1, gap: 3 },
  name: { color: colors.text, fontSize: 15, fontWeight: "900" },
  detail: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  section: { color: colors.muted, fontSize: 13, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: -4 },
  empty: { color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: "700", textAlign: "center", padding: 14, borderRadius: 20, backgroundColor: colors.well },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
  flag: { width: 32, height: 24, borderRadius: 5 },
  trash: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#ff5a6b33" },
  warning: { color: colors.text, fontSize: 15, lineHeight: 22, fontWeight: "700", textAlign: "center" },
  steps: { gap: 10, paddingTop: 2 },
  stepsTitle: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "800" },
  step: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepNumber: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  stepNumberText: { color: colors.navy, fontSize: 13, fontWeight: "900" },
  stepText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: "800" },
  choice: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: colors.well, borderWidth: 2, borderColor: "#ffc92880" },
  levels: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  levelChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.hole },
  smallFlag: { width: 20, height: 15, borderRadius: 3 },
  levelText: { color: colors.text, fontSize: 13, fontWeight: "800" },
  pressed: { opacity: 0.6 },
});
