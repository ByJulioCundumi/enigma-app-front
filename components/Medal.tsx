import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";

import type { Achievement, AchievementKind, Tier } from "@/data/achievements";
import Icon, { type IconName } from "./Icon";
import Txt from "./Txt";
import Svg from "./SharpSvg";
import { colors, formatLevel } from "./theme";

/** Luz, cara y canto de cada metal. */
export const TIERS: Record<Tier, readonly [string, string, string]> = {
  bronze: ["#ffc592", "#e58344", "#9c4a16"],
  silver: ["#ffffff", "#b7c7e8", "#6f82ad"],
  gold: ["#ffe98f", "#ffc928", "#c97f00"],
  diamond: ["#dcfbff", "#54d3ff", "#1583c7"],
  legend: ["#ffd6f8", "#c66bff", "#6b1fb8"],
};
const LOCKED = ["#6f8fe6", "#3f5fc4", "#1d3488"] as const;

export const KIND_ICONS: Record<AchievementKind, IconName> = { levels: "trophy", perfect: "star", fast: "timer", streak: "flame", days: "calendar", shared: "share", invites: "person" };

/** Borde de roseta: 12 ondas alrededor de un círculo, en una caja de 100. */
const rosette = (drop: number) => {
  const waves = 12;
  const at = (a: number, r: number) => `${(50 + Math.cos(a) * r).toFixed(1)} ${(48 + drop + Math.sin(a) * r).toFixed(1)}`;
  const step = (Math.PI * 2) / waves;
  let d = `M${at(0, 41)}`;
  for (let i = 0; i < waves; i++) d += `Q${at((i + 0.5) * step, 51)} ${at((i + 1) * step, 41)}`;
  return `${d}Z`;
};
const FACE = rosette(0);
/** El canto, un poco más abajo: la medalla tiene grosor, como las fichas. */
const EDGE = rosette(4);

type Props = { achievement: Achievement; size: number; locked?: boolean };

/** La medalla de un logro: roseta del color de su metal, el icono de lo que mide y la meta en una chapa. */
export default memo(function Medal({ achievement, size, locked }: Props) {
  const [light, face, edge] = locked ? LOCKED : TIERS[achievement.tier];
  const id = `medal-${locked ? "locked" : achievement.tier}`;
  return (
    <View style={{ width: size, height: size, opacity: locked ? 0.75 : 1 }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.65" stopColor={face} />
          </LinearGradient>
        </Defs>
        <Path d={EDGE} fill={edge} />
        <Path d={FACE} fill={`url(#${id})`} />
        <Circle cx={50} cy={48} r={32} fill={edge} fillOpacity={0.28} />
        <Circle cx={50} cy={48} r={32} fill="none" stroke="#fff" strokeOpacity={locked ? 0.2 : 0.7} strokeWidth={2.5} />
      </Svg>
      <View style={[styles.icon, { height: size * 0.8 }]}>
        <Icon name={locked ? "lock" : KIND_ICONS[achievement.kind]} size={size * (locked ? 0.3 : 0.4)} color={locked ? "#dbe6ff" : "#fff"} />
      </View>
      <View style={styles.plate}>
        <View style={[styles.goal, { borderRadius: size * 0.12, paddingHorizontal: size * 0.09, backgroundColor: colors.navy, borderColor: light }]}>
          <Txt allowFontScaling={false} style={[styles.goalText, { fontSize: size * 0.17, lineHeight: size * 0.23 }]}>
            {formatLevel(achievement.goal)}
          </Txt>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  icon: { position: "absolute", left: 0, right: 0, top: "6%", alignItems: "center", justifyContent: "center" },
  plate: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  goal: { borderWidth: 1.5 },
  goalText: { color: "#fff", fontWeight: "900", fontVariant: ["tabular-nums"] },
});
