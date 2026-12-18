import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AD_REWARD, GIFT_TEXT } from "@/data/energy";
import { useBottomSpace } from "@/hooks/useBottomSpace";
import { useAppActive } from "@/hooks/useAppActive";
import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { closeHouseAd } from "@/store/actions";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Icon, { type IconName } from "./Icon";
import { GameList, PlusOffer } from "./Modals";
import { TileWall } from "./Page";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, gradients } from "./theme";

/** Lo que dura cada anuncio propio antes de poder cerrarlo. */
const SECONDS = { interstitial: 15, rewarded: 20 } as const;
const LOGO_RATIO = 300 / 1000;

const PERKS: { icon: IconName; text: TextKey }[] = [
  { icon: "ban", text: "noAds" },
  { icon: "timer", text: "refillTitle" },
  { icon: "bolt", text: "boostTitle" },
  { icon: "star", text: "giftPerk" },
];

/** Cuántos anuncios propios han salido: se turnan la oferta de Plus y los otros juegos. */
let shown = 0;

/**
 * Anuncio propio a pantalla completa, como el de WordAlign, para cuando no hay uno real (sin internet o en Expo Go): uno
 * invita a comprar Plus y el siguiente enseña los otros juegos. Se puede cerrar al acabar la cuenta atrás; el de energía da el premio entonces.
 */
export default function HouseAd() {
  const kind = useAppSelector((s) => s.ui.houseAd);
  if (!kind) return null;
  return <HouseAdScreen key={kind} kind={kind} />;
}

function HouseAdScreen({ kind }: { kind: keyof typeof SECONDS }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const bottomSpace = useBottomSpace();
  const active = useAppActive();
  const total = SECONDS[kind];
  const [left, setLeft] = useState<number>(total);
  const done = left === 0;
  const rewarded = kind === "rewarded";
  const [promo] = useState(() => (shown++ % 2 === 0 ? "plus" : "games"));

  // La cuenta atrás se detiene con la app en segundo plano.
  useEffect(() => {
    if (!active || done) return;
    const timer = setTimeout(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [active, done, left]);

  const close = () => {
    if (!done) return;
    playEffect("wind");
    dispatch(closeHouseAd(rewarded));
  };

  const buy = () => {
    dispatch(closeHouseAd(rewarded && done));
    dispatch(openModal("vip"));
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <Animated.View entering={FadeIn.duration(180)} style={styles.screen} accessibilityViewIsModal>
        <LinearGradient colors={gradients.home} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
        <TileWall />
        <View style={[styles.top, { paddingTop: Math.max(insets.top, 14) }]}>
          <View style={styles.adTag}>
            <Txt style={styles.adTagText}>{t("adLabel")}</Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={done ? t("close") : `${left}`}
            accessibilityState={{ disabled: !done }}
            disabled={!done}
            hitSlop={10}
            onPress={close}
            style={[styles.timer, done && styles.timerDone]}
          >
            {done ? <Icon name="close" size={20} color={colors.navy} /> : <Txt style={styles.timerText}>{left}</Txt>}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace + 8 }]}>
          <Animated.View entering={ZoomIn.delay(80).springify()}>
            <Image
              source={require("@/assets/images/logo.webp")}
              style={{ width: 280, height: 280 * LOGO_RATIO }}
              resizeMode="contain"
              fadeDuration={0}
            />
          </Animated.View>
          {promo === "plus" ? (
            <>
              <View style={styles.heading}>
                <Txt style={styles.title}>{t("houseTitle")}</Txt>
                <Txt style={styles.pitch}>{t("housePitch")}</Txt>
              </View>
              <View style={styles.perks}>
                {PERKS.map(({ icon, text }) => (
                  <View key={text} style={styles.perk}>
                    <Tile size={40} look="gold">
                      <Icon name={icon} size={20} color={colors.navy} />
                    </Tile>
                    <Txt style={styles.perkText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                      {t(text, GIFT_TEXT)}
                    </Txt>
                    <Icon name="check" size={20} color={colors.green} />
                  </View>
                ))}
              </View>
              <View style={styles.offer}>
                <PlusOffer onPress={buy} />
              </View>
            </>
          ) : (
            <>
              <View style={styles.heading}>
                <Txt style={styles.title}>{t("houseGamesTitle")}</Txt>
                <Txt style={styles.pitch}>{t("houseGamesPitch")}</Txt>
              </View>
              <View style={styles.games}>
                <GameList />
              </View>
            </>
          )}

          <View style={styles.progressBox}>
            <View style={styles.progress}>
              <View style={[styles.fill, { width: `${((total - left) / total) * 100}%` }]} />
            </View>
            <Txt style={[styles.progressText, done && rewarded && styles.earned]}>
              {rewarded
                ? done
                  ? t("rewardReady", { n: AD_REWARD })
                  : t("rewardIn", { n: left })
                : done
                  ? t("canClose")
                  : t("closeIn", { n: left })}
            </Txt>
          </View>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  adTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: "#07124acc" },
  adTagText: { color: "#fff", fontSize: 12, fontWeight: "900", letterSpacing: 1, textTransform: "uppercase" },
  timer: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "#07124acc",
    borderWidth: 2, borderColor: "#ffffff59",
  },
  timerDone: { backgroundColor: "#fff", borderColor: "#fff" },
  timerText: { color: "#fff", fontSize: 16, fontWeight: "900", fontVariant: ["tabular-nums"] },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 18, paddingHorizontal: 22, paddingTop: 8 },
  heading: { alignItems: "center", gap: 6, maxWidth: 380 },
  title: {
    color: "#fff", fontSize: 28, fontWeight: "900", textAlign: "center",
    textShadowColor: "#0a1a6a", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4,
  },
  pitch: { color: "#e3eeff", fontSize: 16, lineHeight: 22, fontWeight: "700", textAlign: "center" },
  perks: { width: "100%", maxWidth: 360, gap: 8, padding: 12, borderRadius: 22, backgroundColor: colors.well },
  perk: { flexDirection: "row", alignItems: "center", gap: 12 },
  perkText: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "800" },
  offer: { width: "100%", maxWidth: 360 },
  games: { width: "100%", maxWidth: 360, gap: 12 },
  progressBox: { width: "100%", maxWidth: 360, gap: 8, alignItems: "center" },
  progress: { width: "100%", height: 8, borderRadius: 8, overflow: "hidden", backgroundColor: "#ffffff24" },
  fill: { height: "100%", borderRadius: 8, backgroundColor: colors.gold },
  progressText: { color: colors.muted, fontSize: 14, fontWeight: "800", textAlign: "center" },
  earned: { color: colors.gold },
});
