import { useEffect, useEffectEvent, useState, type ComponentProps } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { GaryBubble, GaryPeek } from "./Gary";

export type GarySide = "left" | "right";
export const otherSide = (side: GarySide): GarySide => (side === "left" ? "right" : "left");
/** Lo que tarda en ir de un lado al otro. */
export const WALK_MS = 1700;
/** Lo que tarda en asomar por el otro lado, si va escondido. */
export const SNEAK_MS = 1000;

type Props = Omit<ComponentProps<typeof GaryPeek>, "style"> & {
  /** El lado donde está o, si va andando, al que va. */
  side: GarySide;
  /** Lo que lo separa del canto. */
  inset: number;
  /** Tamaño de letra de lo que dice. */
  textSize: number;
  /** Cómo se coloca su nube, a su lado. */
  talkStyle?: StyleProp<ViewStyle>;
  bubbleStyle?: StyleProp<ViewStyle>;
};

/**
 * El borde por el que Gary se asoma y pasea de lado a lado. Va por encima de todo y no ocupa sitio: nada se mueve cuando aparece,
 * habla o anda. Mira siempre hacia dentro o hacia donde va, y su nube sale por el lado libre.
 */
export default function GaryStage({ side, inset, textSize, talkStyle, bubbleStyle, ...gary }: Props) {
  const { size, line, mood, walking = false } = gary;
  const [width, setWidth] = useState(0);
  const target = side === "left" ? Math.min(0, size + inset * 2 - width) : 0;
  const x = useSharedValue(0);
  // Solo anda si toca andar: si cambia de lado escondido, o al girar la pantalla, ya aparece en su sitio.
  const go = useEffectEvent(() => x.set(walking ? withTiming(target, { duration: WALK_MS, easing: Easing.inOut(Easing.quad) }) : target));
  useEffect(() => go(), [target]);
  useEffect(() => () => cancelAnimation(x), [x]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  // Los dibujos miran y señalan a la izquierda, que es hacia dentro cuando está a la derecha.
  // Dormido no se le da la vuelta: las «Z» saldrían del revés.
  const flipped = (side === "left") !== walking && mood !== "nap";

  return (
    <View style={[styles.layer, { height: size }]} pointerEvents="box-none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.gary, { right: inset }, place]} pointerEvents="box-none">
        <View style={flipped && styles.flipped} pointerEvents="box-none">
          <GaryPeek {...gary} />
        </View>
      </Animated.View>
      <View
        style={[styles.talk, side === "left" ? { left: inset + size, right: 0, alignItems: "flex-start" } : { left: 0, right: inset + size, alignItems: "flex-end" }, talkStyle]}
        pointerEvents="none"
      >
        {line && <GaryBubble text={line} side={side} size={textSize} style={bubbleStyle} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 0, right: 0, bottom: "100%", zIndex: 1 },
  gary: { position: "absolute", bottom: 0 },
  flipped: { transform: [{ scaleX: -1 }] },
  talk: { position: "absolute", bottom: 0, paddingHorizontal: 5, justifyContent: "center" },
});
