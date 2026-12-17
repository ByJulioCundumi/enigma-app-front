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
};
const TRACKS = {
  home: require("@/assets/sounds/musicHome.mp3"),
};
/** El tic tac del reloj de la partida (scripts/marca/tictac.py): el bucle tranquilo y la pista final, que acelera. */
const TICKS = {
  loop: require("@/assets/sounds/tick.wav"),
  run: require("@/assets/sounds/tickRun.mp3"),
};

type Effect = keyof typeof EFFECTS;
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
  // Conserva el audio entre niveles: si no, la música de otra app entraría y saldría en cada victoria.
  getPlayer: (track) => getPlayer(TRACKS[track], true),
  // Con la música del juego puesta se pausa la de otras apps; sin ella, conviven.
  claimAudio: (exclusive) =>
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: exclusive ? "doNotMix" : "mixWithOthers" }),
});

/** El tic tac va por su cuenta: en la partida no hay música, pero del audio del teléfono se ocupa ella. */
const ticking = createTicking((track) => getPlayer(TICKS[track], true), quietly);

const preload = () => {
  Object.values(EFFECTS).forEach((source) => quietly(() => getPlayer(source)));
  Object.values(TICKS).forEach((source) => quietly(() => getPlayer(source, true)));
};

/** Espera a que la primera pantalla esté dibujada: así el primer toque ya suena al momento. */
const preloadEffects = () => setTimeout(preload, 600);

const stopEffects = () => Object.values(EFFECTS).forEach((source) => quietly(() => players.get(source)?.pause()));

const setActive = (active: boolean) => {
  if (!active) stopEffects();
  quietly(() => music.set({ active }));
  quietly(() => ticking.set({ active }));
};

export const startSound = () => {
  // La app puede volver a montarse tras salir con «atrás»: el estado se lee otra vez.
  setActive(AppState.currentState !== "background");
  const subscription = AppState.addEventListener("change", (state) => setActive(state === "active"));
  const preload = preloadEffects();
  return () => {
    clearTimeout(preload);
    subscription.remove();
    setActive(false);
  };
};

export const setMusicTrack = (track: Track | null) => quietly(() => music.set({ track }));

/** Pone el tic tac de un nivel que se acaba a la hora dada (ms), o lo quita con null. */
export const setTicking = (endsAt: number | null) => quietly(() => ticking.set({ endsAt }));

/** El botón de música calla también el tic tac: es un sonido de fondo continuo. */
export const setMusicEnabled = (enabled: boolean) => {
  quietly(() => music.set({ enabled }));
  quietly(() => ticking.set({ enabled }));
};

export const playEffect = (name: Effect) =>
  quietly(() => {
    const player = getPlayer(EFFECTS[name]);
    quietly(() => player.seekTo(0));
    player.play();
  });
