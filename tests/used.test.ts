import assert from "node:assert/strict";
import { test } from "node:test";

import { hintsOf, startBoard, usedIn, type Used } from "../data/used.ts";

const letters = ["G", "A", "T", "O"];
const deal = () => ["O", "X", "A", "G", "T", "Z"];

test("sin pistas guardadas el nivel empieza vacío", () => {
  const board = startBoard("GATO", letters, null, deal);
  assert.deepEqual(board.boxes, ["", "", "", ""]);
  assert.deepEqual(board.keys.map((k) => k.letter), deal());
  assert.equal(board.hints, 0);
});

test("la letra puesta y la descartada siguen donde quedaron, con el mismo teclado", () => {
  const first = startBoard("GATO", letters, null, deal);
  // Una pista puso la T (tecla 4) en la casilla 2 y otra descartó la X (tecla 1).
  const keys = first.keys.map((k, i) => (i === 4 ? { ...k, used: true, hinted: true } : i === 1 ? { ...k, removed: true } : k));
  const kept = hintsOf("GATO", keys, [false, false, true, false], [null, null, 4, null]);
  const again = startBoard("GATO", letters, kept, () => ["otro", "teclado"]);
  assert.deepEqual(again.boxes, ["", "", "T", ""]);
  assert.deepEqual(again.locked, [false, false, true, false]);
  assert.deepEqual(again.sources, [null, null, 4, null]);
  assert.deepEqual(again.keys.map((k) => k.letter), deal());
  assert.deepEqual(again.keys[4], { letter: "T", used: true, hinted: true, settled: true });
  assert.deepEqual(again.keys[1], { letter: "X", used: false, removed: true, settled: true });
  assert.equal(again.hints, 2);
  // Lo que el jugador escribió por su cuenta no se guarda; volver a guardar da lo mismo.
  assert.deepEqual(hintsOf("GATO", again.keys, again.locked, again.sources), kept);
});

test("si el nivel cambió de palabra, o es otro, no se aplican", () => {
  const kept = { word: "GATO", keys: deal(), placed: [{ box: 2, key: 4 }], removed: [1] };
  assert.equal(startBoard("PATO", ["P", "A", "T", "O"], kept, deal).hints, 0);
  const used: Used = { es: { id: "1:0:4", clues: [2], hints: kept } };
  assert.deepEqual(usedIn(used, "es", "1:0:4").clues, [2]);
  assert.deepEqual(usedIn(used, "es", "1:0:5"), { id: "1:0:5", clues: [], hints: null });
  assert.deepEqual(usedIn(used, "en", "1:0:4").clues, []);
});
