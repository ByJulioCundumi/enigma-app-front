import { useEffect, useEffectEvent, useState } from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { FLIGHT_MS, HANDS, LAUNCH_MS, pathAt, type Shot, type Spot } from "@/data/garyShot";
import { FALL_MS, HIT_MS, POKE_MS, STICK_MS, SWING_MS, touchAt, TUGS, type Gag } from "@/data/garyStick";
import { useScreen } from "@/hooks/useScreen";
import { playEffect, type Effect } from "@/services/sound";
import GaryBurst from "./GaryBurst";
import type { GarySide } from "./GaryStage";
import GaryStick from "./GaryStick";
import Tile from "./Tile";
import { colors } from "./theme";

type Props = {
  shot: Shot;
  /** Dónde está Gary: su lado, lo que mide y lo que lo separa del canto. */
  side: GarySide;
  size: number;
  inset: number;
  /** El borde por el que se asoma, y lo que hay que alcanzar: se miden al soltar, cuando ya está todo en su sitio. */
  edge: () => ViewInstance | null;
  target: () => ViewInstance | null;
  /** Gary ya está con otra cosa. */
  gone: boolean;
};

/** Una medida de la pantalla, contada desde la esquina de `layer` y sin la ampliación de las tabletas. */
const within = (view: ViewInstance, layer: ViewInstance, scale: number) => {
  const a = view.getBoundingClientRect(), b = layer.getBoundingClientRect();
  return { x: (a.x - b.x) / scale, y: (a.y - b.y) / scale, width: a.width / scale, height: a.height / scale };
};

/**
 * Lo que sale volando de las manos de Gary con una pista: la letra, en dorado, hacia su casilla; o la bolita del tirachinas hacia
 * la tecla que sobra; o el palo con el que golpea la pista oculta. Va por encima de todo y no se puede tocar. Al llegar desaparece: lo demás lo hacen la casilla y la tecla.
 */
export default function GaryShot({ shot, side, size, inset, edge, target, gone }: Props) {
  const { scale } = useScreen();
  const [layer, setLayer] = useState<ViewInstance | null>(null);
  const [way, setWay] = useState<{ from: Spot; to: Spot; hat: Spot; width: number; height: number; /** Cuándo sale el palo. */ start: number } | null>(null);
  const [landed, setLanded] = useState(false);
  const flight = useSharedValue(0);
  const burst = useSharedValue(0);

  const toss = shot.kind === "toss", gag = shot.gag;
  const aimed = useEffectEvent((start: number) => {
    const border = edge(), aim = target();
    if (!layer || !border || !aim) return;
    const line = within(border, layer, scale), goal = within(aim, layer, scale), hand = HANDS[shot.kind];
    const corner = side === "left" ? line.x + inset : line.x + line.width - inset - size;
    setWay({
      start,
      from: { x: corner + size * (side === "left" ? 1 - hand.x : hand.x), y: line.y - size * hand.y },
      hat: { x: corner + size / 2, y: line.y - size * HAT },
      to: { x: goal.x + goal.width / 2, y: goal.y + goal.height / 2 },
      width: goal.width, height: goal.height,
    });
    if (shot.kind === "whack") return;
    flight.set(withTiming(1, { duration: FLIGHT_MS[shot.kind], easing: toss ? Easing.linear : Easing.in(Easing.quad) }));
    burst.set(withDelay(FLIGHT_MS[shot.kind], withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })));
  });
  useEffect(() => {
    const { kind } = shot;
    const start = Date.now() + STICK_MS;
    const timers = kind === "whack" ? [
      setTimeout(() => aimed(start), STICK_MS - AIM_EARLY_MS),
      ...NOISES[gag ?? "boing"].map(([at, sound]) => setTimeout(() => playEffect(sound), STICK_MS + at)),
    ] : [
      setTimeout(() => aimed(0), LAUNCH_MS),
      setTimeout(() => playEffect(kind === "sling" ? "garySling" : "garyToss"), LAUNCH_MS),
      setTimeout(() => {
        setLanded(true);
        playEffect(LANDING[kind]);
      }, LAUNCH_MS + FLIGHT_MS[kind]),
    ];
    return () => timers.forEach(clearTimeout);
    // Cada lanzamiento es suyo y no cambia: solo se prepara una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot.id]);

  const body = useAnimatedStyle(() => {
    if (!way) return { opacity: 0 };
    const p = flight.get();
    const { x, y } = pathAt(p, way.from, way.to, toss);
    // La letra sale pequeña, da una vuelta en el aire y llega con el tamaño de su casilla.
    return {
      opacity: 1,
      transform: [{ translateX: x }, { translateY: y }, { rotate: toss ? `${(p - 1) * 360}deg` : "0deg" }, { scale: toss ? 0.5 + p * 0.5 : 1 }],
    };
  });
  const ring = useAnimatedStyle(() => {
    const p = burst.get();
    if (!way) return { opacity: 0 };
    return { opacity: p === 0 ? 0 : 1 - p, transform: [{ translateX: way.to.x }, { translateY: way.to.y }, { scale: 0.4 + p * 1.1 }] };
  });

  return (
    <View ref={setLayer} style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {way && gag && (
        <>
          {/* El fogonazo, detrás del palo. */}
          {gag !== "miss" && <GaryBurst at={way.to} start={way.start + HIT_MS} />}
          <GaryStick hand={way.from} goal={way.to} hat={way.hat} side={side} fist={size * FIST} gag={gag} start={way.start} gone={gone} />
          {gag === "snap" && <GaryBurst small at={way.hat} start={way.start + HIT_MS + FALL_MS} />}
        </>
      )}
      {way && !landed && !gag && (
        <Animated.View style={[styles.flying, body]}>
          {toss ? (
            <View style={{ marginLeft: -way.width / 2, marginTop: -way.height / 2 }}>
              <Tile flat size={way.width} height={way.height} look="gold" letter={shot.letter} letterSize={Math.min(way.width * 0.74, way.height * 0.6)} />
            </View>
          ) : (
            <View style={styles.ball} />
          )}
        </Animated.View>
      )}
      {way && !toss && !gag && <Animated.View style={[styles.flying, ring]}><View style={styles.ring} /></Animated.View>}
    </View>
  );
}

/** Lo que suena al llegar. */
const LANDING = { toss: "key", sling: "remove" } as const;
/** Lo que suena con el palo, y cuándo (ms desde que empieza a salir). */
const NOISES: Record<Gag, readonly (readonly [at: number, sound: Effect])[]> = {
  boing: [[0, "garyTug"], [TUGS[2].at, "garyPop"], [SWING_MS, "garyToss"], [HIT_MS, "garyWhack"], [HIT_MS + 30, "garyBoing"]],
  snap: [[0, "garyTug"], [TUGS[2].at, "garyPop"], [SWING_MS, "garyToss"], [HIT_MS, "garyWhack"], [HIT_MS + 20, "garySnap"]],
  miss: [[0, "garyTug"], [SWING_MS, "garyToss"], [POKE_MS, "garyPop"], [touchAt("miss"), "garyPoke"]],
};
/** Su mano, respecto a lo que mide él. */
const FIST = 0.1;
/** Lo alto de su sombrero, en partes del dibujo. */
const HAT = 0.96;
/** Se mide un poco antes de que salga el palo. */
const AIM_EARLY_MS = 90;

const BALL = 13;
const RING = 58;
const styles = StyleSheet.create({
  // Un punto: lo que lleva dentro va centrado en él.
  flying: { position: "absolute", left: 0, top: 0, width: 0, height: 0 },
  ball: {
    position: "absolute", left: -BALL / 2, top: -BALL / 2, width: BALL, height: BALL, borderRadius: BALL / 2, backgroundColor: colors.gold,
    borderWidth: 2, borderColor: colors.navy,
  },
  ring: {
    position: "absolute", left: -RING / 2, top: -RING / 2, width: RING, height: RING, borderRadius: RING / 2, borderWidth: 5, borderColor: colors.gold,
  },
});
