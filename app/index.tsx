import { useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import Button from "@/components/Button";
import GaryHome from "@/components/GaryHome";
import LevelCard, { cardSize } from "@/components/LevelCard";
import LogoIntro, { introPending, type Rect } from "@/components/LogoIntro";
import Page from "@/components/Page";
import { CloudButton } from "@/components/CloudStatus";
import Icon from "@/components/Icon";
import Ribbon from "@/components/Ribbon";
import TopBar, { TrophyButton } from "@/components/TopBar";
import { colors } from "@/components/theme";
import Txt from "@/components/Txt";
import { ENERGY_COST } from "@/data/energy";
import { solvedTotal } from "@/data/progress";
import { REMINDERS_FROM } from "@/data/reminders";
import { getLevel, isGameCompleted } from "@/data/levels";
import { useArea } from "@/hooks/useArea";
import { useText } from "@/i18n/useText";
import { remindersAvailable } from "@/services/reminders";
import { playEffect, setMusicTrack } from "@/services/sound";
import { useAppActive } from "@/hooks/useAppActive";
import { useAdDue } from "@/hooks/useAdDue";
import { useHiddenClues } from "@/hooks/useHiddenClues";
import { useProgress } from "@/hooks/useProgress";
import { playInterstitial, spendEnergy } from "@/store/actions";
import { openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";

/** Proporción del logo (alto / ancho). */
const LOGO_RATIO = 300 / 1000;
/** El anuncio que toca sale tras este rato en el inicio, no nada más llegar ni al volver de otra app. */
const HOME_AD_DELAY_MS = 2000;
/** Idiomas en los que ya se felicitó por completar el juego en esta sesión. */
const congratulated = new Set<string>();

export default function Home() {
  const t = useText();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { width, height } = useWindowDimensions();
  const language = useAppSelector((s) => s.language.language);
  const isVip = useAppSelector((s) => s.vip.isVip);
  const garyOn = useAppSelector((s) => s.prefs.gary);
  const progress = useProgress();
  const completed = isGameCompleted(language, progress.level);
  const level = getLevel(language, progress.level, progress);
  const { hidden } = useHiddenClues(language, progress.seed, level.number);
  const leaving = useRef(false);
  // Al abrir la app, las fichas de la pantalla de carga se convierten en el logo y lo demás aparece detrás.
  const [intro, setIntro] = useState(introPending);
  const [opening] = useState(intro);
  const [logoRect, setLogoRect] = useState<Rect | null>(null);
  const arrive = (delay: number) => (opening ? FadeInDown.delay(delay).duration(420) : undefined);
  const { ref: areaRef, area, onLayout } = useArea();

  const short = height < 700;
  const logoWidth = Math.min(440, width * 0.9, (height * (short ? 0.14 : 0.18)) / LOGO_RATIO);
  // El tablero ocupa lo que dejan libre el logo, el nivel y el botón (con aire para la inclinación).
  const card = cardSize(Math.min(area.width, 460) * 0.86, area.height * 0.88);
  // Gary mide lo que deja el hueco entre el lema y el tablero: callado, asoma hasta los ojos sin tapar el lema.
  const garySize = Math.round(Math.max(48, Math.min(92, ((area.height - card.height) / 2 + 4) / 0.71)));

  useEffect(() => setMusicTrack("home"), []);

  // El inicio es una pausa: si ya toca anuncio (pasó un minuto desde el último), sale tras un momento en esta pantalla,
  // sin ventanas abiertas y con la app a la vista (al volver de otra app tampoco salta de golpe).
  const active = useAppActive();
  const adDue = useAdDue();
  const busy = useAppSelector((s) => s.ui.modal !== null || s.ui.adShowing || s.ui.houseAd !== null);
  useEffect(() => {
    if (isVip || !active || busy || !adDue) return;
    const timer = setTimeout(() => {
      if (!leaving.current) dispatch(playInterstitial());
    }, HOME_AD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isVip, active, busy, adDue, dispatch]);

  // Juego completado en este idioma: se felicita una vez por sesión, tras el aviso del último logro.
  const announcing = useAppSelector((s) => s.ui.unlocked.length > 0);
  useEffect(() => {
    if (!completed || intro || busy || announcing || !active || congratulated.has(language)) return;
    const timer = setTimeout(() => {
      congratulated.add(language);
      dispatch(openModal("finished"));
    }, 700);
    return () => clearTimeout(timer);
  }, [completed, intro, busy, announcing, active, language, dispatch]);

  // Los avisos para volver se ofrecen una sola vez, en calma y cuando ya conoce el juego. Después, en Ajustes.
  const offer = useAppSelector((s) => !s.reminders.asked && solvedTotal(s.progress.langs) >= REMINDERS_FROM);
  useEffect(() => {
    if (!offer || completed || intro || busy || announcing || !active || !remindersAvailable()) return;
    const timer = setTimeout(() => {
      if (!leaving.current) dispatch(openModal("reminders"));
    }, 900);
    return () => clearTimeout(timer);
  }, [offer, completed, intro, busy, announcing, active, dispatch]);

  const play = () => {
    // Con un anuncio a punto de salir se espera: si no, saldría encima del nivel y el tiempo se acabaría detrás.
    if (leaving.current || completed || busy) return;
    if (!dispatch(spendEnergy())) {
      playEffect("error");
      return;
    }
    leaving.current = true;
    router.replace("/GameRoom");
  };

  return (
    <Page look="home" overlay={intro && <LogoIntro target={logoRect} onDone={() => setIntro(false)} />}>
      <TopBar />
      <View style={styles.body}>
        <Logo width={logoWidth} top={Math.round(height * (short ? 0.025 : 0.045))} hidden={intro} opening={opening} onPlace={setLogoRect} />
        <View ref={areaRef} style={styles.cardArea} onLayout={onLayout}>
          {area.height > 0 && (
            // Gary se asoma por detrás del tablero, igual de inclinado y por encima de lo que haya: no ocupa sitio ni mueve nada.
            <Animated.View entering={arrive(620)} style={styles.tilt}>
              {garyOn && <GaryHome key={language} size={garySize} completed={completed} busy={busy} delay={opening ? 1500 : 250} />}
              <LevelCard
                number={level.number}
                clues={level.clues}
                completed={completed}
                hidden={hidden}
                width={card.width}
                height={card.height}
              />
            </Animated.View>
          )}
        </View>
        <Animated.View entering={arrive(780)} style={[styles.bottom, { gap: short ? 10 : 14 }]}>
          {completed ? (
            <View style={styles.completedRow}>
              <TrophyButton />
              <CloudButton />
            </View>
          ) : (
            <View style={styles.levelRow}>
              <View style={styles.trophy}>
                <TrophyButton />
              </View>
              <Ribbon small={short} label={t("levelLabel")} number={level.number} />
              {/* Si el progreso está guardado en la nube: siempre a la vista, al otro lado del nivel. */}
              <View style={styles.cloud}>
                <CloudButton />
              </View>
            </View>
          )}
          <View style={styles.play}>
            {completed ? (
              <Button big label={t("playAgain")} onPress={() => dispatch(openModal("finished"))} />
            ) : (
              <Button big label={t("play")} cost={ENERGY_COST} onPress={play} />
            )}
          </View>
          <View style={styles.cta}>
            <Icon name="hint" size={20} color={colors.sky} />
            <Txt style={styles.ctaText}>{t("homeHint")}</Txt>
          </View>
        </Animated.View>
      </View>
    </Page>
  );
}

type LogoProps = {
  width: number;
  top: number;
  /** Mientras dura la entrada, el logo lo dibuja LogoIntro en este mismo sitio. */
  hidden: boolean;
  opening: boolean;
  onPlace: (rect: Rect) => void;
};

/** Logo con el lema debajo, flotando suavemente. */
function Logo({ width, top, hidden, opening, onPlace }: LogoProps) {
  const t = useText();
  const float = useSharedValue(0);

  useEffect(() => {
    if (hidden) return;
    float.set(withRepeat(withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(float);
  }, [float, hidden]);

  const place = useRef<ComponentRef<typeof View>>(null);
  const measure = () => place.current?.measureInWindow((x, y) => onPlace({ x, y, width }));

  // Sube y baja unos pocos píxeles, despacio: se nota vivo sin distraer. Sale de su sitio exacto, donde lo deja la entrada.
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -float.get() * 8 }] }));

  return (
    <Animated.View style={[styles.logo, { marginTop: top }, style]} accessible accessibilityRole="image" accessibilityLabel="Enigma">
      <View ref={place} onLayout={measure} collapsable={false}>
        <Image
          source={require("@/assets/images/logo.webp")}
          style={{ width, height: width * LOGO_RATIO, opacity: hidden ? 0 : 1 }}
          resizeMode="contain"
          fadeDuration={0}
        />
      </View>
      <Animated.View entering={opening ? FadeIn.delay(1300).duration(400) : undefined}>
        <Txt style={styles.tagline}>{t("whatWord")}</Txt>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tilt: { transform: [{ rotate: "-3deg" }] },
  cta: { flexDirection: "row", alignItems: "center", gap: 8 },
  levelRow: { justifyContent: "center" },
  completedRow: { flexDirection: "row", gap: 18 },
  trophy: { position: "absolute", right: "100%", top: 0, bottom: 0, marginRight: 12, justifyContent: "center" },
  cloud: { position: "absolute", left: "100%", top: 0, bottom: 0, marginLeft: 12, justifyContent: "center" },
  ctaText: { color: colors.sky, fontSize: 16, fontWeight: "900" },
  body: { flex: 1, width: "100%", maxWidth: 560, alignSelf: "center", alignItems: "center" },
  logo: { alignItems: "center" },
  tagline: {
    color: "#fff", fontSize: 16, fontWeight: "900", letterSpacing: 3, textAlign: "center", marginTop: 2, textTransform: "uppercase",
    textShadowColor: "#0a2a7a", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4,
  },
  cardArea: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center", minHeight: 190 },
  bottom: { alignSelf: "stretch", alignItems: "center", paddingTop: 8, paddingBottom: 4 },
  play: { width: "100%", maxWidth: 320 },
});
