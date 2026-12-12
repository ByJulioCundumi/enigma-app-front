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
  assert.deepEqual(migrateSavedGame(saved), {
    energy: { energy: 37, cooldownEndsAt: null },
    language: { language: "es" },
    music: { enabled: false },
    progress: { level: 999 },
    tutorial: { seen: true },
    vip: { isVip: true },
    _persist,
  });
});

test("instalación nueva, partida actual y datos dañados", () => {
  assert.equal(migrateSavedGame(undefined), undefined);
  const current = { progress: { level: 3 }, _persist: { version: SAVE_VERSION } };
  assert.equal(migrateSavedGame(current), current);
  const broken = migrateSavedGame({ energy: { energy: null }, topics: {}, _persist: { version: -1 } });
  assert.equal(broken.energy.energy, 10);
  assert.equal(broken.progress.level, 0);
  assert.ok(!("language" in broken));
});
