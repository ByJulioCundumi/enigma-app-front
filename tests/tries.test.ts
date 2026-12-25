import assert from "node:assert/strict";
import { test } from "node:test";
import { countTry, triesOf, tryId, type Tries } from "../data/tries.ts";

const order = { seed: 7, resetAt: 0 };

test("cada partida del mismo nivel suma un intento y el siguiente empieza en uno", () => {
  const id = tryId(order, 4);
  let tries: Tries = {};
  assert.equal(triesOf(tries, "es", id), 1);
  for (let i = 0; i < 3; i++) tries = countTry(tries, "es", id);
  assert.equal(triesOf(tries, "es", id), 3);
  tries = countTry(tries, "es", tryId(order, 5));
  assert.equal(triesOf(tries, "es", tryId(order, 5)), 1);
});

test("los intentos van por idioma y no pasan a una partida empezada de cero", () => {
  const id = tryId(order, 0);
  let tries = countTry(countTry({}, "es", id), "es", id);
  tries = countTry(tries, "en", id);
  assert.deepEqual([triesOf(tries, "es", id), triesOf(tries, "en", id)], [2, 1]);
  assert.equal(triesOf(countTry(tries, "es", tryId({ seed: 7, resetAt: 99 }, 0)), "es", tryId({ seed: 7, resetAt: 99 }, 0)), 1);
});
