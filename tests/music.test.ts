import assert from "node:assert/strict";
import { test } from "node:test";
import { createMusic } from "../services/music.ts";

test("la de nivel superado empieza siempre desde el principio; la del inicio sigue donde iba", async () => {
  const log: string[] = [];
  const music = createMusic({
    tracks: ["home", "win"] as const,
    fromStart: ["win"],
    getPlayer: (track) => ({
      loop: false, play: () => log.push(`${track} play`), pause: () => {}, seekTo: (s: number) => log.push(`${track} a ${s}`),
    }),
    claimAudio: async () => {},
  });
  await music.set({ track: "home" });
  await music.set({ track: "win" });
  await music.set({ active: false });
  await music.set({ active: true });
  await music.set({ track: null });
  await music.set({ track: "win" });
  await music.set({ track: "home" });
  assert.deepEqual(log, ["home play", "win a 0", "win play", "win play", "win a 0", "win play", "home play"]);
});

const setup = () => {
  const playing = new Set<string>();
  const created: string[] = [];
  const claims: boolean[] = [];
  const release: (() => void)[] = [];
  let most = 0;
  const music = createMusic({
    tracks: ["home", "game"] as const,
    getPlayer: (track) => {
      created.push(track);
      return {
        loop: false,
        play: () => {
          playing.add(track);
          most = Math.max(most, playing.size);
        },
        pause: () => void playing.delete(track),
      };
    },
    claimAudio: (exclusive) => {
      claims.push(exclusive);
      return new Promise<void>((done) => release.push(done));
    },
  });
  const settle = async () => {
    release.splice(0).forEach((done) => done());
    await new Promise((done) => setImmediate(done));
  };
  return { music, playing, created, claims, settle, most: () => most };
};

test("solo suena una pista aunque se cambie muy rápido", async () => {
  const { music, playing, created, settle, most } = setup();
  for (let i = 0; i < 50; i++) {
    music.set({ track: i % 2 ? "game" : "home" });
    if (i % 7 === 0) await settle();
  }
  await settle();
  assert.deepEqual([...playing], ["game"]);
  assert.equal(most(), 1);
  assert.equal(created.length, 2);
});

test("salir y volver no duplica la música ni la deja sonando fuera", async () => {
  const { music, playing, created, settle, most } = setup();
  music.set({ track: "home" });
  await settle();
  for (let i = 0; i < 5; i++) {
    music.set({ active: false });
    assert.equal(playing.size, 0);
    music.set({ active: true });
    await settle();
  }
  assert.deepEqual([...playing], ["home"]);
  assert.deepEqual([created.length, most()], [1, 1]);
});

test("apagarla mientras arranca la deja en silencio y suelta el audio", async () => {
  const { music, playing, claims, settle } = setup();
  music.set({ track: "home" });
  music.set({ enabled: false });
  await settle();
  music.set({ track: "game" });
  await settle();
  assert.equal(playing.size, 0);
  assert.deepEqual(claims, [true, false]);
  music.set({ enabled: true });
  await settle();
  assert.deepEqual([...playing], ["game"]);
});
