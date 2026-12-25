import { Path } from "react-native-svg";

/** El «?» en una caja de 100: el gancho y el palo (curvas Q) y el punto, un trazo mínimo con punta redonda. */
const QUESTION: [string, number[]][] = [
  ["M", [28, 34]], ["Q", [28, 10, 50, 10]], ["Q", [72, 10, 72, 31]], ["Q", [72, 45, 58, 52]], ["Q", [50, 56, 50, 66]],
  ["M", [50, 87]], ["L", [50, 87.5]],
];

/** Los comandos de un «?» ya llevados a (x, y), escalados a `side` y girados sobre su centro: sin transformaciones. */
export const questionAt = (x: number, y: number, side: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  const k = side / 100;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  let d = "";
  for (const [cmd, pts] of QUESTION) {
    d += cmd;
    for (let i = 0; i < pts.length; i += 2) {
      const px = pts[i] - 50;
      const py = pts[i + 1] - 50;
      d += `${(x + side / 2 + (px * cos - py * sin) * k).toFixed(1)} ${(y + side / 2 + (px * sin + py * cos) * k).toFixed(1)} `;
    }
  }
  return d;
};

/**
 * El desenfoque de los «?»: el mismo trazo varias veces, cada vez más ancho, que se suman en un borde suave. [ancho en partes
 * del lado, parte de la opacidad]. Va dibujado, no es un filtro: se ve igual en todos los Android y no cuesta al moverse.
 */
const BLUR = [[0.05, 0.1], [0.1, 0.15], [0.15, 0.2], [0.2, 0.2], [0.26, 0.17], [0.32, 0.12], [0.39, 0.06]] as const;

type Props = {
  /** Uno o varios «?» seguidos, de `questionAt`. */
  d: string;
  /** El lado con el que se dibujaron. */
  side: number;
  opacity: number;
};

/** Los «?» del fondo, desenfocados. Los usan la pared del juego y las imágenes de compartir. Va dentro de un `Svg`. */
export function BlurredQuestions({ d, side, opacity }: Props) {
  return BLUR.map(([thick, share]) => (
    <Path
      key={thick} d={d} fill="none" stroke="#fff" strokeWidth={side * thick} strokeLinecap="round" strokeLinejoin="round"
      strokeOpacity={opacity * 1.7 * share}
    />
  ));
}
