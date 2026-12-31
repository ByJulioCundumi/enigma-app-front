import { useRouter } from "expo-router";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Animated, BackHandler, StyleSheet, View, type ViewInstance } from "react-native";

import GaryRoom, { ROOM_INSET, type GaryCue } from "@/components/GaryRoom";
import GaryShot from "@/components/GaryShot";
import type { GarySide } from "@/components/GaryStage";
import GameActions from "@/components/GameActions";
import GameKeyboard, { KeyTray, TRAY_BORDER, TRAY_PADDING, type Key } from "@/components/GameKeyboard";
import LevelCard, { cardSize } from "@/components/LevelCard";
import Page from "@/components/Page";
import Ribbon from "@/components/Ribbon";
import ConfettiRain from "@/components/ConfettiRain";
import { LoseScreen, WinScreen } from "@/components/ResultScreen";
import TimeBar from "@/components/TimeBar";
import TopBar from "@/components/TopBar";
import { formatLevel, formatTime } from "@/components/theme";
import WordInputBox, { WORD_TRAY_SPACE, WordTray, type ValidationState } from "@/components/WordInputBox";
import { ENERGY_COST, helpPrice, helpStep, levelReward } from "@/data/energy";
import { BLIND_BONUS } from "@/data/hidden";
import { spareKeys } from "@/data/hints";
import { buildKeyboard, getFillers, getLevel, isGameCompleted, KEYBOARD_ROWS, levelTime } from "@/data/levels";
import { pastTime, triesOf, tryId } from "@/data/tries";
import { hintsOf, startBoard, usedIn } from "@/data/used";
import { useAppActive } from "@/hooks/useAppActive";
import { garySize, isTight } from "@/data/garyFit";
import { landsAt, type Shot, type ShotKind, type Strike } from "@/data/garyShot";
import { nextGag, type Gag } from "@/data/garyStick";
import { useScreen } from "@/hooks/useScreen";
import { useArea } from "@/hooks/useArea";
import { useShareImage } from "@/hooks/useShareImage";
import { useLevelTimer } from "@/hooks/useLevelTimer";
import { useText } from "@/i18n/useText";
import { useAdDue } from "@/hooks/useAdDue";
import { feelsLikeTalking, garyClues, garyOnWrong, gestureFor, isPhrase, WRONG_CHANCE, wrongTopic, type RoomTopic } from "@/data/gary";
import { choose, hurry, midway, onWrongWord, openings } from "@/data/garyMemory";
import { useGary } from "@/hooks/useGary";
import { useHiddenClues } from "@/hooks/useHiddenClues";
import { useProgress } from "@/hooks/useProgress";
import { feel } from "@/services/haptics";
import { playEffect, setMusicTrack, setTicking } from "@/services/sound";
import { shareWithLink } from "@/services/share";
import { countShare, loseLevel, offerReview, playInterstitial, solveLevel, spendEnergy } from "@/store/actions";
import { addEnergy, clueRevealed, helpBought, hintsKept, helpsAfterSolve, levelRemembered, levelStarted, openModal, timeKept } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";

const EXTRA_SECONDS = 60;
/** Tiempo para ver la palabra en verde y el confeti antes de la pantalla de nivel superado. */
const CELEBRATE_MS = 1500;
/** Tiempo para ver que se perdió el nivel antes del anuncio. */
const LOSE_AD_DELAY_MS = 1200;
/** Tras la celebración, un momento para ver el nivel superado antes del anuncio. */
const WIN_AD_DELAY_MS = 600;

type Status = "playing" | "solved" | "lost";
/** Una menos si usó pistas y otra si compró tiempo. */
const starsFor = (hints: boolean, time: boolean) => 3 - (hints ? 1 : 0) - (time ? 1 : 0);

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
  const t = useText();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { width, height } = useScreen();
  const appActive = useAppActive();
  const language = useAppSelector((s) => s.language.language);
  const isVip = useAppSelector((s) => s.vip.isVip);
  const modalOpen = useAppSelector((s) => s.ui.modal !== null);
  const adShowing = useAppSelector((s) => s.ui.adShowing || s.ui.houseAd !== null);
  // El avance del idioma, con su orden propio: el número de nivel sigue seguido, la palabra no.
  const { level: savedLevel, seed, base, resetAt, streak } = useProgress();
  const order = useMemo(() => ({ seed, base }), [seed, base]);
  const tutorialSeen = useAppSelector((s) => s.tutorial.seen);

  // El avance se guarda al acertar; el nivel en pantalla cambia tras la celebración.
  const [index, setIndex] = useState(() => getLevel(language, savedLevel, order).index);
  const level = getLevel(language, index, order);
  const fillers = getFillers(language);
  // Pistas que siguen boca abajo; `revealed`: cuántas ha volteado; `blind`: el nivel las tiene y no ha volteado ninguna.
  const { id: levelId, hidden, revealed, price: revealPrice, blind } = useHiddenClues(language, { seed, resetAt }, level.number);
  const visibleClues = level.clues.map((clue, i) => (hidden.includes(i) ? "?" : clue));

  const [status, setStatus] = useState<Status>("playing");
  // Las pistas ya usadas en un nivel siguen donde quedaron hasta superarlo, aunque se salga y se vuelva.
  const used = useAppSelector((s) => s.used);
  const boardFor = (i: number) => {
    const { word, letters } = getLevel(language, i, order);
    return startBoard(word, letters, usedIn(used, language, tryId({ seed, resetAt }, i)).hints, () => buildKeyboard(letters, fillers));
  };
  const [first] = useState(() => boardFor(index));
  const [boxes, setBoxes] = useState<string[]>(first.boxes);
  /** Tecla que llenó cada casilla (null si está vacía o la puso una pista). */
  const [sources, setSources] = useState<(number | null)[]>(first.sources);
  const [locked, setLocked] = useState<boolean[]>(first.locked);
  const [keys, setKeys] = useState<Key[]>(first.keys);
  const [selected, setSelected] = useState(() => Math.max(0, first.locked.indexOf(false)));
  const [validation, setValidation] = useState<ValidationState>("idle");
  const [extraTimes, setExtraTimes] = useState(0);
  const [changing, setChanging] = useState(false);
  /** Las de este nivel, también las de partidas anteriores: siguen puestas. */
  const [hintsUsed, setHintsUsed] = useState(first.hints);
  /** Segundos que se tardó en acertar en esta partida. */
  const [solvedIn, setSolvedIn] = useState(0);
  /** Pasó un minuto desde el último anuncio: sale en la próxima pausa (nivel superado o perdido). */
  const adDue = useAdDue();
  const [showWin, setShowWin] = useState(false);
  /** Los niveles que llevaba seguidos al perder: al apuntarlo vuelven a cero. */
  const [lostRun, setLostRun] = useState(0);
  const [shake] = useState(() => new Animated.Value(0));
  const keyboardRows = useMemo(() => toRows(keys), [keys]);

  const playing = status === "playing";
  // El reloj no se detiene nunca: solo espera, la primera vez, a que se cierre el tutorial.
  const timer = useLevelTimer(
    { endsAt: null, total: levelTime(level.letters.length) },
    playing,
    () => {
      setStatus("lost");
      setLostRun(streak);
      dispatch(loseLevel());
      // Si el tiempo se acabó mientras estaba en otra app, el golpe lo verá al volver, sin vibrarle fuera del juego.
      if (!appActive) return;
      playEffect("fail");
      feel("lost");
    }
  );
  const started = timer.clock.endsAt !== null;
  const { endsAt } = timer.clock;
  // El VIP ve los mismos precios que todos, para que la partida se vea igual, pero spendEnergy no le descuenta nada.
  const cost = ENERGY_COST;
  // Cada ayuda duplica su precio con cada uso y se queda en el que alcanzó, también al reintentar o en otro nivel; solo
  // vuelve a 5 tras superar 3 niveles seguidos sin usarla.
  const helps = useAppSelector((s) => s.helps);
  const hintStep = helpStep(helps.hint);
  const timeStep = helpStep(helps.time);
  const hintPrice = helpPrice(hintStep);
  const timePrice = helpPrice(timeStep);

  // Gary, el de los videos: comenta la partida desde detrás de las casillas.
  const garyOn = useAppSelector((s) => s.prefs.gary);
  const gary = useGary(index, order);
  const [cue, setCue] = useState<GaryCue | null>(null);
  // En pantallas bajas, una sola: un globo de dos renglones taparía las pistas.
  const garyOnClue = () => gary.about(garyClues(level.clues, hidden, height >= 700));
  const garyDoes = (what: Pick<GaryCue, "mood" | "line" | "patient">) => setCue((last) => ({ id: (last?.id ?? 0) + 1, ...what }));
  /** Las pistas que lanza o dispara; la última es la de ahora. Con `side` null no puede, y la pista se pone sola, como sin él. */
  const [shots, setShots] = useState<(Shot & { side: GarySide })[]>([]);
  const [garySide, setGarySide] = useState<GarySide | null>(null);
  const lastShot = useRef(0);
  const lastGag = useRef<Gag | null>(null);
  const shot = shots.at(-1) ?? null;
  const strikes = useMemo(() => shots.flatMap(({ id, at, gag }): Strike[] => (gag ? [{ id, at, wait: landsAt("whack", gag), strong: gag !== "miss" }] : [])), [shots]);
  const edge = useRef<ViewInstance | null>(null);
  const boxViews = useRef(new Map<number, ViewInstance | null>());
  const keyViews = useRef(new Map<number, ViewInstance | null>());
  const clueViews = useRef(new Map<number, ViewInstance | null>());
  /** Le pide a Gary que lance la pista; dice lo que tardará en llegar, o nada si esta vez no la lanza él. */
  const garyThrows = (kind: ShotKind, at: number, letter?: string) => {
    if (!garySide) {
      setShots([]);
      return undefined;
    }
    const id = ++lastShot.current;
    const gag = kind === "whack" ? nextGag(lastGag.current, Math.random()) : undefined;
    if (gag) lastGag.current = gag;
    setShots((all) => [...all.slice(-3), { id, kind, letter, at, gag, side: garySide }]);
    return landsAt(kind, gag);
  };
  /** Reacciona a algo de la partida con un gesto; de vez en cuando, además lo comenta. */
  const garyReacts = (topic: "hint" | "time" | "reveal") => garyDoes(feelsLikeTalking() ? gary.say({ topic }) : { mood: gestureFor(topic) });
  /** Tras una pista. Si la puso él (`took`: lo que tardó), ese ya es su gesto: a veces, después, lo comenta. */
  const garyFollows = (topic: "hint" | "reveal", took?: number) => {
    if (!took) garyReacts(topic);
    else if (feelsLikeTalking()) garyDoes({ ...gary.say({ topic }), patient: true });
  };
  /** Las palabras equivocadas de este nivel. */
  const fails = useRef<string[]>([]);
  /** Ante un fallo: un gesto casi siempre; a veces lo comenta (la palabra que escribió, o sin más), se burla con cariño o, si van muchos, anima. */
  const garyOnFail = (word: string) => {
    const before = fails.current;
    fails.current = [...before, word];
    const count = fails.current.length;
    garyDoes(feelsLikeTalking(WRONG_CHANCE) ? gary.say(choose(onWrongWord(word, before), () => wrongTopic(count), 0.6)) : { mood: garyOnWrong(count) });
  };
  /** Le toca hablar: de cómo es este nivel y cómo va, si hay algo que contar. */
  const garyTalks = (topic: RoomTopic) => {
    if (topic === "read") return garyDoes(garyOnClue());
    const left = midway(boxes.filter((l) => l === "").length, boxes.length);
    const subjects = {
      start: () => openings(gary.diary, language, level.letters.length, tries),
      playing: () => left,
      stuck: () => left,
      team: () => [...left, ...hurry(timer.left)],
      guess: () => [],
    }[topic]();
    garyDoes(gary.say(choose(subjects, () => topic, topic === "stuck" ? 0.3 : 0.7)));
  };

  /* ---------- Ciclo de vida ---------- */

  // Lo que duran las partidas que no ganó: se apunta al perder y al salir, y también al dejar la app, por si no vuelve.
  const past = useAppSelector((s) => pastTime(s.tries, language, levelId));
  const saveTime = (left = timer.left) => dispatch(timeKept({ language, id: levelId, seconds: Math.max(0, timer.clock.total - left) }));
  const onPause = useEffectEvent(() => {
    if (status === "lost") saveTime(0);
    else if (playing) saveTime();
  });
  useEffect(() => {
    if (!appActive || status === "lost") onPause();
  }, [appActive, status]);

  // Una sola salida: con dos toques seguidos (o el botón y «atrás» a la vez) se navegaría dos veces.
  const leaving = useRef(false);
  // Salir cierra el nivel: el reloj acaba aquí y «Jugar» empieza otra partida.
  const goHome = () => {
    if (changing || leaving.current) return;
    leaving.current = true;
    if (playing) saveTime();
    playEffect("wind");
    router.replace("/");
  };
  const onBack = useEffectEvent(goHome);
  /** Vuelve al inicio porque aquí no hay nivel que jugar. */
  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    router.replace("/");
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  // Jugando, la melodía va muy baja: el protagonista es el tic tac. Calla al acabar el nivel, vuelve alegre en la pantalla de
  // nivel superado tras la fanfarria (useCelebration) y nunca suena con un anuncio a la vista.
  const [winMusic, setWinMusic] = useState(false);
  const track = adShowing ? null : playing ? "game" : winMusic ? "win" : null;
  useEffect(() => setMusicTrack(track), [track]);
  /** En esta pausa ya salió un anuncio: no se le pide nada más. */
  const adSeen = useRef(false);
  /** Google Play está sacando su ventana de reseña: los botones esperan, para que no caiga sobre el nivel siguiente. */
  const [reviewing, setReviewing] = useState(false);
  /** Acabó la celebración. Si ya va de vuelta al inicio, allí suena su melodía. */
  const startWinMusic = () => {
    if (leaving.current) return;
    setWinMusic(true);
    if (adSeen.current || adWaiting || !appActive) return;
    setReviewing(true);
    dispatch(offerReview(stars)).finally(() => setReviewing(false));
  };

  // Tic tac mientras corre el tiempo, cada vez más rápido, también con una ventana abierta; con un anuncio a la vista calla.
  useEffect(() => {
    setTicking(playing && !adShowing ? endsAt : null);
    return () => setTicking(null);
  }, [playing, endsAt, adShowing]);

  // El anuncio que toca solo sale en una pausa: la pantalla de nivel superado o la de perdido, nunca con el reloj en
  // marcha. Espera a que se vea el resultado y a que no haya una ventana, otro anuncio o el menú de compartir encima.
  const adWaiting = !isVip && adDue && !playing;
  const showAd = adWaiting && tutorialSeen && appActive && !modalOpen && !adShowing;
  const adDelay = status === "lost" ? LOSE_AD_DELAY_MS : CELEBRATE_MS + WIN_AD_DELAY_MS;
  useEffect(() => {
    if (!showAd) return;
    // playInterstitial reinicia el minuto para el siguiente.
    const timeout = setTimeout(() => {
      adSeen.current = true;
      dispatch(playInterstitial());
    }, adDelay);
    return () => clearTimeout(timeout);
  }, [showAd, adDelay, dispatch]);

  useEffect(() => {
    if (!tutorialSeen) dispatch(openModal("tutorial"));
  }, [tutorialSeen, dispatch]);

  // Cuántas partidas lleva en este nivel: cuenta cada «Jugar» y cada «Reintentar», también si sale a mitad.
  const tries = useAppSelector((s) => triesOf(s.tries, language, tryId({ seed, resetAt }, index)));
  const countStart = (i: number) => dispatch(levelStarted({ language, id: tryId({ seed, resetAt }, i) }));
  const onEnter = useEffectEvent(() => void countStart(index));
  useEffect(() => onEnter(), []);

  // Primer nivel: el tiempo empieza al cerrar el tutorial. En los demás, al entrar.
  const startClock = useEffectEvent(() => {
    if (!started) timer.start(timer.clock.total);
  });
  useEffect(() => {
    if (tutorialSeen) startClock();
  }, [tutorialSeen]);

  /** Deja el nivel `i` listo para jugar; con `keepClock`, sin devolver el tiempo ni las ayudas gastadas. */
  const setup = (i: number, keepClock = false) => {
    const next = getLevel(language, i, order);
    countStart(i);
    // Lo que Gary decía era del nivel anterior, o de otro idioma.
    setCue((last) => last && { ...last, stale: true });
    setShots([]);
    fails.current = [];
    const board = boardFor(i);
    setBoxes(board.boxes);
    setSources(board.sources);
    setLocked(board.locked);
    setKeys(board.keys);
    setSelected(Math.max(0, board.locked.indexOf(false)));
    setValidation("idle");
    if (keepClock) return setHintsUsed(Math.max(hintsUsed, board.hints));
    setExtraTimes(0);
    setHintsUsed(board.hints);
    setShowWin(false);
    setWinMusic(false);
    adSeen.current = false;
    timer.start(levelTime(next.letters.length));
    setStatus("playing");
  };

  // Si cambia el idioma, toca el nivel por el que iba en ese idioma (cada uno lleva su avance) y el reloj sigue.
  const firstLanguage = useRef(language);
  useEffect(() => {
    if (firstLanguage.current === language) return;
    firstLanguage.current = language;
    // Ese idioma ya está completado: en el inicio puede volver a empezarlo.
    if (isGameCompleted(language, savedLevel)) return leave();
    const next = getLevel(language, savedLevel, order).index;
    setIndex(next);
    setup(next, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // El progreso empezó de cero (borrado, vuelta a jugar u otra partida de la nube): este nivel ya no es el que toca.
  const [startedWith] = useState({ language, resetAt });
  useEffect(() => {
    if (startedWith.language === language && startedWith.resetAt !== resetAt) leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetAt]);

  /* ---------- Escritura ---------- */

  const nextEmpty = (from: number, current: string[]) => {
    for (let k = 1; k <= current.length; k++) {
      const i = (from + k) % current.length;
      if (current[i] === "") return i;
    }
    return from;
  };

  // Premio por acertar: 1 de energía, 5 con VIP; y algo más si no volteó ninguna de las pistas ocultas.
  const reward = levelReward(isVip) + (blind ? BLIND_BONUS : 0);

  /** Comprueba la palabra; `byHint` si la última letra la puso una pista (hintsUsed aún no se ha actualizado). */
  const check = (current: string[], byHint = false) => {
    if (current.some((l) => l === "")) return setValidation("idle");
    if (current.join("") !== level.word) {
      playEffect("error");
      setValidation("incorrect");
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 400, useNativeDriver: true }).start(() => shake.setValue(0));
      feel("wrong");
      garyOnFail(current.join(""));
      return;
    }
    setValidation("correct");
    setStatus("solved");
    const seconds = Math.max(0, timer.clock.total - timer.left);
    setSolvedIn(seconds);
    playEffect("win");
    const helped = byHint || hintsUsed > 0;
    dispatch(levelRemembered(language, { seed, resetAt }, {
      word: isPhrase(language, index, order) ? "" : level.word, seconds: past + seconds, tries, hints: hintsUsed + (byHint ? 1 : 0) + revealed, stars: starsFor(helped, extraTimes > 0),
    }));
    dispatch(solveLevel({ index, seconds, perfect: !byHint && hintsUsed === 0 && extraTimes === 0 }));
    dispatch(helpsAfterSolve({ hint: helped, time: extraTimes > 0 }));
    dispatch(addEnergy(reward));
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
  // La pista pone una letra o descarta una que sobra, al azar. La última letra no la pone nunca: resolvería el nivel sola.
  const spares = spareKeys(keys, level.letters, boxes, sources);
  const canPlace = wrongBoxes.length > 1;
  const hintDisabled = !canPlace && spares.length === 0;

  const hint = () => {
    if (status !== "playing" || hintDisabled || !dispatch(spendEnergy(hintPrice))) return;
    dispatch(helpBought({ kind: "hint", step: hintStep }));
    playEffect("action");
    const thrown = canPlace && (spares.length === 0 || Math.random() < 0.5) ? placeHint() : removeHint();
    setHintsUsed(hintsUsed + 1);
    garyFollows("hint", thrown);
  };

  /** Lo que puso o quitó la pista se guarda: al volver a este nivel estará igual. */
  const keepHints = (nextKeys: Key[], nextLocked: boolean[], nextSources: (number | null)[]) =>
    dispatch(hintsKept({ language, id: levelId, hints: hintsOf(level.word, nextKeys, nextLocked, nextSources) }));

  /** Apaga en el teclado una letra que sobra; si estaba en una casilla, la deja vacía. */
  const removeHint = () => {
    const key = spares[Math.floor(Math.random() * spares.length)];
    const wait = garyThrows("sling", key);
    const nextKeys = keys.map((k, i) => (i === key ? { ...k, used: false, removed: true, wait } : k));
    setKeys(nextKeys);
    keepHints(nextKeys, locked, sources);
    const box = sources.indexOf(key);
    if (box === -1) return wait;
    setBoxes(boxes.map((l, i) => (i === box ? "" : l)));
    setSources(sources.map((s, i) => (i === box ? null : s)));
    setSelected(box);
    setValidation("idle");
    return wait;
  };

  /** Pone una letra correcta en una casilla al azar y la deja fija. */
  const placeHint = () => {
    const box = wrongBoxes[Math.floor(Math.random() * wrongBoxes.length)];
    const letter = level.letters[box];
    const wait = garyThrows("toss", box, letter);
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
    let key = workingKeys.findIndex((k) => k.letter === letter && !k.used && !k.removed);
    if (key === -1) {
      const holder = workingBoxes.findIndex((l, i) => l === letter && level.letters[i] !== letter && workingSources[i] !== null);
      if (holder !== -1) {
        key = workingSources[holder]!;
        release(holder);
      }
    }
    if (key !== -1) workingKeys[key] = { letter, used: true, hinted: true };
    workingBoxes[box] = letter;
    workingSources[box] = key === -1 ? null : key;
    const nextLocked = [...locked];
    nextLocked[box] = true;
    setLocked(nextLocked);
    setBoxes(workingBoxes);
    setSources(workingSources);
    setKeys(workingKeys);
    setSelected(nextEmpty(box, workingBoxes));
    keepHints(workingKeys, nextLocked, workingSources);
    check(workingBoxes, true);
    return wait;
  };

  const reveal = (clue: number) => {
    if (status !== "playing" || !hidden.includes(clue) || !dispatch(spendEnergy(revealPrice))) return;
    playEffect("action");
    // La pista se voltea con el golpe de su palo.
    const struck = garyThrows("whack", clue);
    dispatch(clueRevealed({ language, id: levelId, clue }));
    garyFollows("reveal", struck);
  };

  const addTime = () => {
    // El tiempo extra no tiene límite: solo hace falta energía para pagarlo.
    if (status !== "playing" || !dispatch(spendEnergy(timePrice))) return;
    dispatch(helpBought({ kind: "time", step: timeStep }));
    playEffect("action");
    setExtraTimes(extraTimes + 1);
    timer.add(EXTRA_SECONDS);
    garyReacts("time");
  };

  /* ---------- Fin del nivel ---------- */

  const next = async () => {
    if (changing) return;
    setChanging(true);
    if (isGameCompleted(language, index + 1)) {
      router.replace("/");
      return;
    }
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
  const stars = starsFor(hintsUsed > 0, extraTimes > 0);

  /* ---------- Compartir el nivel ---------- */

  const { share, stage: shareStage } = useShareImage();

  /** Si no se puede compartir la imagen (web, sin app que la reciba…), se comparte el texto con las pistas. */
  const shareAsText = () => {
    const clues = visibleClues.slice(0, 4).map((c) => `• ${c}`).join("\n");
    return shareWithLink(t("shareLevelMessage", { n: formatLevel(level.number), c: clues }), t("shareLevel"));
  };

  /** Compartir el nivel cuenta para sus logros. */
  const levelShared = () => dispatch(countShare(level.number));

  /** La imagen del desafío: el nivel, las pistas, casillas vacías (nunca la respuesta) y el QR de Google Play. */
  const shareLevel = () =>
    share(
      { kind: "level", level: level.number, clues: visibleClues, letters: level.letters.length },
      t("shareLevel"),
      shareAsText,
      levelShared
    );

  /**
   * Lo que enseñan la pantalla de nivel superado y su imagen de compartir. El tiempo es el de todos los intentos, y entre las
   * pistas van también las ocultas que volteó (que no quitan estrella).
   */
  const result = {
    number: level.number, word: level.word, clues: level.clues, stars, seconds: past + solvedIn, hints: hintsUsed + revealed, tries, reward,
    last: isGameCompleted(language, index + 1),
  };

  /** Presumir el nivel superado: la imagen es la misma pantalla, con el QR de Google Play donde van los botones. */
  const shareWin = () =>
    share(
      { kind: "won", result },
      t("shareLevel"),
      () =>
        shareWithLink(
          t("wonMessage", { n: formatLevel(level.number), w: level.word, s: formatTime(result.seconds) }),
          t("shareLevel")
        ),
      levelShared
    );

  /** Retar con el nivel que se resistió: las pistas y las casillas vacías. La palabra no sale, el nivel se repite. */
  const shareLoss = () =>
    share({ kind: "lost", level: level.number, clues: visibleClues, letters: level.letters.length }, t("shareLevel"), shareAsText, levelShared);

  const retry = () => {
    if (!dispatch(spendEnergy())) return;
    setup(index);
  };

  /* ---------- Medidas ---------- */

  const short = height < 700;
  const { ref: cardAreaRef, area: cardArea, onLayout } = useArea();
  // Algo menor que su hueco, para que respire entre el reloj y las casillas.
  const card = cardSize(Math.min(width - 28, 500) * 0.95, cardArea.height * 0.96);
  const panel = Math.min(width - 28, 520);
  /** Ancho útil dentro de la bandeja del teclado. */
  const inner = panel - 2 * (TRAY_PADDING + TRAY_BORDER);
  // En un teléfono grande sobra aire encima de las pistas: la barra de tiempo queda a la mitad, ni pegada arriba ni lejos de ellas.
  const barDrop = isTight(height) ? 0 : Math.max(0, Math.round((cardArea.height - card.height) / 4));

  return (
    <Page
      look="home"
      overlay={
        <>
          {status === "solved" && showWin && (
            <WinScreen
              {...result}
              left={Math.max(0, timer.clock.total - solvedIn)}
              busy={changing || adWaiting || adShowing || reviewing}
              onMusic={startWinMusic}
              onNext={next}
              onShare={shareWin}
              onHome={goHome}
            />
          )}
          {/* Al formar la palabra: confeti, que termina de caer sobre la pantalla de nivel superado. */}
          {status === "solved" && <ConfettiRain key={level.number} />}
          {status === "lost" && (
            <LoseScreen
              run={lostRun}
              number={level.number}
              clues={visibleClues}
              letters={boxes}
              locked={locked}
              seconds={timer.clock.total}
              hints={hintsUsed}
              tries={tries}
              cost={cost}
              busy={adWaiting || adShowing}
              onRetry={retry}
              onShare={shareLoss}
              onHome={goHome}
            />
          )}
        </>
      }
    >
      {shareStage}
      <TopBar onBack={goHome} hideVip center={<Ribbon small label={t("levelLabel")} number={level.number} />} />
      <View style={[styles.body, { gap: short ? 8 : 12, paddingTop: short ? 8 : 12 }]}>
        {/* Baja sin mover nada más. */}
        <View style={{ transform: [{ translateY: barDrop }] }}>
          <TimeBar timeLeft={timer.left} totalTime={timer.clock.total} />
        </View>
        <View ref={cardAreaRef} style={styles.cardArea} onLayout={onLayout}>
          {cardArea.height > 0 && (
            <LevelCard
              number={level.number}
              clues={level.clues}
              // Al acertar se voltean todas: se ve qué escondían.
              hidden={status === "solved" ? undefined : hidden}
              onReveal={status === "playing" ? reveal : undefined}
              revealPrice={revealPrice}
              strikes={strikes}
              onPlace={(clue, view) => clueViews.current.set(clue, view)}
              width={card.width}
              height={card.height}
            />
          )}
        </View>
        <View ref={edge}>
          {garyOn && <GaryRoom
            shot={shot}
            onReady={setGarySide}
            size={garySize(height)}
            react={(kind) => (kind === "clue" ? garyOnClue() : gary.say({ topic: kind }))}
            typed={boxes.join("")}
            cue={cue}
            timeLeft={timer.left}
            playing={playing && started}
            covered={modalOpen || adShowing || status === "lost" || showWin}
            solved={status === "solved"}
            clock={playing && endsAt !== null ? { from: endsAt - timer.clock.total * 1000, total: timer.clock.total * 1000 } : null}
            onTalk={garyTalks}
          />}
          <WordTray state={validation}>
            <WordInputBox
              letters={boxes}
              locked={locked}
              selectedIndex={selected}
              validationState={validation}
              width={panel - WORD_TRAY_SPACE}
              maxSide={short ? 42 : 56}
              fill
              disabled={status !== "playing"}
              onPressBox={pressBox}
              onPlace={(box, view) => boxViews.current.set(box, view)}
              landing={shot?.kind === "toss" ? landsAt("toss") : undefined}
              shakeAnim={shake}
            />
          </WordTray>
        </View>
        <GameActions
          hintCost={hintPrice}
          timeCost={timePrice}
          disabled={status !== "playing"}
          hintDisabled={hintDisabled}
          onClear={clear}
          onHint={hint}
          onAddTime={addTime}
          onShare={shareLevel}
        />
        <KeyTray>
          <GameKeyboard
            rows={keyboardRows}
            width={inner}
            maxKeyHeight={short ? 42 : 54}
            disabled={status !== "playing"}
            onPressKey={pressKey}
            onPlace={(key, view) => keyViews.current.set(key, view)}
          />
        </KeyTray>
        {shots.map(({ side, ...one }) => (
          <GaryShot
            key={one.id} shot={one} side={side} gone={one.id !== shot?.id || status !== "playing"} size={garySize(height)} inset={ROOM_INSET}
            edge={() => edge.current} target={() => ({ toss: boxViews, sling: keyViews, whack: clueViews })[one.kind].current.get(one.at) ?? null}
          />
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, width: "100%", maxWidth: 520, alignSelf: "center" },
  cardArea: { flex: 1, minHeight: 160, alignItems: "center", justifyContent: "center" },
});
