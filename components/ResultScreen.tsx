import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useBottomSpace } from "@/hooks/useBottomSpace";
import { useText } from "@/i18n/useText";
import BigStar from "./BigStar";
import Button, { TextButton } from "./Button";
import Confetti from "./Confetti";
import EnergyStat from "./EnergyStat";
import FlipTile from "./FlipTile";
import Icon, { type IconName } from "./Icon";
import { Lens, wordSize } from "./LevelCard";
import { TileWall } from "./Page";
import Rays from "./Rays";
import Ribbon from "./Ribbon";
import StatBar from "./StatBar";
import Tile from "./Tile";
import Txt from "./Txt";
import VipButton from "./VipButton";
import { colors, formatLevel, formatTime, gradients } from "./theme";

type WinProps = {
  number: number;
  word: string;
  /** Las cuatro pistas, ya todas a la vista. */
  clues: readonly string[];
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
  /** Presumir el nivel superado con una imagen. */
  onShare: () => void;
  onHome: () => void;
};

/**
 * Nivel superado. La misma tarjeta que la de nivel perdido, pero de fiesta: las estrellas asoman por arriba, la palabra se
 * voltea del «?» a sus letras, debajo quedan las pistas que la describían y, en una fila, los datos y el nivel.
 */
export function WinScreen({ number, word, clues, stars, seconds, hints, reward, boosted, last, busy, onNext, onShare, onHome }: WinProps) {
  const t = useText();
  const { width, height } = useWindowDimensions();
  // En pantallas bajas se aprieta para que los dos botones quepan sin desplazar.
  const short = height < 700;
  const k = short ? 0.77 : 1;
  return (
    <Screen look="win" top={<Status />} backdrop={<Rays />}>
      <Animated.View entering={FadeInDown.duration(320)} style={[styles.win, { paddingTop: STARS_OUT * k }]}>
        <View style={[styles.winCard, { paddingTop: (STARS_HEIGHT - STARS_OUT) * k + 2 }, short && styles.shortWin]}>
          <LinearGradient colors={gradients.popup} style={StyleSheet.absoluteFill} />
          <Txt style={[styles.title, styles.winTitle]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
            {t(last ? "congrats" : "levelDone")}
          </Txt>
          {last && <Txt style={styles.note}>{t("allDone")}</Txt>}
          <WordTiles word={word} />
          <Board clues={clues} />
          <View style={styles.summary}>
            <View style={styles.stats}>
              <Stat icon="timer" color={colors.sky} label={t("timeUsed")} value={formatTime(seconds)} />
              <Stat icon="hint" color={colors.gold} label={t("hintsUsed")} value={String(hints)} />
              <Stat icon="bolt" color={colors.gold} label={t("energy")} value={`+${reward}`} boosted={boosted} />
            </View>
            <LevelTile number={number} />
          </View>
        </View>
        <View style={styles.stars} accessible accessibilityLabel={`${stars}/3`}>
          <Confetti x={STARS_WIDTH / 2} y={60 * k} reach={Math.min(width, 420) * 0.55} />
          {[1, 2, 3].map((n) => (
            <Animated.View key={n} entering={ZoomIn.delay(80 + n * 140).springify()} style={n === 2 && { marginBottom: 20 * k }}>
              <BigStar size={(n === 2 ? 104 : 78) * k} won={n <= stars} tilt={(n - 2) * 12} />
            </Animated.View>
          ))}
        </View>
      </Animated.View>
      <View style={[styles.actions, short && styles.shortActions]}>
        <Button big label={t("next")} busy={busy} onPress={onNext} />
        <View style={styles.secondary}>
          <View style={styles.shareSlot}>
            <Button tight look="soft" icon="share" label={t("shareShort")} disabled={busy} onPress={onShare} />
          </View>
          <View style={styles.homeSlot}>
            <TextButton icon="home" label={t("back")} disabled={busy} onPress={onHome} />
          </View>
        </View>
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
  const inner = cardInner(width);
  const side = Math.min(44, Math.floor((inner + 5) / letters.length) - 5);
  return (
    <Screen
      look="lose"
      top={<Status />}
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
        <View style={styles.level}>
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

/** Arriba, Plus y la energía, que ya cuenta el premio. */
function Status() {
  return (
    <View style={styles.status}>
      <VipButton />
      <EnergyStat />
    </View>
  );
}

/** Un dato del nivel: el valor con su icono y, debajo, qué es; con Plus, la energía dice que va por cinco. */
function Stat({ icon, color, label, value, boosted }: { icon: IconName; color: string; label: string; value: string; boosted?: boolean }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.statRow}>
        <Icon name={icon} size={16} color={color} />
        <Txt style={styles.statValue} numberOfLines={1}>
          {value}
        </Txt>
      </View>
      {boosted ? (
        <View style={styles.boost}>
          <Icon name="crown" size={10} color={colors.navy} />
          <Txt style={styles.boostText}>x5</Txt>
        </View>
      ) : (
        <Txt style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {label}
        </Txt>
      )}
    </View>
  );
}

/** El nivel logrado, en una ficha dorada que entra al final, como un sello. */
function LevelTile({ number }: { number: number }) {
  const t = useText();
  const text = formatLevel(number);
  return (
    <Animated.View
      entering={ZoomIn.delay(700).springify()}
      accessible
      accessibilityLabel={`${t("levelLabel")} ${text}`}
    >
      <View style={styles.levelTile}>
        <Tile size={Math.max(70, text.length * 12 + 18)} height={STATS_HEIGHT} look="gold">
          <Txt allowFontScaling={false} style={styles.levelLabel} numberOfLines={1}>
            {t("levelLabel")}
          </Txt>
          <Txt allowFontScaling={false} style={styles.levelNumber} numberOfLines={1}>
            {text}
          </Txt>
        </Tile>
      </View>
    </Animated.View>
  );
}

/** Las cuatro pistas en fichas casi cuadradas, como en el tablero; el «?» del centro ya es una marca de resuelto. */
function Board({ clues }: { clues: readonly string[] }) {
  const { width, height } = useWindowDimensions();
  // Cuanto más alta la pantalla, más grandes: en las bajas todo tiene que caber sin desplazar.
  const tall = Math.round(Math.max(74, Math.min(108, 74 + (height - 640) * 0.17)));
  const wide = Math.min((cardInner(width) - BOARD_GAP) / 2, tall * 1.2);
  return (
    <View style={[styles.board, { width: wide * 2 + BOARD_GAP }]}>
      {/* En el mismo sitio que en la partida: en el sentido del reloj. */}
      {[0, 1, 3, 2].map((i) => (
        <Tile key={i} size={wide} height={tall}>
          <View style={styles.lens}>
            <Lens size={15} color={colors.navy} />
          </View>
          <View style={styles.clueBox}>
            <Txt
              style={[styles.clueText, { fontSize: wordSize(clues[i], 17, wide - 14) }]}
              numberOfLines={3}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {clues[i]}
            </Txt>
          </View>
        </Tile>
      ))}
      <View style={styles.solvedLayer} pointerEvents="none">
        <Animated.View entering={ZoomIn.delay(560).springify()}>
          <View style={styles.solvedMark}>
            <Tile size={38} look="gold">
              <Svg width={24} height={24} viewBox="0 0 100 100">
                <Path
                  d="M18 54L41 76L82 28" fill="none" stroke={colors.navy} strokeWidth={18} strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Tile>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

type ScreenProps = { look: "win" | "lose"; top: ReactNode; backdrop?: ReactNode; children: ReactNode };

function Screen({ look, top, backdrop, children }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomSpace = useBottomSpace();
  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.screen} accessibilityViewIsModal>
      <LinearGradient colors={gradients[look]} style={StyleSheet.absoluteFill} />
      <TileWall />
      {backdrop}
      <View style={[styles.top, { paddingTop: Math.max(insets.top, 14) }]}>{top}</View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

/** La palabra en fichas que se voltean, siempre en una línea: las largas se encogen hasta caber en la tarjeta. */
function WordTiles({ word }: { word: string }) {
  const { width } = useWindowDimensions();
  const letters = Array.from(word);
  const n = Math.max(1, letters.length);
  const gap = n > 9 ? 3 : 6;
  const room = cardInner(width);
  const side = Math.min(44, Math.floor((room - gap * (n - 1)) / n));
  return (
    <View style={[styles.word, { gap }]} accessible accessibilityLabel={word}>
      {letters.map((letter, i) => (
        <FlipTile key={i} size={side} letter={letter} delay={350 + i * 70} />
      ))}
    </View>
  );
}

/** El ancho útil dentro de la tarjeta: el de la pantalla menos márgenes, bordes y relleno. */
const cardInner = (width: number) => Math.min(width - 40, 400) - 37;

/** Entre las fichas de las pistas. */
const BOARD_GAP = 8;
/** La fila de los datos y la ficha del nivel miden lo mismo. */
const STATS_HEIGHT = 54;

const STARS_WIDTH = 268;
/** La estrella del centro y lo que sube sobre las otras dos. */
const STARS_HEIGHT = 124;
/** Lo que asoman las estrellas por encima de la tarjeta de nivel superado. */
const STARS_OUT = 66;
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
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 18, paddingTop: 4, paddingHorizontal: 20 },
  top: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 14 },
  status: { flexDirection: "row", alignItems: "center", gap: 8 },
  win: { width: "100%", maxWidth: 400 },
  winCard: {
    paddingHorizontal: 16, paddingBottom: 18, gap: 14, borderRadius: 34, borderWidth: 2.5,
    borderColor: "#cfe0ff80", overflow: "hidden",
  },
  shortWin: { paddingBottom: 12, gap: 8 },
  winTitle: { alignSelf: "stretch" },
  stars: {
    position: "absolute", top: 0, alignSelf: "center", width: STARS_WIDTH, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 2,
  },
  title: { color: colors.text, fontSize: 29, fontWeight: "900", textAlign: "center" },
  summary: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 10 },
  stats: {
    flex: 1, height: STATS_HEIGHT, flexDirection: "row", alignItems: "center", paddingHorizontal: 4, borderRadius: 18,
    backgroundColor: colors.well,
  },
  stat: { flex: 1, alignItems: "center", gap: 1 },
  statRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  statValue: { color: colors.text, fontSize: 17, lineHeight: 21, fontWeight: "900", fontVariant: ["tabular-nums"] },
  statLabel: { color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: "800" },
  boost: {
    height: 15, flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, borderRadius: 8, backgroundColor: colors.gold,
  },
  boostText: { color: colors.navy, fontSize: 11, lineHeight: 14, fontWeight: "900" },
  levelTile: { transform: [{ rotate: "-4deg" }] },
  levelLabel: { color: colors.navy, fontSize: 11, lineHeight: 14, fontWeight: "900", opacity: 0.75 },
  levelNumber: { color: colors.navy, fontSize: 21, lineHeight: 25, fontWeight: "900", fontVariant: ["tabular-nums"] },
  board: { alignSelf: "center", flexDirection: "row", flexWrap: "wrap", gap: BOARD_GAP },
  lens: { position: "absolute", top: 8, right: 8, opacity: 0.28 },
  clueBox: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  secondary: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 6 },
  shareSlot: { flex: 4 },
  // «Volver al inicio» es más largo que «Compartir».
  homeSlot: { flex: 5 },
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
  level: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center" },
  clues: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  clue: {
    flexGrow: 1, flexBasis: "45%", minHeight: 44, justifyContent: "center", paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 14, backgroundColor: colors.tile, borderBottomWidth: 4, borderBottomColor: "#b9a6f5",
  },
  solvedLayer: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  solvedMark: { transform: [{ rotate: "-6deg" }] },
  clueText: { color: colors.navy, fontSize: 15, fontWeight: "900", textAlign: "center" },
  tried: { flexDirection: "row", justifyContent: "center", gap: 5 },
  hole: { alignItems: "center", justifyContent: "center", backgroundColor: LOSE_WELL, borderWidth: 1.5, borderColor: "#c4b2ff40" },
  holeMark: { color: "#c9b8ff99", fontWeight: "900" },
  note: { color: colors.muted, fontSize: 15, fontWeight: "800", textAlign: "center" },
  actions: { width: "100%", maxWidth: 320, gap: 4, marginTop: 4 },
});
