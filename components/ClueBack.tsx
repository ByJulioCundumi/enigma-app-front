import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import Tile, { type TileColors } from "./Tile";
import Txt from "./Txt";
import { CLUE_LOOKS, colors } from "./theme";

/** Los «?» tenues del fondo: posición en partes de la carta, tamaño en partes de su lado menor y giro. Nítidos: sobre blanco, desenfocados parecen manchas. */
const GHOSTS = [
  { left: "3%", top: "2%", size: 0.36, turn: "-18deg" },
  { right: "4%", top: "8%", size: 0.27, turn: "16deg" },
  { left: "7%", bottom: "2%", size: 0.25, turn: "14deg" },
  { right: "3%", bottom: "-3%", size: 0.38, turn: "-14deg" },
] as const;

type Props = {
  width: number;
  height: number;
  look?: TileColors;
  /** Algo sobre el borde de abajo: lo que cuesta voltearla. */
  children?: ReactNode;
};

/** El dorso de una pista oculta: una ficha blanca como las demás pistas, con el «?» dorado en relieve, como el del logo. */
export default function ClueBack({ width, height, look = CLUE_LOOKS[0], children }: Props) {
  const small = Math.min(width, height);
  const box = small * 0.62;
  const mark = { fontSize: small * 0.56, lineHeight: small * 0.66 };
  const lift = Math.max(2, small * 0.035);
  // En las cartas bajitas (el tutorial) el precio va al lado del «?»: debajo lo taparía.
  const beside = !!children && height < 76;
  return (
    <Tile size={width} height={height} look={look}>
      {GHOSTS.map(({ size, turn, ...place }) => (
        <Txt
          key={turn}
          allowFontScaling={false}
          style={[styles.ghost, place, { fontSize: small * size, lineHeight: small * size * 1.2, transform: [{ rotate: turn }] }]}
        >
          ?
        </Txt>
      ))}
      <View style={[styles.box, { width: box, height: box }, beside ? { marginRight: width * 0.42 } : children ? { marginBottom: small * 0.16 } : null]}>
        {/* Dos letras, una detrás de otra: el canto oscuro le da el relieve de las fichas doradas. */}
        <Txt allowFontScaling={false} style={[styles.mark, styles.markEdge, mark, { transform: [{ translateY: lift }] }]}>?</Txt>
        <Txt allowFontScaling={false} style={[styles.mark, mark]}>?</Txt>
      </View>
      {children && <View style={beside ? [styles.beside, { right: width * 0.1 }] : [styles.foot, { bottom: Math.max(4, small * 0.05) }]}>{children}</View>}
    </Tile>
  );
}

const styles = StyleSheet.create({
  ghost: { position: "absolute", color: "#14256e12", fontWeight: "900" },
  box: { alignItems: "center", justifyContent: "center" },
  mark: { position: "absolute", color: colors.gold, fontWeight: "900", textAlign: "center" },
  markEdge: { color: colors.goldEdge },
  beside: { position: "absolute", top: 0, bottom: 0, justifyContent: "center" },
  foot: { position: "absolute", left: 0, right: 0, alignItems: "center" },
});
