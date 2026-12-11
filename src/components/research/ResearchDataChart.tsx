import { dataChartLayout } from "@/lib/research-chart";
import type { ResearchChart } from "@/lib/research-briefing";

// Web twin of the PDF chart: same geometry and label positions, Amauta palette.
const SERIES = ["#621044", "#231F20", "#8C6A7E", "#B8A9B0"];
const INK = "#231F20", MUTED = "#756D71", GRID = "#E6E0E3", REF = "#F3CF11";
const LABEL = 11;

export default function ResearchDataChart({ chart }: { chart: ResearchChart }) {
  const width = 640, height = Math.round(width * (chart.kind === "bar" ? 0.36 : 0.42));
  const layout = dataChartLayout(chart, width, height, LABEL);
  if (!layout) return null;
  const legend = [
    ...(chart.kind === "bar" ? [] : (chart.series || []).map((s, i) => ({ name: s.name, line: SERIES[i % 4], dashed: false }))),
    ...(chart.references || []).map(r => ({ name: r.label, line: REF, dashed: true })),
  ];
  return <div style={{ background: "#FAF8F9", border: "1px solid #EAE5E7", padding: "12px 14px", color: INK }}>
    {legend.length > 0 && <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 14, fontSize: 12, color: MUTED, marginBottom: 4 }}>
      {legend.map((l, i) => <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><svg width="18" height="8" aria-hidden="true"><line x1="0" x2="18" y1="4" y2="4" stroke={l.line} strokeWidth={2} strokeDasharray={l.dashed ? "4 3" : undefined} /></svg>{l.name}</span>)}
    </div>}
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={chart.title} style={{ width: "100%", height: "auto", display: "block" }}>
      {layout.yTicks.map(y => <g key={y.text}><line x1={layout.plot.left} x2={layout.plot.right} y1={y.at} y2={y.at} stroke={GRID} /><text x={layout.plot.left - 6} y={y.at + 4} textAnchor="end" fontSize={10.5} fill={MUTED}>{y.text}</text></g>)}
      <line x1={layout.plot.left} x2={layout.plot.right} y1={layout.zero ?? layout.plot.bottom} y2={layout.zero ?? layout.plot.bottom} stroke={INK} />
      {layout.xTicks.map((x, i) => <text key={i} x={x.at} y={layout.plot.bottom + 16} textAnchor="middle" fontSize={10.5} fill={MUTED}>{x.text}</text>)}
      {layout.references.map((r, i) => <g key={`r${i}`}><line x1={layout.plot.left} x2={layout.plot.right} y1={r.y} y2={r.y} stroke={REF} strokeWidth={2} strokeDasharray="6 4" /><text x={r.label.x} y={r.label.y} textAnchor={r.label.anchor} fontSize={LABEL} fontWeight={700} fill={INK}>{r.text}</text></g>)}
      {layout.bars.map((b, i) => <rect key={`b${i}`} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.highlight ? REF : SERIES[0]} stroke={b.highlight ? INK : "none"} />)}
      {layout.series.map((s, i) => <g key={`s${i}`}>
        {s.points.length > 1 && <polyline points={s.points.map(p => `${p.cx},${p.cy}`).join(" ")} fill="none" stroke={SERIES[i % 4]} strokeWidth={2.2} />}
        {(layout.kind === "curve" || s.points.length <= 24) && s.points.map((p, j) => <circle key={j} cx={p.cx} cy={p.cy} r={4} fill={SERIES[i % 4]} stroke="#FFFFFF" strokeWidth={1.2} />)}
        <title>{s.name}</title>
      </g>)}
      {layout.labels.map((l, i) => <text key={`l${i}`} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={LABEL} fill={INK}>{l.text}</text>)}
    </svg>
    {chart.xLabel && <div style={{ textAlign: "right", fontSize: 11, color: MUTED }}>{chart.xLabel}</div>}
  </div>;
}
