import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBottomSpace } from "@/hooks/useBottomSpace";
import { useText } from "@/i18n/useText";
import Button, { TextButton } from "./Button";
import Confetti from "./Confetti";
import EnergyStat from "./EnergyStat";
import Icon from "./Icon";
import { TileWall } from "./Page";
import Ribbon from "./Ribbon";
import Star from "./Star";
import StatBar from "./StatBar";
import Tile, { type TileLook } from "./Tile";
import Txt from "./Txt";
import VipButton from "./VipButton";
import { colors, formatLevel, formatTime, gradients } from "./theme";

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
        <Txt style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
          {t(last ? "congrats" : "levelDone")}
        </Txt>
        <Txt style={styles.subtitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {t("level", { n: formatLevel(number) })}
        </Txt>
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
          <>
            <Txt style={styles.note}>{t("allDone")}</Txt>
            <Button big label={t("next")} busy={busy} onPress={onNext} />
          </>
        ) : (
          <Button big label={t("next")} busy={busy} onPress={onNext} />
        )}
        <TextButton icon="home" label={t("back")} disabled={busy} onPress={onHome} />
      </View>
    </Screen>
  );
}

type LoseProps = {
  number: number;
  clues: readonly string[];
  /** Lo que el jugador había escrito ("" en las casillas vacías). */
  letters: string[];
  /** Casillas que puso una pista. */
  locked: boolean[];
  /** Todo el tiempo que tuvo, con el extra. */
  seconds: number;
  hints: number;
  cost: number | "free";
  /** Sale un anuncio: los botones esperan. */
  busy: boolean;
  onRetry: () => void;
  onHome: () => void;
};

/**
 * Se acabó el tiempo. Una tarjeta como la de las ventanas, con el reloj asomando por arriba: las pistas, lo que el
 * jugador llevaba escrito y sus datos. La palabra no se revela (el nivel se repite, así que sería regalarlo).
 * Arriba, Plus y energía por si falta.
 */
export function LoseScreen({ number, clues, letters, locked, seconds, hints, cost, busy, onRetry, onHome }: LoseProps) {
  const t = useText();
  const { width, height } = useWindowDimensions();
  // En pantallas bajas se aprieta para que los dos botones quepan sin desplazar.
  const short = height < 700;
  const inner = Math.min(width - 32, 400) - 36;
  const side = Math.min(44, Math.floor((inner + 5) / letters.length) - 5);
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
      <Animated.View entering={FadeInDown.duration(320)} style={styles.lose}>
        <View style={[styles.loseCard, short && styles.shortCard]}>
          <LinearGradient colors={gradients.loseCard} style={StyleSheet.absoluteFill} />
          <Txt style={[styles.title, width < 400 && styles.narrowTitle]}>{t("timeUp")}</Txt>
          <View style={styles.clues}>
            {/* En el mismo sitio que en el tablero. */}
            {[0, 1, 3, 2].map((i) => (
              <View key={i} style={styles.clue}>
                <Txt style={styles.clueText} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {clues[i]}
                </Txt>
              </View>
            ))}
          </View>
          <View style={styles.tried} accessible accessibilityLabel={letters.map((l) => l || "?").join(" ")}>
            {letters.map((letter, i) =>
              letter ? (
                <Tile key={i} size={side} look={locked[i] ? "gold" : "blank"} letter={letter} />
              ) : (
                <View key={i} style={[styles.hole, { width: side, height: side, borderRadius: side * 0.24 }]}>
                  <Txt allowFontScaling={false} style={[styles.holeMark, { fontSize: side * 0.46 }]}>
                    ?
                  </Txt>
                </View>
              )
            )}
          </View>
          <StatBar
            compact
            background={LOSE_WELL}
            left={{ icon: "timer", color: LOSE_RED, label: t("timeUsed"), value: formatTime(seconds) }}
            right={{ icon: "hint", color: colors.gold, label: t("hintsUsed"), value: String(hints) }}
          />
        </View>
        <Animated.View entering={ZoomIn.delay(150).springify()} style={styles.medal}>
          <Tile size={MEDAL} look={{ face: "#fff", edge: "#ffb0bd", ink: colors.red }}>
            <Icon name="timer" size={MEDAL * 0.56} color={colors.redEdge} />
          </Tile>
        </Animated.View>
        <View style={styles.loseLevel}>
          <View style={styles.badge}>
            <Ribbon small label={t("levelLabel")} number={number} />
          </View>
        </View>
      </Animated.View>
      <View style={[styles.actions, short && styles.shortActions]}>
        <Button big label={t("retry")} icon="retry" cost={cost} busy={busy} onPress={onRetry} />
        <TextButton icon="home" label={t("back")} disabled={busy} onPress={onHome} />
      </View>
    </Screen>
  );
}

function Screen({ look, top, children }: { look: "win" | "lose"; top?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const bottomSpace = useBottomSpace();
  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.screen} accessibilityViewIsModal>
      <LinearGradient colors={gradients[look]} style={StyleSheet.absoluteFill} />
      <TileWall />
      {top && <View style={[styles.top, { paddingTop: Math.max(insets.top, 14) }]}>{top}</View>}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: top ? 8 : Math.max(insets.top, 14), paddingBottom: bottomSpace },
        ]}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

/** La palabra en fichas, siempre en una línea: las largas se encogen hasta caber en el ancho de la pantalla. */
function WordTiles({ word, look }: { word: string; look: TileLook }) {
  const { width } = useWindowDimensions();
  const letters = Array.from(word);
  const n = Math.max(1, letters.length);
  const gap = n > 9 ? 4 : 6;
  const room = Math.min(width - 40, 420);
  const side = Math.min(44, Math.floor((room - gap * (n - 1)) / n));
  return (
    <View style={[styles.word, { gap }]} accessible accessibilityLabel={word}>
      {letters.map((letter, i) => (
        <Tile key={i} size={side} look={look} letter={letter} />
      ))}
    </View>
  );
}

const STARS_WIDTH = 268;
/** El reloj que asoma por encima de la tarjeta de nivel perdido. */
const MEDAL = 84;
/** Huecos y paneles sobre el rojo de nivel perdido. */
/** Tarjeta de nivel perdido: violeta como la partida; el rojo queda en el reloj, para decir «fallaste» sin gritar. */
const LOSE_WELL = "#160850b3";
const LOSE_RED = "#ff6f86";

const styles = StyleSheet.create({
  screen: {
    position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 10, overflow: "hidden", backgroundColor: colors.bg,
  },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 18, paddingHorizontal: 20 },
  top: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 14 },
  status: { flexDirection: "row", alignItems: "center", gap: 8 },
  stars: { width: STARS_WIDTH, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 2 },
  middleStar: { marginBottom: 20 },
  heading: { alignSelf: "stretch", alignItems: "center", gap: 2 },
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
  word: { flexDirection: "row", flexWrap: "nowrap", justifyContent: "center" },
  lose: { width: "100%", maxWidth: 400, paddingTop: MEDAL / 2, paddingBottom: 22 },
  loseCard: {
    paddingTop: MEDAL / 2 + 12, paddingHorizontal: 16, paddingBottom: 36, gap: 14, borderRadius: 34, borderWidth: 2.5,
    borderColor: "#c9b8ff66", overflow: "hidden",
  },
  shortActions: { marginTop: -10, gap: 0 },
  shortCard: { paddingTop: MEDAL / 2 + 4, paddingBottom: 30, gap: 10 },
  narrowTitle: { fontSize: 25 },
  // La insignia es translúcida: este fondo evita que se vea el borde de la tarjeta por detrás.
  badge: { borderRadius: 999, backgroundColor: "#24106b" },
  medal: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center" },
  // La insignia del nivel monta sobre el borde de abajo, como el reloj sobre el de arriba.
  loseLevel: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center" },
  clues: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  clue: {
    flexGrow: 1, flexBasis: "45%", minHeight: 44, justifyContent: "center", paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 14, backgroundColor: colors.tile, borderBottomWidth: 4, borderBottomColor: "#b9a6f5",
  },
  clueText: { color: colors.navy, fontSize: 15, fontWeight: "900", textAlign: "center" },
  tried: { flexDirection: "row", justifyContent: "center", gap: 5 },
  hole: { alignItems: "center", justifyContent: "center", backgroundColor: LOSE_WELL, borderWidth: 1.5, borderColor: "#c4b2ff40" },
  holeMark: { color: "#c9b8ff99", fontWeight: "900" },
  note: { color: colors.muted, fontSize: 15, fontWeight: "800", textAlign: "center" },
  card: { width: "100%", maxWidth: 360 },
  actions: { width: "100%", maxWidth: 320, gap: 4, marginTop: 4 },
});
