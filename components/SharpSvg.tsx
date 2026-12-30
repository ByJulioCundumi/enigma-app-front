import { StyleSheet, View } from "react-native";
import Svg, { type SvgProps } from "react-native-svg";

import { useScreen } from "@/hooks/useScreen";

type Props = SvgProps & { width: number; height: number };

/**
 * Un dibujo vectorial que sigue nítido en las tabletas: Android lo pinta como una imagen del tamaño que mide, y al ampliar
 * la pantalla se vería borroso. Aquí se pinta ya al tamaño final. Donde la pantalla no cambia de tamaño es un Svg normal.
 */
export default function SharpSvg({ width, height, style, ...props }: Props) {
  const { scale } = useScreen();
  if (scale === 1) return <Svg width={width} height={height} style={style} {...props} />;
  return (
    <View style={[{ width, height }, style]}>
      <Svg width={width * scale} height={height * scale} style={[styles.sharp, { transform: [{ scale: 1 / scale }] }]} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  sharp: { position: "absolute", left: 0, top: 0, transformOrigin: "left top" },
});
