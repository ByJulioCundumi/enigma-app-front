import { helpPrice, LEVEL_REWARD } from "./energy.ts";
import { REVEAL_COSTS } from "./hidden.ts";

/** Los pasos de la partida simulada. En todos menos el primero y el último hay que tocar lo que brilla. */
export const TUTORIAL_STEPS = ["clues", "hidden", "type", "erase", "hint", "discard", "time", "share", "finish", "done"] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

export type SceneKey = { letter: string; used: boolean; removed?: boolean; hinted?: boolean };
/** Todo lo que se ve en la partida simulada. */
export type Scene = {
  boxes: string[];
  locked: boolean[];
  keys: SceneKey[];
  hidden: readonly number[];
  energy: number;
  timeLeft: number;
  totalTime: number;
  hints: number;
  times: number;
};

const TIME = 60;
/** El reloj del paso de «+1 min»: en rojo, para que se entienda para qué sirve. */
const LOW_TIME = 9;

/** Las letras de la palabra y unas pocas que sobran, nunca repetidas: así solo hay una tecla buena para cada casilla. */
export const tutorialKeys = (letters: readonly string[], fillers: readonly string[], shuffle: (list: string[]) => string[]): string[] => {
  const spare = shuffle([...new Set(fillers)].filter((l) => !letters.includes(l)));
  return shuffle([...letters, ...spare.slice(0, Math.max(3, 12 - letters.length))]);
};

export const freshScene = (letters: readonly string[], keys: readonly string[]): Scene => ({
  boxes: letters.map(() => ""), locked: letters.map(() => false), keys: keys.map((letter) => ({ letter, used: false })),
  hidden: [], energy: 50, timeLeft: TIME, totalTime: TIME, hints: 0, times: 0,
});

/** La tecla que hay que tocar ahora: la de la primera casilla vacía. */
export const nextKey = (scene: Scene, letters: readonly string[]): number => {
  const box = scene.boxes.indexOf("");
  return box === -1 ? -1 : scene.keys.findIndex((k) => k.letter === letters[box] && !k.used && !k.removed);
};
export const isFull = (scene: Scene) => !scene.boxes.includes("");

const put = (scene: Scene, letters: readonly string[], box: number, hinted: boolean): Scene => {
  const key = scene.keys.findIndex((k) => k.letter === letters[box] && !k.used && !k.removed);
  return {
    ...scene,
    boxes: scene.boxes.map((l, i) => (i === box ? letters[box] : l)),
    locked: scene.locked.map((l, i) => l || (hinted && i === box)),
    keys: scene.keys.map((k, i) => (i === key ? { ...k, used: true, hinted } : k)),
  };
};

/** Cómo empieza cada paso, a partir de cómo acabó el anterior. */
export const enterStep = (scene: Scene, step: TutorialStep): Scene =>
  step === "hidden"
    ? { ...scene, hidden: [0, 2] }
    : step === "time"
      ? { ...scene, timeLeft: LOW_TIME }
      : step === "done"
        ? // Al acertar se destapan todas, como en la partida.
          { ...scene, hidden: [], energy: scene.energy + LEVEL_REWARD }
        : scene;

/** Lo que pasa al tocar lo que brilla. En «finish» cada toque escribe una letra. */
export const actStep = (scene: Scene, step: TutorialStep, letters: readonly string[]): Scene => {
  switch (step) {
    case "hidden":
      return { ...scene, hidden: scene.hidden.slice(1), energy: scene.energy - REVEAL_COSTS[0] };
    case "type":
      return put(scene, letters, 0, false);
    case "erase":
      return { ...scene, boxes: scene.boxes.map(() => ""), keys: scene.keys.map((k) => ({ ...k, used: false })) };
    case "hint":
      return { ...put(scene, letters, letters.length - 1, true), energy: scene.energy - helpPrice(0), hints: 1 };
    case "discard": {
      const spare = scene.keys.findIndex((k) => !letters.includes(k.letter));
      return {
        ...scene, keys: scene.keys.map((k, i) => (i === spare ? { ...k, removed: true } : k)), energy: scene.energy - helpPrice(1), hints: 2,
      };
    }
    case "time":
      return { ...scene, timeLeft: scene.timeLeft + TIME, totalTime: scene.totalTime + TIME, energy: scene.energy - helpPrice(0), times: 1 };
    case "finish":
      return isFull(scene) ? scene : put(scene, letters, scene.boxes.indexOf(""), false);
    default:
      return scene;
  }
};

/** La partida tal como está al empezar el paso `index`: se repite todo lo anterior. Sirve para saltar con los puntos. */
export const sceneAt = (index: number, letters: readonly string[], keys: readonly string[]): Scene => {
  let scene = freshScene(letters, keys);
  for (let i = 0; i < index; i++) {
    const step = TUTORIAL_STEPS[i];
    scene = enterStep(scene, step);
    do scene = actStep(scene, step, letters);
    while (step === "finish" && !isFull(scene));
  }
  return enterStep(scene, TUTORIAL_STEPS[index]);
};
