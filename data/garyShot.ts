import { GAG_MS, STICK_MS, touchAt, type Gag } from "./garyStick.ts";

/** Lo que Gary hace con una pista: lanza la letra a su casilla, dispara con el tirachinas a la que sobra o golpea con un palo la oculta. */
export type ShotKind = "toss" | "sling" | "whack";
export type Shot = { id: number; kind: ShotKind; letter?: string; /** La casilla, la tecla o la tarjeta a la que va, contando desde la primera. */ at: number; /** Cómo acaba el golpe del palo. */ gag?: Gag };
/** El golpe del palo en una tarjeta: cuál, lo que tarda en llegar (ms) y si es de los fuertes, que la hacen dar vueltas. */
export type Strike = { id: number; at: number; wait: number; strong: boolean };
export type Spot = { x: number; y: number };

/** Lo que tarda en prepararse (asomar y apuntar) antes de soltarla. */
export const LAUNCH_MS = 460;
export const FLIGHT_MS = { toss: 420, sling: 200 } as const;
/** Cuándo llega, desde que se pide la pista: hasta entonces la casilla y la tecla esperan. */
export const landsAt = (kind: ShotKind, gag: Gag = "boing") => (kind === "whack" ? STICK_MS + touchAt(gag) : LAUNCH_MS + FLIGHT_MS[kind]);
/** Lo que dura el gesto entero: tras soltarla se queda un momento mirando. */
const SHOT_MS = 1250;
export const lasts = ({ gag }: Shot) => (gag ? STICK_MS + GAG_MS[gag] : SHOT_MS);
/** De dónde sale, en partes del dibujo: desde su borde izquierdo y por encima del de abajo. */
export const HANDS = { toss: { x: 0.13, y: 0.6 }, sling: { x: 0.12, y: 0.32 }, whack: { x: 0.17, y: 0.45 } } as const;

/** Por dónde va, de 0 (en su mano) a 1 (llegó). La letra hace un arco; la bolita va recta. */
export const pathAt = (p: number, from: Spot, to: Spot, arc: boolean): Spot => {
  "worklet";
  const rise = arc ? 28 + Math.abs(to.x - from.x) * 0.16 : 0;
  return { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * rise };
};
