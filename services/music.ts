/** Lo que la música necesita de un reproductor; sin expo, para poder probarlo. */
export type MusicPlayer = { loop: boolean; play: () => void; pause: () => void };

type Options<Track extends string> = {
  tracks: readonly Track[];
  getPlayer: (track: Track) => MusicPlayer;
  /** Pide o suelta el audio del teléfono. Hay que esperarlo antes de tocar. */
  claimAudio: (exclusive: boolean) => Promise<unknown>;
};

/**
 * Decide qué música suena. Solo hay una a la vez: antes de tocar una pista se pausan
 * las demás, y si algo cambia mientras se espera al teléfono gana lo último pedido.
 */
export const createMusic = <Track extends string>({ tracks, getPlayer, claimAudio }: Options<Track>) => {
  const players = new Map<Track, MusicPlayer>();
  const state = { track: null as Track | null, enabled: true, active: true };
  let claimed: boolean | null = null;
  let turn = 0;

  const sync = async () => {
    const mine = ++turn;
    const audible = state.enabled && state.active;
    const wanted = audible ? state.track : null;
    for (const track of tracks) if (track !== wanted) players.get(track)?.pause();

    if (claimed !== audible) {
      claimed = audible;
      pending = claimAudio(audible).catch(() => {});
    }
    await pending;
    if (mine !== turn || !wanted) return;

    let player = players.get(wanted);
    if (!player) players.set(wanted, (player = getPlayer(wanted)));
    player.loop = true;
    player.play();
  };
  let pending: Promise<unknown> = Promise.resolve();

  return {
    set: (change: Partial<typeof state>) => {
      Object.assign(state, change);
      return sync();
    },
  };
};
