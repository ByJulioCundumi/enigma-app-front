import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { ACHIEVEMENTS, achievementValue, isUnlocked } from "@/data/achievements";
import { useAchievementTitle } from "@/hooks/useAchievementTitle";
import { useStreak } from "@/hooks/useStreak";
import { useText } from "@/i18n/useText";
import EnergyChip from "./EnergyChip";
import Icon from "./Icon";
import Medal from "./Medal";
import Popup from "./Popup";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

/** El fuego, encendido si hoy ya jugó; si no, apagado. */
const FIRE = "#ff8a2b";
const WEEK = 7;
const DAY_MS = 86_400_000;

/** La racha de días jugando: los que lleva, la última semana, sus mejores marcas y el próximo premio. */
export default function StreakModal({ onClose }: { onClose: () => void }) {
  const t = useText();
  const title = useAchievementTitle();
  const { days, today, day, progress } = useStreak();
  /** El primer día de la racha y el último jugado. */
  const last = today ? day : day - 1;
  const next = ACHIEVEMENTS.find((a) => a.kind === "days" && !isUnlocked(a, progress));
  // Para el próximo premio cuenta la racha de ahora: la mejor pudo cortarse.
  const value = next ? achievementValue(next, { ...progress, bestDays: days }) : 0;

  return (
    <Popup icon="flame" title={t("streak")} onClose={onClose}>
      <View style={styles.hero}>
        <Animated.View entering={ZoomIn.duration(240)} style={styles.fire}>
          <Icon name="flame" size={96} color={today ? FIRE : days ? "#7f9be8" : "#4a66bd"} />
          <Txt allowFontScaling={false} style={[styles.days, days > 99 && styles.long]}>{formatLevel(days)}</Txt>
        </Animated.View>
        <Txt style={styles.label}>{t("streakDays")}</Txt>
        <View style={styles.week}>
          {Array.from({ length: WEEK }, (_, i) => {
            const at = day - WEEK + 1 + i;
            const played = days > 0 && at <= last && at > last - days;
            return (
              <View key={at} style={[styles.day, played && styles.played, at === day && styles.today]}>
                {played ? <Icon name="check" size={17} color={colors.navy} /> : <Txt allowFontScaling={false} style={styles.date}>{new Date(at * DAY_MS).getUTCDate()}</Txt>}
              </View>
            );
          })}
        </View>
        <Txt style={styles.advice}>{t(today ? "streakToday" : days ? "streakPending" : "streakNone")}</Txt>
      </View>

      <View style={styles.stats}>
        <Stat label={t("streakBest")} value={progress.bestDays} />
        <Stat label={t("streakWins")} value={progress.streak} />
      </View>

      {next && (
        <View style={styles.next}>
          <Medal achievement={next} size={54} locked />
          <View style={styles.texts}>
            <Txt style={styles.nextTitle} numberOfLines={2}>{title(next)}</Txt>
            <View style={styles.bar}>
              <View style={[styles.fill, { width: `${(value / next.goal) * 100}%` }]} />
            </View>
          </View>
          <EnergyChip amount={next.energy} />
        </View>
      )}
    </Popup>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Txt allowFontScaling={false} style={styles.statValue}>{formatLevel(value)}</Txt>
      <Txt style={styles.statLabel} numberOfLines={3}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: 8, padding: 14, borderRadius: 24, backgroundColor: colors.well, borderWidth: 1.5, borderColor: colors.line },
  fire: { alignItems: "center", justifyContent: "center" },
  // El número va en la parte ancha de la llama.
  days: {
    position: "absolute", top: 40, color: "#fff", fontSize: 34, lineHeight: 42, fontWeight: "900", fontVariant: ["tabular-nums"],
    textShadowColor: "#7a2a00", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3,
  },
  long: { fontSize: 25 },
  label: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: "900", textAlign: "center" },
  week: { alignSelf: "stretch", flexDirection: "row", justifyContent: "center", gap: 5, marginTop: 4 },
  day: { flex: 1, maxWidth: 33, aspectRatio: 1, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: colors.hole, borderWidth: 2, borderColor: "transparent" },
  played: { backgroundColor: colors.gold },
  today: { borderColor: "#fff" },
  date: { color: colors.muted, fontSize: 13, fontWeight: "900", fontVariant: ["tabular-nums"] },
  advice: { color: colors.muted, fontSize: 15, lineHeight: 20, fontWeight: "700", textAlign: "center" },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 20, backgroundColor: colors.well, borderWidth: 1.5, borderColor: colors.line },
  statValue: { color: colors.gold, fontSize: 24, lineHeight: 29, fontWeight: "900", fontVariant: ["tabular-nums"] },
  statLabel: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: "800", textAlign: "center" },
  next: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: 20, backgroundColor: colors.well, borderWidth: 1.5, borderColor: colors.line },
  texts: { flex: 1, gap: 7 },
  nextTitle: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: "900" },
  bar: { height: 9, borderRadius: 5, overflow: "hidden", backgroundColor: colors.hole },
  fill: { height: "100%", borderRadius: 5, backgroundColor: colors.gold },
});
