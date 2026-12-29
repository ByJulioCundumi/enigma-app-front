import assert from "node:assert/strict";
import { test } from "node:test";

import { cloudView } from "../data/cloudView.ts";

const base = { cloud: "ready", sync: "saved", ahead: false, fresh: false } as const;

test("con todo guardado no se ofrece ningún botón", () => {
  assert.equal(cloudView(base).action, null);
  assert.equal(cloudView({ ...base, sync: "saving", ahead: true }).action, null);
});

test("sin conectar: guardar si ya hay progreso, recuperar si el teléfono está vacío", () => {
  assert.equal(cloudView({ ...base, cloud: "signedOut" }).action, "connect");
  assert.equal(cloudView({ ...base, cloud: "signedOut", fresh: true }).action, "restore");
});

test("con progreso más avanzado en la nube se ofrece recuperarlo, nunca guardar encima", () => {
  for (const sync of ["pending", "saved", "error"] as const) assert.equal(cloudView({ ...base, sync, ahead: true }).action, "recover");
});

test("guardar con cambios pendientes y reintentar si falló; sin Play Juegos no hay botón", () => {
  assert.equal(cloudView({ ...base, sync: "pending" }).action, "save");
  assert.equal(cloudView({ ...base, sync: "error" }).action, "retry");
  for (const cloud of ["checking", "unavailable"] as const) assert.equal(cloudView({ ...base, cloud }).action, null);
});
