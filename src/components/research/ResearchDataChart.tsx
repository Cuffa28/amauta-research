import { dataChartLayout, dataChartHeight, chartKind, referenceLegend } from "@/lib/research-chart";
import type { ResearchChart } from "@/lib/research-briefing";

// Web twin of the PDF chart: same geometry and label positions, Amauta palette.
const SERIES = ["#621044", "#231F20", "#8C6A7E", "#B8A9B0"];
const INK = "#231F20", MUTED = "#756D71", GRID = "#E6E0E3", REF = "#F3CF11", BAND = "#EADDE4", ZONE = "#FCEB8F";
const TONES = ["#621044", "#231F20", "#B8A9B0", "#8C6A7E"];
const LABEL = 11;

function TableView({ chart }: { chart: ResearchChart }) {
  const t = chart.table!, hl = new Set(t.highlight || []);
  return <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
    <thead><tr>{t.columns.map((c, i) => <th key={i} style={{ textAlign: t.align?.[i] || (i === 0 ? "left" : "right"), color: "#621044", fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", borderBottom: "1.5px solid #621044", padding: "4px 6px" }}>{c}</th>)}</tr></thead>
    <tbody>{t.rows.map((r, j) => <tr key={j} style={{ background: hl.has(j) ? "#FFF6C7" : undefined }}>{r.map((c, i) => <td key={i} style={{ textAlign: t.align?.[i] || (i === 0 ? "left" : "right"), fontWeight: i === 0 || hl.has(j) ? 700 : 400, borderBottom: "1px solid #E6E0E3", padding: "5px 6px" }}>{c}</td>)}</tr>)}</tbody>
  </table></div>;
}
function FlowView({ chart }: { chart: ResearchChart }) {
  const steps = chart.steps!;
  return <ol style={{ display: "flex", flexWrap: "wrap", gap: 10, listStyle: "none", margin: 0, padding: 0 }}>{steps.map((x, i) => <li key={i} style={{ flex: "1 1 120px", background: "#fff", borderTop: `3px solid ${i === steps.length - 1 ? REF : SERIES[0]}`, padding: "8px 10px", position: "relative" }}>
    <strong style={{ display: "block", fontSize: 13 }}>{x.title}</strong>{x.text && <span style={{ fontSize: 12, color: MUTED }}>{x.text}</span>}
  </li>)}</ol>;
}

export default function ResearchDataChart({ chart }: { chart: ResearchChart }) {
  if (chart.kind === "table" || chart.kind === "flow") return <div style={{ background: "#FAF8F9", border: "1px solid #EAE5E7", padding: "12px 14px", color: INK }}>{chart.kind === "table" ? <TableView chart={chart}/> : <FlowView chart={chart}/>}</div>;
  const kind = chartKind(chart), width = 640, height = dataChartHeight(chart, width, LABEL);
  const layout = dataChartLayout(chart, width, height, LABEL);
  if (!layout) return null;
  const legend = [
    ...(kind === "stacked" ? (chart.series || []).map((s, i) => ({ name: s.name, color: TONES[i % 4], style: "square" })) : []),
    ...(kind === "compare" ? (chart.series || []).map((s, i) => ({ name: s.name, color: SERIES[i % 4], style: "dot" })) : []),
    ...(chart.zone ? [{ name: chart.zone.label, color: ZONE, style: "zone" }] : []),
    ...(["bar", "hbar", "stacked", "compare", "scale", "waterfall", "span"].includes(kind) ? [] : (chart.series || []).map((s, i) => ({ name: s.name, color: SERIES[i % 4], style: kind === "timeline" ? "stem" : "line" }))),
    ...(kind === "range" ? [{ name: chart.rangeLabel || "Rango esperado", color: SERIES[0], style: "band" }] : []),
    ...(chart.references || []).map((r, i) => ({ name: referenceLegend(chart, r, layout?.references[i]?.show !== false), color: REF, style: "dashed" })),
  ];
  return <div style={{ background: "#FAF8F9", border: "1px solid #EAE5E7", padding: "12px 14px", color: INK }}>
    {legend.length > 0 && <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 14, fontSize: 12, color: MUTED, marginBottom: 4 }}>
      {legend.map((l, i) => <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><svg width="18" height="10" aria-hidden="true">
        {l.style === "square" ? <rect x="5" y="1" width="8" height="8" fill={l.color} /> : l.style === "dot" ? <circle cx="9" cy="5" r="4" fill={l.color} /> : l.style === "zone" ? <rect x="0" y="2" width="18" height="6" fill={l.color} /> : l.style === "band" ? <rect x="5" y="1" width="8" height="8" fill={BAND} stroke={l.color} strokeDasharray="2 1.5" />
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
      {(layout.zones || []).map((z, i) => <rect key={`z${i}`} x={z.x} y={z.y} width={z.w} height={z.h} fill={ZONE} />)}
      {layout.bars.map((b, i) => <rect key={`b${i}`} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.highlight ? REF : b.tone !== undefined ? TONES[b.tone] : SERIES[0]} />)}
      <line {...layout.axis} stroke={kind === "scale" ? "#D9D2D5" : INK} strokeWidth={kind === "scale" ? 5 : 1} />
      {layout.references.map((r, i) => <g key={`r${i}`}><line {...r.line} stroke={REF} strokeWidth={2} strokeDasharray="6 4" />{r.show && <text x={r.label.x} y={r.label.y} textAnchor={r.label.anchor} fontSize={LABEL} fontWeight={700} fill={INK}>{r.text}</text>}</g>)}
      {layout.stems.map((st, i) => <line key={`t${i}`} {...st} stroke={kind === "waterfall" ? MUTED : kind === "compare" ? "#B8A9B0" : SERIES[0]} strokeWidth={kind === "compare" ? 3 : kind === "waterfall" ? 1 : 1.5} strokeDasharray={kind === "waterfall" ? "3 2" : undefined} />)}
      {layout.series.map((s, i) => <g key={`s${i}`}>
        {s.connect && s.points.length > 1 && <polyline points={s.points.map(p => `${p.cx},${p.cy}`).join(" ")} fill="none" stroke={SERIES[i % 4]} strokeWidth={2.2} />}
        {s.markers && s.points.map((p, j) => kind === "scale" && p.highlight
          ? <path key={j} d={`M${p.cx - 7},${p.cy} L${p.cx},${p.cy - 7} L${p.cx + 7},${p.cy} L${p.cx},${p.cy + 7}Z`} fill={INK} />
          : <circle key={j} cx={p.cx} cy={p.cy} r={kind === "scale" ? 5 : 4} fill={kind === "scale" ? "#FFFFFF" : SERIES[i % 4]} stroke={kind === "scale" ? MUTED : "#FFFFFF"} strokeWidth={kind === "scale" ? 1.6 : 1.2} />)}
        <title>{s.name}</title>
      </g>)}
      {layout.labels.map((l, i) => <text key={`l${i}`} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={LABEL} fill={l.inverse ? "#FFFFFF" : INK}>{l.text}</text>)}
    </svg>
    {chart.xLabel && <div style={{ textAlign: "right", fontSize: 11, color: MUTED }}>{chart.xLabel}</div>}
  </div>;
}
