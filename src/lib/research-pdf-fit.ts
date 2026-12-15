// Page-1 fit for the official PDF. The opening (lead, metrics, reading, "Lo central" and the
// agenda) sits in a 372 pt column beside the rail; when it runs past page 1, one or two cards
// end up alone at the top of page 2. This estimates its height with the report font's real
// widths and picks how much of the agenda to print in full.
import { readFileSync } from "node:fs";
import path from "node:path";
import { getBriefing, editionDate, getStrategyNote, isDataChart, researchChartGroups, printableCharts, type ResearchEdition, type StrategyNote, type ResearchChart } from "./research-briefing";
import { pdfSections, pdfParagraph, isAgendaSection } from "./research-pdf-layout";
import { dataChartHeight, pairable } from "./research-chart";

type Font = { unitsPerEm: number; layout: (t: string) => { advanceWidth: number } };
let fonts: { regular: Font; bold: Font } | null | undefined;
function loadFonts() {
  if (fonts !== undefined) return fonts;
  try {
    // fontkit ships with @react-pdf; if it is missing the estimate falls back to an average width.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fk = require("fontkit");
    const open = (w: string) => fk.create(readFileSync(path.join(process.cwd(), `public/fonts/amauta-report-${w}.woff`)));
    fonts = { regular: open("regular"), bold: open("bold") };
  } catch { fonts = null; }
  return fonts;
}
export function measure(text: string, size: number, bold = false) {
  const f = loadFonts();
  if (!f) return text.length * size * 0.47;
  const font = bold ? f.bold : f.regular;
  return font.layout(text).advanceWidth / font.unitsPerEm * size;
}
// Greedy word wrap, as the PDF engine does (no hyphenation).
export function lineCount(text: string, size: number, width: number, bold = false) {
  let lines = 0;
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { lines++; continue; }
    let cur = 0, space = measure(" ", size, bold);
    lines++;
    for (const w of words) {
      const ww = measure(w, size, bold);
      if (cur > 0 && cur + space + ww > width) { lines++; cur = ww; } else cur += (cur > 0 ? space : 0) + ww;
    }
  }
  return lines;
}
const h = (text: string, size: number, lh: number, width: number, bold = false) => lineCount(text, size, width, bold) * size * lh;

// Same numbers as the styles in ResearchPDF.tsx.
export const PAGE1 = { content: 842 - 96 - 44, column: 372, title: 490 };
// full: the whole agenda on page 1. continued: today's events in full on page 1, the coming days
// as one line each (date, time, title) and their full detail in "Agenda · próximos días" at the
// end of the analysis. link: today's events in full and only a link line to that block. No mode
// drops an hour, a condition or an uncertain date (A12): the detail moves, it is never cut.
export type AgendaMode = "full" | "continued" | "link";

export function openingHeight(edition: ResearchEdition, mode: AgendaMode = "full") {
  const brief = getBriefing(edition), note = getStrategyNote(edition), W = PAGE1.column, publication = editionDate(edition);
  let y = 7.4 * 1.45 + 7 + h(edition.title, 26, 1.14, PAGE1.title, true) + 17;
  y += h(brief.intro, 12.5, 1.4, W) + 10;
  if (brief.metrics.length) {
    y += 1 + 12;
    for (let i = 0; i < brief.metrics.length; i += 2) {
      const row = brief.metrics.slice(i, i + 2).map(m => 6 + 7.5 * 1.45 + 2 + 18 * 1.15 + 2 + h(m.context, 7.5, 1.4, W / 2 - 12) + 6 + 1);
      y += Math.max(...row);
    }
  }
  if (note?.thesis) y += 14 + 7.4 * 1.45 + 3 + h(note.thesis, 9.5, 1.38, W - 23) + 12;
  const central = (edition.briefing?.yesterday || []).filter(c => c.text?.trim());
  if (central.length) y += 11 + 7.4 * 1.45 + central.reduce((a, c) => a + 4 + h(`${c.title}. ${c.text}`, 8.5, 1.4, W), 0);
  const today = brief.today.filter(c => !c.date || c.date <= publication), upcoming = brief.today.filter(c => c.date && c.date > publication);
  if (today.length || upcoming.length) y += 11 + 7.4 * 1.45;
  if (today.length) y += 7 + 7.4 * 1.45 + today.reduce((a, c) => a + agendaCardHeight(c, W, false), 0);
  if (upcoming.length) {
    if (mode === "full") y += 7 + 7.4 * 1.45 + upcoming.reduce((a, c) => a + agendaCardHeight(c, W, false), 0);
    else if (mode === "continued") y += 7 + 7.4 * 1.45 + upcoming.reduce((a, c) => a + agendaCardHeight(c, W, true), 0) + 4 + 8 * 1.4;
    else y += 7 + 8 * 1.4 * 2;
  }
  return y;
}
export function agendaCardHeight(c: { title: string; text: string; date?: string; label?: string }, W: number, line: boolean) {
  const head = `${c.date ? "00/00/0000 · " : ""}${line && c.label ? `${c.label} · ` : ""}${c.title}`;
  return line ? 4 + h(head, 9.5, 1.3, W, true) + 4 + 1 : 5 + h(head, 9.5, 1.3, W, true) + 1 + h(c.text, 8.5, 1.4, W) + 5 + 1;
}
// Today's events always print in full on page 1. If even that does not fit, the lint blocks:
// the opening has to be shortened, never the agenda.
export function agendaMode(edition: ResearchEdition): { mode: AgendaMode; fits: boolean } {
  // Measured against rendered PDFs the opening runs up to ~40 pt over the estimate (metrics and the
  // thesis box); 55 pt of margin. Falling short only moves detail to the continuation, never
  // drops it, and the layout check blocks a spilled opening anyway.
  const room = PAGE1.content - 55;
  for (const mode of ["full", "continued", "link"] as AgendaMode[]) if (openingHeight(edition, mode) <= room) return { mode, fits: true };
  return { mode: "link", fits: false };
}
// Height of the "Agenda · próximos días" block that carries the detail at the end of the analysis.
export function agendaContinuationHeight(edition: ResearchEdition, mode: AgendaMode) {
  if (mode === "full") return 0;
  const brief = getBriefing(edition), publication = editionDate(edition);
  const upcoming = brief.today.filter(c => c.date && c.date > publication);
  if (!upcoming.length) return 0;
  return 16 + 7.4 * 1.45 + 4 + upcoming.reduce((a, c) => a + agendaCardHeight(c, FULL, false), 0) + 8;
}

// ---------------------------------------------------------------------------------------------
// Reading pages ("Nuestra lectura"). The reading starts on a new page and is made of blocks
// that never split: the opening (title, thesis, preferences), scenarios | triggers, each chart
// row, and the texts in pairs of columns. Its height is known block by block, so the pages are
// planned here: a block that does not fit is replaced by a later one that does, and only when
// none fits does a page break. The risks and the CNV notice travel with the last block.

const FULL = 515, HALF = 248;
// Preferences table: the "why" column gets the room, so each row takes two lines, not three.
export const PREF = { asset: 104, stance: 76, tenor: 82 };
export type ReadingBlock = { id: string; kind: "open" | "st" | "figs" | "texts"; charts?: ResearchChart[]; sections?: number[]; height: number; breakBefore: boolean; last: boolean };

function prefRowHeight(p: NonNullable<StrategyNote["positioning"]>[number]) {
  const lines = Math.max(lineCount(p.asset, 8.6, PREF.asset - 8, true), 1, lineCount(p.tenor, 8.6, PREF.tenor - 8), lineCount(p.why, 8.6, FULL - PREF.asset - PREF.stance - PREF.tenor - 8));
  return 8 + lines * 8.6 * 1.35 + 1;
}
function openHeight(note: StrategyNote) {
  let y = 19 + 3 + 14 + 7.4 * 1.45 + 7 + h(note.title, 23, 1.15, FULL, true) + 7 + 7.5 * 1.4;
  if (note.thesis) y += 4 + h(`La tesis. ${note.thesis}`, 11, 1.45, FULL) + 9;
  else if (note.intro) y += 9 + h(note.intro, 11, 1.45, FULL) + 9;
  if (note.positioning?.length) y += 8 + 11 * 1.45 + 4 + h("Lectura de trabajo de FA Research para el equipo: no son recomendaciones ni posiciones aprobadas. La decisión es de cada asesor con su cliente.", 7.5, 1.4, FULL) + 6 + 1 + 4 + 7.4 * 1.45 + 4 + 1 + note.positioning.reduce((a, p) => a + prefRowHeight(p), 0) + 4;
  return y;
}
const blockTitle = 11 * 1.45 + 4;
function scenHeight(note: StrategyNote) {
  return blockTitle + (note.scenarios || []).reduce((a, x) => a + 1 + 5 + 9.5 * 1.45 + h(`Si: ${x.condition}`, 8.8, 1.45, HALF) + h(`Hacemos: ${x.action}`, 8.8, 1.45, HALF) + 6, 0);
}
function trigHeight(note: StrategyNote, width = HALF) {
  return blockTitle + (note.triggers || []).reduce((a, t) => a + h(t, 9.5, 1.45, width - 10) + 4, 0);
}
function textHeight(text: string, title: string, width: number) {
  return h(title, 11, 1.45, width, true) + 4 + text.split(/\n\s*\n/).reduce((a, p) => a + h(p, 9.5, 1.45, width), 0);
}
export function figureHeight(c: ResearchChart, width: number) {
  const half = width < 300, inner = width - 20, size = half ? 6 : 6.6;
  let y = 20 + h(c.title, half ? 8.2 : 9, 1.35, inner, true);
  if (c.kind === "table") y += 4 + 12 + (c.table?.rows.length || 0) * Math.max(...(c.table?.rows || [[""]]).map(r => Math.max(...r.map(x => lineCount(x, half ? 6.8 : 7.4, inner / Math.max(1, r.length))))) ) * 9.5 + (c.table?.rows.length || 0) * 6.4;
  else if (c.kind === "flow") y += 6 + 60;
  else y += 12 + dataChartHeight(c, inner, size) + (c.xLabel ? 11 : 0);
  return y + 3 + h(c.caption, half ? 6.8 : 7.5, 1.4, inner) + 2 + 7 * 1.4;
}
function chartRows(charts: ResearchChart[]) {
  const rows: ResearchChart[][] = [];
  for (let i = 0; i < charts.length; i++) {
    if (i + 1 < charts.length && isDataChart(charts[i]) && isDataChart(charts[i + 1]) && pairable(charts[i]) && pairable(charts[i + 1])) { rows.push([charts[i], charts[i + 1]]); i++; }
    else rows.push([charts[i]]);
  }
  return rows;
}
export function closingHeight(note: StrategyNote, disclaimer: string) {
  return 10 + (note.risks ? h(`Riesgos: ${note.risks}`, 8, 1.4, FULL) : 0) + 18 + 8 + 1 + h(disclaimer, 6.8, 1.4, FULL);
}
export const LONG_TEXT = 1400;
// startRoom: room left on the last page of the analysis (bodyEnd). When the opening fits there,
// the reading starts on that page; otherwise on a new one.
export function planReading(note: StrategyNote, charts: ResearchChart[], disclaimer: string, startRoom?: number): ReadingBlock[] {
  const blocks: Omit<ReadingBlock, "breakBefore" | "last">[] = [{ id: "open", kind: "open", height: openHeight(note) }];
  chartRows(charts).forEach((row, i) => blocks.push({ id: `figs${i}`, kind: "figs", charts: row, height: 12 + Math.max(...row.map(c => figureHeight(c, row.length === 2 ? 231 : 470))) }));
  const scen = note.scenarios?.length ? scenHeight(note) : 0, trig = note.triggers?.length ? trigHeight(note, scen ? HALF : FULL) : 0;
  if (scen || trig) blocks.push({ id: "st", kind: "st", height: 10 + Math.max(scen, trig) });
  // Texts: two per row, side by side; a very long one alone, full width.
  const secs = note.sections;
  for (let i = 0; i < secs.length;) {
    const a = secs[i], b = secs[i + 1];
    if (b && a.text.length <= LONG_TEXT && b.text.length <= LONG_TEXT) { blocks.push({ id: `t${i}`, kind: "texts", sections: [i, i + 1], height: 10 + Math.max(textHeight(a.text, a.title, HALF), textHeight(b.text, b.title, HALF)) }); i += 2; }
    else { blocks.push({ id: `t${i}`, kind: "texts", sections: [i], height: 10 + textHeight(a.text, a.title, FULL) }); i += 1; }
  }
  const capacity = PAGE1.content - 16, closing = closingHeight(note, disclaimer);
  const out: ReadingBlock[] = [];
  let room = capacity;
  const queue = blocks.slice();
  const first = queue.shift()!;
  const inline = startRoom !== undefined && first.height <= startRoom;
  if (inline) room = startRoom!;
  out.push({ ...first, breakBefore: !inline, last: false }); room -= first.height;
  // Fixed order (A15): conclusion, its proof, what would change it, then what it means. A block
  // that does not fit starts a new page; no later block is pulled forward to fill the space.
  while (queue.length) {
    const need = (b: typeof queue[number]) => b.height + (queue.length === 1 ? closing : 0);
    let breakBefore = false;
    if (need(queue[0]) > room) { breakBefore = true; room = capacity; }
    const [b] = queue.splice(0, 1);
    out.push({ ...b, breakBefore, last: queue.length === 0 });
    room -= b.height + (queue.length === 0 ? closing : 0);
  }
  if (out.length) out[out.length - 1].last = true;
  return out;
}

// ---------------------------------------------------------------------------------------------
// Where the analysis ends. The body is simulated with the same rules as ResearchPDF.tsx: the
// heading travels with the first paragraph, charts and chart rows never split, paragraphs do
// (with three lines at least on each side). The result says how much room is left on the last
// page of the analysis, so the reading can start there when its opening fits.
const TOP = 96, BOTTOM = 842 - 44, LH = 10 * 1.45;
export function bodyEnd(edition: ResearchEdition, mode: AgendaMode) {
  const brief = getBriefing(edition), groups = researchChartGroups(edition), charts = printableCharts(groups.daily);
  const sections = pdfSections(edition.body).filter(sec => !(brief.today.length && isAgendaSection(sec.title)));
  let page = 1, y = TOP + openingHeight(edition, mode) + 22;
  const trace = process.env.FIT_TRACE ? (w: string) => console.error(`p${page} y${Math.round(y)} ${w}`) : () => {};
  // Near the foot the estimate cannot tell (±10 pt): assume the block moves, the safe side.
  const block = (H: number) => { if (y + H > BOTTOM - 15) { page++; y = TOP; } y += H; trace(`block ${Math.round(H)}`); };
  const paraLines = (t: string, width: number) => lineCount(pdfParagraph(t), 10, width * 0.97);
  const para = (t: string) => {
    const L = paraLines(t, FULL), avail = Math.floor((BOTTOM - y) / LH);
    if (L <= avail) { y += L * LH + 8; trace(`para ${L}`); return; }
    page++;
    if (avail >= 3 && L - avail >= 3) y = TOP + (L - avail) * LH + 8; else y = TOP + L * LH + 8;
  };
  const heading = (t: string) => 12 + lineCount(t, 15, FULL, true) * 15 * 1.25 + 11;
  sections.forEach(sec => {
    const figs = charts.filter(c => c.section === sec.title), ps = sec.paragraphs;
    if (!figs.length && ps.join(" ").length < 1500) { block((sec.title ? heading(sec.title) : 0) + ps.reduce((a, p) => a + paraLines(p, FULL) * LH + 8, 0)); return; }
    let p = 0;
    if (ps.length) block((sec.title ? heading(sec.title) : 0) + paraLines(ps[p++], FULL) * LH + 8);
    else if (sec.title) block(heading(sec.title));
    const rows = chartRows(figs), wide = (r: ResearchChart[]) => r.length === 1 && !(isDataChart(r[0]) && pairable(r[0]));
    [...rows.filter(wide), ...rows.filter(r => !wide(r))].forEach(row => {
      const single = row.length === 1 && isDataChart(row[0]) && pairable(row[0]);
      if (single && p < ps.length) block(2 + Math.max(figureHeight(row[0], 231), paraLines(ps[p++], 272) * LH + 8) + 10);
      else if (row.length === 2) block(2 + Math.max(...row.map(c => figureHeight(c, 231))) + 10);
      else block(2 + figureHeight(row[0], 470) + 10);
      if (p < ps.length) para(ps[p++]);
    });
    while (p < ps.length) para(ps[p++]);
  });
  const cont = agendaContinuationHeight(edition, mode);
  if (cont) block(cont);
  return { page, y, room: BOTTOM - y };
}
