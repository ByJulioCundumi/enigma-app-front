/** Alto de pantalla por debajo del que todo va más junto. */
const TIGHT = 790;
/** Lo que mide Gary, igual en todas las pantallas del juego. */
export const garySize = (screenHeight: number) => (screenHeight < TIGHT ? 80 : 96);

/** Lo que asoma callado, en el inicio y en la partida: hasta el bigote, que se le ve casi siempre. */
export const PEEK_REST = 0.8;
/** A veces se agacha un poco más: hasta los ojos. */
export const LOW_REST = 0.65;
/** El sombrero empieza algo por debajo del borde de arriba del dibujo. */
const HAT_TOP = 0.1;
/** El tablero está inclinado: por el lado de Gary sube un poco. */
const TILT = 6;
/** Lo que queda como poco entre el tablero y lo de debajo. */
const BELOW = 6;

/**
 * El sitio de Gary en el inicio, decidido de antemano: así asoma por encima de todo sin mover nada. Se calcula igual aunque
 * esté apagado en Ajustes. Donde sobra alto, el tablero queda centrado; donde falta, baja un poco o encoge lo justo.
 * `area`: el alto libre entre el lema y el nivel. `wanted`: el alto que querría el tablero.
 */
export const garyFit = (area: number, wanted: number, size: number) => {
  const above = Math.max((area - wanted) / 2, size * (PEEK_REST - HAT_TOP) + TILT);
  return { above, height: Math.min(wanted, Math.max(150, area - above - BELOW)) };
};
