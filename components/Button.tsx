import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { playEffect } from "@/services/sound";
import Icon, { type IconName } from "./Icon";
import Txt from "./Txt";
import { colors, formatCost, rose } from "./theme";

const LOOKS = {
  primary: { face: colors.blue, edge: colors.blueEdge, text: "#fff" },
  gold: { face: colors.gold, edge: colors.goldEdge, text: colors.navy },
  blue: { face: colors.blue, edge: colors.blueEdge, text: "#fff" },
  green: { face: colors.green, edge: colors.greenEdge, text: "#fff" },
  red: { face: colors.red, edge: colors.redEdge, text: "#fff" },
  soft: { face: colors.soft, edge: colors.softEdge, text: colors.text },
  /** Sobre el rojo del nivel perdido. */
  light: { face: rose.clue.face, edge: rose.clue.edge, text: colors.redEdge },
} as const;

type Props = {
  label: string;
  onPress: () => void;
  look?: keyof typeof LOOKS;
  icon?: IconName;
  /** Energía que cuesta; "free" con energía ilimitada. */
  cost?: number | "free";
  big?: boolean;
  /** Menos margen, para tres botones en una fila. */
  tight?: boolean;
  /** Tamaño de la letra, cuando quien lo usa sabe cuánto hueco hay. */
  labelSize?: number;
  /** Solo el icono; `label` queda para lectores de pantalla. */
  iconOnly?: boolean;
  busy?: boolean;
  disabled?: boolean;
};

/** Botón con canto, como una ficha: al pulsarlo se hunde. */
export default function Button({ label, onPress, look = "gold", icon, cost, big, tight, labelSize, iconOnly, busy, disabled }: Props) {
  const { face, edge, text } = LOOKS[look];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={[styles.edge, { backgroundColor: edge }, disabled && styles.off]}
    >
      {({ pressed }) => (
        <View style={[styles.face, big && styles.big, tight && styles.tight, { backgroundColor: face }, pressed && styles.pressed]}>
          {busy ? (
            <ActivityIndicator color={text} />
          ) : (
            <>
              {icon && <Icon name={icon} size={big || iconOnly ? 24 : 20} color={text} />}
              {!iconOnly && (
                <Txt
                  style={[styles.label, big && styles.bigLabel, big && label.length > 16 && styles.longLabel, labelSize !== undefined && { fontSize: labelSize }, { color: text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {label}
                </Txt>
              )}
              {cost !== undefined && <Cost cost={cost} tight={tight} />}
            </>
          )}
        </View>
      )}
    </Pressable>
  );
}

/** Píldora azul marino con lo que cuesta en energía. */
export function Cost({ cost, tight }: { cost: number | "free"; tight?: boolean }) {
  return (
    <View style={[styles.cost, tight && styles.tightCost]}>
      <Icon name="bolt" size={13} color={colors.gold} />
      {cost === "free" ? (
        <Icon name="infinite" size={18} color="#fff" />
      ) : (
        <Txt style={[styles.costText, formatCost(cost).length > 3 && styles.longCost]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {`-${formatCost(cost)}`}
        </Txt>
      )}
    </View>
  );
}

/** Acción secundaria: solo texto. */
export function TextButton({ label, icon, disabled, color = colors.muted, onPress }: Pick<Props, "label" | "icon" | "disabled" | "onPress"> & { color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={({ pressed }) => [styles.plain, (pressed || disabled) && styles.dim]}
    >
      {icon && <Icon name={icon} size={18} color={color} />}
      <Txt style={[styles.plainLabel, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 22, paddingBottom: 5 },
  off: { opacity: 0.5 },
  // Sin flexGrow: en Android estiraría el botón hasta llenar la pantalla (en la web no se nota).
  face: {
    minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 18,
    paddingVertical: 10, borderRadius: 22,
  },
  big: { minHeight: 60, paddingHorizontal: 16 },
  tight: { paddingHorizontal: 8, gap: 6 },
  tightCost: { paddingHorizontal: 6, gap: 2 },
  pressed: { transform: [{ translateY: 4 }] },
  label: { fontSize: 16, fontWeight: "900", textAlign: "center", flexShrink: 1 },
  bigLabel: { fontSize: 21, letterSpacing: 0.3 },
  // "Comprar por US$4.99" y parecidos: en la web no se encogen solos y quedaban cortados.
  longLabel: { fontSize: 18, letterSpacing: 0 },
  cost: {
    flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12,
    backgroundColor: colors.navy,
  },
  longCost: { fontSize: 12 },
  costText: { flexShrink: 1, color: "#fff", fontSize: 14, fontWeight: "900", fontVariant: ["tabular-nums"] },
  plain: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 12 },
  plainLabel: { fontSize: 15, fontWeight: "800", textAlign: "center", flexShrink: 1 },
  dim: { opacity: 0.6 },
});
