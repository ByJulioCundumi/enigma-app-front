import { StyleSheet, View } from "react-native";

import Icon from "./Icon";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

type Props = {
  /** Alto de la ficha; el ancho sale del número. */
  size: number;
  /** El nivel: podio y número. Sin él, la ficha lleva el «?». */
  level?: number;
};

/** La ficha dorada del centro de las pistas en la imagen que se comparte. */
export default function LevelMedal({ size, level }: Props) {
  if (level === undefined) return <Tile size={size} look="gold" letter="?" />;

  const text = formatLevel(level);
  // Los números largos ensanchan la ficha y bajan un poco la letra: hasta «10,000» caben enteros.
  const font = size * (text.length > 3 ? 0.4 : 0.52);
  const icon = size * 0.46;
  const width = text.length * font * 0.62 + icon + size * 0.44;
  return (
    <Tile size={width} height={size} look="gold">
      <View style={styles.row}>
        <Icon name="rank" size={icon} color={colors.navy} />
        <Txt allowFontScaling={false} numberOfLines={1} style={[styles.text, { fontSize: font, lineHeight: size * 0.66 }]}>
          {text}
        </Txt>
      </View>
    </Tile>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 5 },
  text: { color: colors.navy, fontWeight: "900", textAlign: "center", fontVariant: ["tabular-nums"] },
});
