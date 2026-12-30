import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useScreen } from "@/hooks/useScreen";

/**
 * Ocupa todo el hueco y amplía (tabletas) o reduce (teléfonos pequeños) lo que lleva dentro, que se coloca con las medidas de `useScreen`. Va una
 * sola vez en cada pantalla o ventana (nunca una dentro de otra). En los demás teléfonos no hace nada.
 */
export default function Scaled({ children }: { children: ReactNode }) {
  const { scale } = useScreen();
  const side = `${100 / scale}%` as const;
  return (
    <View style={scale === 1 ? StyleSheet.absoluteFill : [styles.big, { width: side, height: side, transform: [{ scale }] }]} pointerEvents="box-none">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  big: { position: "absolute", left: 0, top: 0, transformOrigin: "left top" },
});
