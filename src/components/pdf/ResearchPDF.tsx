import React from "react";
import { Document, Page, Text, View, Image, StyleSheet, Svg, Polyline, Circle, Line, Rect, Link, Font } from "@react-pdf/renderer";
import path from "node:path";
import { readFileSync } from "node:fs";
import { dateTimeART, editionDate, getBriefing, getStrategyNote, researchChartGroups, selectedMacro, numberLabel, plotPoints, shortDate, isDataChart, isPublicSource, printableCharts, dataDateLabel, CNV_DISCLAIMER, type ResearchEdition, type ResearchChart, type MacroSeries, type StrategyNote, type BriefCard } from "../../lib/research-briefing";
import { pdfText, pdfParagraph, pdfSections, isAgendaSection } from "../../lib/research-pdf-layout";
import { dataChartLayout, dataChartHeight, chartKind, pairable, referenceLegend } from "../../lib/research-chart";
import { agendaMode, planReading, bodyEnd, PAGE1, PREF } from "../../lib/research-pdf-fit";
export type { ResearchEdition } from "../../lib/research-briefing";

Font.register({ family: "AmautaReport", fonts: [
  { src: path.join(process.cwd(), "public/fonts/amauta-report-regular.woff"), fontWeight: 400 },
  { src: path.join(process.cwd(), "public/fonts/amauta-report-bold.woff"), fontWeight: 700 },
] });
Font.registerHyphenationCallback(word => [word]);

const s = StyleSheet.create({
  page: { paddingTop: 96, paddingHorizontal: 40, paddingBottom: 44, fontFamily: "AmautaReport", fontSize: 10, lineHeight: 1.45, color: "#231F20", backgroundColor: "#FFFFFF" },
  header: { position: "absolute", top: 22, left: 40, right: 40, height: 57, borderBottomWidth: 2, borderBottomColor: "#F3CF11", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  logo: { width:160,height:160*475/1732,objectFit:"contain" },
  headerMeta: { paddingTop: 6, textAlign: "right" },
  label: { fontSize: 7.4, letterSpacing: 1.1, color: "#621044", fontWeight: 700 },
  muted: { fontSize: 7.5, color: "#756D71", lineHeight: 1.4 },
  title: { fontSize: 26, fontWeight: 700, lineHeight: 1.14, marginTop: 7, marginBottom: 17, maxWidth: 490 },
  // The rail is pinned to the first page; the overview flows on its own, so when the opening
  // is long it continues on the next page instead of jumping there whole.
  opening: { position: "relative", marginBottom: 22 },
  rail: { position: "absolute", left: 0, top: 0, width: 121, borderRightWidth: 1, borderRightColor: "#DDD5D9", paddingRight: 16 },
  railLink: { fontSize: 8.5, lineHeight: 1.35, color: "#231F20", textDecoration: "none", borderBottomWidth: 1, borderBottomColor: "#EAE5E7", paddingVertical: 8 },
  railSignature: { marginTop: 19, paddingTop: 10, borderTopWidth: 2, borderTopColor: "#F3CF11" },
  overview: { marginLeft: 143, width: 372 },
  lead: { fontSize: 12.5, lineHeight: 1.4, marginBottom: 10, color: "#231F20" },
  metrics: { flexDirection: "row", flexWrap: "wrap", borderTopWidth: 1, borderTopColor: "#DDD5D9", marginBottom: 12 },
  metric: { width: "50%", paddingTop: 6, paddingBottom: 6, paddingRight: 12, borderBottomWidth: 1, borderBottomColor: "#DDD5D9" },
  metricLabel: { fontSize: 7.5, color: "#756D71" },
  value: { fontSize: 18, fontWeight: 700, lineHeight: 1.15, marginTop: 2, marginBottom: 2 },
  agendaItem: { paddingTop: 5, paddingBottom: 5, borderBottomWidth: 1, borderBottomColor: "#EAE5E7" },
  agendaTitle: { fontSize: 9.5, fontWeight: 700, lineHeight: 1.3, marginBottom: 1 },
  agendaText: { fontSize: 8.5, lineHeight: 1.4, color: "#51494D" },
  sectionHeading: { fontSize: 15, fontWeight: 700, lineHeight: 1.25, marginTop: 12, marginBottom: 11, color: "#231F20" },
  number: { color: "#621044", fontSize: 10, fontWeight: 700 },
  paragraph: { fontSize: 10, lineHeight: 1.45, marginBottom: 8 },
  columns: { flexDirection: "row", gap: 20, alignItems: "flex-start", marginBottom: 3 },
  chartColumn: { width: 247 }, textColumn: { width: 248 },
  figure: { marginTop: 2, marginBottom: 13 },
  figureTitle: { fontSize: 9, fontWeight: 700, lineHeight: 1.35, marginBottom: 7 },
  image: { alignSelf: "center", objectFit: "contain" },
  caption: { fontSize: 7.5, lineHeight: 1.4, color: "#756D71", marginTop: 6 },
  source: { fontSize: 7, color: "#756D71", marginTop: 4, textDecoration: "none" },
  noteStart: { borderTopWidth: 3, borderTopColor: "#621044", paddingTop: 14, marginTop: 19 },
  noteTitle: { fontSize: 23, fontWeight: 700, lineHeight: 1.15, marginTop: 7, marginBottom: 7 },
  noteIntro: { fontSize: 11, lineHeight: 1.45, marginVertical: 9 },
  noteGrid: { flexDirection: "row", flexWrap: "wrap", columnGap: 21 },
  noteSection: { width: 247, borderTopWidth: 1, borderTopColor: "#DDD5D9", paddingTop: 10, marginTop: 13, paddingBottom: 5 },
  noteHeading: { fontSize: 11, fontWeight: 700, lineHeight: 1.3, marginBottom: 7, color: "#621044" },
  noteText: { fontSize: 9.5, lineHeight: 1.45 },
  macro: { width: 247, marginTop: 12, paddingTop: 9, borderTopWidth: 1, borderTopColor: "#DDD5D9" },
  macroValue: { fontSize: 17, fontWeight: 700, marginTop: 4 },
  range: { flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: "#756D71" },
  thesisBox: { marginTop: 0, marginBottom: 12, paddingVertical: 7, paddingHorizontal: 10, borderLeftWidth: 3, borderLeftColor: "#621044", backgroundColor: "#F8F5F6" },
  thesisText: { fontSize: 9.5, lineHeight: 1.38, marginTop: 3 },
  agendaGroup: { fontSize: 7.4, letterSpacing: 1.1, color: "#756D71", fontWeight: 700, marginTop: 7 },
  table: { borderTopWidth: 1, borderTopColor: "#231F20", marginTop: 6, marginBottom: 12 },
  tr: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#EAE5E7", paddingVertical: 4 },
  th: { fontSize: 7.4, fontWeight: 700, color: "#621044", letterSpacing: 0.4 },
  td: { fontSize: 8.6, lineHeight: 1.35, paddingRight: 8 },
  stance: { fontSize: 8.2, fontWeight: 700, paddingVertical: 1, paddingHorizontal: 4, alignSelf: "flex-start" },
  blockTitle: { fontSize: 11, fontWeight: 700, color: "#621044", marginTop: 8, marginBottom: 4 },
  bullet: { flexDirection: "row", marginBottom: 4 },
  bulletDot: { width: 10, fontSize: 9, color: "#621044", fontWeight: 700 },
  disclaimer: { marginTop: 18, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#DDD5D9", fontSize: 6.8, lineHeight: 1.4, color: "#756D71" },
  footer: { position: "absolute", bottom: 21, left: 40, right: 40, borderTopWidth: 1, borderTopColor: "#EAE5E7", paddingTop: 6, height: 18, fontSize: 7, color: "#756D71", flexDirection: "row", justifyContent: "space-between" },
});

function Narrative({ text }: { text: string }) {
  const value = pdfParagraph(text), lead = value.match(/^(.{25,170}?[.!?])\s+([\s\S]*)$/);
  return <Text style={s.paragraph} orphans={3} widows={3}>{lead ? <><Text style={{ fontWeight: 700 }}>{lead[1]}</Text>{" "}{lead[2]}</> : value}</Text>;
}
// Editorial chart: tinted panel, title, legend at top right, Amauta palette. Drawn from data
// with the same geometry as the web (research-chart.ts), so labels and scales match.
const SERIES = ["#621044", "#231F20", "#8C6A7E", "#B8A9B0"];
const INK = "#231F20", MUTED = "#756D71", GRID = "#E6E0E3", REF = "#F3CF11", BAND = "#EADDE4", ZONE = "#FCEB8F";
// Layers of a stack and the parts of a waterfall: bordó, charcoal, mauve, light mauve.
const TONES = ["#621044", "#231F20", "#B8A9B0", "#8C6A7E"];
const LABEL_SIZE = 6.6;
function Legend({ chart, shown = [] }: { chart: ResearchChart; shown?: boolean[] }) {
  const kind = chartKind(chart);
  const items = [
    ...(kind === "stacked" ? (chart.series || []).map((x, i) => ({ name: x.name, swatch: <Svg width={9} height={7}><Rect x={1} y={0.5} width={6} height={6} fill={TONES[i % 4]}/></Svg> })) : []),
    ...(kind === "compare" ? (chart.series || []).map((x, i) => ({ name: x.name, swatch: <Svg width={9} height={7}><Circle cx={4.5} cy={3.5} r={2.6} fill={SERIES[i % 4]}/></Svg> })) : []),
    ...(chart.zone ? [{ name: chart.zone.label, swatch: <Svg width={14} height={7}><Rect x={0} y={1.5} width={14} height={4} fill={ZONE}/></Svg> }] : []),
    ...(["bar", "hbar", "stacked", "compare", "scale", "waterfall", "span"].includes(kind) ? [] : (chart.series || []).map((x, i) => ({ name: x.name, swatch: kind === "timeline"
      ? <Svg width={14} height={7}><Line x1={7} x2={7} y1={7} y2={3} stroke={SERIES[i % 4]} strokeWidth={1}/><Circle cx={7} cy={3} r={2.3} fill={SERIES[i % 4]} stroke="#FFFFFF" strokeWidth={0.6}/></Svg>
      : <Svg width={14} height={7}><Line x1={0} x2={14} y1={3.5} y2={3.5} stroke={SERIES[i % 4]} strokeWidth={1.6}/><Circle cx={7} cy={3.5} r={2.3} fill={SERIES[i % 4]} stroke="#FFFFFF" strokeWidth={0.6}/></Svg> }))),
    ...(kind === "range" ? [{ name: chart.rangeLabel || "Rango esperado", swatch: <Svg width={14} height={7}><Rect x={4} y={0.5} width={6} height={6} fill={BAND} stroke={SERIES[0]} strokeWidth={0.5} strokeDasharray="1.5 1"/></Svg> }] : []),
    ...(chart.references || []).map((r, i) => ({ name: referenceLegend(chart, r, shown[i] !== false), swatch: <Svg width={14} height={7}><Line x1={0} x2={14} y1={3.5} y2={3.5} stroke={REF} strokeWidth={1.4} strokeDasharray="3 2"/></Svg> })),
  ];
  if (!items.length) return null;
  return <View style={{ flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: 8, marginTop: 1, marginBottom: 2 }}>{items.map((it, i) => <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>{it.swatch}<Text style={{ fontSize: 6.8, color: MUTED }}>{pdfText(it.name)}</Text></View>)}</View>;
}
function DataChart({ chart, width, size = LABEL_SIZE }: { chart: ResearchChart; width: number; size?: number }) {
  const LABEL_SIZE = size, height = dataChartHeight(chart, width, size), layout = dataChartLayout(chart, width, height, size);
  if (!layout) return null;
  const t = (size: number, fill: string, anchor: "start" | "middle" | "end" = "start", weight = 400) => ({ fontFamily: "AmautaReport", fontSize: size, fill, textAnchor: anchor, fontWeight: weight });
  return <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    {layout.grid.map((g, i) => <Line key={`g${i}`} x1={g.x1} x2={g.x2} y1={g.y1} y2={g.y2} stroke={GRID} strokeWidth={0.5}/>)}
    {layout.yTicks.map((y, i) => <Text key={`y${i}`} x={layout.plot.left - 5} y={y.at + 2.2} style={t(6.4, layout.kind === "hbar" ? INK : MUTED, "end")}>{pdfText(y.text)}</Text>)}
    {layout.xTicks.map((x, i) => <Text key={`x${i}`} x={x.at} y={layout.plot.bottom + 10 + (x.dy || 0)} style={t(6.4, MUTED, "middle")}>{pdfText(x.text)}</Text>)}
    {layout.events.map((e, i) => <React.Fragment key={`e${i}`}><Line x1={e.line.x1} x2={e.line.x2} y1={e.line.y1} y2={e.line.y2} stroke={MUTED} strokeWidth={0.8} strokeDasharray="2 2"/><Text x={e.label.x} y={e.label.y} style={t(LABEL_SIZE, MUTED, e.label.anchor, 700)}>{pdfText(e.text)}</Text></React.Fragment>)}
    {layout.bands.map((b, i) => <Rect key={`d${i}`} x={b.x} y={b.y} width={b.w} height={b.h} fill={BAND} stroke={SERIES[0]} strokeWidth={0.5} strokeDasharray="2 1.5"/>)}
    {(layout.zones || []).map((z, i) => <Rect key={`z${i}`} x={z.x} y={z.y} width={z.w} height={z.h} fill={ZONE}/>)}
    {layout.bars.map((b, i) => <Rect key={`b${i}`} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.highlight ? REF : b.tone !== undefined ? TONES[b.tone] : SERIES[0]}/>)}
    <Line x1={layout.axis.x1} x2={layout.axis.x2} y1={layout.axis.y1} y2={layout.axis.y2} stroke={layout.kind === "scale" ? "#D9D2D5" : INK} strokeWidth={layout.kind === "scale" ? 3 : 0.7}/>
    {layout.references.map((r, i) => <React.Fragment key={`r${i}`}><Line x1={r.line.x1} x2={r.line.x2} y1={r.line.y1} y2={r.line.y2} stroke={REF} strokeWidth={1.4} strokeDasharray="4 3"/>{r.show && <Text x={r.label.x} y={r.label.y} style={t(LABEL_SIZE, INK, r.label.anchor, 700)}>{pdfText(r.text)}</Text>}</React.Fragment>)}
    {layout.stems.map((st, i) => <Line key={`t${i}`} x1={st.x1} x2={st.x2} y1={st.y1} y2={st.y2} stroke={layout.kind === "waterfall" ? MUTED : layout.kind === "compare" ? "#B8A9B0" : SERIES[0]} strokeWidth={layout.kind === "compare" ? 2 : layout.kind === "waterfall" ? 0.6 : 1} strokeDasharray={layout.kind === "waterfall" ? "2 1.5" : undefined}/>)}
    {layout.series.map((x, i) => <React.Fragment key={`s${i}`}>
      {x.connect && x.points.length > 1 && <Polyline points={x.points.map(p => `${p.cx},${p.cy}`).join(" ")} fill="none" stroke={SERIES[i % 4]} strokeWidth={1.6}/>}
      {x.markers && x.points.map((p, j) => layout.kind === "scale" && p.highlight
        ? <Polyline key={j} points={`${p.cx - 4},${p.cy} ${p.cx},${p.cy - 4} ${p.cx + 4},${p.cy} ${p.cx},${p.cy + 4} ${p.cx - 4},${p.cy}`} fill={INK} stroke={INK} strokeWidth={0.5}/>
        : <Circle key={j} cx={p.cx} cy={p.cy} r={layout.kind === "scale" ? 3.2 : 2.6} fill={layout.kind === "scale" ? "#FFFFFF" : SERIES[i % 4]} stroke={layout.kind === "scale" ? MUTED : "#FFFFFF"} strokeWidth={layout.kind === "scale" ? 1 : 0.8}/>)}
    </React.Fragment>)}
    {layout.labels.map((l, i) => <Text key={`l${i}`} x={l.x} y={l.y} style={t(LABEL_SIZE, l.inverse ? "#FFFFFF" : INK, l.anchor)}>{pdfText(l.text)}</Text>)}
  </Svg>;
}
// Two charts of one section that fit half width share a row; the rest go full width.
// Layout of a section's charts: two narrow charts share a row; a narrow chart alone sits beside
// the next paragraph; curves and wide charts go full width. Text between rows fills the space a
// chart leaves when it moves to the next page.
function groupRows(charts: ResearchChart[]) {
  const rows: ResearchChart[][] = [];
  for (let i = 0; i < charts.length; i++) {
    if (i + 1 < charts.length && isDataChart(charts[i]) && isDataChart(charts[i + 1]) && pairable(charts[i]) && pairable(charts[i + 1])) { rows.push([charts[i], charts[i + 1]]); i++; }
    else rows.push([charts[i]]);
  }
  return rows;
}
const ROW = { flexDirection: "row" as const, gap: 8, marginTop: 2, marginBottom: 10 };
function FigureRow({ row }: { row: ResearchChart[] }) {
  return row.length === 1 ? <Figure chart={row[0]}/> : <View style={ROW} wrap={false}>{row.map(c => <Figure key={c.id} chart={c} width={231} half grow/>)}</View>;
}
function SectionBody({ paragraphs, charts, heading }: { paragraphs: string[]; charts: ResearchChart[]; heading?: React.ReactNode }) {
  const out: React.ReactNode[] = [];
  let p = 0;
  // The heading travels with the first paragraph: it never stays alone at the foot of a page.
  if (paragraphs.length) out.push(<View key="p0" wrap={false}>{heading}<Narrative text={paragraphs[p++]}/></View>);
  else if (heading) out.push(<React.Fragment key="h">{heading}</React.Fragment>);
  const rows = groupRows(charts), wide = (r: ResearchChart[]) => r.length === 1 && !(isDataChart(r[0]) && pairable(r[0]));
  // Wide visuals first, right after the lead: they need the most room and the rest of the text
  // can then fill the page around the narrow ones.
  [...rows.filter(wide), ...rows.filter(r => !wide(r))].forEach(row => {
    const single = row.length === 1 && isDataChart(row[0]) && pairable(row[0]);
    if (single && p < paragraphs.length) {
      out.push(<View key={row[0].id} style={ROW} wrap={false}><View style={{ width: 231 }}><Figure chart={row[0]} width={231} half/></View><View style={{ flex: 1, paddingLeft: 4 }}><Narrative text={paragraphs[p++]}/></View></View>);
    } else out.push(<FigureRow key={row[0].id} row={row}/>);
    if (p < paragraphs.length) out.push(<Narrative key={`p${p}`} text={paragraphs[p++]}/>);
  });
  while (p < paragraphs.length) out.push(<Narrative key={`p${p}`} text={paragraphs[p++]}/>);
  return <>{out}</>;
}
function TableVisual({ chart, half }: { chart: ResearchChart; half: boolean }) {
  const t = chart.table!, hl = new Set(t.highlight || []), fs = half ? 6.8 : 7.4;
  const cell = (i: number) => ({ flex: i === 0 ? 1.6 : 1, textAlign: (t.align?.[i] || (i === 0 ? "left" : "right")) as "left" | "right" | "center", paddingHorizontal: 3 });
  return <View style={{ marginTop: 4 }}>
    <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#621044", paddingBottom: 3 }}>{t.columns.map((c, i) => <Text key={i} style={[cell(i), { fontSize: half ? 6 : 6.4, fontWeight: 700, color: "#621044", letterSpacing: 0.4 }]}>{pdfText(c.toUpperCase())}</Text>)}</View>
    {t.rows.map((r, j) => <View key={j} style={{ flexDirection: "row", paddingVertical: 3.2, borderBottomWidth: 0.5, borderBottomColor: "#E6E0E3", backgroundColor: hl.has(j) ? "#FFF6C7" : undefined }}>{r.map((c, i) => <Text key={i} style={[cell(i), { fontSize: fs, color: INK, fontWeight: i === 0 || hl.has(j) ? 700 : 400 }]}>{pdfText(c)}</Text>)}</View>)}
  </View>;
}
function FlowVisual({ chart }: { chart: ResearchChart }) {
  const steps = chart.steps!;
  return <View style={{ flexDirection: "row", alignItems: "stretch", marginTop: 6 }}>{steps.map((x, i) => <React.Fragment key={i}>
    {i > 0 && <View style={{ width: 12, justifyContent: "center", alignItems: "center" }}><Svg width={8} height={10}><Polyline points="1,1 6,5 1,9" fill="none" stroke="#621044" strokeWidth={1.3}/></Svg></View>}
    <View style={{ flex: 1, backgroundColor: "#FFFFFF", borderTopWidth: 2, borderTopColor: i === steps.length - 1 ? REF : "#621044", padding: 5 }}>
      <Text style={{ fontSize: 7.4, fontWeight: 700, color: INK, lineHeight: 1.2 }}>{pdfText(x.title)}</Text>
      {x.text ? <Text style={{ fontSize: 6.6, color: MUTED, marginTop: 2, lineHeight: 1.25 }}>{pdfText(x.text)}</Text> : null}
    </View></React.Fragment>)}</View>;
}
function Figure({ chart, width = 470, half = false, grow = false }: { chart: ResearchChart; width?: number; half?: boolean; grow?: boolean }) {
  if (isDataChart(chart)) {
    const inner = width - 20, label = `Elaboración FA Research · ${dataDateLabel(chart.date)}`;
    return <View style={{ marginTop: half ? 0 : 2, marginBottom: half ? 0 : 10, padding: 10, backgroundColor: "#FAF8F9", borderWidth: 0.75, borderColor: "#EAE5E7", ...(grow ? { flex: 1 } : {}) }} wrap={false}>
      <Text style={[s.figureTitle, { marginBottom: 0, fontSize: half ? 8.2 : 9 }]}>{pdfText(chart.title)}</Text>
      {chart.kind === "table" ? <TableVisual chart={chart} half={half}/> : chart.kind === "flow" ? <FlowVisual chart={chart}/> : <><Legend chart={chart} shown={dataChartLayout(chart, inner, dataChartHeight(chart, inner, half ? 6 : LABEL_SIZE), half ? 6 : LABEL_SIZE)?.references.map(r => r.show) || []}/><DataChart chart={chart} width={inner} size={half ? 6 : LABEL_SIZE}/></>}
      {chart.xLabel ? <Text style={[s.caption, { textAlign: "right", marginTop: 0 }]}>{pdfText(chart.xLabel)}</Text> : null}
      <Text style={[s.caption, { marginTop: 3, fontSize: half ? 6.8 : 7.5 }]}>{pdfText(chart.caption)}</Text>
      {chart.source && isPublicSource(chart.source) ? <Link src={chart.source} style={[s.source, { marginTop: 2 }]}>{label}</Link> : <Text style={[s.source, { marginTop: 2 }]}>{label}</Text>}
    </View>;
  }
  const height = Math.min(440, width * chart.height / chart.width);
  return <View style={s.figure} wrap={false}><Text style={s.figureTitle}>{pdfText(chart.title)}</Text>
    <Image src={chart.image} style={[s.image, { height, width: height * chart.width / chart.height }]} />
    <Text style={s.caption}>{pdfText(chart.caption)}</Text>
    {chart.source && isPublicSource(chart.source) ? <Link src={chart.source} style={s.source}>{`${chart.page ? "Original" : "Datos de referencia"} · ${chart.date}${chart.page ? ` · p. ${chart.page}` : ""}`}</Link> : null}
  </View>;
}
function Header({ edition }: { edition: ResearchEdition }) {
  return <View fixed style={s.header}><Image src={{data:readFileSync(path.join(process.cwd(), "public/assets/amauta-logo-horizontal.png")),format:"png"}} style={s.logo}/><Text style={[s.muted,s.headerMeta]}>{`FA RESEARCH · DAILY\n${shortDate(editionDate(edition))} · Rueda ${shortDate(edition.market_date)}`}</Text></View>;
}
function Footer() {
  return <View fixed style={{position:"absolute",top:812,left:40,width:515,height:15,borderTopWidth:1,borderTopColor:"#EAE5E7",paddingTop:5,flexDirection:"row",justifyContent:"space-between"}} render={({pageNumber})=><><Text style={{fontFamily:"AmautaReport",fontSize:7,lineHeight:1,color:"#756D71"}}>FA Research · Amauta Inversiones Financieras</Text><Text style={{fontFamily:"AmautaReport",fontSize:7,lineHeight:1,color:"#756D71",width:30,textAlign:"right"}}>{String(pageNumber)}</Text></>}/>;
}

function MacroFigure({ series }: { series: MacroSeries }) {
  const last = series.points[series.points.length - 1]; if (!last) return null;
  const coords = plotPoints(series.points, 247, 62, 8), values = series.points.map(p => p.value), end = coords[coords.length - 1];
  return <View style={s.macro} wrap={false}><Text style={s.figureTitle}>{pdfText(series.name)}</Text><Text style={s.macroValue}>{pdfText(numberLabel(last.value) + " " + series.unit)}</Text><Text style={s.caption}>Dato: {shortDate(last.date)} · {pdfText(series.derived ? "Cálculo Amauta con INDEC" : series.provider)}{series.retained ? " · serie retenida" : ""}</Text>
    {coords.length > 1 && <Svg width={247} height={62} viewBox="0 0 247 62"><Polyline points={coords.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#621044" strokeWidth={2}/><Circle cx={end.x} cy={end.y} r={3} fill="#F3CF11" stroke="#621044"/></Svg>}
    <View style={s.range}><Text>{shortDate(series.points[0].date)}</Text><Text>{shortDate(last.date)}</Text></View><Text style={s.caption}>Mínimo: {pdfText(numberLabel(Math.min(...values)))} · Máximo: {pdfText(numberLabel(Math.max(...values)))}</Text>
    {series.derived && <Text style={s.caption}>{pdfText(series.note)}</Text>}<Link src={series.sourceUrl} style={s.source}>{pdfText(series.provider)} · consulta {dateTimeART(series.retrievedAt)} ART</Link>
  </View>;
}

// Compact cards (title only) are used when the full agenda would push the opening past page 1.
function AgendaCard({ card, compact = false }: { card: BriefCard; compact?: boolean }) {
  return <View style={[s.agendaItem, compact ? { paddingTop: 4, paddingBottom: 4 } : {}]} wrap={false}><Text style={[s.agendaTitle, compact ? { marginBottom: 0 } : {}]}>{card.date ? `${shortDate(card.date)} · ` : ""}{compact && card.label ? `${pdfText(card.label)} · ` : ""}{pdfText(card.title)}</Text>{!compact && <Text style={s.agendaText}>{pdfText(card.text)}</Text>}{!compact && card.attribution && <Text style={s.muted}>{pdfText(card.attribution)}</Text>}</View>;
}
const STANCE_STYLE: Record<string, { color: string; backgroundColor: string }> = {
  Sobreponderar: { color: "#231F20", backgroundColor: "#F3CF11" },
  Neutral: { color: "#231F20", backgroundColor: "#EAE5E7" },
  Subponderar: { color: "#FFFFFF", backgroundColor: "#621044" },
};
function Bullets({ items }: { items: string[] }) {
  return <View>{items.map((t, i) => <View key={i} style={s.bullet} wrap={false}><Text style={s.bulletDot}>›</Text><Text style={[s.noteText, { flex: 1 }]}>{pdfParagraph(t)}</Text></View>)}</View>;
}
// The reading is a single column read top to bottom: thesis, positioning, scenarios,
// what would change the view. Two-column grids made readers zigzag between blocks.
// `closing` (the CNV notice) travels with the last block of the reading: if both do not fit,
// they move to the next page together and the notice never sits alone on a page.
function PrefRow({ p }: { p: NonNullable<StrategyNote["positioning"]>[number] }) {
  return <View style={s.tr} wrap={false}><Text style={[s.td, { width: PREF.asset, fontWeight: 700 }]}>{pdfText(p.asset)}</Text><View style={{ width: PREF.stance }}><Text style={[s.stance, STANCE_STYLE[p.stance]]}>{p.stance}</Text></View><Text style={[s.td, { width: PREF.tenor }]}>{pdfText(p.tenor)}</Text><Text style={[s.td, { flex: 1 }]}>{pdfText(p.why)}</Text></View>;
}
// The reading is laid out in blocks that never split; page breaks fall only between them.
// 1) opening: title, thesis and the whole preferences table; 2) scenarios | what would change
// our view, side by side; 3) its charts; 4) clients | for us, side by side; risks and the CNV
// notice close it. Splitting a table or leaving a title at the foot of a page read as broken.
const COLW = { width: 248 };
function TextBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return <View><Text style={[s.blockTitle, { marginTop: 0 }]}>{pdfText(title)}</Text>{children}</View>;
}
function ScenarioCard({ x }: { x: NonNullable<StrategyNote["scenarios"]>[number] }) {
  return <View style={{ borderTopWidth: 1, borderTopColor: "#EAE5E7", paddingTop: 5, paddingBottom: 6 }}>
    <Text style={[s.noteText, { fontWeight: 700, color: "#621044" }]}>{pdfText(x.name)}</Text>
    <Text style={[s.noteText, { fontSize: 8.8 }]}><Text style={{ fontWeight: 700 }}>Si: </Text>{pdfText(x.condition)}</Text>
    <Text style={[s.noteText, { fontSize: 8.8 }]}><Text style={{ fontWeight: 700 }}>Hacemos: </Text>{pdfText(x.action)}</Text>
  </View>;
}
function StrategyReading({ note, header, closing, plan, chrome, part }: { note: StrategyNote; header: React.ReactNode; closing: React.ReactNode; plan: ReturnType<typeof planReading>; chrome: React.ReactNode; part: "inline" | "pages" }) {
  const scen = note.scenarios?.length ? <TextBlock title="Escenarios">{note.scenarios.map((x, i) => <ScenarioCard key={i} x={x}/>)}</TextBlock> : null;
  const trig = note.triggers?.length ? <TextBlock title="Qué cambiaría nuestra visión"><Bullets items={note.triggers}/></TextBlock> : null;
  const text = (i: number) => <TextBlock title={note.sections[i].title}><Text style={s.noteText}>{pdfParagraph(note.sections[i].text)}</Text></TextBlock>;
  const two = (a: React.ReactNode, b: React.ReactNode) => <View style={{ flexDirection: "row", gap: 18 }}><View style={COLW}>{a}</View><View style={COLW}>{b}</View></View>;
  const body = (b: ReturnType<typeof planReading>[number]) => {
    if (b.kind === "open") return <>{header}
      {note.thesis && <Text style={[s.noteIntro, { marginTop: 4 }]}><Text style={{ fontWeight: 700 }}>La tesis. </Text>{pdfParagraph(note.thesis)}</Text>}
      {note.positioning?.length ? <View style={{ marginBottom: 4 }}>
        <Text style={s.blockTitle}>Preferencias de trabajo</Text><Text style={[s.caption, { marginTop: 0 }]}>Lectura de trabajo de FA Research para el equipo: no son recomendaciones ni posiciones aprobadas. La decisión es de cada asesor con su cliente.</Text>
        <View style={[s.table, { marginBottom: 0 }]}><View style={s.tr}><Text style={[s.th, { width: PREF.asset }]}>CLASE DE ACTIVO</Text><Text style={[s.th, { width: PREF.stance }]}>PREFERENCIA</Text><Text style={[s.th, { width: PREF.tenor }]}>PLAZO</Text><Text style={[s.th, { flex: 1 }]}>POR QUÉ</Text></View>
        {note.positioning.map((p, i) => <PrefRow key={i} p={p}/>)}</View>
      </View> : null}</>;
    if (b.kind === "st") return <View style={{ marginTop: 10 }}>{scen && trig ? two(scen, trig) : scen || trig}</View>;
    if (b.kind === "figs") return <View style={{ marginTop: 12 }}><FigureRow row={b.charts!}/></View>;
    const [i, j] = b.sections!;
    return <View style={{ marginTop: 10 }}>{j !== undefined ? two(text(i), text(j)) : text(i)}</View>;
  };
  // A text longer than a page is the only block allowed to continue on the next page.
  // Each planned page is a Page of its own: deterministic breaks, and if an estimate falls short
  // the page still flows onto the next one instead of cutting a block.
  const pages: (typeof plan)[] = [];
  plan.forEach(b => { if (b.breakBefore || !pages.length) pages.push([]); pages[pages.length - 1].push(b); });
  const blocksOf = (blocks: typeof plan) => blocks.map(b => <View key={b.id} wrap={b.height > PAGE1.content}>
    {body(b)}
    {b.last && <View style={{ marginTop: 10 }}>{note.risks && <Text style={[s.caption, { fontSize: 8 }]}>Riesgos: {pdfParagraph(note.risks)}</Text>}{closing}</View>}
  </View>);
  // The first group goes on the last page of the analysis when the plan starts there (no break).
  const inline = !pages[0]?.[0]?.breakBefore;
  if (part === "inline") return inline ? <>{blocksOf(pages[0])}</> : null;
  return <>{(inline ? pages.slice(1) : pages).map((blocks, n) => <Page key={n} size="A4" style={s.page} wrap>{chrome}{blocksOf(blocks)}</Page>)}</>;
}
function Disclaimer() { return <Text style={s.disclaimer} wrap={false} minPresenceAhead={0}>{pdfText(CNV_DISCLAIMER)}</Text>; }

export function ResearchPDF({ edition }: { edition: ResearchEdition }) {
  const brief = getBriefing(edition), note = getStrategyNote(edition), macro = selectedMacro(edition), groups = researchChartGroups(edition);
  const charts = printableCharts(groups.daily), strategyCharts = printableCharts(groups.strategy), publication = editionDate(edition);
  // The dated agenda lives on page 1; a body agenda section would print it twice.
  const sections = pdfSections(edition.body).filter(section => !(brief.today.length && isAgendaSection(section.title))), matched = new Set(sections.map(section => section.title));
  const today = brief.today.filter(card => !card.date || card.date <= publication), upcoming = brief.today.filter(card => card.date && card.date > publication);
  // Only editorial cards: the automatic fallback repeats the first sentence of each section.
  const centralCards = (edition.briefing?.yesterday || []).filter(card => card.text?.trim());
  const fit = agendaMode(edition);
  // The reading's pages are planned from where the analysis ends (25 pt of margin for the estimate).
  const readingHeader = note ? <View style={s.noteStart}><Text style={s.label}>NUESTRA LECTURA · FA RESEARCH</Text><Text id="research-strategy" style={s.noteTitle}>{pdfText(note.title)}</Text><Text style={s.muted}>Información al {dateTimeART(note.cutoff)} ART · Cierre {shortDate(edition.market_date)}</Text>{!note.thesis && <Text style={s.noteIntro}>{pdfText(note.intro)}</Text>}</View> : null;
  const plan = note ? planReading(note, strategyCharts, CNV_DISCLAIMER, bodyEnd(edition, fit.mode).room - 25) : [];
  return <Document title={`Amauta Research ${publication}`} author="Facundo Argañaraz · Research & Strategy"><Page size="A4" style={s.page} wrap>
    <Header edition={edition}/><Footer/>
    <Text style={s.label}>EL CIERRE ANTERIOR · LA APERTURA DE HOY</Text><Text style={s.title}>{pdfText(edition.title)}</Text>
    <View style={s.opening}>
      <View style={s.rail} wrap={false}><Text style={s.label}>EN ESTE INFORME</Text>
        {sections.filter(section => section.title).map(section => { const i = sections.indexOf(section); return <Link key={i} src={`#research-section-${i}`} style={s.railLink}>{String(i + 1).padStart(2, "0")}  {pdfText(section.title)}</Link>; })}
        <Link src="#research-agenda" style={s.railLink}>Agenda</Link>{note && <Link src="#research-strategy" style={s.railLink}>Escenarios y riesgos</Link>}
        <View style={s.railSignature}><Text style={s.label}>FA RESEARCH</Text><Text style={[s.muted,{marginTop:5}]}>Research &amp; Strategy</Text><Text style={s.muted}>Amauta Inversiones Financieras</Text></View>
      </View>
      <View style={s.overview}><Text style={s.lead}>{pdfText(brief.intro)}</Text>
        {brief.metrics.length > 0 && <View style={s.metrics}>{brief.metrics.map((metric,i) => <View key={i} style={s.metric} wrap={false}><Text style={s.metricLabel}>{pdfText(metric.label)}</Text><Text style={s.value}>{pdfText(metric.value)}</Text><Text style={s.muted}>{pdfText(metric.context)}</Text></View>)}</View>}
        {note?.thesis && <Link src="#research-strategy" style={{ textDecoration: "none", color: "#231F20" }}><View style={s.thesisBox} wrap={false}><Text style={s.label}>NUESTRA LECTURA</Text><Text style={s.thesisText}>{pdfParagraph(note.thesis)}</Text></View></Link>}
        {centralCards.length>0&&<View style={{marginTop:11}} wrap={false}><Text style={s.label}>LO CENTRAL</Text>{centralCards.map((card,i)=><Text key={i} style={[s.agendaText,{marginTop:4}]}><Text style={{fontWeight:700,color:"#231F20"}}>{pdfText(card.title)}. </Text>{pdfText(card.text)}</Text>)}</View>}
        {(today.length > 0 || upcoming.length > 0) && <Text id="research-agenda" style={[s.label, { marginTop: 11 }]}>AGENDA</Text>}
        {today.length > 0 && <><Text style={s.agendaGroup}>HOY · {shortDate(publication)}</Text>{today.map((card,i) => <AgendaCard key={i} card={card} compact={fit.mode === "compact"}/>)}</>}
        {upcoming.length > 0 && <><Text style={s.agendaGroup}>PRÓXIMOS DÍAS</Text>{upcoming.map((card,i) => <AgendaCard key={i} card={card} compact={fit.mode !== "full"}/>)}</>}
      </View>
    </View>
    {/* No forced page break: when the opening runs long, the analysis continues right after it
        instead of leaving a near-empty page. The first section needs room or it moves to the next page. */}
    {sections.map((section,i) => {
      const figures = charts.filter(chart => chart.section === section.title);
      const lateral = figures.length === 1 && !isDataChart(figures[0]) && figures[0].width / figures[0].height >= 1.8 && section.paragraphs.slice(0,2).join(" ").length <= 1100;
      const keepFigureGroup = figures.length===0 && section.paragraphs.join(" ").length<1500;
      const heading = section.title ? <Text id={`research-section-${i}`} style={s.sectionHeading}><Text style={s.number}>{String(i + 1).padStart(2,"0")}  </Text>{pdfText(section.title)}</Text> : null;
      return <View key={i} wrap={!keepFigureGroup}>
        {lateral ? <><View wrap={false}>{heading}<View style={s.columns}><View style={s.chartColumn}><Figure chart={figures[0]} width={247}/></View><View style={s.textColumn}>{section.paragraphs.slice(0,2).map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}</View></View></View>{section.paragraphs.slice(2).map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}</> : <SectionBody paragraphs={section.paragraphs} charts={figures} heading={heading}/>}
      </View>;
    })}
    {charts.filter(chart => !matched.has(chart.section)).map(chart => <Figure key={chart.id} chart={chart}/>)}
    {macro?.series.length ? <><Text style={s.sectionHeading} minPresenceAhead={140}>Macro Lab · contexto con fecha</Text><Text style={s.muted}>Snapshot disponible al publicar: {dateTimeART(macro.generatedAt)} ART. Cada serie conserva su fecha observada; no son cotizaciones en vivo.</Text><View style={s.noteGrid}>{macro.series.map(series => <MacroFigure key={series.id} series={series}/>)}</View>{macro.failures.length > 0 && <Text style={s.caption}>Las series retenidas conservan su fecha y están identificadas.</Text>}</> : null}
    {!note && <Disclaimer/>}
    {note && <StrategyReading part="inline" note={note} header={readingHeader} closing={<Disclaimer/>} plan={plan} chrome={null}/>}
    </Page>
    {/* The reading starts where the analysis ends when its opening fits, otherwise on a new
        page; its pages are planned block by block (research-pdf-fit.ts planReading). */}
    {note && <StrategyReading part="pages" note={note} header={readingHeader} closing={<Disclaimer/>} plan={plan} chrome={<><Header edition={edition}/><Footer/></>}/>}
  </Document>;
}
