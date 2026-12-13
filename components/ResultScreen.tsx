import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useText } from "@/i18n/useText";
import Button, { TextButton } from "./Button";
import Confetti from "./Confetti";
import EnergyStat from "./EnergyStat";
import Icon from "./Icon";
import { Backdrop } from "./Page";
import Star from "./Star";
import StatBar from "./StatBar";
import Tile, { type TileLook } from "./Tile";
import Txt from "./Txt";
import VipButton from "./VipButton";
import { colors, formatLevel, formatTime, gradients, shadow } from "./theme";

type WinProps = {
  number: number;
  word: string;
  stars: number;
  /** Energía ganada con el nivel. */
  reward: number;
  /** VIP: el premio va multiplicado por cinco. */
  boosted: boolean;
  seconds: number;
  hints: number;
  /** Es el último nivel del juego. */
  last: boolean;
  busy: boolean;
  onNext: () => void;
  onHome: () => void;
};

/** Nivel superado: estrellas, la palabra descubierta, el tiempo y las pistas usadas. */
export function WinScreen({ number, word, stars, seconds, hints, reward, boosted, last, busy, onNext, onHome }: WinProps) {
  const t = useText();
  const { width } = useWindowDimensions();
  return (
    <Screen look="win">
      <View style={styles.stars} accessible accessibilityLabel={`${stars}/3`}>
        <Confetti x={STARS_WIDTH / 2} y={60} reach={Math.min(width, 420) * 0.55} />
        {[1, 2, 3].map((n) => (
          <Animated.View key={n} entering={ZoomIn.delay(80 + n * 140).springify()} style={n === 2 && styles.middleStar}>
            <Star size={n === 2 ? 104 : 78} color={n <= stars ? colors.gold : "#ffffff2e"} />
          </Animated.View>
        ))}
      </View>
      <View style={styles.heading}>
        <Txt style={styles.title}>{t(last ? "congrats" : "levelDone")}</Txt>
        <Txt style={styles.subtitle}>{t("level", { n: formatLevel(number) })}</Txt>
      </View>
      <Animated.View
        entering={ZoomIn.delay(420).springify()}
        style={styles.reward}
        accessible
        accessibilityLabel={`${t("energy")} +${reward}`}
      >
        <Icon name="bolt" size={18} color={colors.gold} />
        <Txt style={styles.rewardText}>{`+${reward}`}</Txt>
        {boosted && (
          <View style={styles.boost}>
            <Icon name="crown" size={12} color={colors.navy} />
            <Txt style={styles.boostText}>x5</Txt>
          </View>
        )}
      </Animated.View>
      <Animated.View entering={ZoomIn.delay(200).duration(280)}>
        <WordTiles word={word} look="green" />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(250)} style={styles.card}>
        <StatBar
          left={{ icon: "timer", color: colors.sky, label: t("timeUsed"), value: formatTime(seconds) }}
          right={{ icon: "hint", color: colors.gold, label: t("hintsUsed"), value: String(hints) }}
        />
      </Animated.View>
      <View style={styles.actions}>
        {last ? (
          <Txt style={styles.note}>{t("allDone")}</Txt>
        ) : (
          <Button big label={t("next")} busy={busy} onPress={onNext} />
        )}
        <TextButton icon="home" label={t("back")} disabled={busy} onPress={onHome} />
      </View>
    </Screen>
  );
}

type LoseProps = { number: number; length: number; cost: number | "free"; onRetry: () => void; onHome: () => void };

/**
 * Se acabó el tiempo: la palabra sigue tapada (el nivel se repite, así que revelarla lo regalaría) y reintentar.
 * Arriba, Plus y energía por si falta.
 */
export function LoseScreen({ number, length, cost, onRetry, onHome }: LoseProps) {
  const t = useText();
  return (
    <Screen
      look="lose"
      top={
        <View style={styles.status}>
          <VipButton />
          <EnergyStat />
        </View>
      }
    >
      <Animated.View entering={ZoomIn.springify()}>
        <Tile size={96} look="red">
          <Txt allowFontScaling={false} style={styles.mark}>
            ?
          </Txt>
        </Tile>
      </Animated.View>
      <View style={styles.heading}>
        <Txt style={styles.title}>{t("timeUp")}</Txt>
        <Txt style={styles.subtitle}>{t("level", { n: formatLevel(number) })}</Txt>
      </View>
      <Animated.View entering={FadeInDown.delay(150)} style={styles.reveal}>
        <WordTiles word={"?".repeat(length)} look="blank" hidden />
        <Txt style={styles.note}>{t("soClose")}</Txt>
      </Animated.View>
      <View style={styles.actions}>
        <Button big label={t("retry")} icon="retry" cost={cost} onPress={onRetry} />
        <TextButton icon="home" label={t("back")} onPress={onHome} />
      </View>
    </Screen>
  );
}

function Screen({ look, top, children }: { look: "win" | "lose"; top?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.screen} accessibilityViewIsModal>
      <LinearGradient colors={gradients[look]} style={StyleSheet.absoluteFill} />
      <Backdrop />
      {top && <View style={[styles.top, { paddingTop: Math.max(insets.top, 14) }]}>{top}</View>}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: top ? 8 : Math.max(insets.top, 14), paddingBottom: Math.max(insets.bottom, 14) },
        ]}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

/** La palabra en fichas; las largas se encogen para caber en una línea. */
function WordTiles({ word, look, hidden }: { word: string; look: TileLook; hidden?: boolean }) {
  const letters = Array.from(word);
  const t = useText();
  const side = letters.length > 7 ? Math.max(28, Math.floor(320 / letters.length) - 6) : 44;
  return (
    <View style={styles.word} accessible accessibilityLabel={hidden ? t("soClose") : word}>
      {letters.map((letter, i) => (
        <Tile key={i} size={side} look={look} letter={letter} />
      ))}
    </View>
  );
}

const STARS_WIDTH = 268;

const styles = StyleSheet.create({
  screen: {
    position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 10, overflow: "hidden", backgroundColor: colors.bg,
  },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 18, paddingHorizontal: 20 },
  top: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 14 },
  status: { flexDirection: "row", alignItems: "center", gap: 8 },
  stars: { width: STARS_WIDTH, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 2 },
  middleStar: { marginBottom: 20 },
  heading: { alignItems: "center", gap: 2 },
  title: { color: colors.text, fontSize: 29, fontWeight: "900", textAlign: "center" },
  subtitle: { color: colors.muted, fontSize: 17, fontWeight: "800" },
  reward: {
    alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 999, backgroundColor: colors.well, borderWidth: 1.5, borderColor: "#ffc92873",
  },
  rewardText: { color: colors.gold, fontSize: 20, fontWeight: "900" },
  boost: {
    flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 9,
    backgroundColor: colors.gold,
  },
  boostText: { color: colors.navy, fontSize: 12, fontWeight: "900" },
  mark: { color: "#fff", fontSize: 58, lineHeight: 66, fontWeight: "900" },
  word: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  reveal: { alignItems: "center", gap: 12, padding: 16, borderRadius: 24, backgroundColor: colors.well, ...shadow },
  note: { color: colors.muted, fontSize: 15, fontWeight: "800", textAlign: "center" },
  card: { width: "100%", maxWidth: 360 },
  actions: { width: "100%", maxWidth: 320, gap: 4, marginTop: 4 },
});
