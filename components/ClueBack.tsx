import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import Tile from "./Tile";
import Txt from "./Txt";
import { colors } from "./theme";

const LOOK = { face: "#2f68f2", edge: "#153aa8", ink: colors.gold };

/** Los «?» tenues del fondo: posición en partes de la carta, tamaño en partes de su lado menor y giro. */
const GHOSTS = [
  { left: "3%", top: "2%", size: 0.36, turn: "-18deg" },
  { right: "4%", top: "8%", size: 0.27, turn: "16deg" },
  { left: "7%", bottom: "2%", size: 0.25, turn: "14deg" },
  { right: "3%", bottom: "-3%", size: 0.38, turn: "-14deg" },
] as const;

type Props = {
  width: number;
  height: number;
  /** Algo sobre el borde de abajo del marco: lo que cuesta voltearla. */
  children?: ReactNode;
};

/** El dorso de una pista oculta: una carta azul con marco, un sello y el «?» dorado en relieve, como el del logo. */
export default function ClueBack({ width, height, children }: Props) {
  const small = Math.min(width, height);
  const inset = Math.max(4, small * 0.065);
  const seal = small * 0.62;
  const mark = { fontSize: small * 0.46, lineHeight: small * 0.56 };
  const lift = Math.max(2, small * 0.035);
  // En las cartas bajitas (el tutorial) el precio va al lado del sello: debajo lo taparía.
  const beside = !!children && height < 76;
  return (
    <Tile size={width} height={height} look={LOOK} flat>
      <LinearGradient colors={["#6aa3ff", "#3b78fa", "#2454dd"]} style={styles.fill} />
      {GHOSTS.map(({ size, turn, ...place }) => (
        <Txt
          key={turn}
          allowFontScaling={false}
          style={[styles.ghost, place, { fontSize: small * size, lineHeight: small * size * 1.2, transform: [{ rotate: turn }] }]}
        >
          ?
        </Txt>
      ))}
      <View style={[styles.frame, { left: inset, right: inset, top: inset, bottom: inset, borderRadius: small * 0.17 }]} />
      <View style={[styles.seal, { width: seal, height: seal, borderRadius: seal / 2 }, beside ? { marginRight: width * 0.42 } : children ? { marginBottom: small * 0.09 } : null]}>
        {/* Dos letras, una detrás de otra: el canto oscuro le da el relieve de las fichas doradas. */}
        <Txt allowFontScaling={false} style={[styles.mark, styles.markEdge, mark, { transform: [{ translateY: lift }] }]}>?</Txt>
        <Txt allowFontScaling={false} style={[styles.mark, mark]}>?</Txt>
      </View>
      {children && <View style={beside ? [styles.beside, { right: width * 0.1 }] : [styles.foot, { bottom: inset * 0.6 }]}>{children}</View>}
    </Tile>
  );
}

const styles = StyleSheet.create({
  fill: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  ghost: { position: "absolute", color: "#ffffff24", fontWeight: "900" },
  frame: { position: "absolute", borderWidth: 2, borderColor: "#cfe0ff80" },
  seal: { alignItems: "center", justifyContent: "center", backgroundColor: "#143cb8b3", borderWidth: 2, borderColor: "#cfe0ff59" },
  mark: { position: "absolute", color: colors.gold, fontWeight: "900", textAlign: "center" },
  markEdge: { color: "#a85f00" },
  beside: { position: "absolute", top: 0, bottom: 0, justifyContent: "center" },
  foot: { position: "absolute", left: 0, right: 0, alignItems: "center" },
});
