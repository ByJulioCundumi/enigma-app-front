/** Alto de pantalla por debajo del que todo va más junto. */
const TIGHT = 790;
export const isTight = (screenHeight: number) => screenHeight < TIGHT;
/** Lo que mide Gary, igual en todas las pantallas del juego. */
export const garySize = (screenHeight: number) => (isTight(screenHeight) ? 80 : 96);

/** A qué parte de su alto queda la cara, desde los pies. */
const FACE = 0.45;
/**
 * Alto del hueco donde se centra lo que dice, apoyado abajo: una frase corta queda a la altura de su cara, no de los pies, y
 * una larga, que no cabe en él, crece hacia arriba.
 */
export const talkHeight = (size: number) => Math.round(size * FACE * 2);

/** Lo que asoma callado, en el inicio y en la partida: el bigote entero y nada más, sin que se le vea la boca. */
export const PEEK_REST = 0.72;
/** A veces se agacha un poco más: hasta los ojos. */
export const LOW_REST = 0.62;
