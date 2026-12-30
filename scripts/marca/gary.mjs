/**
 * Gary, el personaje de los videos (Enigma Shorts), para dentro del juego: assets/images/gary/*.webp.
 * Lo dibuja el mismo código de los videos (motor/dibujos.js), así que es idéntico. Cada gesto es un busto cuadrado cortado
 * por el pecho, con las manos sobre el borde de abajo: en el juego siempre se asoma por detrás de algo.
 * wink, think y thinkBlink no salen de aquí: están compuestos a partir de idle, lookUp y lookUpBlink.
 * Uso: node scripts/marca/gary.mjs [carpeta de Enigma Shorts] [carpeta de salida]   (necesita Chrome)
 */
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const SHORTS = process.argv[2] ?? join(homedir(), "OneDrive/Desktop/Enigma Shorts");
const OUT = process.argv[3] ?? join(dirname(fileURLToPath(import.meta.url)), "../../assets/images/gary");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
/** De sobra para lo grande que sale (92 puntos) en un teléfono de mucha densidad. */
const SIZE = 320;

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
};

const PAGE = `<!doctype html><script type="module">
import * as D from "/motor/dibujos.js";
import { C, ell, line, shape } from "/motor/motor.js";
window.draw = async (pose) => {
  const c = new OffscreenCanvas(${SIZE}, ${SIZE}), g = c.getContext("2d");
  // El cuadro va de -215 a 215 a lo ancho y de 676 a 246 por encima del suelo.
  g.scale(${SIZE} / 430, ${SIZE} / 430); g.translate(215, 676);
  D.person(g, { x: 0, y: 0, noLegs: true, ...pose });
  if (pose.finger) {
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
