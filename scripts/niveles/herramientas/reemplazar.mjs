// Uso: node reemplazar.mjs <archivo.txt> <reemplazos.txt>
// Cada línea de reemplazos: RESPUESTA_ACTUAL => NUEVA|pista|pista|pista|pista
import { readFileSync, writeFileSync } from "node:fs";
const [file, subs] = process.argv.slice(2);
const lines = readFileSync(file, "utf8").split(/\r?\n/);
let n = 0;
for (const raw of readFileSync(subs, "utf8").split(/\r?\n/)) {
  if (!raw.trim()) continue;
  const [from, to] = raw.split("=>").map((s) => s.trim());
  const i = lines.findIndex((l) => l.split("|")[0].trim() === from);
  if (i < 0) { console.log("No encontrada:", from); continue; }
  lines[i] = to; n++;
}
writeFileSync(file, lines.join("\n"));
console.log(`${n} reemplazos`);
