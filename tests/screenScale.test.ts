import assert from "node:assert/strict";
import { test } from "node:test";

import { garySize } from "../data/garyFit.ts";
import { uiScale } from "../data/screenScale.ts";

test("en los teléfonos, de pie o tumbados, la interfaz no cambia", () => {
  for (const [w, h] of [[320, 568], [360, 640], [360, 800], [412, 915], [480, 1040], [599, 1100], [915, 412]]) assert.equal(uiScale(w, h), 1);
});

test("en las tabletas crece, y por dentro queda la pantalla de un teléfono alto", () => {
  for (const [w, h] of [[600, 960], [768, 1024], [800, 1280], [834, 1194], [1024, 1366], [1200, 1920]]) {
    const scale = uiScale(w, h);
    assert.ok(scale > 1.15 && scale <= 2.4, `${w}x${h}: ${scale}`);
    assert.ok(w / scale >= 430 && h / scale >= 820, `${w}x${h}`);
    // Gary, con su tamaño de siempre, ampliado con todo lo demás.
    assert.equal(garySize(h / scale), 96);
  }
});

test("tumbada y baja, sin alto de sobra, no se amplía: no cabría", () => {
  assert.equal(uiScale(1280, 800), 1);
  assert.equal(uiScale(960, 600), 1);
});
