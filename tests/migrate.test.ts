import assert from "node:assert/strict";
import { test } from "node:test";
import { freshProgress } from "../data/progress.ts";
import { migrateSavedGame, SAVE_VERSION } from "../store/migrate.ts";

test("conserva la partida de la versión 1.0", () => {
  const _persist = { version: -1, rehydrated: true };
  const saved = {
    currentPage: { currentPage: "gameRoom" },
    energy: { energy: 37 },
    language: { language: "es" },
    music: { enabled: false },
    vip: { isVip: true, isVipModalOpen: true, restored: false },
    topics: { selectedTopic: "random", progress: { random: { currentLevel: 999, completed: true } } },
    timer: { startTimestamp: 1, endTimestamp: 2, extraTimeUsed: 0 },
    _persist,
  };
  assert.deepEqual(migrateSavedGame(saved, 7), {
    // El VIP antiguo recibe 500 de regalo y recarga rápida.
    energy: { energy: 537, cooldownEndsAt: null, fastRefill: true, credited: [] },
    language: { language: "es" },
    music: { enabled: false },
    // El avance único pasa al idioma en el que jugaba.
    progress: { seed: 7, langs: { es: { ...freshProgress(7), level: 999, base: 999 } } },
    tutorial: { seen: true },
    vip: { isVip: true },
    _persist,
  });
});

test("de la versión 1.1: orden propio desde el nivel actual", () => {
  const saved = {
    energy: { energy: 4, cooldownEndsAt: 123 },
    progress: { level: 42 },
    vip: { isVip: false },
    _persist: { version: 1 },
  };
  const out = migrateSavedGame(saved, 9, "fr");
  assert.deepEqual(out.progress, { seed: 9, langs: { fr: { ...freshProgress(9), level: 42, base: 42 } } });
  assert.deepEqual(out.energy, { energy: 4, cooldownEndsAt: 123, fastRefill: false, credited: [] });
});

test("de la versión 1.4: el avance se queda en su idioma, con su orden, y no se toca la energía", () => {
  const energy = { energy: 1, cooldownEndsAt: 55, fastRefill: true, credited: ["a"] };
  const out = migrateSavedGame(
    { energy, language: { language: "ja" }, progress: { level: 80, seed: 3, base: 10 }, vip: { isVip: true }, _persist: { version: 2 } }, 9
  );
  assert.deepEqual(out.progress, { seed: 3, langs: { ja: { ...freshProgress(3), level: 80, base: 10 } } });
  assert.deepEqual(out.energy, energy);
});

test("instalación nueva, partida actual y datos dañados", () => {
  assert.equal(migrateSavedGame(undefined), undefined);
  const current = { progress: { seed: 1, langs: {} }, _persist: { version: SAVE_VERSION } };
  assert.equal(migrateSavedGame(current), current);
  const broken = migrateSavedGame({ energy: { energy: null }, topics: {}, _persist: { version: -1 } });
  assert.equal(broken.energy.energy, 10);
  assert.deepEqual(broken.progress.langs, {});
  assert.ok(!("language" in broken));
});
