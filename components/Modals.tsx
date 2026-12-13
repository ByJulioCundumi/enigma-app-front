import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, Share, StyleSheet, Switch, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import { AD_REWARD, MAX_ENERGY } from "@/data/energy";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { useCountdown } from "@/hooks/useCountdown";
import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { preloadRewarded, showPrivacyOptions } from "@/services/ads";
import { playEffect } from "@/services/sound";
import { buyVip, DEFAULT_PRICE, restoreVip } from "@/services/vip";
import { playRewarded } from "@/store/actions";
import { addEnergy, closeModal, finishTutorial, openModal, setLanguage, toggleMusic } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button, { TextButton } from "./Button";
import Icon, { type IconName } from "./Icon";
import Popup from "./Popup";
import Tile from "./Tile";
import Tutorial from "./Tutorial";
import Txt from "./Txt";
import { colors, formatNumber, formatTime } from "./theme";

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
  const { energy, cooldownEndsAt } = useAppSelector((s) => s.energy);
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
    const result = await dispatch(playRewarded());
    setBusy(false);
    if (result !== "earned") return setError("adClosed");
    playEffect("win");
    dispatch(addEnergy(AD_REWARD));
    dispatch(closeModal());
  };

  return (
    <Popup icon="bolt" title={t("getEnergy")} subtitle={t("adPitch")} closable={!busy} onClose={onClose}>
      <View style={styles.reward}>
        <Tile size={74} look="gold">
          <Icon name="bolt" size={36} color={colors.navy} />
        </Tile>
        <View style={styles.rewardTexts}>
          <Txt style={styles.rewardLabel}>{t("reward")}</Txt>
          <Txt style={styles.rewardBig}>{`+${AD_REWARD}`}</Txt>
          <View style={styles.fromTo} accessible accessibilityLabel={`${energy} → ${energy + AD_REWARD}`}>
            <Icon name="bolt" size={14} color={colors.gold} />
            <Txt style={styles.fromToText}>{formatNumber(energy)}</Txt>
            <Icon name="next" size={14} color={colors.muted} />
            <Txt style={[styles.fromToText, styles.fromToGold]}>{formatNumber(energy + AD_REWARD)}</Txt>
          </View>
        </View>
      </View>
      {waiting && (
        <View style={styles.wait}>
          <Icon name="timer" size={20} color={colors.sky} />
          <Txt style={styles.lineText}>{t("refillIn", { n: MAX_ENERGY })}</Txt>
          <Txt style={styles.countdown}>{formatTime(seconds)}</Txt>
        </View>
      )}
      <Button big label={t("watchAd")} icon="play" busy={busy} onPress={watch} />
      {error && <Message text={t(error)} ok={false} />}
      <View style={styles.or}>
        <View style={styles.orLine} />
        <Txt style={styles.orText}>{t("or")}</Txt>
        <View style={styles.orLine} />
      </View>
      <UnlimitedOffer disabled={busy} onPress={() => dispatch(openModal("vip"))} />
    </Popup>
  );
}

/** La compra de energía ilimitada, con el aspecto del botón «Plus» y un brillo que la recorre. */
export function UnlimitedOffer({ disabled, onPress }: { disabled?: boolean; onPress: () => void }) {
  const t = useText();
  const price = useAppSelector((s) => s.ui.vipPrice) ?? DEFAULT_PRICE;
  const [width, setWidth] = useState(0);
  const shine = useSharedValue(0);

  useEffect(() => {
    shine.set(withRepeat(withTiming(1, { duration: 2800, easing: Easing.linear }), -1));
    return () => cancelAnimation(shine);
  }, [shine]);

  // El brillo cruza en la primera parte de la vuelta y luego descansa fuera de la tarjeta.
  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(shine.get(), [0, 0.4], [-70, width + 30], "clamp") }, { rotate: "18deg" }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("unlimited")}. ${t("noAds")}. ${price}`}
      disabled={disabled}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={[styles.offerEdge, disabled && styles.dim]}
    >
      {({ pressed }) => (
        <LinearGradient
          colors={["#7fb0ff", "#4d8bff", "#2f63ef"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.offerFace, pressed && styles.offerPressed]}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        >
          <Animated.View style={[styles.shine, shineStyle]} />
          <Tile size={48} look="gold">
            <Icon name="crown" size={26} color={colors.navy} />
          </Tile>
          <View style={styles.offerTexts}>
            <Txt style={styles.offerTitle} numberOfLines={2}>
              {t("unlimited")}
            </Txt>
            <View style={styles.offerPerk}>
              <Icon name="ban" size={14} color="#e6e8ff" />
              <Txt style={styles.offerText}>{t("noAds")}</Txt>
            </View>
          </View>
          <View style={styles.pricePill}>
            <Txt style={styles.priceText}>{price}</Txt>
          </View>
        </LinearGradient>
      )}
    </Pressable>
  );
}

/** Lo que da el VIP: energía ilimitada (jugar, pistas y tiempo extra no gastan), ningún anuncio, y para siempre. */
const BENEFITS: { icon: IconName; text: TextKey }[] = [
  { icon: "infinite", text: "unlimited" },
  { icon: "ban", text: "noAds" },
  { icon: "crown", text: "forever" },
];

function VipModal({ onClose }: ModalProps) {
  const t = useText();
  const dispatch = useAppDispatch();
  const isVip = useAppSelector((s) => s.vip.isVip);
  const { vipPrice, storeMessage, storeBusy } = useAppSelector((s) => s.ui);

  return (
    <Popup
      icon="crown"
      title={t("vipTitle")}
      subtitle={t(isVip ? "vipActive" : "vipSubtitle")}
      closable={!storeBusy}
      onClose={onClose}
    >
      <View style={styles.group}>
        {BENEFITS.map(({ icon, text }, i) => (
          <View key={text} style={[styles.line, i > 0 && styles.divider]}>
            <IconTile icon={icon} />
            <Txt style={styles.lineText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {t(text)}
            </Txt>
            <Icon name="check" size={20} color={isVip ? colors.green : "#ffffff40"} />
          </View>
        ))}
      </View>
      {storeMessage && <Message text={t(storeMessage.key)} ok={storeMessage.ok} />}
      {!isVip && (
        <View>
          <Button label={t("buy", { p: vipPrice ?? DEFAULT_PRICE })} busy={storeBusy} onPress={() => dispatch(buyVip())} />
          <Txt style={styles.oneTime}>{t("oneTime")}</Txt>
          <TextButton label={t("restore")} disabled={storeBusy} onPress={() => dispatch(restoreVip())} />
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
    <Popup icon="settings" title={t("settings")} onClose={onClose}>
      <View style={styles.option}>
        <IconTile icon="music" />
        <Txt style={styles.lineText}>{t("music")}</Txt>
        <Switch
          accessibilityLabel={t("music")}
          value={musicEnabled}
          onValueChange={() => {
            dispatch(toggleMusic());
          }}
          trackColor={{ false: "#081866", true: colors.green }}
          thumbColor="#fff"
        />
      </View>
      <Option icon="help" text={t("howToPlay")} onPress={() => dispatch(openModal("tutorial"))} />
      <Option icon="share" text={t("share")} onPress={() => shareGame(t("shareMessage"), t("share"))} />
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
    <Popup icon="language" title={t("language")} onClose={onClose}>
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
            <Txt style={styles.languageName} numberOfLines={1} adjustsFontSizeToFit>
              {name}
            </Txt>
            {code === current && <Icon name="check" size={20} color={colors.gold} style={styles.check} />}
          </Pressable>
        ))}
      </View>
    </Popup>
  );
}

function IconTile({ icon }: { icon: IconName }) {
  return (
    <View style={styles.tile}>
      <Icon name={icon} size={18} color={colors.sky} />
    </View>
  );
}

/** Enlace a la ficha de Enigma en Google Play. */
const STORE_URL = "https://play.google.com/store/apps/details?id=com.enigma.guesstheword";

/** Abre el menú de compartir del teléfono con un mensaje en el idioma del jugador y el enlace de Play. */
const shareGame = (message: string, title: string) => {
  // Si el jugador lo cierra o el navegador no sabe compartir, no pasa nada.
  Share.share({ message: `${message}\n${STORE_URL}`, url: STORE_URL, title: "Enigma" }, { dialogTitle: title }).catch(() => {});
};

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
      <Txt style={styles.lineText}>{text}</Txt>
      <Icon name="next" size={18} color={colors.muted} />
    </Pressable>
  );
}

function Message({ text, ok }: { text: string; ok: boolean }) {
  const color = ok ? "#7dffb3" : "#ffc2c8";
  return (
    <View style={styles.message} accessibilityLiveRegion="polite">
      <Icon name={ok ? "check" : "alert"} size={18} color={color} />
      <Txt style={[styles.messageText, { color }]}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: 20, backgroundColor: colors.well, paddingHorizontal: 14 },
  line: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  lineText: { flex: 1, color: colors.text, fontSize: 15, fontWeight: "800" },
  tile: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#3f86ff4d" },
  countdown: { color: colors.text, fontSize: 20, fontWeight: "900", fontVariant: ["tabular-nums"] },
  reward: {
    flexDirection: "row", alignItems: "center", gap: 16, padding: 14, borderRadius: 22, backgroundColor: colors.well,
    borderWidth: 1.5, borderColor: "#ffc92859",
  },
  rewardTexts: { flex: 1, gap: 2 },
  rewardLabel: { color: colors.muted, fontSize: 13, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  rewardBig: { color: colors.gold, fontSize: 38, lineHeight: 42, fontWeight: "900" },
  fromTo: {
    flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", paddingHorizontal: 9, paddingVertical: 3,
    borderRadius: 10, backgroundColor: colors.hole,
  },
  fromToText: { color: colors.text, fontSize: 14, fontWeight: "900", fontVariant: ["tabular-nums"] },
  fromToGold: { color: colors.gold },
  wait: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18,
    backgroundColor: colors.well,
  },
  or: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: -2 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { color: colors.muted, fontSize: 13, fontWeight: "800", textTransform: "uppercase" },
  offerEdge: { borderRadius: 22, backgroundColor: colors.blueEdge, paddingBottom: 4 },
  offerFace: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 22,
    borderWidth: 1.5, borderColor: "#ffffff73", overflow: "hidden",
  },
  offerPressed: { transform: [{ translateY: 3 }] },
  dim: { opacity: 0.5 },
  shine: { position: "absolute", top: -30, bottom: -30, left: 0, width: 36, backgroundColor: "#ffffff38" },
  offerTexts: { flex: 1, gap: 3 },
  offerTitle: { color: "#fff", fontSize: 16, lineHeight: 20, fontWeight: "900" },
  offerPerk: { flexDirection: "row", alignItems: "center", gap: 5 },
  offerText: { color: "#dde3ff", fontSize: 13, fontWeight: "700" },
  pricePill: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.gold, borderBottomWidth: 3,
    borderBottomColor: colors.goldEdge,
  },
  priceText: { color: colors.navy, fontSize: 14, fontWeight: "900" },
  oneTime: { color: colors.muted, fontSize: 13, fontWeight: "700", textAlign: "center", marginTop: 8 },
  pressed: { opacity: 0.7 },
  option: {
    minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, backgroundColor: colors.well,
  },
  languages: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  language: {
    flexGrow: 1, flexBasis: "46%", minWidth: 128, minHeight: 50, flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 8, borderRadius: 16, borderWidth: 2, borderColor: "transparent", backgroundColor: colors.well,
  },
  languageActive: { borderColor: colors.gold },
  check: { position: "absolute", top: -8, right: -6, borderRadius: 10, backgroundColor: colors.navy },
  flag: { width: 26, height: 19.5, borderRadius: 4 },
  languageName: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "800" },
  message: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 10, borderRadius: 14,
    backgroundColor: colors.well,
  },
  messageText: { flexShrink: 1, fontSize: 14, fontWeight: "800", textAlign: "center" },
});
