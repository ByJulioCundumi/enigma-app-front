import assert from "node:assert/strict";
import { test } from "node:test";

import { lookRound, type Look } from "../data/garyLooks.ts";

const CALM = ["lookUp", "lookLeft", "lookDown", "lookRight", "idle"];
const acts = (round: readonly Look[]) => round.map((l) => l.mood).filter((mood) => !CALM.includes(mood));

test("Gary en el inicio: cada ronda saca todos los gestos una sola vez y en otro orden", () => {
  const first = lookRound();
  const second = lookRound(first);
  assert.ok(acts(first).length >= 23);
  for (const round of [first, second]) assert.equal(new Set(acts(round)).size, acts(round).length);
  assert.deepEqual([...acts(first)].sort(), [...acts(second)].sort());
  assert.notDeepEqual(acts(first), acts(second));
});

test("nunca hace dos veces seguidas lo mismo, y entre una vez y otra de un gesto pasan al menos otros diez", () => {
  const all: Look[] = [];
  let round: Look[] = [];
  for (let i = 0; i < 300; i++) all.push(...(round = lookRound(round)));
  for (let i = 1; i < all.length; i++) assert.notEqual(all[i].mood, all[i - 1].mood);
  const seen = new Map<string, number>();
  acts(all).forEach((mood, i) => {
    assert.ok(i - (seen.get(mood) ?? -99) > 10, mood);
    seen.set(mood, i);
  });
});

test("tras cada gesto descansa con una mirada; solo bosteza, duerme y se estira de seguido", () => {
  const round = lookRound().map((l) => l.mood);
  round.forEach((mood, i) => {
    if (i === 0 || CALM.includes(mood) || CALM.includes(round[i - 1])) return;
    assert.ok(["yawn>nap", "nap>stretch"].includes(`${round[i - 1]}>${mood}`), `${round[i - 1]} > ${mood}`);
  });
});
