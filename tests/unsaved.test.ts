import assert from "node:assert/strict";
import { test } from "node:test";

import { freshProgress } from "../data/progress.ts";
import { markOf, unsavedLevels } from "../data/unsaved.ts";

const at = (level: number, resetAt = 0) => ({ ...freshProgress(1, resetAt), level });

test("cuenta los niveles superados desde lo último que llegó a la nube, en todos los idiomas", () => {
  const mark = markOf({ es: at(10), en: at(4) });
  assert.equal(unsavedLevels({ es: at(10), en: at(4) }, mark), 0);
  assert.equal(unsavedLevels({ es: at(13), en: at(5) }, mark), 4);
  assert.equal(unsavedLevels({ es: at(10), en: at(4), fr: at(2) }, mark), 2);
});

test("si nunca se guardó, cuenta todo", () => {
  assert.equal(unsavedLevels({ es: at(7) }, {}), 7);
  assert.equal(unsavedLevels({}, {}), 0);
});

test("al empezar de cero solo cuenta lo nuevo", () => {
  assert.equal(unsavedLevels({ es: at(3, 99) }, markOf({ es: at(50) })), 3);
});
