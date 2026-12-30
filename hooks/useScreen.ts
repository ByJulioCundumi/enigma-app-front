import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { uiScale } from "@/data/screenScale";

/** Las medidas de la pantalla para colocar las cosas: en tabletas y teléfonos pequeños, las del teléfono que se reproduce ampliado o reducido (ver Scaled). */
export const useScreen = () => {
  const { width, height } = useWindowDimensions();
  const scale = uiScale(width, height);
  return { width: width / scale, height: height / scale, scale };
};

/** Los márgenes seguros, en esas mismas medidas. */
export const useInsets = () => {
  const { top, right, bottom, left } = useSafeAreaInsets();
  const { scale } = useScreen();
  return { top: top / scale, right: right / scale, bottom: bottom / scale, left: left / scale };
};
