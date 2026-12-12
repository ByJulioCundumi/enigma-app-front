/* Abre la versión web y guarda capturas para Google Play, como un teléfono de 1080x1920 (9:16, lo que acepta Play).
   Uso: npx expo start  y, en otra terminal,  node scripts/marca/capturas.mjs <carpeta> */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Con "web" como segundo argumento: teléfono de 360x800 (9:20), el formato de las capturas de jctoolsdev.com.
const OUT = process.argv[2], WEB = process.argv[3] === "web", APP = "http://localhost:8081/";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
// Nivel 31: GATO / CAT. En la partida se ven las dos primeras letras escritas; luego se completa para el nivel superado.
const LEVEL = 30;
const SHOTS = {
  es: { play: "Jugar", word: ["G", "A", "T", "O"], vip: "Jugador VIP", language: "Idioma" },
  en: { play: "Play", word: ["C", "A", "T"], vip: "VIP Player", language: "Language" },
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const chrome = spawn(CHROME, ["--headless=new", "--mute-audio", "--remote-debugging-port=9334", "--hide-scrollbars",
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "enigma-"))}`, "about:blank"], { stdio: "ignore" });
try {
  mkdirSync(OUT, { recursive: true });
  let tabs;
  for (let i = 0; i < 40 && !tabs; i++) tabs = await fetch("http://127.0.0.1:9334/json").then((r) => r.json()).catch(() => wait(250));
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((done) => (ws.onopen = done));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m.result ?? m.error); waiting.delete(m.id); };
  const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result?.value;
  };
  const click = async (x, y) => {
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  const press = async (label) => {
    const p = await js(`(()=>{const b=[...document.querySelectorAll('button,[role=button]')].find(b=>(b.getAttribute('aria-label')||b.innerText).trim()===${JSON.stringify(label)}&&b.offsetWidth&&!b.getAttribute('aria-disabled'));const r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
    await click(...p);
  };
  const shot = async (name) => {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, "base64"));
    console.log(name);
  };
  const open = async (language) => {
    const save = { energy: { energy: 10, cooldownEndsAt: null }, language: { language }, music: { enabled: false },
      progress: { level: LEVEL }, tutorial: { seen: true }, vip: { isVip: false }, _persist: { version: 1, rehydrated: true } };
    const packed = JSON.stringify(Object.fromEntries(Object.entries(save).map(([k, v]) => [k, JSON.stringify(v)])));
    await send("Page.navigate", { url: APP + "favicon.ico" });
    await wait(800);
    await js(`localStorage.setItem("persist:root", ${JSON.stringify(packed)})`);
    await send("Page.navigate", { url: APP });
    await wait(6000);
  };

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", WEB
    ? { width: 360, height: 800, deviceScaleFactor: 2, mobile: true }
    : { width: 405, height: 720, deviceScaleFactor: 1080 / 405, mobile: true });
  const type = async (letters) => {
    for (const letter of letters) {
      await press(letter);
      await wait(300);
    }
  };
  for (const [language, { play, word, vip, language: languageLabel }] of Object.entries(SHOTS)) {
    await open(language);
    await shot(`${language}-1-inicio`);
    if (!WEB) {
      await press(vip);
      await wait(1200);
      await shot(`${language}-4-plus`);
      await open(language);
      await press(languageLabel);
      await wait(1200);
      await shot(`${language}-5-idiomas`);
      await open(language);
    }
    await press(play);
    await wait(2500);
    await type(word.slice(0, 2));
    await wait(500);
    await shot(`${language}-2-partida`);
    await type(word.slice(2));
    await wait(2600);
    await shot(`${language}-3-nivel`);
  }
  await send("Browser.close");
} finally {
  chrome.kill();
}
