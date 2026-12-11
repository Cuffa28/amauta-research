import type { MacroSeries, ResearchChart, DataPoint } from "./research-briefing";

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
export type PlacedLabel = { text: string; x: number; y: number; anchor: "start" | "middle" | "end"; box: Box };
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const area = (a: Box, b: Box) => overlap(a, b) ? (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * (Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)) : 0;
// Approximate advance of Fira Sans at this size; enough to keep labels apart.
export const textWidth = (text: string, size: number) => text.length * size * 0.53;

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

export type ChartLayout = {
  kind: "curve" | "line" | "bar";
  plot: { left: number; right: number; top: number; bottom: number };
  yTicks: { v: number; at: number; text: string }[];
  xTicks: { at: number; text: string }[];
  series: { name: string; points: (DataPoint & { cx: number; cy: number })[] }[];
  bars: { x: number; y: number; w: number; h: number; value: number; label: string; highlight: boolean; negative: boolean }[];
  zero: number | null;
  references: { y: number; value: number; text: string; label: PlacedLabel }[];
  labels: PlacedLabel[];
};

// `size` is the label font size in the drawing's units (PDF points or SVG px).
export function dataChartLayout(chart: ResearchChart, width: number, height: number, size: number): ChartLayout | null {
  const kind = chart.kind === "line" || chart.kind === "bar" ? chart.kind : "curve";
  const series = (chart.series || []).filter(s => s.points?.length);
  if (!series.length) return null;
  const unit = chart.unit ?? "%", vd = chart.decimals ?? (kind === "curve" ? 2 : 1), fmt = (v: number, d: number) => fixed(v, d) + unit;
  const refs = chart.references || [];
  const ys = [...series.flatMap(s => s.points.map(p => p.y)), ...refs.map(r => r.value), ...(kind === "bar" ? [0] : [])];
  const yStep = niceStep(Math.max(...ys) - Math.min(...ys) || 1);
  const y0 = Math.floor(Math.min(...ys) / yStep) * yStep, y1 = Math.ceil(Math.max(...ys) / yStep) * yStep + (kind === "bar" ? yStep * 0.3 : 0) || y0 + yStep;
  const td = yStep >= 1 ? 1 : Math.max(1, Math.ceil(-Math.log10(yStep) - 1e-9));
  const tickText = (v: number) => fmt(v, td);
  const pad = { l: Math.max(...[y0, y1].map(v => textWidth(tickText(v), size))) + 8, r: 10, t: 8, b: size * 2.4 };
  const plot = { left: pad.l, right: width - pad.r, top: pad.t, bottom: height - pad.b };
  const sy = (y: number) => plot.bottom - (y - y0) / (y1 - y0 || 1) * (plot.bottom - plot.top);
  const yTicks: ChartLayout["yTicks"] = [];
  for (let v = y0; v <= y1 + yStep / 1e6; v += yStep) { const r = Math.round(v * 1e6) / 1e6; yTicks.push({ v: r, at: sy(r), text: tickText(r) }); }

  let xTicks: ChartLayout["xTicks"] = [], placedSeries: ChartLayout["series"] = [], bars: ChartLayout["bars"] = [];
  const pointText: { cx: number; cy: number; text: string }[] = [];
  if (kind === "bar") {
    const pts = series[0].points, band = (plot.right - plot.left) / pts.length, w = Math.min(band * 0.62, 46);
    bars = pts.map((p, i) => { const cx = plot.left + band * (i + 0.5), top = sy(Math.max(0, p.y)), bottom = sy(Math.min(0, p.y));
      return { x: cx - w / 2, y: top, w, h: Math.max(0.5, bottom - top), value: p.y, label: p.label || "", highlight: !!p.highlight, negative: p.y < 0 }; });
    xTicks = bars.map(b => ({ at: b.x + b.w / 2, text: b.label }));
  } else {
    const toX = (p: DataPoint) => kind === "line" ? Date.parse(String(p.x)) : Number(p.x);
    const xs = series.flatMap(s => s.points.map(toX));
    const lo = Math.min(...xs), hi = Math.max(...xs), st = niceStep(hi - lo || 1);
    const x0 = kind === "curve" ? Math.floor(lo / st) * st : lo, x1 = kind === "curve" ? (Math.ceil(hi / st) * st || x0 + st) : (hi > lo ? hi : lo + 1);
    const sx = (x: number) => plot.left + (x - x0) / (x1 - x0 || 1) * (plot.right - plot.left);
    if (kind === "curve") { for (let v = x0; v <= x1 + st / 1e6; v += st) xTicks.push({ at: sx(v), text: fixed(v, st < 1 ? 1 : 0) }); }
    else { // about five month ticks, ending on the last observation's month
      const a = new Date(x0), b = new Date(x1), months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(), every = Math.max(1, Math.ceil(months / 5));
      for (let m = months; m >= 0; m -= every) { const d = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + m, 1)); xTicks.unshift({ at: sx(Math.min(x1, Math.max(x0, d.getTime()))), text: monthLabel(d.toISOString()) }); } }
    placedSeries = series.map(s => ({ name: s.name, points: [...s.points].sort((a, b) => toX(a) - toX(b)).map(p => ({ ...p, cx: sx(toX(p)), cy: sy(p.y) })) }));
    // Curves label every point with its value; dated lines label the last value and any point given a label.
    placedSeries.forEach(s => s.points.forEach((p, i) => {
      if (kind === "curve") pointText.push({ cx: p.cx, cy: p.cy, text: p.label ? `${p.label} (${fmt(p.y, vd)})` : fmt(p.y, vd) });
      else if (p.label || i === s.points.length - 1) pointText.push({ cx: p.cx, cy: p.cy, text: p.label ? `${p.label} ${fmt(p.y, vd)}` : fmt(p.y, vd) });
    }));
  }
  // Reference labels try the right end, then the left end, above and below the line, and keep
  // the spot that clears the drawn series.
  const seriesBoxes = [...placedSeries.flatMap(x => segmentBoxes(x.points)), ...placedSeries.flatMap(x => x.points.map(p => ({ x: p.cx - 3, y: p.cy - 3, w: 6, h: 6 })))];
  const barBoxes = bars.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h }));
  const references = refs.map(r => {
    const y = sy(r.value), text = `${r.label} · ${fmt(r.value, td)}`, w = textWidth(text, size), hh = size * 1.15;
    const spots: PlacedLabel[] = [
      { text, x: plot.right - 2, y: y - 3, anchor: "end", box: { x: plot.right - 2 - w, y: y - 3 - size, w, h: hh } },
      { text, x: plot.right - 2, y: y + size + 2, anchor: "end", box: { x: plot.right - 2 - w, y: y + 2, w, h: hh } },
      { text, x: plot.left + 4, y: y - 3, anchor: "start", box: { x: plot.left + 4, y: y - 3 - size, w, h: hh } },
      { text, x: plot.left + 4, y: y + size + 2, anchor: "start", box: { x: plot.left + 4, y: y + 2, w, h: hh } },
    ];
    const cost = (c: PlacedLabel) => [...seriesBoxes, ...barBoxes].reduce((a, b) => a + area(c.box, b), 0);
    const label = spots.reduce((best, c) => cost(c) < cost(best) ? c : best, spots[0]);
    return { y, value: r.value, text, label };
  });
  const labels = kind === "bar"
    ? bars.map(b => { const text = fixed(b.value, vd) + unit, w = textWidth(text, size), y = b.negative ? b.y + b.h + size + 1 : b.y - 3; return { text, x: b.x + b.w / 2, y, anchor: "middle" as const, box: { x: b.x + b.w / 2 - w / 2, y: y - size, w, h: size } }; })
    : placeLabels(pointText, plot, size, [
        ...references.flatMap(r => [r.label.box, { x: plot.left, y: r.y - 1.5, w: plot.right - plot.left, h: 3 }]),
        ...placedSeries.flatMap(x => segmentBoxes(x.points)),
      ]);
  return { kind, plot, yTicks, xTicks, series: placedSeries, bars, zero: kind === "bar" ? sy(0) : null, references, labels };
}
