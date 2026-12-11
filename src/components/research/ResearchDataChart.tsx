import { curveLayout } from "@/lib/research-chart";
import type { ResearchChart } from "@/lib/research-briefing";

const COLORS = [{ fill: "#621044", stroke: "#621044" }, { fill: "#F3CF11", stroke: "#231F20" }, { fill: "currentColor", stroke: "currentColor" }, { fill: "transparent", stroke: "#621044" }];
const pct = (v: number) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(v) + "%";

// Web twin of the PDF curve: same geometry, Amauta palette, readable labels.
export default function ResearchDataChart({ chart }: { chart: ResearchChart }) {
  const width = 640, height = 320, layout = curveLayout(chart.series || [], width, height, { l: 44, r: 16, t: 12, b: 30 });
  if (!layout) return null;
  return <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={chart.title} style={{ width: "100%", height: "auto", color: "#231F20" }}>
    {layout.yTicks.map(t => <g key={`y${t.v}`}><line x1={layout.plot.left} x2={layout.plot.right} y1={t.at} y2={t.at} stroke="#EAE5E7" /><text x={layout.plot.left - 6} y={t.at + 4} textAnchor="end" fontSize={11} fill="#756D71">{pct(t.v)}</text></g>)}
    {layout.xTicks.map(t => <text key={`x${t.v}`} x={t.at} y={layout.plot.bottom + 16} textAnchor="middle" fontSize={11} fill="#756D71">{new Intl.NumberFormat("es-AR").format(t.v)}</text>)}
    <line x1={layout.plot.left} x2={layout.plot.right} y1={layout.plot.bottom} y2={layout.plot.bottom} stroke="currentColor" />
    {layout.series.map((pts, i) => <g key={i}>
      {pts.length > 1 && <polyline points={pts.map(p => `${p.cx},${p.cy}`).join(" ")} fill="none" stroke={COLORS[i % 4].stroke} strokeOpacity={0.45} />}
      {pts.map((p, j) => <g key={j}><circle cx={p.cx} cy={p.cy} r={4.5} fill={COLORS[i % 4].fill} stroke={COLORS[i % 4].stroke} />{p.label && <text x={p.cx + 6} y={p.cy - 6} fontSize={11} fill="currentColor">{p.label}</text>}</g>)}
      <title>{chart.series?.[i]?.name}</title>
    </g>)}
    {chart.xLabel && <text x={layout.plot.right} y={height - 2} textAnchor="end" fontSize={10} fill="#756D71">{chart.xLabel}</text>}
  </svg>;
}
