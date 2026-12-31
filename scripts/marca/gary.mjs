/**
 * Gary, el personaje de los videos (Enigma Shorts), para dentro del juego: assets/images/gary/*.webp.
 * Lo dibuja el mismo código de los videos (motor/dibujos.js), así que es idéntico. Cada gesto es un busto cuadrado cortado
 * por el pecho, con las manos sobre el borde de abajo: en el juego siempre se asoma por detrás de algo.
 * Las manos son una bolita blanca, como en los videos; solo cuando señala saca el dedo.
 * El grande de la ficha (scripts/marca/gary-ficha.webp) es wave con SIZE=900.
 * Uso: node scripts/marca/gary.mjs [carpeta de Enigma Shorts] [carpeta de salida] [gesto,gesto…]   (necesita Chrome)
 */
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { DIBUJO, POSES, SHORTS as CARPETA } from "./gary-dibujo.mjs";

const SHORTS = process.argv[2] ?? CARPETA;
const OUT = process.argv[3] ?? join(dirname(fileURLToPath(import.meta.url)), "../../assets/images/gary");
/** Solo estos gestos (con su segundo dibujo); sin valor, todos. */
const ONLY = process.argv[4]?.split(",");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
/** De sobra para lo grande que sale (92 puntos) en un teléfono de mucha densidad. */
const SIZE = Number(process.env.SIZE ?? 320);

const PAGE = `<!doctype html><script type="module">
${DIBUJO}
window.draw = async (pose) => {
  const c = new OffscreenCanvas(${SIZE}, ${SIZE});
  dibuja(c.getContext("2d"), ${SIZE}, pose);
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
