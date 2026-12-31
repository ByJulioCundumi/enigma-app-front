import assert from "node:assert/strict";
import { test } from "node:test";

import { garySize, isTight, LOW_REST, PEEK_REST, talkHeight } from "../data/garyFit.ts";

test("Gary mide lo mismo en cualquier teléfono o tableta, algo menos si la pantalla es baja", () => {
  assert.deepEqual([640, 789, 790, 915, 1280].map(garySize), [80, 80, 96, 96, 96]);
});

test("callado enseña el bigote y no la boca; agachado, los ojos", () => {
  // En el dibujo el bigote acaba hacia 0.70 de su alto, y debajo está la boca. Escondido baja 1.05 veces su alto.
  const seen = (rest: number) => 1 - (1 - rest) * 1.05;
  assert.ok(seen(PEEK_REST) > 0.68 && seen(PEEK_REST) < 0.71, `${seen(PEEK_REST)}`);
  assert.ok(seen(LOW_REST) > 0.58 && seen(LOW_REST) < 0.64, `${seen(LOW_REST)}`);
});

test("el lema va más pequeño solo en los teléfonos pequeños", () => {
  // El alto ya reducido o ampliado: uno de 360x640 y otro de 411x731 dan unos 760; uno normal o una tableta, 800 o más.
  assert.deepEqual([760, 761, 800, 820, 915].map(isTight), [true, true, false, false, false]);
});

test("lo que dice sale de su cara y no de los pies, aunque sea una línea", () => {
  // Las burbujas quedan unos 9 puntos por debajo del centro de la nube.
  for (const size of [80, 96]) assert.ok(talkHeight(size) / 2 - 9 >= size * 0.33, `${size}`);
});
