import assert from "node:assert/strict";
import { test } from "node:test";
import { ENERGY_COST, LEVEL_REWARD } from "../data/energy.ts";
import { BLIND_BONUS, HIDDEN_FROM, hiddenClues, revealPrice } from "../data/hidden.ts";

test("pistas ocultas: ninguna al empezar y, después, una, dos (en diagonal) o tres al azar, pero fijas en cada partida", () => {
  for (const seed of [1, 2, 815251367, 2 ** 31 - 1]) {
    for (let n = 1; n < HIDDEN_FROM; n++) assert.equal(hiddenClues(seed, n).length, 0);
    const sets = new Map<string, number>();
    const counts = [0, 0, 0, 0];
    let without = 0;
    for (let n = HIDDEN_FROM; n < HIDDEN_FROM + 9996; n++) {
      const hidden = hiddenClues(seed, n);
      assert.equal(hiddenClues(seed, n), hidden);
      without = hidden.length ? 0 : without + 1;
      assert.ok(without <= 2);
      counts[hidden.length]++;
      if (hidden.length > 0) sets.set(hidden.join(), (sets.get(hidden.join()) ?? 0) + 1);
    }
    // La mitad de los niveles, y por igual los de una, dos y tres.
    assert.deepEqual(counts, [4998, 1666, 1666, 1666]);
    // Salen las diez combinaciones, sin dos en la misma fila o columna y sin que ninguna se repita mucho más que las demás.
    assert.deepEqual([...sets.keys()].sort(), ["0", "0,1,2", "0,1,3", "0,2", "0,2,3", "1", "1,2,3", "1,3", "2", "3"]);
    for (const [set, times] of sets) {
      const expected = set.length === 3 ? 833 : 416.5;
      assert.ok(Math.abs(times - expected) < 100, `${set}: ${times}`);
    }
  }
  // Dos partidas distintas no tienen las mismas.
  const of = (seed: number) => Array.from({ length: 60 }, (_, i) => hiddenClues(seed, i + 4).join()).join("|");
  assert.notEqual(of(1), of(2));
});

test("voltear cuesta 5, 10 y 20, y acertar a ciegas no da más energía de la que cuesta jugar", () => {
  assert.deepEqual([revealPrice(0), revealPrice(1), revealPrice(2)], [5, 10, 20]);
  assert.ok(LEVEL_REWARD + BLIND_BONUS <= ENERGY_COST);
});
