import assert from "node:assert/strict";
import { test } from "node:test";
import { claimGift, GIFT_INTERVAL_MS, GIFT_REWARD, giftTime, settleEnergy } from "../data/energy.ts";

const base = { energy: 4, cooldownEndsAt: null };

test("el regalo de Plus está listo la primera vez y suma su energía", () => {
  const after = claimGift({ ...base, giftReadyAt: null }, 1000);
  assert.equal(after.energy, 4 + GIFT_REWARD);
  assert.equal(after.giftReadyAt, 1000 + GIFT_INTERVAL_MS);
});

test("no se puede reclamar dos veces antes del intervalo", () => {
  const once = claimGift({ ...base, giftReadyAt: null }, 1000);
  assert.equal(claimGift(once, 1000 + GIFT_INTERVAL_MS - 1), once);
  assert.equal(claimGift(once, 1000 + GIFT_INTERVAL_MS).energy, 4 + 2 * GIFT_REWARD);
});

test("si atrasan el reloj, la espera nunca pasa del intervalo", () => {
  assert.equal(giftTime({ ...base, giftReadyAt: 10 ** 12 }, 0), GIFT_INTERVAL_MS);
});

test("reclamar el regalo cancela la espera si ya alcanza para jugar", () => {
  const after = claimGift({ energy: 0, cooldownEndsAt: 5000, giftReadyAt: 0 }, 100);
  assert.equal(after.cooldownEndsAt, null);
});

test("el regalo es de 20 cada 30 segundos, y una espera guardada de 30 minutos se acorta", () => {
  assert.equal(GIFT_REWARD, 20);
  assert.equal(GIFT_INTERVAL_MS, 30_000);
  const old = settleEnergy({ ...base, giftReadyAt: 1000 + 30 * 60_000 }, 1000);
  assert.equal(old.giftReadyAt, 31_000);
  assert.equal(claimGift(old, 31_000).energy, 4 + GIFT_REWARD);
});

test("el precio de una ayuda se queda en el último pagado y vuelve a 5 tras 3 niveles sin usarla", async () => {
  const { FRESH_HELP, helpAfterSolve, helpPrice, helpStep } = await import("../data/energy.ts");
  // Nivel 1: dos pistas, a 5 y a 10.
  let track = FRESH_HELP;
  assert.equal(helpPrice(helpStep(track, 0)), 5);
  track = { last: helpStep(track, 0), clean: 0 };
  assert.equal(helpPrice(helpStep(track, 1)), 10);
  track = { last: helpStep(track, 1), clean: 0 };
  track = helpAfterSolve(track, true);
  // Nivel siguiente: sigue costando 10, lo último que pagó.
  assert.equal(helpPrice(helpStep(track, 0)), 10);
  // Dos niveles sin usarla: aún 10. Al tercero vuelve a 5.
  track = helpAfterSolve(track, false);
  track = helpAfterSolve(track, false);
  assert.equal(helpPrice(helpStep(track, 0)), 10);
  track = helpAfterSolve(track, false);
  assert.equal(helpPrice(helpStep(track, 0)), 5);
});
