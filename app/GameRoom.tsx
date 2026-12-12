import { useRouter } from "expo-router";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Animated, BackHandler, StyleSheet, useWindowDimensions, Vibration, View } from "react-native";

import GameActions from "@/components/GameActions";
import GameKeyboard, { type Key } from "@/components/GameKeyboard";
import LevelCard, { cardSize, LevelBadge } from "@/components/LevelCard";
import Page from "@/components/Page";
import { LoseScreen, WinScreen } from "@/components/ResultScreen";
import TimeBar from "@/components/TimeBar";
import TopBar from "@/components/TopBar";
import WordInputBox, { type ValidationState } from "@/components/WordInputBox";
import { ENERGY_COST } from "@/data/energy";
import { buildKeyboard, getFillers, getLevel, isGameCompleted, KEYBOARD_ROWS, levelTime } from "@/data/levels";
import { useAppActive } from "@/hooks/useAppActive";
import { useArea } from "@/hooks/useArea";
import { useLevelTimer } from "@/hooks/useLevelTimer";
import { maybeShowInterstitial } from "@/services/ads";
import { playEffect, setMusicTrack } from "@/services/sound";
import { spendEnergy } from "@/store/actions";
import { levelCompleted, openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";

const EXTRA_SECONDS = 60;
const MAX_EXTRA_TIMES = 3;
/** Tiempo para ver la palabra en verde antes de la pantalla de nivel superado. */
const CELEBRATE_MS = 900;

type Status = "playing" | "solved" | "lost";

/** Reparte las teclas en filas de 8, 8 y 6 (o de 8 si la palabra es muy larga). */
const toRows = (keys: Key[]): Key[][] => {
  const sizes = keys.length <= 22 ? KEYBOARD_ROWS : Array(Math.ceil(keys.length / 8)).fill(8);
  const rows: Key[][] = [];
  let start = 0;
  for (const size of sizes) {
    rows.push(keys.slice(start, start + size));
    start += size;
  }
  return rows.filter((r) => r.length > 0);
};

export default function GameRoom() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { width, height } = useWindowDimensions();
  const appActive = useAppActive();
  const language = useAppSelector((s) => s.language.language);
  const isVip = useAppSelector((s) => s.vip.isVip);
  const modalOpen = useAppSelector((s) => s.ui.modal !== null);
  const savedLevel = useAppSelector((s) => s.progress.level);
  const tutorialSeen = useAppSelector((s) => s.tutorial.seen);

  // El avance se guarda al acertar; el nivel en pantalla cambia tras la celebración.
  const [index, setIndex] = useState(() => getLevel(language, savedLevel).index);
  const level = getLevel(language, index);
  const fillers = getFillers(language);

  const [status, setStatus] = useState<Status>("playing");
  const [boxes, setBoxes] = useState<string[]>(() => level.letters.map(() => ""));
  /** Tecla que llenó cada casilla (null si está vacía o la puso una pista). */
  const [sources, setSources] = useState<(number | null)[]>(() => level.letters.map(() => null));
  const [locked, setLocked] = useState<boolean[]>(() => level.letters.map(() => false));
  const [keys, setKeys] = useState<Key[]>(() => buildKeyboard(level.letters, fillers).map((letter) => ({ letter, used: false })));
  const [selected, setSelected] = useState(0);
  const [validation, setValidation] = useState<ValidationState>("idle");
  const [extraTimes, setExtraTimes] = useState(0);
  const [changing, setChanging] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  /** Segundos que se tardó en acertar; se muestra en la pantalla de nivel superado. */
  const [solvedIn, setSolvedIn] = useState(0);
  const [showWin, setShowWin] = useState(false);
  const [shake] = useState(() => new Animated.Value(0));
  const keyboardRows = useMemo(() => toRows(keys), [keys]);

  const baseTime = levelTime(level.letters.length);
  const timer = useLevelTimer(baseTime, status === "playing" && !modalOpen && appActive && !changing, () => {
    setStatus("lost");
    setMusicTrack(null);
    playEffect("fail");
    Vibration.vibrate(300);
  });
  const totalTime = baseTime + extraTimes * EXTRA_SECONDS;
  const cost = isVip ? "free" : ENERGY_COST;

  /* ---------- Ciclo de vida ---------- */

  const goHome = () => {
    if (changing) return;
    playEffect("wind");
    router.replace("/");
  };
  const onBack = useEffectEvent(goHome);

  useEffect(() => {
    setMusicTrack("game");
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!tutorialSeen) dispatch(openModal("tutorial"));
  }, [tutorialSeen, dispatch]);

  /** Deja el nivel `i` listo para jugar desde cero. */
  const setup = (i: number) => {
    const next = getLevel(language, i);
    setBoxes(next.letters.map(() => ""));
    setSources(next.letters.map(() => null));
    setLocked(next.letters.map(() => false));
    setKeys(buildKeyboard(next.letters, fillers).map((letter) => ({ letter, used: false })));
    setSelected(0);
    setValidation("idle");
    setExtraTimes(0);
    setHintsUsed(0);
    setShowWin(false);
    timer.reset(levelTime(next.letters.length));
    setStatus("playing");
    setMusicTrack("game");
  };

  // Si cambian el idioma desde un popup, el nivel se rehace en el idioma nuevo.
  const firstLanguage = useRef(language);
  useEffect(() => {
    if (firstLanguage.current === language) return;
    firstLanguage.current = language;
    setup(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  /* ---------- Escritura ---------- */

  const nextEmpty = (from: number, current: string[]) => {
    for (let k = 1; k <= current.length; k++) {
      const i = (from + k) % current.length;
      if (current[i] === "") return i;
    }
    return from;
  };

  const check = (current: string[]) => {
    if (current.some((l) => l === "")) return setValidation("idle");
    if (current.join("") !== level.word) {
      playEffect("error");
      setValidation("incorrect");
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 400, useNativeDriver: true }).start(() => shake.setValue(0));
      Vibration.vibrate(100);
      return;
    }
    setValidation("correct");
    setStatus("solved");
    setSolvedIn(Math.max(0, totalTime - timer.left));
    setMusicTrack(null);
    playEffect("win");
    dispatch(levelCompleted(index));
  };

  /** Escribe `letter` (de la tecla `key`, o de una pista si key es null) en la casilla `box`. */
  const place = (box: number, letter: string, key: number | null) => {
    const nextBoxes = [...boxes];
    const nextSources = [...sources];
    const nextKeys = keys.map((k) => ({ ...k }));
    const previous = nextSources[box];
    if (previous !== null) nextKeys[previous].used = false;
    if (key !== null) nextKeys[key].used = true;
    nextBoxes[box] = letter;
    nextSources[box] = key;
    setBoxes(nextBoxes);
    setSources(nextSources);
    setKeys(nextKeys);
    setSelected(nextEmpty(box, nextBoxes));
    check(nextBoxes);
  };

  const pressKey = (row: number, col: number) => {
    if (status !== "playing") return;
    const flat = keyboardRows.slice(0, row).reduce((a, r) => a + r.length, 0) + col;
    const target = locked[selected] ? nextEmpty(selected, boxes) : selected;
    if (locked[target]) return;
    playEffect("key");
    place(target, keys[flat].letter, flat);
  };

  const pressBox = (box: number) => {
    if (status !== "playing" || locked[box]) return;
    setSelected(box);
    if (boxes[box] === "") return;
    const nextBoxes = [...boxes];
    const nextSources = [...sources];
    const nextKeys = keys.map((k) => ({ ...k }));
    const source = nextSources[box];
    if (source !== null) nextKeys[source].used = false;
    nextBoxes[box] = "";
    nextSources[box] = null;
    setBoxes(nextBoxes);
    setSources(nextSources);
    setKeys(nextKeys);
    setValidation("idle");
    playEffect("remove");
  };

  const clear = () => {
    if (status !== "playing") return;
    playEffect("clear");
    // Las letras de las pistas se quedan, con sus teclas.
    const kept = new Set(sources.filter((s, i) => locked[i] && s !== null));
    setBoxes(boxes.map((l, i) => (locked[i] ? l : "")));
    setSources(sources.map((s, i) => (locked[i] ? s : null)));
    setKeys(keys.map((k, i) => ({ ...k, used: kept.has(i) })));
    setSelected(Math.max(0, locked.findIndex((l) => !l)));
    setValidation("idle");
  };

  /* ---------- Ayudas ---------- */

  const wrongBoxes = level.letters.map((l, i) => i).filter((i) => boxes[i] !== level.letters[i]);
  const hintDisabled = wrongBoxes.length <= 1;
  const timeDisabled = extraTimes >= MAX_EXTRA_TIMES;

  const hint = () => {
    if (status !== "playing" || hintDisabled || !dispatch(spendEnergy())) return;
    playEffect("action");
    const box = wrongBoxes[Math.floor(Math.random() * wrongBoxes.length)];
    const letter = level.letters[box];
    // Si todas las teclas de esa letra están usadas, alguna está en una casilla equivocada: se libera.
    const workingBoxes = [...boxes];
    const workingSources = [...sources];
    const workingKeys = keys.map((k) => ({ ...k }));
    const release = (b: number) => {
      const s = workingSources[b];
      if (s !== null) workingKeys[s].used = false;
      workingBoxes[b] = "";
      workingSources[b] = null;
    };
    release(box);
    let key = workingKeys.findIndex((k) => k.letter === letter && !k.used);
    if (key === -1) {
      const holder = workingBoxes.findIndex((l, i) => l === letter && level.letters[i] !== letter && workingSources[i] !== null);
      if (holder !== -1) {
        key = workingSources[holder]!;
        release(holder);
      }
    }
    if (key !== -1) workingKeys[key].used = true;
    workingBoxes[box] = letter;
    workingSources[box] = key === -1 ? null : key;
    const nextLocked = [...locked];
    nextLocked[box] = true;
    setLocked(nextLocked);
    setHintsUsed(hintsUsed + 1);
    setBoxes(workingBoxes);
    setSources(workingSources);
    setKeys(workingKeys);
    setSelected(nextEmpty(box, workingBoxes));
    check(workingBoxes);
  };

  const addTime = () => {
    if (status !== "playing" || timeDisabled || !dispatch(spendEnergy())) return;
    playEffect("action");
    setExtraTimes(extraTimes + 1);
    timer.add(EXTRA_SECONDS);
  };

  /* ---------- Fin del nivel ---------- */

  const next = async () => {
    if (changing) return;
    setChanging(true);
    if (isGameCompleted(language, index + 1)) {
      router.replace("/");
      return;
    }
    await maybeShowInterstitial(isVip);
    setIndex(index + 1);
    setup(index + 1);
    setChanging(false);
  };

  useEffect(() => {
    if (status !== "solved") return;
    const timeout = setTimeout(() => setShowWin(true), CELEBRATE_MS);
    return () => clearTimeout(timeout);
  }, [status]);

  // 3 estrellas sin ayudas; una menos por usar pistas y otra por pedir tiempo.
  const stars = 3 - (hintsUsed > 0 ? 1 : 0) - (extraTimes > 0 ? 1 : 0);

  const retry = () => {
    if (!dispatch(spendEnergy())) return;
    setup(index);
  };

  /* ---------- Medidas ---------- */

  const short = height < 700;
  const { ref: cardAreaRef, area: cardArea, onLayout } = useArea();
  const card = cardSize(Math.min(width - 28, 500), cardArea.height);
  /** Ancho útil dentro de los paneles. */
  const inner = Math.min(width - 28, 520) - 2 * PANEL_PADDING;

  return (
    <Page
      look="game"
      overlay={
        <>
          {status === "solved" && showWin && (
            <WinScreen
              number={level.number}
              word={level.word}
              stars={stars}
              seconds={solvedIn}
              hints={hintsUsed}
              last={isGameCompleted(language, index + 1)}
              busy={changing}
              onNext={next}
              onHome={goHome}
            />
          )}
          {status === "lost" && (
            <LoseScreen number={level.number} word={level.word} cost={cost} onRetry={retry} onHome={goHome} />
          )}
        </>
      }
    >
      <TopBar onBack={goHome} />
      <View style={[styles.body, { gap: short ? 10 : 14, paddingTop: short ? 8 : 14 }]}>
        <View ref={cardAreaRef} style={styles.cardArea} onLayout={onLayout}>
          {cardArea.height > 0 && (
            <LevelCard number={level.number} clues={level.clues} showBadge={false} width={card.width} height={card.height} />
          )}
        </View>
        <View style={[styles.panel, { gap: short ? 10 : 12 }]}>
          <View style={styles.timeRow}>
            <LevelBadge number={level.number} compact />
            <TimeBar timeLeft={timer.left} totalTime={Math.max(totalTime, timer.left)} />
          </View>
          <WordInputBox
            letters={boxes}
            selectedIndex={selected}
            validationState={validation}
            width={inner}
            disabled={status !== "playing"}
            onPressBox={pressBox}
            shakeAnim={shake}
          />
        </View>
        <View style={[styles.panel, styles.keys, { gap: short ? 10 : 14 }]}>
          <GameActions
            cost={cost}
            disabled={status !== "playing"}
            hintDisabled={hintDisabled}
            timeDisabled={timeDisabled}
            onClear={clear}
            onHint={hint}
            onAddTime={addTime}
          />
          <GameKeyboard
            rows={keyboardRows}
            width={inner}
            maxKeyHeight={short ? 40 : 50}
            disabled={status !== "playing"}
            onPressKey={pressKey}
          />
        </View>
      </View>
    </Page>
  );
}

const PANEL_PADDING = 12;

const styles = StyleSheet.create({
  body: { flex: 1, width: "100%", maxWidth: 520, alignSelf: "center" },
  cardArea: { flex: 1, minHeight: 170, alignItems: "center", justifyContent: "center" },
  panel: {
    padding: PANEL_PADDING, borderRadius: 22, backgroundColor: "#ffffff0d", borderWidth: 1, borderColor: "#ffffff12",
  },
  keys: { backgroundColor: "#0b1222cc" },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 12 },
});
