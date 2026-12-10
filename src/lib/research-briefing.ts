export type ResearchChart = { id: string; section: string; title: string; caption: string; source: string; date: string; page: number; image: string; width: number; height: number };
export type BriefCard = { title: string; text: string; attribution?: string; date?: string; label?: string };
export type StrategyNote = { title: string; market_date: string; date: string; cutoff: string; status: "working"; intro: string; sections: { title: string; text: string }[]; chartIds?: string[] };
export type Briefing = { version: 1; cutoff?: string; intro: string; metrics: { label: string; value: string; context: string }[]; yesterday: BriefCard[]; today: BriefCard[]; strategyNote?: StrategyNote; macroSeries?: string[] };
export type MacroSeries = { id: string; name: string; unit: string; provider: string; sourceUrl: string; retrievedAt: string; note: string; derived: boolean; retained: boolean; points: { date: string; value: number }[] };
export type MacroContext = { generatedAt: string; source: string; failures: string[]; series: MacroSeries[] };
export type ResearchEdition = { id?: string; market_date: string; published_at?: string; title: string; summary: string; body: string; coverage: string; sources: { title: string; provider: string; url: string; observed_on: string; status: string }[]; charts?: ResearchChart[]; briefing?: Briefing | null; macro?: MacroContext | null };

export function cleanResearch(text: string) {
  return text.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1");
}
export function researchSections(body: string) {
  const sections: { title: string; blocks: string[] }[] = [{ title: "En una mirada", blocks: [] }];
  for (const block of body.split(/\n\s*\n/).filter(Boolean)) {
    if (block.startsWith("Edición inicial cargada manualmente")) continue;
    if (/^#{1,6}\s/.test(block)) sections.push({ title: cleanResearch(block.replace(/^#{1,6}\s/, "")), blocks: [] });
    else sections[sections.length - 1].blocks.push(block);
  }
  return sections.filter(s => !/fuentes|cobertura/i.test(s.title) && s.blocks.some(block => cleanResearch(block).trim()));
}
export function getBriefing(edition: ResearchEdition): Briefing {
  const sections = researchSections(edition.body);
  const yesterday = sections.filter(s => !/agenda|qué mirar|que mirar/i.test(s.title)).slice(0, 3).map(s => ({ title: s.title, text: cleanResearch(s.blocks.find(block => cleanResearch(block).trim()) || "") }));
  if (edition.briefing?.version === 1 && Array.isArray(edition.briefing.yesterday) && Array.isArray(edition.briefing.today) && Array.isArray(edition.briefing.metrics) && typeof edition.briefing.intro === "string") {
    const cards = edition.briefing.yesterday.filter(card => card.text?.trim());
    // Missing opening cards reuse source paragraphs; no new market claims.
    return { ...edition.briefing, yesterday: cards.length ? cards : yesterday };
  }
  // Older editions retain their actual paragraphs, without synthesizing numbers or forecasts.
  return { version: 1, intro: cleanResearch(edition.summary), metrics: [],
    yesterday,
    today: sections.filter(s => /agenda|qué mirar|que mirar/i.test(s.title)).flatMap(s => s.blocks.map(text => ({ title: s.title, text: cleanResearch(text) }))) };
}
export function validCharts(charts: ResearchChart[] = []) {
  return charts.filter(c => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.image) && c.image.length < 2_000_000 && c.width > 0 && c.height > 0).slice(0, 8);
}
// A note belongs to one wheel. Missing or malformed notes never create a blank annex.
export function getStrategyNote(edition: ResearchEdition): StrategyNote | null {
  const note = edition.briefing?.strategyNote;
  if (!note || note.status !== "working" || note.market_date !== edition.market_date ||
      typeof note.title !== "string" || !note.title.trim() || note.title.length > 120 ||
      typeof note.intro !== "string" || note.intro.length > 1200 ||
      typeof note.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(note.date) ||
      !Number.isFinite(Date.parse(note.cutoff)) || !Array.isArray(note.sections) ||
      !note.sections.length || note.sections.length > 6 ||
      !note.sections.every(s => s && typeof s.title === "string" && s.title.trim() && s.title.length <= 120 && typeof s.text === "string" && s.text.trim() && s.text.length <= 3500)) return null;
  if (note.chartIds !== undefined && (!Array.isArray(note.chartIds) || note.chartIds.length > 8 || !note.chartIds.every(id => typeof id === "string" && id.length > 0 && id.length <= 120))) return null;
  return note;
}
// One private image collection, with explicit placement; never duplicate an annex
// chart in the daily's context gallery or in its unmatched-figure fallback.
export function researchChartGroups(edition: ResearchEdition) {
  const charts = validCharts(edition.charts), ids = new Set(getStrategyNote(edition)?.chartIds || []);
  return { daily: charts.filter(c => !ids.has(c.id)), strategy: charts.filter(c => ids.has(c.id)) };
}
// Undefined keeps older editions unchanged; an explicit empty selection omits Macro Lab.
export function selectedMacro(edition: ResearchEdition): MacroContext | null {
  if (!edition.macro) return null;
  const ids = edition.briefing?.macroSeries;
  if (!Array.isArray(ids)) return edition.macro;
  const series = edition.macro.series.filter(s => ids.includes(s.id));
  return series.length ? { ...edition.macro, series } : null;
}
export function numberLabel(value: number) { return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 4 }).format(value); }
export function shortDate(value: string) { return value.slice(0, 10).split("-").reverse().join("/"); }
// Publication is a timestamp; the covered wheel is already an Argentina calendar date.
export function editionDate(edition: Pick<ResearchEdition, "published_at" | "market_date">) {
  const timestamp = Date.parse(edition.published_at || "");
  if (!Number.isFinite(timestamp)) return edition.market_date;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(timestamp);
  const part = (type: string) => parts.find(p => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function macroWindow(points: MacroSeries["points"], days: number | null) {
  if (!days || !points.length) return points;
  const cutoff = Date.parse(points[points.length - 1].date) - days * 86400000;
  return points.filter(p => Date.parse(p.date) >= cutoff);
}
export function plotPoints(points: MacroSeries["points"], width = 500, height = 140, pad = 16) {
  if (points.length < 2) return [];
  const values = points.map(p => p.value), min = Math.min(...values), max = Math.max(...values);
  const first = Date.parse(points[0].date), span = Date.parse(points[points.length - 1].date) - first;
  return points.map((p, i) => ({ x: pad + (span ? (Date.parse(p.date) - first) / span : i / (points.length - 1)) * (width - 2 * pad), y: height - pad - ((p.value - min) / (max - min || 1)) * (height - 2 * pad) }));
}

export function dateTimeART(value: string) { return new Date(value).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }); }
