import assert from "node:assert/strict";
import { test } from "node:test";

import { choose, defeats, diaryOf, gameOf, hurry, memories, midway, onWrongWord, openings, victories, writeDown, type Diary, type Played, type Subject } from "../data/garyMemory.ts";
import { GARY } from "../i18n/gary/index.ts";

const NOW = new Date(2026, 11, 30, 18).getTime();
const DAY = 24 * 3600_000;
const game = gameOf({ seed: 7, resetAt: 0 });
const level = (more: Partial<Played> = {}): Played => ({ word: "LUNA", seconds: 30, tries: 1, hints: 0, stars: 3, ...more });
const write = (levels: Partial<Played>[], now = NOW) => levels.reduce<Diary>((diary, more) => writeDown(diary, level(more), now), diaryOf({}, "es", game));
const topics = (subjects: Subject[]) => subjects.map(({ topic }) => topic).sort();
const about = (subjects: Subject[], topic: string) => subjects.find((s) => s.topic === topic)?.holes;

test("apunta cada nivel: los últimos 40, los de hoy y los seguidos con las 3 estrellas", () => {
  const diary = write(Array.from({ length: 50 }, (_, i) => ({ word: `P${i}` })));
  assert.equal(diary.played.length, 40);
  assert.equal(diary.played.at(-1)?.word, "P49");
  assert.equal(diary.clean, 50);
  assert.equal(diary.today, 50);
  assert.equal(writeDown(diary, level({ stars: 2 }), NOW).clean, 0);
  assert.equal(writeDown(diary, level(), NOW + DAY).today, 1);
});

test("al empezar otra partida olvida la anterior: sus palabras volverán a salir", () => {
  const diary = write([{}]);
  assert.equal(diaryOf({ es: diary }, "es", game).played.length, 1);
  assert.equal(diaryOf({ es: diary }, "es", gameOf({ seed: 7, resetAt: 5 })).played.length, 0);
  assert.equal(diaryOf({ es: diary }, "en", game).played.length, 0);
});

test("sin nada que recordar, no inventa", () => {
  assert.deepEqual(memories(write([]), 0, false, NOW), []);
  assert.deepEqual(openings(write([]), "es", 6, 1), []);
  assert.deepEqual(victories(write([]), 3), []);
});

test("recuerda cada nivel como fue", () => {
  const diary = write([{ word: "RAYO", seconds: 6 }, { word: "MURO", tries: 4, seconds: 200 }, { word: "AYUDA", hints: 3, stars: 2 }, { word: "LIMPIO", seconds: 40 }]);
  const said = memories(diary, 5, true, NOW);
  assert.deepEqual(about(said, "memFast"), { w: "RAYO", s: 6 });
  assert.deepEqual(about(said, "memHard"), { w: "MURO", t: 4 });
  assert.deepEqual(about(said, "memHints"), { w: "AYUDA" });
  assert.deepEqual(about(said, "memClean"), { w: "LIMPIO" });
  assert.deepEqual(about(said, "winRun"), { k: 5 });
  assert.deepEqual(about(said, "today"), { k: 4 });
  assert.ok(topics(said).includes("memLost"));
  assert.equal(about(memories(diary, 5, false, NOW + DAY), "today"), undefined);
});

test("solo cita palabras que caben en el globo, y cifras que van en plural", () => {
  assert.deepEqual(memories(write([{ word: "PARALELEPIPEDO", seconds: 5 }, { word: "", seconds: 5 }, { word: "YA", seconds: 1 }]), 0, false, NOW).filter((s) => s.topic !== "cleanRun" && s.topic !== "today"), []);
  assert.deepEqual(onWrongWord("PARALELEPIPEDO", []), []);
  assert.deepEqual(midway(1, 6), []);
  assert.deepEqual(hurry(1), []);
});

test("al empezar se adapta al nivel: el intento, el largo de la palabra y cómo fue el anterior", () => {
  assert.deepEqual(openings(write([{ seconds: 5 }]), "es", 11, 3), [{ topic: "tryAgain", holes: { t: 3 } }]);
  assert.deepEqual(topics(openings(write([{ seconds: 5 }]), "es", 11, 1)), ["afterFast", "longWord"]);
  assert.deepEqual(topics(openings(write([{ tries: 5 }]), "es", 4, 1)), ["afterHard", "shortWord"]);
  assert.deepEqual(topics(openings(write([{ hints: 2 }]), "es", 7, 1)), ["afterHints"]);
  assert.deepEqual(topics(openings(write([]), "zh", 4, 1)), ["longWord"]);
});

test("a media partida habla de lo que falta; en blanco, no", () => {
  assert.deepEqual(midway(3, 6), [{ topic: "missing", holes: { k: 3 } }]);
  assert.deepEqual(midway(6, 6), []);
  assert.deepEqual(hurry(15), [{ topic: "hurry", holes: { s: 15 } }]);
  assert.deepEqual(hurry(40), []);
});

test("nota si el jugador repite la misma palabra equivocada", () => {
  assert.deepEqual(onWrongWord("SOL", ["MAR"]), [{ topic: "wrongWord", holes: { x: "SOL" } }]);
  assert.deepEqual(onWrongWord("SOL", ["MAR", "SOL"]), [{ topic: "sameWrong", holes: { x: "SOL" } }]);
});

test("al ganar: récord, por los pelos, racha limpia o con ayuda", () => {
  const usual = Array.from({ length: 6 }, () => ({ stars: 2 }));
  assert.deepEqual(victories(write([...usual, { seconds: 9, stars: 2 }]), 30), [{ topic: "winRecord", holes: { s: 9 } }]);
  assert.deepEqual(victories(write([...usual, { seconds: 57, stars: 2 }]), 3), [{ topic: "winTight", holes: { s: 3 } }]);
  assert.deepEqual(victories(write([{}, {}, {}]), 30), [{ topic: "winClean", holes: { k: 3 } }]);
  assert.deepEqual(victories(write([{ hints: 2, stars: 2 }]), 30), [{ topic: "winHints" }]);
});

test("al perder: la racha, lo que faltaba o el intento", () => {
  assert.deepEqual(topics(defeats(8, 1, 1)), ["loseClose", "loseRun"]);
  assert.deepEqual(defeats(0, 5, 4), [{ topic: "loseAgain", holes: { t: 4 } }]);
  assert.deepEqual(defeats(0, 5, 1), []);
});

test("no habla de lo mismo enseguida, y a veces de otra cosa", () => {
  const subjects: Subject[] = [{ topic: "winRun", holes: { k: 5 } }];
  assert.equal(choose(subjects, () => "home", 1).topic, "winRun");
  assert.equal(choose(subjects, () => "home", 1).topic, "home");
  assert.equal(choose([{ topic: "today" }], () => "fact", 0).topic, "fact");
});

test("cada tema recibe justo los datos que piden sus frases", () => {
  const diary = write([...Array.from({ length: 5 }, () => ({})), { word: "MURO", tries: 4 }, { word: "AYUDA", hints: 2 }, { word: "RAYO", seconds: 5 }]);
  const all = [
    ...memories(diary, 9, true, NOW), ...openings(diary, "es", 11, 1), ...openings(diary, "es", 3, 1), ...openings(diary, "es", 3, 2), ...midway(2, 6), ...hurry(12),
    ...onWrongWord("SOL", []), ...onWrongWord("SOL", ["SOL"]), ...victories(diary, 4), ...defeats(9, 1, 4),
  ];
  for (const { topic, holes = {} } of all)
    for (const texts of Object.values(GARY))
      for (const line of texts[topic])
        for (const [, hole] of line.matchAll(/\{(\w+)\}/g)) assert.ok(hole in holes, `${topic}: ${line}`);
});
