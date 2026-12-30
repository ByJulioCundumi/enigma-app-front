import assert from "node:assert/strict";
import { test } from "node:test";
import { ACHIEVEMENTS, isUnlocked, newlyUnlocked, unlockedCount, unpaid } from "../data/achievements.ts";
import { AD_REWARD, ENERGY_COST, LEVEL_REWARD } from "../data/energy.ts";
import { TOTAL_LEVELS } from "../data/levels.ts";
import { afterInvite, afterPlay, afterShare, afterSolve, bringsProgress, cleanMap, entryOf, freshProgress, mergeProgress, replay, solvedTotal, streakOn } from "../data/progress.ts";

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
  for (const kind of new Set(ACHIEVEMENTS.map((a) => a.kind))) {
    const family = ACHIEVEMENTS.filter((a) => a.kind === kind);
    assert.ok(family.every((a, i) => i === 0 || a.energy > family[i - 1].energy), kind);
  }
  // Completar el juego regala 5000. Los demás logros dan menos de lo que cuesta jugar todos los niveles (sin contar el extra por acertar a ciegas).
  assert.equal(ACHIEVEMENTS.find((a) => a.goal === TOTAL_LEVELS)?.energy, 5000);
  assert.ok(sum(ACHIEVEMENTS.filter((a) => a.goal < TOTAL_LEVELS)) < TOTAL_LEVELS * (ENERGY_COST - LEVEL_REWARD));
  // Los que caben en los 10 primeros niveles, jugando perfecto, no dan más que siete anuncios (hay 10 idiomas); con lo compartido en esos niveles, once.
  const early = ACHIEVEMENTS.filter((a) => a.goal <= 10 && a.kind !== "days" && a.kind !== "invites");
  assert.ok(sum(early.filter((a) => a.kind !== "shared")) <= AD_REWARD * 7);
  assert.ok(sum(early) <= AD_REWARD * 11);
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

test("los días seguidos jugando: el mismo no suma, saltarse uno empieza de nuevo y la mejor racha se queda", () => {
  const play = (p: ReturnType<typeof at>, ...days: [number, number][]) => days.reduce((q, [month, day]) => afterPlay(q, new Date(2027, month - 1, day, 23, 50)), p);
  const week = play(at(1), [1, 30], [1, 31], [1, 31], [2, 1]);
  assert.deepEqual([week.days, week.bestDays], [3, 3]);
  const later = play(week, [2, 3]);
  assert.deepEqual([later.days, later.bestDays], [1, 3]);
  assert.deepEqual(newlyUnlocked(play(at(1), [1, 30], [1, 31]), week).map((a) => a.id), ["days-3"]);
  // Las partidas guardadas antes no llevan estos datos.
  const { days, bestDays, lastDay, shared, lastShared, invites, lastInvite, ...old } = at(4);
  assert.equal(unlockedCount(old as ReturnType<typeof at>), 1);
  assert.deepEqual([play(old as ReturnType<typeof at>, [1, 1]).bestDays, afterShare(old as ReturnType<typeof at>, 5).shared], [1, 1]);
});

test("compartir: cada nivel cuenta una vez y el juego, una por día", () => {
  let p = afterShare(afterShare(at(3), 4), 4);
  assert.equal(p.shared, 1);
  p = afterShare(p, 5);
  const noon = new Date(2027, 0, 5, 12), night = new Date(2027, 0, 5, 23), next = new Date(2027, 0, 6, 1);
  p = afterInvite(afterInvite(afterInvite(p, noon), night), next);
  assert.deepEqual([p.shared, p.invites], [2, 2]);
  assert.deepEqual(newlyUnlocked(at(3), p).map((a) => a.id), ["shared-1", "invites-1"]);
});

test("al juntar dos copias, los días y lo compartido no se pierden; tras un borrado, sí", () => {
  const mine = { ...at(5), shared: 9, lastShared: 5, invites: 1, days: 4, bestDays: 6, lastDay: 300 };
  const theirs = { ...at(12), shared: 2, invites: 3, days: 2, bestDays: 2, lastDay: 200 };
  const both = mergeProgress({ es: mine }, { es: theirs }).es!;
  assert.deepEqual([both.level, both.shared, both.invites, both.days, both.bestDays, both.lastDay], [12, 9, 3, 4, 6, 300]);
  assert.equal(mergeProgress({ es: mine }, { es: at(0, 200) }).es?.shared, 0);
  assert.deepEqual(cleanMap(JSON.parse(JSON.stringify({ es: mine }))).es, mine);
});

test("la racha de días es del jugador: cambiar de idioma no la corta y sus logros se cobran una vez", () => {
  const es = { ...at(9), days: 3, bestDays: 5, lastDay: 100, invites: 2, lastInvite: 90, paid: { days: 3, levels: 1 } };
  const en = entryOf({ es }, "en", 7);
  assert.deepEqual([en.level, en.days, en.bestDays, en.lastDay, en.invites, en.paid], [0, 3, 5, 100, 2, { days: 3 }]);
  const next = { ...en, days: 1, lastDay: 200 };
  assert.deepEqual([entryOf({ es, en: next }, "es", 7).days, entryOf({ es, en: next }, "es", 7).bestDays], [1, 5]);
  assert.deepEqual([streakOn(es, 100), streakOn(es, 101), streakOn(es, 102)], [{ days: 3, today: true }, { days: 3, today: false }, { days: 0, today: false }]);
});
