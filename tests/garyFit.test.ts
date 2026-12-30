import assert from "node:assert/strict";
import { test } from "node:test";

import { garyFit, garySize } from "../data/garyFit.ts";

/** El alto del tablero como lo pide el inicio (cardSize en LevelCard). */
const wanted = (width: number, area: number) => Math.max(150, Math.min(Math.min(width, 460) * 0.86 * 0.9, area * 0.88, 430));
/** Alto de pantalla, y ancho y alto libres: móviles de 360x640 a 412x915 y tabletas de pie y tumbadas. */
const screens = [[640, 332, 290], [740, 332, 335], [800, 332, 385], [732, 384, 320], [915, 384, 500], [1280, 560, 800], [800, 560, 365]];

test("Gary mide lo mismo en cualquier teléfono o tableta, algo menos si la pantalla es baja", () => {
  assert.deepEqual([640, 789, 790, 915, 1280].map(garySize), [80, 80, 96, 96, 96]);
});

test("el tablero cabe siempre con el sitio de Gary encima, y encoge un 14 % como mucho", () => {
  for (const [screen, width, area] of screens) {
    const want = wanted(width, area);
    const { above, height } = garyFit(area, want, garySize(screen));
    assert.ok(above + height <= area, `${width}x${area}`);
    assert.ok(height >= want * 0.86, `${width}x${area}: ${height} de ${want}`);
  }
});

test("donde sobra alto, el tablero queda centrado y entero", () => {
  assert.deepEqual(garyFit(500, 300, 96), { above: 100, height: 300 });
});
