#!/usr/bin/env node
// Programa de cálculo del daily (A2): recalcula cada número derivado desde sus insumos y verifica
// que lo publicado coincida.
// Uso: node scripts/research-calc.mjs calculos.json [edicion.json] [--json salida.json]
// Código de salida: 0 todo verificado; 1 algún error (no calculable, cifra que no coincide, mezcla
// de convenciones, diferencia que no cierra con lo mostrado o cifra ausente de la edición); 2 uso.
//
// Convención única (guía editorial): tasas efectivas cada 30 días sobre días corridos; para pasar
// de anual a 30 días, base 365: (1+i)^(30/365)−1. Todas las tasas en porcentaje (2,35 = 2,35%).
// Los cálculos usan toda la precisión y se redondean solo al final. Un insumo ausente nunca se
// completa: el cálculo queda "no calculable" y la conclusión que dependía de él se retira.
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
const [calcPath, editionPath] = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--json");
if (!calcPath) { console.error("Uso: node scripts/research-calc.mjs calculos.json [edicion.json] [--json salida.json]"); process.exit(2); }
const file = JSON.parse(readFileSync(calcPath, "utf8"));
const edition = editionPath ? JSON.parse(readFileSync(editionPath, "utf8")) : null;

const DAY = 86400000;
const days = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const pct = x => x / 100;
// Each type: required inputs, the convention of the result and the formula (in % unless noted).
const TYPES = {
  // A value taken as reported by its source (with "fuente" and "fecha" in the entry): it is not
  // recomputed, but differences and comparisons built on it are.
  dato: { need: ["valor"], conv: null, f: i => i.valor },
  dias: { need: ["desde", "hasta"], conv: "dias", f: i => days(i.desde, i.hasta) },
  anual_a_30d: { need: ["tasa_anual"], conv: "30d", f: i => ((1 + pct(i.tasa_anual)) ** (30 / 365) - 1) * 100 },
  anual_a_mensual: { need: ["tasa_anual"], conv: "mensual", f: i => ((1 + pct(i.tasa_anual)) ** (1 / 12) - 1) * 100 },
  "30d_a_anual": { need: ["tasa_30d"], conv: "anual", f: i => ((1 + pct(i.tasa_30d)) ** (365 / 30) - 1) * 100 },
  tasa_30d_desde_precio: { need: ["precio", "flujo_final", "liquidacion", "vencimiento"], conv: "30d", f: i => ((i.flujo_final / i.precio) ** (30 / days(i.liquidacion, i.vencimiento)) - 1) * 100 },
  tasa_futura_reinversion: { need: ["r_corto", "d_corto", "r_largo", "d_largo"], conv: "30d", f: i => (((1 + pct(i.r_largo)) ** (i.d_largo / 30) / (1 + pct(i.r_corto)) ** (i.d_corto / 30)) ** (30 / (i.d_largo - i.d_corto)) - 1) * 100 },
  dolar_empate: { need: ["spot", "tasa_30d", "dias"], conv: "pesos", f: i => i.spot * (1 + pct(i.tasa_30d)) ** (i.dias / 30) },
  devaluacion_implicita_30d: { need: ["spot", "futuro", "dias"], conv: "30d", f: i => ((i.futuro / i.spot) ** (30 / i.dias) - 1) * 100 },
  real_30d: { need: ["nominal_30d", "inflacion_30d"], conv: "30d", f: i => ((1 + pct(i.nominal_30d)) / (1 + pct(i.inflacion_30d)) - 1) * 100 },
  // Inflation over a CER window from monthly inflation and the share of each month in the window,
  // expressed every 30 days over the investment days.
  cer_ventana_30d: { need: ["meses", "pesos", "dias_inversion"], conv: "30d", f: i => { let g = 1; for (const [m, w] of Object.entries(i.pesos)) { if (i.meses[m] === undefined || i.meses[m] === null) throw new Error(`falta la inflación de ${m}`); g *= (1 + pct(i.meses[m])) ** w; } return (g ** (30 / i.dias_inversion) - 1) * 100; } },
  variacion: { need: ["desde", "hasta"], conv: "variacion", f: i => (i.hasta / i.desde - 1) * 100 },
  brecha: { need: ["a", "b"], conv: "variacion", f: i => (i.a / i.b - 1) * 100 },
  diferencia: { need: ["a", "b"], conv: null, f: i => i.a - i.b },
  suma: { need: ["terminos"], conv: "monto", f: i => i.terminos.reduce((s, x) => s + x, 0) },
  producto: { need: ["factores"], conv: "monto", f: i => i.factores.reduce((s, x) => s * x, 1) * (i.escala ?? 1) },
};

const results = new Map(), errors = [], rows = [];
const fmt = (x, d) => x.toLocaleString("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
const parseAR = s => Number(String(s).replace(/\./g, "").replace(",", "."));
const text = edition ? JSON.stringify([edition.title, edition.summary, edition.body, edition.briefing, edition.charts?.map(c => [c.title, c.caption, c.table])]).replace(/\\n/g, " ") : "";

for (const c of file.calculos || []) {
  const t = TYPES[c.tipo];
  const row = { id: c.id, tipo: c.tipo, estado: "verificado", resultado: null, publicado: c.publicado?.valor ?? null, motivo: "" };
  rows.push(row);
  const fail = (m, estado = "error") => { row.estado = estado; row.motivo = m; errors.push(`${c.id}: ${m}`); };
  if (!t) { fail(`tipo de cálculo desconocido «${c.tipo}»`); continue; }
  // Inputs may point to another calculation with "@id": they take its full-precision result.
  const inputs = {}, convs = [];
  let missing = [];
  for (const [k, v] of Object.entries(c.insumos || {})) {
    if (typeof v === "string" && v.startsWith("@")) {
      const ref = results.get(v.slice(1));
      if (!ref || ref.value === null) missing.push(`${k} (${v}: no calculable o no definido antes)`); else { inputs[k] = ref.value; convs.push([v.slice(1), ref.conv]); }
    } else inputs[k] = v;
  }
  missing = missing.concat(t.need.filter(k => inputs[k] === undefined || inputs[k] === null || inputs[k] === "").filter(k => !missing.some(m => m.startsWith(k))));
  if (missing.length) { results.set(c.id, { value: null, conv: t.conv }); fail(`no calculable: falta ${missing.join(", ")}. Retirar la conclusión que depende de este número.`, "no calculable"); continue; }
  // A difference compares like with like: both terms in the same convention.
  let conv = t.conv ?? c.convencion ?? null;
  if (c.tipo === "dato" && (!c.fuente || !c.fecha)) { results.set(c.id, { value: null, conv }); fail("un dato tomado de una fuente necesita «fuente» y «fecha»."); continue; }
  if (c.tipo === "diferencia") {
    const cs = [...new Set(convs.map(x => x[1]).filter(Boolean))];
    if (cs.length > 1) { results.set(c.id, { value: null, conv: null }); fail(`mezcla de convenciones: ${convs.map(([id, cv]) => `${id} en ${cv}`).join(" contra ")}. Pasar ambos a la misma (tasa cada 30 días, base 365).`); continue; }
    conv = cs[0] ?? c.convencion ?? null;
  }
  let value;
  try { value = t.f(inputs); } catch (e) { results.set(c.id, { value: null, conv }); fail(`no calculable: ${e.message}`, "no calculable"); continue; }
  if (!Number.isFinite(value)) { results.set(c.id, { value: null, conv }); fail("no calculable: el resultado no es un número finito", "no calculable"); continue; }
  results.set(c.id, { value, conv, pub: c.publicado });
  row.resultado = value;
  const d = c.publicado?.decimales ?? c.decimales ?? 2;
  if (c.publicado?.valor !== undefined) {
    const shown = parseAR(c.publicado.valor), rounded = Number(value.toFixed(d));
    if (Math.abs(shown - rounded) > 1e-9) fail(`publicado ${c.publicado.valor} y el cálculo da ${fmt(value, d + 4)} (redondeado: ${fmt(rounded, d)}).`);
    // A difference shown next to its two terms has to match the subtraction of what is shown.
    if (c.tipo === "diferencia") {
      const [ra, rb] = ["a", "b"].map(k => typeof c.insumos[k] === "string" ? results.get(c.insumos[k].slice(1))?.pub : null);
      if (ra?.valor !== undefined && rb?.valor !== undefined) {
        const shownDiff = parseAR(ra.valor) - parseAR(rb.valor);
        if (Math.abs(shownDiff - shown) > 10 ** -d / 2 + 1e-9) fail(`la diferencia publicada (${c.publicado.valor}) no cierra con las cifras mostradas (${ra.valor} − ${rb.valor} = ${fmt(shownDiff, d)}). Mostrar un decimal más en las cifras o publicar la diferencia de lo mostrado.`);
      }
    }
    // Every number declared as published must be in the edition, written as published.
    if (edition && c.publicado.en_edicion !== false) {
      const s = `${c.publicado.valor}`;
      if (!text.includes(s)) fail(`la cifra ${s} está declarada como publicada pero no aparece en la edición.`);
    }
  }
}

for (const r of rows) console.log(`${r.estado === "verificado" ? "ok   " : r.estado === "no calculable" ? "N/C  " : "ERROR"} ${r.id} · ${r.tipo} · ${r.resultado === null ? "—" : fmt(r.resultado, 7)}${r.publicado !== null ? ` · publicado ${r.publicado}` : ""}${r.motivo ? `\n      ${r.motivo}` : ""}`);
const ok = rows.filter(r => r.estado === "verificado").length;
console.log(`\nCálculos: ${ok} verificados, ${rows.length - ok} con problemas, de ${rows.length}. Convención: ${file.convencion || "tasa efectiva cada 30 días, base 365"}.`);
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ archivo: calcPath, edicion: editionPath || null, verificados: ok, total: rows.length, filas: rows }, null, 1));
process.exit(errors.length ? 1 : 0);
