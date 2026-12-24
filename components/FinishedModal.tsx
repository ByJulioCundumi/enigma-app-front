import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { ACHIEVEMENTS } from "@/data/achievements";
import { LANGUAGES } from "@/data/languages";
import { TOTAL_LEVELS } from "@/data/levels";
import { useAchievementTitle } from "@/hooks/useAchievementTitle";
import { useShareImage } from "@/hooks/useShareImage";
import { useText } from "@/i18n/useText";
import { shareWithLink } from "@/services/share";
import { openModal, replayLanguage } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import Button, { TextButton } from "./Button";
import ConfettiRain from "./ConfettiRain";
import Medal from "./Medal";
import Popup from "./Popup";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

/** El logro de completar el juego. */
const LAST = ACHIEVEMENTS.find((a) => a.kind === "levels" && a.goal === TOTAL_LEVELS)!;

/** Completó todos los niveles del idioma: felicitación, compartirlo y volver a jugar sin perder los logros. */
export default function FinishedModal({ onClose }: { onClose: () => void }) {
  const t = useText();
  const title = useAchievementTitle();
  const dispatch = useAppDispatch();
  const [language] = useState(useAppSelector((s) => s.language.language));
  const { share, stage } = useShareImage();
  const name = LANGUAGES.find((l) => l.code === language)?.name ?? "";

  return (
    <Popup icon="crown" title={t("congrats")} onClose={onClose} overlay={<ConfettiRain />}>
      <View style={styles.medal}>
        <Animated.View entering={ZoomIn.springify().damping(12)}>
          <Medal achievement={LAST} size={132} />
        </Animated.View>
      </View>
      <Txt style={styles.done}>{t("finishedAll", { n: formatLevel(TOTAL_LEVELS), l: name })}</Txt>
      <Txt style={styles.more}>{t("finishedMore")}</Txt>
      <Button
        look="gold"
        icon="play"
        label={t("playAgain")}
        onPress={() => {
          dispatch(replayLanguage(language));
          onClose();
        }}
      />
      <Button
        look="soft"
        icon="share"
        label={t("shareAch")}
        onPress={() =>
          share({ kind: "achievement", achievement: LAST, language }, t("shareAch"), () =>
            shareWithLink(t("achMessage", { a: title(LAST) }), t("shareAch"))
          )
        }
      />
      <TextButton icon="language" label={t("otherLanguage")} onPress={() => dispatch(openModal("language"))} />
      {stage}
    </Popup>
  );
}

const styles = StyleSheet.create({
  medal: { alignItems: "center" },
  done: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: "900", textAlign: "center" },
  more: { color: colors.muted, fontSize: 14, lineHeight: 20, fontWeight: "700", textAlign: "center" },
});
