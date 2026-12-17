import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Margen inferior en Android: algo más que a los lados, para que el teclado no quede pegado al borde. */
const ANDROID_SPACE = 40;
/** Margen mínimo con los bordes de la pantalla. */
const EDGE = 14;

/**
 * Margen inferior de las pantallas. En Android la app oculta la barra de navegación (ver app/_layout.tsx), pero algunos
 * teléfonos siguen informando de su alto (48 en un Samsung A13) y el hueco cambiaba de uno a otro: se usa uno fijo.
 */
export const useBottomSpace = () => {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === "android" ? ANDROID_SPACE : Math.max(bottom, EDGE);
};
