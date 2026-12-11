#!/usr/bin/env node
// Control editorial del daily antes de dejarlo en la cola de publicación.
// Uso: node scripts/lint-research-edition.mjs edicion.json
// La edición es la fila de research_daily_editions en JSON (body, briefing, charts...).
// Sale con código 1 si hay errores. No envía nada a ningún lado.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const cache = {};
function load(name) {
  const file = path.join(root, "src/lib", name.replace("./", "") + ".ts");
  if (cache[file]) return cache[file].exports;
  const code = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = cache[file] = { exports: {} };
  new Function("require", "module", "exports", code)(n => n.startsWith("./") ? load(n) : require(n), mod, mod.exports);
  return mod.exports;
}

const file = process.argv[2];
if (!file) { console.error("Uso: node scripts/lint-research-edition.mjs edicion.json"); process.exit(2); }
const { lintEdition } = load("./research-editorial-lint");
const findings = lintEdition(JSON.parse(readFileSync(file, "utf8")));
for (const f of findings) console.log(`${f.level === "error" ? "ERROR" : "aviso"} [${f.rule}] ${f.detail}`);
const errors = findings.filter(f => f.level === "error").length;
console.log(errors ? `\n${errors} error(es): no dejar en la cola.` : "\nSin errores.");
process.exit(errors ? 1 : 0);
