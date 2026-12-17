import assert from "node:assert/strict";
import { test } from "node:test";

import { createTicking, RUN_MS, tickPlan } from "../services/ticking.ts";

test("el bucle cae en los segundos justos y empalma con la pista final", () => {
  assert.deepEqual(tickPlan(RUN_MS + 2000), { track: "loop", at: 0, next: 2000 });
  assert.deepEqual(tickPlan(RUN_MS + 500), { track: "loop", at: 1500, next: 500 });
  assert.deepEqual(tickPlan(RUN_MS), { track: "run", at: 0, next: null });
  assert.deepEqual(tickPlan(RUN_MS - 40), { track: "run", at: 0, next: null });
  assert.deepEqual(tickPlan(10_000), { track: "run", at: RUN_MS - 10_000, next: null });
  assert.equal(tickPlan(0), null);
});

test("calla al quitarlo, sin sonido o fuera de la app, y vuelve en su sitio", () => {
  const log: string[] = [];
  const make = (name: string) => ({
    loop: false, play: () => log.push(`${name} play`), pause: () => log.push(`${name} pause`), seekTo: () => {},
  });
  const players = { loop: make("loop"), run: make("run") };
  const ticking = createTicking((track) => players[track]);
  ticking.set({ endsAt: Date.now() + 20_000 });
  ticking.set({ active: true });
  ticking.set({ active: false });
  ticking.set({ active: true });
  ticking.set({ endsAt: Date.now() + 150_000 });
  ticking.set({ enabled: false });
  ticking.set({ endsAt: null });
  assert.deepEqual(log, ["run play", "run pause", "run play", "run pause", "loop play", "loop pause"]);
});
