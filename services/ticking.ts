/** Lo que el tic tac necesita de un reproductor; sin expo, para poder probarlo. */
export type TickPlayer = { loop: boolean; play: () => void; pause: () => void; seekTo: (seconds: number) => unknown };

/**
 * Lo que dura la pista final (assets/sounds/tickRun.mp3): a un golpe por segundo y, en los últimos 40, acelerando sin
 * saltos hasta cero. Cubre entero el nivel más largo: el bucle solo hace falta si se compra tiempo extra.
 */
export const RUN_MS = 90_000;
/** El bucle tranquilo (assets/sounds/tick.wav): tic y tac, un segundo cada uno. */
export const LOOP_MS = 2000;
/** Si la pista final se pide con este retraso o menos, se toca desde el principio para no cortar el primer golpe. */
const ONSET_MS = 120;

/**
 * Qué suena con `left` ms por delante y desde qué punto. Los golpes caen siempre en los segundos justos del reloj, así
 * que el bucle y la pista final empalman en el mismo compás: el cambio no se oye.
 */
export const tickPlan = (left: number) => {
  if (left <= 0) return null;
  if (left > RUN_MS) {
    return { track: "loop", at: (LOOP_MS - ((left - RUN_MS) % LOOP_MS)) % LOOP_MS, next: left - RUN_MS } as const;
  }
  const at = RUN_MS - left;
  return { track: "run", at: at <= ONSET_MS ? 0 : at, next: null } as const;
};

/** El tic tac de la partida. Sigue la hora a la que se acaba el tiempo: al cambiar (tiempo extra) o al volver a la app, se recoloca. */
export const createTicking = (
  getPlayer: (track: "loop" | "run") => TickPlayer,
  /** Envuelve lo que se hace con los reproductores: un fallo de sonido nunca debe parar la partida. */
  quietly: (action: () => unknown) => void = (action) => void action()
) => {
  const state = { endsAt: null as number | null, enabled: true, active: true };
  let playing: TickPlayer | null = null;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  const sync = () => {
    clearTimeout(timeout);
    const plan = state.endsAt !== null && state.enabled && state.active ? tickPlan(state.endsAt - Date.now()) : null;
    const player = plan && getPlayer(plan.track);
    if (playing && playing !== player) playing.pause();
    playing = player;
    if (!plan || !player) return;
    player.loop = plan.track === "loop";
    quietly(() => player.seekTo(plan.at / 1000));
    player.play();
    if (plan.next !== null) timeout = setTimeout(() => quietly(sync), plan.next);
  };

  return {
    set: (change: Partial<typeof state>) => {
      // Sin cambios no se toca: recolocarlo a media marcha se oiría.
      const keys = Object.keys(change) as (keyof typeof state)[];
      if (keys.every((key) => state[key] === change[key])) return;
      Object.assign(state, change);
      sync();
    },
  };
};
