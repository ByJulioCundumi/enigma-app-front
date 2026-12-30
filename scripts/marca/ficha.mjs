/* Genera las imágenes de la ficha de Google Play en docs/play/<idioma>/: capturas de 1080x1920 con título (de las
   pantallas que guarda capturas.mjs) y el gráfico destacado de 1024x500. Solo necesita Chrome.
   Uso: node scripts/marca/capturas.mjs <carpeta>  y luego  node scripts/marca/ficha.mjs <carpeta> */
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SHOTS = resolve(process.argv[2]);
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9300 + (process.pid % 600);
/** En el orden de la ficha (Google Play admite ocho como mucho); los títulos están en ficha.html. */
const SCENES = ["1-inicio", "2-cuatro-pistas", "3-una-oculta", "4-dos-ocultas", "5-gary", "6-logros", "7-nivel", "8-idiomas"];

const icons = {};
for (const file of ["iconPaths", "iconPathsExtra"])
  for (const [, name, d] of readFileSync(join(ROOT, `components/${file}.ts`), "utf8").matchAll(/^ {2}(\w+):\s*"([^"]+)"/gm)) icons[name] = d;

const tmp = mkdtempSync(join(tmpdir(), "enigma-ficha-"));
const page = join(tmp, "ficha.html");
writeFileSync(page, readFileSync(join(ROOT, "scripts/marca/ficha.html"), "utf8").replace("/*ICONOS*/{}", () => JSON.stringify(icons)));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const chrome = spawn(CHROME, ["--headless=new", "--allow-file-access-from-files", `--remote-debugging-port=${PORT}`, "--hide-scrollbars",
  `--user-data-dir=${join(tmp, "p")}`, "about:blank"], { stdio: "ignore" });
try {
  let tabs;
  for (let i = 0; i < 40 && !tabs; i++) tabs = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).catch(() => wait(250));
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((done) => (ws.onopen = done));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m.result ?? m.error); waiting.delete(m.id); };
  const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable");

  const draw = async (params, width, height, file) => {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `${pathToFileURL(page)}?${new URLSearchParams(params)}` });
    // Listo cuando la página nueva dibujó su hoja y cargaron sus imágenes.
    const ready = `location.search.length>1&&!!document.querySelector('.hoja')&&[...document.images].every(i=>i.complete&&i.naturalWidth)`;
    for (let i = 0; ; i++) {
      const r = await send("Runtime.evaluate", { expression: `document.readyState==='complete'&&${ready}`, returnByValue: true });
      if (r?.result?.value) break;
      if (i > 100) throw new Error(`No cargó ${file}`);
      await wait(100);
    }
    await wait(150);
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(file, Buffer.from(data, "base64"));
  };

  const logo = pathToFileURL(join(ROOT, "assets/images/logo.webp")).href;
  const gary = pathToFileURL(join(ROOT, "scripts/marca/gary-ficha.webp")).href;
  // Los idiomas de los que hay capturas en la carpeta.
  const languages = readdirSync(SHOTS).filter((f) => f.endsWith("-1-inicio.png")).map((f) => f.split("-")[0]).sort();
  for (const language of languages) {
    const out = join(ROOT, "docs/play", language);
    mkdirSync(out, { recursive: true });
    for (const [n, scene] of SCENES.entries()) {
      const raw = join(SHOTS, `${language}-${scene}.png`);
      copyFileSync(raw, join(out, `pantalla-${scene}.png`));
      await draw({ tipo: "captura", n, idioma: language, pantalla: pathToFileURL(raw).href, ...(scene === "5-gary" && { gary }) }, 1080, 1920, join(out, `captura-${scene}.png`));
    }
    await draw({ tipo: "grafico", idioma: language, carpeta: pathToFileURL(SHOTS).href, logo }, 1024, 500, join(out, "grafico-destacado.png"));
    console.log(language, "listo");
  }
  await send("Browser.close");
} finally {
  chrome.kill();
}
