import type { MacroSeries, ResearchChart, DataPoint, DataKind } from "./research-briefing";

export function chartHighlights(points: MacroSeries["points"]) {
  if (!points.length) return [];
  let min = 0, max = 0;
  points.forEach((p, i) => {
    if (p.value < points[min].value) min = i;
    if (p.value > points[max].value) max = i;
  });
  return [
    { label: "Mínimo", index: min, ...points[min] },
    { label: "Máximo", index: max, ...points[max] },
    { label: "Último", index: points.length - 1, ...points[points.length - 1] },
  ];
}

// Snap to a real observation, including when there are missing calendar dates.
export function nearestChartPoint(coordinates: { x: number }[], x: number) {
  if (!coordinates.length) return -1;
  let nearest = 0;
  coordinates.forEach((p, i) => {
    if (Math.abs(p.x - x) < Math.abs(coordinates[nearest].x - x)) nearest = i;
  });
  return nearest;
}

// Geometry for charts Amauta draws from data. Web (SVG) and PDF (react-pdf) share it so both
// show the same scale, ticks, reference levels and label positions.

export function niceStep(span: number, target = 5) {
  if (!(span > 0)) return 1;
  const raw = span / target, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
// Spanish number with a fixed number of decimals: 2 -> "2,0".
export function fixed(value: number, decimals: number) {
  return new Intl.NumberFormat("es-AR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
}
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function monthLabel(iso: string) { return `${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(2, 4)}`; }

export type Box = { x: number; y: number; w: number; h: number };
export type PlacedLabel = { text: string; x: number; y: number; anchor: "start" | "middle" | "end"; box: Box; inverse?: boolean };
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const area = (a: Box, b: Box) => overlap(a, b) ? (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * (Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)) : 0;
// Approximate advance of Fira Sans at this size; enough to keep labels apart.
export const textWidth = (text: string, size: number) => text.length * size * 0.53;
// Legend entry of a reference line: its label, plus its value when the plot cannot print it.
export function referenceLegend(chart: { unit?: string; decimals?: number; kind?: string }, r: { label: string; value: number }, shown: boolean) {
  if (shown) return r.label;
  const d = chart.decimals ?? (chart.kind === "curve" ? 2 : 1);
  return `${r.label} · ${r.value.toFixed(d).replace(".", ",")}${chart.unit ?? "%"}`;
}

// Small boxes along a polyline, so labels can avoid crossing the drawn line.
export function segmentBoxes(points: { cx: number; cy: number }[], step = 3, half = 1.2): Box[] {
  const out: Box[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], n = Math.max(1, Math.ceil(Math.hypot(b.cx - a.cx, b.cy - a.cy) / step));
    for (let k = 0; k <= n; k++) { const x = a.cx + (b.cx - a.cx) * k / n, y = a.cy + (b.cy - a.cy) * k / n; out.push({ x: x - half, y: y - half, w: half * 2, h: half * 2 }); }
  }
  return out;
}
// Greedy placement: try eight spots around each point (above/below first, alternating, then the
// diagonals and the sides). Keep the first spot that clears every placed label, marker, line
// segment, reference line and the plot edges; if none is clear, take the least overlap.
export function placeLabels(points: { cx: number; cy: number; text: string }[], plot: { left: number; right: number; top: number; bottom: number }, size: number, obstacles: Box[] = [], radius = 3) {
  const placed: PlacedLabel[] = [], h = size * 1.15, gap = radius + 2.5;
  const markers: Box[] = points.map(p => ({ x: p.cx - radius, y: p.cy - radius, w: radius * 2, h: radius * 2 }));
  points.forEach((p, i) => {
    const w = textWidth(p.text, size);
    const at = (dx: number, dy: number, anchor: "start" | "middle" | "end"): PlacedLabel => {
      const x = p.cx + dx, left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      return { text: p.text, x, y: p.cy + dy + h * 0.8, anchor, box: { x: left, y: p.cy + dy, w, h } };
    };
    const above = at(0, -gap - h, "middle"), below = at(0, gap, "middle");
    const candidates = [...(i % 2 === 0 ? [above, below] : [below, above]),
      at(-gap, -gap - h, "end"), at(gap, gap, "start"), at(gap, -gap - h, "start"), at(-gap, gap, "end"), at(gap + 1, -h / 2, "start"), at(-gap - 1, -h / 2, "end")];
    const inside = (b: Box) => b.x >= plot.left + 1 && b.x + b.w <= plot.right && b.y >= plot.top - 2 && b.y + b.h <= plot.bottom - 1;
    const cost = (c: PlacedLabel) => [...placed.map(l => l.box), ...markers, ...obstacles].reduce((a, b) => a + area(c.box, b), 0) + (inside(c.box) ? 0 : 1e6);
    let best = candidates[0], bestCost = Infinity;
    for (const c of candidates) { const k = cost(c); if (k === 0) { best = c; bestCost = 0; break; } if (k < bestCost) { best = c; bestCost = k; } }
    placed.push(best);
  });
  return placed;
}

export type Seg = { x1: number; y1: number; x2: number; y2: number };
export type ChartLayout = {
  kind: DataKind;
  plot: { left: number; right: number; top: number; bottom: number };
  grid: Seg[];
  axis: Seg;
  yTicks: { v?: number; at: number; text: string }[];
  xTicks: { at: number; text: string; dy?: number }[];
  series: { name: string; connect: boolean; markers: boolean; points: (DataPoint & { cx: number; cy: number })[] }[];
  bars: { x: number; y: number; w: number; h: number; value: number; label: string; highlight: boolean; negative: boolean }[];
  bands: Box[];
  stems: Seg[];
  zero: number | null;
  references: { y: number; value: number; text: string; line: Seg; label: PlacedLabel; show: boolean }[];
  events: { text: string; line: Seg; label: PlacedLabel }[];
  labels: PlacedLabel[];
};

const KINDS: DataKind[] = ["curve", "line", "bar", "hbar", "range", "timeline"];
export const chartKind = (chart: ResearchChart): DataKind => KINDS.includes(chart.kind as DataKind) ? chart.kind as DataKind : "curve";

// Drawing height for a given width. Horizontal bars grow with the number of rows.
export function dataChartHeight(chart: ResearchChart, width: number, size: number) {
  const kind = chartKind(chart);
  if (kind === "hbar") {
    const rows = chart.series?.[0]?.points?.length || 1;
    return Math.round(Math.max(width * 0.22, rows * size * 3.1 + size * 3 + (chart.references?.length ? size * 1.8 : 0)));
  }
  // Compact so two figures and their text fit a page; narrow (side-by-side) charts get taller.
  const ratio = kind === "bar" ? 0.3 : kind === "timeline" ? 0.32 : 0.36;
  return Math.round(width * (width < 300 ? ratio + 0.16 : ratio));
}
// Charts that can share a row with another one in the PDF.
export function pairable(chart: ResearchChart) {
  if (chart.kind === "flow") return false;
  if (chart.kind === "table") return (chart.table?.columns.length || 0) <= 3 && (chart.table?.rows || []).every(r => r.join(" ").length <= 40);
  const kind = chartKind(chart), n = Math.max(0, ...(chart.series || []).map(x => x.points?.length || 0));
  return kind === "bar" || kind === "range" || kind === "line" || (kind === "timeline" && n <= 8) || (kind === "hbar" && n <= 5 && (chart.series?.[0]?.points || []).every(p => (p.label || "").length <= 14));
}
// A category label that would touch the previous one drops a row.
function stagger(ticks: { at: number; text: string; dy?: number }[], size: number) {
  let lastRight = -Infinity, lastDy = 0;
  return ticks.map(t => { const w = textWidth(t.text, size), left = t.at - w / 2;
    const dy = left < lastRight + 3 && lastDy === 0 ? size * 1.2 : 0; if (dy === 0 || left >= lastRight + 3) lastRight = t.at + w / 2; lastDy = dy; return { ...t, dy }; });
}

// About five month ticks between two instants, ending on the last month.
function monthTicks(x0: number, x1: number, sx: (x: number) => number) {
  const a = new Date(x0), b = new Date(x1), months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(), every = Math.max(1, Math.ceil(months / 5));
  const out: { at: number; text: string }[] = [];
  for (let m = months; m >= 0; m -= every) { const d = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + m, 1)); out.unshift({ at: sx(Math.min(x1, Math.max(x0, d.getTime()))), text: monthLabel(d.toISOString()) }); }
  return out;
}
const tickDecimals = (step: number) => step >= 1 ? 1 : Math.max(1, Math.ceil(-Math.log10(step) - 1e-9));
const cost = (box: Box, obstacles: Box[]) => obstacles.reduce((a, b) => a + area(box, b), 0);

// Horizontal bars: categories down the left, values along the bottom, references as vertical
// dashed lines labelled above the plot.
function hbarLayout(chart: ResearchChart, width: number, height: number, size: number): ChartLayout {
  const unit = chart.unit ?? "%", vd = chart.decimals ?? 1, fmt = (v: number, d: number) => fixed(v, d) + unit, hh = size * 1.15;
  const pts = chart.series![0].points, refs = chart.references || [];
  const vals = [...pts.map(p => p.y), ...refs.map(r => r.value), 0];
  const step = niceStep(Math.max(...vals) - Math.min(...vals) || 1), x0 = Math.floor(Math.min(...vals) / step) * step, x1 = Math.ceil(Math.max(...vals) / step) * step || x0 + step, td = vd === 0 && step >= 1 ? 0 : tickDecimals(step);
  const catW = Math.max(...pts.map(p => textWidth(p.label || "", size))), valW = Math.max(...pts.map(p => textWidth(fmt(p.y, vd), size)));
  const plot = { left: catW + 10, right: width - valW - 8, top: 6 + (refs.length ? hh + 4 : 0), bottom: height - size * 2.4 };
  const sx = (v: number) => plot.left + (v - x0) / (x1 - x0 || 1) * (plot.right - plot.left);
  const band = (plot.bottom - plot.top) / pts.length, bh = Math.min(band * 0.62, size * 2.6);
  const bars = pts.map((p, i) => { const cy = plot.top + band * (i + 0.5), a = sx(Math.min(0, p.y)), b = sx(Math.max(0, p.y));
    return { x: a, y: cy - bh / 2, w: Math.max(0.5, b - a), h: bh, value: p.y, label: p.label || "", highlight: !!p.highlight, negative: p.y < 0 }; });
  const xTicks: ChartLayout["xTicks"] = [];
  for (let v = x0; v <= x1 + step / 1e6; v += step) { const r = Math.round(v * 1e6) / 1e6; xTicks.push({ at: sx(r), text: fmt(r, td) }); }
  const references = refs.map(r => { const x = sx(r.value), text = `${r.label} · ${fmt(r.value, vd)}`, w = textWidth(text, size), y = plot.top - 4;
    const label: PlacedLabel = x + 3 + w <= width - 2 ? { text, x: x + 3, y, anchor: "start", box: { x: x + 3, y: y - size, w, h: hh } } : { text, x: x - 3, y, anchor: "end", box: { x: x - 3 - w, y: y - size, w, h: hh } };
    return { y: plot.top, value: r.value, text, line: { x1: x, y1: plot.top - 2, x2: x, y2: plot.bottom }, label, show: true }; });
  // Value at the end of the bar; inside it (white on bordó) when it would cross a reference line.
  const refXs = references.map(r => r.line.x1);
  const labels = bars.map(b => { const text = fmt(b.value, vd), w = textWidth(text, size), y = b.y + b.h / 2 + size * 0.36;
    const outside: PlacedLabel = b.negative ? { text, x: b.x - 3, y, anchor: "end", box: { x: b.x - 3 - w, y: y - size, w, h: hh } } : { text, x: b.x + b.w + 3, y, anchor: "start", box: { x: b.x + b.w + 3, y: y - size, w, h: hh } };
    const crosses = refXs.some(x => x >= outside.box.x - 1.5 && x <= outside.box.x + outside.box.w + 1.5);
    if (!crosses || b.w < w + 8) return outside;
    return b.negative ? { text, x: b.x + 3, y, anchor: "start" as const, box: { x: b.x + 3, y: y - size, w, h: hh }, inverse: !b.highlight } : { text, x: b.x + b.w - 3, y, anchor: "end" as const, box: { x: b.x + b.w - 3 - w, y: y - size, w, h: hh }, inverse: !b.highlight }; });
  const zx = sx(0);
  return { kind: "hbar", plot, grid: xTicks.map(t => ({ x1: t.at, y1: plot.top, x2: t.at, y2: plot.bottom })), axis: { x1: zx, y1: plot.top, x2: zx, y2: plot.bottom },
    yTicks: bars.map(b => ({ at: b.y + b.h / 2, text: b.label })), xTicks, series: [], bars, bands: [], stems: [], zero: null, references, events: [], labels };
}

// `size` is the label font size in the drawing's units (PDF points or SVG px).
export function dataChartLayout(chart: ResearchChart, width: number, height: number, size: number): ChartLayout | null {
  const kind = chartKind(chart);
  const series = (chart.series || []).filter(s => s.points?.length);
  if (!series.length) return null;
  if (kind === "hbar") return hbarLayout({ ...chart, series }, width, height, size);
  const unit = chart.unit ?? "%", vd = chart.decimals ?? (kind === "curve" ? 2 : 1), fmt = (v: number, d: number) => fixed(v, d) + unit, hh = size * 1.15;
  const refs = chart.references || [], events = kind === "line" || kind === "timeline" ? chart.events || [] : [];
  const categorical = kind === "bar" || kind === "range", dated = kind === "line" || kind === "timeline";
  const ys = [...series.flatMap(s => s.points.flatMap(p => kind === "range" && Number.isFinite(p.low) && Number.isFinite(p.high) ? [p.y, p.low as number, p.high as number] : [p.y])), ...refs.map(r => r.value), ...(kind === "bar" ? [0] : [])];
  const yStep = niceStep(Math.max(...ys) - Math.min(...ys) || 1);
  const y0 = Math.floor(Math.min(...ys) / yStep) * yStep, y1 = Math.ceil(Math.max(...ys) / yStep) * yStep + (kind === "bar" || kind === "timeline" ? yStep * 0.3 : 0) || y0 + yStep;
  const td = vd === 0 && yStep >= 1 ? 0 : tickDecimals(yStep), tickText = (v: number) => fmt(v, td);
  const pad = { l: Math.max(...[y0, y1].map(v => textWidth(tickText(v), size))) + 8, r: 10, t: 8 + (events.length ? hh + 4 : 0), b: size * 2.4 };
  if (kind === "timeline" || (categorical && (() => { const n = series[0].points.length, band = (width - pad.l - pad.r) / n; return series[0].points.some(p => textWidth(p.label || "", size) > band - 3); })())) pad.b = size * 3.6;
  const plot = { left: pad.l, right: width - pad.r, top: pad.t, bottom: height - pad.b };
  const sy = (y: number) => plot.bottom - (y - y0) / (y1 - y0 || 1) * (plot.bottom - plot.top);
  const yTicks: ChartLayout["yTicks"] = [];
  for (let v = y0; v <= y1 + yStep / 1e6; v += yStep) { const r = Math.round(v * 1e6) / 1e6; yTicks.push({ v: r, at: sy(r), text: tickText(r) }); }

  let xTicks: ChartLayout["xTicks"] = [], placedSeries: ChartLayout["series"] = [], bars: ChartLayout["bars"] = [], bands: Box[] = [], stems: Seg[] = [];
  let sxDate: ((x: number) => number) | null = null;
  const pointText: { cx: number; cy: number; text: string }[] = [];
  if (categorical) {
    const cats = series[0].points.map(p => p.label || ""), band = (plot.right - plot.left) / cats.length, at = (label?: string) => plot.left + band * (Math.max(0, cats.indexOf(label || "")) + 0.5);
    xTicks = stagger(cats.map(c => ({ at: at(c), text: c })), size);
    if (kind === "bar") {
      const w = Math.min(band * 0.62, 46);
      bars = series[0].points.map(p => { const cx = at(p.label), top = sy(Math.max(0, p.y)), bottom = sy(Math.min(0, p.y));
        return { x: cx - w / 2, y: top, w, h: Math.max(0.5, bottom - top), value: p.y, label: p.label || "", highlight: !!p.highlight, negative: p.y < 0 }; });
    } else {
      // Expected range (low-high) as a tinted band, the central value as a joined marker.
      const bw = Math.min(band * 0.4, size * 2.4);
      bands = series[0].points.map(p => { const cx = at(p.label), top = sy(p.high as number), bottom = sy(p.low as number); return { x: cx - bw / 2, y: top, w: bw, h: Math.max(0.5, bottom - top) }; });
      placedSeries = series.map(s => ({ name: s.name, connect: true, markers: true, points: s.points.map(p => ({ ...p, cx: at(p.label), cy: sy(p.y) })) }));
    }
  } else {
    const toX = (p: DataPoint) => dated ? Date.parse(String(p.x)) : Number(p.x);
    const xs = [...series.flatMap(s => s.points.map(toX)), ...events.map(e => Date.parse(e.date))];
    let lo = Math.min(...xs), hi = Math.max(...xs);
    if (kind === "timeline") { const m = (hi - lo || 86400000 * 30) * 0.05; lo -= m; hi += m; }
    const st = niceStep(hi - lo || 1);
    const x0 = kind === "curve" ? Math.floor(lo / st) * st : lo, x1 = kind === "curve" ? (Math.ceil(hi / st) * st || x0 + st) : (hi > lo ? hi : lo + 1);
    const sx = (x: number) => plot.left + (x - x0) / (x1 - x0 || 1) * (plot.right - plot.left);
    if (kind === "curve") { for (let v = x0; v <= x1 + st / 1e6; v += st) xTicks.push({ at: sx(v), text: fixed(v, st < 1 ? 1 : 0) }); }
    else { xTicks = monthTicks(x0, x1, sx); sxDate = sx; }
    placedSeries = series.map(s => ({ name: s.name, connect: kind !== "timeline", markers: kind !== "line" || s.points.length <= 24, points: [...s.points].sort((a, b) => toX(a) - toX(b)).map(p => ({ ...p, cx: sx(toX(p)), cy: sy(p.y) })) }));
    if (kind === "timeline") {
      stems = placedSeries.flatMap(s => s.points.map(p => ({ x1: p.cx, y1: plot.bottom, x2: p.cx, y2: p.cy })));
      // The axis names each maturity.
      xTicks = stagger(placedSeries[0].points.filter(p => p.label).map(p => ({ at: p.cx, text: p.label as string })), size);
    }
  }
  // What gets a value label: every point of a curve, a timeline and a range chart; the last value
  // of a dated line plus any labelled point and the requested max/min.
  const ann = new Set(kind === "line" ? chart.annotate || [] : []);
  placedSeries.forEach(s => {
    const iMax = s.points.reduce((m, p, i) => p.y > s.points[m].y ? i : m, 0), iMin = s.points.reduce((m, p, i) => p.y < s.points[m].y ? i : m, 0);
    s.points.forEach((p, i) => {
      if (kind === "timeline") pointText.push({ cx: p.cx, cy: p.cy, text: fmt(p.y, vd) });
      else if (kind === "curve") pointText.push({ cx: p.cx, cy: p.cy, text: p.label ? `${p.label} (${fmt(p.y, vd)})` : fmt(p.y, vd) });
      else if (kind === "range") return;
      else if (p.label || i === s.points.length - 1) pointText.push({ cx: p.cx, cy: p.cy, text: p.label ? `${p.label} ${fmt(p.y, vd)}` : fmt(p.y, vd) });
      else if (ann.has("max") && i === iMax) pointText.push({ cx: p.cx, cy: p.cy, text: `máx. ${fmt(p.y, vd)}` });
      else if (ann.has("min") && i === iMin) pointText.push({ cx: p.cx, cy: p.cy, text: `mín. ${fmt(p.y, vd)}` });
    });
  });
  const seriesBoxes = [...placedSeries.filter(x => x.connect).flatMap(x => segmentBoxes(x.points)), ...placedSeries.flatMap(x => x.points.map(p => ({ x: p.cx - 3, y: p.cy - 3, w: 6, h: 6 })))];
  const stemBoxes = stems.flatMap(l => segmentBoxes([{ cx: l.x1, cy: l.y1 }, { cx: l.x2, cy: l.y2 }]));
  const barBoxes = [...bars.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h })), ...bands];
  // Event markers (elections, auctions): vertical dashed line, label above the plot.
  const eventMarks = sxDate ? events.map(e => { const x = sxDate!(Date.parse(e.date)), w = textWidth(e.label, size), left = Math.min(Math.max(x - w / 2, plot.left), plot.right - w), y = plot.top - 4;
    return { text: e.label, line: { x1: x, y1: plot.top - 1, x2: x, y2: plot.bottom }, label: { text: e.label, x: left, y, anchor: "start" as const, box: { x: left, y: y - size, w, h: hh } } }; }) : [];
  const eventBoxes = eventMarks.map(e => ({ x: e.line.x1 - 1.5, y: plot.top, w: 3, h: plot.bottom - plot.top }));
  // Reference labels try the right end, then the left end, above and below the line, and keep
  // the spot that clears the drawn series.
  const xsDrawn = [...placedSeries.flatMap(x => x.points.map(p => p.cx)), ...bars.map(b => b.x + b.w)];
  const lastX = xsDrawn.length ? Math.max(...xsDrawn) : null;
  const references = refs.map(r => {
    const y = sy(r.value), text = `${r.label} · ${fmt(r.value, td)}`, w = textWidth(text, size);
    const spots: PlacedLabel[] = [
      { text, x: plot.right - 2, y: y - 3, anchor: "end", box: { x: plot.right - 2 - w, y: y - 3 - size, w, h: hh } },
      { text, x: plot.right - 2, y: y + size + 2, anchor: "end", box: { x: plot.right - 2 - w, y: y + 2, w, h: hh } },
      { text, x: plot.left + 4, y: y - 3, anchor: "start", box: { x: plot.left + 4, y: y - 3 - size, w, h: hh } },
      { text, x: plot.left + 4, y: y + size + 2, anchor: "start", box: { x: plot.left + 4, y: y + 2, w, h: hh } },
      ...(lastX !== null ? [{ text, x: lastX + 6, y: y - 3, anchor: "start" as const, box: { x: lastX + 6, y: y - 3 - size, w, h: hh } }] : []),
    ];
    const obstacles = [...seriesBoxes, ...barBoxes, ...stemBoxes, ...eventBoxes];
    // A label never leaves the plot, on any side (one past the last bar was cut at the edge).
    const out = (b: Box) => b.y < plot.top - 1 || b.y + b.h > plot.bottom || b.x < plot.left - 1 || b.x + b.w > plot.right + 1 ? 1e6 : 0, k = (c: PlacedLabel) => cost(c.box, obstacles) + out(c.box);
    const label = spots.reduce((best, c) => k(c) < k(best) ? c : best, spots[0]);
    // No clean spot (a line across bars): the value moves to the legend instead of covering data.
    return { y, value: r.value, text, line: { x1: plot.left, y1: y, x2: plot.right, y2: y }, label, show: k(label) === 0 };
  });
  let labels: PlacedLabel[];
  // A negative bar's value goes just above the zero line: under the bar it ran into the category
  // labels ("-1.800" over "Préstamo de bancos", 15/12).
  if (kind === "bar") labels = bars.map(b => { const text = fixed(b.value, vd) + unit, w = textWidth(text, size), y = b.y - 3; return { text, x: b.x + b.w / 2, y, anchor: "middle" as const, box: { x: b.x + b.w / 2 - w / 2, y: y - size, w, h: size } }; });
  else if (kind === "range") {
    // Each value tries: right of its band, left of it, above the band, below it; keeps the first
    // spot clear of the joining lines, the bands and the labels already placed.
    const placed: PlacedLabel[] = [], segs = placedSeries.flatMap(x => segmentBoxes(x.points));
    placedSeries.forEach((ser, si) => ser.points.forEach((p, i) => {
      const text = fmt(p.y, vd), w = textWidth(text, size), band = bands[series[0].points.findIndex(q => q.label === p.label)] || bands[i], half = band.w / 2, y = p.cy + size * 0.36;
      const spots: PlacedLabel[] = [
        { text, x: p.cx + half + 3, y, anchor: "start", box: { x: p.cx + half + 3, y: y - size, w, h: hh } },
        { text, x: p.cx - half - 3, y, anchor: "end", box: { x: p.cx - half - 3 - w, y: y - size, w, h: hh } },
        { text, x: p.cx, y: band.y - 3, anchor: "middle", box: { x: p.cx - w / 2, y: band.y - 3 - size, w, h: hh } },
        { text, x: p.cx, y: band.y + band.h + size + 1, anchor: "middle", box: { x: p.cx - w / 2, y: band.y + band.h + 1, w, h: hh } },
      ];
      if (si > 0) spots.unshift(spots.splice(1, 1)[0]);
      const obstacles = [...segs, ...bands, ...placed.map(l => l.box), ...references.map(r => r.label.box)];
      const inside = (c: Box) => c.x >= plot.left && c.x + c.w <= plot.right + 2 && c.y >= plot.top - 2 && c.y + c.h <= plot.bottom ? 0 : 1e6;
      let best = spots[0], bestCost = Infinity;
      for (const c of spots) { const k = cost(c.box, obstacles) + inside(c.box); if (k === 0) { best = c; break; } if (k < bestCost) { best = c; bestCost = k; } }
      placed.push(best);
    }));
    labels = placed;
  }
  else labels = placeLabels(pointText, plot, size, [
    ...references.flatMap(r => [r.label.box, { x: plot.left, y: r.y - 1.5, w: plot.right - plot.left, h: 3 }]),
    ...placedSeries.filter(x => x.connect).flatMap(x => segmentBoxes(x.points)), ...stemBoxes, ...eventBoxes,
  ]);
  const base = kind === "bar" ? sy(0) : plot.bottom;
  return { kind, plot, grid: yTicks.map(t => ({ x1: plot.left, y1: t.at, x2: plot.right, y2: t.at })), axis: { x1: plot.left, y1: base, x2: plot.right, y2: base },
    yTicks, xTicks, series: placedSeries, bars, bands, stems, zero: kind === "bar" ? sy(0) : null, references, events: eventMarks, labels };
}
