/* Graba el video de la ficha de Google Play (1920x1080, 30 fps) con el juego de verdad y Gary, en un idioma.
   El juego corre con un reloj propio: cada fotograma avanza 1/30 s y se fotografía, así que sale fluido aunque el equipo vaya lento.
   Guarda los fotogramas y sonidos.json; los junta scripts/marca/video.py.
   Gary se dibuja en vivo (gary-dibujo.mjs), para que siga la partida con los ojos.
   Uso: node scripts/marca/video.mjs <idioma> <carpeta>   (con la web de Expo abierta: APP_URL)
   Con FPS=5 se graba solo uno de cada seis, para mirar el resultado enseguida. */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { hiddenClues } from "../../data/hidden.ts";
import { dayOf } from "../../data/progress.ts";
import { DIBUJO, POSES, SHORTS } from "./gary-dibujo.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const [LANG, OUT] = process.argv.slice(2);
const APP = process.env.APP_URL ?? "http://localhost:8081/";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9300 + (process.pid % 600);
const EVERY = 30 / Number(process.env.FPS ?? 30);
const DT = 1000 / 30, NUMBER = 31, HIDDEN = [0];
/** El botón de jugar, el de pista, la palabra del nivel 31 y una respuesta que no es. */
const WORDS = {
  es: ["Jugar", "Pista", "GATO", "PUMA"], en: ["Play", "Hint", "CAT", "DOG"], pt: ["Jogar", "Dica", "GATO", "PUMA"], fr: ["Jouer", "Indice", "CHAT", "LION"],
  it: ["Gioca", "Indizio", "GATTO", "TIGRE"], de: ["Spielen", "Tipp", "KATZE", "TIGER"], ru: ["Играть", "Подсказка", "КОШКА", "ПАНДА"],
  ja: ["プレイ", "ヒント", "ねこ", "いぬ"], zh: ["开始", "提示", "小猫", "小狗"], ko: ["플레이", "힌트", "고양이", "강아지"],
}[LANG];
/** Los gestos del video: los del juego, pero hacia el teléfono, que aquí queda a la derecha. Los ojos los mueve la mirada. */
const { idle, wave, waveOpen, panic, panicOpen, cheer, cheerOpen } = POSES;
const happy = { mood: "normal", boca: "sonrisa" }, HIT = { handR: [160, -440] };
const GESTURES = {
  idle, wave, waveOpen, panic, panicOpen, cheer, cheerOpen,
  hello: { ...wave, ...happy }, helloOpen: { ...waveOpen, mood: "normal" },
  watch: { mood: "normal", boca: "recta" }, think: { mood: "normal", boca: "recta", over: [[50, -338]] }, smile: { ...happy },
  whack: { ...HIT, mood: "picaro", boca: "lado", headR: -0.06, headX: 5, lean: -0.05 },
  shaken: { ...HIT, mood: "asombro", boca: "dientes", headR: 0.09, headX: 9, headY: -4 }, shakenMore: { ...HIT, mood: "asombro", boca: "ola", headR: -0.09, headX: -9, headY: 4 },
  proud: { handR: [22, -290], mood: "picaro", boca: "sonrisa", headR: 0.03, headY: -12 },
  toss: { handR: [152, -470], mood: "picaro", boca: "lado", headR: -0.08, headX: 6, lean: -0.05, gear: "tile", gearHand: "handR" }, tossMore: { ...happy, handR: [184, -350], headR: 0.08, headX: -4, headY: -4, lean: 0.05 },
  read: { handR: [170, -455], mood: "normal", boca: "lado" }, readOpen: { handR: [178, -472], mood: "normal", boca: "o", headY: -7 },
  enjoy: { ...happy, handL: [-150, -400], handR: [150, -400] }, enjoyOpen: { handL: [-156, -424], handR: [156, -424], mood: "normal", boca: "o", headY: -7 },
};

const read = (file) => readFileSync(join(ROOT, file), "utf8");
const icons = {};
for (const file of ["iconPaths", "iconPathsExtra"]) for (const [, name, d] of read(`components/${file}.ts`).matchAll(/^ {2}(\w+):\s*"([^"]+)"/gm)) icons[name] = d;
/** Los títulos y el lema ya están traducidos en ficha.html. */
const table = (name) => new Function(`return ${read("scripts/marca/ficha.html").match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n\\})\\[idioma\\]`))[1]}`)()[LANG];
const banner = table("GRAFICO");
const PAGE = read("scripts/marca/video.html").replace("/*DATOS*/{}", () => JSON.stringify({ idioma: LANG, titulos: table("TITULOS"), lista: banner.lista, lema: banner.lema, iconos: icons, gestos: GESTURES })).replace("/*DIBUJO*/", () => DIBUJO.replaceAll("/motor/", "./motor/"));

/** Dentro del juego: el reloj, los sonidos que pide y lo que Gary hace. */
const INSIDE = `(()=>{ if(window===top)return;
  const now0=performance.now.bind(performance),D=Date,raf0=requestAnimationFrame.bind(window),st0=setTimeout.bind(window);
  let t=now0(),manual=false,last=t,id=1;const base=D.now()-t,timers=new Map(),frames=new Map();
  performance.now=()=>t;
  window.Date=class extends D{constructor(...a){a.length?super(...a):super(Math.floor(base+t))}static now(){return Math.floor(base+t)}};
  window.setTimeout=(f,ms=0,...a)=>{timers.set(++id,{at:t+Math.max(1,+ms||0),f,a});return id};
  window.setInterval=(f,ms=0,...a)=>{timers.set(++id,{at:t+Math.max(4,+ms||0),f,a,every:Math.max(4,+ms||0)});return id};
  window.clearTimeout=window.clearInterval=(i)=>{timers.delete(i)};
  window.requestAnimationFrame=(f)=>{frames.set(++id,f);return id};window.cancelAnimationFrame=(i)=>{frames.delete(i)};
  const safe=(f,...a)=>{try{typeof f==='function'&&f(...a)}catch(e){console.error(e)}};
  const tick=(dt)=>{const end=t+dt;
    for(let n=0;n<5000;n++){let next=null,key;for(const [k,v] of timers)if(v.at<=end&&(!next||v.at<next.at)){next=v;key=k}
      if(!next)break;t=Math.max(t,next.at);if(next.every)next.at=t+next.every;else timers.delete(key);safe(next.f,...next.a)}
    t=end;const all=[...frames.values()];frames.clear();for(const f of all)safe(f,t)};
  const css=new Map(),styles=()=>{for(const a of document.getAnimations()){if(!css.has(a)){css.set(a,t-(Number(a.currentTime)||0));a.pause()}
      const at=t-css.get(a),end=a.effect?.getComputedTiming().endTime;if(end!==Infinity&&at>=end){css.delete(a);a.finish()}else a.currentTime=at}};
  const live=()=>{if(manual)return;const n=now0();tick(Math.min(100,n-last));last=n;raf0(live)};raf0(live);
  const turn=()=>new Promise((r)=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)});
  window.step=async(ms)=>{manual=true;for(let i=0;i<2;i++){tick(ms/2);await turn();await turn();styles()}await new Promise((r)=>st0(r,0));return t};
  // Los sonidos no suenan: se apuntan, con su momento.
  window.sounds=[];const M=HTMLMediaElement.prototype,state=new WeakMap(),of=(m)=>{if(!state.has(m))state.set(m,{id:++id,pos:0,since:null});return state.get(m)};
  const pos=(m)=>{const s=of(m);return s.pos+(s.since===null?0:(t-s.since)/1000)};
  const note=(m,what)=>window.sounds.push({t,what,id:of(m).id,src:m.src,at:pos(m),loop:m.loop,volume:m.volume,rate:m.playbackRate});
  M.play=function(){const s=of(this);if(s.since===null)s.since=t;note(this,'play');return Promise.resolve()};
  M.pause=function(){const s=of(this);if(s.since===null)return;s.pos=pos(this);s.since=null;note(this,'pause')};
  Object.defineProperty(M,'currentTime',{get(){return pos(this)},set(v){const s=of(this);s.pos=+v||0;if(s.since!==null){s.since=t;note(this,'play')}}});
  const volume=Object.getOwnPropertyDescriptor(M,'volume');
  Object.defineProperty(M,'volume',{get(){return volume.get.call(this)},set(v){volume.set.call(this,v);if(of(this).since!==null)note(this,'volume')}});
  // El icono de desarrollo de Expo, fuera.
  addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.__expo_fast_refresh{display:none!important}';document.head.append(s)});
  // El azar, siempre el mismo.
  let seed=${Number(process.env.SEED ?? 7)};Math.random=()=>{seed=(seed+0x6d2b79f5)|0;let x=Math.imul(seed^(seed>>>15),1|seed);x=(x+Math.imul(x^(x>>>7),61|x))^x;return((x^(x>>>14))>>>0)/4294967296};
  const WRONG=${JSON.stringify(Array.from(WORDS[3]))};
  const acts={greeting:()=>()=>'hello',endTopic:()=>()=>'win',pickLine:()=>(l)=>l[Math.min(2,l.length-1)],commentsEnd:()=>()=>true,choose:()=>(_,other)=>({topic:other()}),
    roomTalk:()=>()=>null,mayMove:()=>()=>false,feelsLikeTalking:()=>()=>false,garyOnWrong:()=>()=>'facepalm',nextGag:()=>()=>'boing',spareKeys:()=>()=>[],
    // El teclado lleva también las letras de la respuesta equivocada.
    buildKeyboard:(real)=>(letters,fillers)=>{const keys=real(letters,fillers),free=keys.map((k,i)=>[k,i]);for(const l of [...letters,...WRONG]){const i=free.findIndex(([k])=>k===l);if(i>=0)free.splice(i,1)}
      const have=[...keys];for(const l of [...new Set(WRONG)]){const need=WRONG.filter((x)=>x===l).length-have.filter((x)=>x===l).length;for(let i=0;i<need;i++){const spot=free.pop();if(spot)keys[spot[1]]=l}}return keys}};
  const define=Object.defineProperty;
  Object.defineProperty=(o,k,d)=>define(o,k,d?.get&&d.enumerable&&Object.hasOwn(acts,k)?{...d,get:()=>acts[k](d.get.call(o))}:d);
})()`;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const frames = join(OUT, "fotogramas");
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });
const chrome = spawn(CHROME, ["--headless=new", "--mute-audio", `--remote-debugging-port=${PORT}`, "--hide-scrollbars", `--user-data-dir=${mkdtempSync(join(tmpdir(), "enigma-video-"))}`, "about:blank"], { stdio: "ignore" });
try {
  let tabs;
  for (let i = 0; i < 60 && !tabs; i++) tabs = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).catch(() => wait(250));
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((done) => (ws.onopen = done));
  let id = 0;
  const waiting = new Map();
  const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method, params })); });
  const TYPES = { html: "text/html; charset=utf-8", webp: "image/webp", js: "text/javascript; charset=utf-8" };
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === "Fetch.requestPaused") {
      // Las páginas y dibujos del video, en la misma dirección que el juego.
      const path = decodeURIComponent(new URL(m.params.request.url).pathname).replace(/^\/video\/?/, "");
      const body = path === "" ? Buffer.from(PAGE) : path === "logo.webp" ? readFileSync(join(ROOT, "assets/images/logo.webp")) : path === "vacia" ? Buffer.from("<!doctype html>") : /^motor\/[\w./-]+\.js$/.test(path) ? readFileSync(join(SHORTS, normalize(path))) : Buffer.from("");
      return void send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: TYPES[path.split(".").at(-1)] ?? TYPES.html }], body: body.toString("base64") });
    }
    if (m.method === "Runtime.exceptionThrown") console.log("página:", m.params.exceptionDetails.exception?.description?.slice(0, 300));
    waiting.get(m.id)?.(m.result ?? m.error);
    waiting.delete(m.id);
  };
  const js = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result?.value;
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: `${APP}video*` }] });
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: INSIDE });

  let seed = 1;
  while (hiddenClues(seed, NUMBER).join() !== HIDDEN.join()) seed++;
  const progress = { level: NUMBER - 1, seed, base: NUMBER, perfect: 14, fast: 12, streak: 6, best: 12, resetAt: 0, paid: {}, wins: 0, days: 12, bestDays: 12, lastDay: dayOf(new Date()), shared: 14, lastShared: 0, invites: 5, lastInvite: 0 };
  const save = { energy: { energy: 250, cooldownEndsAt: null, fastRefill: false, credited: [], giftReadyAt: null }, language: { language: LANG }, music: { enabled: true },
    progress: { seed, langs: { [LANG]: progress } }, tutorial: { seen: true }, vip: { isVip: false }, _persist: { version: 3, rehydrated: true } };
  await send("Page.navigate", { url: `${APP}video/vacia` });
  await wait(600);
  await js(`localStorage.setItem("persist:root", ${JSON.stringify(JSON.stringify(Object.fromEntries(Object.entries(save).map(([k, v]) => [k, JSON.stringify(v)]))))})`);
  await send("Page.navigate", { url: `${APP}video/` });
  await wait(1200);
  await js(`(()=>{const f=document.createElement('iframe');f.src=${JSON.stringify(APP)};document.querySelector('#pantalla').append(f);window.game=f.contentWindow})()`);
  const inside = (code) => js(`game.eval(${JSON.stringify(code)})`);
  const has = (label) => `!!document.querySelector('[aria-label=${JSON.stringify(label)}]')`;
  for (let i = 0; ; i++) {
    if (await inside(has(WORDS[0])).catch(() => false)) break;
    if (i > 400) throw new Error("El juego no cargó");
    await wait(150);
  }
  for (let i = 0; i < 100 && !(await js("window.listo === true")); i++) await wait(100);
  const start = await inside(`step(1)`);
  await js(`Promise.all([...document.images].map((i)=>i.decode().catch(()=>{})))`);
  // Hasta que se abre la cortina de la entrada y Gary está a punto de saludar.
  const lead = Number(process.env.LEAD ?? 2300);
  for (let at = 0; at < lead; at += DT) await inside(`step(${DT})`);
  await wait(500);
  const zero = await inside("performance.now()");

  // ---- El guion ----
  let n = 0;
  const e = { t: 0, titulo: 4, desde: -1, gary: { gesto: "wave", otro: "waveOpen", habla: true, desde: 0, x: 728, y: 452, k: 1, mira: null }, mano: { x: 1560, y: 1180, ver: 0, pulsada: 0 }, onda: 9, ondaX: 0, ondaY: 0, fin: 0 };
  /** En un teléfono, un texto que no cabe se encoge; en la web se corta con «…»: aquí se encoge igual. */
  const FIT = `(()=>{for(const e of document.querySelectorAll('div,span')){if(e.children.length||!e.offsetWidth)continue;const c=getComputedStyle(e);const one=c.textOverflow==='ellipsis',many=c.webkitLineClamp>1;if(!one&&!many)continue;
    let size=parseFloat(c.fontSize);for(const least=size*0.6;(one&&!many?e.scrollWidth>e.clientWidth:e.scrollHeight>e.clientHeight+1)&&size>least;)e.style.fontSize=(size-=0.5)+'px'}})()`;
  /** Adónde mira: sin nada, a la cámara. Lo del teléfono, en puntos del video. */
  const CAMERA = null, FINGER = "dedo", CARDS = [[1504, 316], [1676, 316], [1504, 484], [1676, 484]], BOXES = [1590, 672], STARS = [1590, 130], MINI = [1420, 860], MINI_HOME = [1690, 330];
  const LIST = [330, 700], TITLE = [420, 420], CEILING = [980, 60], ABOVE = [1240, 120];
  let looks = [[99, CAMERA]], since = 0;
  /** Las miradas de esta parte: [segundos, adónde]; la última se queda. */
  const eyes = (...list) => { looks = list; since = n; };
  const look = () => {
    let at = (n - since) / 30, i = 0;
    while (i < looks.length - 1 && at >= looks[i][0]) at -= looks[i++][0];
    const to = looks[i][1];
    e.gary.mira = to === FINGER ? [e.mano.x, Math.min(e.mano.y, 1000)] : to;
  };
  const frame = async (each) => {
    await inside(`step(${DT})`);
    if (n % 3 === 0) await inside(FIT);
    e.t = n / 30;
    e.onda += 1 / 30;
    each?.();
    look();
    await js(`draw(${JSON.stringify(e)})`);
    if (n % EVERY === 0) {
      const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 95, optimizeForSpeed: true });
      writeFileSync(join(frames, `${String(n / EVERY).padStart(5, "0")}.jpg`), Buffer.from(data, "base64"));
    }
    n++;
  };
  const run = async (seconds, each) => { const total = Math.round(seconds * 30); for (let i = 0; i < total; i++) await frame(each && (() => each((i + 1) / total))); };
  const title = (i) => { e.titulo = i; e.desde = n / 30; };
  const gary = (gesto, habla = false, otro = `${gesto}Open`) => { e.gary = { ...e.gary, gesto, habla, otro, desde: n / 30 }; };
  const ease = (p) => p * p * (3 - 2 * p);
  /** El centro de algo del juego, en el video. */
  const spot = async (find) => {
    const at = await inside(`(()=>{const b=${find};if(!b)return null;const r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
    if (!at) { writeFileSync(join(OUT, "fallo.png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")); throw new Error(`No está: ${find}`); }
    return { x: 1366 + at[0] * 1.25, y: 40 + at[1] * 1.25 };
  };
  const BUTTONS = "[...document.querySelectorAll('button,[role=button]')].filter(b=>b.offsetWidth&&!b.getAttribute('aria-disabled')&&getComputedStyle(b.parentElement).pointerEvents!=='none')";
  const button = (label) => `${BUTTONS}.find(b=>{const t=(b.getAttribute('aria-label')||b.innerText).trim(),w=${JSON.stringify(label)};return t.startsWith(w)&&!/^\\p{L}/u.test(t.slice(w.length))})`;
  const key = (letter) => `${BUTTONS}.reverse().find(b=>b.getAttribute('aria-label')===${JSON.stringify(letter)}&&b.getBoundingClientRect().y>560)`;
  const clear = `${BUTTONS}.filter(b=>{const r=b.getBoundingClientRect();return r.y>545&&r.y<610&&r.height>40}).sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x)[0]`;
  const hiddenCard = `${BUTTONS}.find(b=>{const y=b.getBoundingClientRect().y;return/: [0-9]+$/.test(b.getAttribute('aria-label')??'')&&y>150&&y<440})`;
  const mouse = (type, at) => send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
  /** El dedo va hasta allí y toca. */
  const tap = async (find, seconds = 0.4) => {
    const to = await spot(find), from = { ...e.mano };
    await run(seconds, (p) => Object.assign(e.mano, { x: from.x + (to.x - from.x) * ease(p), y: from.y + (to.y - from.y) * ease(p), ver: Math.max(from.ver, Math.min(1, p * 3)) }));
    await mouse("mouseMoved", to);
    await mouse("mousePressed", to);
    Object.assign(e, { onda: 0, ondaX: to.x, ondaY: to.y });
    await run(0.1, (p) => (e.mano.pulsada = p));
    await mouse("mouseReleased", to);
    await run(0.1, (p) => (e.mano.pulsada = 1 - p));
  };
  const rest = async (seconds, x = 1720, y = 1150) => { const from = { ...e.mano }; await run(seconds, (p) => { const q = Math.min(1, (p * seconds) / 0.5); Object.assign(e.mano, { x: from.x + (x - from.x) * ease(q), y: from.y + (y - from.y) * ease(q), ver: from.ver * (1 - Math.max(0, q * 2 - 1)) }); }); };
  const log = (what) => console.log(LANG, (n / 30).toFixed(1), what);

  // Gary saluda en el inicio.
  eyes([0.9, CAMERA], [0.8, MINI_HOME], [0.6, CARDS[1]], [0.5, TITLE], [0.9, CAMERA]);
  await run(0.8);
  gary("hello", true);
  await run(2.5);
  gary("smile"); eyes([99, FINGER]);
  await run(0.3);
  log("jugar");
  await tap(button(WORDS[0]), 0.6);
  // La partida: las 4 pistas, una boca abajo.
  title(0); gary("watch");
  eyes([0.35, CARDS[1]], [0.35, CARDS[2]], [0.4, CARDS[3]], [0.35, CARDS[0]], [0.45, CEILING], [0.45, CARDS[1]], [9, BOXES]);
  await run(1.1);
  gary("think");
  await rest(1.5);
  log("respuesta equivocada");
  gary("smile"); eyes([9, FINGER]);
  for (const letter of WORDS[3]) await tap(key(letter), 0.2);
  gary("panic", true); eyes([0.55, BOXES], [9, CAMERA]);
  await run(0.9);
  // Se borra antes de pedir la pista: con la respuesta equivocada puesta, la letra nueva podría formar otra palabra.
  await tap(clear, 0.3);
  await run(0.2);
  title(2); gary("whack"); eyes([0.25, CAMERA], [9, CARDS[0]]);
  log("pista oculta");
  await tap(hiddenCard, 0.45);
  await rest(0.7);
  gary("shaken", true, "shakenMore"); eyes([0.35, CARDS[0]], [9, LIST]);
  await run(0.7);
  gary("proud"); eyes([0.6, CARDS[0]], [0.45, CAMERA], [9, CARDS[1]]);
  await run(1);
  // La mano baja del pecho antes de coger la letra: así no le cruza la cara.
  gary("smile");
  await run(0.3);
  log("pista de letra");
  title(0); gary("toss"); eyes([9, FINGER]);
  await tap(button(WORDS[1]), 0.45);
  await run(0.45);
  gary("tossMore"); eyes([0.7, BOXES], [9, CAMERA]);
  await rest(1.1);
  log("la palabra");
  gary("read", true); eyes([9, FINGER]);
  // La letra que puso Gary ya está: se escriben las demás.
  const boxes = await inside(`(()=>{const w=${JSON.stringify(Array.from(WORDS[2]))};const row=[...document.querySelectorAll('button,[role=button]')].filter(b=>{const r=b.getBoundingClientRect();return r.y>440&&r.y<560&&r.height>30&&r.width>25&&r.y+r.height<570}).slice(0,w.length);return row.map(b=>(b.getAttribute('aria-label')||b.innerText||'')).join('|')})()`);
  const cells = boxes.split("|");
  log(`casillas ${boxes}`);
  // El cursor sigue después de esa letra y, al llegar al final, vuelve al principio.
  const word = Array.from(WORDS[2]), given = cells.findIndex((c, i) => c.includes(word[i]));
  if (given < 0) throw new Error(`No está la letra de la pista: ${boxes}`);
  for (let i = 1; i < word.length; i++) await tap(key(word[(given + i) % word.length]), 0.28);
  gary("cheer", true); title(6);
  log("ganado");
  await rest(1.7);
  gary("enjoy", true); eyes([1, STARS], [0.5, CAMERA], [0.6, CARDS[2]], [9, MINI]);
  await run(2.4);
  gary("smile"); eyes([0.5, MINI], [0.5, TITLE], [0.5, CARDS[3]], [9, CAMERA]);
  await run(2.1);
  if (await inside("document.elementFromPoint(60,690)?.closest('[role=button],button')?.getAttribute('aria-label')?.length===1")) throw new Error("La palabra no se completó");
  // El cierre.
  log("cierre");
  gary("hello", true); eyes([0.9, CAMERA], [0.7, [480, 330]], [0.6, [520, 640]], [0.4, ABOVE], [9, CAMERA]);
  const from = { ...e.gary };
  await run(0.8, (p) => { e.fin = p; const q = ease(p); e.gary.x = from.x + (1130 - from.x) * q; e.gary.y = from.y + (448 - from.y) * q; e.gary.k = 1 + 0.4 * q; });
  await run(1.8);
  gary("wave", true);
  await run(1.4);
  const sounds = JSON.parse(await inside("JSON.stringify(sounds)"));
  writeFileSync(join(OUT, "sonidos.json"), JSON.stringify({ zero, seconds: n / 30, fps: 30 / EVERY, start, sounds }));
  log("listo");
  await send("Browser.close");
} finally {
  chrome.kill();
}
