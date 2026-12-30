import { useEffect, useRef, useState } from "react";
import { Animated as RNAnimated, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";

import { AD_REWARD, ENERGY_COST, HELP_COST, helpPrice, MAX_ENERGY, MAX_HELP_COST } from "@/data/energy";
import { BLIND_BONUS, HIDDEN_FROM, REVEAL_COSTS } from "@/data/hidden";
import { getFillers, getLevel } from "@/data/levels";
import {
  actStep, enterStep, isFull, nextKey, sceneAt, TUTORIAL_STEPS, tutorialKeys, type TutorialStep,
} from "@/data/tutorial";
import type { TextKey } from "@/i18n/texts";
import { useScreen } from "@/hooks/useScreen";
import { useText } from "@/i18n/useText";
import { playEffect } from "@/services/sound";
import { useAppSelector } from "@/store/store";
import Button from "./Button";
import GameActions, { type ActionName } from "./GameActions";
import GameKeyboard from "./GameKeyboard";
import Icon from "./Icon";
import LevelCard from "./LevelCard";
import Popup from "./Popup";
import ShareCard, { RIDDLE_HEIGHT, SHARE_WIDTH } from "./ShareCard";
import TimeBar from "./TimeBar";
import Txt from "./Txt";
import WordInputBox from "./WordInputBox";
import { colors } from "./theme";

const TEXTS: Record<TutorialStep, TextKey> = {
  clues: "tutClues", hidden: "tutHidden", type: "tutType", erase: "tutErase", hint: "tutHint", discard: "tutDiscard", time: "tutTime",
  share: "tutShare", finish: "tutFinish", done: "tutEnergy",
};
/** El botón de la partida que enseña cada paso. */
const ACTIONS: Partial<Record<TutorialStep, ActionName>> = { erase: "clear", hint: "hint", discard: "hint", time: "time", share: "share" };
const SOUNDS = { hidden: "action", type: "key", erase: "clear", hint: "action", discard: "action", time: "action", share: "action", finish: "key" } as const;
/** Lo que se deja ver el efecto de cada toque antes de pasar al siguiente paso. */
const PAUSE = 1300;
const SHARE_PAUSE = 2600;
const SHARE_SCALE = 0.5;

const mix = (list: string[]) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

/**
 * Cómo jugar: una partida simulada con las piezas de verdad. En cada paso brilla lo que hay que tocar y, al tocarlo, hace lo
 * mismo que en el juego, con sus precios. Sale en la primera partida y se puede repetir desde Ajustes. No gasta energía real.
 */
export default function Tutorial({ onClose }: { onClose: () => void }) {
  const t = useText();
  const { width: windowWidth, height } = useScreen();
  const language = useAppSelector((s) => s.language.language);
  const level = getLevel(language, 0);
  const { letters } = level;
  const [letterKeys] = useState(() => tutorialKeys(letters, getFillers(language), mix));
  const [index, setIndex] = useState(0);
  const [scene, setScene] = useState(() => sceneAt(0, letters, letterKeys));
  /** Ya tocó lo que brillaba: se ve el efecto y luego sigue solo. */
  const [resting, setResting] = useState(false);
  /** Al saltar con los puntos, el tablero y el teclado se reparten de nuevo. */
  const [round, setRound] = useState(0);
  const [still] = useState(() => new RNAnimated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const step = TUTORIAL_STEPS[index];
  const typing = step === "type" || step === "finish";

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  // El reloj corre como en la partida, pero aquí nunca llega a cero.
  useEffect(() => {
    if (step === "done") return;
    const tick = setInterval(() => setScene((s) => ({ ...s, timeLeft: s.timeLeft > (step === "time" ? 3 : 20) ? s.timeLeft - 1 : s.timeLeft })), 1000);
    return () => clearInterval(tick);
  }, [step]);

  const jump = (to: number) => {
    stop();
    setResting(false);
    setIndex(to);
    setRound(round + 1);
    setScene(sceneAt(to, letters, letterKeys));
  };

  const advance = () => {
    setResting(false);
    setIndex(index + 1);
    setScene((s) => enterStep(s, TUTORIAL_STEPS[index + 1]));
    if (TUTORIAL_STEPS[index + 1] === "done") playEffect("win");
  };

  const act = () => {
    if (resting) return;
    if (step === "clues") return advance();
    if (step === "done") return onClose();
    playEffect(SOUNDS[step]);
    const next = actStep(scene, step, letters);
    setScene(next);
    if (step === "finish" && !isFull(next)) return;
    setResting(true);
    timer.current = setTimeout(advance, step === "share" ? SHARE_PAUSE : PAUSE);
  };

  // El ancho útil de la ventana: sus márgenes, su borde y los de la bandeja.
  const inner = Math.min(windowWidth - 40, 390) - 36 - 5 - 16;
  const short = height < 830;
  const tiny = height < 700;
  // La cuadrícula se lleva el alto que sobra y no se estira a lo ancho: las tarjetas quedan casi cuadradas, como en la partida.
  const gridHeight = tiny ? Math.max(118, height - 516) : short ? Math.min(height - 540, 220) : Math.min(height - 638, 260);
  const gridWidth = Math.min(inner, Math.max(230, gridHeight * 1.18));
  const glowKey = typing && !resting ? nextKey(scene, letters) : -1;
  const perRow = scene.keys.length > 16 ? 8 : Math.ceil(scene.keys.length / 2);
  const rows = Array.from({ length: Math.ceil(scene.keys.length / perRow) }, (_, r) => scene.keys.slice(r * perRow, (r + 1) * perRow));
  const talking = step === "clues" || step === "done";
  const params = {
    r: REVEAL_COSTS[0], b: BLIND_BONUS, l: HIDDEN_FROM, c: ENERGY_COST, h: HELP_COST, m: MAX_HELP_COST, n: MAX_ENERGY, a: AD_REWARD,
    hint: t("hint"), time: t("moreTime"), clear: t("clear"), share: t("shareShort"),
  };

  return (
    <Popup icon="help" title={t("howToPlay")} compact={short} onClose={onClose}>
      <View style={[styles.coach, short && styles.shortCoach]} accessibilityLiveRegion="polite">
        <Animated.View key={step} entering={FadeIn.duration(220)}>
          <Txt style={[styles.text, short && styles.shortText, tiny && styles.tinyText]}>{t(TEXTS[step], params)}</Txt>
        </Animated.View>
      </View>

      <View style={[styles.stage, tiny && styles.tinyStage]}>
        <View style={styles.top}>
          <View style={styles.clock}>
            <TimeBar timeLeft={scene.timeLeft} totalTime={scene.totalTime} />
          </View>
          <View style={styles.energy}>
            <Icon name="bolt" size={16} color={colors.gold} />
            <Animated.View key={scene.energy} entering={ZoomIn.duration(240)}>
              <Txt allowFontScaling={false} style={styles.energyText}>{scene.energy}</Txt>
            </Animated.View>
          </View>
        </View>
        <LevelCard
          number={round * 2 + (index > 0 ? 1 : 0)}
          clues={level.clues}
          completed={false}
          hidden={scene.hidden}
          onReveal={step === "hidden" ? act : undefined}
          revealPrice={REVEAL_COSTS[0]}
          glow={step === "hidden" && !resting ? scene.hidden[0] : undefined}
          width={gridWidth}
          height={gridHeight}
        />
        <WordInputBox
          letters={scene.boxes}
          locked={scene.locked}
          selectedIndex={scene.boxes.indexOf("")}
          validationState={isFull(scene) ? "correct" : "idle"}
          width={inner}
          maxSide={tiny ? 28 : short ? 32 : 38}
          disabled={!typing}
          onPressBox={() => {}}
          shakeAnim={still}
        />
        <GameActions
          hintCost={helpPrice(scene.hints)}
          timeCost={helpPrice(scene.times)}
          hintDisabled={false}
          only={(!resting && ACTIONS[step]) || null}
          onClear={act}
          onHint={act}
          onAddTime={act}
          onShare={act}
        />
        <View style={styles.bottom}>
          <View style={talking && styles.behind} pointerEvents={talking ? "none" : "auto"}>
            <GameKeyboard
              key={round}
              rows={rows}
              width={inner}
              maxKeyHeight={tiny ? 28 : short ? 32 : 38}
              disabled={!typing || resting}
              glow={glowKey}
              onPressKey={(row, col) => {
                if (row * perRow + col === glowKey || scene.keys[row * perRow + col].letter === scene.keys[glowKey]?.letter) act();
              }}
            />
          </View>
          {/* Donde solo hay que leer, el botón ocupa el sitio del teclado: la ventana no cambia de tamaño entre pasos. */}
          {talking && (
            <Animated.View entering={FadeIn.duration(220)} style={styles.go}>
              <Button label={t(step === "done" ? "gotIt" : "tutTry")} onPress={act} />
            </Animated.View>
          )}
        </View>
        {step === "share" && resting && (
          <Animated.View entering={ZoomIn.duration(320)} exiting={FadeOut.duration(180)} style={styles.shareLayer} pointerEvents="none">
            <View style={styles.photo}>
              <View style={styles.photoInner}>
                <ShareCard content={{ kind: "level", level: 1, clues: level.clues, letters: letters.length }} onReady={() => {}} />
              </View>
            </View>
          </Animated.View>
        )}
      </View>

      <View style={styles.dots}>
        {TUTORIAL_STEPS.map((name, i) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`${i + 1} / ${TUTORIAL_STEPS.length}`}
            accessibilityState={{ selected: i === index }}
            hitSlop={{ top: 12, bottom: 12, left: 3, right: 3 }}
            onPress={() => jump(i)}
          >
            <View style={[styles.dot, i < index && styles.dotDone, i === index && styles.dotOn]} />
          </Pressable>
        ))}
      </View>
    </Popup>
  );
}

const styles = StyleSheet.create({
  coach: { minHeight: 80, justifyContent: "center", marginTop: -4 },
  text: { color: colors.text, fontSize: 14.5, lineHeight: 20, fontWeight: "700", textAlign: "center" },
  shortText: { fontSize: 13.5, lineHeight: 18 },
  shortCoach: { minHeight: 64, marginTop: 0 },
  tinyText: { fontSize: 12.5, lineHeight: 16 },
  tinyStage: { gap: 6, padding: 6, paddingBottom: 7 },
  stage: { alignItems: "center", gap: 9, padding: 8, paddingBottom: 10, borderRadius: 24, backgroundColor: colors.tray },
  top: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 8 },
  clock: { flex: 1 },
  energy: {
    height: 36, minWidth: 62, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 10,
    borderRadius: 18, backgroundColor: colors.navy,
  },
  energyText: { color: "#fff", fontSize: 16, lineHeight: 20, fontWeight: "900", fontVariant: ["tabular-nums"] },
  shareLayer: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 9, alignItems: "center", justifyContent: "center" },
  photo: {
    width: SHARE_WIDTH * SHARE_SCALE + 8, height: RIDDLE_HEIGHT * SHARE_SCALE + 8, borderRadius: 16, borderWidth: 4, borderColor: "#fff",
    overflow: "hidden", transform: [{ rotate: "-4deg" }], backgroundColor: "#fff",
  },
  // La tarjeta de verdad, a la mitad: se encoge desde el centro, así que hay que devolverla a la esquina.
  photoInner: {
    position: "absolute", left: (-SHARE_WIDTH * (1 - SHARE_SCALE)) / 2, top: (-RIDDLE_HEIGHT * (1 - SHARE_SCALE)) / 2, width: SHARE_WIDTH,
    height: RIDDLE_HEIGHT, transform: [{ scale: SHARE_SCALE }],
  },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#ffffff40" },
  dotDone: { backgroundColor: "#ffffffa6" },
  dotOn: { width: 22, backgroundColor: colors.gold },
  bottom: { alignSelf: "stretch" },
  behind: { opacity: 0 },
  go: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, justifyContent: "center" },
});
