import assert from "node:assert/strict";
import { test } from "node:test";
import { countTry, keepTime, pastTime, triesOf, tryId, type Tries } from "../data/tries.ts";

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

test("el tiempo de las partidas anteriores se suma y el del nivel siguiente empieza en cero", () => {
  const id = tryId(order, 4);
  let tries = countTry({}, "es", id);
  assert.equal(pastTime(tries, "es", id), 0);
  // Al dejar la app y otra vez al perder: vale lo último, no se suma dos veces.
  tries = keepTime(keepTime(tries, "es", id, 20), "es", id, 90);
  assert.equal(pastTime(tries, "es", id), 0);
  tries = countTry(tries, "es", id);
  assert.equal(pastTime(tries, "es", id), 90);
  tries = countTry(keepTime(tries, "es", id, 30), "es", id);
  assert.equal(pastTime(tries, "es", id), 120);
  // Cerró la app sin que diera tiempo a apuntarlo: no se pierde lo de antes.
  tries = countTry(tries, "es", id);
  assert.deepEqual([pastTime(tries, "es", id), triesOf(tries, "es", id)], [120, 4]);
  const after = tryId(order, 5);
  assert.equal(pastTime(countTry(tries, "es", after), "es", after), 0);
});

test("lo guardado por una versión anterior no trae tiempo, y el de otro nivel no se apunta", () => {
  const id = tryId(order, 4);
  const old: Tries = { es: { id, count: 2 } };
  assert.equal(pastTime(old, "es", id), 0);
  assert.equal(pastTime(countTry(old, "es", id), "es", id), 0);
  assert.equal(keepTime(old, "es", tryId(order, 5), 40), old);
});
