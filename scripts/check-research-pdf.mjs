#!/usr/bin/env node
// Control de armado del PDF del daily: busca lo que un lector ve como "mal armado".
// Uso: node scripts/check-research-pdf.mjs edicion.pdf
// Necesita pdftotext (poppler-utils). Código de salida: 0 sin errores (puede haber avisos),
// 1 con errores de armado, 2 si no pudo leer el PDF. No reemplaza mirar cada página como imagen:
// no ve adentro de los gráficos.
import { execFileSync } from "node:child_process";

const file = process.argv[2];
if (!file) { console.error("Uso: node scripts/check-research-pdf.mjs edicion.pdf"); process.exit(2); }
let xml;
try { xml = execFileSync("pdftotext", ["-bbox-layout", file, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); }
catch { console.error("No se pudo leer el PDF con pdftotext (¿falta poppler-utils?)."); process.exit(2); }

// A4 en puntos y márgenes de ResearchPDF.tsx. Contenido: y 96–798, x 40–555. Encabezado arriba de
// y=90 y pie en y≈818: son legítimos, pero tampoco pueden salirse de la hoja útil.
const TOP = 96, BOTTOM = 798, LEFT = 40, RIGHT = 555, OVERVIEW_X = 183;
const SHEET = { left: LEFT - 2, right: RIGHT + 4, top: 18, bottom: 832 };
const num = (s, k) => Number(new RegExp(`${k}="([\\d.]+)"`).exec(s)[1]);
const allPages = xml.split(/<page /).slice(1).map(p => [...p.matchAll(/<line ([^>]*)>([\s\S]*?)<\/line>/g)].map(m => ({
  x0: num(m[1], "xMin"), y0: num(m[1], "yMin"), x1: num(m[1], "xMax"), y1: num(m[1], "yMax"),
  text: [...m[2].matchAll(/<word[^>]*>([^<]*)<\/word>/g)].map(w => w[1]).join(" "),
})));
const errors = [], notes = [];
const err = (page, what) => errors.push(`Página ${page}: ${what}`);
const note = (page, what) => notes.push(`Página ${page}: ${what}`);
const cut = t => (t.length > 60 ? t.slice(0, 57) + "…" : t);
const flat = t => t.replace(/\s/g, "");

// 1) Márgenes, sobre TODAS las líneas (antes de separar encabezado y pie).
allPages.forEach((lines, i) => lines.forEach(l => {
  const side = l.x0 < SHEET.left ? "izquierdo" : l.x1 > SHEET.right ? "derecho" : l.y0 < SHEET.top ? "superior" : l.y1 > SHEET.bottom ? "inferior" : null;
  if (side) err(i + 1, `texto fuera del margen ${side} («${cut(l.text)}»).`);
}));

// 2) Estructura, sobre el área de contenido.
const pages = allPages.map(lines => lines.filter(l => l.y0 >= TOP - 6 && l.y1 <= BOTTOM + 4));
const readingStart = pages.findIndex(lines => lines.some(l => /NUESTRALECTURA·FA/.test(flat(l.text))));
pages.forEach((lines, i) => {
  const page = i + 1, last = i === pages.length - 1;
  if (!lines.length) { err(page, "no tiene texto (página vacía)."); return; }
  const bottom = Math.max(...lines.map(l => l.y1)), pct = Math.round((bottom - TOP) / (BOTTOM - TOP) * 100);
  if (!last && pct < 68) {
    const nextIsChapter = (pages[i + 1] || []).some(l => /NUESTRALECTURA·FA/.test(flat(l.text)) && l.y0 < TOP + 60);
    const inReading = readingStart >= 0 && i >= readingStart;
    if (nextIsChapter) note(page, `el análisis termina a ${pct}% y la lectura empieza en la página siguiente porque su apertura no entra. Para aprovechar la página: acortar el análisis o pasar un gráfico de la última sección a otra.`);
    else if (inReading) note(page, `termina a ${pct}%: el bloque siguiente de la lectura no entra entero y, por orden fijo y tablas enteras (decisión del 15/12), empieza en la página siguiente.`);
    else if (page === 1) err(page, `termina a ${pct}%: la portada no entró en la página 1 y se fue a la siguiente.`);
    else err(page, `termina a ${pct}% de la altura y deja un hueco grande antes de la página siguiente.`);
  }
  if (page > 1) { const spill = lines.filter(l => Math.abs(l.x0 - OVERVIEW_X) < 3 && l.y0 < TOP + 120); if (spill.length) err(page, `la portada se pasó de la página 1 («${cut(spill[0].text)}»).`); }
  // Títulos de sección ≈18 pt de alto; títulos de bloques de la lectura ≈13; texto común 10–11.
  if (!last) lines.filter(l => l.y1 - l.y0 >= 12.8 && l.y0 > BOTTOM - 90).forEach(h => {
    const below = lines.filter(l => l.y0 > h.y1 + 1 && l.y1 - l.y0 < 12.8);
    if (below.length < 2) err(page, `el título «${cut(h.text)}» queda al pie sin su texto.`);
  });
  if (page > 1) {
    const sorted = [...lines].sort((a, b) => a.y0 - b.y0), firstGap = sorted.findIndex((l, k) => k > 0 && l.y0 - sorted[k - 1].y1 > 18);
    if (firstGap > 0 && firstGap <= 2 && sorted[0].y0 < TOP + 12 && sorted[0].x0 > LEFT + 40) err(page, `arranca con ${firstGap} renglón(es) suelto(s) de la página anterior («${cut(sorted[0].text)}»).`);
  }
});

errors.forEach(p => console.log("error ·", p));
notes.forEach(n => console.log("aviso ·", n));
const total = `${allPages.length} páginas`;
if (errors.length) { console.log(`\n${errors.length} error(es) de armado y ${notes.length} aviso(s) en ${total}. Corregir antes de entregar o encolar.`); process.exit(1); }
console.log(notes.length ? `\nSin errores de armado en ${total}; ${notes.length} aviso(s) arriba: espacio libre aceptado, revisar que no oculte nada.` : `\nSin errores ni avisos de armado en ${total}.`);
process.exit(0);
