import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ENERGY_COST, HELP_COST, MAX_ENERGY } from "@/data/energy";
import { getLevel } from "@/data/levels";
import { useText } from "@/i18n/useText";
import { useAppSelector } from "@/store/store";
import Button from "./Button";
import Icon from "./Icon";
import Popup from "./Popup";
import Tile from "./Tile";
import Txt from "./Txt";
import { CLUE_LOOKS, colors, formatTime } from "./theme";

const STEPS = ["tutClues", "tutType", "tutEnergy"] as const;

/** Explicación en tres pasos. Sale en la primera partida y se puede repetir desde Ajustes. */
export default function Tutorial({ onClose }: { onClose: () => void }) {
  const t = useText();
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const language = useAppSelector((s) => s.language.language);
  const level = getLevel(language, 0);

  return (
    <Popup icon="help" title={t("howToPlay")} onClose={onClose}>
      <View style={styles.stage}>
        {step === 0 ? <CluesDemo clues={level.clues} /> : step === 1 ? <TypeDemo letters={level.letters} /> : <EnergyDemo />}
      </View>
      <Txt style={styles.text}>{t(STEPS[step], { c: ENERGY_COST, h: HELP_COST, n: MAX_ENERGY })}</Txt>
      <View style={styles.dots}>
        {STEPS.map((name, i) => (
          <View key={name} style={[styles.dot, i === step && styles.dotOn]} />
        ))}
      </View>
      <Button big label={t(last ? "gotIt" : "next")} onPress={() => (last ? onClose() : setStep(step + 1))} />
    </Popup>
  );
}

function CluesDemo({ clues }: { clues: readonly string[] }) {
  return (
    <View style={styles.clues}>
      {/* Mismo orden que en el juego: azul y amarilla arriba, morada y verde abajo. */}
      {[0, 1, 3, 2].map((i) => (
        <Tile key={i} size={116} height={62} look={CLUE_LOOKS[i]}>
          <Txt style={[styles.clueText, { color: CLUE_LOOKS[i].ink }]} numberOfLines={2} adjustsFontSizeToFit>
            {clues[i]}
          </Txt>
        </Tile>
      ))}
    </View>
  );
}

/** Las letras de la primera palabra se van escribiendo una a una. */
function TypeDemo({ letters }: { letters: string[] }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setShown((n) => (n >= letters.length + 2 ? 0 : n + 1)), 650);
    return () => clearInterval(timer);
  }, [letters.length]);
  const done = shown >= letters.length;
  const side = Math.min(36, Math.floor(270 / letters.length) - 6);

  return (
    <View style={styles.typeDemo}>
      <View style={styles.row}>
        {letters.map((letter, i) =>
          i < shown ? (
            <Tile key={i} size={side} look={done ? "green" : "blank"} letter={letter} />
          ) : (
            <View key={i} style={[styles.slot, { width: side, height: side }, i === shown && styles.slotOn]} />
          )
        )}
      </View>
      <View style={styles.row}>
        {[...letters].reverse().map((letter, i) =>
          letters.length - 1 - i < shown ? (
            <View key={i} style={[styles.hole, { width: side, height: side }]} />
          ) : (
            <Tile key={i} size={side} letter={letter} />
          )
        )}
      </View>
    </View>
  );
}

function EnergyDemo() {
  return (
    <View style={styles.energyDemo}>
      <View style={styles.energyRow}>
        <Tile size={48} look="blue">
          <Icon name="timer" size={26} color="#fff" />
        </Tile>
        <Txt style={styles.value}>{formatTime(60)}</Txt>
      </View>
      <View style={styles.energyRow}>
        <Tile size={48} look="gold">
          <Icon name="bolt" size={26} color={colors.navy} />
        </Tile>
        <Txt style={styles.value}>{MAX_ENERGY}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: 180, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: colors.tray },
  clues: { width: 250, flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  clueText: { fontSize: 14, fontWeight: "900", textAlign: "center", paddingHorizontal: 6 },
  typeDemo: { alignItems: "center", gap: 18 },
  row: { flexDirection: "row", gap: 6 },
  slot: { borderRadius: 9, borderWidth: 2, borderColor: "#ffffff33", backgroundColor: colors.hole },
  slotOn: { borderColor: colors.gold },
  hole: { borderRadius: 9, backgroundColor: colors.hole },
  energyDemo: { gap: 14 },
  energyRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  value: { color: colors.text, fontSize: 30, fontWeight: "900", fontVariant: ["tabular-nums"] },
  text: { minHeight: 66, color: colors.muted, fontSize: 15, lineHeight: 22, fontWeight: "700", textAlign: "center" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#ffffff40" },
  dotOn: { width: 22, backgroundColor: colors.gold },
});
