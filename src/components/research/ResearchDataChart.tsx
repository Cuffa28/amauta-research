import { dataChartLayout, dataChartHeight, chartKind } from "@/lib/research-chart";
import type { ResearchChart } from "@/lib/research-briefing";

// Web twin of the PDF chart: same geometry and label positions, Amauta palette.
const SERIES = ["#621044", "#231F20", "#8C6A7E", "#B8A9B0"];
const INK = "#231F20", MUTED = "#756D71", GRID = "#E6E0E3", REF = "#F3CF11", BAND = "#EADDE4";
const LABEL = 11;

export default function ResearchDataChart({ chart }: { chart: ResearchChart }) {
  const kind = chartKind(chart), width = 640, height = dataChartHeight(chart, width, LABEL);
  const layout = dataChartLayout(chart, width, height, LABEL);
  if (!layout) return null;
  const legend = [
    ...(kind === "bar" || kind === "hbar" ? [] : (chart.series || []).map((s, i) => ({ name: s.name, color: SERIES[i % 4], style: kind === "timeline" ? "stem" : "line" }))),
    ...(kind === "range" ? [{ name: chart.rangeLabel || "Rango esperado", color: SERIES[0], style: "band" }] : []),
    ...(chart.references || []).map(r => ({ name: r.label, color: REF, style: "dashed" })),
  ];
  return <div style={{ background: "#FAF8F9", border: "1px solid #EAE5E7", padding: "12px 14px", color: INK }}>
    {legend.length > 0 && <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 14, fontSize: 12, color: MUTED, marginBottom: 4 }}>
      {legend.map((l, i) => <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><svg width="18" height="10" aria-hidden="true">
        {l.style === "band" ? <rect x="5" y="1" width="8" height="8" fill={BAND} stroke={l.color} strokeDasharray="2 1.5" />
          : l.style === "stem" ? <><line x1="9" x2="9" y1="10" y2="4" stroke={l.color} strokeWidth={1.4} /><circle cx="9" cy="4" r="3" fill={l.color} /></>
          : <line x1="0" x2="18" y1="5" y2="5" stroke={l.color} strokeWidth={2} strokeDasharray={l.style === "dashed" ? "4 3" : undefined} />}
      </svg>{l.name}</span>)}
    </div>}
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={chart.title} style={{ width: "100%", height: "auto", display: "block" }}>
      {layout.grid.map((g, i) => <line key={`g${i}`} {...g} stroke={GRID} />)}
      {layout.yTicks.map((y, i) => <text key={`y${i}`} x={layout.plot.left - 6} y={y.at + 4} textAnchor="end" fontSize={10.5} fill={kind === "hbar" ? INK : MUTED}>{y.text}</text>)}
      {layout.xTicks.map((x, i) => <text key={`x${i}`} x={x.at} y={layout.plot.bottom + 16 + (x.dy || 0)} textAnchor="middle" fontSize={10.5} fill={MUTED}>{x.text}</text>)}
      {layout.events.map((e, i) => <g key={`e${i}`}><line {...e.line} stroke={MUTED} strokeWidth={1.2} strokeDasharray="3 3" /><text x={e.label.x} y={e.label.y} textAnchor={e.label.anchor} fontSize={LABEL} fontWeight={700} fill={MUTED}>{e.text}</text></g>)}
      {layout.bands.map((b, i) => <rect key={`d${i}`} x={b.x} y={b.y} width={b.w} height={b.h} fill={BAND} stroke={SERIES[0]} strokeWidth={0.8} strokeDasharray="3 2" />)}
      {layout.bars.map((b, i) => <rect key={`b${i}`} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.highlight ? REF : SERIES[0]} />)}
      <line {...layout.axis} stroke={INK} />
      {layout.references.map((r, i) => <g key={`r${i}`}><line {...r.line} stroke={REF} strokeWidth={2} strokeDasharray="6 4" /><text x={r.label.x} y={r.label.y} textAnchor={r.label.anchor} fontSize={LABEL} fontWeight={700} fill={INK}>{r.text}</text></g>)}
      {layout.stems.map((st, i) => <line key={`t${i}`} {...st} stroke={SERIES[0]} strokeWidth={1.5} />)}
      {layout.series.map((s, i) => <g key={`s${i}`}>
        {s.connect && s.points.length > 1 && <polyline points={s.points.map(p => `${p.cx},${p.cy}`).join(" ")} fill="none" stroke={SERIES[i % 4]} strokeWidth={2.2} />}
        {s.markers && s.points.map((p, j) => <circle key={j} cx={p.cx} cy={p.cy} r={4} fill={SERIES[i % 4]} stroke="#FFFFFF" strokeWidth={1.2} />)}
        <title>{s.name}</title>
      </g>)}
      {layout.labels.map((l, i) => <text key={`l${i}`} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={LABEL} fill={l.inverse ? "#FFFFFF" : INK}>{l.text}</text>)}
    </svg>
    {chart.xLabel && <div style={{ textAlign: "right", fontSize: 11, color: MUTED }}>{chart.xLabel}</div>}
  </div>;
}
