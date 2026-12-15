// node scripts/niveles/herramientas/revisar-bloque.mjs LANG file : runs the real checker with the new lines appended
import { readFileSync } from "node:fs";
const m = await import(new URL("../verificar.mjs", import.meta.url).href);
const [lang, file] = process.argv.slice(2);
const lv = m.loadLanguage(lang);
let id = lv[lv.length - 1].id;
const start = id + 1;
const lines = readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
for (const l of lines) { const [word, ...words] = l.split("|"); lv.push({ id: ++id, word, words }); }
const p = m.check(lang, lv).filter(x => +x.match(/#(\d+)/)[1] >= start);
console.log(`${lang}: ${lines.length} lines, ${p.length} problems (line = id-${start - 1})`);
console.log(p.map(x => x.replace(/#(\d+)/, (a, n) => `L${n - start + 1}`)).join("\n"));
