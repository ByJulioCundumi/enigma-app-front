/* Abre la versión web y guarda las pantallas para Google Play, como un teléfono actual de 1080x2400 (20:9, 360x800 a 3x).
   Uso: npx expo start  y, en otra terminal,  node scripts/marca/capturas.mjs <carpeta>
   Con LANGS=pt,fr solo esos idiomas (así se pueden lanzar varios a la vez) y con APP_URL, otra dirección de la app. */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hiddenClues } from "../../data/hidden.ts";

// Con "web" como segundo argumento: el mismo teléfono a 2x (720x1600), el formato de las capturas de jctoolsdev.com.
const OUT = process.argv[2], WEB = process.argv[3] === "web", APP = process.env.APP_URL ?? "http://localhost:8081/";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
// Cada Chrome con su puerto: así se pueden sacar varios idiomas a la vez.
const PORT = 9300 + (process.pid % 600);
/**
 * Los niveles que se enseñan. `hidden`: las pistas boca abajo (0 a 2, en el sentido del reloj).
 * El 31 es el gato en cada idioma (GATO, CAT, CHAT, KATZE, КОШКА, ねこ…); los demás son palabras que se reconocen en todos.
 */
const CAT = 31, TACO = 1608, TOKYO = 2713;
const MODES = [
  { shot: "2-cuatro-pistas", number: CAT, hidden: [] },
  { shot: "3-una-oculta", number: TACO, hidden: [2] },
  { shot: "4-dos-ocultas", number: TOKYO, hidden: [1, 3] },
];
/** Las etiquetas de los botones que se tocan y la palabra del nivel 31. */
const SHOTS = {
  es: { play: "Jugar", word: "GATO", settings: "Ajustes", achievements: "Logros", language: "Idioma" },
  en: { play: "Play", word: "CAT", settings: "Settings", achievements: "Achievements", language: "Language" },
  pt: { play: "Jogar", word: "GATO", settings: "Ajustes", achievements: "Conquistas", language: "Idioma" },
  fr: { play: "Jouer", word: "CHAT", settings: "Réglages", achievements: "Succès", language: "Langue" },
  it: { play: "Gioca", word: "GATTO", settings: "Impostazioni", achievements: "Traguardi", language: "Lingua" },
  de: { play: "Spielen", word: "KATZE", settings: "Einstellungen", achievements: "Erfolge", language: "Sprache" },
  ru: { play: "Играть", word: "КОШКА", settings: "Настройки", achievements: "Достижения", language: "Язык" },
  ja: { play: "プレイ", word: "ねこ", settings: "設定", achievements: "実績", language: "言語" },
  zh: { play: "开始", word: "小猫", settings: "设置", achievements: "成就", language: "语言" },
  ko: { play: "플레이", word: "고양이", settings: "설정", achievements: "업적", language: "언어" },
};
/** Una semilla con la que el nivel tiene justo esas pistas ocultas. */
const seedFor = (number, hidden) => {
  for (let seed = 1; seed < 100000; seed++) if (hiddenClues(seed, number).join() === hidden.join()) return seed;
  throw new Error(`Ninguna semilla oculta ${hidden} en el nivel ${number}`);
};
/** La palabra de un nivel añadido después del 1500 (todos los idiomas tienen el mismo en la misma línea). */
const wordOf = (language, number) => {
  const file = `moreLevels${language[0].toUpperCase()}${language[1]}.ts`;
  const text = readFileSync(new URL(`../../assets/data/topics/${language}/${file}`, import.meta.url), "utf8");
  return text.match(new RegExp(`\\{\\s*id: ${number},\\s*word: "([^"]+)"`))[1].replace(/\s/g, "").toUpperCase();
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const chrome = spawn(CHROME, ["--headless=new", "--mute-audio", `--remote-debugging-port=${PORT}`, "--hide-scrollbars",
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "enigma-"))}`, "about:blank"], { stdio: "ignore" });
try {
  mkdirSync(OUT, { recursive: true });
  let tabs;
  for (let i = 0; i < 40 && !tabs; i++) tabs = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).catch(() => wait(250));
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
  // `label` puede ser solo el principio si acaba en «:» (los logros llevan detrás cuántos hay).
  // Con last, el último botón con esa etiqueta: las teclas van después de las casillas, que también llevan su letra
  // (con letras repetidas, como GATTO, se pulsaría la casilla ya escrita).
  const press = async (label, last = false) => {
    const find = `(()=>{const l=${JSON.stringify(label)};const b=[...document.querySelectorAll('button,[role=button]')]${last ? ".reverse()" : ""}.find(b=>{const n=(b.getAttribute('aria-label')||b.innerText).trim();return(l.endsWith(":")?n.startsWith(l):n===l)&&b.offsetWidth&&!b.getAttribute('aria-disabled')});if(!b)return null;const r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`;
    // Si el botón aún no está, se espera un poco.
    let p = await js(find);
    for (let i = 0; i < 40 && !p; i++) {
      await wait(250);
      p = await js(find);
    }
    if (!p) throw new Error(`Sin botón: ${label}`);
    await click(...p);
  };
  /** Espera a que se quite la cortina de la entrada (LogoIntro) y a que carguen las imágenes: banderas, logo, estrellas… */
  const settled = async () => {
    const ok = `[...document.images].every(i=>i.complete&&i.naturalWidth)&&![...document.querySelectorAll('div')].some(d=>d.offsetHeight>700&&getComputedStyle(d).backgroundColor==='rgb(12, 31, 72)'&&getComputedStyle(d).opacity!=='0')`;
    for (let i = 0; i < 80; i++) {
      if (await js(ok).catch(() => false)) return wait(700);
      await wait(250);
    }
    throw new Error("La pantalla no terminó de cargar");
  };
  /** En el teléfono, un texto que no cabe se encoge (adjustsFontSizeToFit); en la web se corta con «…»: aquí se encoge igual. */
  const fit = `(()=>{for(const e of document.querySelectorAll('div,span')){if(getComputedStyle(e).textOverflow!=='ellipsis'||e.children.length||!e.offsetWidth)continue;
    let size=parseFloat(getComputedStyle(e).fontSize);const r=document.createRange();r.selectNodeContents(e);for(const least=size*0.6;(e.scrollWidth>e.clientWidth||r.getBoundingClientRect().width>e.getBoundingClientRect().width+0.01)&&size>least;)e.style.fontSize=(size-=0.5)+'px'}})()`;
  const shot = async (name) => {
    await settled();
    await js(fit);
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, "base64"));
    console.log(name);
  };
  /** Abre el inicio en el nivel `number`, con las pistas `hidden` boca abajo y unos cuantos logros ya conseguidos. */
  const open = async (language, number = CAT, hidden = [], others = {}) => {
    // Formato 3 de store/migrate.ts. Con base en el nivel, los niveles salen en el orden fijo del archivo.
    const far = number > 1000;
    const seed = seedFor(number, hidden);
    const progress = { level: number - 1, seed, base: number, perfect: far ? 640 : 14, fast: far ? 180 : 12, streak: 6, best: far ? 58 : 12, resetAt: 0, paid: {}, wins: 0 };
    const save = { energy: { energy: 250, cooldownEndsAt: null, fastRefill: false, credited: [], giftReadyAt: null }, language: { language },
      music: { enabled: false }, progress: { seed, langs: { ...others, [language]: progress } }, tutorial: { seen: true }, vip: { isVip: false },
      _persist: { version: 3, rehydrated: true } };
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
  // Cada letra se comprueba: si el toque no llegó (la tecla aún estaba cayendo), se repite.
  const type = async (letters) => {
    for (const letter of letters) {
      const keys = `[...document.querySelectorAll('button,[role=button]')].filter(b=>b.getAttribute('aria-label')===${JSON.stringify(letter)}&&b.getBoundingClientRect().y>560).length`;
      const before = await js(keys);
      for (let i = 0; ; i++) {
        await press(letter, true);
        await wait(400);
        if ((await js(keys)) !== before) break;
        if (i >= 5) throw new Error(`No se escribió ${letter}`);
      }
    }
  };
  /** Entra en la partida del nivel; el primer anuncio sale al minuto, así que aquí nunca llega. */
  const enter = async (language, mode) => {
    await open(language, mode.number, mode.hidden);
    // Si el toque llega antes de que el botón responda, se repite.
    for (let i = 0; i < 5; i++) {
      await press(SHOTS[language].play);
      await wait(1500);
      if (await js("location.pathname.includes('GameRoom')")) break;
    }
    await settled();
    // Las pistas se voltean y las teclas caen antes de poder jugar.
    await wait(2200);
  };
  const only = process.env.LANGS?.split(",");
  for (const [language, labels] of Object.entries(SHOTS)) {
    if (only && !only.includes(language)) continue;
    await open(language);
    await shot(`${language}-1-inicio`);
    for (const mode of MODES) {
      const word = Array.from(mode.number === CAT ? labels.word : wordOf(language, mode.number));
      await enter(language, mode);
      // Deja al menos dos casillas vacías: con una sola, la pista sale desactivada.
      const typed = Math.max(0, Math.min(2, word.length - 2));
      await type(word.slice(0, typed));
      await wait(500);
      await shot(`${language}-${mode.shot}`);
      if (mode.number !== CAT) continue;
      await type(word.slice(typed));
      for (let i = 0; i < 40 && (await js("document.querySelectorAll('[role=button]').length")) > 12; i++) await wait(250);
      // La celebración, las letras que se voltean y el confeti.
      await wait(5000);
      // «Siguiente» enseña una rueda mientras prepara el nivel que viene.
      for (let i = 0; i < 60 && (await js("[...document.querySelectorAll('[role=progressbar]')].some(b=>b.offsetWidth<60&&b.offsetWidth)")); i++) await wait(250);
      // Si el equipo va lento, pasa el minuto y sale el anuncio propio: se cierra en cuanto deja.
      const ad = `(()=>{const b=[...document.querySelectorAll('[role=button]')].find(b=>{const r=b.getBoundingClientRect();return r.y<60&&r.x>290&&r.width&&r.width<56&&Math.abs(r.width-r.height)<2});if(!b)return null;const r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`;
      for (let i = 0; i < 30; i++) {
        const at = await js(ad);
        if (!at) break;
        await click(...at);
        await wait(700);
      }
      await wait(800);
      await shot(`${language}-6-nivel`);
    }
    await open(language, TOKYO);
    await settled();
    await press(labels.settings);
    await wait(1200);
    await press(`${labels.achievements}:`);
    await wait(1500);
    await shot(`${language}-5-logros`);
    // En los demás idiomas, algo de avance: cada uno guarda el suyo.
    const others = Object.fromEntries(Object.keys(SHOTS).map((code, i) => [code, { level: [2712, 640, 58, 1204, 12, 310, 4, 95, 21, 7][i], seed: 1, base: 0,
      perfect: 0, fast: 0, streak: 0, best: 0, resetAt: 0, paid: {}, wins: 0 }]));
    await open(language, CAT, [], others);
    await settled();
    await press(labels.language);
    await wait(1200);
    await shot(`${language}-7-idiomas`);
  }
  await send("Browser.close");
} finally {
  chrome.kill();
}
