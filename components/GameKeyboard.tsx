import { Pressable, StyleSheet, Text, View } from "react-native";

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

export default function GameKeyboard({ rows, width, maxKeyHeight = 54, disabled, onPressKey }: Props) {
  const perRow = Math.max(8, ...rows.map((r) => r.length));
  const keyWidth = Math.max(26, Math.min(52, (Math.min(width, 500) + GAP) / perRow - GAP));
  const keyHeight = Math.max(32, Math.min(keyWidth * 1.18, maxKeyHeight));
  const fontSize = Math.min(keyWidth, keyHeight) * 0.52;

  return (
    <View style={styles.container}>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((key, c) => (
            <Pressable
              key={`${r}-${c}`}
              accessibilityRole="button"
              accessibilityLabel={key.letter}
              disabled={disabled || key.used}
              onPress={() => onPressKey(r, c)}
              style={({ pressed }) => [
                styles.key,
                { width: keyWidth, height: keyHeight },
                key.used && styles.used,
                pressed && styles.pressed,
              ]}
            >
              <Text allowFontScaling={false} style={[styles.text, { fontSize }]}>
                {key.letter}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", alignSelf: "center", gap: 7 },
  row: { flexDirection: "row", justifyContent: "center", gap: GAP },
  key: {
    borderRadius: 9, backgroundColor: "#3b4a63", justifyContent: "center", alignItems: "center",
    borderBottomWidth: 3, borderBottomColor: "#1c2638",
  },
  used: { opacity: 0.22 },
  pressed: { backgroundColor: "#4d5f7d", borderBottomWidth: 1 },
  text: { color: "#fff", fontWeight: "bold" },
});
