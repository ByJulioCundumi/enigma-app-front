/** Alto de pantalla por debajo del que todo va más junto. */
const TIGHT = 790;
/** Lo que mide Gary, igual en todas las pantallas del juego. */
export const garySize = (screenHeight: number) => (screenHeight < TIGHT ? 80 : 96);

/** A qué parte de su alto queda la cara, desde los pies. */
const FACE = 0.45;
/**
 * Alto del hueco donde se centra lo que dice, apoyado abajo: una frase corta queda a la altura de su cara, no de los pies, y
 * una larga, que no cabe en él, crece hacia arriba.
 */
export const talkHeight = (size: number) => Math.round(size * FACE * 2);

/** Lo que asoma callado, en el inicio y en la partida: hasta el bigote, que se le ve casi siempre. */
export const PEEK_REST = 0.8;
/** A veces se agacha un poco más: hasta los ojos. */
export const LOW_REST = 0.65;
/** El sombrero empieza algo por debajo del borde de arriba del dibujo. */
const HAT_TOP = 0.1;
/** El tablero está inclinado: por donde está Gary sube un poco. */
const TILT = 4;
/** Lo que hay entre las letras del lema y el sitio del tablero. */
const AIR = 8;

/**
 * En el inicio Gary asoma por encima de lo que haya, sin ocupar sitio ni mover nada. Dice si así tapa letras del lema, que
 * entonces se aparta. `above`: el hueco sobre el tablero. `rest`: cuánto asoma; hablando (1) cuenta también su nube.
 */
export const coversMotto = (above: number, size: number, rest: number) =>
  rest > 0 && (rest >= 1 ? size : size * (rest - HAT_TOP) + TILT) > above + AIR;
