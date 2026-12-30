import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Image, StyleSheet, View } from "react-native";
import Animated, {
  Easing, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useScreen } from "@/hooks/useScreen";
import { LETTERS, TILES } from "./introPieces";
import { colors } from "./theme";

/** El color y el tamaño de la pantalla de carga (app.json → expo-splash-screen): la entrada empieza justo donde ella acaba. */
const SPLASH_COLOR = "#0c1f48";
const SPLASH_SCALE = 180 / 540;
const LOGO_WIDTH = 1000;

/** Cuándo pasa cada cosa, en ms. */
const HOLD = 260;
const STAGGER = 75;
const LANDED = 1180;
const END = 2050;
/** Si alguna imagen tarda, se empieza igual. */
const WAIT_IMAGES = 700;

export type Rect = { x: number; y: number; width: number };

/** La entrada se ve una vez, al abrir la app: al volver de una partida el logo ya está en su sitio. */
let played = false;
export const introPending = () => !played;

type Props = {
  /** Dónde está el logo en la ventana; null hasta que se mide. */
  target: Rect | null;
  onDone: () => void;
};

/**
 * Entrada de la app: las fichas de la pantalla de carga saltan, giran en el aire y caen convertidas en las letras del
 * logo; la lupa llega la última, late y suelta un destello mientras una ola recorre la palabra.
 */
export default function LogoIntro({ target, onDone }: Props) {
  const { width, height, scale: ui } = useScreen();
  // La pantalla de carga la pone Android, sin ampliar: las fichas salen de su mismo tamaño.
  const splash = SPLASH_SCALE / ui;
  const calm = useReducedMotion();
  const layer = useRef<ComponentRef<typeof View>>(null);
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const loaded = useRef(0);
  const [imagesReady, setImagesReady] = useState(false);
  const curtain = useSharedValue(1);
  const pulse = useSharedValue(0);

  const ready = target !== null && offset !== null && imagesReady;

  useEffect(() => {
    const timeout = setTimeout(() => setImagesReady(true), WAIT_IMAGES);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const finish = () => {
      played = true;
      onDone();
    };
    if (calm) return finish();
    curtain.set(withDelay(HOLD + 120, withTiming(0, { duration: 620, easing: Easing.out(Easing.quad) })));
    pulse.set(withDelay(LANDED, withTiming(1, { duration: 760, easing: Easing.out(Easing.cubic) })));
    const timeout = setTimeout(finish, END);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, calm]);

  const curtainStyle = useAnimatedStyle(() => ({ opacity: curtain.get() }));

  const onImage = () => {
    loaded.current += 1;
    if (loaded.current >= LETTERS.length + TILES.length) setImagesReady(true);
  };

  const scale = target ? target.width / LOGO_WIDTH : 0.3;
  const logoX = target && offset ? target.x - offset.x : 0;
  const logoY = target && offset ? target.y - offset.y : 0;
  const glass = LETTERS[2];

  return (
    <Animated.View
      ref={layer}
      exiting={FadeOut.duration(60)}
      style={styles.layer}
      onLayout={() => layer.current?.measureInWindow((x, y) => setOffset({ x: (x || 0) / ui, y: (y || 0) / ui }))}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.curtain, curtainStyle]} />
      {ready && !calm && (
        <Spark x={logoX + (glass.x + glass.w / 2) * scale} y={logoY + 100 * scale} size={target.width} pulse={pulse} />
      )}
      {LETTERS.map((letter, i) => {
        const tile = TILES[i];
        return (
          <Piece
            key={i}
            index={i}
            go={ready && !calm}
            letter={letter}
            tile={tile}
            scale={scale}
            splash={splash}
            from={{
              x: width / 2 + (tile.x + tile.w / 2 - 270) * splash,
              y: height / 2 + (tile.y + tile.h / 2 - 270) * splash,
            }}
            to={{ x: logoX + (letter.x + letter.w / 2) * scale, y: logoY + (letter.y + letter.h / 2) * scale }}
            onImage={onImage}
          />
        );
      })}
    </Animated.View>
  );
}

type Point = { x: number; y: number };
type PieceProps = {
  index: number;
  go: boolean;
  letter: (typeof LETTERS)[number];
  tile: (typeof TILES)[number];
  scale: number;
  /** Lo que miden las fichas en la pantalla de carga. */
  splash: number;
  from: Point;
  to: Point;
  onImage: () => void;
};

/** Una ficha que vuela hasta su sitio en el logo; a mitad de camino se pone de canto y sale convertida en letra. */
function Piece({ index, go, letter, tile, scale, splash, from, to, onImage }: PieceProps) {
  const fly = useSharedValue(0);
  const squeeze = useSharedValue(1);
  const hop = useSharedValue(0);
  const isGlass = index === 2;

  useEffect(() => {
    if (!go) return;
    // La lupa sale la última. Antes de saltar, todas se encogen un poco, como tomando impulso.
    const turn = isGlass ? 5 : index > 2 ? index - 1 : index;
    const start = HOLD + turn * STAGGER;
    squeeze.set(withSequence(withTiming(0.88, { duration: HOLD, easing: Easing.out(Easing.quad) }), withSpring(1, { damping: 9, stiffness: 160 })));
    fly.set(withDelay(start, withSpring(1, { damping: 13, stiffness: 95, mass: 0.8 })));
    // Ya formada la palabra, una ola la recorre de izquierda a derecha.
    hop.set(withDelay(LANDED + index * 55, withSequence(
      withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 8, stiffness: 190 })
    )));
  }, [go, fly, squeeze, hop, index, isGlass]);

  const tileW = tile.w * splash;
  const tileH = tile.h * splash;
  const letterW = letter.w * scale;
  const letterH = letter.h * scale;
  const side = index % 2 ? 1 : -1;

  const place = useAnimatedStyle(() => {
    const p = fly.get();
    const arc = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);
    return {
      transform: [
        { translateX: from.x + (to.x - from.x) * p + side * arc * 26 },
        { translateY: from.y + (to.y - from.y) * p - arc * 70 - hop.get() * (isGlass ? 14 : 9) },
        { rotate: `${side * arc * 24}deg` },
        { scale: squeeze.get() * (1 + arc * 0.18) * (1 + hop.get() * (isGlass ? 0.18 : 0.05)) },
      ],
    };
  });
  // De canto a mitad de vuelo: hasta ahí es la ficha y desde ahí, la letra.
  const tileStyle = useAnimatedStyle(() => {
    const p = fly.get();
    return { opacity: p < 0.5 ? 1 : 0, transform: [{ scaleX: Math.max(0.04, Math.cos(Math.min(0.5, Math.max(0, p)) * Math.PI)) }] };
  });
  const letterStyle = useAnimatedStyle(() => {
    const p = fly.get();
    const open = p >= 1 ? 1 : Math.max(0.04, -Math.cos(Math.max(0.5, p) * Math.PI));
    return { opacity: p < 0.5 ? 0 : 1, transform: [{ scaleX: open }] };
  });

  return (
    <Animated.View style={[styles.piece, isGlass && styles.front, place]}>
      <Animated.View style={[styles.face, { width: tileW, height: tileH, left: -tileW / 2, top: -tileH / 2 }, tileStyle]}>
        <Image source={tile.image} style={{ width: tileW, height: tileH }} fadeDuration={0} onLoad={onImage} />
      </Animated.View>
      <Animated.View style={[styles.face, { width: letterW, height: letterH, left: -letterW / 2, top: -letterH / 2 }, letterStyle]}>
        <Image source={letter.image} style={{ width: letterW, height: letterH }} fadeDuration={0} onLoad={onImage} />
      </Animated.View>
    </Animated.View>
  );
}

const SPARKS = Array.from({ length: 10 }, (_, i) => ({ angle: (i / 10) * Math.PI * 2 + 0.3, far: i % 2 ? 1 : 0.72, gold: i % 3 !== 0 }));

/** El destello de la lupa al llegar: un anillo dorado que se abre y chispas. Views simples, sin SVG. */
function Spark({ x, y, size, pulse }: { x: number; y: number; size: number; pulse: SharedValue<number> }) {
  const reach = size * 0.3;
  const ring = useAnimatedStyle(() => {
    const p = pulse.get();
    return { opacity: p === 0 ? 0 : (1 - p) * 0.9, borderWidth: 1 + (1 - p) * 7, transform: [{ scale: 0.25 + p * 0.95 }] };
  });
  return (
    <View style={[styles.piece, { left: x, top: y }]}>
      <Animated.View style={[styles.ring, { width: reach * 2, height: reach * 2, borderRadius: reach, left: -reach, top: -reach }, ring]} />
      {SPARKS.map((s, i) => (
        <Dot key={i} {...s} reach={reach} pulse={pulse} />
      ))}
    </View>
  );
}

function Dot({ angle, far, gold, reach, pulse }: (typeof SPARKS)[number] & { reach: number; pulse: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = pulse.get();
    const out = reach * (0.35 + p * 0.95 * far);
    return {
      opacity: p === 0 ? 0 : Math.min(1, (1 - p) * 2),
      transform: [
        { translateX: Math.cos(angle) * out }, { translateY: Math.sin(angle) * out }, { rotate: `${angle}rad` },
        { scaleX: 1 + (1 - p) * 1.6 }, { scale: 1 - p * 0.5 },
      ],
    };
  });
  return <Animated.View style={[styles.dot, { backgroundColor: gold ? colors.gold : "#fff" }, style]} />;
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 30, overflow: "hidden" },
  curtain: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: SPLASH_COLOR },
  piece: { position: "absolute", left: 0, top: 0, width: 0, height: 0 },
  front: { zIndex: 2 },
  face: { position: "absolute" },
  ring: { position: "absolute", borderColor: colors.gold },
  dot: { position: "absolute", left: -5, top: -3, width: 10, height: 6, borderRadius: 3 },
});
