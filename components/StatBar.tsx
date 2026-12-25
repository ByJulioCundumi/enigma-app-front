import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import Icon, { type IconName } from "./Icon";
import Txt from "./Txt";
import { colors, shadow } from "./theme";

type Stat = { icon: IconName; color: string; label: string; value: string };

/** Panel con uno o dos datos, uno a cada lado. `children` va debajo, dentro del mismo panel. */
export default function StatBar({ left, right, compact, background, muted, children }: { left: Stat; right?: Stat; compact?: boolean; background?: string; muted?: string; children?: ReactNode }) {
  return (
    <View style={[styles.panel, compact && styles.compact, background !== undefined && { backgroundColor: background }]}>
      <View style={styles.row}>
        <Count {...left} compact={compact} muted={muted} />
        {right && (
          <>
            <View style={styles.line} />
            <Count {...right} compact={compact} muted={muted} />
          </>
        )}
      </View>
      {children}
    </View>
  );
}

function Count({ icon, color, label, value, compact, muted = colors.muted }: Stat & { compact?: boolean; muted?: string }) {
  return (
    <View style={styles.count} accessible accessibilityLabel={`${label}: ${value}`}>
      <Icon name={icon} size={compact ? 22 : 28} color={color} />
      <View style={styles.texts}>
        <Txt style={[styles.value, compact && styles.smallValue]} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Txt>
        <Txt style={[styles.label, { color: muted }]} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: "center", width: "100%", maxWidth: 420, paddingVertical: 8, borderRadius: 22, backgroundColor: colors.well, ...shadow,
  },
  compact: { paddingVertical: 6 },
  row: { flexDirection: "row", alignItems: "center" },
  count: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 8 },
  texts: { flexShrink: 1, alignItems: "flex-start" },
  value: { color: colors.text, fontSize: 22, lineHeight: 26, fontWeight: "900", fontVariant: ["tabular-nums"] },
  smallValue: { fontSize: 19, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: "700" },
  line: { width: 1, height: 30, backgroundColor: colors.line },
});
