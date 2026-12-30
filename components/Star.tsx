import { memo } from "react";
import { Path } from "react-native-svg";
import Svg from "./SharpSvg";

const POINTS = Array.from({ length: 10 }, (_, i) => {
  const angle = (Math.PI * i) / 5 - Math.PI / 2;
  const radius = i % 2 ? 19 : 40;
  return `${(50 + Math.cos(angle) * radius).toFixed(1)} ${(53 + Math.sin(angle) * radius).toFixed(1)}`;
});
const PATH = `M${POINTS.join("L")}Z`;

/** Estrella de puntas redondeadas: la puntuación del nivel y el confeti. */
export default memo(function Star({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={PATH} fill={color} stroke={color} strokeWidth={12} strokeLinejoin="round" />
    </Svg>
  );
});
