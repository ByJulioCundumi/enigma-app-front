import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { unlockedCount } from "@/data/achievements";
import { useProgress } from "@/hooks/useProgress";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { openModal, type ModalName } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import EnergyStat from "./EnergyStat";
import Icon, { type IconName } from "./Icon";
import Txt from "./Txt";
import VipButton from "./VipButton";
import { colors, shadow } from "./theme";

type Props = {
  /** En la partida, a la izquierda va el botón de volver en lugar de ajustes e idioma. */
  onBack?: () => void;
  /** Lo que va centrado (en la partida, la cinta del nivel). */
  center?: ReactNode;
  /** En la partida no se muestra «Plus»: deja sitio a la cinta y se llega desde la energía. */
  hideVip?: boolean;
};

export default function TopBar({ onBack, center, hideVip }: Props) {
  const t = useText();
  const dispatch = useAppDispatch();
  const language = useAppSelector((s) => s.language.language);
  const open = (name: ModalName) => dispatch(openModal(name));

  return (
    <View style={styles.bar}>
      {/* Con algo en el centro, los dos lados miden lo mismo: así el centro queda centrado de verdad. */}
      <View style={[styles.side, center ? styles.even : null]}>
        {onBack ? (
          <RoundButton icon="back" label={t("back")} onPress={onBack} />
        ) : (
          <>
            <RoundButton icon="settings" label={t("settings")} onPress={() => open("settings")} />
            <RoundButton icon="language" label={t("language")} text={language.toUpperCase()} onPress={() => open("language")} />
          </>
        )}
      </View>
      {/* Entre los dos lados, no encima: así un nivel largo (10000) nunca tapa la energía. */}
      {center && <View style={styles.center}>{center}</View>}
      <View style={[styles.side, center ? [styles.even, styles.end] : null]}>
        {!hideVip && <VipButton />}
        <EnergyStat />
      </View>
    </View>
  );
}

/** La entrada a los logros, con cuántos lleva en el idioma actual. */
export function TrophyButton() {
  const t = useText();
  const dispatch = useAppDispatch();
  const count = unlockedCount(useProgress());
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("achievements")}: ${count}`}
      hitSlop={6}
      onPress={() => {
        playEffect("wind");
        dispatch(openModal("achievements"));
      }}
      style={({ pressed }) => [styles.round, styles.trophy, pressed && styles.pressed]}
    >
      <Icon name="trophy" size={24} color={colors.gold} />
      {count > 0 && (
        <View style={styles.count}>
          <Txt allowFontScaling={false} style={styles.countText}>
            {count}
          </Txt>
        </View>
      )}
    </Pressable>
  );
}

export function RoundButton({ icon, label, text, onPress }: { icon: IconName; label: string; text?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={({ pressed }) => [styles.round, text !== undefined && styles.wide, pressed && styles.pressed]}
    >
      <Icon name={icon} size={21} color={colors.text} />
      {text && <Txt style={styles.code}>{text}</Txt>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: "100%", maxWidth: 560, alignSelf: "center", flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", zIndex: 2,
  },
  side: { flexDirection: "row", alignItems: "center", gap: 8 },
  center: { flexShrink: 1, minWidth: 0, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  even: { flexGrow: 1, flexBasis: 0 },
  end: { justifyContent: "flex-end" },
  round: {
    height: 40, width: 40, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5,
    backgroundColor: colors.well, borderWidth: 1, borderColor: colors.line, ...shadow,
  },
  wide: { width: "auto", paddingHorizontal: 11 },
  trophy: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: "#ffffff2e" },
  count: {
    position: "absolute", top: -5, right: -5, minWidth: 21, height: 21, paddingHorizontal: 5, borderRadius: 11, alignItems: "center",
    justifyContent: "center", backgroundColor: colors.gold,
  },
  countText: { color: colors.navy, fontSize: 12, lineHeight: 15, fontWeight: "900" },
  code: { color: colors.text, fontSize: 13, fontWeight: "900" },
  pressed: { opacity: 0.75 },
});
