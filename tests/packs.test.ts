import assert from "node:assert/strict";
import { test } from "node:test";
import { ENERGY_PACKS, packExtra, packPlays } from "../data/energy.ts";

const [small, popular, large, best] = ENERGY_PACKS;

test("la ventaja de cada paquete sale de lo que cobra la tienda", () => {
  assert.deepEqual([small, popular, large, best].map((p) => packExtra(p, {})), [0, 5, 32, 65]);
  // Si en un país el grande sale al mismo precio por energía, no se anuncia nada.
  assert.equal(packExtra(best, { [small.id]: 10, [best.id]: 200 }), 0);
  assert.equal(packExtra(best, { [small.id]: 10, [best.id]: 100 }), 100);
  // Con la tienda conectada y un precio sin llegar, no se mezcla con el de referencia.
  assert.equal(packExtra(best, { [small.id]: 10 }), 0);
  assert.equal(packPlays(best), 2500);
});
