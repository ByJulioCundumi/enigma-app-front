import { useSyncExternalStore } from "react";
import { AppState } from "react-native";

const subscribe = (onChange: () => void) => {
  const subscription = AppState.addEventListener("change", onChange);
  return () => subscription.remove();
};
const isActive = () => AppState.currentState !== "background" && AppState.currentState !== "inactive";

/** La app está a la vista. Se lee siempre del sistema: un cambio justo al montar la pantalla no se pierde. */
export const useAppActive = () => useSyncExternalStore(subscribe, isActive, () => true);
