/** Cuándo pedir la reseña de Google Play: a quien ya conoce el juego, en un buen momento y muy de vez en cuando. */

/** Niveles superados, entre todos los idiomas, antes de pedirla por primera vez. */
export const REVIEW_FROM = 15;
/** Lo que pasa como poco entre una vez y otra: días y niveles superados. */
export const REVIEW_DAYS = 90;
export const REVIEW_LEVELS = 60;

/** `at`: la última vez que se pidió (ms; 0, nunca). `solved`: los niveles que llevaba entonces. */
export type ReviewTrack = { at: number; solved: number };
export const NO_REVIEW: ReviewTrack = { at: 0, solved: 0 };

/** `stars`: las del nivel que acaba de superar. Solo con las tres: es cuando el jugador está contento. */
export const reviewDue = (track: ReviewTrack, solved: number, stars: number, now: number) => {
  if (stars < 3 || solved < REVIEW_FROM) return false;
  if (track.at === 0) return true;
  return now - track.at >= REVIEW_DAYS * 24 * 60 * 60 * 1000 && solved - track.solved >= REVIEW_LEVELS;
};
