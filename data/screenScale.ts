/** Lado corto desde el que una pantalla es de tableta. */
const TABLET = 600;
/** El teléfono que se reproduce en grande: así caben todas las pantallas con aire, y Gary con su tamaño normal. */
const PHONE = { width: 430, height: 820 };
const MAX_SCALE = 2.4;

/**
 * Cuánto se agranda la interfaz. En una tableta se ve la misma pantalla que en un teléfono alto, ampliada entera: botones,
 * letras, teclado, ventanas y Gary crecen por igual. En los teléfonos, y donde no sobra alto, no cambia nada (1).
 */
export const uiScale = (width: number, height: number) => {
  if (Math.min(width, height) < TABLET) return 1;
  const scale = Math.min(width / PHONE.width, height / PHONE.height, MAX_SCALE);
  return Math.max(1, Math.floor(scale * 100) / 100);
};
