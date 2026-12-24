// Verifica los niveles de todos los idiomas: ids seguidos, 4 pistas, respuestas sin repetir (ni con o sin
// tilde), letras válidas, largo que cabe en las casillas y que ninguna pista contenga la respuesta.
// También comprueba que las listas de scripts/niveles/nuevos estén alineadas: mismos archivos y mismo
// número de niveles entre cada marca «# id» en todos los idiomas, para que cada nivel sea la misma palabra.
// Uso: node scripts/niveles/verificar.mjs [--desde <id>]   (--desde muestra solo los problemas desde ese nivel)
import { existsSync, readdirSync, readFileSync } from "node:fs";

const ROOT = new URL("../../assets/data/topics/", import.meta.url);
export const LANGS = ["es", "en", "pt", "fr", "it", "de", "ru", "ja", "zh", "ko"];
const CJK = new Set(["ja", "zh", "ko"]);
const ACCENTED = "ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ";
const ALPHABETS = {
  es: /^[A-ZÁÉÍÓÚÜÑ]+$/,
  en: /^[A-Z]+$/,
  pt: new RegExp(`^[A-Z${ACCENTED}]+$`),
  fr: /^[A-Z]+$/,
  it: /^[A-Z]+$/,
  de: /^[A-ZÄÖÜ]+$/,
  ru: /^[А-ЯЁ]+$/,
  ja: /^[ぁ-ゖァ-ヺー]+$/,
  zh: /^[一-鿿]+$/,
  ko: /^[가-힣]+$/,
};
// Lo que ya usan los niveles actuales: más letras no caben bien en las casillas.
const MAX = { es: 12, en: 12, ja: 6, zh: 4, ko: 5 };
const MAX_LATIN = 12;
const WORD_CHARS = /[^A-Z0-9ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑА-ЯЁ]+/;

/** Lee los archivos de un idioma en el orden en que los carga data/levels.ts. */
export function loadLanguage(lang) {
  const dir = new URL(`${lang}/`, ROOT);
  const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));
  const rank = (f) => (f.startsWith("random") ? 0 : f.startsWith("extra") ? 1 : 2);
  files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, "en", { numeric: true }));
  const levels = [];
  for (const file of files) {
    const text = readFileSync(new URL(file, dir), "utf8");
    const body = text.slice(text.indexOf("["), text.lastIndexOf("]") + 1);
    // Los archivos son literales de JS: se evalúan como expresión.
    const data = Function(`"use strict"; return (${body});`)();
    for (const level of data) levels.push({ ...level, file });
  }
  return levels;
}

/** Clave para comparar respuestas: sin tildes ni diéresis (CAMARA = CÁMARA), pero la Ñ cuenta (MOÑO ≠ MONO). */
export const keyOf = (lang, word) =>
  CJK.has(lang)
    ? word
    : word
        .toUpperCase()
        .replace(/Ñ/g, "\u0001")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/\u0001/g, "Ñ");

/** Escrituras sin diéresis que ya aparecieron en respuestas alemanas. */
const GERMAN_NO_UMLAUT = /FUER|UEBER|GRUEN|KAESE|TUETE|SCHOEN|GLUECK|SPAET|FRUEH|BOESE|SUESS|KUECHE|STUECK|MUEDE|GROESSE|HOER|WAESCHE/;

export function check(lang, levels) {
  const problems = [];
  const seen = new Map();
  const clueSets = new Map();
  levels.forEach((l, i) => {
    const where = `${lang} #${l.id} ${l.word}`;
    if (l.id !== i + 1) problems.push(`${where}: id fuera de orden (esperado ${i + 1})`);
    if (!Array.isArray(l.words) || l.words.length !== 4) problems.push(`${where}: no tiene 4 pistas`);
    // El juego quita los espacios (TURN ON → TURNON), así que se permiten.
    const word = l.word.replace(/ /g, "");
    if (!ALPHABETS[lang].test(word)) problems.push(`${where}: letras no válidas`);
    const len = Array.from(word).length;
    if (len < 2 || len > (MAX[lang] ?? MAX_LATIN)) problems.push(`${where}: largo ${len}`);
    const key = keyOf(lang, word);
    if (seen.has(key)) problems.push(`${where}: respuesta repetida (ya en #${seen.get(key)})`);
    else seen.set(key, l.id);
    // Casi repetidas: singular y plural (GATO / GATOS, LEON / LEONES).
    for (const other of [key + "S", key + "ES", key.replace(/E?S$/, "")])
      if (other !== key && seen.has(other) && !CJK.has(lang)) problems.push(`${where}: casi igual a #${seen.get(other)}`);
    // Dos niveles con las mismas cuatro pistas: no hay forma de saber cuál es la respuesta.
    const set = (l.words ?? []).map((w) => String(w).toLocaleUpperCase()).sort().join("|");
    if (clueSets.has(set)) problems.push(`${where}: mismas pistas que #${clueSets.get(set)}`);
    else clueSets.set(set, l.id);
    // Alemán: las respuestas llevan diéresis (KÄSE, no KAESE).
    if (lang === "de" && GERMAN_NO_UMLAUT.test(l.word)) problems.push(`${where}: ¿falta la diéresis?`);
    const clues = new Set();
    for (const w of l.words ?? []) {
      if (typeof w !== "string" || !w.trim()) {
        problems.push(`${where}: pista vacía`);
        continue;
      }
      const c = w.toLocaleUpperCase();
      if (clues.has(c)) problems.push(`${where}: pista repetida «${w}»`);
      clues.add(c);
      if (Array.from(w.trim()).length < 2) problems.push(`${where}: pista de un solo carácter «${w}»`);
      if (w.length > 24) problems.push(`${where}: pista larga «${w}»`);
      const gives = CJK.has(lang) ? w.includes(l.word) : c.split(WORD_CHARS).includes(l.word);
      if (gives) problems.push(`${where}: la pista «${w}» contiene la respuesta`);
    }
  });
  return problems;
}

/** Tamaño de cada tramo de las listas nuevas, cortado por los archivos y las marcas «# id». */
export function sections(lang) {
  const dir = new URL(`../niveles/nuevos/${lang}/`, import.meta.url);
  if (!existsSync(dir)) return [];
  const out = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".txt")).sort()) {
    let name = file;
    let size = 0;
    for (const line of readFileSync(new URL(file, dir), "utf8").split(/\r?\n/)) {
      const text = line.trim();
      if (text.startsWith("#")) {
        if (size) out.push(`${name}:${size}`);
        name = `${file} ${text}`;
        size = 0;
      } else if (text) size++;
    }
    if (size) out.push(`${name}:${size}`);
  }
  return out;
}

if (process.argv[1]?.endsWith("verificar.mjs")) {
  const flag = process.argv.indexOf("--desde");
  const from = flag > 0 ? Number(process.argv[flag + 1]) : 0;
  let total = 0;
  const counts = {};
  const reference = sections("es");
  for (const lang of LANGS) {
    const levels = loadLanguage(lang);
    counts[lang] = levels.length;
    const problems = check(lang, levels).filter((p) => Number(p.match(/#(\d+)/)[1]) >= from);
    const mine = sections(lang);
    const common = Math.min(mine.length, reference.length);
    for (let i = 0; i < common; i++)
      if (mine[i] !== reference[i]) problems.push(`${lang}: tramo ${mine[i]} no coincide con es ${reference[i]}`);
    total += problems.length;
    for (const p of problems.slice(0, 40)) console.log(p);
    if (problems.length > 40) console.log(`… y ${problems.length - 40} más en ${lang}`);
  }
  console.log("Niveles:", JSON.stringify(counts));
  if (new Set(Object.values(counts)).size > 1) {
    console.log("Los idiomas no tienen el mismo número de niveles");
    total++;
  }
  console.log(total ? `${total} problemas` : "Todo bien");
  process.exit(total ? 1 : 0);
}
