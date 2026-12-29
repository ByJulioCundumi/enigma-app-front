import { Vibration } from "react-native";

/**
 * Lo que se siente en la mano en cada momento, cada uno distinto: se reconoce sin mirar. En los patrones van alternos el
 * silencio y la vibración, en ms, empezando por el silencio.
 */
const FEELS = {
  /** Palabra equivocada: dos golpes secos, como un «no-no». */
  wrong: [0, 80, 70, 140],
  /** Se acabó el tiempo: dos avisos y una caída larga. */
  lost: [0, 130, 90, 130, 90, 480],
  /** Cada estrella que cae. */
  star: [0, 25],
  /** El acorde final de la celebración. */
  finale: [0, 40, 50, 90],
  /** Un toque a Gary. */
  poke: [0, 18],
} as const;

let enabled = true;
/** El interruptor de vibración de Ajustes. */
export const setVibrationEnabled = (on: boolean) => {
  enabled = on;
};

export const feel = (name: keyof typeof FEELS) => {
  if (enabled) Vibration.vibrate([...FEELS[name]]);
};
