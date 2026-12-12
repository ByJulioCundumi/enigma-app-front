import { useLayoutEffect, useRef, useState } from "react";
import type { LayoutChangeEvent, ViewInstance } from "react-native";

type Area = { width: number; height: number };

/**
 * Medidas de un View, listas antes de pintar la pantalla por primera vez: con solo `onLayout` llegan
 * tarde y lo que depende de ellas aparece después que el resto. `onLayout` sigue atento a los cambios.
 */
export const useArea = () => {
  const ref = useRef<ViewInstance | null>(null);
  const [area, setArea] = useState<Area>({ width: 0, height: 0 });

  const update = ({ width, height }: Area) =>
    setArea((a) => (Math.abs(a.width - width) < 0.5 && Math.abs(a.height - height) < 0.5 ? a : { width, height }));

  useLayoutEffect(() => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) update(rect);
  }, []);

  return { ref, area, onLayout: (e: LayoutChangeEvent) => update(e.nativeEvent.layout) };
};
