import { StyleSheet, View } from "react-native";

import Icon from "./Icon";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

/** Energía que da algo: «+4» con el rayo. */
export default function EnergyChip({ amount }: { amount: number }) {
  return (
    <View style={styles.chip}>
      <Icon name="bolt" size={15} color={colors.gold} />
      <Txt allowFontScaling={false} style={styles.text}>{`+${formatLevel(amount)}`}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: "row", alignItems: "center", gap: 3, paddingLeft: 8, paddingRight: 11, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.hole },
  text: { color: colors.gold, fontSize: 15, lineHeight: 19, fontWeight: "900", fontVariant: ["tabular-nums"] },
});
