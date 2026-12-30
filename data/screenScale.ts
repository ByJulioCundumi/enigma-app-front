/** Lado corto desde el que una pantalla es de tableta. */
const TABLET = 600;
/** El teléfono que se reproduce en grande: así caben todas las pantallas con aire, y Gary con su tamaño normal. */
const PHONE = { width: 430, height: 820 };
const MAX_SCALE = 2.4;
/** El teléfono más pequeño en el que todo cabe sin recortarse. Los que miden menos lo reproducen reducido. */
const SMALLEST = { width: 360, height: 760 };
/** Menos que esto ya costaría leerlo y acertar con el dedo. */
const MIN_SCALE = 0.75;

const floor = (scale: number) => Math.floor(scale * 100) / 100;

/**
 * Cuánto se agranda o se reduce la interfaz entera: botones, letras, teclado, ventanas y Gary, todo por igual. En una tableta se
 * ve la misma pantalla que en un teléfono alto, ampliada; en un teléfono pequeño, la de uno mediano, reducida, para que el
 * tablero no se quede sin sitio ni se corten los textos. En los demás no cambia nada (1).
 */
export const uiScale = (width: number, height: number) => {
  const small = Math.min(width / SMALLEST.width, height / SMALLEST.height);
  if (small < 1) return Math.max(MIN_SCALE, floor(small));
  if (Math.min(width, height) < TABLET) return 1;
  return Math.max(1, Math.min(MAX_SCALE, floor(Math.min(width / PHONE.width, height / PHONE.height))));
};
