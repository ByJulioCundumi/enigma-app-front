/** El compás de la celebración de nivel superado, en ms desde que empieza. Lo siguen la animación y el sonido. */

/** Lo que tarda en caer una estrella. */
export const DROP_MS = 260;
/** Cuándo golpea la estrella `i` (0, 1, 2). */
export const starLands = (i: number) => 320 + i * 380;
/** Cuándo empieza la fanfarria (assets/sounds/fanfare.mp3), tras la última estrella ganada. */
export const fanfareAt = (stars: number) => starLands(Math.max(0, stars - 1)) + 340;
/** Cuándo cae su acorde final: salta el confeti. */
export const finaleAt = (stars: number) => fanfareAt(stars) + 375;
/** Cuándo entra la melodía, con el acorde apagándose. */
export const musicAt = (stars: number) => finaleAt(stars) + 1150;
