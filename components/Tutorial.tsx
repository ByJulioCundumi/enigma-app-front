import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { ENERGY_COST, MAX_ENERGY } from "@/data/energy";
import { getLevel } from "@/data/levels";
import { useText } from "@/i18n/useText";
import { useAppSelector } from "@/store/store";
import Button from "./Button";
import Icon from "./Icon";
import Popup from "./Popup";
import { colors, formatTime } from "./theme";

const STEPS = ["tutClues", "tutType", "tutEnergy"] as const;
const CLUE_COLORS = [
  ["#84d4ff", "#3dc2ff"],
  ["#ffec8e", "#ffd54f"],
  ["#92ffb6", "#59e78f"],
  ["#d0a7ff", "#b388ff"],
] as const;

/** Explicación en tres pasos. Sale en la primera partida y se puede repetir desde Ajustes. */
export default function Tutorial({ onClose }: { onClose: () => void }) {
  const t = useText();
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const language = useAppSelector((s) => s.language.language);
  const level = getLevel(language, 0);

  return (
    <Popup title={t("howToPlay")} onClose={onClose}>
      <View style={styles.stage}>
        {step === 0 ? <CluesDemo clues={level.clues} /> : step === 1 ? <TypeDemo letters={level.letters} /> : <EnergyDemo />}
      </View>
      <Text style={styles.text}>{t(STEPS[step], { c: ENERGY_COST, n: MAX_ENERGY })}</Text>
      <View style={styles.dots}>
        {STEPS.map((name, i) => (
          <View key={name} style={[styles.dot, i === step && styles.dotOn]} />
        ))}
      </View>
      <Button shine label={t(last ? "gotIt" : "next")} onPress={() => (last ? onClose() : setStep(step + 1))} />
    </Popup>
  );
}

function CluesDemo({ clues }: { clues: readonly string[] }) {
  return (
    <View style={styles.clues}>
      {/* Mismo orden que en el juego: azul y amarilla arriba, morada y verde abajo. */}
      {[0, 1, 3, 2].map((i) => (
        <LinearGradient key={i} colors={CLUE_COLORS[i]} style={styles.clue}>
          <Text style={styles.clueText} numberOfLines={2}>
            {clues[i]}
          </Text>
        </LinearGradient>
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

  return (
    <View style={styles.typeDemo}>
      <View style={styles.boxes}>
        {letters.map((letter, i) => (
          <View key={i} style={[styles.box, i === shown && styles.boxSelected, done && styles.boxCorrect]}>
            <Text style={styles.boxText}>{i < shown ? letter : ""}</Text>
          </View>
        ))}
      </View>
      <View style={styles.keys}>
        {[...letters].reverse().map((letter, i) => (
          <View key={i} style={[styles.key, letters.length - 1 - i < shown && styles.keyUsed]}>
            <Text style={styles.keyText}>{letter}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function EnergyDemo() {
  return (
    <View style={styles.energyDemo}>
      <View style={styles.row}>
        <Icon name="timer" size={34} color={colors.green} />
        <Text style={styles.value}>{formatTime(60)}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.bolt}>
          <Icon name="bolt" size={16} color="#fff" />
        </View>
        <Text style={styles.value}>{MAX_ENERGY}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: 170, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: colors.panel },
  clues: { width: 250, flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  clue: {
    width: 116, height: 62, borderRadius: 12, alignItems: "center", justifyContent: "center", padding: 6,
    borderWidth: 2, borderColor: "rgba(255,255,255,0.85)",
  },
  clueText: {
    color: "#fff", fontSize: 14, fontWeight: "900", textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.2)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
  },
  typeDemo: { alignItems: "center", gap: 18 },
  boxes: { flexDirection: "row", gap: 6 },
  box: {
    width: 32, height: 35, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "#2a374d",
    borderWidth: 2, borderColor: "transparent",
  },
  boxSelected: { borderBottomColor: "#a5a5a585" },
  boxCorrect: { borderColor: "#22c55e94", backgroundColor: "#22c55e22" },
  boxText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  keys: { flexDirection: "row", gap: 6 },
  key: {
    width: 30, height: 36, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.line,
    borderWidth: 1, borderColor: "#ffffff1a",
  },
  keyUsed: { opacity: 0.25 },
  keyText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  energyDemo: { gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  bolt: {
    width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.energy,
  },
  value: { color: "#fff", fontSize: 30, fontWeight: "900" },
  text: { minHeight: 66, color: "#e2e8f0", fontSize: 15, lineHeight: 22, textAlign: "center" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { width: 22, backgroundColor: colors.teal },
});
