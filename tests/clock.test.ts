import assert from "node:assert/strict";
import { test } from "node:test";

import { secondsLeft } from "../data/clock.ts";

test("el reloj sigue corriendo aunque nadie lo mire", () => {
  const clock = { endsAt: 100_000, total: 60 };
  assert.equal(secondsLeft(clock, 40_000), 60);
  assert.equal(secondsLeft(clock, 75_000), 25);
  assert.equal(secondsLeft(clock, 99_001), 1);
  assert.equal(secondsLeft(clock, 100_000), 0);
  assert.equal(secondsLeft(clock, 10 ** 12), 0);
});

test("sin empezar queda todo el tiempo, y atrasar el teléfono no da más", () => {
  assert.equal(secondsLeft({ endsAt: null, total: 75 }, 5), 75);
  assert.equal(secondsLeft({ endsAt: 10 ** 12, total: 75 }, 0), 75);
});
