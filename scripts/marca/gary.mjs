/**
 * Gary, el personaje de los videos (Enigma Shorts), para dentro del juego: assets/images/gary/*.webp.
 * Lo dibuja el mismo código de los videos (motor/dibujos.js), así que es idéntico. Cada gesto es un busto cuadrado cortado
 * por el pecho, con las manos sobre el borde de abajo: en el juego siempre se asoma por detrás de algo.
 * wink, think y thinkBlink no salen de aquí: están compuestos a partir de idle, lookUp y lookUpBlink.
 * El grande de la ficha (scripts/marca/gary-ficha.webp) es wave con SIZE=900.
 * Uso: node scripts/marca/gary.mjs [carpeta de Enigma Shorts] [carpeta de salida] [gesto,gesto…]   (necesita Chrome)
 */
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const SHORTS = process.argv[2] ?? join(homedir(), "OneDrive/Desktop/Enigma Shorts");
const OUT = process.argv[3] ?? join(dirname(fileURLToPath(import.meta.url)), "../../assets/images/gary");
/** Solo estos gestos (con su segundo dibujo); sin valor, todos. */
const ONLY = process.argv[4]?.split(",");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
/** De sobra para lo grande que sale (92 puntos) en un teléfono de mucha densidad. */
const SIZE = Number(process.env.SIZE ?? 320);

/** Las manos, apoyadas en el borde. */
const REST = { handL: [-118, -254], handR: [118, -254] };
const UP = { ...REST, mood: "normal", boca: "recta", eyes: [-0.75, -0.95], headR: -0.05, headY: -4 };
const DOWN = { ...REST, mood: "normal", boca: "recta", eyes: [-0.6, 1], headR: -0.03, headY: 4 };
const LEFT = { ...REST, mood: "normal", boca: "sonrisa", eyes: [-1, 0.45], headR: -0.06 };
// Señala con el dedo: `finger` es la mano que lo saca y hacia dónde apunta (en grados: 0 a la derecha, 90 abajo).
const POINT_UP = { ...UP, boca: "sonrisa" };
const POINT_DOWN = { ...DOWN, boca: "sonrisa", eyes: [-0.8, 0.9] };
const POSES = {
  idle: { ...REST, mood: "normal", boca: "sonrisa", eyes: [0.1, 0.35] },
  blink: { ...REST, mood: "normal", boca: "sonrisa", eyes: [0.1, 0.35], blink: 1 },
  // En la partida, callado: mira las pistas (arriba) o las teclas y los botones (abajo).
  lookUp: UP,
  lookUpBlink: { ...UP, blink: 1 },
  lookDown: DOWN,
  lookDownBlink: { ...DOWN, blink: 1 },
  // Las casillas donde caen las letras, a su lado.
  lookLeft: LEFT,
  lookLeftBlink: { ...LEFT, blink: 1 },
  // Lee las pistas en voz alta, señalándolas.
  read: { ...UP, handL: [-160, -440], finger: ["L", 235], boca: "lado" },
  readOpen: { ...UP, handL: [-166, -456], finger: ["L", 235], boca: "o", headY: -9 },
  // Contesta seguro de sí mismo, con el dedo en alto.
  talk: { handL: [-118, -254], handR: [165, -430], finger: ["R", 285], mood: "picaro", boca: "lado", eyes: [0.4, 0], headR: 0.05 },
  talkOpen: { handL: [-118, -254], handR: [165, -450], finger: ["R", 285], mood: "picaro", boca: "o", eyes: [0.4, 0], headR: 0.07, headY: -5 },
  // Callado, señala lo de arriba (las pistas, el logo) o lo de abajo (las casillas, el tablero); el segundo dibujo insiste.
  pointUp: { ...POINT_UP, handL: [-150, -424], finger: ["L", 228] },
  pointUpMore: { ...POINT_UP, handL: [-164, -444], finger: ["L", 228], headR: -0.08 },
  pointDown: { ...POINT_DOWN, handL: [-146, -352], finger: ["L", 145] },
  pointDownMore: { ...POINT_DOWN, handL: [-160, -336], finger: ["L", 145], headR: -0.06 },
  panic: { handL: [-128, -400], handR: [128, -400], mood: "asombro", boca: "ola", eyes: [0, -0.4], sweat: 0.35 },
  panicOpen: { handL: [-132, -392], handR: [132, -392], mood: "asombro", boca: "o", eyes: [0.3, -0.4], sweat: 0.62, headX: 3 },
  cheer: { handL: [-170, -580], handR: [170, -580], mood: "feliz", boca: "sonrisa" },
  cheerOpen: { handL: [-150, -620], handR: [150, -620], mood: "feliz", boca: "o", headY: -10 },
  // Saluda con la mano al abrir el juego.
  wave: { ...REST, handR: [150, -400], mood: "feliz", boca: "sonrisa", headR: 0.05 },
  waveOpen: { ...REST, handR: [186, -372], mood: "feliz", boca: "o", headR: -0.05, headY: -5 },
  // Lo que hace cuando lo tocan: cosquillas, susto, enfado y mareo.
  laugh: { handL: [-62, -262], handR: [62, -262], mood: "feliz", boca: "sonrisa", headR: -0.09, lean: -0.03 },
  laughOpen: { handL: [-52, -268], handR: [52, -268], mood: "feliz", boca: "o", headR: 0.09, headY: -6, lean: 0.03 },
  wow: { handL: [-165, -400], handR: [165, -400], mood: "asombro", boca: "recta", headY: -8 },
  wowOpen: { handL: [-172, -420], handR: [172, -420], mood: "asombro", boca: "o", headY: -16 },
  angry: { handL: [-104, -300], handR: [104, -300], mood: "gruñon", boca: "recta", eyes: [0, 0.1], headY: 4 },
  angryOpen: { handL: [-104, -300], handR: [104, -300], mood: "gruñon", boca: "dientes", eyes: [0, 0.1], headY: -2 },
  dizzy: { ...REST, mood: "ko", boca: "ola", headR: -0.12 },
  dizzyOpen: { ...REST, mood: "ko", boca: "o", headR: 0.12 },
  sad: { ...REST, mood: "enfermo", boca: "triste", eyes: [0.3, 0.7], headR: -0.06, headY: 8 },
  sadOpen: { ...REST, mood: "enfermo", boca: "o", eyes: [0.3, 0.4], headR: -0.04, headY: 4 },
  // Presume, con el pulgar hacia sí mismo; o con gafas de sol.
  proud: { ...REST, over: [[-26, -286, 19]], mood: "picaro", boca: "sonrisa", eyes: [0.5, -0.5], headR: 0.07, headY: -12 },
  proudOpen: { ...REST, over: [[-22, -292, 19]], mood: "picaro", boca: "o", eyes: [0.5, -0.5], headR: 0.1, headY: -17 },
  cool: { ...REST, handR: [160, -400], finger: ["R", 275], mood: "normal", boca: "lado", headR: 0.06, prop: "glasses" },
  coolOpen: { ...REST, handR: [168, -424], finger: ["R", 285], mood: "normal", boca: "o", headR: 0.1, headY: -5, prop: "glasses" },
  // Cariñoso, con corazones.
  love: { handL: [-34, -262], handR: [34, -262], mood: "feliz", boca: "sonrisa", headR: 0.1, prop: "hearts" },
  loveOpen: { handL: [-30, -270], handR: [30, -270], mood: "feliz", boca: "o", headR: -0.06, headY: -6, prop: "heartsUp" },
  // Canta.
  sing: { handL: [-150, -330], handR: [120, -300], mood: "feliz", boca: "sonrisa", headR: -0.1, prop: "notes" },
  singOpen: { handL: [-130, -300], handR: [156, -340], mood: "feliz", boca: "o", headR: 0.1, headY: -7, prop: "notesUp" },
  // Bosteza, con la mano cerca de la boca.
  yawn: { ...REST, mood: "aburrido", boca: "recta", eyes: [0.1, 0.8], headR: 0.05, headY: 8, over: [[64, -318]] },
  yawnOpen: { ...REST, mood: "aburrido", boca: "o", eyes: [0, -0.2], blink: 1, headR: -0.05, headY: -8, over: [[58, -330]] },
  // Tiene una idea.
  idea: { ...REST, handR: [166, -430], finger: ["R", 275], mood: "asombro", boca: "sonrisa", eyes: [0.5, -0.8], headY: 6, prop: "bulb" },
  ideaOpen: { ...REST, handR: [172, -462], finger: ["R", 275], mood: "asombro", boca: "o", eyes: [0.5, -0.8], headY: 0, prop: "bulbOn" },
  // No tiene ni idea: las manos abiertas.
  shrug: { handL: [-168, -340], handR: [168, -340], mood: "aburrido", boca: "lado", eyes: [0.6, -0.6], headR: 0.1, headY: 6, finger: ["LR", 0] },
  shrugOpen: { handL: [-174, -372], handR: [174, -372], mood: "aburrido", boca: "o", eyes: [0.6, -0.6], headR: 0.14, headY: 12, finger: ["LR", 0] },
  // «¡Ay, no!»: la mano en la cara.
  facepalm: { ...REST, mood: "normal", blink: 1, boca: "triste", headR: -0.08, headY: 10, over: [[-14, -424, 0]] },
  facepalmOpen: { ...REST, mood: "normal", blink: 1, boca: "o", headR: 0.02, headY: 6, over: [[-10, -428, 0]] },
  // Cuenta un secreto, con la mano junto a la boca.
  whisper: { ...REST, mood: "picaro", boca: "lado", eyes: [-0.9, 0.1], headR: -0.1, headX: -8, over: [[78, -340, 20]] },
  whisperOpen: { ...REST, mood: "picaro", boca: "o", eyes: [-0.9, 0.1], headR: -0.14, headX: -12, over: [[74, -346, 20]] },
  // Llora a mares, de broma.
  cry: { handL: [-112, -330], handR: [112, -330], mood: "enfermo", boca: "triste", eyes: [0, 0.2], headY: 6, prop: "tears" },
  cryOpen: { handL: [-116, -344], handR: [116, -344], mood: "enfermo", boca: "o", eyes: [0, -0.3], headY: 0, prop: "tearsMore" },
  // Callado: aplaude, saluda con el sombrero, se atusa el bigote y se come las uñas. El segundo dibujo es el movimiento.
  clap: { handL: [-74, -296], handR: [74, -296], mood: "feliz", boca: "sonrisa", headR: -0.03 },
  clapMore: { handL: [-13, -290], handR: [13, -290], mood: "feliz", boca: "sonrisa", headR: 0.03, headY: -4 },
  hat: { ...REST, mood: "picaro", boca: "sonrisa", eyes: [-0.4, 0.2], headR: 0.04, over: [[128, -524]] },
  hatMore: { ...REST, mood: "picaro", boca: "sonrisa", eyes: [-0.4, 0.5], headR: 0.13, headY: 6, over: [[122, -512]] },
  twirl: { ...REST, mood: "picaro", boca: "lado", eyes: [0.7, -0.2], headR: 0.04, over: [[82, -374]] },
  twirlMore: { ...REST, mood: "picaro", boca: "sonrisa", eyes: [0.7, -0.4], headR: 0.07, over: [[92, -392]] },
  nervous: { ...REST, mood: "asombro", boca: "dientes", eyes: [-0.8, -0.7], headY: 4, sweat: 0.2, over: [[-34, -330], [34, -330]] },
  nervousMore: { ...REST, mood: "asombro", boca: "dientes", eyes: [0.8, -0.7], headY: 7, sweat: 0.3, over: [[-30, -338], [38, -326]] },
  // Con la pista: lanza la letra a su casilla, o dispara con el tirachinas a la que sobra. El segundo dibujo, ya la soltó.
  toss: { ...REST, handL: [-152, -470], mood: "picaro", boca: "lado", eyes: [-0.9, 0.7], headR: 0.1, headX: 8, lean: 0.05, gear: "tile" },
  tossMore: { ...REST, handL: [-184, -350], mood: "feliz", boca: "sonrisa", headR: -0.12, headX: -10, headY: -4, lean: -0.05 },
  sling: { ...REST, handL: [-158, -346], mood: "picaro", boca: "lado", eyes: [-1, 0.6], headR: -0.06, headX: 6, over: [[74, -318]], gear: "sling" },
  slingMore: { ...REST, handL: [-164, -350], mood: "feliz", boca: "sonrisa", headR: 0.06, headY: -8, over: [[98, -338]], gear: "slingFree" },
  // Golpea con un palo la pista oculta. El palo lo pone el juego (GaryShot), que sabe hasta dónde llega; la mano no se mueve.
  whack: { ...REST, handL: [-142, -440], mood: "picaro", boca: "lado", eyes: [-0.9, -0.8], headR: 0.1, headX: 10, lean: 0.05 },
  strain: { ...REST, handL: [-142, -440], mood: "gruñon", boca: "dientes", eyes: [-0.7, -0.9], headR: 0.16, headX: 14, headY: 6, lean: 0.09, sweat: 0.2 },
  strainMore: { ...REST, handL: [-142, -440], mood: "gruñon", boca: "dientes", eyes: [-0.7, -0.9], headR: 0.18, headX: 16, headY: 9, lean: 0.09, sweat: 0.45 },
  shaken: { ...REST, handL: [-142, -440], mood: "asombro", boca: "dientes", eyes: [-0.5, 0.4], headR: -0.09, headX: -9, headY: -4 },
  shakenMore: { ...REST, handL: [-142, -440], mood: "asombro", boca: "ola", eyes: [0.5, -0.4], headR: 0.09, headX: 9, headY: 4 },
  snapped: { ...REST, handL: [-142, -440], mood: "asombro", boca: "recta", eyes: [-0.3, -1], headR: -0.05, headY: -8 },
  bonked: { ...REST, mood: "ko", boca: "ola", headR: -0.12, headY: 12, prop: "stars" },
  bonkedMore: { ...REST, mood: "ko", boca: "ola", headR: 0.06, headY: 12, prop: "starsMore" },
  missed: { ...REST, handL: [-142, -440], mood: "asombro", boca: "recta", eyes: [-1, 0.2], headR: -0.04, headY: -6 },
  missedMore: { ...REST, handL: [-142, -440], mood: "asombro", boca: "triste", eyes: [0.1, 0.3], headR: 0.05, headY: -2 },
  whackMore: { ...REST, handL: [-142, -440], mood: "feliz", boca: "sonrisa", headR: -0.1, headX: -4, headY: -6, lean: -0.05 },
};

/** Lo que acompaña a la cara, en las medidas de su cabeza (el centro es 0, 0; el sombrero acaba en -196). */
const PROPS = `
const note = (g, x, y, k = 1) => { const c = C.gold; line(g, [[x + 13 * k, y], [x + 13 * k, y - 62 * k], [x + 40 * k, y - 48 * k]], 19 * k, C.ink); shape(g, ell(x, y, 17 * k, 13 * k), c, { line: 7 }); line(g, [[x + 13 * k, y], [x + 13 * k, y - 62 * k], [x + 40 * k, y - 48 * k]], 8 * k, c); };
const tear = (g, s, y, k) => shape(g, (g) => { g.moveTo(s * 62, y - 26 * k); g.quadraticCurveTo(s * 62 + 24 * k, y + 8 * k, s * 62, y + 20 * k); g.quadraticCurveTo(s * 62 - 24 * k, y + 8 * k, s * 62, y - 26 * k); }, "#8fd3ff", { line: 6 });
const bulb = (g, on) => { const x = -146, y = -128; if (on) for (let i = 0; i < 7; i++) { const a = Math.PI * (0.75 + i / 4); line(g, [[x + Math.cos(a) * 52, y + Math.sin(a) * 52], [x + Math.cos(a) * 68, y + Math.sin(a) * 68]], 9, C.gold); }
  shape(g, (g) => g.rect(x - 14, y + 26, 28, 24), "#9fb0d8", { line: 7 }); shape(g, ell(x, y, 36, 36), on ? C.gold : "#fff3c4", { line: 8 }); };
// Las estrellas que ve al recibir el golpe, dando vueltas alrededor del sombrero: las de atrás, más pequeñas.
const star = (g, x, y, r) => shape(g, (g) => { for (let i = 0; i < 10; i++) { const a = Math.PI * i / 5 - Math.PI / 2, k = i % 2 ? r * 0.48 : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); }, C.gold, { line: 7 });
const stars = (g, turn) => { for (const i of [0, 1, 2, 3]) { const a = turn + i * Math.PI / 2; star(g, Math.cos(a) * 146, -96 + Math.sin(a) * 34, 25 + Math.sin(a) * 6); } };
const PROPS = {
  stars: (g) => stars(g, 0.2), starsMore: (g) => stars(g, 0.95),
  glasses: (g) => { line(g, [[-118, -14], [118, -14]], 13); for (const s of [-1, 1]) shape(g, (g) => { g.moveTo(s * 6, -26); g.lineTo(s * 88, -26); g.quadraticCurveTo(s * 92, 34, s * 48, 34); g.quadraticCurveTo(s * 10, 34, s * 6, -26); }, "#1b2a6b", { line: 8, shade: (g) => { g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.moveTo(s * 47 - 24, -30); g.lineTo(s * 47 - 4, -30); g.lineTo(s * 47 - 26, 40); g.lineTo(s * 47 - 46, 40); g.fill(); } }); },
  hearts: (g) => { D.heart(g, -150, -120, 40, { r: -0.2 }); D.heart(g, 156, -40, 30, { r: 0.2 }); },
  heartsUp: (g) => { D.heart(g, -152, -146, 46, { r: 0.1 }); D.heart(g, 158, -72, 36, { r: -0.1 }); },
  notes: (g) => { note(g, 138, -20); note(g, -178, -112, 0.8); },
  notesUp: (g) => { note(g, 144, -120, 0.85); note(g, -180, 0); },
  bulb: (g) => bulb(g, false), bulbOn: (g) => bulb(g, true),
  tears: (g) => { for (const s of [-1, 1]) { tear(g, s, 52, 1); } },
  tearsMore: (g) => { for (const s of [-1, 1]) { tear(g, s, 38, 0.8); tear(g, s * 1.25, 84, 1.1); } },
};
// Lo que lleva en la mano izquierda (x, y); la derecha (a, b) tira de la goma.
const slingshot = (g, x, y, a, b, taut) => {
  const wood = "#b9793a", tips = [[x - 34, y - 44], [x + 14, y - 62]], fork = [x - 4, y - 18];
  const bands = tips.map((tip) => (taut ? [tip, [a, b]] : [tip, [x + 6, y - 22, x + 20, y - 34]]));
  const back = (i) => { line(g, bands[i], 13, C.ink); line(g, bands[i], 6, "#ff7a5c"); };
  back(1);
  for (const [w, c] of [[25, C.ink], [12, wood]]) { line(g, [[x + 6, y + 30], fork], w, c); for (const tip of tips) line(g, [fork, tip], w, c); }
  back(0);
  shape(g, ell(x, y + 8, 17, 15), C.skin, { line: 7 });
  if (taut) { shape(g, ell(a - 12, b - 2, 13, 13), C.gold, { line: 7 }); }
};
const GEAR = {
  tile: (g, x, y) => {
    g.save(); g.translate(x - 6, y - 34); g.rotate(-0.22);
    shape(g, (g) => g.roundRect(-34, -34, 68, 68, 17), "#d48700", { line: 8 }); shape(g, (g) => g.roundRect(-34, -34, 68, 59, 17), C.gold, { line: 0 });
    g.restore(); shape(g, ell(x, y + 4, 17, 15), C.skin, { line: 7 });
  },
  sling: (g, x, y, a, b) => slingshot(g, x, y, a, b, true),
  slingFree: (g, x, y) => slingshot(g, x, y, 0, 0, false),
};`;

const PAGE = `<!doctype html><script type="module">
import * as D from "/motor/dibujos.js";
import { C, ell, line, shape } from "/motor/motor.js";
${PROPS}
window.draw = async (pose) => {
  const c = new OffscreenCanvas(${SIZE}, ${SIZE}), g = c.getContext("2d");
  // El cuadro va de -215 a 215 a lo ancho y de 676 a 246 por encima del suelo.
  g.scale(${SIZE} / 430, ${SIZE} / 430); g.translate(215, 676);
  // Una mano por delante de la cara: el otro dibujo la pondría detrás, así que ese brazo se dibuja al final.
  const over = pose.over ?? [], far = [0, -200], free = over.map(([x]) => (x < 0 ? "handL" : "handR"));
  D.person(g, { x: 0, y: 0, noLegs: true, ...pose, ...Object.fromEntries(free.map((hand) => [hand, far])), cabeza: PROPS[pose.prop] });
  for (const [x, y, r = 17] of over) {
    const s = Math.sign(x), out = [s * 128, -300];
    if (!r) {
      // La mano abierta, tapándole la cara.
      line(g, [[s * 46, -296], [s * 150, -330, x - 44, y + 14]], 13);
      shape(g, (g) => { g.save(); g.translate(x, y); g.rotate(-0.25); for (const k of [0, 1, 2]) g.roundRect(-22, -36 + k * 23, 92 - Math.abs(k - 1) * 14, 23, 11); g.roundRect(-52, -34, 50, 66, 22); g.restore(); }, C.skin, { line: 7 });
      continue;
    }
    line(g, [[s * 46, -296], [out[0], out[1] + 26, x, y]], 13); shape(g, ell(x, y, r, r * 0.9), C.skin, { line: 7 });
  }
  GEAR[pose.gear]?.(g, ...pose.handL, ...(over[0] ?? []));
  if (pose.finger?.[0] === "LR") {
    // Las palmas hacia arriba.
    for (const [s, [x, y]] of [[-1, pose.handL], [1, pose.handR]]) shape(g, ell(x + s * 8, y, 25, 12), C.skin, { line: 7 });
  } else if (pose.finger) {
    const [side, turn] = pose.finger, [x, y] = side === "L" ? pose.handL : pose.handR, a = turn * Math.PI / 180;
    const finger = [[x, y], [x + Math.cos(a) * 42, y + Math.sin(a) * 42]];
    line(g, finger, 25, C.ink); shape(g, ell(x, y, 15), C.skin, { line: 7 }); line(g, finger, 12, C.skin);
  }
  const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/webp", quality: 0.9 })).arrayBuffer());
  let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s);
};
window.ready = true;
</script>`;

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/") return res.setHeader("Content-Type", "text/html").end(PAGE);
  try {
    if (!path.startsWith("/motor/") || !path.endsWith(".js")) throw new Error();
    res.setHeader("Content-Type", "text/javascript").end(readFileSync(join(SHORTS, normalize(path))));
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, "127.0.0.1");
await new Promise((done) => server.once("listening", done));

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const port = 9471;
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "gary-"))}`, "about:blank"], { stdio: "ignore" });
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === "page")).catch(() => wait(250));
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done) => (socket.onopen = done));
  let id = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); pending.get(m.id)?.(m); };
  const send = (method, params = {}) => new Promise((done) => { pending.set(++id, done); socket.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result;
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
  for (let i = 0; i < 40 && !(await run("window.ready")).result.value; i++) await wait(250);
  mkdirSync(OUT, { recursive: true });
  for (const [name, pose] of Object.entries(POSES)) {
    if (ONLY && !ONLY.includes(name.replace(/(Open|More|Blink)$/, ""))) continue;
    const { result, exceptionDetails } = await run(`draw(${JSON.stringify(pose)})`);
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? "No se pudo dibujar");
    const bytes = Buffer.from(result.value, "base64");
    writeFileSync(join(OUT, `${name}.webp`), bytes);
    console.log(name, bytes.length);
  }
} finally {
  chrome.kill();
  server.close();
}
