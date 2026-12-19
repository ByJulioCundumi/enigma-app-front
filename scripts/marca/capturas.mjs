/* Abre la versión web y guarda capturas para Google Play, como un teléfono actual de 1080x2400 (20:9, 360x800 a 3x).
   Uso: npx expo start  y, en otra terminal,  node scripts/marca/capturas.mjs <carpeta> */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Con "web" como segundo argumento: el mismo teléfono a 2x (720x1600), el formato de las capturas de jctoolsdev.com.
const OUT = process.argv[2], WEB = process.argv[3] === "web", APP = process.env.APP_URL ?? "http://localhost:8081/";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
// Nivel 31: el gato en cada idioma (GATO, CAT, CHAT, KATZE, КОШКА, ねこ, 小猫, 고양이…). En la partida se ven las dos primeras letras escritas; luego se completa para el nivel superado.
const LEVEL = 30;
const SHOTS = {
  es: { play: "Jugar", word: ["G", "A", "T", "O"], vip: "Jugador Plus", language: "Idioma", energy: "Energía: 10", close: "Cerrar" },
  en: { play: "Play", word: ["C", "A", "T"], vip: "Plus Player", language: "Language", energy: "Energy: 10", close: "Close" },
  pt: { play: "Jogar", word: ["G", "A", "T", "O"], vip: "Jogador Plus", language: "Idioma", energy: "Energia: 10", close: "Fechar" },
  fr: { play: "Jouer", word: ["C", "H", "A", "T"], vip: "Joueur Plus", language: "Langue", energy: "Énergie: 10", close: "Fermer" },
  it: { play: "Gioca", word: ["G", "A", "T", "T", "O"], vip: "Giocatore Plus", language: "Lingua", energy: "Energia: 10", close: "Chiudi" },
  de: { play: "Spielen", word: ["K", "A", "T", "Z", "E"], vip: "Plus-Spieler", language: "Sprache", energy: "Energie: 10", close: "Schließen" },
  ru: { play: "Играть", word: ["К", "О", "Ш", "К", "А"], vip: "Plus-игрок", language: "Язык", energy: "Энергия: 10", close: "Закрыть" },
  ja: { play: "プレイ", word: ["ね", "こ"], vip: "Plusプレイヤー", language: "言語", energy: "エネルギー: 10", close: "閉じる" },
  zh: { play: "开始", word: ["小", "猫"], vip: "Plus 玩家", language: "语言", energy: "能量: 10", close: "关闭" },
  ko: { play: "플레이", word: ["고", "양", "이"], vip: "Plus 플레이어", language: "언어", energy: "에너지: 10", close: "닫기" },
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
  // Con last, el último botón con esa etiqueta: las teclas van después de las casillas, que también llevan su letra
  // (con letras repetidas, como GATTO, se pulsaría la casilla ya escrita).
  const press = async (label, last = false) => {
    const p = await js(`(()=>{const b=[...document.querySelectorAll('button,[role=button]')]${last ? ".reverse()" : ""}.find(b=>(b.getAttribute('aria-label')||b.innerText).trim()===${JSON.stringify(label)}&&b.offsetWidth&&!b.getAttribute('aria-disabled'));const r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
    await click(...p);
  };
  const shot = async (name) => {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, "base64"));
    console.log(name);
  };
  const open = async (language) => {
    // Formato 2 de store/migrate.ts. Con base por encima del nivel, el 31 sale en el orden fijo: GATO / CAT.
    const save = { energy: { energy: 10, cooldownEndsAt: null, fastRefill: false, credited: [], giftReadyAt: null }, language: { language },
      music: { enabled: false }, progress: { level: LEVEL, seed: 1, base: LEVEL + 1 }, tutorial: { seen: true }, vip: { isVip: false },
      _persist: { version: 2, rehydrated: true } };
    const packed = JSON.stringify(Object.fromEntries(Object.entries(save).map(([k, v]) => [k, JSON.stringify(v)])));
    // A veces la página aún no está lista para guardar: se reintenta.
    for (let i = 0; ; i++) {
      await send("Page.navigate", { url: APP + "favicon.ico" });
      await wait(800 + i * 700);
      try {
        await js(`localStorage.setItem("persist:root", ${JSON.stringify(packed)})`);
        break;
      } catch (e) {
        if (i >= 4) throw e;
      }
    }
    await send("Page.navigate", { url: APP });
    // Espera a que la app pinte su botón de jugar (la primera carga, con la caché de Expo vacía, tarda más).
    for (let i = 0; i < 90; i++) {
      if (await js(`!!document.querySelector('[aria-label="${SHOTS[language].play}"]')`).catch(() => false)) break;
      await wait(1000);
    }
    await wait(3000);
  };

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: WEB ? 2 : 3, mobile: true });
  const type = async (letters) => {
    for (const letter of letters) {
      await press(letter, true);
      await wait(300);
    }
  };
  /** Al entrar en la partida sale un anuncio (en la web, el propio de 15 s): se espera a poder cerrarlo. */
  const closeAd = async (label) => {
    for (let i = 0; i < 25; i++) {
      const found = await js(`[...document.querySelectorAll('button,[role=button]')].some(b=>b.getAttribute('aria-label')===${JSON.stringify(label)}&&b.offsetWidth)`);
      if (found) {
        await press(label);
        await wait(1200);
        return;
      }
      await wait(1000);
    }
  };
  // Con LANGS=pt,fr… solo esos idiomas; sin LANGS, todos.
  const only = process.env.LANGS?.split(",");
  for (const [language, { play, word, vip, language: languageLabel, energy, close }] of Object.entries(SHOTS)) {
    if (only && !only.includes(language)) continue;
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
      // La tienda de energía, con los paquetes.
      await press(energy);
      await wait(1200);
      // La ventana no cabe entera: se baja hasta el final para que se vean los cuatro paquetes.
      await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 180, y: 500, deltaX: 0, deltaY: 600 });
      await wait(600);
      await shot(`${language}-6-energia`);
      await open(language);
    }
    await press(play);
    await wait(2500);
    await closeAd(close);
    // Deja al menos dos casillas vacías: con una sola, la pista sale desactivada.
    const typed = Math.min(2, word.length - 2);
    await type(word.slice(0, typed));
    await wait(500);
    await shot(`${language}-2-partida`);
    await type(word.slice(typed));
    await wait(2600);
    await shot(`${language}-3-nivel`);
  }
  await send("Browser.close");
} finally {
  chrome.kill();
}
