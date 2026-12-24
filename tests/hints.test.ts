import assert from "node:assert/strict";
import { test } from "node:test";
import { spareKeys } from "../data/hints.ts";
import { buildKeyboard } from "../data/levels.ts";

const word = ["C", "A", "S", "A"];
const board = (letters: string) => Array.from(letters).map((letter) => ({ letter, used: false, removed: false }));
const empty = word.map(() => "");
const none = word.map(() => null);

test("la pista solo quita letras que sobran, también las copias de más", () => {
  assert.deepEqual(spareKeys(board("CASAXY"), word, empty, none), [4, 5]);
  // Tres A y la palabra usa dos: sobra una.
  assert.deepEqual(spareKeys(board("CASAA"), word, empty, none), [1, 3, 4]);
});

test("no quita una letra bien puesta; una de más mal puesta, sí", () => {
  const keys = board("CASAA");
  for (const i of [1, 3, 4]) keys[i].used = true;
  // A en la primera (mal) y en la segunda y la cuarta (bien).
  assert.deepEqual(spareKeys(keys, word, ["A", "A", "", "A"], [1, 3, null, 4]), [1]);
});

test("quitando una y otra vez quedan justo las letras de la palabra", () => {
  for (let n = 0; n < 200; n++) {
    const keys = buildKeyboard(word, ["A", "B", "C", "D", "E", "O", "S"]).map((letter) => ({ letter, used: false, removed: false }));
    for (;;) {
      const spare = spareKeys(keys, word, empty, none);
      if (spare.length === 0) break;
      keys[spare[Math.floor(Math.random() * spare.length)]].removed = true;
    }
    assert.deepEqual(keys.filter((k) => !k.removed).map((k) => k.letter).sort(), [...word].sort());
  }
});
