import { LinearGradient } from "expo-linear-gradient";
import { useEffect, type ReactNode } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn,
} from "react-native-reanimated";

import { useText } from "@/i18n/useText";
import { Confetti, Sunburst } from "./Background";
import Button from "./Button";
import EnergyStat from "./EnergyStat";
import Icon, { type IconName } from "./Icon";
import VipButton from "./VipButton";
import { colors, formatTime } from "./theme";

type WinProps = {
  number: number;
  word: string;
  stars: number;
  seconds: number;
  hints: number;
  /** Es el último nivel del juego. */
  last: boolean;
  busy: boolean;
  onNext: () => void;
  onHome: () => void;
};

/** Nivel superado, como en WordAlign: estrellas, la palabra, el tiempo y las pistas usadas. */
export function WinScreen({ number, word, stars, seconds, hints, last, busy, onNext, onHome }: WinProps) {
  const t = useText();
  return (
    <Screen rays="rgba(131,255,214,0.12)" effects={<Confetti />}>
      <View style={styles.stars} accessible accessibilityLabel={`${stars}/3`}>
        {[1, 2, 3].map((n) => (
          <Animated.View key={n} entering={ZoomIn.delay(100 + n * 160).springify()} style={n === 2 && styles.middleStar}>
            <Icon name="star" size={n === 2 ? 84 : 62} color={n <= stars ? "#ffd700" : colors.line} />
          </Animated.View>
        ))}
      </View>
      <Text style={styles.title}>{t(last ? "congrats" : "levelDone")}</Text>
      <Text style={styles.subtitle}>{t("level", { n: number })}</Text>
      <WordTiles word={word} color={colors.teal} />
      <View style={styles.stats}>
        <Stat icon="timer" label={t("timeUsed")} value={formatTime(seconds)} />
        <Stat icon="hint" label={t("hintsUsed")} value={String(hints)} />
      </View>
      <Actions>
        {last ? (
          <Text style={styles.hint}>{t("allDone")}</Text>
        ) : (
          <Button shine label={t("next")} color={colors.green} busy={busy} onPress={onNext} />
        )}
        <Button plain icon="home" label={t("back")} disabled={busy} onPress={onHome} />
      </Actions>
    </Screen>
  );
}

type LoseProps = { number: number; word: string; cost: number | "free"; onRetry: () => void; onHome: () => void };

/** Se acabó el tiempo: la cara de siempre, la respuesta y reintentar. Arriba, Plus y energía por si falta. */
export function LoseScreen({ number, word, cost, onRetry, onHome }: LoseProps) {
  const t = useText();
  return (
    <Screen
      rays="rgba(255,120,120,0.11)"
      top={
        <View style={styles.status}>
          <VipButton />
          <EnergyStat />
        </View>
      }
    >
      <Face />
      <Text style={styles.title}>{t("timeUp")}</Text>
      <Text style={styles.subtitle}>{t("level", { n: number })}</Text>
      <WordTiles word={word} color="#d8edff4d" />
      <Text style={styles.hint}>{t("soClose")}</Text>
      <Actions>
        <Button label={t("retry")} icon="retry" color={colors.red} cost={cost} onPress={onRetry} />
        <Button plain icon="home" label={t("back")} onPress={onHome} />
      </Actions>
    </Screen>
  );
}

type ScreenProps = { rays: string; effects?: ReactNode; top?: ReactNode; children: ReactNode };

function Screen({ rays, effects, top, children }: ScreenProps) {
  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.screen} accessibilityViewIsModal>
      <Sunburst color={rays} />
      {top && <View style={styles.top}>{top}</View>}
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
      {effects}
    </Animated.View>
  );
}

/** La cara de derrota de siempre, con su latido. */
function Face() {
  const zoom = useSharedValue(1);

  useEffect(() => {
    zoom.set(withRepeat(withTiming(1.05, { duration: 1200 }), -1, true));
    return () => cancelAnimation(zoom);
  }, [zoom]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: zoom.get() }] }));

  return (
    <Animated.View entering={ZoomIn.springify()} style={styles.faceWrap}>
      <Animated.View style={[styles.face, style]}>
        <LinearGradient colors={["#f87171", "#b91c1c"]} style={styles.faceFill}>
          <Image source={require("@/assets/images/ui/fail.png")} style={styles.faceImage} resizeMode="contain" fadeDuration={0} />
        </LinearGradient>
      </Animated.View>
    </Animated.View>
  );
}

const Actions = ({ children }: { children: ReactNode }) => (
  <Animated.View entering={FadeInDown.delay(250)} style={styles.actions}>
    {children}
  </Animated.View>
);

const WordTiles = ({ word, color }: { word: string; color: string }) => {
  const letters = Array.from(word);
  // Las palabras largas se encogen para caber en una línea.
  const side = letters.length > 8 ? Math.max(26, Math.floor(300 / letters.length) - 6) : 38;
  return (
    <View style={styles.word} accessible accessibilityLabel={word}>
      {letters.map((letter, i) => (
        <View key={i} style={[styles.letter, { width: side, height: side, backgroundColor: color }]}>
          <Text allowFontScaling={false} style={[styles.letterText, { fontSize: side * 0.47 }]}>
            {letter}
          </Text>
        </View>
      ))}
    </View>
  );
};

const Stat = ({ icon, label, value }: { icon: IconName; label: string; value: string }) => (
  <View style={styles.stat}>
    <Icon name={icon} size={22} color={colors.teal} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 10, overflow: "hidden",
    backgroundColor: "rgba(5,9,20,0.95)",
  },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  top: { alignItems: "flex-end", paddingTop: 16, paddingHorizontal: 16 },
  status: { flexDirection: "row", alignItems: "center", gap: 10 },
  stars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 2 },
  middleStar: { marginBottom: 18 },
  faceWrap: { width: "100%", maxWidth: 360, marginBottom: 8 },
  face: { height: 170, borderRadius: 16, borderWidth: 2, borderColor: "#ffffff9c", overflow: "hidden" },
  faceFill: { flex: 1, alignItems: "center", justifyContent: "center" },
  faceImage: { width: "72%", height: "58%" },
  title: {
    color: "#fff", fontSize: 22, fontWeight: "900", letterSpacing: 2, textAlign: "center", paddingVertical: 6,
    paddingHorizontal: 14, borderRadius: 10, backgroundColor: "#ccd1ff1e",
  },
  subtitle: { color: colors.muted, fontSize: 16, fontWeight: "700", marginTop: -6 },
  hint: { color: "#a9b8cc", fontSize: 14, textAlign: "center" },
  word: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  letter: { borderRadius: 10, alignItems: "center", justifyContent: "center" },
  letterText: { color: "#f5f5f5", fontWeight: "900" },
  stats: { flexDirection: "row", gap: 12, width: "100%", maxWidth: 360 },
  stat: {
    flex: 1, alignItems: "center", paddingVertical: 10, paddingHorizontal: 8, borderRadius: 16, borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.panel,
  },
  statValue: { color: "#fff", fontSize: 24, fontWeight: "900", fontVariant: ["tabular-nums"] },
  statLabel: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  actions: { width: "100%", maxWidth: 300, gap: 6, marginTop: 12 },
});
