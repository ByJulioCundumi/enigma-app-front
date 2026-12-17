import { LinearGradient } from "expo-linear-gradient";
import type { ComponentRef, Ref } from "react";
import { Image, StyleSheet, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import Svg, { G, Rect } from "react-native-svg";

import { STORE_URL } from "@/services/share";
import { Lens, wordSize } from "./LevelCard";
import LevelMedal from "./LevelMedal";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, gradients } from "./theme";

/** Tamaño de la tarjeta en puntos; se guarda a 1080 × 1350 (4:5, el formato de una publicación). */
export const SHARE_WIDTH = 360;
export const SHARE_HEIGHT = 450;
const LOGO_RATIO = 300 / 1000;

type Props = {
  /** El nivel del jugador, que va en la ficha del centro. Sin él (la imagen del juego en general), lleva el «?». */
  level?: number;
  clues: readonly string[];
  /** Cuántas letras tiene la respuesta: se dibujan las casillas vacías, nunca la palabra. */
  letters: number;
  question: string;
  footer: string;
  onReady: () => void;
  ref?: Ref<ComponentRef<typeof View>>;
};

/** Pared de fichas inclinada, la misma idea que el fondo de la app pero quieta. */
function Wall() {
  const cell = 74;
  const side = cell * 0.78;
  const rects = [];
  for (let r = -2; r < 9; r++)
    for (let c = -2; c < 7; c++)
      rects.push(
        <Rect
          key={`${r}-${c}`}
          x={c * cell + (r % 2 ? cell / 2 : 0)}
          y={r * cell}
          width={side}
          height={side}
          rx={side * 0.26}
          fill="none"
          stroke="#fff"
          strokeWidth={2.5}
          strokeOpacity={Math.max(0.02, 0.08 - r * 0.006)}
        />
      );
  return (
    <Svg width={SHARE_WIDTH} height={SHARE_HEIGHT} style={StyleSheet.absoluteFill}>
      <G transform={`rotate(-14 ${SHARE_WIDTH / 2} ${SHARE_HEIGHT / 2})`}>
        {rects}
      </G>
    </Svg>
  );
}

/**
 * Imagen del desafío para compartir como publicación: logo, la pregunta, las cuatro pistas con el nivel en el centro, las casillas de la
 * respuesta vacías y un QR a Google Play. Se dibuja fuera de la vista y se captura con react-native-view-shot.
 */
export default function ShareCard({ level, clues, letters, question, footer, onReady, ref }: Props) {
  const board = 324;
  const gap = 8;
  const tileWidth = (board - gap * 3) / 2;
  const tileHeight = 82;
  const count = Math.max(letters, 1);
  const slot = Math.min(32, (board - (count - 1) * 5) / count);

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <LinearGradient colors={gradients.home} locations={[0, 0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
      <Wall />

      {/* Arriba solo el logo y la pregunta: el resto del espacio es para las pistas. */}
      <Image
        source={require("@/assets/images/logo.webp")}
        style={styles.logo}
        resizeMode="contain"
        fadeDuration={0}
        onLoad={onReady}
      />
      <Txt allowFontScaling={false} style={styles.question} numberOfLines={1} adjustsFontSizeToFit>
        {question}
      </Txt>

      {/* Las cuatro pistas y, en la ficha dorada del centro, el icono de nivel y su número. */}
      <View style={[styles.board, { width: board, padding: gap, gap }]}>
        {[0, 1].map((row) => (
          <View key={row} style={[styles.row, { gap }]}>
            {clues.slice(row * 2, row * 2 + 2).map((clue, i) => (
              <Tile key={i} size={tileWidth} height={tileHeight} look="blank">
                <View style={styles.lens}>
                  <Lens size={14} color={colors.navy} />
                </View>
                <View style={styles.wordBox}>
                  <Txt
                    allowFontScaling={false}
                    style={[styles.word, { fontSize: wordSize(clue, 22, tileWidth - 24) }]}
                    numberOfLines={2}
                  >
                    {clue}
                  </Txt>
                </View>
              </Tile>
            ))}
          </View>
        ))}
        <View style={styles.center} pointerEvents="none">
          <View style={styles.medal}>
            <LevelMedal size={52} level={level} />
          </View>
        </View>
      </View>

      {/* Casillas de la respuesta, vacías: dicen cuántas letras tiene, nunca la palabra. */}
      <View style={styles.slots}>
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={[styles.slot, { width: slot, height: Math.min(36, slot * 1.15) }]} />
        ))}
      </View>

      <View style={styles.footer}>
        <View style={styles.qr}>
          <QRCode value={STORE_URL} size={44} color={colors.navy} backgroundColor="#fff" />
        </View>
        <Txt allowFontScaling={false} style={styles.footerText} numberOfLines={2}>
          {footer}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: SHARE_WIDTH, height: SHARE_HEIGHT, alignItems: "center", paddingTop: 16, paddingBottom: 14, overflow: "hidden",
    backgroundColor: colors.bg,
  },
  logo: { width: 200, height: 200 * LOGO_RATIO },
  question: {
    flexShrink: 0, marginTop: 6, marginBottom: 10, color: "#fff", fontSize: 25, lineHeight: 32, fontWeight: "900", textAlign: "center", paddingHorizontal: 16,
    textShadowColor: "#0a1a6a", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3,
  },
  board: { borderRadius: 22, backgroundColor: colors.well, borderWidth: 2, borderColor: "#ffffff2e" },
  row: { flexDirection: "row" },
  lens: { position: "absolute", top: 7, right: 9, opacity: 0.28 },
  wordBox: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  word: { color: colors.navy, fontWeight: "900", textAlign: "center" },
  center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  medal: { transform: [{ rotate: "-6deg" }] },
  slots: { flexDirection: "row", gap: 5, marginTop: 14 },
  slot: {
    borderRadius: 7, backgroundColor: colors.hole, borderTopWidth: 3, borderTopColor: "#00000040", borderWidth: 1,
    borderColor: "#ffffff1f",
  },
  footer: {
    marginTop: "auto", flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: colors.well,
  },
  qr: { padding: 3, borderRadius: 7, backgroundColor: "#fff" },
  footerText: { maxWidth: 190, color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: "800" },
});
