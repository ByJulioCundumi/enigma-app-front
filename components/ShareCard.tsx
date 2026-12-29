import { LinearGradient } from "expo-linear-gradient";
import { useRef, type ComponentRef, type ReactNode, type Ref } from "react";
import { Image, StyleSheet, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import type { Achievement } from "@/data/achievements";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { useAchievementTitle } from "@/hooks/useAchievementTitle";
import { FrameContext } from "@/hooks/useFrame";
import { useText } from "@/i18n/useText";
import { STORE_URL } from "@/services/share";
import { useAppSelector } from "@/store/store";
import ClueBack from "./ClueBack";
import { FLAGS } from "./flags";
import { GaryStill } from "./Gary";
import Icon from "./Icon";
import { Lens } from "./LevelCard";
import LevelMedal from "./LevelMedal";
import Medal, { TIERS } from "./Medal";
import { TileWall } from "./Page";
import { BlurredQuestions, questionAt } from "./Questions";
import WinRays from "./Rays";
import { Status, WinCard, type WinResult } from "./ResultScreen";
import Tile from "./Tile";
import Txt from "./Txt";
import { CLUE_LOOKS, colors, gradients, rose } from "./theme";

/** Tamaño de las tarjetas en puntos. La de un logro se guarda a 1080 × 1350 (4:5, el formato de una publicación). */
export const SHARE_WIDTH = 360;
const SHARE_HEIGHT = 450;
/** Las que retan con un nivel, a 1080 × 1920, como la de nivel superado: caben Gary y un tablero grande, todo centrado. */
export const RIDDLE_HEIGHT = 640;
/** La de nivel superado reproduce la pantalla de un teléfono: 1080 × 1920 (9:16, el formato de una historia). */
const WIN_WIDTH = 432;
const WIN_HEIGHT = 768;
const LOGO_RATIO = 300 / 1000;
const FOOTER = 72;
const LARGE_FOOTER = 92;
const GARY = 104;
/** Lo que mide pensando, detrás del tablero. */
const THINKER = 132;
/** Lo que se le ve por encima del tablero: hasta la mano de la barbilla. */
const THINKER_OUT = 112;

export type ShareContent =
  | {
      /**
       * `level` (desde la partida) y `lost` (al perder, en rojo): el reto del jugador a sus amigos. `game`: el juego en
       * general, con el nivel 253. El número va en la ficha del centro.
       */
      kind: "level" | "lost" | "game";
      level: number;
      /** «?» en las que siguen ocultas. */
      clues: readonly string[];
      /** Cuántas letras tiene la respuesta: se dibujan las casillas vacías, nunca la palabra. */
      letters: number;
    }
  /** El nivel superado, para presumirlo: la misma pantalla, con el QR donde van los botones. */
  | { kind: "won"; result: WinResult }
  | { kind: "achievement"; achievement: Achievement; language: LanguageCode };

/** Se captura cuando están todas las imágenes que tardan: el logo y, si sale, Gary. */
const useLoaded = (count: number, onReady: () => void) => {
  const waiting = useRef(count);
  return () => {
    waiting.current -= 1;
    if (waiting.current === 0) onReady();
  };
};

/** Las medidas en píxeles con las que se guarda cada imagen. */
export const shareSize = (content: ShareContent) => ({ width: 1080, height: content.kind === "achievement" ? 1350 : 1920 });

type Props = { content: ShareContent; onReady: () => void; ref?: Ref<ComponentRef<typeof View>> };

const SKIES = {
  level: ["#57a0ff", "#2b68fa", "#1a43cf", "#0d2589"],
  game: ["#57a0ff", "#2b68fa", "#1a43cf", "#0d2589"],
  lost: gradients.lose,
  achievement: ["#3fb6ff", "#2a6ef0", "#1a43cf", "#0d2589"],
} as const;

/** La luz de detrás: celeste en las azules y rosada en la del nivel perdido. */
const GLOW = { level: "#8ccbff", game: "#8ccbff", lost: "#ffd0d4", achievement: "#8ccbff" } as const;

/** El fondo del juego, quieto: signos «?» en diagonal, desenfocados, y una luz detrás de lo importante. */
function Backdrop({ glow, y, height }: { glow: string; y: number; height: number }) {
  const cell = 66;
  let d = "";
  for (let r = -1; r < height / cell; r++)
    for (let c = -1; c < 7; c++) d += questionAt(c * cell + (r % 2 ? cell / 2 : 0), r * cell, 46, (r + c) % 2 ? 14 : -14);
  return (
    <Svg width={SHARE_WIDTH} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="share-glow" cx="50%" cy={`${(y / height) * 100}%`} rx="62%" ry="50%">
          <Stop offset="0" stopColor={glow} stopOpacity={0.75} />
          <Stop offset="1" stopColor={glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <BlurredQuestions d={d} side={46} opacity={0.085} />
      <Rect width={SHARE_WIDTH} height={height} fill="url(#share-glow)" />
    </Svg>
  );
}

/** Rayos detrás de la medalla: 12 cuñas que salen del centro. */
function Rays({ size, color }: { size: number; color: string }) {
  let d = "";
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const p = (angle: number) => `${(50 + Math.cos(angle) * 50).toFixed(1)} ${(50 + Math.sin(angle) * 50).toFixed(1)}`;
    d += `M50 50L${p(a - 0.13)}L${p(a + 0.13)}Z`;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={styles.rays}>
      <Defs>
        <RadialGradient id="share-rays" gradientUnits="userSpaceOnUse" cx={50} cy={50} rx={50} ry={50}>
          <Stop offset="0.3" stopColor={color} stopOpacity={0.6} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={d} fill="url(#share-rays)" />
    </Svg>
  );
}

/** Lo que ocupa un texto, en múltiplos de su tamaño: el cirílico es más ancho y el chino, japonés y coreano, casi el doble. */
const textWidth = (text: string) =>
  Array.from(text).reduce((sum, ch) => {
    const code = ch.codePointAt(0)!;
    return sum + (code > 0x2e80 ? 1.02 : code > 0x3ff ? 0.68 : /[MW]/i.test(ch) ? 0.9 : 0.61);
  }, 0);
/** El tamaño al que un texto cabe en una línea. */
const oneLine = (text: string, size: number, width: number) => Math.min(size, width / Math.max(1, textWidth(text)));
/** El de una pista: ninguna palabra se parte; las frases usan dos líneas. */
const clueSize = (clue: string, width: number) => Math.min(...clue.split(/\s+/).map((word) => oneLine(word, 25, width)));

function Headline({ text, red }: { text: string; red?: boolean }) {
  return (
    <Txt allowFontScaling={false} numberOfLines={1} style={[styles.headline, red && styles.redHeadline, { fontSize: oneLine(text, 33, SHARE_WIDTH - 36) }]}>
      {text}
    </Txt>
  );
}

/** La llamada a responder: una pastilla dorada, como un botón. */
function Callout({ text }: { text: string }) {
  return (
    <View style={styles.callout}>
      <Txt allowFontScaling={false} numberOfLines={1} style={[styles.calloutText, { fontSize: oneLine(text, 17, 270) }]}>
        {text}
      </Txt>
    </View>
  );
}

/** Gary dándole vueltas al nivel: asoma por detrás del tablero, en el centro, y piensa en un «?». */
function Thinker({ onLoad }: { onLoad: () => void }) {
  return (
    <View style={styles.thinker}>
      <View style={styles.thought}>
        <Txt allowFontScaling={false} style={styles.thoughtText}>?</Txt>
      </View>
      <View style={[styles.puff, { left: -14, top: 34, width: 13, height: 13 }]} />
      <View style={[styles.puff, { left: 3, top: 42, width: 8, height: 8 }]} />
      {/* Cortado donde empieza el tablero, que es algo transparente. */}
      <View style={styles.bust}>
        <GaryStill size={THINKER} mood="think" onLoad={onLoad} />
      </View>
    </View>
  );
}

/** Tablero cuadrado con las cuatro pistas, como en la partida, y debajo las casillas vacías de la respuesta. */
function Riddle({ level, clues, letters, red, onGary }: { level: number; clues: readonly string[]; letters: number; red: boolean; /** Sale Gary: avisa al cargar. */ onGary?: () => void }) {
  const look = red ? rose.clue : CLUE_LOOKS[0];
  const board = 258;
  const gap = 8;
  const tile = (board - 4 - gap * 3) / 2;
  const count = Math.max(letters, 1);
  const space = count > 9 ? 4 : 6;
  const slot = Math.min(38, (SHARE_WIDTH - 32 - (count - 1) * space) / count);
  return (
    <>
      <View style={onGary && { marginTop: THINKER_OUT }}>
        {/* Dos fichas asoman por detrás del tablero, una a cada lado, y Gary en medio. */}
        <View style={styles.leftTile}>
          <Tile size={62} look={look} letter="?" />
        </View>
        <View style={styles.rightTile}>
          <Tile size={66} look="gold" letter="?" />
        </View>
        {onGary && <Thinker onLoad={onGary} />}
        <View style={[styles.board, red && styles.redWell, { width: board, height: board, padding: gap, gap }]}>
          {/* En el mismo sitio que en la partida: en el sentido del reloj. */}
          {[0, 1].map((row) => (
            <View key={row} style={{ flexDirection: "row", gap }}>
              {(row === 0 ? [clues[0], clues[1]] : [clues[3], clues[2]]).map((clue, i) => (
                clue === "?" ? (
                  <ClueBack key={i} width={tile} height={tile} look={look} />
                ) : (
                  <Tile key={i} size={tile} look={look}>
                    <View style={styles.lens}>
                      <Lens size={17} color={colors.navy} />
                    </View>
                    <View style={styles.wordBox}>
                      <Txt allowFontScaling={false} numberOfLines={/\s/.test(clue) ? 2 : 1} style={[styles.word, { fontSize: clueSize(clue, tile - 14) }]}>
                        {clue}
                      </Txt>
                    </View>
                  </Tile>
                )
              ))}
            </View>
          ))}
          <View style={styles.center} pointerEvents="none">
            <View style={styles.medal}>
              <LevelMedal size={52} level={level} />
            </View>
          </View>
        </View>
      </View>
      <View style={[styles.slots, { gap: space }]}>
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={[styles.slot, red && styles.redWell, { width: slot, height: slot, borderRadius: slot * 0.26 }]} />
        ))}
      </View>
    </>
  );
}

/** Abajo, siempre igual: el logo, la invitación a jugar y el QR a Google Play. */
function Footer({ onReady, large, red }: { onReady: () => void; large?: boolean; red?: boolean }) {
  const t = useText();
  return (
    <View style={[styles.footer, large && styles.largeFooter, red && styles.redFooter]}>
      <View style={styles.brand}>
        <Image
          source={require("@/assets/images/logo.webp")}
          style={[styles.logo, large && styles.largeLogo]}
          resizeMode="contain"
          fadeDuration={0}
          onLoad={onReady}
        />
        <Txt allowFontScaling={false} numberOfLines={2} style={[styles.footerText, large && styles.largeFooterText, red && { color: rose.muted }]}>
          {t("playFree")}
        </Txt>
      </View>
      <View style={styles.qr}>
        <QRCode value={STORE_URL} size={large ? 72 : 54} color={colors.navy} backgroundColor="#fff" />
      </View>
    </View>
  );
}

/** La altura de pantalla que se simula: con ella la tarjeta deja sitio abajo a Gary, sin que tape los datos. Al acabar el juego lleva un texto más. */
const winFrame = (last: boolean) => ({ width: WIN_WIDTH, height: last ? 750 : 840, still: true });

/** La pantalla de nivel superado tal cual, con Gary celebrándolo, y la invitación a jugar en lugar de los botones. */
function WinPoster({ result, onReady, ref }: { result: WinResult; onReady: () => void; ref?: Props["ref"] }) {
  const garyOn = useAppSelector((s) => s.prefs.gary);
  const loaded = useLoaded(garyOn ? 2 : 1, onReady);
  return (
    <FrameContext value={winFrame(result.last)}>
      <View ref={ref} collapsable={false} style={[styles.card, styles.poster]}>
        <LinearGradient colors={gradients.win} style={StyleSheet.absoluteFill} />
        <TileWall />
        <WinRays />
        <View style={styles.status}>
          <Status />
        </View>
        <View style={styles.result}>
          <WinCard {...result} />
        </View>
        {garyOn && (
          <View style={styles.gary}>
            <GaryStill size={GARY} mood="cheer" onLoad={loaded} />
          </View>
        )}
        <Footer large onReady={loaded} />
      </View>
    </FrameContext>
  );
}

/**
 * Imagen para compartir como publicación. Está pensada para que quien la vea quiera responder: un gancho arriba, el
 * reto (o la medalla) en el centro, la llamada a contestar y, abajo, cómo conseguir el juego. La palabra solo se enseña al
 * presumir un nivel ya superado, que reproduce su pantalla.
 * Se dibuja fuera de la vista y se captura con react-native-view-shot.
 */
export default function ShareCard({ content, onReady, ref }: Props) {
  const t = useText();
  const title = useAchievementTitle();
  const garyOn = useAppSelector((s) => s.prefs.gary) && content.kind !== "achievement";
  const loaded = useLoaded(garyOn ? 2 : 1, onReady);
  if (content.kind === "won") return <WinPoster ref={ref} result={content.result} onReady={onReady} />;

  // La del nivel perdido es roja, como su pantalla; las demás, azules.
  const red = content.kind === "lost";
  const tall = content.kind !== "achievement";
  let body: ReactNode;
  if (content.kind === "achievement") {
    const { achievement, language } = content;
    body = (
      <>
        <Headline text={t("achGot")} />
        <View style={styles.language}>
          <Image source={FLAGS[language]} style={styles.flag} fadeDuration={0} />
          <Txt allowFontScaling={false} style={styles.languageText}>
            {LANGUAGES.find((l) => l.code === language)?.name}
          </Txt>
        </View>
        <View style={styles.trophy}>
          <Rays size={300} color={TIERS[achievement.tier][0]} />
          <Medal achievement={achievement} size={176} />
        </View>
        <Txt allowFontScaling={false} numberOfLines={2} style={styles.achievement}>
          {title(achievement)}
        </Txt>
        <Callout text={t("achChallenge")} />
      </>
    );
  } else {
    body = (
      <>
        <Headline text={t("hookLevel")} red={red} />
        <View style={[styles.rule, red && styles.redWell]}>
          <Icon name="hint" size={18} color={colors.gold} />
          <Txt allowFontScaling={false} numberOfLines={1} style={styles.ruleText}>
            {t("homeHint")}
          </Txt>
        </View>
        <Riddle level={content.level} clues={content.clues} letters={content.letters} red={red} onGary={garyOn ? loaded : undefined} />
        <Callout text={t("levelChallenge")} />
      </>
    );
  }

  return (
    <View ref={ref} collapsable={false} style={[styles.card, tall && styles.tall]}>
      <LinearGradient colors={SKIES[content.kind]} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
      <Backdrop glow={GLOW[content.kind]} y={tall ? 290 : 185} height={tall ? RIDDLE_HEIGHT : SHARE_HEIGHT} />
      <View style={[styles.body, tall && styles.tallBody]}>{body}</View>
      <Footer onReady={loaded} red={red} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: SHARE_WIDTH, height: SHARE_HEIGHT, overflow: "hidden", backgroundColor: colors.bg },
  tall: { height: RIDDLE_HEIGHT },
  tallBody: { paddingTop: 16, paddingBottom: 14 },
  poster: { width: WIN_WIDTH, height: WIN_HEIGHT },
  status: { flexDirection: "row", justifyContent: "flex-end", paddingTop: 14, paddingHorizontal: 14 },
  result: { flex: 1, alignItems: "center", paddingTop: 8, paddingHorizontal: 20 },
  body: { flex: 1, alignItems: "center", justifyContent: "space-between", paddingTop: 11, paddingBottom: 8 },
  headline: {
    // La línea es más alta que su hueco para que no se corten la «g» ni la «¡».
    color: "#fff", lineHeight: 47, marginVertical: -4, fontWeight: "900", textAlign: "center",
    textShadowColor: "#0a1a6acc", textShadowOffset: { width: 0, height: 2.5 }, textShadowRadius: 1,
  },
  rule: {
    flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 8, paddingRight: 12, paddingVertical: 3, borderRadius: 999,
    backgroundColor: "#07124a99",
  },
  ruleText: { color: "#fff", fontSize: 16, lineHeight: 20, fontWeight: "900" },
  board: { borderRadius: 26, backgroundColor: "#07124ab8", borderWidth: 2, borderColor: "#ffffff40" },
  leftTile: { position: "absolute", left: -38, bottom: 20, transform: [{ rotate: "-15deg" }] },
  rightTile: { position: "absolute", right: -38, top: 22, transform: [{ rotate: "15deg" }] },
  thinker: { position: "absolute", top: -THINKER_OUT, alignSelf: "center", width: THINKER, height: THINKER },
  bust: { height: THINKER_OUT + 2, overflow: "hidden" },
  thought: {
    position: "absolute", left: -66, top: -4, width: 56, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center",
    backgroundColor: "#fff",
  },
  thoughtText: { color: colors.goldEdge, fontSize: 28, lineHeight: 34, fontWeight: "900" },
  puff: { position: "absolute", borderRadius: 7, backgroundColor: "#fff" },
  lens: { position: "absolute", top: 9, right: 9, opacity: 0.28 },
  wordBox: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  word: { color: colors.navy, fontWeight: "900", textAlign: "center" },
  center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  medal: { transform: [{ rotate: "-6deg" }] },
  slots: { flexDirection: "row", justifyContent: "center" },
  slot: { backgroundColor: "#07124ab8", borderWidth: 2, borderColor: "#ffffff73" },
  callout: {
    paddingHorizontal: 18, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.gold, borderBottomWidth: 3,
    borderBottomColor: colors.goldEdge,
  },
  calloutText: { color: colors.navy, lineHeight: 22, fontWeight: "900", textAlign: "center" },
  language: {
    flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999,
    backgroundColor: "#07124a99",
  },
  flag: { width: 22, height: 16.5, borderRadius: 3 },
  languageText: { color: "#fff", fontSize: 14, lineHeight: 18, fontWeight: "900" },
  trophy: { width: 190, height: 180, alignItems: "center", justifyContent: "center" },
  rays: { position: "absolute", left: -55, top: -60 },
  achievement: {
    color: "#fff", fontSize: 24, lineHeight: 29, fontWeight: "900", textAlign: "center", paddingHorizontal: 22,
    textShadowColor: "#0a1a6acc", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1,
  },
  footer: {
    height: FOOTER, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 16, paddingRight: 12,
    backgroundColor: "#07124ad9",
  },
  redWell: { backgroundColor: rose.well },
  redFooter: { backgroundColor: "#5a112ce0" },
  redHeadline: { textShadowColor: "#7a1c38cc", textShadowOffset: { width: 0, height: 2.5 }, textShadowRadius: 1 },
  /** Asomado por detrás del pie. */
  gary: { position: "absolute", left: 16, bottom: LARGE_FOOTER - 4 },
  largeFooter: { height: LARGE_FOOTER, paddingLeft: 20, paddingRight: 16 },
  brand: { flex: 1, gap: 1 },
  logo: { width: 112, height: 112 * LOGO_RATIO, marginLeft: -3 },
  largeLogo: { width: 146, height: 146 * LOGO_RATIO },
  largeFooterText: { fontSize: 15, lineHeight: 19 },
  footerText: { color: "#dbe6ff", fontSize: 12, lineHeight: 15, fontWeight: "800", paddingRight: 12 },
  qr: { padding: 4, borderRadius: 9, backgroundColor: "#fff" },
});
