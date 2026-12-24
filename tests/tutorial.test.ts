import assert from "node:assert/strict";
import { test } from "node:test";
import { isFull, nextKey, sceneAt, TUTORIAL_STEPS, tutorialKeys } from "../data/tutorial.ts";

const fillers = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
const at = (name: (typeof TUTORIAL_STEPS)[number]) => TUTORIAL_STEPS.indexOf(name);

test("la partida simulada acaba con la palabra completa, sea corta, larga o con letras repetidas", () => {
  for (const word of ["AB", "AA", "CASA", "MANZANA", "ABCDEFGHIJKLM"]) {
    const letters = Array.from(word);
    const keys = tutorialKeys(letters, fillers, (l) => [...l].reverse());
    assert.ok(keys.length >= 12 || letters.length < 9);
    for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
      const scene = sceneAt(i, letters, keys);
      // Mientras haya que escribir, siempre hay una tecla que tocar.
      if (["type", "finish"].includes(TUTORIAL_STEPS[i])) assert.ok(nextKey(scene, letters) >= 0, `${word} ${TUTORIAL_STEPS[i]}`);
      assert.ok(scene.energy > 0);
    }
    const end = sceneAt(at("done"), letters, keys);
    assert.ok(isFull(end));
    assert.equal(end.boxes.join(""), word);
    // Solo se ha tachado una, y no es de la palabra.
    const removed = end.keys.filter((k) => k.removed);
    assert.equal(removed.length, 1);
    assert.ok(!letters.includes(removed[0].letter));
  }
});

test("los precios del tutorial son los de la partida", () => {
  const letters = Array.from("CASA");
  const keys = tutorialKeys(letters, fillers, (l) => l);
  const energy = (name: (typeof TUTORIAL_STEPS)[number]) => sceneAt(at(name), letters, keys).energy;
  assert.deepEqual([energy("hidden"), energy("type"), energy("discard"), energy("time"), energy("share"), energy("done")], [50, 45, 40, 30, 25, 26]);
});
