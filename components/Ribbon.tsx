import { StyleSheet, View } from "react-native";

import Tile from "./Tile";
import Txt from "./Txt";
import { colors } from "./theme";

type Props = { number: number | string; label: string; small?: boolean };

/**
 * Insignia del nivel: «NIVEL» y el número en una ficha dorada, como la del «?», sobre un panel azul marino.
 * La grande va en la portada; la pequeña, en la cabecera de la partida.
 */
export default function Ribbon({ number, label, small }: Props) {
  const text = String(number);
  const side = small ? 34 : 46;
  // Los números largos ensanchan la ficha en vez de encoger la cifra.
  const width = Math.max(side, side * 0.42 * text.length + side * 0.5);
  return (
    <View
      style={[styles.badge, small && styles.small]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${label} ${text}`}
    >
      <Txt style={[styles.label, small && styles.smallLabel]} numberOfLines={1}>
        {label}
      </Txt>
      <View style={styles.tile}>
        <Tile size={width} height={side} look="gold">
          <Txt allowFontScaling={false} style={[styles.number, { fontSize: side * 0.5, lineHeight: side * 0.62 }]}>
            {text}
          </Txt>
        </Tile>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 20, paddingRight: 7,
    paddingVertical: 7, borderRadius: 999, backgroundColor: colors.well, borderWidth: 2, borderColor: "#ffffff2e",
  },
  small: { gap: 8, paddingLeft: 14, paddingRight: 4, paddingVertical: 4, borderWidth: 1.5 },
  tile: { transform: [{ rotate: "-6deg" }] },
  number: { color: colors.navy, fontWeight: "900", textAlign: "center", fontVariant: ["tabular-nums"] },
  label: { color: "#fff", fontSize: 20, fontWeight: "900", letterSpacing: 2, textTransform: "uppercase" },
  smallLabel: { fontSize: 14, letterSpacing: 1.5 },
});
