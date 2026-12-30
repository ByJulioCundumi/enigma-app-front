import { memo } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Path } from "react-native-svg";

import { ICON_BOX, ICON_PATHS } from "./iconPaths";
import Svg from "./SharpSvg";
import { EXTRA_PATHS } from "./iconPathsExtra";

const PATHS = { ...ICON_PATHS, ...EXTRA_PATHS };

export type IconName = keyof typeof PATHS;

type Props = { name: IconName; size: number; color: string; style?: StyleProp<ViewStyle> };

const VIEW_BOX = `0 0 ${ICON_BOX} ${ICON_BOX}`;

/** Icono vectorial: sale a la vez que el resto de la pantalla, sin cargar tipografías. */
export default memo(function Icon({ name, size, color, style }: Props) {
  return (
    <Svg width={size} height={size} viewBox={VIEW_BOX} style={style}>
      <Path d={PATHS[name]} fill={color} />
    </Svg>
  );
});
