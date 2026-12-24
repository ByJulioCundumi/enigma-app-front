/** Pistas ocultas: en algunos niveles, una, dos o tres de las cuatro pistas empiezan boca abajo. */

/** Lo que cuesta voltear la primera, la segunda y la tercera de un nivel: cada una, el doble. En el nivel siguiente vuelve al primer precio. */
export const REVEAL_COSTS = [5, 10, 20] as const;
export const revealPrice = (revealed: number) => REVEAL_COSTS[Math.min(revealed, REVEAL_COSTS.length - 1)];
/** Energía extra por acertar sin voltear ninguna: arriesgarse compensa, pero poco. */
export const BLIND_BONUS = 1;
/** Los tres primeros niveles enseñan a jugar con las cuatro a la vista. */
export const HIDDEN_FROM = 4;

/** Las pistas van en el sentido del reloj desde arriba a la izquierda: 0 y 2 (o 1 y 3) están en diagonal. */
const ONE = [[0], [1], [2], [3]] as const;
const DIAGONALS = [[0, 2], [1, 3]] as const;
const THREE = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]] as const;
/** Todos los órdenes posibles de «una, dos y tres ocultas». */
const ORDERS = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]] as const;
const NONE: readonly number[] = [];

/** Un número al azar, siempre el mismo para el mismo nivel y la misma partida. */
const roll = (seed: number, number: number) => {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(number, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
};

/**
 * Qué pistas (0 a 3) empiezan ocultas en el nivel `number`: una, dos o tres; si son dos, en diagonal. Es al azar, pero
 * repartido para que se note variado: de cada dos niveles uno tiene ocultas (no se sabe cuál) y, de cada tres con
 * ocultas, uno tiene una, otro dos y otro tres, en cualquier orden.
 * El azar sale del orden de la partida (`seed`): cada jugador tiene el suyo y salir y volver a entrar no lo cambia.
 */
export const hiddenClues = (seed: number, number: number): readonly number[] => {
  if (number < HIDDEN_FROM) return NONE;
  const duo = Math.floor((number - HIDDEN_FROM) / 2);
  if ((number - HIDDEN_FROM) % 2 !== roll(seed, duo) % 2) return NONE;
  const count = ORDERS[roll(seed, -1 - Math.floor(duo / 3)) % ORDERS.length][duo % 3];
  const sets = count === 1 ? ONE : count === 2 ? DIAGONALS : THREE;
  return sets[roll(~seed, duo) % sets.length];
};
