import { Text, type TextProps } from "react-native";

/** Texto del juego: crece con la letra grande del teléfono, pero sin romper tarjetas ni botones. */
export default function Txt(props: TextProps) {
  return <Text maxFontSizeMultiplier={1.2} {...props} />;
}
