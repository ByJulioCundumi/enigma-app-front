import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { useUnsaved } from "@/hooks/useUnsaved";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal } from "@/store/slices";
import { useAppDispatch } from "@/store/store";
import Icon from "./Icon";
import Txt from "./Txt";
import { colors, formatLevel } from "./theme";

/**
 * Jugando sin internet, una nube con «!» recuerda que lo avanzado aún no está guardado. Con conexión, o con todo guardado,
 * no sale. Al tocarla se abre el progreso, que explica qué hacer.
 */
export default function UnsavedNotice() {
  const t = useText();
  const dispatch = useAppDispatch();
  const count = useUnsaved();
  if (count === 0) return null;
  return (
    <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t("unsavedLevels", { n: formatLevel(count) })}. ${t("unsavedConnect")}`}
        hitSlop={6}
        onPress={() => {
          playEffect("wind");
          dispatch(openModal("progress"));
        }}
        style={({ pressed }) => [styles.round, pressed && styles.pressed]}
      >
        <Icon name="cloud" size={22} color={GOLD} />
        <View style={styles.mark}>
          <Txt allowFontScaling={false} style={styles.markText}>!</Txt>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Lo que ocupa: para dejar el mismo hueco al otro lado y que lo del medio siga centrado. */
export const UNSAVED_SIZE = 40;
const GOLD = "#ffd66b";

const styles = StyleSheet.create({
  round: {
    width: UNSAVED_SIZE, height: UNSAVED_SIZE, borderRadius: UNSAVED_SIZE / 2, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.well, borderWidth: 1.5, borderColor: "#ffd66b80",
  },
  pressed: { opacity: 0.75 },
  mark: {
    position: "absolute", right: 4, bottom: 5, width: 14, height: 14, borderRadius: 7, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.red,
  },
  markText: { color: "#fff", fontSize: 10, lineHeight: 13, fontWeight: "900" },
});
