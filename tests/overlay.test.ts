import assert from "node:assert/strict";
import { test } from "node:test";

import { CLOSE_GRACE_MS, OPEN_LIMIT_MS, watchOverlay, withTimeout } from "../services/overlay.ts";

const fakeApp = () => {
  const listeners = new Set<(state: string) => void>();
  return {
    addEventListener: (_: "change", listener: (state: string) => void) => {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    },
    go: (state: string) => [...listeners].forEach((listener) => listener(state)),
    count: () => listeners.size,
  };
};

const setup = (t: { mock: { timers: { enable: (o: object) => void } } }) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const app = fakeApp();
  const gone: boolean[] = [];
  return { app, gone, watch: watchOverlay(app, (seen) => gone.push(seen)) };
};

test("volver a la app sin aviso de cierre da el anuncio por terminado, una sola vez", (t) => {
  const { app, gone } = setup(t);
  app.go("background");
  t.mock.timers.tick(OPEN_LIMIT_MS * 10);
  assert.deepEqual(gone, [], "a la vista puede durar lo que haga falta");
  app.go("active");
  t.mock.timers.tick(CLOSE_GRACE_MS - 1);
  assert.deepEqual(gone, []);
  t.mock.timers.tick(1);
  assert.deepEqual(gone, [true]);
  assert.equal(app.count(), 0);
  app.go("background");
  app.go("active");
  t.mock.timers.tick(OPEN_LIMIT_MS);
  assert.deepEqual(gone, [true]);
});

test("si el cierre llega a tiempo, la vigilancia no hace nada", (t) => {
  const { app, gone, watch } = setup(t);
  watch.opened();
  app.go("background");
  app.go("active");
  watch.stop();
  t.mock.timers.tick(OPEN_LIMIT_MS);
  assert.deepEqual(gone, []);
  assert.equal(app.count(), 0);
});

test("volver un instante y taparse otra vez no lo cierra", (t) => {
  const { app, gone } = setup(t);
  app.go("background");
  app.go("active");
  t.mock.timers.tick(CLOSE_GRACE_MS - 1);
  app.go("background");
  t.mock.timers.tick(OPEN_LIMIT_MS);
  assert.deepEqual(gone, []);
});

test("un anuncio que nunca aparece deja de esperarse", (t) => {
  const { gone } = setup(t);
  t.mock.timers.tick(OPEN_LIMIT_MS);
  assert.deepEqual(gone, [false]);
});

test("una espera sin respuesta termina con el valor de reserva", async (t) => {
  assert.equal(await withTimeout(Promise.resolve("ok"), 1000, "tarde"), "ok");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const slow = withTimeout(new Promise<string>(() => {}), 1000, "tarde");
  t.mock.timers.tick(1000);
  assert.equal(await slow, "tarde");
});
