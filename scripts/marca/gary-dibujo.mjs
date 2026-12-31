/** Los gestos de Gary y cómo se dibuja, con el mismo código de los videos (Enigma Shorts, motor/dibujos.js).
    Lo usan gary.mjs (los dibujos del juego) y video.mjs (Gary en vivo, en el video de la ficha). */
import { homedir } from "node:os";
import { join } from "node:path";

export const SHORTS = join(homedir(), "OneDrive/Desktop/Enigma Shorts");

/** Las manos, apoyadas en el borde. */
const REST = { handL: [-118, -254], handR: [118, -254] };
const UP = { ...REST, mood: "normal", boca: "recta", eyes: [-0.75, -0.95], headR: -0.05, headY: -4 };
const DOWN = { ...REST, mood: "normal", boca: "recta", eyes: [-0.6, 1], headR: -0.03, headY: 4 };
const LEFT = { ...REST, mood: "normal", boca: "sonrisa", eyes: [-1, 0.45], headR: -0.06 };
// Señala con el brazo estirado.
// Señala con el dedo: `finger` es la mano que lo saca y hacia dónde apunta (en grados: 0 a la derecha, 90 abajo). Las demás manos son bolitas.
const POINT_UP = { ...UP, boca: "sonrisa" };
const POINT_DOWN = { ...DOWN, boca: "sonrisa", eyes: [-0.8, 0.9] };
export const POSES = {
  idle: { ...REST, mood: "normal", boca: "sonrisa", eyes: [0.1, 0.35] },
  blink: { ...REST, mood: "normal", boca: "sonrisa", eyes: [0.1, 0.35], blink: 1 },
  wink: { ...REST, mood: "normal", boca: "sonrisa", eyes: [0.1, 0.35], wink: true },
  // En la partida, callado: mira las pistas (arriba) o las teclas y los botones (abajo).
  lookUp: UP,
  lookUpBlink: { ...UP, blink: 1 },
  lookDown: DOWN,
  lookDownBlink: { ...DOWN, blink: 1 },
  // Piensa, con la mano en la barbilla.
  think: { ...UP, over: [[50, -338]] },
  thinkBlink: { ...UP, blink: 1, over: [[50, -338]] },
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
  pointUp: { ...POINT_UP, handL: [-159, -428], finger: ["L", 228] },
  pointUpMore: { ...POINT_UP, handL: [-168, -446], finger: ["L", 228], headR: -0.08 },
  pointDown: { ...POINT_DOWN, handL: [-146, -352], finger: ["L", 145] },
  pointDownMore: { ...POINT_DOWN, handL: [-160, -336], finger: ["L", 145], headR: -0.06 },
  panic: { handL: [-150, -400], handR: [150, -400], mood: "asombro", boca: "ola", eyes: [0, -0.4], sweat: 0.35 },
  panicOpen: { handL: [-154, -392], handR: [154, -392], mood: "asombro", boca: "o", eyes: [0.3, -0.4], sweat: 0.62, headX: 3 },
  cheer: { handL: [-170, -580], handR: [170, -580], mood: "feliz", boca: "sonrisa" },
  cheerOpen: { handL: [-150, -620], handR: [150, -620], mood: "feliz", boca: "o", headY: -10 },
  // Saluda con la mano al abrir el juego.
  wave: { ...REST, handR: [150, -400], mood: "feliz", boca: "sonrisa", headR: 0.05 },
  waveOpen: { ...REST, handR: [186, -372], mood: "feliz", boca: "o", headR: -0.05, headY: -5 },
  // Lo que hace cuando lo tocan: cosquillas, susto, enfado y mareo.
  laugh: { front: true, handL: [-62, -262], handR: [62, -262], mood: "feliz", boca: "sonrisa", headR: -0.09, lean: -0.03 },
  laughOpen: { front: true, handL: [-52, -268], handR: [52, -268], mood: "feliz", boca: "o", headR: 0.09, headY: -6, lean: 0.03 },
  wow: { handL: [-165, -400], handR: [165, -400], mood: "asombro", boca: "recta", headY: -8 },
  wowOpen: { handL: [-172, -420], handR: [172, -420], mood: "asombro", boca: "o", headY: -16 },
  angry: { handL: [-104, -300], handR: [104, -300], mood: "gruñon", boca: "recta", eyes: [0, 0.1], headY: 4 },
  angryOpen: { handL: [-104, -300], handR: [104, -300], mood: "gruñon", boca: "dientes", eyes: [0, 0.1], headY: -2 },
  dizzy: { ...REST, mood: "ko", boca: "ola", headR: -0.12 },
  dizzyOpen: { ...REST, mood: "ko", boca: "o", headR: 0.12 },
  sad: { ...REST, mood: "enfermo", boca: "triste", eyes: [0.3, 0.7], headR: -0.06, headY: 8 },
  sadOpen: { ...REST, mood: "enfermo", boca: "o", eyes: [0.3, 0.4], headR: -0.04, headY: 4 },
  // Presume, con la mano en el pecho; o con gafas de sol.
  proud: { ...REST, front: true, handL: [-22, -290], mood: "picaro", boca: "sonrisa", eyes: [0.5, -0.5], headR: 0.07, headY: -12 },
  proudOpen: { ...REST, front: true, handL: [-18, -296], mood: "picaro", boca: "o", eyes: [0.5, -0.5], headR: 0.1, headY: -17 },
  cool: { ...REST, handR: [162, -426], mood: "normal", boca: "lado", headR: 0.06, prop: "glasses" },
  coolOpen: { ...REST, handR: [175, -449], mood: "normal", boca: "o", headR: 0.1, headY: -5, prop: "glasses" },
  // Cariñoso, con corazones.
  love: { front: true, handL: [-34, -262], handR: [34, -262], mood: "feliz", boca: "sonrisa", headR: 0.1, prop: "hearts" },
  loveOpen: { front: true, handL: [-30, -270], handR: [30, -270], mood: "feliz", boca: "o", headR: -0.06, headY: -6, prop: "heartsUp" },
  // Canta.
  sing: { handL: [-150, -330], handR: [120, -300], mood: "feliz", boca: "sonrisa", headR: -0.1, prop: "notes" },
  singOpen: { handL: [-130, -300], handR: [156, -340], mood: "feliz", boca: "o", headR: 0.1, headY: -7, prop: "notesUp" },
  // Bosteza, con la mano cerca de la boca.
  yawn: { ...REST, mood: "aburrido", boca: "recta", eyes: [0.1, 0.8], headR: 0.05, headY: 8, over: [[64, -318]] },
  yawnOpen: { ...REST, mood: "aburrido", boca: "o", eyes: [0, -0.2], blink: 1, headR: -0.05, headY: -8, over: [[58, -330]] },
  // Tiene una idea.
  idea: { ...REST, handR: [168, -456], mood: "asombro", boca: "sonrisa", eyes: [0.5, -0.8], headY: 6, prop: "bulb" },
  ideaOpen: { ...REST, handR: [174, -488], mood: "asombro", boca: "o", eyes: [0.5, -0.8], headY: 0, prop: "bulbOn" },
  // No tiene ni idea: las manos abiertas.
  shrug: { handL: [-168, -340], handR: [168, -340], mood: "aburrido", boca: "lado", eyes: [0.6, -0.6], headR: 0.1, headY: 6 },
  shrugOpen: { handL: [-174, -372], handR: [174, -372], mood: "aburrido", boca: "o", eyes: [0.6, -0.6], headR: 0.14, headY: 12 },
  // «¡Ay, no!»: la mano en la frente.
  facepalm: { ...REST, mood: "normal", blink: 1, boca: "triste", headR: -0.08, headY: 10, over: [[-78, -458, -186, -364]] },
  facepalmOpen: { ...REST, mood: "normal", blink: 1, boca: "o", headR: 0.02, headY: 6, over: [[-74, -462, -186, -364]] },
  // Cuenta un secreto, con la mano junto a la boca.
  whisper: { ...REST, mood: "picaro", boca: "lado", eyes: [-0.9, 0.1], headR: -0.1, headX: -8, over: [[78, -340]] },
  whisperOpen: { ...REST, mood: "picaro", boca: "o", eyes: [-0.9, 0.1], headR: -0.14, headX: -5, over: [[74, -346]] },
  // Llora a mares, de broma.
  cry: { handL: [-112, -330], handR: [112, -330], mood: "enfermo", boca: "triste", eyes: [0, 0.2], headY: 6, prop: "tears" },
  cryOpen: { handL: [-116, -344], handR: [116, -344], mood: "enfermo", boca: "o", eyes: [0, -0.3], headY: 0, prop: "tearsMore" },
  // Callado: aplaude, saluda con el sombrero, se atusa el bigote y se come las uñas. El segundo dibujo es el movimiento.
  clap: { front: true, handL: [-74, -296], handR: [74, -296], mood: "feliz", boca: "sonrisa", headR: -0.03 },
  clapMore: { front: true, handL: [-13, -290], handR: [13, -290], mood: "feliz", boca: "sonrisa", headR: 0.03, headY: -4 },
  hat: { ...REST, mood: "picaro", boca: "sonrisa", eyes: [-0.4, 0.2], headR: 0.04, over: [[128, -524]] },
  hatMore: { ...REST, mood: "picaro", boca: "sonrisa", eyes: [-0.4, 0.5], headR: 0.13, headY: 6, over: [[122, -512]] },
  twirl: { ...REST, mood: "picaro", boca: "lado", eyes: [0.7, -0.2], headR: 0.04, over: [[82, -374]] },
  twirlMore: { ...REST, mood: "picaro", boca: "sonrisa", eyes: [0.7, -0.4], headR: 0.07, over: [[92, -392]] },
  nervous: { ...REST, mood: "asombro", boca: "dientes", eyes: [-0.8, -0.7], headY: 4, sweat: 0.2, over: [[-34, -330, -112, -236], [34, -330, 112, -236]] },
  nervousMore: { ...REST, mood: "asombro", boca: "dientes", eyes: [0.8, -0.7], headY: 7, sweat: 0.3, over: [[-30, -338, -112, -236], [38, -326, 112, -236]] },
  // Callado en el inicio, para que no se repita: la boca es la misma en los dos dibujos, porque solo la mueve al hablar.
  lookRight: { ...REST, mood: "normal", boca: "sonrisa", eyes: [1, 0.25], headR: 0.06 },
  lookRightBlink: { ...REST, mood: "normal", boca: "sonrisa", eyes: [1, 0.25], headR: 0.06, blink: 1 },
  // Mira de reojo a un lado y a otro.
  glance: { ...REST, mood: "picaro", boca: "lado", eyes: [-1, 0.1], headR: -0.03 },
  glanceMore: { ...REST, mood: "picaro", boca: "lado", eyes: [1, 0.1], headR: 0.03 },
  // Algo le sorprende.
  amazed: { ...REST, mood: "asombro", boca: "recta", eyes: [-0.6, 0.4], headY: -9 },
  amazedBlink: { ...REST, mood: "asombro", boca: "recta", eyes: [-0.6, 0.4], headY: -5, blink: 1 },
  // Contento, se mece.
  grin: { ...REST, mood: "feliz", boca: "sonrisa", headR: -0.08 },
  grinMore: { ...REST, mood: "feliz", boca: "sonrisa", headR: 0.08 },
  // Sigue la música del inicio con la cabeza; o la baila.
  groove: { ...REST, mood: "normal", blink: 1, boca: "sonrisa", headR: -0.1, prop: "notes" },
  grooveMore: { ...REST, mood: "normal", blink: 1, boca: "sonrisa", headR: 0.1, headY: 5, prop: "notesUp" },
  dance: { handL: [-158, -456], handR: [138, -318], mood: "feliz", boca: "sonrisa", headR: -0.1, headX: -7, lean: -0.05 },
  danceMore: { handL: [-138, -318], handR: [158, -456], mood: "feliz", boca: "sonrisa", headR: 0.1, headX: 7, lean: 0.05 },
  // Investiga con la lupa.
  inspect: { ...REST, mood: "normal", boca: "lado", eyes: [-0.8, 0.2], headR: -0.04, over: [[128, -330]], gear: "lens" },
  inspectMore: { ...REST, mood: "normal", boca: "lado", eyes: [0.8, 0.3], headR: 0.03, headY: 4, over: [[134, -336]], gear: "lens" },
  // Se rasca la cabeza.
  scratch: { ...REST, mood: "normal", boca: "recta", eyes: [-0.5, -0.9], headR: 0.07, over: [[116, -508]] },
  scratchMore: { ...REST, mood: "normal", boca: "recta", eyes: [-0.5, -0.9], headR: 0.05, over: [[100, -524]] },
  // Espera, tamborileando en el borde.
  drum: { handL: [-118, -254], handR: [118, -296], mood: "aburrido", boca: "recta", eyes: [0.5, -0.7], headR: 0.04 },
  drumMore: { handL: [-118, -296], handR: [118, -254], mood: "aburrido", boca: "recta", eyes: [0.5, -0.7], headR: 0.04 },
  // Se estira.
  stretch: { handL: [-148, -560], handR: [148, -560], mood: "normal", blink: 1, boca: "recta", headR: -0.05, headY: 4 },
  stretchMore: { handL: [-122, -628], handR: [122, -628], mood: "normal", blink: 1, boca: "recta", headR: 0.07, headY: -8 },
  // Se coloca las gafas de sol.
  shades: { ...REST, mood: "normal", boca: "sonrisa", headR: 0.03, over: [[112, -430]], prop: "glasses" },
  shadesMore: { ...REST, mood: "normal", boca: "sonrisa", headR: 0.09, headY: -7, over: [[118, -444]], prop: "glasses" },
  // Con cariño.
  adore: { front: true, handL: [-34, -262], handR: [34, -262], mood: "feliz", boca: "sonrisa", headR: 0.08, prop: "hearts" },
  adoreMore: { front: true, handL: [-30, -268], handR: [30, -268], mood: "feliz", boca: "sonrisa", headR: -0.05, headY: -5, prop: "heartsUp" },
  // Se le enciende la bombilla.
  spark: { ...REST, mood: "normal", boca: "sonrisa", eyes: [-0.8, -0.9], prop: "bulb" },
  sparkMore: { ...REST, mood: "asombro", boca: "sonrisa", eyes: [-0.8, -0.8], headY: -8, prop: "bulbOn" },
  // Cucú: se tapa los ojos y se destapa.
  peekaboo: { ...REST, mood: "normal", blink: 1, boca: "sonrisa", headY: 5, over: [[-46, -440], [46, -440]] },
  peekabooMore: { handL: [-150, -424], handR: [150, -424], mood: "feliz", boca: "sonrisa", headY: -7 },
  // Se seca la frente.
  phew: { ...REST, mood: "normal", blink: 1, boca: "sonrisa", headR: 0.03, over: [[34, -486]] },
  phewMore: { ...REST, mood: "normal", blink: 1, boca: "sonrisa", headR: 0.07, headY: 4, over: [[96, -478]] },
  // Duerme.
  doze: { ...REST, mood: "normal", blink: 1, boca: "recta", headR: 0.09, headY: 8, prop: "zzz" },
  dozeMore: { ...REST, mood: "normal", blink: 1, boca: "recta", headR: 0.12, headY: 13, prop: "zzzUp" },
  // Con la pista: lanza la letra a su casilla, o dispara con el tirachinas a la que sobra. El segundo dibujo, ya la soltó.
  toss: { ...REST, handL: [-152, -470], mood: "picaro", boca: "lado", eyes: [-0.9, 0.7], headR: 0.1, headX: -8, lean: 0.05, gear: "tile" },
  tossMore: { ...REST, handL: [-184, -350], mood: "feliz", boca: "sonrisa", headR: -0.12, headX: 9, headY: -4, lean: -0.05 },
  sling: { ...REST, handL: [-158, -346], mood: "picaro", boca: "lado", eyes: [-1, 0.6], headR: -0.06, headX: 6, over: [[74, -318]], gear: "sling" },
  slingMore: { ...REST, handL: [-164, -350], mood: "feliz", boca: "sonrisa", headR: 0.06, headY: -8, over: [[98, -338]], gear: "slingFree" },
  // Golpea con un palo la pista oculta. El palo lo pone el juego (GaryShot), que sabe hasta dónde llega; la mano no se mueve.
  whack: { ...REST, handL: [-160, -440], mood: "picaro", boca: "lado", eyes: [-0.9, -0.8], headR: 0.1, headX: -8, lean: 0.05 },
  strain: { ...REST, handL: [-160, -440], mood: "gruñon", boca: "dientes", eyes: [-0.7, -0.9], headR: 0.14, headX: -17, headY: 6, lean: 0.07, sweat: 0.2 },
  strainMore: { ...REST, handL: [-160, -440], mood: "gruñon", boca: "dientes", eyes: [-0.7, -0.9], headR: 0.16, headX: -18, headY: 9, lean: 0.07, sweat: 0.45 },
  shaken: { ...REST, handL: [-160, -440], mood: "asombro", boca: "dientes", eyes: [-0.5, 0.4], headR: -0.09, headX: -9, headY: -4 },
  shakenMore: { ...REST, handL: [-160, -440], mood: "asombro", boca: "ola", eyes: [0.5, -0.4], headR: 0.09, headX: 9, headY: 4 },
  snapped: { ...REST, handL: [-160, -440], mood: "asombro", boca: "recta", eyes: [-0.3, -1], headR: -0.05, headY: -8 },
  bonked: { ...REST, mood: "ko", boca: "ola", headR: -0.12, headY: 12, prop: "stars" },
  bonkedMore: { ...REST, mood: "ko", boca: "ola", headR: 0.06, headY: 12, prop: "starsMore" },
  missed: { ...REST, handL: [-160, -440], mood: "asombro", boca: "recta", eyes: [-1, 0.2], headR: -0.04, headY: -6 },
  missedMore: { ...REST, handL: [-160, -440], mood: "asombro", boca: "triste", eyes: [0.1, 0.3], headR: 0.05, headY: -2 },
  whackMore: { ...REST, handL: [-160, -440], mood: "feliz", boca: "sonrisa", headR: -0.1, headX: 6, headY: -6, lean: -0.05 },
};

/** El código que lo dibuja, para meterlo en una página con el motor de los videos en /motor/: dibuja(g, tamaño, gesto).
    Lo que acompaña a la cara, en las medidas de su cabeza (el centro es 0, 0; el sombrero acaba en -196). */
export const DIBUJO = `
import * as D from "/motor/dibujos.js";
import { C, ell, line, shape } from "/motor/motor.js";
const note = (g, x, y, k = 1) => { const c = C.gold; line(g, [[x + 13 * k, y], [x + 13 * k, y - 62 * k], [x + 40 * k, y - 48 * k]], 19 * k, C.ink); shape(g, ell(x, y, 17 * k, 13 * k), c, { line: 7 }); line(g, [[x + 13 * k, y], [x + 13 * k, y - 62 * k], [x + 40 * k, y - 48 * k]], 8 * k, c); };
const tear = (g, s, y, k) => shape(g, (g) => { g.moveTo(s * 62, y - 26 * k); g.quadraticCurveTo(s * 62 + 24 * k, y + 8 * k, s * 62, y + 20 * k); g.quadraticCurveTo(s * 62 - 24 * k, y + 8 * k, s * 62, y - 26 * k); }, "#8fd3ff", { line: 6 });
const bulb = (g, on) => { const x = -138, y = -134; if (on) for (let i = 0; i < 7; i++) { const a = Math.PI * (0.75 + i / 4); line(g, [[x + Math.cos(a) * 52, y + Math.sin(a) * 52], [x + Math.cos(a) * 68, y + Math.sin(a) * 68]], 9, C.gold); }
  shape(g, (g) => g.rect(x - 14, y + 26, 28, 24), "#9fb0d8", { line: 7 }); shape(g, ell(x, y, 36, 36), on ? C.gold : "#fff3c4", { line: 8 }); };
// Las estrellas que ve al recibir el golpe, dando vueltas alrededor del sombrero: las de atrás, más pequeñas.
const star = (g, x, y, r) => shape(g, (g) => { for (let i = 0; i < 10; i++) { const a = Math.PI * i / 5 - Math.PI / 2, k = i % 2 ? r * 0.48 : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); }, C.gold, { line: 7 });
const stars = (g, turn) => { for (const i of [0, 1, 2, 3]) { const a = turn + i * Math.PI / 2; star(g, Math.cos(a) * 146, -96 + Math.sin(a) * 34, 25 + Math.sin(a) * 6); } };
const zed = (g, x, y, r) => { const z = [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]]; line(g, z, r * 0.95, C.ink); line(g, z, r * 0.42, "#fff"); };
const PROPS = {
  stars: (g) => stars(g, 0.2), starsMore: (g) => stars(g, 0.95),
  glasses: (g) => { line(g, [[-118, -14], [118, -14]], 13); for (const s of [-1, 1]) shape(g, (g) => { g.moveTo(s * 6, -26); g.lineTo(s * 88, -26); g.quadraticCurveTo(s * 92, 34, s * 48, 34); g.quadraticCurveTo(s * 10, 34, s * 6, -26); }, "#1b2a6b", { line: 8, shade: (g) => { g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.moveTo(s * 47 - 24, -30); g.lineTo(s * 47 - 4, -30); g.lineTo(s * 47 - 26, 40); g.lineTo(s * 47 - 46, 40); g.fill(); } }); },
  hearts: (g) => { D.heart(g, -150, -120, 40, { r: -0.2 }); D.heart(g, 156, -40, 30, { r: 0.2 }); },
  heartsUp: (g) => { D.heart(g, -152, -146, 46, { r: 0.1 }); D.heart(g, 158, -72, 36, { r: -0.1 }); },
  notes: (g) => { note(g, 138, -20); note(g, -178, -112, 0.8); },
  notesUp: (g) => { note(g, 144, -120, 0.85); note(g, -180, 0); },
  zzz: (g) => { zed(g, 122, -104, 22); zed(g, 156, -152, 14); },
  zzzUp: (g) => { zed(g, 118, -128, 25); zed(g, 152, -182, 16); },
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
  D.bolita(g, x, y + 4);
  if (taut) { shape(g, ell(a - 12, b - 2, 13, 13), C.gold, { line: 7 }); }
};
const GEAR = {
  tile: (g, x, y) => {
    const s = Math.sign(x);
    g.save(); g.translate(x + s * 6, y - 34); g.rotate(s * 0.22);
    shape(g, (g) => g.roundRect(-34, -34, 68, 68, 17), "#d48700", { line: 8 }); shape(g, (g) => g.roundRect(-34, -34, 68, 59, 17), C.gold, { line: 0 });
    g.restore(); D.bolita(g, x, y + 4);
  },
  // La lupa, delante del ojo: detrás del cristal se ve enorme.
  lens: (g, x, y, a, b, eyes) => {
    const cx = a - 76, cy = b - 112;
    line(g, [[cx + 34, cy + 50], [a, b]], 27, C.ink); line(g, [[cx + 34, cy + 50], [a, b]], 13, "#8a5638");
    shape(g, ell(cx, cy, 62, 62), "#d8efff", { line: 0 });
    D.eye(g, cx, cy, 43, "normal", { look: eyes, skin: "#d8efff" });
    line(g, [[cx - 40, cy - 14], [cx - 30, cy - 38, cx - 10, cy - 45]], 7, "#fff");
    g.lineWidth = 25; g.strokeStyle = C.ink; g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.stroke();
    g.lineWidth = 11; g.strokeStyle = C.gold; g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.stroke();
    D.bolita(g, a, b);
  },
  sling: (g, x, y, a, b) => slingshot(g, x, y, a, b, true),
  slingFree: (g, x, y) => slingshot(g, x, y, 0, 0, false),
};
function dibuja(g, size, pose) {
  // El cuadro va de -215 a 215 a lo ancho y de 676 a 246 por encima del suelo.
  g.save(); g.scale(size / 430, size / 430); g.translate(215, 676);
  // Una mano por delante de la cara: el otro dibujo la pondría detrás, así que ese brazo se dibuja al final.
  // El del otro dibujo se deja sin medidas, y así el lienzo no lo pinta: si no, asomaba un trozo sobre la chaqueta.
  const over = pose.over ?? [], far = [NaN, NaN], free = over.map(([x]) => (x < 0 ? "handL" : "handR"));
  // Quieto: del movimiento se encarga el juego.
  const person = (more) => D.person(g, { x: 0, y: 0, noLegs: true, quieto: true, ...pose, ...Object.fromEntries(free.map((hand) => [hand, far])), cabeza: PROPS[pose.prop], ...more });
  person();
  if (pose.wink) {
    // El ojo derecho, cerrado.
    g.save(); g.beginPath(); g.rect(2, -490, 100, 82); g.clip(); person({ blink: 1 }); g.restore();
  }
  for (const [x, y, elbowX, elbowY = -274] of over) {
    const s = Math.sign(x);
    line(g, [[s * 62, -300], [elbowX ?? s * 128, elbowY, x, y]], 16); D.bolita(g, x, y);
  }
  if (pose.front) {
    // La mano izquierda, por delante del abrigo.
    const [x, y] = pose.handL;
    g.save(); g.translate(0, -150); g.rotate(pose.lean ?? 0); g.translate(0, 150);
    line(g, [[-62, -300], [(x - 62) / 2 + (x > -62 ? 20 : -20), (y - 300) / 2 + 34, x, y]], 16); D.bolita(g, x, y); g.restore();
  }
  if (pose.finger) {
    // El dedo sale de la bolita, sin raya entre los dos.
    const [side, turn] = pose.finger, [x, y] = side === "L" ? pose.handL : pose.handR, a = turn * Math.PI / 180;
    const finger = [[x, y], [x + Math.cos(a) * 42, y + Math.sin(a) * 42]];
    line(g, finger, 25, C.ink); D.bolita(g, x, y); line(g, finger, 12, C.skin);
  }
  GEAR[pose.gear]?.(g, ...pose[pose.gearHand ?? "handL"], ...(over[0] ?? []).slice(0, 2), pose.eyes);
  g.restore();
}`;
