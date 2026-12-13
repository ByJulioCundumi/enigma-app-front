import assert from "node:assert/strict";
import { test } from "node:test";
import { levelIdAt, ORDER_BLOCK } from "../data/levels.ts";

const ids = (total: number, order: { seed: number; base: number }) =>
  Array.from({ length: total }, (_, i) => levelIdAt(i, total, order));

test("cada jugador ve todos los niveles una vez, en su propio orden", () => {
  const a = ids(1500, { seed: 1, base: 0 });
  const b = ids(1500, { seed: 2, base: 0 });
  assert.deepEqual([...a].sort((x, y) => x - y), Array.from({ length: 1500 }, (_, i) => i));
  assert.notDeepEqual(a.slice(0, 20), b.slice(0, 20));
  assert.deepEqual(a, ids(1500, { seed: 1, base: 0 }));
});

test("los niveles ya jugados en orden fijo no se repiten", () => {
  const order = ids(1500, { seed: 5, base: 37 });
  assert.deepEqual(order.slice(0, 37), Array.from({ length: 37 }, (_, i) => i));
  assert.ok(order.slice(37).every((id) => id >= 37));
  assert.equal(new Set(order).size, 1500);
});

test("añadir niveles al final no cambia el orden de los bloques completos", () => {
  const before = ids(1500, { seed: 3, base: 0 });
  const after = ids(1500 + ORDER_BLOCK, { seed: 3, base: 0 });
  assert.deepEqual(after.slice(0, 1500), before);
});
