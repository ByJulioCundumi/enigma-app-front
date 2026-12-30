import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "./theme";

export const TILE_LOOKS = {
  blank: { face: colors.tile, edge: colors.tileEdge, ink: colors.navy },
  gold: { face: colors.gold, edge: colors.goldEdge, ink: colors.navy },
  green: { face: colors.green, edge: colors.greenEdge, ink: "#fff" },
  red: { face: colors.red, edge: colors.redEdge, ink: "#fff" },
  blue: { face: colors.blue, edge: colors.blueEdge, ink: "#fff" },
} as const;

export type TileLook = keyof typeof TILE_LOOKS;
export type TileColors = { face: string; edge: string; ink: string };

type Props = {
  /** Ancho; sin `height`, la ficha es cuadrada. */
  size: number;
  height?: number;
  look?: TileLook | TileColors;
  letter?: string;
  /** Tamaño de la letra; sin él, la mitad del lado corto. */
  letterSize?: number;
  /** Sin brillo: teclas y letras de la palabra, donde una cara limpia se lee mejor. */
  flat?: boolean;
  children?: ReactNode;
};

/** Una ficha con su canto y su brillo. La usan las pistas, las casillas, el teclado, las ventanas y los resultados. */
export default function Tile({ size, height = size, look = "blank", letter, letterSize, flat, children }: Props) {
  const { face, edge, ink } = typeof look === "string" ? TILE_LOOKS[look] : look;
  const small = Math.min(size, height);
  const depth = Math.max(3, small * 0.08);
  const radius = Math.min(small * 0.24, 26);
  const type = letterSize ?? small * 0.5;
  return (
    <View style={{ width: size, height, borderRadius: radius, backgroundColor: edge }}>
      <View style={[styles.face, { height: height - depth, borderRadius: radius, backgroundColor: face }]}>
        {/* El brillo de arriba, como en Focus; en las fichas grandes es más fino para no tapar el texto. */}
        {!flat && <View style={[styles.shine, { borderRadius: radius * 0.7 }, small > 80 && styles.softShine]} />}
        {letter !== undefined && (
          <Text
            allowFontScaling={false}
            style={[styles.letter, { color: ink, fontSize: type, lineHeight: type * 1.32 }]}
          >
            {letter}
          </Text>
        )}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  shine: { position: "absolute", top: "7%", left: "8%", right: "8%", height: "30%", backgroundColor: "#ffffff73" },
  softShine: { top: "5%", left: "5%", right: "5%", height: "18%", backgroundColor: "#ffffff80" },
  letter: { fontWeight: "900", textAlign: "center", includeFontPadding: false },
});
