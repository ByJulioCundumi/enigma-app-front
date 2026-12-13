import { StyleSheet, View } from "react-native";

import { useText } from "@/i18n/useText";
import Button from "./Button";

type Props = {
  /** En pantallas estrechas la pista muestra solo el icono. */
  narrow?: boolean;
  /** Precio actual de la pista y del tiempo extra (se duplican con cada uso). */
  hintCost: number | "free";
  timeCost: number | "free";
  disabled?: boolean;
  hintDisabled: boolean;
  onClear: () => void;
  onHint: () => void;
  onAddTime: () => void;
};

/** Borrar, pista y más tiempo: botones con canto, como en Focus. */
export default function GameActions({ narrow, hintCost, timeCost, disabled, hintDisabled, onClear, onHint, onAddTime }: Props) {
  const t = useText();
  return (
    <View style={styles.container}>
      <View style={styles.clear}>
        <Button iconOnly tight look="soft" icon="clearAll" label={t("clear")} disabled={disabled} onPress={onClear} />
      </View>
      <View style={styles.help}>
        <Button tight look="gold" iconOnly={narrow} icon="hint" label={t("hint")} cost={hintCost} disabled={disabled || hintDisabled} onPress={onHint} />
      </View>
      <View style={styles.help}>
        <Button
          tight
          iconOnly
          look="soft"
          icon="addTime"
          label={t("moreTime")}
          cost={timeCost}
          disabled={disabled}
          onPress={onAddTime}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", gap: 10, width: "100%" },
  clear: { flex: 0.7 },
  help: { flex: 1 },
});
