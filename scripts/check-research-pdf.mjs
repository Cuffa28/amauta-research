#!/usr/bin/env node
// Control de armado del PDF del daily: busca lo que un lector ve como "mal armado".
// Uso: node scripts/check-research-pdf.mjs edicion.pdf
// Necesita pdftotext (poppler). Sale con código 1 si encuentra un problema de armado.
// Complementa, no reemplaza, mirar cada página como imagen.
import { execFileSync } from "node:child_process";

const file = process.argv[2];
if (!file) { console.error("Uso: node scripts/check-research-pdf.mjs edicion.pdf"); process.exit(2); }
let xml;
try { xml = execFileSync("pdftotext", ["-bbox-layout", file, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); }
catch { console.error("No se pudo leer el PDF con pdftotext (¿falta poppler-utils?)."); process.exit(2); }

// A4 en puntos y márgenes de ResearchPDF.tsx: contenido entre y=96 y y=798, x entre 40 y 555.
const PAGE_H = 842, TOP = 96, BOTTOM = 798, LEFT = 40, RIGHT = 555, OVERVIEW_X = 183;
const num = (s, k) => Number(new RegExp(`${k}="([\\d.]+)"`).exec(s)[1]);
const pages = xml.split(/<page /).slice(1).map(p => [...p.matchAll(/<line ([^>]*)>([\s\S]*?)<\/line>/g)].map(m => ({
  x0: num(m[1], "xMin"), y0: num(m[1], "yMin"), x1: num(m[1], "xMax"), y1: num(m[1], "yMax"),
  text: [...m[2].matchAll(/<word[^>]*>([^<]*)<\/word>/g)].map(w => w[1]).join(" "),
})).filter(l => l.y0 >= TOP - 6 && l.y1 <= BOTTOM + 4)); // sin encabezado ni pie
const problems = [], notes = [];
const say = (page, what) => problems.push(`Página ${page}: ${what}`);
const note = (page, what) => notes.push(`Página ${page}: ${what}`);
const cut = t => (t.length > 60 ? t.slice(0, 57) + "…" : t);

pages.forEach((lines, i) => {
  const page = i + 1, last = i === pages.length - 1;
  if (!lines.length) { say(page, "no tiene texto (página vacía)."); return; }
  const bottom = Math.max(...lines.map(l => l.y1));
  // Hueco: una página que no es la última termina antes de los dos tercios.
  if (!last && bottom < TOP + (BOTTOM - TOP) * 0.68) {
    const pct = Math.round((bottom - TOP) / (BOTTOM - TOP) * 100);
    // Before the reading chapter the break is planned: the opening did not fit. It is a content
    // matter (a long analysis), reported as a note with what to do.
    if ((pages[i + 1] || []).some(l => /NUESTRALECTURA/.test(l.text.replace(/\s/g, "")) && l.y0 < TOP + 60)) note(page, `el análisis termina a ${pct}% y la lectura empieza en la página siguiente porque su apertura no entra. Para aprovechar la página: acortar el análisis o pasar un gráfico de la última sección a otra.`);
    else say(page, `termina a ${pct}% de la altura y deja un hueco grande antes de la página siguiente.`);
  }
  // Portada que se pasa: texto de la columna de la portada (x≈183) arriba de una página que no es la 1.
  if (page > 1) { const spill = lines.filter(l => Math.abs(l.x0 - OVERVIEW_X) < 3 && l.y0 < TOP + 120); if (spill.length) say(page, `la portada se pasó de la página 1 («${cut(spill[0].text)}»).`); }
  // Título solo al pie: un renglón de título (≥14 pt de alto) sin texto común debajo.
  // Section titles measure about 18 pt; titles of the reading blocks, about 13 (body text, 10-11).
  const heads = lines.filter(l => l.y1 - l.y0 >= 12.8 && l.y0 > BOTTOM - 90);
  if (!last) heads.forEach(h => { const below = lines.filter(l => l.y0 > h.y1 + 1 && l.y1 - l.y0 < 12.8); if (below.length < 2) say(page, `el título «${cut(h.text)}» queda al pie sin su texto.`); });
  // Renglón suelto: la página siguiente arranca con uno o dos renglones aislados y después un salto.
  if (page > 1) {
    const sorted = [...lines].sort((a, b) => a.y0 - b.y0), firstGap = sorted.findIndex((l, k) => k > 0 && l.y0 - sorted[k - 1].y1 > 18);
    if (firstGap > 0 && firstGap <= 2 && sorted[0].y0 < TOP + 12 && sorted[0].x0 > LEFT + 40) say(page, `arranca con ${firstGap} renglón(es) suelto(s) de la página anterior («${cut(sorted[0].text)}»).`);
  }
  // Texto fuera del margen derecho.
  lines.filter(l => l.x1 > RIGHT + 4).forEach(l => say(page, `texto fuera del margen derecho («${cut(l.text)}»).`));
});

notes.forEach(n => console.log("aviso ·", n));
if (!problems.length) { console.log(`Armado OK: ${pages.length} páginas sin huecos, títulos sueltos ni portada partida.`); process.exit(0); }
problems.forEach(p => console.log("armado ·", p));
console.log(`\n${problems.length} problema(s) de armado. Corregir antes de entregar o encolar.`);
process.exit(1);
