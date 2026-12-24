import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";

import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import Icon, { type IconName } from "./Icon";
import Pulse from "./Pulse";
import Txt from "./Txt";
import { colors, formatCost } from "./theme";

export type ActionName = "clear" | "hint" | "time" | "share";

type Props = {
  /** En el tutorial: el único botón que se puede tocar, que además brilla; null, ninguno. */
  only?: ActionName | null;
  /** Precio actual de la pista y del tiempo extra (se duplican con cada uso). */
  hintCost: number;
  timeCost: number;
  disabled?: boolean;
  hintDisabled: boolean;
  onClear: () => void;
  onHint: () => void;
  onAddTime: () => void;
  /** Compartir el nivel como imagen para pedir ayuda a los amigos. */
  onShare: () => void;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const LOOKS = {
  // Azul, como la bandeja de letras y el fondo: los de energía (dorado y verde) siguen destacando.
  soft: { face: colors.soft, edge: colors.softEdge, ink: "#fff" },
  gold: { face: colors.gold, edge: colors.goldEdge, ink: colors.navy },
  green: { face: colors.green, edge: colors.greenEdge, ink: colors.navy },
} as const;

/** Borrar, pista, más tiempo y compartir: cuatro botones iguales, con su nombre y, si cuestan energía, el precio en la esquina. */
export default function GameActions({ only, hintCost, timeCost, disabled, hintDisabled, onClear, onHint, onAddTime, onShare }: Props) {
  const t = useText();
  const off = (name: ActionName) => disabled || (only !== undefined && only !== name);
  return (
    <View style={styles.row}>
      <Action look="soft" icon="clearAll" label={t("clear")} glow={only === "clear"} disabled={off("clear")} onPress={onClear} />
      <Action look="gold" icon="hint" label={t("hint")} cost={hintCost} glow={only === "hint"} disabled={off("hint") || hintDisabled} onPress={onHint} />
      <Action look="green" icon="addTime" label={t("moreTime")} cost={timeCost} glow={only === "time"} disabled={off("time")} onPress={onAddTime} />
      <Action alive look="soft" icon="share" label={t("shareShort")} hint={t("shareLevel")} glow={only === "share"} disabled={off("share")} onPress={onShare} />
    </View>
  );
}

type ActionProps = {
  look: keyof typeof LOOKS;
  icon: IconName;
  label: string;
  /** Nombre completo para lectores de pantalla, si el visible va abreviado. */
  hint?: string;
  cost?: number;
  disabled?: boolean;
  /** Late despacio y balancea el icono para llamar la atención. */
  alive?: boolean;
  /** El tutorial pide tocarlo. */
  glow?: boolean;
  onPress: () => void;
};

function Action({ look, icon, label, hint, cost, disabled, alive, glow, onPress }: ActionProps) {
  const { face, edge, ink } = LOOKS[look];
  const moving = !!alive && !disabled;
  const beat = useSharedValue(0);

  // De ida y vuelta, para que no salte al repetirse; al desactivarse vuelve despacio a su sitio.
  useEffect(() => {
    if (!moving) return;
    beat.set(withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => {
      cancelAnimation(beat);
      beat.set(withTiming(0, { duration: 250 }));
    };
  }, [moving, beat]);

  const beatStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + beat.get() * 0.045 }] }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: beat.get() * -1.5 }, { rotate: `${beat.get() * -8}deg` }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={[styles.edge, { backgroundColor: edge }, disabled && styles.off, glow && styles.glow, beatStyle]}
    >
      {({ pressed }) => (
        <>
          <View style={[styles.face, { backgroundColor: face }, pressed && styles.pressed]}>
            <Animated.View style={iconStyle}>
              <Icon name={icon} size={24} color={ink} />
            </Animated.View>
            <Txt allowFontScaling={false} style={[styles.label, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {label}
            </Txt>
          </View>
          {cost !== undefined && (
            <View style={styles.cost}>
              <Icon name="bolt" size={11} color={colors.gold} />
              <Txt allowFontScaling={false} style={styles.costText} numberOfLines={1}>
                {formatCost(cost)}
              </Txt>
            </View>
          )}
          {glow && <Pulse radius={18} />}
        </>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  // Aire arriba para los precios, que asoman por la esquina.
  row: { flexDirection: "row", gap: 9, width: "100%", paddingTop: 4 },
  edge: { flex: 1, borderRadius: 18, paddingBottom: 4 },
  off: { opacity: 0.5 },
  glow: { zIndex: 5 },
  face: {
    height: 52, alignItems: "center", justifyContent: "center", gap: 1, paddingHorizontal: 5, borderRadius: 18, borderWidth: 1.5,
    borderColor: "#ffffff40",
  },
  pressed: { transform: [{ translateY: 3 }] },
  label: { fontSize: 12, lineHeight: 16, fontWeight: "900", textAlign: "center" },
  cost: {
    position: "absolute", top: -9, right: -5, height: 22, flexDirection: "row", alignItems: "center", gap: 2, paddingLeft: 5,
    paddingRight: 7, borderRadius: 11, backgroundColor: colors.navy, borderWidth: 1.5, borderColor: "#ffffff59", pointerEvents: "none",
  },
  costText: { color: "#fff", fontSize: 12, lineHeight: 16, fontWeight: "900", fontVariant: ["tabular-nums"] },
});
