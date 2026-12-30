import assert from "node:assert/strict";
import { test } from "node:test";

import { landsAt, lasts, pathAt } from "../data/garyShot.ts";
import { BOUNCE_MS, FACES, FALL_MS, GAG_MS, HIT_MS, nextGag, pieceAt, STICK_MS, stickAt, stickTo, SWING_MS, touchAt } from "../data/garyStick.ts";

const GAGS = ["boing", "snap", "miss"] as const;

const from = { x: 250, y: 360 }, to = { x: 100, y: 450 };

test("lo que lanza Gary sale de su mano y llega justo a su sitio", () => {
  for (const arc of [true, false]) {
    assert.deepEqual(pathAt(0, from, to, arc), from);
    const end = pathAt(1, from, to, arc);
    assert.ok(Math.abs(end.x - to.x) < 0.01 && Math.abs(end.y - to.y) < 0.01);
  }
});

test("la letra hace un arco y la bolita va recta", () => {
  assert.deepEqual(pathAt(0.5, from, to, false), { x: 175, y: 405 });
  assert.ok(pathAt(0.5, from, to, true).y < 405 - 28);
});

test("el gesto dura más que el vuelo, y la pista no se hace esperar", () => {
  for (const kind of ["toss", "sling"] as const) assert.ok(landsAt(kind) < 1000 && landsAt(kind) < lasts({ id: 1, kind, at: 0 }));
  for (const gag of GAGS) assert.ok(landsAt("whack", gag) <= (gag === "miss" ? 1350 : 900) && landsAt("whack", gag) < lasts({ id: 1, kind: "whack", at: 0, gag }));
});

test("el palo llega a la tarjeta, a los dos lados, y al tomar impulso no le tapa la cara", () => {
  const hand = { x: 270, y: 350 };
  for (const goal of [{ x: 110, y: 200 }, { x: 250, y: 200 }, { x: 110, y: 330 }, { x: 250, y: 330 }]) {
    const { length, hit, back } = stickTo(hand, goal, "right"), a = (hit * Math.PI) / 180;
    assert.ok(Math.abs(hand.x + Math.cos(a) * length - goal.x) < 0.01 && Math.abs(hand.y + Math.sin(a) * length - goal.y) < 0.01);
    assert.ok(Math.abs(back - hit) >= 35 && back <= -82, `${hit} ${back}`);
    const other = stickTo({ x: -hand.x, y: hand.y }, { x: -goal.x, y: goal.y }, "left");
    assert.ok(Math.abs(other.hit - (-180 - hit)) < 0.01 && Math.abs(other.back - (-180 - back)) < 0.01);
  }
});

test("el golpe da en la tarjeta a su hora, y al fallar no la toca hasta el segundo intento", () => {
  const swing = stickTo({ x: 270, y: 350 }, { x: 110, y: 200 }, "right");
  for (const gag of GAGS) {
    const { turn, reach, bend } = stickAt(touchAt(gag), gag, swing);
    assert.ok(Math.abs(turn - swing.hit) < 0.5 && Math.abs(reach - 1) < 0.12 && Math.abs(bend) < 0.03, `${gag} ${turn} ${reach} ${bend}`);
    assert.equal(stickAt(0, gag, swing).reach, 0);
    assert.ok(Math.abs(stickAt(GAG_MS[gag], gag, swing).reach) < 0.001);
  }
  assert.ok(stickAt(HIT_MS, "miss", swing).reach < 0.65);
});

test("el palo no da saltos al pasar de un movimiento a otro", () => {
  for (const goal of [{ x: 110, y: 200 }, { x: 250, y: 200 }, { x: 110, y: 330 }, { x: 250, y: 330 }]) {
    const swing = stickTo({ x: 270, y: 350 }, goal, "right");
    for (const gag of GAGS) {
      for (let t = 2; t < GAG_MS[gag]; t += 2) {
        const a = stickAt(t - 2, gag, swing), b = stickAt(t, gag, swing);
        const fast = t > SWING_MS && t <= HIT_MS + 2;
        assert.ok(Math.abs(a.turn - b.turn) < (fast ? 5 : 3) && Math.abs(a.reach - b.reach) < 0.06 && Math.abs(a.bend - b.bend) < 0.06, `${gag} ${t}`);
      }
    }
  }
});

test("el trozo partido sale del palo y le cae en el sombrero", () => {
  const start = { x: 150, y: 240 }, hat = { x: 305, y: 310 };
  assert.deepEqual([pieceAt(0, start, hat, -1, -137).x, pieceAt(0, start, hat, -1, -137).y], [start.x, start.y]);
  const end = pieceAt(1, start, hat, -1, -137);
  assert.ok(Math.abs(end.x - hat.x) < 0.01 && Math.abs(end.y - hat.y) < 0.01);
  assert.ok(Math.abs(end.turn % 180) < 0.01);
  assert.ok(HIT_MS + FALL_MS + BOUNCE_MS < GAG_MS.snap);
});

test("nunca acaba igual dos veces seguidas, y las caras van en orden", () => {
  for (const last of GAGS) for (const dice of [0, 0.3, 0.6, 0.999]) assert.notEqual(nextGag(last, dice), last);
  assert.deepEqual(new Set([0, 0.4, 0.9].map((dice) => nextGag(null, dice))).size, 3);
  for (const gag of GAGS) FACES[gag].forEach(([at], i) => assert.ok(at < STICK_MS + GAG_MS[gag] && (i === 0 || at > FACES[gag][i - 1][0])));
});
