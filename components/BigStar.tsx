import { StyleSheet, View } from "react-native";

import Star from "./Star";
import { colors } from "./theme";

/** Estrella con canto, como las fichas; las que faltan se ven hundidas. La puntuación del nivel superado. */
export default function BigStar({ size, won, tilt }: { size: number; won: boolean; tilt: number }) {
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: `${tilt}deg` }] }}>
      <View style={[styles.layer, { top: size * 0.06 }]}>
        <Star size={size} color={won ? colors.goldEdge : "#0b1f73"} />
      </View>
      {/* Las dos en absoluto: si no, en la web el canto quedaría por encima de la cara. */}
      <View style={styles.layer}>
        <Star size={size} color={won ? colors.gold : "#2450bd"} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ layer: { position: "absolute", left: 0, top: 0 } });
