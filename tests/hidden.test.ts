import assert from "node:assert/strict";
import { test } from "node:test";
import { ENERGY_COST, LEVEL_REWARD } from "../data/energy.ts";
import { BLIND_BONUS, HIDDEN_FROM, hiddenClues, MAX_WITHOUT, revealPrice } from "../data/hidden.ts";

test("pistas ocultas: ninguna al empezar y, después, una o dos (en diagonal) al azar, pero fijas en cada partida", () => {
  for (const seed of [1, 2, 815251367, 2 ** 31 - 1]) {
    for (let n = 1; n < HIDDEN_FROM; n++) assert.equal(hiddenClues(seed, n).length, 0);
    const sets = new Map<string, number>();
    const counts = [0, 0, 0];
    assert.equal(MAX_WITHOUT, 1);
    let without = HIDDEN_FROM - 1;
    let row = 0;
    let longest = 0;
    for (let n = HIDDEN_FROM; n < HIDDEN_FROM + 9600; n++) {
      const hidden = hiddenClues(seed, n);
      assert.equal(hiddenClues(seed, n), hidden);
      without = hidden.length ? 0 : without + 1;
      row = hidden.length ? row + 1 : 0;
      longest = Math.max(longest, row);
      assert.ok(without <= MAX_WITHOUT, `nivel ${n}`);
      counts[hidden.length]++;
      if (hidden.length > 0) sets.set(hidden.join(), (sets.get(hidden.join()) ?? 0) + 1);
    }
    // Unos siete de cada diez niveles, y casi por igual los de una y los de dos. También salen en varios seguidos.
    const some = counts[1] + counts[2];
    assert.ok(some > 9600 * 0.68 && some < 9600 * 0.75, `${some}`);
    assert.ok(Math.abs(counts[1] - counts[2]) < some * 0.08, counts.join());
    assert.ok(longest >= 6);
    // Salen las seis combinaciones, sin dos en la misma fila o columna y sin que ninguna se repita mucho más que las demás.
    assert.deepEqual([...sets.keys()].sort(), ["0", "0,2", "1", "1,3", "2", "3"]);
    for (const [set, times] of sets) {
      const expected = set.length === 3 ? some / 4 : some / 8;
      assert.ok(Math.abs(times - expected) < expected * 0.2, `${set}: ${times}`);
    }
  }
  // Dos partidas distintas no tienen las mismas.
  const of = (seed: number) => Array.from({ length: 60 }, (_, i) => hiddenClues(seed, i + 4).join()).join("|");
  assert.notEqual(of(1), of(2));
});

test("voltear cuesta 5 y 10, y acertar a ciegas no da más energía de la que cuesta jugar", () => {
  assert.deepEqual([revealPrice(0), revealPrice(1)], [5, 10]);
  assert.ok(LEVEL_REWARD + BLIND_BONUS <= ENERGY_COST);
});
