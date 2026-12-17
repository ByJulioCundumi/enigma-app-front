import { Pressable, StyleSheet, View } from "react-native";

import Tile from "./Tile";
import Txt from "./Txt";

export type Key = { letter: string; used: boolean };

type Props = {
  rows: Key[][];
  /** Ancho disponible; las teclas se ajustan para que quepan 8 por fila. */
  width: number;
  /** Alto máximo de cada tecla (pantallas bajas). */
  maxKeyHeight?: number;
  disabled?: boolean;
  onPressKey: (row: number, col: number) => void;
};

const GAP = 6;

/** Teclado de fichas blancas: al usar una, deja su hueco con la letra en sombra, para saber cuál falta. */
export default function GameKeyboard({ rows, width, maxKeyHeight = 54, disabled, onPressKey }: Props) {
  const perRow = Math.max(8, ...rows.map((r) => r.length));
  const keyWidth = Math.max(26, Math.min(52, (Math.min(width, 500) + GAP) / perRow - GAP));
  const keyHeight = Math.max(32, Math.min(keyWidth * 1.12, maxKeyHeight));

  return (
    <View style={styles.container}>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((key, c) =>
            key.used ? (
              <View
                key={`${r}-${c}`}
                accessibilityElementsHidden
                style={[styles.hole, { width: keyWidth, height: keyHeight, borderRadius: Math.min(keyWidth, keyHeight) * 0.24 }]}
              >
                <Txt allowFontScaling={false} style={[styles.ghost, { fontSize: Math.min(keyWidth, keyHeight) * 0.46 }]}>
                  {key.letter}
                </Txt>
              </View>
            ) : (
              <Pressable
                key={`${r}-${c}`}
                accessibilityRole="button"
                accessibilityLabel={key.letter}
                disabled={disabled}
                onPress={() => onPressKey(r, c)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Tile flat size={keyWidth} height={keyHeight} letter={key.letter} />
              </Pressable>
            )
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", alignSelf: "center", gap: 8 },
  row: { flexDirection: "row", justifyContent: "center", gap: GAP },
  // La tecla usada deja solo su contorno, con la letra apenas visible.
  hole: { alignItems: "center", justifyContent: "center", backgroundColor: "#050d3a59", borderWidth: 1.5, borderColor: "#8fb4ff26" },
  ghost: { color: "#c3d3ff4d", fontWeight: "900" },
  // Al pulsar, la ficha se hunde sobre su canto.
  pressed: { transform: [{ translateY: 3 }] },
});
