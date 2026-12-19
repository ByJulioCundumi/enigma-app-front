import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Switch, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import { AD_REWARD, ENERGY_PACKS, GIFT_REWARD, GIFT_TEXT, MAX_ENERGY, type EnergyPack } from "@/data/energy";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { getLevel } from "@/data/levels";
import { useCountdown } from "@/hooks/useCountdown";
import { useGiftCountdown } from "@/hooks/useGiftCountdown";
import { useShareImage } from "@/hooks/useShareImage";
import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { preloadRewarded, showPrivacyOptions } from "@/services/ads";
import { playEffect } from "@/services/sound";
import { connectCloud, restoreCloudNow, saveCloudNow } from "@/services/cloud";
import { shareWithLink } from "@/services/share";
import { buyPack, buyVip, DEFAULT_PRICE, restoreVip } from "@/services/vip";
import { playRewarded } from "@/store/actions";
import { addEnergy, claimEnergyGift, closeModal, finishTutorial, openModal, setLanguage, toggleMusic } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button, { TextButton } from "./Button";
import CloudStatus from "./CloudStatus";
import Icon, { type IconName } from "./Icon";
import Popup from "./Popup";
import Tile from "./Tile";
import Tutorial from "./Tutorial";
import Txt from "./Txt";
import { colors, formatNumber, formatTime } from "./theme";

const MODALS = {
  energy: EnergyModal, vip: VipModal, settings: SettingsModal, language: LanguageModal, tutorial: TutorialModal, games: GamesModal,
};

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
  const isVip = useAppSelector((s) => s.vip.isVip);
  const { packPrices, storeMessage, storeBusy } = useAppSelector((s) => s.ui);
  const seconds = useCountdown(cooldownEndsAt);
  const giftSeconds = useGiftCountdown();
  // Plus no ve anuncios: en su lugar, un regalo de energía que se reclama a mano cada cierto tiempo.
  const reward = isVip ? GIFT_REWARD : AD_REWARD;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TextKey | null>(null);
  const waiting = cooldownEndsAt !== null;

  useEffect(() => {
    if (!isVip) preloadRewarded();
  }, [isVip]);

  const claim = () => {
    playEffect("win");
    dispatch(claimEnergyGift());
  };

  const watch = async () => {
    setBusy(true);
    setError(null);
    const result = await dispatch(playRewarded());
    setBusy(false);
    if (result === "unavailable") return setError("adFailed");
    if (result !== "earned") return setError("adClosed");
    playEffect("win");
    dispatch(addEnergy(AD_REWARD));
    dispatch(closeModal());
  };

  return (
    <Popup
      icon="bolt"
      title={t("getEnergy")}
      subtitle={isVip ? t("giftPerk", GIFT_TEXT) : t("adPitch")}
      closable={!busy && !storeBusy}
      onClose={onClose}
    >
      <View style={styles.reward}>
        <Tile size={74} look="gold">
          <Icon name="bolt" size={36} color={colors.navy} />
        </Tile>
        <View style={styles.rewardTexts}>
          <Txt style={styles.rewardLabel}>{t(isVip ? "gift" : "reward")}</Txt>
          <Txt style={styles.rewardBig}>{`+${reward}`}</Txt>
          <View style={styles.fromTo} accessible accessibilityLabel={`${energy} → ${energy + reward}`}>
            <Icon name="bolt" size={14} color={colors.gold} />
            <Txt style={styles.fromToText}>{formatNumber(energy)}</Txt>
            <Icon name="next" size={14} color={colors.muted} />
            <Txt style={[styles.fromToText, styles.fromToGold]}>{formatNumber(energy + reward)}</Txt>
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
      {isVip ? (
        <Button
          big
          label={giftSeconds > 0 ? t("nextGift", { t: formatTime(giftSeconds) }) : t("claimGift")}
          icon="star"
          disabled={giftSeconds > 0 || storeBusy}
          onPress={claim}
        />
      ) : (
        <Button big label={t("watchAd")} icon="play" busy={busy} disabled={storeBusy} onPress={watch} />
      )}
      {error && <Message text={t(error)} ok={false} />}
      <View style={styles.or}>
        <View style={styles.orLine} />
        <Txt style={styles.orText}>{t("energyPacks")}</Txt>
        <View style={styles.orLine} />
      </View>
      <View style={styles.packs}>
        {ENERGY_PACKS.map((pack) => (
          <PackCard
            key={pack.id}
            pack={pack}
            price={packPrices[pack.id] ?? pack.price}
            disabled={busy || storeBusy}
            onPress={() => dispatch(buyPack(pack.id))}
          />
        ))}
      </View>
      {storeBusy && <ActivityIndicator color={colors.gold} />}
      {storeMessage && <Message text={t(storeMessage.key)} ok={storeMessage.ok} />}
      {!isVip && <PlusOffer disabled={busy || storeBusy} onPress={() => dispatch(openModal("vip"))} />}
    </Popup>
  );
}

/** Un paquete de energía: ficha dorada, cantidad y precio. Los destacados llevan su etiqueta. */
function PackCard({ pack, price, disabled, onPress }: { pack: EnergyPack; price: string; disabled?: boolean; onPress: () => void }) {
  const t = useText();
  const tag = "tag" in pack ? pack.tag : null;
  const best = tag === "bestValue";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`+${pack.energy} ${t("energy")}. ${price}`}
      disabled={disabled}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={[styles.packEdge, best && styles.packEdgeBest, disabled && styles.dim]}
    >
      {({ pressed }) => (
        <View style={[styles.packFace, best && styles.packFaceBest, pressed && styles.offerPressed]}>
          {tag && (
            <View style={[styles.packTag, best && styles.packTagBest]}>
              <Txt style={[styles.packTagText, best && styles.packTagTextBest]} numberOfLines={1} adjustsFontSizeToFit>
                {t(tag)}
              </Txt>
            </View>
          )}
          <Tile size={44} look="gold">
            <Icon name="bolt" size={24} color={colors.navy} />
          </Tile>
          <Txt style={styles.packAmount} numberOfLines={1} adjustsFontSizeToFit>{`+${formatNumber(pack.energy)}`}</Txt>
          <View style={styles.pricePill}>
            <Txt style={styles.priceText} numberOfLines={1} adjustsFontSizeToFit>{price}</Txt>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** La compra de Plus (sin anuncios y recarga en 10 segundos), con el aspecto del botón «Plus» y un brillo que la recorre. */
export function PlusOffer({ disabled, onPress }: { disabled?: boolean; onPress: () => void }) {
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
      accessibilityLabel={`${t("noAds")}. ${t("refillTitle")}. ${price}`}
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
              {t("noAds")}
            </Txt>
            <View style={styles.offerPerk}>
              <Icon name="timer" size={14} color={colors.gold} />
              <Txt style={styles.offerText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {t("refillTitle")}
              </Txt>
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

/** Lo que da el VIP: ningún anuncio, la espera de 10 segundos al quedarse sin energía, x5 por nivel y un regalo cada 30 segundos. */
const BENEFITS: { icon: IconName; title: TextKey; detail: TextKey }[] = [
  { icon: "ban", title: "noAds", detail: "noAdsDesc" },
  { icon: "timer", title: "refillTitle", detail: "refillDesc" },
  { icon: "bolt", title: "boostTitle", detail: "boostDesc" },
  { icon: "star", title: "giftClaim", detail: "giftPerk" },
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
      {isVip && (
        <View style={styles.plusOn}>
          <Icon name="check" size={16} color={colors.navy} />
          <Txt style={styles.plusOnText}>{t("plusOn")}</Txt>
        </View>
      )}
      <View style={styles.perks}>
        {BENEFITS.map(({ icon, title, detail }) => (
          <View key={title} style={styles.perk} accessible accessibilityLabel={`${t(title)}. ${t(detail, GIFT_TEXT)}`}>
            <Tile size={44} look="gold">
              <Icon name={icon} size={22} color={colors.navy} />
            </Tile>
            <View style={styles.perkTexts}>
              <Txt style={styles.perkTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {t(title)}
              </Txt>
              <Txt style={styles.perkDetail} numberOfLines={2}>
                {t(detail, GIFT_TEXT)}
              </Txt>
            </View>
          </View>
        ))}
      </View>
      {storeMessage && <Message text={t(storeMessage.key)} ok={storeMessage.ok} />}
      {!isVip && (
        <View>
          <Button big label={t("buy", { p: vipPrice ?? DEFAULT_PRICE })} icon="crown" busy={storeBusy} onPress={() => dispatch(buyVip())} />
          <Txt style={styles.oneTime}>{t("oneTime")}</Txt>
          <TextButton label={t("restore")} disabled={storeBusy} onPress={() => dispatch(restoreVip())} />
        </View>
      )}
    </Popup>
  );
}

function SettingsModal({ onClose }: ModalProps) {
  const t = useText();
  const language = useAppSelector((s) => s.language.language);
  const { share, stage } = useShareImage();
  // La imagen del juego muestra el primer nivel (el del tutorial): nunca uno que el jugador tenga por delante.
  const shareGame = () => {
    const level = getLevel(language, 0);
    share(
      {
        clues: level.clues,
        letters: level.letters.length,
        question: t("whatWord"),
        footer: t("playFree"),
      },
      t("share"),
      () => shareWithLink(t("shareMessage"), t("share"))
    );
  };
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
      <CloudSection />
      <Option icon="help" text={t("howToPlay")} onPress={() => dispatch(openModal("tutorial"))} />
      <Option icon="share" text={t("share")} onPress={shareGame} />
      <Option icon="grid" text={t("moreGames")} onPress={() => dispatch(openModal("games"))} />
      <Option
        icon="shield"
        text={t("privacyPolicy")}
        onPress={() => {
          dispatch(closeModal());
          router.push("/privacy");
        }}
      />
      {privacyOptions && <Option icon="options" text={t("privacyOptions")} onPress={showPrivacyOptions} />}
      {stage}
    </Popup>
  );
}

/** Progreso en la nube con Google Play Juegos: conectar, guardar ahora y recuperar. */
function CloudSection() {
  const t = useText();
  const dispatch = useAppDispatch();
  const { cloud, cloudBusy, cloudMessage } = useAppSelector((s) => s.ui);
  return (
    <View style={styles.group}>
      <View style={styles.line}>
        <IconTile icon="cloud" />
        <View style={styles.cloudTexts}>
          <Txt style={styles.lineText}>{t("cloudTitle")}</Txt>
          <Txt style={styles.cloudHint}>{t(cloud === "unavailable" ? "cloudUnavailable" : "cloudHint")}</Txt>
        </View>
        {cloudBusy && <ActivityIndicator color={colors.gold} />}
      </View>
      <View style={[styles.cloudStatus, styles.divider]}>
        <CloudStatus inline />
      </View>
      {cloud === "signedOut" && (
        <View style={[styles.cloudActions, styles.divider]}>
          <Button tight look="gold" icon="cloud" label={t("cloudConnect")} disabled={cloudBusy} onPress={() => dispatch(connectCloud())} />
        </View>
      )}
      {cloud === "ready" && (
        <View style={[styles.cloudActions, styles.cloudRow, styles.divider]}>
          <View style={styles.cloudButton}>
            <Button tight look="gold" icon="cloud" label={t("cloudSave")} disabled={cloudBusy} onPress={() => dispatch(saveCloudNow())} />
          </View>
          <View style={styles.cloudButton}>
            <Button tight look="soft" icon="retry" label={t("cloudRestore")} disabled={cloudBusy} onPress={() => dispatch(restoreCloudNow())} />
          </View>
        </View>
      )}
      {cloudMessage && (
        <View style={styles.cloudMessage}>
          <Message text={t(cloudMessage.key)} ok={cloudMessage.ok} />
        </View>
      )}
    </View>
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

/** Los otros juegos del estudio, con su ficha de Google Play. */
const GAMES = [
  {
    name: "WordAlign", about: "gameWordAlign", kind: "catPuzzle", icon: require("@/assets/images/games/wordalign.webp"),
    id: "com.wordalign.brain.puzzle",
  },
  {
    name: "Focus", about: "gameFocus", kind: "catBrain", icon: require("@/assets/images/games/focus.webp"),
    id: "com.focus.brain.challenge",
  },
] as const;

function GamesModal({ onClose }: ModalProps) {
  const t = useText();
  return (
    <Popup icon="grid" title={t("moreGames")} subtitle={t("freeOnPlay")} onClose={onClose}>
      <GameList />
    </Popup>
  );
}

/** Las tarjetas de los otros juegos: en «Otros juegos» de ajustes y en el anuncio propio, como en WordAlign. */
export function GameList() {
  const t = useText();
  const open = (id: string) => {
    playEffect("wind");
    // El enlace de la web abre la app de Play Store en Android y la ficha en el navegador en los demás.
    Linking.openURL(`https://play.google.com/store/apps/details?id=${id}`).catch(() => {});
  };
  return (
    <>
      {GAMES.map((game) => (
        <Pressable
          key={game.id}
          accessibilityRole="link"
          accessibilityLabel={`${game.name}. ${t(game.about)}. ${t("download")}`}
          onPress={() => open(game.id)}
          style={({ pressed }) => [styles.game, pressed && styles.pressed]}
        >
          {/* Un brillo arriba: la tarjeta tiene relieve, como las fichas. */}
          <LinearGradient colors={["#ffffff26", "#ffffff00"]} style={styles.gameShine} pointerEvents="none" />
          <View style={styles.gameTop}>
            <View style={styles.gameIconFrame}>
              <Image source={game.icon} style={styles.gameIcon} fadeDuration={0} />
            </View>
            <View style={styles.gameTexts}>
              <Txt style={styles.gameName}>{game.name}</Txt>
              <Txt style={styles.gameAbout}>{t(game.about)}</Txt>
              <View style={styles.chip}>
                <Txt style={styles.chipText}>{t(game.kind)}</Txt>
              </View>
            </View>
          </View>
          <View style={styles.download}>
            <Icon name="play" size={18} color={colors.navy} />
            <Txt style={styles.downloadText} numberOfLines={1} adjustsFontSizeToFit>
              {t("download")}
            </Txt>
          </View>
        </Pressable>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  game: {
    gap: 12, padding: 14, borderRadius: 24, backgroundColor: "#0a1f66b3", overflow: "hidden",
    borderWidth: 1.5, borderColor: "#ffffff2e", borderBottomWidth: 4, borderBottomColor: "#06143f",
  },
  gameShine: { position: "absolute", left: 0, right: 0, top: 0, height: 60 },
  gameTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  chip: {
    alignSelf: "flex-start", marginTop: 6, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8, backgroundColor: "#ffffff1f",
  },
  chipText: { color: "#dbe6ff", fontSize: 12, fontWeight: "900" },
  // Marco blanco y sombra: el icono se ve como una ficha del juego.
  gameIconFrame: {
    borderRadius: 22, borderWidth: 3, borderColor: "#ffffffe6", boxShadow: "0 6px 12px #04103399",
    backgroundColor: colors.navy, overflow: "hidden",
  },
  gameIcon: { width: 72, height: 72 },
  gameTexts: { flex: 1, gap: 2 },
  gameName: { color: "#fff", fontSize: 20, fontWeight: "900" },
  gameAbout: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  download: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 11,
    borderRadius: 14, backgroundColor: colors.gold, borderBottomWidth: 4, borderBottomColor: colors.goldEdge,
  },
  downloadText: { color: colors.navy, fontSize: 16, fontWeight: "900" },
  perks: { gap: 8 },
  perk: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 10, paddingRight: 12, borderRadius: 18,
    backgroundColor: colors.well, borderWidth: 1, borderColor: colors.line,
  },
  perkTexts: { flex: 1, gap: 2 },
  perkTitle: { color: colors.text, fontSize: 16, fontWeight: "900" },
  perkDetail: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: "700" },
  plusOn: {
    alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 16, backgroundColor: colors.green, marginTop: -2,
  },
  plusOnText: { color: colors.navy, fontSize: 14, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.5 },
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
  offerTexts: { flex: 1, gap: 5, alignItems: "flex-start" },
  offerTitle: { color: "#fff", fontSize: 18, lineHeight: 22, fontWeight: "900" },
  offerPerk: {
    maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 7, paddingRight: 9, paddingVertical: 3,
    borderRadius: 10, backgroundColor: "#0b1b6399",
  },
  offerText: { flexShrink: 1, color: "#fff", fontSize: 13, lineHeight: 17, fontWeight: "800" },
  pricePill: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.gold, borderBottomWidth: 3,
    borderBottomColor: colors.goldEdge,
  },
  priceText: { color: colors.navy, fontSize: 14, fontWeight: "900" },
  packs: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  packEdge: { flexGrow: 1, flexBasis: "45%", borderRadius: 20, backgroundColor: colors.softEdge, paddingBottom: 4, marginTop: 8 },
  packEdgeBest: { backgroundColor: colors.goldEdge },
  packFace: {
    alignItems: "center", gap: 6, paddingTop: 16, paddingBottom: 10, paddingHorizontal: 8, borderRadius: 20,
    backgroundColor: colors.soft, borderWidth: 1.5, borderColor: "#ffffff40",
  },
  packFaceBest: { borderColor: colors.gold, borderWidth: 2 },
  packTag: {
    position: "absolute", top: -10, maxWidth: "92%", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9,
    backgroundColor: colors.navy, borderWidth: 1.5, borderColor: "#ffffff59",
  },
  packTagBest: { backgroundColor: colors.gold, borderColor: colors.goldEdge },
  packTagText: { color: "#fff", fontSize: 11, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.5 },
  packTagTextBest: { color: colors.navy },
  packAmount: { color: colors.gold, fontSize: 24, lineHeight: 28, fontWeight: "900", fontVariant: ["tabular-nums"] },
  cloudTexts: { flex: 1, gap: 2 },
  cloudHint: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "700" },
  cloudActions: { paddingVertical: 10 },
  cloudRow: { flexDirection: "row", gap: 8 },
  cloudButton: { flex: 1 },
  cloudMessage: { paddingBottom: 10 },
  cloudStatus: { paddingVertical: 10 },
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
