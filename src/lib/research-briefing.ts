// Charts are drawn by Amauta from data, never pasted from other documents:
// "curve" = tenor/yield points; "line" = a dated series (x is an ISO date);
// "bar" = one value per category (label); "hbar" = the same, horizontal, for rankings with long
// names (caución vs. money market funds); "range" = central value with an expected range per
// category (REM median and percentiles); "timeline" = values on a date axis without a joining
// line (maturity menu). `references` draws dashed levels (e.g. caución); `events` marks dates
// (elections, auctions) on dated charts; `annotate` labels the max/min of a line.
// Forms added on 15/12/2026 so each edition can draw what its story needs (Stefano's reference):
// "compare" = two values per category joined by a line (expected vs. auction cut, before vs. now);
// "scale" = thresholds on one price axis (spot, futures, break-even, band ceiling) with an
// optional shaded `zone`; "waterfall" = needs and sources that add up to a total (where the
// dollars for a payment come from); "span" = how long each instrument lasts, from the settlement
// date to its maturity, with `events` (elections) on the date axis; "stacked" = parts of a total
// per category (auction by instrument type, inflation by component over months).
// `origin` only classifies legacy image charts kept in the web archive.
export type ChartOrigin = "amauta" | "oficial" | "tercero";
export type DataKind = "curve" | "line" | "bar" | "hbar" | "range" | "timeline" | "compare" | "scale" | "waterfall" | "span" | "stacked";
export type DataPoint = { x?: number | string; y: number; label?: string; highlight?: boolean; low?: number; high?: number; total?: boolean; start?: string };
export type DataSeries = { name: string; points: DataPoint[] };
export type ChartReference = { value: number; label: string };
export type ChartEvent = { date: string; label: string };
// Visuals that are not plotted: a table (auction results, fixed-vs-CER pairs) and a short chain
// of causes (flow) when the day is explained by a sequence.
export type ChartTable = { columns: string[]; rows: string[][]; align?: ("left" | "right" | "center")[]; highlight?: number[] };
export type FlowStep = { title: string; text?: string };
export type ResearchChart = { id: string; section: string; title: string; caption: string; source: string; date: string; page: number; image: string; width: number; height: number; origin?: ChartOrigin; kind?: "image" | DataKind | "table" | "flow"; table?: ChartTable; steps?: FlowStep[]; xLabel?: string; unit?: string; decimals?: number; series?: DataSeries[]; references?: ChartReference[]; events?: ChartEvent[]; annotate?: ("max" | "min")[]; rangeLabel?: string; zone?: ChartZone };
export type ChartZone = { from: number; to: number; label: string };
export type BriefCard = { title: string; text: string; attribution?: string; date?: string; label?: string };
export type Stance = "Sobreponderar" | "Neutral" | "Subponderar";
// Positioning is by asset class, tenor and currency. Tickers are rejected (CNV framework).
export type Positioning = { asset: string; stance: Stance; tenor: string; why: string };
export type Scenario = { name: string; condition: string; action: string };
export type StrategyNote = { title: string; market_date: string; date: string; cutoff: string; status: "working"; intro: string; sections: { title: string; text: string }[]; chartIds?: string[]; thesis?: string; positioning?: Positioning[]; scenarios?: Scenario[]; triggers?: string[]; risks?: string };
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
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
function validPoint(kind: DataKind, p: DataPoint) {
  if (!p || (kind !== "span" && !Number.isFinite(p.y))) return false;
  if (kind === "curve") return typeof p.x === "number" && Number.isFinite(p.x);
  if (kind === "line" || kind === "timeline") return typeof p.x === "string" && ISO_DATE.test(p.x) && Number.isFinite(Date.parse(p.x));
  // A span row ends at its maturity (x) and starts at `start` or the chart date.
  if (kind === "span") return typeof p.x === "string" && ISO_DATE.test(p.x) && Number.isFinite(Date.parse(p.x)) && typeof p.label === "string" && p.label.trim().length > 0 && p.label.length <= 40 && (p.start === undefined || (ISO_DATE.test(p.start) && Date.parse(p.start) < Date.parse(p.x)));
  return typeof p.label === "string" && p.label.trim().length > 0 && p.label.length <= 40;
}
const LIMITS: Record<DataKind, { series: number; points: number }> = { curve: { series: 4, points: 40 }, line: { series: 4, points: 400 }, bar: { series: 1, points: 40 }, hbar: { series: 1, points: 12 }, range: { series: 2, points: 24 }, timeline: { series: 1, points: 24 },
  compare: { series: 2, points: 12 }, scale: { series: 1, points: 8 }, waterfall: { series: 1, points: 12 }, span: { series: 1, points: 12 }, stacked: { series: 5, points: 12 } };
const shortText = (v: unknown, max: number) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
function validTable(t?: ChartTable) {
  if (!t || !Array.isArray(t.columns) || t.columns.length < 2 || t.columns.length > 6 || !t.columns.every(c => shortText(c, 30))) return false;
  const n = t.columns.length;
  if (!Array.isArray(t.rows) || t.rows.length < 1 || t.rows.length > 10 || !t.rows.every(r => Array.isArray(r) && r.length === n && r.every(c => typeof c === "string" && c.length <= 60))) return false;
  if (t.align !== undefined && !(Array.isArray(t.align) && t.align.length === n && t.align.every(a => a === "left" || a === "right" || a === "center"))) return false;
  return t.highlight === undefined || (Array.isArray(t.highlight) && t.highlight.every(i => Number.isInteger(i) && i >= 0 && i < t.rows.length));
}
const validFlow = (steps?: FlowStep[]) => Array.isArray(steps) && steps.length >= 3 && steps.length <= 5 && steps.every(x => x && shortText(x.title, 40) && (x.text === undefined || (typeof x.text === "string" && x.text.length <= 110)));
// Every visual Amauta draws from data: plotted charts, tables and flows.
export function isDataChart(c: ResearchChart) {
  if (c.kind === "table") return validTable(c.table);
  if (c.kind === "flow") return validFlow(c.steps);
  const kind = c.kind as DataKind;
  if (!LIMITS[kind]) return false;
  const lim = LIMITS[kind];
  if (!(Array.isArray(c.series) && c.series.length > 0 && c.series.length <= lim.series &&
    c.series.every(s => s && typeof s.name === "string" && Array.isArray(s.points) && s.points.length > 0 && s.points.length <= lim.points && s.points.every(p => validPoint(kind, p))))) return false;
  if (c.references !== undefined && !(Array.isArray(c.references) && c.references.length <= 3 && c.references.every(r => r && Number.isFinite(r.value) && typeof r.label === "string" && r.label.length <= 60))) return false;
  // Events only on dated axes; annotations only on lines.
  if (c.events !== undefined && !((kind === "line" || kind === "timeline" || kind === "span") && Array.isArray(c.events) && c.events.length <= 3 && c.events.every(e => e && typeof e.date === "string" && ISO_DATE.test(e.date) && Number.isFinite(Date.parse(e.date)) && typeof e.label === "string" && e.label.trim().length > 0 && e.label.length <= 40))) return false;
  if (c.annotate !== undefined && !(kind === "line" && Array.isArray(c.annotate) && c.annotate.every(a => a === "max" || a === "min"))) return false;
  // A range chart needs low <= y <= high on its first series; a second series (observed) has to
  // use the same categories.
  if (kind === "range") {
    const [expected, observed] = c.series;
    if (!expected.points.every(p => Number.isFinite(p.low) && Number.isFinite(p.high) && (p.low as number) <= p.y && p.y <= (p.high as number))) return false;
    const cats = new Set(expected.points.map(p => p.label));
    if (observed && !observed.points.every(p => cats.has(p.label))) return false;
  }
  // Forms whose series must share categories: both ends of a comparison, every layer of a stack.
  if (kind === "compare" || kind === "stacked") {
    if (c.series.length < 2) return false;
    const cats = c.series[0].points.map(p => p.label).join("|");
    if (!c.series.every(s => s.points.map(p => p.label).join("|") === cats)) return false;
    if (kind === "stacked" && !c.series.every(s => s.points.every(p => p.y >= 0))) return false;
  }
  if (kind === "scale" && c.series[0].points.length < 2) return false;
  if (kind === "waterfall" && c.series[0].points.length < 2) return false;
  if (c.zone !== undefined && !(kind === "scale" && c.zone && Number.isFinite(c.zone.from) && Number.isFinite(c.zone.to) && c.zone.from < c.zone.to && shortText(c.zone.label, 60))) return false;
  return true;
}
export function validCharts(charts: ResearchChart[] = []) {
  return charts.filter(c => isDataChart(c) || (/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.image) && c.image.length < 2_000_000 && c.width > 0 && c.height > 0)).slice(0, 10);
}
// Hosts of brokers and research houses: their pages carry their logo, contacts and terms of use.
const THIRD_PARTY_HOSTS = /(^|\.)(portfoliopersonal\.com|stonex\.com|allaria\.com\.ar|cohen\.com\.ar|1816\.com\.ar|alberdi[a-z]*\.com|mariva\.com\.ar|balanz\.com|iolinvertironline\.com|bullmarketbrokers\.com|megaqm\.com|researchfortraders\.com|outlier\.com\.ar|one618\.com\.ar|consultatio\.com\.ar)$/i;
// Private or session-bound links must never be printed for a reader.
const PRIVATE_HOSTS = /(^|\.)(mail\.google\.com|chatgpt\.com|chat\.openai\.com|claude\.ai|docs\.google\.com|drive\.google\.com|localhost)$/i;
function host(url: string) { try { return new URL(url).hostname; } catch { return ""; } }
export function isPublicSource(url: string) { const h = host(url); return !!h && url.startsWith("https://") && !PRIVATE_HOSTS.test(h); }
export function chartOrigin(c: ResearchChart): ChartOrigin {
  if (c.origin === "amauta" || c.origin === "oficial" || c.origin === "tercero") return c.origin;
  if (isDataChart(c)) return "amauta";
  const h = host(c.source);
  if (!isPublicSource(c.source) || THIRD_PARTY_HOSTS.test(h)) return "tercero";
  return "oficial";
}
// The PDF that circulates prints only charts Amauta draws from data. Image charts of older
// editions (brokers or official PDFs) stay in the private web archive.
export function printableCharts(charts: ResearchChart[]) { return charts.filter(isDataChart); }
// Argentine sovereign and BCRA tickers: Lecaps/Boncaps (S16F7, T30J7), CER (TZX28, TX31, X29E7),
// duals and TAMAR (TTD26, TMF27, M10Y7), dollar linked (TZV27, D31M7), hard dollar (GD30, AL30,
// AE38, AO27, AN29), BOPREAL (BPOA7) and discount/par bonds. The report names them by type and
// maturity instead ("Lecap a febrero 2027", "Boncer 2028", "Global 2030").
export const TICKER_PATTERN = /\b(?:S\d{2}[A-Z]\d|T\d{2}[A-Z]\d|T[XZ][A-Z0-9]{2,4}|TZV[A-Z0-9]{2,3}|TT[A-Z]\d{2}|TY\d{2}P?|X\d{2}[A-Z]\d|D\d{2}[A-Z]\d|M\d{2}[A-Z]\d|TM[A-Z]\d{2}|[AG][DLE]\d{2}[CD]?|AO\d{2}D?|AN\d{2}D?|BP[A-Z0-9]{2,4}|DICP|PARP|CUAP|DICY|PARY)\b/;
// Wording to be validated by compliance before the first client-facing distribution.
export const CNV_DISCLAIMER = "Amauta Inversiones Financieras · CNV Matrícula N° 1029. Este informe tiene fines exclusivamente informativos y no constituye una oferta, solicitud o recomendación de compra o venta de valores negociables. Las preferencias por clase de activo, plazo y moneda expresan una visión general y no consideran el perfil, los objetivos ni la situación de ningún inversor en particular; la decisión corresponde a cada cliente junto con su asesor. Rendimientos pasados no garantizan rendimientos futuros. Los datos provienen de fuentes públicas consideradas confiables, sin garantía de exactitud.";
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
  const short = (v: unknown, max: number) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
  if (note.thesis !== undefined && !short(note.thesis, 700)) return null;
  if (note.risks !== undefined && !short(note.risks, 600)) return null;
  if (note.positioning !== undefined && (!Array.isArray(note.positioning) || !note.positioning.length || note.positioning.length > 8 ||
      !note.positioning.every(p => p && short(p.asset, 60) && ["Sobreponderar", "Neutral", "Subponderar"].includes(p.stance) && short(p.tenor, 40) && short(p.why, 220) &&
        !TICKER_PATTERN.test(`${p.asset} ${p.tenor} ${p.why}`)))) return null;
  if (note.scenarios !== undefined && (!Array.isArray(note.scenarios) || !note.scenarios.length || note.scenarios.length > 4 ||
      !note.scenarios.every(x => x && short(x.name, 30) && short(x.condition, 260) && short(x.action, 200)))) return null;
  if (note.triggers !== undefined && (!Array.isArray(note.triggers) || !note.triggers.length || note.triggers.length > 6 || !note.triggers.every(t => short(t, 220)))) return null;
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

// Monthly data ("2026-10") reads as its month; a day ("2026-12-14") as the date of the data.
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export function dataDateLabel(date: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(date || "");
  if (m) return `datos de ${MONTHS[Number(m[2]) - 1]} de ${m[1]}`;
  return `datos al ${(date || "").split("-").reverse().join("/")}`;
}
