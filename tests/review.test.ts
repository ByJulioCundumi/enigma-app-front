import assert from "node:assert/strict";
import { test } from "node:test";

import { NO_REVIEW, REVIEW_DAYS, REVIEW_FROM, REVIEW_LEVELS, reviewDue } from "../data/review.ts";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2027, 0, 10);

test("la reseña se pide a quien ya conoce el juego y acaba de ganar tres estrellas", () => {
  assert.equal(reviewDue(NO_REVIEW, REVIEW_FROM - 1, 3, now), false);
  assert.equal(reviewDue(NO_REVIEW, REVIEW_FROM, 2, now), false);
  assert.equal(reviewDue(NO_REVIEW, REVIEW_FROM, 3, now), true);
});

test("no se insiste: tienen que pasar los días y también los niveles", () => {
  const track = { at: now, solved: 20 };
  assert.equal(reviewDue(track, 21, 3, now + DAY), false);
  assert.equal(reviewDue(track, 20 + REVIEW_LEVELS, 3, now + 5 * DAY), false);
  assert.equal(reviewDue(track, 25, 3, now + REVIEW_DAYS * DAY), false);
  assert.equal(reviewDue(track, 20 + REVIEW_LEVELS, 3, now + REVIEW_DAYS * DAY), true);
  // Con el reloj del teléfono atrasado, tampoco.
  assert.equal(reviewDue(track, 500, 3, now - 400 * DAY), false);
});
