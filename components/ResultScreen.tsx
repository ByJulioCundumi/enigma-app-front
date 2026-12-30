import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn,
} from "react-native-reanimated";
import { Path } from "react-native-svg";

import { useBottomSpace } from "@/hooks/useBottomSpace";
import { useCelebration } from "@/hooks/useCelebration";
import { useFrame } from "@/hooks/useFrame";
import { garySize, talkHeight } from "@/data/garyFit";
import { commentsEnd, endTopic, gestureFor, readingTime } from "@/data/gary";
import { choose, defeats, victories } from "@/data/garyMemory";
import { useGary } from "@/hooks/useGary";
import { useGaryTaps } from "@/hooks/useGaryTaps";
import { useProgress } from "@/hooks/useProgress";
import { useInsets } from "@/hooks/useScreen";
import { useText } from "@/i18n/useText";
import { useAppSelector } from "@/store/store";
import Button, { TextButton } from "./Button";
import ClueBack from "./ClueBack";
import Confetti from "./Confetti";
import ConfettiRain from "./ConfettiRain";
import { GaryBubble, GaryPeek, type GaryMood } from "./Gary";
import EnergyStat from "./EnergyStat";
import FlipTile from "./FlipTile";
import Glow from "./Glow";
import Icon, { type IconName } from "./Icon";
import { Lens, wordSize } from "./LevelCard";
import { TileWall } from "./Page";
import Rays from "./Rays";
import Ribbon from "./Ribbon";
import StarDrop from "./StarDrop";
import StatBar from "./StatBar";
import Tile, { type TileColors } from "./Tile";
import Txt from "./Txt";
import UnsavedNotice from "./UnsavedNotice";
import VipButton from "./VipButton";
import Svg from "./SharpSvg";
import { CLUE_LOOKS, colors, formatTime, gradients, rose } from "./theme";

export type WinResult = {
  number: number;
  word: string;
  /** Las cuatro pistas, ya todas a la vista. */
  clues: readonly string[];
  stars: number;
  /** El tiempo de todas sus partidas en este nivel. */
  seconds: number;
  /** Las pistas usadas, con las ocultas que volteó. */
  hints: number;
  /** Cuántas partidas le tomó superarlo. */
  tries: number;
  /** Energía ganada con el nivel. */
  reward: number;
  /** Es el último nivel del juego. */
  last: boolean;
};

type WinProps = WinResult & {
  /** Los segundos que sobraban al acertar. */
  left: number;
  busy: boolean;
  /** Acaba la fanfarria: entra la melodía. */
  onMusic: () => void;
  onNext: () => void;
  /** Presumir el nivel superado con una imagen. */
  onShare: () => void;
  onHome: () => void;
};

/** Un latido al llegar el final de la celebración: crece y vuelve. */
function usePop(finale: boolean, amount: number) {
  const pop = useSharedValue(0);
  useEffect(() => {
    if (!finale) return;
    pop.set(withSequence(withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 420, easing: Easing.out(Easing.back(2)) })));
    return () => cancelAnimation(pop);
  }, [finale, pop]);
  return useAnimatedStyle(() => ({ transform: [{ scale: 1 + pop.get() * amount }] }));
}

/** `go` y `finale`: ver useCelebration. En la imagen de compartir no hay animación y no hacen falta. */
type Party = { go?: boolean; finale?: boolean };

/**
 * La tarjeta de nivel superado. Como la de nivel perdido, pero de fiesta: las estrellas asoman por arriba, la palabra se
 * voltea del «?» a sus letras, debajo quedan las pistas que la describían y los datos, y el nivel monta sobre el borde de abajo.
 * La usan la pantalla y la imagen de compartir, que por eso son iguales.
 */
export function WinCard({ number, word, clues, stars, seconds, hints, tries, reward, last, go = false, finale = false }: WinResult & Party) {
  const t = useText();
  const { width, height, still } = useFrame();
  const short = height < 700;
  const k = Math.max(0.66, Math.min(1, 0.66 + (height - 640) * 0.0013));
  const titlePop = usePop(finale, 0.14);
  const energyPop = usePop(finale, 0.35);
  return (
    <Animated.View entering={still ? undefined : FadeInDown.duration(320)} style={[styles.win, { paddingTop: STARS_OUT * k }]}>
      <View style={[styles.winCard, { paddingTop: (STARS_HEIGHT - STARS_OUT) * k + 2 }, short && styles.shortWin]}>
        <LinearGradient colors={gradients.popup} style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.winTitle, titlePop]}>
          <Txt style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
            {t(last ? "congrats" : "levelDone")}
          </Txt>
        </Animated.View>
        {last && <Txt style={styles.note}>{t("allDone")}</Txt>}
        <WordTiles word={word} />
        <Board clues={clues} solved />
        <View style={[styles.stats, short && styles.shortStats]}>
          <Stat icon="timer" color={colors.sky} label={t("timeUsed")} value={formatTime(seconds)} />
          <View style={styles.divider} />
          <Stat icon="hint" color={colors.gold} label={t("hintsUsed")} value={String(hints)} />
          <View style={styles.divider} />
          <Stat icon="retry" color={colors.green} label={t("tries")} value={String(tries)} />
          <View style={styles.divider} />
          <Animated.View style={[styles.statSlot, energyPop]}>
            <Stat icon="bolt" color={colors.gold} label={t("energy")} value={`+${reward}`} />
          </Animated.View>
        </View>
      </View>
      <LevelBadge number={number} />
      <View style={styles.stars} accessible accessibilityLabel={`${stars}/3`}>
        <Glow width={360 * k} height={190 * k} stars={stars} go={go} />
        {finale && !still && <Confetti x={STARS_WIDTH / 2} y={60 * k} reach={Math.min(width, 420) * 0.62} />}
        {[1, 2, 3].map((n) => (
          <View key={n} style={n === 2 && { marginBottom: 20 * k }}>
            <StarDrop index={n - 1} size={(n === 2 ? 104 : 78) * k} won={n <= stars} tilt={(n - 2) * 12} stars={stars} go={go} />
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

/** «Siguiente» respira despacio cuando acaba la celebración: es lo que toca. */
function Breathe({ on, children }: { on: boolean; children: ReactNode }) {
  const breath = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    breath.set(withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(breath);
  }, [on, breath]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + breath.get() * 0.035 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/**
 * Nivel superado: la tarjeta con el resultado y los botones para seguir, presumirlo o volver al inicio. Se celebra: las
 * estrellas caen una a una con su golpe y, tras la última, suena la fanfarria, salta el confeti y entra la melodía.
 */
export function WinScreen({ busy, left, onMusic, onNext, onShare, onHome, ...result }: WinProps) {
  const t = useText();
  // En pantallas bajas se aprieta para que los dos botones quepan sin desplazar.
  const short = useFrame().height < 700;
  const { go, finale } = useCelebration(result.stars, busy, onMusic);
  return (
    <Screen look="win" top={<><UnsavedNotice /><View style={styles.push} /><Status /></>} backdrop={<Rays />} overlay={finale && <ConfettiRain />}>
      <WinCard {...result} go={go} finale={finale} />
      <View style={[styles.actions, short && styles.shortActions]}>
        <GaryCorner on={finale} seconds={result.seconds} tries={result.tries} left={left} />
        <Breathe on={finale}>
          <Button big label={t("next")} busy={busy} onPress={onNext} />
        </Breathe>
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
  /** Cuántas partidas lleva en este nivel. */
  tries: number;
  /** Los niveles que llevaba seguidos sin perder. */
  run: number;
  cost: number | "free";
  /** Sale un anuncio: los botones esperan. */
  busy: boolean;
  onRetry: () => void;
  /** Retar a los amigos con una imagen del nivel, sin la palabra. */
  onShare: () => void;
  onHome: () => void;
};

/**
 * Se acabó el tiempo. Una tarjeta como la de las ventanas, con el reloj asomando por arriba: las pistas, lo que el
 * jugador llevaba escrito y sus datos. La palabra no se revela (el nivel se repite, así que sería regalarlo).
 * Arriba, Plus y energía por si falta.
 */
export function LoseScreen({ number, clues, letters, locked, seconds, hints, tries, run, cost, busy, onRetry, onShare, onHome }: LoseProps) {
  const t = useText();
  const { width, height } = useFrame();
  // En pantallas bajas se aprieta para que los dos botones quepan sin desplazar.
  const short = height < 700;
  const medal = short ? 58 : MEDAL;
  // «Compartir» y «Reintentar» van en una fila: lo que queda para cada texto, sin icono, precio ni márgenes.
  const row = Math.min(width - 40, 400) - 8;
  const shareRoom = (row * 10) / 23 - 46;
  const retryRoom = (row * 13) / 23 - 74;
  const inner = cardInner(width);
  const side = Math.min(44, Math.floor((inner + 5) / letters.length) - 5);
  return (
    <Screen
      look="lose"
      top={<Status background={rose.well} />}
    >
      <Animated.View entering={FadeInDown.duration(320)} style={[styles.lose, { paddingTop: medal / 2 }]}>
        <View style={[styles.loseCard, { paddingTop: medal / 2 + (short ? 4 : 12) }, short && styles.shortCard]}>
          <LinearGradient colors={gradients.loseCard} style={StyleSheet.absoluteFill} />
          <Txt style={[styles.title, width < 400 && styles.narrowTitle]}>{t("timeUp")}</Txt>
          <Board clues={clues} look={rose.clue} />
          <View style={styles.tried} accessible accessibilityLabel={letters.map((l) => l || "?").join(" ")}>
            {letters.map((letter, i) =>
              letter ? (
                <Tile key={i} size={side} look={locked[i] ? "gold" : rose.clue} letter={letter} />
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
            background={rose.well}
            muted={rose.muted}
            left={{ icon: "timer", color: rose.muted, label: t("timeUsed"), value: formatTime(seconds) }}
            right={{ icon: "hint", color: colors.gold, label: t("hintsUsed"), value: String(hints) }}
          />
        </View>
        <Animated.View entering={ZoomIn.delay(150).springify()} style={styles.medal}>
          <Tile size={medal} look={rose.clue}>
            <Icon name="timer" size={medal * 0.56} color={colors.redEdge} />
          </Tile>
        </Animated.View>
        <LevelBadge number={number} color={rose.deep} />
      </Animated.View>
      <View style={[styles.actions, styles.loseActions, short && styles.shortActions]}>
        <GaryCorner on={!busy} seconds={seconds} tries={tries} lost={{ run, empty: letters.filter((l) => l === "").length }} />
        {/* Sin icono en «Reintentar»: comparte fila y tiene que caber lo que cuesta. */}
        <View style={styles.pair}>
          <View style={styles.shareHalf}>
            <Button
              tight look="light" icon="share" label={t("shareShort")} labelSize={lineSize(t("shareShort"), 17, shareRoom)}
              disabled={busy} onPress={onShare}
            />
          </View>
          <View style={styles.retryHalf}>
            <Button
              tight label={t("retry")} labelSize={lineSize(t("retry"), 17, retryRoom)} cost={cost} busy={busy} onPress={onRetry}
            />
          </View>
        </View>
        <TextButton icon="home" label={t("back")} color={rose.muted} disabled={busy} onPress={onHome} />
      </View>
    </Screen>
  );
}

/**
 * Gary asomado tras el primer botón: al ganar se apunta el mérito y al perder le echa la culpa a otro. Va por encima de la
 * tarjeta y no ocupa sitio: nada se mueve por él. En pantallas bajas taparía los datos y no sale.
 */
function GaryCorner({ on, seconds, tries, left, lost }: {
  on: boolean;
  seconds: number;
  tries: number;
  /** Los segundos que sobraban al acertar. */
  left?: number;
  /** Si perdió: los niveles que llevaba seguidos y las casillas que le quedaron vacías. */
  lost?: { run: number; empty: number };
}) {
  const progress = useProgress();
  const { height } = useFrame();
  const gary = useGary(progress.level, progress);
  const garyOn = useAppSelector((s) => s.prefs.gary);
  // Muchas veces basta con su gesto; lo comenta menos de la mitad de los niveles.
  const [{ mood, line: comment }] = useState<{ mood: GaryMood; line?: string }>(() => {
    if (!commentsEnd()) return { mood: gestureFor(lost ? "lost" : "won") };
    const subjects = lost ? defeats(lost.run, lost.empty, tries) : victories(gary.diary, left ?? 0);
    return gary.say(choose(subjects, () => endTopic(!lost, seconds, tries)));
  });
  const [line, setLine] = useState(comment);
  const [shown, setShown] = useState(false);
  const taps = useGaryTaps(gary.react, false, !shown || line !== undefined);
  const said = taps.mood ? taps.line : shown ? line : undefined;
  useEffect(() => {
    if (!shown || !line) return;
    const timer = setTimeout(() => setLine(undefined), readingTime(line) + 800);
    return () => clearTimeout(timer);
  }, [shown, line]);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setShown(true), 500);
    return () => clearTimeout(timer);
  }, [on]);
  if (!garyOn || height < GARY_FROM) return null;
  const tight = height < 790;
  const size = garySize(height);
  return (
    <>
      <View style={styles.gary} pointerEvents="box-none">
        <GaryPeek size={size} rest={0.9} mood={taps.mood ?? mood} line={said} out={!shown || taps.hiding} tap={taps.tap} onTouch={taps.touch} />
      </View>
      {/* Aparte: él se asoma por detrás del botón, pero lo que dice va por encima de todo. */}
      <View style={[styles.garyTalk, { left: GARY_LEFT + size, minHeight: talkHeight(size) }]} pointerEvents="none">
        {said && <GaryBubble text={said} side="left" size={tight ? 13 : 15} delay={taps.mood ? 0 : 260} />}
      </View>
    </>
  );
}
const GARY_LEFT = 6;
/** Alto de pantalla desde el que no tapa los datos. */
const GARY_FROM = 720;

/** Arriba, Plus y la energía, que ya cuenta el premio. */
export function Status({ background }: { background?: string }) {
  return (
    <View style={styles.status}>
      <VipButton />
      <EnergyStat background={background} />
    </View>
  );
}

/** Un dato del nivel: el valor con su icono y, debajo, qué es. */
function Stat({ icon, color, label, value }: { icon: IconName; color: string; label: string; value: string }) {
  const { width } = useFrame();
  // Van cuatro en una fila: en pantallas estrechas se encogen.
  const room = cardInner(width) / 4 - 9;
  const narrow = width < 390;
  // Un tiempo de varios intentos puede llevar muchas cifras: se encoge para que se lea entero.
  const size = Math.min(narrow ? 17 : 20, (room - (narrow ? 21 : 24)) / (value.length * 0.6));
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.statRow}>
        <Icon name={icon} size={narrow ? 16 : 19} color={color} />
        <Txt style={[styles.statValue, { fontSize: size }]} numberOfLines={1}>
          {value}
        </Txt>
      </View>
      <Txt style={[styles.statLabel, { fontSize: lineSize(label, 12.5, room) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {label}
      </Txt>
    </View>
  );
}

/** El número de nivel, centrado: monta sobre el borde de abajo de la tarjeta, como las estrellas o el reloj sobre el de arriba. */
function LevelBadge({ number, color = "#0d1a5e" }: { number: number; color?: string }) {
  const t = useText();
  return (
    <View style={styles.level}>
      {/* Con fondo opaco: si no, se vería el borde de la tarjeta por detrás. */}
      <Ribbon small label={t("levelLabel")} number={number} background={color} />
    </View>
  );
}

/** Las cuatro pistas en fichas casi cuadradas, como en el tablero; al superar el nivel, el «?» del centro es una marca de resuelto. */
function Board({ clues, solved, look = CLUE_LOOKS[0] }: { clues: readonly string[]; solved?: boolean; look?: TileColors }) {
  const { width, height, still } = useFrame();
  // Cuanto más alta la pantalla, más grandes: en las bajas todo tiene que caber sin desplazar.
  // En las medianas ceden algo más, para que los botones de abajo quepan (en las imágenes de compartir no hay).
  const spare = still || height < 700 ? 0 : Math.max(0, Math.min(16, (830 - height) * 0.2));
  const tall = Math.round(Math.max(60, Math.min(108, 68 + (height - 640) * 0.15 - spare)));
  const wide = Math.min((cardInner(width) - BOARD_GAP) / 2, tall * 1.2);
  return (
    <View style={[styles.board, { width: wide * 2 + BOARD_GAP }]}>
      {/* En el mismo sitio que en la partida: en el sentido del reloj. */}
      {[0, 1, 3, 2].map((i) =>
        // Una pista oculta que no se volteó sigue tapada.
        clues[i] === "?" ? (
          <ClueBack key={i} width={wide} height={tall} look={look} />
        ) : (
          <Tile key={i} size={wide} height={tall} look={look}>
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
        )
      )}
      <View style={styles.markLayer} pointerEvents="none">
        <Animated.View entering={still ? undefined : ZoomIn.delay(560).springify()}>
          <View style={styles.mark}>
            <Tile size={38} look="gold" letter={solved ? undefined : "?"}>
              {solved && (
                <Svg width={24} height={24} viewBox="0 0 100 100">
                  <Path
                    d="M18 54L41 76L82 28" fill="none" stroke={colors.navy} strokeWidth={18} strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              )}
            </Tile>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

type ScreenProps = { look: "win" | "lose"; top: ReactNode; backdrop?: ReactNode; overlay?: ReactNode; children: ReactNode };

function Screen({ look, top, backdrop, overlay, children }: ScreenProps) {
  const insets = useInsets();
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
      {overlay}
    </Animated.View>
  );
}

/** La palabra en fichas que se voltean, siempre en una línea: las largas se encogen hasta caber en la tarjeta. */
function WordTiles({ word }: { word: string }) {
  const { width } = useFrame();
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

/** El tamaño al que un texto cabe en una línea; cirílico, chino, japonés y coreano son más anchos. */
const lineSize = (text: string, size: number, room: number) =>
  Math.min(size, room / Array.from(text).reduce((sum, ch) => sum + (ch > "\u2e80" ? 1.02 : ch > "\u03ff" ? 0.68 : 0.6), 0));

/** Entre las fichas de las pistas. */
const BOARD_GAP = 8;

const STARS_WIDTH = 268;
/** La estrella del centro y lo que sube sobre las otras dos. */
const STARS_HEIGHT = 124;
/** Lo que asoman las estrellas por encima de la tarjeta de nivel superado. */
const STARS_OUT = 66;
/** El reloj que asoma por encima de la tarjeta de nivel perdido; en pantallas bajas, menor. */
const MEDAL = 84;

const styles = StyleSheet.create({
  screen: {
    position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 10, overflow: "hidden", backgroundColor: colors.bg,
  },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 18, paddingTop: 4, paddingHorizontal: 20 },
  top: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 8, paddingHorizontal: 14 },
  push: { flex: 1, minWidth: 0 },
  status: { flexDirection: "row", alignItems: "center", gap: 8 },
  win: { width: "100%", maxWidth: 400, paddingBottom: 22 },
  winCard: {
    paddingHorizontal: 16, paddingBottom: 36, gap: 14, borderRadius: 34, borderWidth: 2.5,
    borderColor: "#cfe0ff80", overflow: "hidden",
  },
  shortWin: { paddingBottom: 28, gap: 7 },
  winTitle: { alignSelf: "stretch" },
  stars: {
    position: "absolute", top: 0, alignSelf: "center", width: STARS_WIDTH, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 2,
  },
  title: { color: colors.text, fontSize: 29, fontWeight: "900", textAlign: "center" },
  stats: {
    alignSelf: "stretch", height: 58, flexDirection: "row", alignItems: "center", borderRadius: 18, backgroundColor: colors.well,
  },
  shortStats: { height: 50 },
  divider: { width: 1.5, height: 30, borderRadius: 1, backgroundColor: "#ffffff24" },
  statSlot: { flex: 1, flexDirection: "row" },
  stat: { flex: 1, alignItems: "center", gap: 1, paddingHorizontal: 3 },
  statRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  statValue: { color: colors.text, lineHeight: 24, fontWeight: "900", fontVariant: ["tabular-nums"] },
  statLabel: { color: colors.muted, fontSize: 12.5, lineHeight: 16, fontWeight: "800" },
  board: { alignSelf: "center", flexDirection: "row", flexWrap: "wrap", gap: BOARD_GAP },
  lens: { position: "absolute", top: 8, right: 8, opacity: 0.28 },
  clueBox: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  secondary: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 6 },
  pair: { flexDirection: "row", gap: 8 },
  shareHalf: { flex: 10 },
  retryHalf: { flex: 13 },
  shareSlot: { flex: 4 },
  // «Volver al inicio» es más largo que «Compartir».
  homeSlot: { flex: 5 },
  word: { flexDirection: "row", flexWrap: "nowrap", justifyContent: "center" },
  lose: { width: "100%", maxWidth: 400, paddingBottom: 22 },
  loseCard: {
    paddingHorizontal: 16, paddingBottom: 36, gap: 14, borderRadius: 34, borderWidth: 2.5,
    borderColor: "#ffd9dd80", overflow: "hidden",
  },
  shortActions: { marginTop: -10, gap: 0 },
  shortCard: { paddingBottom: 28, gap: 8 },
  narrowTitle: { fontSize: 25 },
  medal: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center" },
  level: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center" },
  markLayer: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  mark: { transform: [{ rotate: "-6deg" }] },
  clueText: { color: colors.navy, fontSize: 15, fontWeight: "900", textAlign: "center" },
  tried: { flexDirection: "row", justifyContent: "center", gap: 5 },
  hole: { alignItems: "center", justifyContent: "center", backgroundColor: rose.well, borderWidth: 1.5, borderColor: rose.line },
  holeMark: { color: "#ffe1e4b3", fontWeight: "900" },
  note: { color: colors.muted, fontSize: 15, fontWeight: "800", textAlign: "center" },
  actions: { width: "100%", maxWidth: 320, gap: 4, marginTop: 4 },
  loseActions: { maxWidth: 400 },
  /** Sobre el borde del primer botón, que se dibuja después y le tapa las manos. */
  gary: { position: "absolute", bottom: "100%", left: GARY_LEFT, marginBottom: -2 },
  /** Apoyada justo encima del botón: si la frase es larga, la nube crece hacia arriba. */
  garyTalk: {
    position: "absolute", bottom: "100%", right: 0, zIndex: 1, alignItems: "flex-start", justifyContent: "center",
    paddingLeft: 4, paddingBottom: 9,
  },
});
