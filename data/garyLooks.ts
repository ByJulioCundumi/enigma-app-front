import type { GaryMood } from "@/components/Gary";
import { LOW_REST, PEEK_REST } from "./garyFit.ts";

/** Un gesto callado de Gary en el inicio: lo que dura y cuánto asoma. */
export type Look = { mood: GaryMood; ms: number; rest: number };

/** Con las manos en algo sale más, que se le vean; con los brazos en alto o las manos en el borde, casi del todo. */
const HANDS_REST = 0.89;
const ARMS_REST = 0.97;

/** Miradas tranquilas: al logo, a las pistas del tablero, al botón de jugar, alrededor y a ti. */
const CALM: readonly Look[] = [
  { mood: "lookUp", ms: 2600, rest: PEEK_REST },
  { mood: "lookLeft", ms: 2800, rest: PEEK_REST },
  { mood: "lookDown", ms: 2400, rest: PEEK_REST },
  { mood: "lookRight", ms: 2000, rest: PEEK_REST },
  { mood: "idle", ms: 1900, rest: PEEK_REST },
  // Agachado, solo hasta los ojos.
  { mood: "lookUp", ms: 2400, rest: LOW_REST },
];

/** Lo que hace entre mirada y mirada. Las de un mismo grupo van seguidas: bosteza, se duerme y se estira al despertar. */
const ACTS: readonly (readonly Look[])[] = [
  [{ mood: "wink", ms: 900, rest: PEEK_REST }],
  [{ mood: "think", ms: 3200, rest: HANDS_REST }],
  [{ mood: "pointUp", ms: 2100, rest: HANDS_REST }],
  [{ mood: "pointDown", ms: 2100, rest: HANDS_REST }],
  [{ mood: "twirl", ms: 2000, rest: HANDS_REST }],
  [{ mood: "hat", ms: 1900, rest: HANDS_REST }],
  [{ mood: "clap", ms: 1800, rest: HANDS_REST }],
  [{ mood: "glance", ms: 3200, rest: PEEK_REST }],
  [{ mood: "amazed", ms: 1700, rest: PEEK_REST }],
  [{ mood: "grin", ms: 2300, rest: PEEK_REST }],
  [{ mood: "groove", ms: 4200, rest: PEEK_REST }],
  [{ mood: "dance", ms: 3100, rest: ARMS_REST }],
  [{ mood: "inspect", ms: 3600, rest: HANDS_REST }],
  [{ mood: "scratch", ms: 1700, rest: HANDS_REST }],
  [{ mood: "drum", ms: 2400, rest: ARMS_REST }],
  [{ mood: "shades", ms: 2600, rest: HANDS_REST }],
  [{ mood: "adore", ms: 2500, rest: ARMS_REST }],
  [{ mood: "spark", ms: 2300, rest: PEEK_REST }],
  [{ mood: "peekaboo", ms: 3400, rest: HANDS_REST }],
  [{ mood: "phew", ms: 1800, rest: HANDS_REST }],
  [{ mood: "yawn", ms: 1700, rest: HANDS_REST }, { mood: "nap", ms: 4600, rest: PEEK_REST }, { mood: "stretch", ms: 1900, rest: ARMS_REST }],
];
/** Los últimos de una ronda no abren la siguiente. */
const APART = 10;

const shuffled = <T>(list: readonly T[], random: () => number) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * Una ronda de gestos, barajada: salen todos una vez antes de que se repita ninguno, y entre uno y otro, una o dos miradas
 * tranquilas. `before`: la ronda anterior, para no empezar por lo que se acaba de ver.
 */
export const lookRound = (before: readonly Look[] = [], random: () => number = Math.random): Look[] => {
  const recent = ACTS.filter(([act]) => before.includes(act)).sort(([a], [b]) => before.indexOf(b) - before.indexOf(a)).slice(0, APART);
  const acts = shuffled(ACTS, random);
  const order = [...acts.filter((act) => !recent.includes(act)), ...acts.filter((act) => recent.includes(act))];
  const round: Look[] = [];
  let last = before.at(-1)?.mood;
  const calm = () => {
    const options = CALM.filter(({ mood }) => mood !== last);
    const look = options[Math.floor(random() * options.length)];
    last = look.mood;
    round.push(look);
  };
  for (const act of order) {
    calm();
    if (random() < 0.4) calm();
    round.push(...act);
  }
  return round;
};
