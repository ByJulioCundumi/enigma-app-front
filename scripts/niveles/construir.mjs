// Convierte las listas de niveles nuevos (scripts/niveles/nuevos/<idioma>/*.txt, una línea por nivel:
// RESPUESTA|pista|pista|pista|pista) en assets/data/topics/<idioma>/moreLevels<Idioma>.ts, con ids
// desde el 1501 en el orden de los archivos. Luego fija TOTAL_LEVELS en data/levels.ts: solo cuentan los
// bloques de 500 que están completos en los 10 idiomas, así nunca sale un nivel a medio traducir.
// Uso: node scripts/niveles/construir.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const LANGS = ["es", "en", "pt", "fr", "it", "de", "ru", "ja", "zh", "ko"];
const FIRST_ID = 1501;
const BLOCK = 500;
const SRC = new URL("./nuevos/", import.meta.url);
const TOPICS = new URL("../../assets/data/topics/", import.meta.url);
const LEVELS_TS = new URL("../../data/levels.ts", import.meta.url);

const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function readNew(lang) {
  const dir = new URL(`${lang}/`, SRC);
  if (!existsSync(dir)) return [];
  const files = readdirSync(dir).filter((f) => f.endsWith(".txt")).sort();
  const levels = [];
  for (const file of files) {
    const lines = readFileSync(new URL(file, dir), "utf8").split(/\r?\n/);
    lines.forEach((line, n) => {
      const text = line.trim();
      if (!text || text.startsWith("#")) return;
      const [word, ...words] = text.split("|").map((p) => p.trim());
      if (words.length !== 4) throw new Error(`${lang}/${file}:${n + 1}: se esperaban 4 pistas: ${text}`);
      levels.push({ word: word.toLocaleUpperCase(lang), words });
    });
  }
  return levels;
}

const counts = {};
for (const lang of LANGS) {
  const levels = readNew(lang);
  counts[lang] = levels.length;
  const name = `moreLevels${cap(lang)}`;
  const body = levels
    .map((l, i) => `  { id: ${FIRST_ID + i}, word: ${JSON.stringify(l.word)}, words: ${JSON.stringify(l.words)} },`)
    .join("\n");
  writeFileSync(
    new URL(`${lang}/${name}.ts`, TOPICS),
    `// Generado por scripts/niveles/construir.mjs desde scripts/niveles/nuevos/${lang}. No editar a mano.\nexport const ${name} = [\n${body}\n];\n`
  );
}

const ready = Math.floor(Math.min(...Object.values(counts)) / BLOCK) * BLOCK;
const total = FIRST_ID - 1 + ready;
let source = readFileSync(LEVELS_TS, "utf8");
source = source.replace(/export const TOTAL_LEVELS = \d+;/, `export const TOTAL_LEVELS = ${total};`);
writeFileSync(LEVELS_TS, source);
console.log("Nuevos por idioma:", JSON.stringify(counts));
console.log(`TOTAL_LEVELS = ${total}`);
