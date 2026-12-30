import type { Spot } from "./garyShot";

/**
 * El palo de Gary, el que destapa las pistas ocultas: todo el movimiento sale de un reloj, en ms desde que empieza a salir.
 * Lo saca a tirones, toma impulso temblando del esfuerzo y golpea. Cómo acaba es la gracia:
 * - `boing`: el palo se queda vibrando como un muelle, y Gary con él.
 * - `snap`: se parte, y el trozo sube dando vueltas y le cae en el sombrero.
 * - `miss`: se queda corto y falla; pega otro tirón y la vuelca de un toquecito.
 */
export type Gag = "boing" | "snap" | "miss";
const GAGS: readonly Gag[] = ["boing", "snap", "miss"];
/** El siguiente final, nunca el mismo dos veces seguidas. `dice`: de 0 a 1. */
export const nextGag = (last: Gag | null, dice: number): Gag => {
  const others = GAGS.filter((gag) => gag !== last);
  return others[Math.min(others.length - 1, Math.floor(dice * others.length))];
};

/** Cuándo empieza a salir el palo, desde que se paga la pista: con Gary ya asomado. */
export const STICK_MS = 240;
/** Cada tirón: cuándo, y hasta dónde sale. */
export const TUGS = [{ at: 0, to: 0.34 }, { at: 130, to: 0.62 }, { at: 260, to: 1 }] as const;
const TUG_MS = 110;
export const WIND_MS = 260;
export const SWING_MS = 520;
export const HIT_MS = 650;
/** Al fallar: cuándo vuelve a apuntar, el tirón que le faltaba y el toque. */
const AIM_AGAIN_MS = 880;
export const POKE_MS = 1010;
const TOUCH_MS = 1080;
/** El trozo partido: lo que tarda en caerle encima, y lo que se ve después de rebotar. */
export const FALL_MS = 800;
export const BOUNCE_MS = 380;
/** Cuándo recibe el golpe la tarjeta. */
export const touchAt = (gag: Gag) => (gag === "miss" ? TOUCH_MS : HIT_MS);
/** Cuándo empieza a recogerse el palo, y lo que tarda. */
const HIDE_AT = { boing: 1330, snap: 1150, miss: 1420 } as const;
const HIDE_MS = 170;
/** Lo que dura todo, hasta que Gary vuelve a lo suyo. */
export const GAG_MS = { boing: 1700, snap: 2350, miss: 1900 } as const;

/** Las caras que pone, y cuándo (ms desde que se paga la pista). */
export const FACES = {
  boing: [[0, "whack"], [STICK_MS + 400, "strain"], [STICK_MS + HIT_MS, "shaken"], [STICK_MS + HIT_MS + 660, "whacked"]],
  snap: [[0, "whack"], [STICK_MS + 400, "strain"], [STICK_MS + HIT_MS, "snapped"], [STICK_MS + HIT_MS + FALL_MS, "bonked"]],
  miss: [[0, "whack"], [STICK_MS + 400, "strain"], [STICK_MS + HIT_MS, "missed"], [STICK_MS + TOUCH_MS, "whacked"]],
} as const;

/** Lo que echa el palo hacia atrás antes de golpear, en grados; y lo que como mucho se acerca a su cara, que no se la tape. */
const BACK = 70;
const CLEAR = -82;
/** Al fallar, lo que se pasa de largo. */
const PAST = 38;
export type Swing = { length: number; hit: number; back: number; past: number };
/**
 * Lo que mide el palo de la mano a la tarjeta, y su ángulo al golpear, al tomar impulso y al pasarse (0 a la derecha, 90
 * abajo). Coge impulso hacia arriba; si la tarjeta está justo encima de Gary, desde el lado de dentro.
 */
export const stickTo = (hand: Spot, goal: Spot, side: "left" | "right"): Swing => {
  const x = goal.x - hand.x, y = goal.y - hand.y;
  // Como si estuviera a la derecha: -90 es arriba y -180, hacia dentro.
  const mirror = side === "left" ? -1 : 1;
  const angle = (Math.atan2(y, x * mirror) * 180) / Math.PI;
  const hit = angle > 90 ? angle - 360 : angle;
  const inward = CLEAR - hit < BACK / 2;
  const back = inward ? hit - BACK : Math.min(hit + BACK, CLEAR);
  const past = inward ? Math.max(hit, Math.min(hit + PAST, -72)) : hit - PAST;
  const length = Math.hypot(x, y);
  return mirror === 1 ? { length, hit, back, past } : { length, hit: -180 - hit, back: -180 - back, past: -180 - past };
};

const ramp = (t: number, from: number, ms: number) => {
  "worklet";
  return Math.max(0, Math.min(1, (t - from) / ms));
};
const smooth = (p: number) => {
  "worklet";
  return p * p * (3 - 2 * p);
};
/** Llega de golpe, se pasa un poco y vuelve. */
const pop = (p: number) => {
  "worklet";
  return 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
};

/** Cómo está el palo: el ángulo, cuánto ha salido (de 0 a 1) y cuánto se dobla la punta, respecto a lo que mide. */
export const stickAt = (t: number, gag: Gag, { hit, back, past }: Swing) => {
  "worklet";
  const way = Math.sign(hit - back);
  const miss = gag === "miss";
  let reach = 0;
  for (let i = 0; i < TUGS.length; i++) {
    const at = miss && i === 2 ? POKE_MS : TUGS[i].at;
    reach += (TUGS[i].to - (i ? TUGS[i - 1].to : 0)) * (t <= at ? 0 : pop(ramp(t, at, TUG_MS)));
  }
  reach *= 1 - ramp(t, HIDE_AT[gag], HIDE_MS) ** 2;

  let turn = hit, bend = 0;
  if (t < SWING_MS) {
    const p = ramp(t, WIND_MS, SWING_MS - WIND_MS);
    turn = hit + (back - hit) * (1 - (1 - p) ** 3);
    // Tiembla del esfuerzo, cada vez más.
    const strain = ramp(t, WIND_MS + 90, SWING_MS - WIND_MS - 90);
    turn += Math.sin(t / 7) * 2.2 * strain;
    bend = -way * 0.1 * strain;
  } else if (t < HIT_MS) {
    // La punta va por detrás de la mano, como un látigo.
    const p = ramp(t, SWING_MS, HIT_MS - SWING_MS);
    turn = back + ((miss ? past : hit) - back) * p ** 2;
    bend = -way * (0.1 * (1 - p) + 0.24 * Math.sin(p * Math.PI));
  } else {
    const u = t - HIT_MS;
    if (gag === "boing") {
      bend = way * 0.34 * Math.sin(u / 17) * Math.exp(-u / 260);
      turn = hit - way * 9 * (1 - Math.exp(-u / 60));
    } else if (miss) {
      bend = way * 0.16 * Math.sin(u / 26) * Math.exp(-u / 110);
      turn = past + (hit - past) * smooth(ramp(t, AIM_AGAIN_MS, POKE_MS - AIM_AGAIN_MS));
    } else {
      bend = way * 0.12 * Math.sin(u / 20) * Math.exp(-u / 120);
      turn = hit - way * 16 * (1 - Math.exp(-u / 90));
    }
  }
  return { turn, reach, bend };
};

/**
 * El trozo partido: `q` va de 0 (se parte) a 1 (le cae en el sombrero) y sigue mientras rebota hacia `out` (-1 o 1). `start`: su
 * ángulo al partirse; da unas vueltas y cae de plano, para no taparle la cara.
 */
export const pieceAt = (q: number, from: Spot, hat: Spot, out: number, start: number) => {
  "worklet";
  const flat = Math.round((start + out * 900) / 180) * 180;
  if (q <= 1) {
    // Sube por encima de los dos y cae a plomo.
    const top = Math.min(from.y, hat.y) - 70, up = 0.42;
    const y = q < up ? from.y + (top - from.y) * (1 - (1 - q / up) ** 2) : top + (hat.y - top) * ((q - up) / (1 - up)) ** 2;
    return { x: from.x + (hat.x - from.x) * q, y, turn: start + (flat - start) * q, fade: 1 };
  }
  const p = q - 1;
  return { x: hat.x + out * 46 * p, y: hat.y - 30 * Math.sin(Math.min(1, p) * Math.PI * 0.8) + 34 * p * p, turn: flat + out * 200 * p, fade: Math.max(0, 1 - p ** 3) };
};
