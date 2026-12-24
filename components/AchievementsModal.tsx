import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";

import { ACHIEVEMENTS, achievementValue, isUnlocked, TIER_REWARD, unlockedCount, unpaid, type Achievement } from "@/data/achievements";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { useAchievementTitle } from "@/hooks/useAchievementTitle";
import { useProgress } from "@/hooks/useProgress";
import { useShareImage } from "@/hooks/useShareImage";
import { useText } from "@/i18n/useText";
import { shareWithLink } from "@/services/share";
import { playEffect } from "@/services/sound";
import { useAppSelector } from "@/store/store";
import Button from "./Button";
import EnergyChip from "./EnergyChip";
import { FLAGS } from "./flags";
import Medal from "./Medal";
import Popup from "./Popup";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

/** Los logros de un idioma. Arriba, el elegido con lo que falta o el botón de compartir; debajo, todas las medallas. */
export default function AchievementsModal({ onClose }: { onClose: () => void }) {
  const t = useText();
  const title = useAchievementTitle();
  const current = useAppSelector((s) => s.language.language);
  const [language, setLanguage] = useState<LanguageCode>(current);
  const progress = useProgress(language);
  const [picked, setPicked] = useState<Achievement | null>(null);
  const { share, stage } = useShareImage();

  // De entrada, el último nivel conseguido; sin ninguno, el primero por conseguir.
  const won = ACHIEVEMENTS.filter((a) => isUnlocked(a, progress));
  const shown = picked ?? won.findLast((a) => a.kind === "levels") ?? won.at(-1) ?? ACHIEVEMENTS[0];
  const unlocked = isUnlocked(shown, progress);
  const value = achievementValue(shown, progress);

  const shareIt = () =>
    share({ kind: "achievement", achievement: shown, language }, t("shareAch"), () =>
      shareWithLink(t("achMessage", { a: title(shown) }), t("shareAch"))
    );

  return (
    <Popup icon="trophy" title={t("achievements")} subtitle={`${unlockedCount(progress)} / ${ACHIEVEMENTS.length}`} onClose={onClose}>
      <View style={styles.flags}>
        {LANGUAGES.map(({ code, name }) => (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityLabel={name}
            accessibilityState={{ checked: code === language }}
            hitSlop={3}
            onPress={() => {
              setLanguage(code);
              setPicked(null);
            }}
            style={[styles.flagBox, code === language && styles.flagOn]}
          >
            <Image source={FLAGS[code]} style={styles.flag} fadeDuration={0} />
          </Pressable>
        ))}
      </View>

      <View style={styles.hero}>
        <Animated.View key={`${language}-${shown.id}`} entering={ZoomIn.duration(220)}>
          <Medal achievement={shown} size={104} locked={!unlocked} />
        </Animated.View>
        <Txt style={styles.heroTitle}>{title(shown)}</Txt>
        {/* Lo que dará al conseguirlo; si ya se pagó (antes de empezar de cero), no se promete otra vez. */}
        {!unlocked && unpaid([shown], progress).length > 0 && <EnergyChip amount={TIER_REWARD[shown.tier]} />}
        {unlocked ? (
          <Animated.View entering={FadeIn} style={styles.heroButton}>
            <Button look="gold" icon="share" label={t("shareAch")} onPress={shareIt} />
          </Animated.View>
        ) : (
          <View style={styles.heroProgress}>
            <View style={styles.bar}>
              <View style={[styles.fill, { width: `${(value / shown.goal) * 100}%` }]} />
            </View>
            <Txt style={styles.heroCount}>{`${formatLevel(value)} / ${formatLevel(shown.goal)}`}</Txt>
          </View>
        )}
      </View>

      <View style={styles.grid}>
        {ACHIEVEMENTS.map((a) => (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            accessibilityLabel={title(a)}
            accessibilityState={{ selected: a.id === shown.id }}
            onPress={() => {
              playEffect("wind");
              setPicked(a);
            }}
            style={({ pressed }) => [styles.cell, a.id === shown.id && styles.cellOn, pressed && styles.pressed]}
          >
            <Medal achievement={a} size={58} locked={!isUnlocked(a, progress)} />
          </Pressable>
        ))}
      </View>
      {stage}
    </Popup>
  );
}

const styles = StyleSheet.create({
  flags: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  flagBox: { padding: 4, borderRadius: 9, borderWidth: 2, borderColor: "transparent", opacity: 0.55 },
  flagOn: { borderColor: colors.gold, backgroundColor: colors.well, opacity: 1 },
  flag: { width: 28, height: 21, borderRadius: 4 },
  hero: { alignItems: "center", gap: 8, padding: 14, borderRadius: 24, backgroundColor: colors.well, borderWidth: 1.5, borderColor: colors.line },
  heroTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: "900", textAlign: "center" },
  heroButton: { alignSelf: "stretch" },
  heroProgress: { alignSelf: "stretch", alignItems: "center", gap: 6, paddingVertical: 8 },
  bar: { alignSelf: "stretch", height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: colors.hole },
  fill: { height: "100%", borderRadius: 5, backgroundColor: colors.gold },
  heroCount: { color: colors.muted, fontSize: 14, fontWeight: "900", fontVariant: ["tabular-nums"] },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  cell: { padding: 5, borderRadius: 18, borderWidth: 2, borderColor: "transparent" },
  cellOn: { borderColor: colors.gold, backgroundColor: colors.well },
  pressed: { opacity: 0.7 },
});
