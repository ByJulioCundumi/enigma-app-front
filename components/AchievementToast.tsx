import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";

import { ACHIEVEMENTS } from "@/data/achievements";
import { useAchievementTitle } from "@/hooks/useAchievementTitle";
import { useInsets } from "@/hooks/useScreen";
import { useText } from "@/i18n/useText";
import { openModal, unlockedSeen } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import EnergyChip from "./EnergyChip";
import Medal from "./Medal";
import Scaled from "./Scaled";
import Txt from "./Txt";
import { colors } from "./theme";

const SHOW_MS = 3600;

/** Aviso de un logro recién conseguido: baja desde arriba, se va solo y no cambia la pantalla que haya debajo. */
export default function AchievementToast() {
  const t = useText();
  const title = useAchievementTitle();
  const insets = useInsets();
  const dispatch = useAppDispatch();
  const next = useAppSelector((s) => s.ui.unlocked[0]);
  // Con un anuncio o una ventana encima no se vería: espera su turno.
  const covered = useAppSelector((s) => s.ui.adShowing || s.ui.houseAd !== null || s.ui.modal !== null);
  const achievement = next && ACHIEVEMENTS.find((a) => a.id === next.id);

  useEffect(() => {
    if (!next || covered) return;
    const timeout = setTimeout(() => dispatch(unlockedSeen()), SHOW_MS);
    return () => clearTimeout(timeout);
  }, [next, covered, dispatch]);

  if (!achievement || covered) return null;
  return (
    <Scaled>
      <View style={[styles.layer, { top: Math.max(insets.top, 14) }]} pointerEvents="box-none">
        <Animated.View key={achievement.id} entering={FadeInUp.springify().damping(15)} exiting={FadeOutUp.duration(200)} style={styles.shadow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLiveRegion="polite"
            onPress={() => {
              dispatch(unlockedSeen());
              dispatch(openModal("achievements"));
            }}
            style={styles.toast}
          >
            <Medal achievement={achievement} size={54} />
            <View style={styles.texts}>
              <Txt style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
                {t("achUnlocked")}
              </Txt>
              <Txt style={styles.title} numberOfLines={2}>
                {title(achievement)}
              </Txt>
            </View>
            {next.energy > 0 && <EnergyChip amount={next.energy} />}
          </Pressable>
        </Animated.View>
      </View>
    </Scaled>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 14, right: 14, alignItems: "center", zIndex: 50 },
  shadow: { width: "100%", maxWidth: 400 },
  toast: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9, paddingLeft: 10, paddingRight: 14, borderRadius: 24,
    backgroundColor: "#0c1f6bf5", borderWidth: 2, borderColor: colors.gold,
  },
  texts: { flex: 1, gap: 1 },
  label: { color: colors.gold, fontSize: 13, fontWeight: "900" },
  title: { color: colors.text, fontSize: 16, lineHeight: 20, fontWeight: "900" },
});
