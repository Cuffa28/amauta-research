import type { MacroSeries } from "./research-briefing";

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

// Geometry for Amauta-drawn curves (tenor on x, yield on y). Shared by web and PDF so both
// show the same scale. Ticks are round numbers; axes start at the data, not at zero, because
// a yield curve's information is in its slope and dispersion.
export function niceStep(span: number, target = 5) {
  if (!(span > 0)) return 1;
  const raw = span / target, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
export function curveLayout(series: { points: { x: number; y: number; label?: string }[] }[], width: number, height: number, pad = { l: 34, r: 12, t: 10, b: 24 }) {
  const all = series.flatMap(s => s.points);
  if (!all.length) return null;
  const xs = all.map(p => p.x), ys = all.map(p => p.y);
  const xStep = niceStep(Math.max(...xs) - Math.min(...xs) || 1), yStep = niceStep(Math.max(...ys) - Math.min(...ys) || 1);
  const x0 = Math.floor(Math.min(...xs) / xStep) * xStep, x1 = Math.ceil(Math.max(...xs) / xStep) * xStep || x0 + xStep;
  const y0 = Math.floor(Math.min(...ys) / yStep) * yStep, y1 = Math.ceil(Math.max(...ys) / yStep) * yStep || y0 + yStep;
  const sx = (x: number) => pad.l + (x - x0) / (x1 - x0 || 1) * (width - pad.l - pad.r);
  const sy = (y: number) => height - pad.b - (y - y0) / (y1 - y0 || 1) * (height - pad.t - pad.b);
  const ticks = (a: number, b: number, step: number) => { const t: number[] = []; for (let v = a; v <= b + step / 1e6; v += step) t.push(Math.round(v * 1e6) / 1e6); return t; };
  return {
    xTicks: ticks(x0, x1, xStep).map(v => ({ v, at: sx(v) })),
    yTicks: ticks(y0, y1, yStep).map(v => ({ v, at: sy(v) })),
    series: series.map(s => [...s.points].sort((a, b) => a.x - b.x).map(p => ({ ...p, cx: sx(p.x), cy: sy(p.y) }))),
    plot: { left: pad.l, right: width - pad.r, top: pad.t, bottom: height - pad.b },
  };
}
