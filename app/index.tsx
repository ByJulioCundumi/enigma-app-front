import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Image, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import LevelCard, { cardSize, LEVEL_BADGE_HEIGHT } from "@/components/LevelCard";
import Page from "@/components/Page";
import PlayButton from "@/components/PlayButton";
import TopBar from "@/components/TopBar";
import { ENERGY_COST } from "@/data/energy";
import { getLevel, isGameCompleted } from "@/data/levels";
import { useArea } from "@/hooks/useArea";
import { useText } from "@/i18n/useText";
import { playEffect, setMusicTrack } from "@/services/sound";
import { spendEnergy } from "@/store/actions";
import { useAppDispatch, useAppSelector } from "@/store/store";

/** Proporción del logo de fichas (alto / ancho). */
const LOGO_RATIO = 286 / 900;

export default function Home() {
  const t = useText();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { width, height } = useWindowDimensions();
  const language = useAppSelector((s) => s.language.language);
  const isVip = useAppSelector((s) => s.vip.isVip);
  const progress = useAppSelector((s) => s.progress.level);
  const completed = isGameCompleted(language, progress);
  const level = getLevel(language, progress);
  const leaving = useRef(false);
  const { ref: areaRef, area, onLayout } = useArea();

  const short = height < 680;
  // Como en WordAlign: deja aire a los lados y cede sitio a las pistas en pantallas bajas.
  const logoWidth = Math.min(420, width * 0.78, (height * (short ? 0.15 : 0.19) - 22) / LOGO_RATIO);
  // La tarjeta ocupa lo que dejan libre el logo y el botón.
  const card = cardSize(area.width * 0.95, area.height - LEVEL_BADGE_HEIGHT);

  useEffect(() => setMusicTrack("home"), []);

  const play = () => {
    if (leaving.current || completed) return;
    if (!dispatch(spendEnergy())) {
      playEffect("error");
      return;
    }
    playEffect("wind");
    leaving.current = true;
    router.replace("/GameRoom");
  };

  return (
    <Page look="home">
      <TopBar compact={short} />
      <View style={styles.body}>
        <Logo width={logoWidth} />
        <View ref={areaRef} style={styles.cardArea} onLayout={onLayout}>
          {area.height > 0 && (
            <LevelCard number={level.number} clues={level.clues} completed={completed} width={card.width} height={card.height} />
          )}
        </View>
        <View style={styles.bottom}>
          <Text style={styles.cta}>{t("whatWord")}</Text>
          <PlayButton label={t("play")} cost={isVip ? "free" : ENERGY_COST} disabled={completed} onPress={play} />
        </View>
      </View>
    </Page>
  );
}

/** Logo de fichas que flota, con el subtítulo en el idioma del juego (como en WordAlign). */
function Logo({ width }: { width: number }) {
  const t = useText();
  const float = useSharedValue(0);

  useEffect(() => {
    float.set(withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.ease) }), -1, true));
    return () => cancelAnimation(float);
  }, [float]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(float.get(), [0, 1], [0, -10]) }, { scale: interpolate(float.get(), [0, 1], [1, 1.03]) }],
  }));

  return (
    <Animated.View style={[styles.logo, style]} accessible accessibilityRole="image" accessibilityLabel="Enigma">
      <Image
        source={require("@/assets/images/logo.webp")}
        style={{ width, height: width * LOGO_RATIO }}
        resizeMode="contain"
        fadeDuration={0}
      />
      <Text style={styles.tagline}>{t("tagline")}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center" },
  logo: { alignItems: "center", marginTop: 18 },
  tagline: {
    color: "#fff", fontSize: 17, fontWeight: "900", letterSpacing: 2, textAlign: "center", marginTop: 4,
    textShadowColor: "#06214f", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4,
  },
  cardArea: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center", minHeight: 190 },
  bottom: { alignItems: "center", gap: 18, paddingTop: 12, paddingBottom: 18 },
  cta: {
    color: "#fff", fontWeight: "800", fontSize: 14, backgroundColor: "#ffffff15", paddingHorizontal: 15, paddingVertical: 5,
    borderRadius: 15, overflow: "hidden",
  },
});
