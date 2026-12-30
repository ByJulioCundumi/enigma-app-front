import { createContext, useContext } from "react";

import { useScreen } from "./useScreen";

type Frame = {
  width: number;
  height: number;
  /** Sin animaciones: todo aparece ya en su sitio, para capturarlo. */
  still: boolean;
};

/** La pantalla que simula una imagen de compartir. Sin él, las medidas son las de la ventana. */
export const FrameContext = createContext<Frame | null>(null);

/** Las medidas con las que se dibuja una pantalla: las de la ventana o las de la imagen que la reproduce. */
export const useFrame = (): Frame => {
  const { width, height } = useScreen();
  return useContext(FrameContext) ?? { width, height, still: false };
};
