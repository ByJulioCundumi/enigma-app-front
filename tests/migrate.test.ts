import assert from "node:assert/strict";
import { test } from "node:test";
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
    progress: { level: 999, seed: 7, base: 999 },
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
  const out = migrateSavedGame(saved, 9);
  assert.deepEqual(out.progress, { level: 42, seed: 9, base: 42 });
  assert.deepEqual(out.energy, { energy: 4, cooldownEndsAt: 123, fastRefill: false, credited: [] });
});

test("instalación nueva, partida actual y datos dañados", () => {
  assert.equal(migrateSavedGame(undefined), undefined);
  const current = { progress: { level: 3, seed: 1, base: 0 }, _persist: { version: SAVE_VERSION } };
  assert.equal(migrateSavedGame(current), current);
  const broken = migrateSavedGame({ energy: { energy: null }, topics: {}, _persist: { version: -1 } });
  assert.equal(broken.energy.energy, 10);
  assert.equal(broken.progress.level, 0);
  assert.ok(!("language" in broken));
});
