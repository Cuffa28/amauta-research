// Page-1 fit for the official PDF. The opening (lead, metrics, reading, "Lo central" and the
// agenda) sits in a 372 pt column beside the rail; when it runs past page 1, one or two cards
// end up alone at the top of page 2. This estimates its height with the report font's real
// widths and picks how much of the agenda to print in full.
import { readFileSync } from "node:fs";
import path from "node:path";
import { getBriefing, editionDate, getStrategyNote, type ResearchEdition } from "./research-briefing";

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
export type AgendaMode = "full" | "compact-upcoming" | "compact";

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
  const card = (c: { title: string; text: string; date?: string }, compact: boolean) => compact
    ? 4 + h(`${c.date ? "00/00/0000 · " : ""}${c.title}`, 9.5, 1.3, W, true) + 4 + 1
    : 5 + h(`${c.date ? "00/00/0000 · " : ""}${c.title}`, 9.5, 1.3, W, true) + 1 + h(c.text, 8.5, 1.4, W) + 5 + 1;
  if (today.length || upcoming.length) y += 11 + 7.4 * 1.45;
  if (today.length) y += 7 + 7.4 * 1.45 + today.reduce((a, c) => a + card(c, mode === "compact"), 0);
  if (upcoming.length) y += 7 + 7.4 * 1.45 + upcoming.reduce((a, c) => a + card(c, mode !== "full"), 0);
  return y;
}
// The first mode whose opening fits page 1; "compact" when none does (the lint warns then).
export function agendaMode(edition: ResearchEdition): { mode: AgendaMode; fits: boolean } {
  // Measured against rendered PDFs, the estimate runs 5-10 pt short; 28 pt keeps a safe margin.
  const room = PAGE1.content - 28;
  for (const mode of ["full", "compact-upcoming", "compact"] as AgendaMode[]) if (openingHeight(edition, mode) <= room) return { mode, fits: true };
  return { mode: "compact", fits: false };
}
