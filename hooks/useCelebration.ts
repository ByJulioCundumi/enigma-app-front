import { useEffect, useEffectEvent, useState } from "react";

import { fanfareAt, finaleAt, musicAt, starLands } from "@/components/winTimes";
import { feel } from "@/services/haptics";
import { playEffect } from "@/services/sound";

const STAR_SOUNDS = ["star1", "star2", "star3"] as const;

/**
 * La celebración de nivel superado. Mientras `waiting` (sale un anuncio) no empieza: así nunca suena debajo de él ni se
 * queda a medias, y al volver se ve entera. `go`: ya empezó; `finale`: cayó el acorde final.
 */
export function useCelebration(stars: number, waiting: boolean, onMusic: () => void) {
  const [go, setGo] = useState(!waiting);
  const [finale, setFinale] = useState(false);
  if (!waiting && !go) setGo(true);
  const music = useEffectEvent(onMusic);

  useEffect(() => {
    if (!go) return;
    const at = (ms: number, action: () => void) => setTimeout(action, ms);
    const timers = [
      ...STAR_SOUNDS.slice(0, stars).map((sound, i) =>
        at(starLands(i), () => {
          playEffect(sound);
          feel("star");
        })
      ),
      at(fanfareAt(stars), () => playEffect("fanfare")),
      at(finaleAt(stars), () => {
        setFinale(true);
        feel("finale");
      }),
      at(musicAt(stars), () => music()),
    ];
    return () => timers.forEach(clearTimeout);
  }, [go, stars]);

  return { go, finale };
}
