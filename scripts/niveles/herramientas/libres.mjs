// node scripts/niveles/herramientas/libres.mjs LANG file -> prints free candidates (one per line), max len
const m = await import(new URL("../verificar.mjs", import.meta.url).href);
import fs from "fs";
const [lang, file, maxs] = process.argv.slice(2);
const max = +(maxs||12);
const used = new Set(m.loadLanguage(lang.toLowerCase()).map(l => l.word.replace(/ /g,"")));
const strip = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const usedS = new Set([...used].map(strip));
const vars = w => [w, w+"S", w+"ES", w.replace(/ES$/,""), w.replace(/S$/,"")];
const seen = new Set(); const free=[], taken=[];
for (let w of fs.readFileSync(file,"utf8").split(/\r?\n/)) {
  w = w.trim().toUpperCase(); if (!w) continue;
  const k = strip(w.replace(/ /g,"")); if (seen.has(k)) continue; seen.add(k);
  if (Array.from(w.replace(/ /g,"")).length > max) { taken.push(w+"(len)"); continue; }
  const hit = vars(k).find(v => usedS.has(v));
  hit ? taken.push(w) : free.push(w);
}
console.log("FREE("+free.length+"):\n"+free.join("\n"));
console.error("TAKEN("+taken.length+"): "+taken.join(", "));
