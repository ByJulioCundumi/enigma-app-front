import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { AD_REWARD, MAX_ENERGY } from "@/data/energy";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { useCountdown } from "@/hooks/useCountdown";
import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { preloadRewarded, showPrivacyOptions, showRewarded } from "@/services/ads";
import { isTestMode } from "@/services/runtime";
import { playEffect } from "@/services/sound";
import { buyVip, DEFAULT_PRICE, restoreVip } from "@/services/vip";
import { addEnergy, closeModal, finishTutorial, openModal, setLanguage, toggleMusic } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button from "./Button";
import Icon, { type IconName } from "./Icon";
import Popup from "./Popup";
import Tutorial from "./Tutorial";
import { colors, formatTime, SOFT_TEAL } from "./theme";

const MODALS = { energy: EnergyModal, vip: VipModal, settings: SettingsModal, language: LanguageModal, tutorial: TutorialModal };

/** Una sola ventana a la vez, montada únicamente mientras está abierta. */
export default function Modals() {
  const name = useAppSelector((s) => s.ui.modal);
  const dispatch = useAppDispatch();
  if (!name) return null;
  const Current = MODALS[name];
  return (
    <Current
      onClose={() => {
        playEffect("wind");
        dispatch(closeModal());
      }}
    />
  );
}

type ModalProps = { onClose: () => void };

function TutorialModal({ onClose }: ModalProps) {
  const dispatch = useAppDispatch();
  return (
    <Tutorial
      onClose={() => {
        dispatch(finishTutorial());
        onClose();
      }}
    />
  );
}

function EnergyModal({ onClose }: ModalProps) {
  const t = useText();
  const dispatch = useAppDispatch();
  const cooldownEndsAt = useAppSelector((s) => s.energy.cooldownEndsAt);
  const seconds = useCountdown(cooldownEndsAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TextKey | null>(null);
  const waiting = cooldownEndsAt !== null;

  useEffect(() => {
    preloadRewarded();
  }, []);

  const watch = async () => {
    setBusy(true);
    setError(null);
    const result = await showRewarded();
    setBusy(false);
    if (result !== "earned") return setError(result === "failed" ? "adFailed" : "adClosed");
    dispatch(addEnergy(AD_REWARD));
    dispatch(closeModal());
  };

  return (
    <Popup hero="bolt" title={t("getEnergy")} subtitle={t("adPitch")} closable={!busy} onClose={onClose}>
      <View style={styles.group}>
        {waiting && (
          <View style={styles.line}>
            <IconTile icon="timer" />
            <Text style={styles.lineText}>{t("refillIn", { n: MAX_ENERGY })}</Text>
            <Text style={styles.countdown}>{formatTime(seconds)}</Text>
          </View>
        )}
        <View style={[styles.line, waiting && styles.divider]}>
          <IconTile icon="bolt" />
          <Text style={styles.lineText}>{t("reward")}</Text>
          <Text style={styles.rewardText}>{`+${AD_REWARD}`}</Text>
        </View>
      </View>
      <Button shine label={t(isTestMode ? "testReward" : "watchAd")} icon="play" busy={busy} onPress={watch} />
      {error && <Message text={t(error)} ok={false} />}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => {
          playEffect("wind");
          dispatch(openModal("vip"));
        }}
        style={({ pressed }) => [styles.offer, pressed && styles.pressed]}
      >
        <Icon name="crown" size={24} color={colors.gold} />
        <View style={styles.offerTexts}>
          <Text style={styles.offerTitle}>{t("unlimited")}</Text>
          <Text style={styles.offerText}>{t("noAds")}</Text>
        </View>
        <Icon name="next" size={18} color={colors.muted} />
      </Pressable>
    </Popup>
  );
}

const BENEFITS: { icon: IconName; text: TextKey }[] = [
  { icon: "infinite", text: "unlimited" },
  { icon: "ban", text: "noAds" },
  { icon: "hint", text: "freeHelp" },
  { icon: "crown", text: "forever" },
];

function VipModal({ onClose }: ModalProps) {
  const t = useText();
  const dispatch = useAppDispatch();
  const isVip = useAppSelector((s) => s.vip.isVip);
  const { vipPrice, storeMessage, storeBusy } = useAppSelector((s) => s.ui);

  return (
    <Popup
      hero="crown"
      title={t("vipTitle")}
      subtitle={t(isVip ? "vipActive" : "vipSubtitle")}
      closable={!storeBusy}
      onClose={onClose}
    >
      <View style={styles.group}>
        {BENEFITS.map(({ icon, text }, i) => (
          <View key={text} style={[styles.line, i > 0 && styles.divider]}>
            <IconTile icon={icon} />
            <Text style={styles.lineText}>{t(text)}</Text>
            <Icon name="check" size={20} color={isVip ? colors.green : "#ffffff40"} />
          </View>
        ))}
      </View>
      {storeMessage && <Message text={t(storeMessage.key)} ok={storeMessage.ok} />}
      {!isVip && (
        <View>
          <Button
            shine
            label={t("buy", { p: vipPrice ?? DEFAULT_PRICE })}
            busy={storeBusy}
            onPress={() => dispatch(buyVip())}
          />
          <Text style={styles.oneTime}>{t("oneTime")}</Text>
          <Button plain textColor={colors.muted} label={t("restore")} disabled={storeBusy} onPress={() => dispatch(restoreVip())} />
        </View>
      )}
    </Popup>
  );
}

function SettingsModal({ onClose }: ModalProps) {
  const t = useText();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const musicEnabled = useAppSelector((s) => s.music.enabled);
  const privacyOptions = useAppSelector((s) => s.ui.privacyOptions);

  return (
    <Popup title={t("settings")} onClose={onClose}>
      <View style={styles.option}>
        <IconTile icon="music" />
        <Text style={styles.lineText}>{t("music")}</Text>
        <Switch
          accessibilityLabel={t("music")}
          value={musicEnabled}
          onValueChange={() => {
            dispatch(toggleMusic());
          }}
          trackColor={{ false: colors.line, true: colors.green }}
          thumbColor="#fff"
        />
      </View>
      <Option icon="help" text={t("howToPlay")} onPress={() => dispatch(openModal("tutorial"))} />
      <Option
        icon="shield"
        text={t("privacyPolicy")}
        onPress={() => {
          dispatch(closeModal());
          router.push("/privacy");
        }}
      />
      {privacyOptions && <Option icon="options" text={t("privacyOptions")} onPress={showPrivacyOptions} />}
    </Popup>
  );
}

const FLAGS: Record<LanguageCode, number> = {
  es: require("@/assets/images/flags/es.png"),
  en: require("@/assets/images/flags/en.png"),
  pt: require("@/assets/images/flags/pt.png"),
  fr: require("@/assets/images/flags/fr.png"),
  it: require("@/assets/images/flags/it.png"),
  de: require("@/assets/images/flags/de.png"),
  ru: require("@/assets/images/flags/ru.png"),
  ja: require("@/assets/images/flags/ja.png"),
  zh: require("@/assets/images/flags/zh.png"),
  ko: require("@/assets/images/flags/ko.png"),
};

function LanguageModal({ onClose }: ModalProps) {
  const t = useText();
  const dispatch = useAppDispatch();
  const current = useAppSelector((s) => s.language.language);

  return (
    <Popup title={t("language")} onClose={onClose}>
      <View style={styles.languages}>
        {LANGUAGES.map(({ code, name }) => (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityState={{ checked: code === current }}
            onPress={() => {
              dispatch(setLanguage(code));
              onClose();
            }}
            style={({ pressed }) => [styles.language, code === current && styles.languageActive, pressed && styles.pressed]}
          >
            <Image source={FLAGS[code]} style={styles.flag} fadeDuration={0} />
            <Text style={styles.lineText} numberOfLines={1}>
              {name}
            </Text>
            {code === current && <Icon name="check" size={20} color={colors.green} style={styles.check} />}
          </Pressable>
        ))}
      </View>
    </Popup>
  );
}

function IconTile({ icon }: { icon: IconName }) {
  return (
    <View style={styles.tile}>
      <Icon name={icon} size={18} color={SOFT_TEAL} />
    </View>
  );
}

function Option({ icon, text, onPress }: { icon: IconName; text: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <IconTile icon={icon} />
      <Text style={styles.lineText}>{text}</Text>
      <Icon name="next" size={18} color={colors.muted} />
    </Pressable>
  );
}

function Message({ text, ok }: { text: string; ok: boolean }) {
  const color = ok ? "#4ade80" : "#ff9a9d";
  return (
    <View style={styles.message} accessibilityLiveRegion="polite">
      <Icon name={ok ? "check" : "alert"} size={18} color={color} />
      <Text style={[styles.messageText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: 18, backgroundColor: colors.panel, paddingHorizontal: 14 },
  line: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: "#ffffff14" },
  lineText: { flex: 1, color: "#e2e8f0", fontSize: 15, fontWeight: "700" },
  tile: {
    width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#17ccbd24",
  },
  countdown: { color: "#fff", fontSize: 22, fontWeight: "900", fontVariant: ["tabular-nums"] },
  rewardText: { color: colors.gold, fontSize: 22, fontWeight: "900" },
  offer: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 18,
    borderWidth: 1, borderColor: "#17ccbd59", backgroundColor: "#17ccbd1a",
  },
  offerTexts: { flex: 1 },
  offerTitle: { color: "#fff", fontSize: 15, fontWeight: "800" },
  offerText: { color: colors.muted, fontSize: 13, marginTop: 1 },
  oneTime: { color: "#94a3b8", fontSize: 12, fontWeight: "600", textAlign: "center", marginTop: 8 },
  pressed: { opacity: 0.7 },
  option: {
    minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 18, backgroundColor: colors.panel,
  },
  languages: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  language: {
    flexGrow: 1, flexBasis: "46%", minWidth: 132, minHeight: 50, flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 10, borderRadius: 14, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.panel,
  },
  check: { position: "absolute", top: -8, right: -6, borderRadius: 10, backgroundColor: colors.card },
  flag: { width: 28, height: 21, borderRadius: 4 },
  languageActive: { borderColor: colors.green },
  message: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 10, borderRadius: 10,
    borderWidth: 1, borderColor: colors.line, backgroundColor: "#020617",
  },
  messageText: { flexShrink: 1, fontSize: 13, fontWeight: "800", textAlign: "center" },
});
