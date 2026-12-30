import assert from "node:assert/strict";
import { test } from "node:test";

import { dayOf } from "../data/progress.ts";
import { FIRST_HOUR, LAST_HOUR, REMINDER_DAYS, reminderPlan, reminderText, reminderTimes, STREAK_HOUR } from "../data/reminders.ts";

test("un aviso al día desde mañana, a la hora a la que juega", () => {
  const times = reminderTimes(new Date(2026, 11, 29, 17, 25));
  assert.deepEqual(times.slice(0, 3).map((d) => [d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]), [
    [11, 30, 17, 25], [11, 31, 17, 25], [0, 1, 17, 25],
  ]);
});

test("nunca hoy, que ya ha entrado, ni dos el mismo día", () => {
  for (let hour = 0; hour < 24; hour++) {
    const now = new Date(2026, 1, 20, hour, 5);
    const days = reminderTimes(now).map((d) => d.toDateString());
    assert.equal(new Set(days).size, REMINDER_DAYS);
    assert.ok(!days.includes(now.toDateString()));
    assert.equal(days[0], new Date(2026, 1, 21).toDateString());
  }
});

test("nunca de noche ni antes de medio día sin abrir el juego", () => {
  for (let hour = 0; hour < 24; hour++) {
    const now = new Date(2026, 5, 10, hour, 40);
    const times = reminderTimes(now);
    assert.equal(times.length, REMINDER_DAYS);
    for (const at of times) {
      const h = at.getHours() + at.getMinutes() / 60;
      assert.ok(h >= FIRST_HOUR && h <= LAST_HOUR, `${hour} -> ${h}`);
      assert.ok(at.getTime() - now.getTime() > 12 * 3600_000);
    }
  }
});

test("primero las pistas y después la pregunta", () => {
  assert.deepEqual(reminderText(["Tierra", "Grande", "Mapa", "Países"], [], "¿Sí?"), { title: "Tierra · Grande · Mapa · Países", body: "¿Sí?" });
  // Si no caben en el título, siguen antes de la pregunta.
  assert.deepEqual(reminderText(["Nagetier", "Langer Schwanz", "Klein", "Dunkel"], [], "?"), { title: "Nagetier · Langer Schwanz", body: "Klein · Dunkel\n?" });
});

test("las pistas ocultas no se enseñan, quepan o no en el título", () => {
  assert.equal(reminderText(["Tierra", "Grande", "Mapa", "Países"], [0, 2], "?").title, "❓ · Grande · ❓ · Países");
  const long = reminderText(["Condimento", "Hamburguesas", "Papas", "Salsa de tomate"], [1, 3], "?");
  assert.deepEqual(long, { title: "Condimento · ❓ · Papas · ❓", body: "?" });
  for (const hidden of [[0], [1], [2], [3], [0, 1, 2]]) {
    const clues = ["Primera muy larga", "Segunda muy larga", "Tercera muy larga", "Cuarta muy larga"];
    const { title, body } = reminderText(clues, hidden, "?");
    for (const i of hidden) assert.ok(!(title + body).includes(clues[i]));
  }
});

test("la racha avisa la noche en que se acabaría, en lugar del aviso de ese día", () => {
  const now = new Date(2026, 11, 31, 9, 10), today = dayOf(now);
  // Hoy ya jugó: mañana por la noche.
  const played = reminderPlan(now, { days: 4, lastDay: today });
  assert.deepEqual([played[0].streak, played[0].at.toDateString(), played[0].at.getHours()], [true, new Date(2027, 0, 1).toDateString(), STREAK_HOUR]);
  assert.equal(played.length, REMINDER_DAYS);
  // Ha entrado hoy sin jugar: esta misma noche, y mañana ya el de siempre.
  const pending = reminderPlan(now, { days: 4, lastDay: today - 1 });
  assert.deepEqual([pending[0].streak, pending[0].at.toDateString(), pending[1].streak, pending[1].at.toDateString()], [true, now.toDateString(), false, new Date(2027, 0, 1).toDateString()]);
  for (const plan of [played, pending]) assert.equal(new Set(plan.map(({ at }) => dayOf(at))).size, plan.length);
  // Sin racha, con ella ya cortada o pasada la hora, solo los de siempre.
  const night = new Date(2026, 11, 31, 21);
  for (const plan of [reminderPlan(now, { days: 0, lastDay: 0 }), reminderPlan(now, { days: 4, lastDay: today - 2 }), reminderPlan(night, { days: 4, lastDay: today - 1 })])
    assert.ok(plan.length === REMINDER_DAYS && plan.every((r) => !r.streak));
});
