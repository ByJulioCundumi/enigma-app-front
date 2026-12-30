import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { AppState } from "react-native";

import { createMusic } from "./music";
import { createTicking } from "./ticking";

const EFFECTS = {
  wind: require("@/assets/sounds/soundWind.mp3"),
  key: require("@/assets/sounds/soundClick2.mp3"),
  remove: require("@/assets/sounds/soundClick5.mp3"),
  clear: require("@/assets/sounds/soundClick6.mp3"),
  action: require("@/assets/sounds/soundDistorted.mp3"),
  error: require("@/assets/sounds/soundError2.mp3"),
  fail: require("@/assets/sounds/soundError3.mp3"),
  win: require("@/assets/sounds/soundLevelUp.mp3"),
  star1: require("@/assets/sounds/star1.mp3"),
  star2: require("@/assets/sounds/star2.mp3"),
  star3: require("@/assets/sounds/star3.mp3"),
  fanfare: require("@/assets/sounds/fanfare.mp3"),
  garyRead: require("@/assets/sounds/garyRead.mp3"),
  garyTalk: require("@/assets/sounds/garyTalk.mp3"),
  garyCheer: require("@/assets/sounds/garyCheer.mp3"),
  garySad: require("@/assets/sounds/garySad.mp3"),
  garyPanic: require("@/assets/sounds/garyPanic.mp3"),
  garyHello: require("@/assets/sounds/garyHello.mp3"),
  garyLaugh: require("@/assets/sounds/garyLaugh.mp3"),
  garyWow: require("@/assets/sounds/garyWow.mp3"),
  garyAngry: require("@/assets/sounds/garyAngry.mp3"),
  garyDizzy: require("@/assets/sounds/garyDizzy.mp3"),
  garySing: require("@/assets/sounds/garySing.mp3"),
  garyYawn: require("@/assets/sounds/garyYawn.mp3"),
  garyWhisper: require("@/assets/sounds/garyWhisper.mp3"),
  garyUp: require("@/assets/sounds/garyUp.mp3"),
  garyDown: require("@/assets/sounds/garyDown.mp3"),
  garyToss: require("@/assets/sounds/garyToss.mp3"),
  garySling: require("@/assets/sounds/garySling.mp3"),
  garyWhack: require("@/assets/sounds/garyWhack.mp3"),
  garyTug: require("@/assets/sounds/garyTug.mp3"),
  garyPop: require("@/assets/sounds/garyPop.mp3"),
  garyBoing: require("@/assets/sounds/garyBoing.mp3"),
  garySnap: require("@/assets/sounds/garySnap.mp3"),
  garyPoke: require("@/assets/sounds/garyPoke.mp3"),
};
/** La melodía de los videos del juego (scripts/marca/melodia.py): entera en el inicio, muy baja y sin batería jugando, y su parte
 * alegre al superar un nivel. */
const TRACKS = {
  home: require("@/assets/sounds/musicHome.mp3"),
  game: require("@/assets/sounds/musicGame.mp3"),
  win: require("@/assets/sounds/musicWin.mp3"),
};
/** El tic tac del reloj de la partida (scripts/marca/tictac.py): el bucle tranquilo y la pista final, que acelera. */
const TICKS = {
  loop: require("@/assets/sounds/tick.wav"),
  run: require("@/assets/sounds/tickRun.mp3"),
};

export type Effect = keyof typeof EFFECTS;
type Track = keyof typeof TRACKS;

/**
 * Un solo reproductor por sonido para toda la app. Se guarda en `globalThis` porque al recargar
 * este archivo en desarrollo los reproductores viejos seguirían sonando debajo de los nuevos.
 */
const shared = globalThis as { enigmaPlayers?: Map<number, AudioPlayer> };
shared.enigmaPlayers?.forEach((player) => player.pause());
const players = (shared.enigmaPlayers ??= new Map());

const getPlayer = (source: number, keepAudioSessionActive = false) => {
  let player = players.get(source);
  if (!player) {
    player = createAudioPlayer(source, { keepAudioSessionActive });
    players.set(source, player);
  }
  return player;
};

const quietly = (action: () => unknown) => {
  try {
    const result = action();
    if (result instanceof Promise) result.catch((error) => console.warn("Sonido:", error));
  } catch (error) {
    console.warn("Sonido:", error);
  }
};

const music = createMusic<Track>({
  tracks: Object.keys(TRACKS) as Track[],
  fromStart: ["win"],
  // Conserva el audio entre niveles: si no, la música de otra app entraría y saldría en cada victoria.
  getPlayer: (track) => getPlayer(TRACKS[track], true),
  // Con la música del juego puesta se pausa la de otras apps; sin ella, conviven.
  claimAudio: (exclusive) =>
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: exclusive ? "doNotMix" : "mixWithOthers" }),
});

/** El tic tac va por su cuenta: suena por encima de la melodía de la partida, y del audio del teléfono se ocupa la música. */
const ticking = createTicking((track) => getPlayer(TICKS[track], true), quietly);

/** Lo que se espera entre un sonido y el siguiente al prepararlos. */
const PRELOAD_GAP_MS = 60;
/**
 * Espera a que la primera pantalla esté dibujada y prepara los sonidos de uno en uno: todos a la vez frenarían la entrada del
 * logo. Primero los de los botones; si uno hace falta antes de su turno, se prepara al tocarlo. Devuelve cómo pararlo.
 */
const preloadEffects = () => {
  const queue = [
    ...Object.values(EFFECTS).map((source) => () => getPlayer(source)),
    ...Object.values(TICKS).map((source) => () => getPlayer(source, true)),
  ];
  const next = () => {
    const load = queue.shift();
    if (!load) return;
    quietly(load);
    timer = setTimeout(next, PRELOAD_GAP_MS);
  };
  let timer = setTimeout(next, 600);
  return () => clearTimeout(timer);
};

const stopEffects = () => Object.values(EFFECTS).forEach((source) => quietly(() => players.get(source)?.pause()));

/** La app está a la vista: fuera de ella no suena ningún efecto (un temporizador podría lanzarlo). */
let onScreen = true;

const setActive = (active: boolean) => {
  onScreen = active;
  if (!active) stopEffects();
  quietly(() => music.set({ active }));
  quietly(() => ticking.set({ active }));
};

export const startSound = () => {
  // La app puede volver a montarse tras salir con «atrás»: el estado se lee otra vez.
  setActive(AppState.currentState !== "background");
  const subscription = AppState.addEventListener("change", (state) => setActive(state === "active"));
  const stopPreload = preloadEffects();
  return () => {
    stopPreload();
    subscription.remove();
    setActive(false);
  };
};

export const setMusicTrack = (track: Track | null) => quietly(() => music.set({ track }));

/** Pone el tic tac de un nivel que se acaba a la hora dada (ms), o lo quita con null. */
export const setTicking = (endsAt: number | null) => quietly(() => ticking.set({ endsAt }));

/** El interruptor de música de Ajustes: las melodías. */
export const setMusicEnabled = (enabled: boolean) => quietly(() => music.set({ enabled }));

let soundsOn = true;
/** El de sonidos: los efectos, la voz de Gary y el tic tac. */
export const setSoundsEnabled = (enabled: boolean) => {
  soundsOn = enabled;
  if (!enabled) stopEffects();
  quietly(() => ticking.set({ enabled }));
};

/** La voz de Gary: si empieza otra frase, deja la que iba diciendo. */
const VOICES: ReadonlySet<Effect> = new Set(["garyRead", "garyTalk", "garyCheer", "garySad", "garyPanic", "garyHello", "garyLaugh", "garyWow", "garyAngry", "garyDizzy", "garySing", "garyYawn", "garyWhisper"]);
let voice: AudioPlayer | null = null;

/** Corta esa voz de Gary si aún suena: dejó la frase a medias. */
export const hushVoice = (name: Effect) =>
  quietly(() => {
    if (voice && voice === players.get(EFFECTS[name])) voice.pause();
  });

export const playEffect = (name: Effect) =>
  quietly(() => {
    if (!onScreen || !soundsOn) return;
    const player = getPlayer(EFFECTS[name]);
    if (VOICES.has(name)) {
      if (voice && voice !== player) voice.pause();
      voice = player;
    }
    quietly(() => player.seekTo(0));
    player.play();
  });
