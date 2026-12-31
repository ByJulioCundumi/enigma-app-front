import { StyleSheet, View } from "react-native";

import Icon from "./Icon";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

type Props = { number: number | string; label: string; small?: boolean; /** Otro fondo para el panel. */ background?: string };

/**
 * Insignia del nivel: un icono de podio (la palabra «nivel» queda para lectores de pantalla) y el número en una ficha dorada, como la del «?», sobre un panel azul marino.
 * La grande va en la portada; la pequeña, en la cabecera de la partida.
 */
export default function Ribbon({ number, label, small, background }: Props) {
  const text = typeof number === "number" ? formatLevel(number) : number;
  const side = small ? 34 : 46;
  // Los números largos ensanchan la ficha en vez de encoger la cifra; hasta 5 cifras (10000) caben enteras.
  // En la pequeña, con menos margen dentro: en la cabecera comparte sitio con la energía, y si no cabe se descentra.
  const width = Math.max(side, side * 0.33 * text.length + side * (small && text.length > 3 ? 0.12 : 0.55));
  return (
    <View
      style={[styles.badge, small && styles.small, background !== undefined && { backgroundColor: background }]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${label} ${text}`}
    >
      <Icon name="rank" size={side * 0.66} color={colors.gold} />
      <View style={styles.tile}>
        <Tile size={width} height={side} look="gold">
          <Txt
            allowFontScaling={false}
            numberOfLines={1}
            style={[styles.number, { fontSize: side * (text.length > 5 ? 0.44 : 0.5), lineHeight: side * 0.62 }]}
          >
            {text}
          </Txt>
        </Tile>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center", maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 14, paddingRight: 7,
    paddingVertical: 7, borderRadius: 999, backgroundColor: colors.well, borderWidth: 2, borderColor: "#ffffff2e",
  },
  small: { gap: 7, paddingLeft: 10, paddingRight: 4, paddingVertical: 4, borderWidth: 1.5 },
  tile: { transform: [{ rotate: "-6deg" }] },
  number: { color: colors.navy, fontWeight: "900", textAlign: "center", fontVariant: ["tabular-nums"] },
});
