/** Pistas ocultas: en algunos niveles, una o dos de las cuatro pistas empiezan boca abajo. */

/** Lo que cuesta voltear la primera y la segunda de un nivel: el doble. En el nivel siguiente vuelve al primer precio. */
export const REVEAL_COSTS = [5, 10] as const;
export const revealPrice = (revealed: number) => REVEAL_COSTS[Math.min(revealed, REVEAL_COSTS.length - 1)];
/** Energía extra por acertar sin voltear ninguna: arriesgarse compensa, pero poco. */
export const BLIND_BONUS = 1;
/** Los tres primeros niveles enseñan a jugar con las cuatro a la vista. */
export const HIDDEN_FROM = 4;

/** Las pistas van en el sentido del reloj desde arriba a la izquierda: 0 y 2 (o 1 y 3) están en diagonal. */
const ONE = [[0], [1], [2], [3]] as const;
const DIAGONALS = [[0, 2], [1, 3]] as const;
const NONE: readonly number[] = [];

/** Un número al azar, siempre el mismo para el mismo nivel y la misma partida. */
const roll = (seed: number, number: number) => {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(number, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
};

/** De cada diez niveles, a cuántos les tocan pistas ocultas en el sorteo. */
const ODDS = 6;
/** Como mucho, niveles seguidos sin ninguna: si pasan estos, el siguiente las lleva aunque no le tocaran. */
export const MAX_WITHOUT = 3;

/**
 * Qué pistas (0 a 3) empiezan ocultas en el nivel `number`: una o dos; si son dos, en diagonal. Cada nivel se sortea por
 * su cuenta, así que pueden salir en varios seguidos; lo único que no pasa es que haya más de MAX_WITHOUT sin ninguna.
 * El azar sale del orden de la partida (`seed`): cada jugador tiene el suyo y salir y volver a entrar no lo cambia.
 */
export const hiddenClues = (seed: number, number: number): readonly number[] => {
  if (number < HIDDEN_FROM) return NONE;
  // El último nivel al que le tocaron, contando este; los del principio cuentan como si le hubieran tocado al 0.
  let last = number;
  while (last >= HIDDEN_FROM && roll(seed, last) % 10 >= ODDS) last--;
  if (last < HIDDEN_FROM) last = 0;
  if ((number - last) % (MAX_WITHOUT + 1) !== 0) return NONE;
  const pick = roll(~seed, number);
  const sets = pick % 2 ? ONE : DIAGONALS;
  return sets[(pick >>> 1) % sets.length];
};
