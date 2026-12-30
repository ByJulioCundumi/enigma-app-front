import assert from "node:assert/strict";
import { test } from "node:test";

import { coversMotto, garySize, talkHeight } from "../data/garyFit.ts";

test("Gary mide lo mismo en cualquier teléfono o tableta, algo menos si la pantalla es baja", () => {
  assert.deepEqual([640, 789, 790, 915, 1280].map(garySize), [80, 80, 96, 96, 96]);
});

test("el lema se aparta solo si Gary le tapa letras", () => {
  // Teléfono alto: callado o con las manos en algo no llega; hablando, su nube tampoco.
  for (const rest of [0, 0.65, 0.8, 0.89, 1]) assert.equal(coversMotto(100, 96, rest), false);
  // Uno de 360x800: callado cabe y con las manos ya no.
  assert.equal(coversMotto(64, 96, 0.8), false);
  assert.equal(coversMotto(64, 96, 0.89), true);
  // Pantalla baja: lo tapa siempre que asoma, y escondido nunca.
  assert.equal(coversMotto(19, 80, 0.65), true);
  assert.equal(coversMotto(19, 80, 0), false);
});

test("lo que dice sale de su cara y no de los pies, aunque sea una línea", () => {
  // Las burbujas quedan unos 9 puntos por debajo del centro de la nube.
  for (const size of [80, 96]) assert.ok(talkHeight(size) / 2 - 9 >= size * 0.33, `${size}`);
});
