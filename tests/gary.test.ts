import assert from "node:assert/strict";
import { test } from "node:test";

import { chatTopic, endTopic, garyClues, garyOnWrong, greeting, hasMoved, hasRested, mayMove, pickLine, pickWord, reactionTo, readingTime, roomTalk, STAY_MS, wrongTopic } from "../data/gary.ts";
import { GARY, type GaryTopic } from "../i18n/gary/index.ts";

test("Gary no repite ninguna frase hasta haberlas dicho todas", () => {
  const lines = Array.from({ length: 10 }, (_, i) => `frase ${i}`);
  assert.equal(new Set(lines.map(() => pickLine(lines))).size, 10);
  let last = "";
  for (let i = 0; i < 100; i++) {
    const line = pickLine(lines);
    assert.notEqual(line, last);
    last = line;
  }
  assert.equal(pickLine(["sola"]), "sola");
});

/** Un juego de mentira: la palabra de cada nivel es su número; una de cada diez es demasiado larga y otra es una frase. */
const wordAt = (at: number) => ({ word: String(at), letters: Array(at % 10 === 9 ? 14 : 5).fill("x"), phrase: at % 10 === 8 });

test("su respuesta sale de todo el juego: ni la del nivel, ni las que vienen enseguida, ni larga, ni repetida", () => {
  const said = Array.from({ length: 250 }, () => Number(pickWord(wordAt, 10_000, 20, 10_000)));
  assert.equal(new Set(said).size, 250);
  assert.ok(said.every((at) => (at < 20 || at > 70) && at % 10 < 8));
  assert.ok(said.some((at) => at > 5000));
  assert.ok(pickWord(wordAt, 10_000, 0, 10_000));
  assert.ok(pickWord(wordAt, 10_000, 10_000, 10_000));
});

test("solo recuerda palabras de niveles superados, aunque se repitan", () => {
  for (let i = 0; i < 40; i++) assert.ok(Number(pickWord(wordAt, 10_000, 5, 5)) < 5);
  assert.equal(pickWord(wordAt, 10_000, 0, 0), null);
});

test("solo lee pistas que están a la vista y que caben", () => {
  const clues = ["Oscura", "Pequeña", "Una pista larguísima de verdad", "Roedor"];
  const sizes = new Set<number>();
  for (let i = 0; i < 60; i++) {
    const read = garyClues(clues, [1]);
    sizes.add(read.length);
    assert.ok(read.every((clue) => ["Oscura", "Roedor"].includes(clue)));
    assert.equal(new Set(read).size, read.length);
  }
  assert.deepEqual([...sizes].sort(), [1, 2]);
  assert.deepEqual(garyClues(clues, [0, 1, 2, 3]), []);
  for (let i = 0; i < 20; i++) assert.equal(garyClues(clues, [1], false).length, 1);
  assert.equal(garyClues(["Diecisiete letras", "Otras diecisiete l"], []).length, 1);
});

test("el globo dura lo que se tarda en leerlo", () => {
  assert.equal(readingTime("¡Vamos!"), 2400);
  assert.ok(readingTime("«Cola larga», «Pequeña»… ¿en qué se parecen?") > 3500);
  assert.ok(readingTime("「しっぽ」「小さい」…共通点は何？") > readingTime("a, b… what is it?"));
});

test("su respuesta nunca es una pista del nivel: podría estar oculta", () => {
  const words = ["MÉDICO", "HERIDA", "SOL", "LUNA"];
  const wordAt = (i: number) => ({ word: i === 0 ? "CURAR" : words[i % 4], letters: ["a"], clues: ["Médico", "herida", "La luna", "Sol"] });
  for (let i = 0; i < 200; i++) assert.equal(pickWord(wordAt, 10_000, 0, 10_000), "LUNA");
});

test("en la partida habla poco: dice algo uno de cada dos niveles, más o menos", () => {
  const N = 8000;
  const mean = (happens: () => boolean) => Array.from({ length: N }, happens).filter(Boolean).length / N;
  const perLevel = [0, 1, 2].reduce((sum, moment) => sum + mean(() => roomTalk(moment, false) !== null), 0);
  assert.ok(perLevel > 0.4 && perLevel < 0.56, String(perLevel));
  assert.equal(roomTalk(2, true, () => 0.2), "stuck");
});

test("entre dos comentarios descansa, y ante los fallos cambia de gesto", () => {
  assert.equal(hasRested(100_000), true);
  assert.equal(hasRested(121_000), false);
  assert.equal(hasRested(123_000), true);
  assert.deepEqual([1, 2, 3, 4, 8].map(garyOnWrong), ["wow", "facepalm", "laugh", "shrug", "wow"]);
  for (let fails = 1; fails < 30; fails++) assert.notEqual(garyOnWrong(fails), garyOnWrong(fails + 1));
});

test("se burla solo a veces, y nunca de quien ya lleva muchos fallos", () => {
  const said = (fails: number) => new Set(Array.from({ length: 200 }, () => wrongTopic(fails)));
  assert.deepEqual([...said(1)].sort(), ["tease", "wrong"]);
  assert.deepEqual([...said(6)].sort(), ["team", "wrong"]);
  const lost = (tries: number) => new Set(Array.from({ length: 200 }, () => endTopic(false, 60, tries)));
  assert.deepEqual([...lost(1)].sort(), ["lose", "teaseLose"]);
  assert.deepEqual([...lost(4)].sort(), ["lose", "loseMany"]);
});

test("conversa de todo; los chistes, solo donde caben en dos partes", () => {
  const topics = (jokes: boolean) => new Set(Array.from({ length: 500 }, () => chatTopic(jokes)));
  assert.deepEqual([...topics(true)].sort(), [
    "cry", "fact", "guess", "home", "idea", "joke", "love", "nextLevel", "proud", "remember", "shrug", "sing", "tips", "whisper", "yawn",
  ]);
  assert.ok(!topics(false).has("joke"));
});

test("saluda según el momento", () => {
  const usual = { index: 7, hour: 17, away: 3600_000, lowEnergy: false, first: false };
  assert.equal(greeting({ ...usual, index: 0, first: true }), "hello");
  assert.equal(greeting({ ...usual, first: true, away: 3 * 24 * 3600_000 }), "back");
  assert.equal(greeting({ ...usual, lowEnergy: true }), "lowEnergy");
  assert.deepEqual([4, 8, 15, 22].map((hour) => greeting({ ...usual, first: true, hour }, () => 0.9)), ["night", "morning", "afternoon", "night"]);
  assert.equal(greeting({ ...usual, first: true }, () => 0.1), "welcome");
  assert.equal(greeting({ ...usual, index: 9 }), "milestone");
  assert.equal(greeting({ ...usual, index: 49 }), "milestone");
  assert.equal(greeting(usual), "chat");
});

test("comenta cómo fue el nivel", () => {
  assert.equal(endTopic(true, 5, 1), "winFast");
  assert.equal(endTopic(true, 5, 4), "winHard");
  assert.equal(endTopic(true, 30, 1), "win");
  assert.equal(endTopic(false, 60, 1, () => 0.9), "lose");
  assert.equal(endTopic(false, 60, 3, () => 0), "loseMany");
});

test("al tocarlo reacciona distinto cada vez y, si insisten, se marea", () => {
  for (let i = 0; i < 40; i++) {
    const seen: string[] = [];
    for (let tap = 1; tap <= 5; tap++) seen.push(reactionTo(tap, seen.at(-1)));
    assert.equal(new Set(seen.slice(0, 3)).size, 3);
    assert.deepEqual(seen.slice(3), ["angry", "dizzy"]);
  }
});

test("en la partida, al tocarlo ayuda: una pista, ánimos o su respuesta", () => {
  const seen: string[] = [];
  for (let tap = 1; tap <= 5; tap++) seen.push(reactionTo(tap, seen.at(-1), true));
  assert.deepEqual([...seen.slice(0, 3)].sort(), ["clue", "guess", "team"]);
  assert.deepEqual(seen.slice(3), ["laugh", "dizzy"]);
});

test("Gary tiene el mismo repertorio en los diez idiomas, con sus huecos, y cabe en su globo", () => {
  const all = Object.entries(GARY);
  assert.equal(all.length, 10);
  const topics = Object.keys(GARY.es).filter((key) => key !== "hello") as GaryTopic[];
  const holes = (line: string) => (line.match(/\{\w+\}/g) ?? []).sort().join();
  const short = new Set(["start", "read", "clue", "team", "stuck", "playing", "guess", "wrong", "tease", "hint", "time", "reveal",
    "longWord", "shortWord", "tryAgain", "afterFast", "afterHard", "afterHints", "missing", "hurry", "wrongWord", "sameWrong"]);
  for (const [language, texts] of all) {
    let total = 0;
    for (const topic of topics) {
      const lines = texts[topic];
      total += lines.length;
      assert.equal(lines.length, GARY.es[topic].length, `${language} ${topic}`);
      assert.equal(new Set(lines).size, lines.length, `${language} ${topic}`);
      lines.forEach((line, i) => {
        assert.equal(holes(line), holes(GARY.es[topic][i]), `${language}: ${line}`);
        const parts = line.split("|");
        assert.equal(parts.length, topic === "joke" ? 2 : 1, `${language}: ${line}`);
        assert.ok(parts.every((part) => part.length <= (short.has(topic) ? 48 : 54)), `${language}: ${line}`);
      });
    }
    assert.ok(total >= 1000, `${language}: ${total}`);
  }
});

test("tras cambiar de lado, se queda un buen rato antes de volver a moverse", () => {
  const now = Date.now();
  hasMoved(now);
  assert.equal(mayMove(now + 1000), false);
  assert.equal(mayMove(now + STAY_MS - 1), false);
  assert.equal(mayMove(now + STAY_MS), true);
});
