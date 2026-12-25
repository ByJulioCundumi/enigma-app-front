import assert from "node:assert/strict";
import { test } from "node:test";
import { ACHIEVEMENTS, isUnlocked, newlyUnlocked, unlockedCount, unpaid } from "../data/achievements.ts";
import { AD_REWARD, ENERGY_COST, LEVEL_REWARD } from "../data/energy.ts";
import { TOTAL_LEVELS } from "../data/levels.ts";
import { afterSolve, bringsProgress, cleanMap, freshProgress, mergeProgress, replay, solvedTotal } from "../data/progress.ts";

const at = (level: number, resetAt = 0) => ({ ...freshProgress(1, resetAt), level });

test("superar niveles suma avance, aciertos sin ayuda, rápidos y racha", () => {
  let p = freshProgress(5);
  p = afterSolve(p, { index: 0, perfect: true, seconds: 8 });
  p = afterSolve(p, { index: 1, perfect: false, seconds: 40 });
  assert.deepEqual([p.level, p.perfect, p.fast, p.streak, p.best], [2, 1, 1, 2, 2]);
  assert.equal(afterSolve(p, { index: 0, perfect: true, seconds: 1 }), p);
});

test("la nube y el teléfono se juntan idioma por idioma", () => {
  const merged = mergeProgress({ es: at(40), en: at(3) }, { es: at(12), en: at(9), fr: at(2) });
  assert.deepEqual([merged.es?.level, merged.en?.level, merged.fr?.level], [40, 9, 2]);
  assert.equal(bringsProgress({ es: at(40) }, { es: at(12) }), false);
  assert.equal(bringsProgress({ es: at(40) }, { fr: at(1) }), true);
});

test("lo borrado no vuelve de la nube, y un borrado en otro teléfono llega a este", () => {
  assert.equal(mergeProgress({ es: at(0, 200) }, { es: at(40) }).es?.level, 0);
  assert.equal(mergeProgress({ es: at(40) }, { es: at(0, 200) }).es?.level, 0);
  assert.equal(bringsProgress({ es: at(40) }, { es: at(0, 200) }), true);
});

test("la energía de los logros crece con su dificultad y no se cobra dos veces", () => {
  const sum = (list: readonly (typeof ACHIEVEMENTS)[number][]) => list.reduce((n, a) => n + a.energy, 0);
  for (const kind of ["levels", "perfect", "fast", "streak"]) {
    const family = ACHIEVEMENTS.filter((a) => a.kind === kind);
    assert.ok(family.every((a, i) => i === 0 || a.energy > family[i - 1].energy), kind);
  }
  // Completar el juego regala 5000. Los demás logros dan menos de lo que cuesta jugar todos los niveles (sin contar el extra por acertar a ciegas).
  assert.equal(ACHIEVEMENTS.find((a) => a.goal === TOTAL_LEVELS)?.energy, 5000);
  assert.ok(sum(ACHIEVEMENTS.filter((a) => a.goal < TOTAL_LEVELS)) < TOTAL_LEVELS * (ENERGY_COST - LEVEL_REWARD));
  // Los que caben en los 10 primeros niveles, jugando perfecto, no dan más que siete anuncios (hay 10 idiomas).
  assert.ok(sum(ACHIEVEMENTS.filter((a) => a.goal <= 10)) <= AD_REWARD * 7);
  const reset = freshProgress(3, 100, { levels: 50 });
  assert.deepEqual(unpaid(newlyUnlocked(reset, { ...reset, level: 10 }), reset), []);
  assert.deepEqual(unpaid(newlyUnlocked({ ...reset, level: 99 }, { ...reset, level: 100 }), reset).map((a) => a.id), ["levels-100"]);
  // Lo pagado en otro teléfono también cuenta, y sobrevive a la nube.
  assert.deepEqual(mergeProgress({ es: { ...at(5), paid: { levels: 1, fast: 10 } } }, { es: { ...at(12), paid: { levels: 10 } } }).es?.paid, { levels: 10, fast: 10 });
  assert.deepEqual(cleanMap({ es: { level: 5, seed: 2, paid: { levels: 1, fast: "x" } } }).es?.paid, { levels: 1 });
});

test("volver a jugar tras completar un idioma: desde el nivel 1, con los logros y sin pagarlos otra vez", () => {
  const done = { ...at(TOTAL_LEVELS), perfect: 300, best: 60, paid: { levels: TOTAL_LEVELS } };
  assert.equal(replay(at(50), 9, 100).level, 50); // Sin completarlo no se toca.
  const again = replay(done, 9, 100);
  assert.deepEqual([again.level, again.seed, again.wins, again.perfect, again.best], [0, 9, 1, 300, 60]);
  assert.equal(unlockedCount(again), unlockedCount(done));
  const next = afterSolve(again, { index: 0, perfect: false, seconds: 30 });
  assert.equal(next.level, 1);
  assert.deepEqual(newlyUnlocked(again, next), []);
  // La nube con la vuelta anterior no lo devuelve al final, y la vuelta nueva cuenta como progreso.
  assert.equal(mergeProgress({ es: again }, { es: done }).es?.level, 0);
  assert.equal(mergeProgress({ es: { ...again, resetAt: 0 } }, { es: done }).es?.wins, 1);
  assert.equal(bringsProgress({ es: done }, { es: again }), true);
  assert.ok(solvedTotal({ es: again }) > 0);
  assert.equal(cleanMap({ es: { ...again } }).es?.wins, 1);
});

test("la partida de la nube descarta idiomas y datos sin sentido", () => {
  const map = cleanMap({ es: { level: 5, seed: 2, base: 99 }, xx: { level: 1, seed: 1 }, en: { level: "a", seed: 1 } });
  assert.deepEqual(Object.keys(map), ["es"]);
  assert.equal(map.es?.base, 5);
});

test("logros: ids únicos, avisos solo de los nuevos y el último es completar el juego", () => {
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);
  assert.deepEqual(newlyUnlocked(at(9), at(10)).map((a) => a.id), ["levels-10"]);
  assert.deepEqual(newlyUnlocked(at(10), at(11)), []);
  assert.equal(unlockedCount(freshProgress(1)), 0);
  const all = ACHIEVEMENTS.filter((a) => a.kind === "levels").at(-1)!;
  assert.equal(all.goal, TOTAL_LEVELS);
  assert.ok(isUnlocked(all, at(TOTAL_LEVELS)));
});
