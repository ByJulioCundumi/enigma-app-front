import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { GaryMood } from "@/components/Gary";
import { reactionTo, readingTime, type GaryReaction } from "@/data/gary";
import { feel } from "@/services/haptics";

const DIZZY_MS = 1900;
/** Lo que pasa escondido tras marearse. */
const HIDE_MS = 1300;

const MOODS: Record<GaryReaction, GaryMood> = {
  guess: "talk", clue: "read", team: "cheer", laugh: "laugh", wow: "wow", angry: "angry", dizzy: "dizzy",
};

type Now = { tap: number; kind: GaryReaction; line: string; hiding: boolean };

/**
 * Lo que hace Gary cuando lo tocan: cosquillas, susto o su respuesta; si insisten se enfada, se marea y se esconde un rato.
 * Con cada toque da un respingo al momento, pero termina lo que estaba haciendo antes de reaccionar otra vez.
 * `say`: su frase para cada reacción. `inRoom`: en la partida, donde ayuda. `busy`: está con otra cosa; solo da el respingo.
 */
export const useGaryTaps = (say: (kind: GaryReaction) => string, inRoom = false, busy = false) => {
  const [now, setNow] = useState<Now | null>(null);
  const [tap, setTap] = useState(0);
  /** Los toques seguidos, también los que llegan a media reacción. */
  const inRow = useRef(0);

  const react = () => {
    const kind = reactionTo(inRow.current, now?.kind, inRoom);
    setNow({ tap: inRow.current, kind, line: say(kind), hiding: false });
  };
  const finish = useEffectEvent(() => {
    if (now?.kind === "dizzy" && !now.hiding) return setNow({ ...now, hiding: true });
    if (now && !now.hiding && inRow.current > now.tap) return react();
    inRow.current = 0;
    setNow(null);
  });
  useEffect(() => {
    if (!now) return;
    const timer = setTimeout(() => finish(), now.hiding ? HIDE_MS : now.kind === "dizzy" ? DIZZY_MS : readingTime(now.line));
    return () => clearTimeout(timer);
  }, [now]);

  const touch = () => {
    // Mareado ya no se entera.
    if (now?.kind === "dizzy") return;
    feel("poke");
    setTap(tap + 1);
    if (busy) return;
    inRow.current++;
    if (!now) react();
  };
  /** `mood` y `line` valen por encima de lo demás; sin toques, undefined. `tap`: cuántos toques van, para el respingo. */
  return { touch, tap, mood: now ? MOODS[now.kind] : undefined, line: now && !now.hiding ? now.line : undefined, hiding: now?.hiding ?? false };
};
