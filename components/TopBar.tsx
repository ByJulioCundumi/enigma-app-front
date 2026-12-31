import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useCloudView } from "@/hooks/useCloudView";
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
  // El progreso no está a salvo: un punto en Ajustes, que es donde se arregla.
  const { tone, action } = useCloudView();
  const attention = tone === "bad" || action === "connect" || action === "recover";
  const open = (name: ModalName) => dispatch(openModal(name));

  return (
    <View style={[styles.bar, center ? styles.room : null]}>
      {/* En su propia capa, a todo lo ancho: queda centrado desde el primer momento, mida lo que mida la energía. Va antes que los
          lados, así nunca los tapa. */}
      {center && <View style={styles.center}>{center}</View>}
      <View style={styles.side}>
        {onBack ? (
          <RoundButton icon="back" label={t("back")} onPress={onBack} />
        ) : (
          <>
            <RoundButton icon="settings" label={t("settings")} dot={attention} onPress={() => open("settings")} />
            <RoundButton icon="language" label={t("language")} text={language.toUpperCase()} onPress={() => open("language")} />
          </>
        )}
      </View>
      <View style={styles.side}>
        {!hideVip && <VipButton />}
        <EnergyStat tight={!!center} />
      </View>
    </View>
  );
}

type RoundProps = { icon: IconName; label: string; text?: string; /** Hay algo que atender dentro. */ dot?: boolean; onPress: () => void };

export function RoundButton({ icon, label, text, dot, onPress }: RoundProps) {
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
      {dot && <View style={styles.dot} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: "100%", maxWidth: 560, alignSelf: "center", flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", zIndex: 2,
  },
  // En la partida, igual de ancha que el reloj y el teclado: en una tableta quedan alineados.
  room: { maxWidth: 520 },
  side: { flexDirection: "row", alignItems: "center", gap: 8 },
  center: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center", pointerEvents: "none" },
  round: {
    height: 40, width: 40, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5,
    backgroundColor: colors.well, borderWidth: 1, borderColor: colors.line, ...shadow,
  },
  wide: { width: "auto", paddingHorizontal: 11 },
  dot: {
    position: "absolute", top: 1, right: 1, width: 11, height: 11, borderRadius: 6, backgroundColor: colors.gold, borderWidth: 2,
    borderColor: colors.navy,
  },
  code: { color: colors.text, fontSize: 13, fontWeight: "900" },
  pressed: { opacity: 0.75 },
});
