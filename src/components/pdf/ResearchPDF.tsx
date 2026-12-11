import React from "react";
import { Document, Page, Text, View, Image, StyleSheet, Svg, Polyline, Circle, Line, Link, Font } from "@react-pdf/renderer";
import path from "node:path";
import { readFileSync } from "node:fs";
import { dateTimeART, editionDate, getBriefing, getStrategyNote, researchChartGroups, selectedMacro, numberLabel, plotPoints, shortDate, isDataChart, isPublicSource, printableCharts, CNV_DISCLAIMER, type ResearchEdition, type ResearchChart, type MacroSeries, type StrategyNote, type BriefCard } from "../../lib/research-briefing";
import { pdfText, pdfParagraph, pdfSections, isAgendaSection } from "../../lib/research-pdf-layout";
import { curveLayout } from "../../lib/research-chart";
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
  opening: { flexDirection: "row", gap: 22, marginBottom: 22 },
  rail: { width: 121, borderRightWidth: 1, borderRightColor: "#DDD5D9", paddingRight: 16 },
  railLink: { fontSize: 8.5, lineHeight: 1.35, color: "#231F20", textDecoration: "none", borderBottomWidth: 1, borderBottomColor: "#EAE5E7", paddingVertical: 8 },
  railSignature: { marginTop: 19, paddingTop: 10, borderTopWidth: 2, borderTopColor: "#F3CF11" },
  overview: { width: 372 },
  lead: { fontSize: 13, lineHeight: 1.42, marginBottom: 14, color: "#231F20" },
  metrics: { flexDirection: "row", flexWrap: "wrap", borderTopWidth: 1, borderTopColor: "#DDD5D9", marginBottom: 15 },
  metric: { width: "50%", paddingTop: 8, paddingBottom: 9, paddingRight: 12, borderBottomWidth: 1, borderBottomColor: "#DDD5D9" },
  metricLabel: { fontSize: 7.5, color: "#756D71" },
  value: { fontSize: 19, fontWeight: 700, lineHeight: 1.2, marginTop: 3, marginBottom: 3 },
  agendaItem: { paddingTop: 7, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: "#EAE5E7" },
  agendaTitle: { fontSize: 9.5, fontWeight: 700, lineHeight: 1.3, marginBottom: 3 },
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
  thesisBox: { marginTop: 2, marginBottom: 15, paddingVertical: 9, paddingHorizontal: 11, borderLeftWidth: 3, borderLeftColor: "#621044", backgroundColor: "#F8F5F6" },
  thesisText: { fontSize: 9.5, lineHeight: 1.42, marginTop: 4 },
  agendaGroup: { fontSize: 7.4, letterSpacing: 1.1, color: "#756D71", fontWeight: 700, marginTop: 10 },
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
const SERIES = [{ fill: "#621044", stroke: "#621044" }, { fill: "#F3CF11", stroke: "#231F20" }, { fill: "#231F20", stroke: "#231F20" }, { fill: "#FFFFFF", stroke: "#621044" }];
const pct = (v: number) => numberLabel(v).replace(/(,\d)\d+$/, "$1") + "%";
function CurveFigure({ chart, width }: { chart: ResearchChart; width: number }) {
  const height = Math.round(width * 0.4), layout = curveLayout(chart.series || [], width, height);
  if (!layout) return null;
  const axis = { fontFamily: "AmautaReport", fontSize: 6.5, fill: "#756D71" } as const;
  return <View>
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {layout.yTicks.map(t => <React.Fragment key={`y${t.v}`}><Line x1={layout.plot.left} x2={layout.plot.right} y1={t.at} y2={t.at} stroke="#EAE5E7" strokeWidth={0.6}/><Text x={layout.plot.left - 4} y={t.at + 2} style={{ ...axis, textAnchor: "end" }}>{pct(t.v)}</Text></React.Fragment>)}
      {layout.xTicks.map(t => <Text key={`x${t.v}`} x={t.at} y={layout.plot.bottom + 10} style={{ ...axis, textAnchor: "middle" }}>{numberLabel(t.v)}</Text>)}
      <Line x1={layout.plot.left} x2={layout.plot.right} y1={layout.plot.bottom} y2={layout.plot.bottom} stroke="#231F20" strokeWidth={0.8}/>
      {layout.series.map((pts, i) => <React.Fragment key={i}>
        {pts.length > 1 && <Polyline points={pts.map(p => `${p.cx},${p.cy}`).join(" ")} fill="none" stroke={SERIES[i % 4].stroke} strokeWidth={0.8} strokeOpacity={0.45}/>}
        {pts.map((p, j) => <React.Fragment key={j}><Circle cx={p.cx} cy={p.cy} r={2.8} fill={SERIES[i % 4].fill} stroke={SERIES[i % 4].stroke} strokeWidth={0.8}/>{p.label && <Text x={p.cx + 4} y={p.cy - 4} style={{ fontFamily: "AmautaReport", fontSize: 6.3, fill: "#231F20" }}>{pdfText(p.label)}</Text>}</React.Fragment>)}
      </React.Fragment>)}
    </Svg>
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2 }}>
      <Text style={s.caption}>{pdfText(chart.xLabel || "")}</Text>
      {(chart.series || []).length > 1 && <View style={{ flexDirection: "row", gap: 10 }}>{(chart.series || []).map((x, i) => <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><Svg width={7} height={7}><Circle cx={3.5} cy={3.5} r={2.8} fill={SERIES[i % 4].fill} stroke={SERIES[i % 4].stroke} strokeWidth={0.8}/></Svg><Text style={s.caption}>{pdfText(x.name)}</Text></View>)}</View>}
    </View>
  </View>;
}
function Figure({ chart, width = 470 }: { chart: ResearchChart; width?: number }) {
  const data = isDataChart(chart), height = data ? 0 : Math.min(440, width * chart.height / chart.width);
  const label = data ? `Elaboración FA Research · ${chart.date}` : `${chart.page ? "Original" : "Datos de referencia"} · ${chart.date}${chart.page ? ` · p. ${chart.page}` : ""}`;
  return <View style={s.figure} wrap={false}><Text style={s.figureTitle}>{pdfText(chart.title)}</Text>
    {data ? <CurveFigure chart={chart} width={width}/> : <Image src={chart.image} style={[s.image, { height, width: height * chart.width / chart.height }]} />}
    <Text style={s.caption}>{pdfText(chart.caption)}</Text>
    {chart.source && isPublicSource(chart.source) ? <Link src={chart.source} style={s.source}>{label}</Link> : <Text style={s.source}>{label}</Text>}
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

function AgendaCard({ card }: { card: BriefCard }) {
  return <View style={s.agendaItem} wrap={false}><Text style={s.agendaTitle}>{card.date ? `${shortDate(card.date)} · ` : ""}{pdfText(card.title)}</Text><Text style={s.agendaText}>{pdfText(card.text)}</Text>{card.attribution && <Text style={s.muted}>{pdfText(card.attribution)}</Text>}</View>;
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
function StrategyReading({ note }: { note: StrategyNote }) {
  return <View>
    {note.thesis && <Text style={[s.noteIntro, { marginTop: 4 }]}><Text style={{ fontWeight: 700 }}>La tesis. </Text>{pdfParagraph(note.thesis)}</Text>}
    {note.positioning?.length ? <View wrap={false}><Text style={s.blockTitle}>Posicionamiento</Text><View style={s.table}>
      <View style={s.tr}><Text style={[s.th, { width: 128 }]}>CLASE DE ACTIVO</Text><Text style={[s.th, { width: 82 }]}>PREFERENCIA</Text><Text style={[s.th, { width: 88 }]}>PLAZO</Text><Text style={[s.th, { flex: 1 }]}>POR QUÉ</Text></View>
      {note.positioning.map((p, i) => <View key={i} style={s.tr} wrap={false}><Text style={[s.td, { width: 128, fontWeight: 700 }]}>{pdfText(p.asset)}</Text><View style={{ width: 82 }}><Text style={[s.stance, STANCE_STYLE[p.stance]]}>{p.stance}</Text></View><Text style={[s.td, { width: 88 }]}>{pdfText(p.tenor)}</Text><Text style={[s.td, { flex: 1 }]}>{pdfText(p.why)}</Text></View>)}
    </View></View> : null}
    {note.scenarios?.length ? <View style={{ marginBottom: 12 }}>
      <View wrap={false}><Text style={s.blockTitle}>Escenarios</Text><View style={[s.table, { marginBottom: 0 }]}>
        <View style={s.tr}><Text style={[s.th, { width: 64 }]}>ESCENARIO</Text><Text style={[s.th, { width: 236 }]}>QUÉ TIENE QUE PASAR</Text><Text style={[s.th, { flex: 1 }]}>QUÉ HACEMOS</Text></View>
        <ScenarioRow x={note.scenarios[0]}/></View></View>
      {note.scenarios.slice(1).map((x, i) => <ScenarioRow key={i} x={x}/>)}
    </View> : null}
    {note.triggers?.length ? <View><View wrap={false}><Text style={s.blockTitle}>Qué cambiaría nuestra visión</Text><Bullets items={note.triggers.slice(0, 1)}/></View><Bullets items={note.triggers.slice(1)}/></View> : null}
    {note.sections.map((section, i) => <View key={i} style={{ marginTop: 8 }} wrap={section.text.length >= 1500}><Text style={s.blockTitle}>{pdfText(section.title)}</Text><Text style={s.noteText}>{pdfParagraph(section.text)}</Text></View>)}
    {note.risks && <Text style={[s.caption, { marginTop: 10, fontSize: 8 }]}>Riesgos: {pdfParagraph(note.risks)}</Text>}
  </View>;
}
function ScenarioRow({ x }: { x: NonNullable<StrategyNote["scenarios"]>[number] }) {
  return <View style={s.tr} wrap={false}><Text style={[s.td, { width: 64, fontWeight: 700 }]}>{pdfText(x.name)}</Text><Text style={[s.td, { width: 236 }]}>{pdfText(x.condition)}</Text><Text style={[s.td, { flex: 1 }]}>{pdfText(x.action)}</Text></View>;
}
function Disclaimer() { return <Text style={s.disclaimer} wrap={false}>{pdfText(CNV_DISCLAIMER)}</Text>; }

export function ResearchPDF({ edition }: { edition: ResearchEdition }) {
  const brief = getBriefing(edition), note = getStrategyNote(edition), macro = selectedMacro(edition), groups = researchChartGroups(edition);
  const charts = printableCharts(groups.daily), strategyCharts = printableCharts(groups.strategy), publication = editionDate(edition);
  // The dated agenda lives on page 1; a body agenda section would print it twice.
  const sections = pdfSections(edition.body).filter(section => !(brief.today.length && isAgendaSection(section.title))), matched = new Set(sections.map(section => section.title));
  const today = brief.today.filter(card => !card.date || card.date <= publication), upcoming = brief.today.filter(card => card.date && card.date > publication);
  // Only editorial cards: the automatic fallback repeats the first sentence of each section.
  const centralCards = (edition.briefing?.yesterday || []).filter(card => card.text?.trim());
  return <Document title={`Amauta Research ${publication}`} author="Facundo Argañaraz · Research & Strategy"><Page size="A4" style={s.page} wrap>
    <Header edition={edition}/><Footer/>
    <Text style={s.label}>EL CIERRE ANTERIOR · LA APERTURA DE HOY</Text><Text style={s.title}>{pdfText(edition.title)}</Text>
    <View style={s.opening}>
      <View style={s.rail} wrap={false}><Text style={s.label}>EN ESTE INFORME</Text>
        {sections.filter(section => section.title).map(section => { const i = sections.indexOf(section); return <Link key={i} src={`#research-section-${i}`} style={s.railLink}>{String(i + 1).padStart(2, "0")}  {pdfText(section.title)}</Link>; })}
        <Link src="#research-agenda" style={s.railLink}>Agenda</Link>{note && <Link src="#research-strategy" style={s.railLink}>Nuestra lectura</Link>}
        <View style={s.railSignature}><Text style={s.label}>FA RESEARCH</Text><Text style={[s.muted,{marginTop:5}]}>Research &amp; Strategy</Text><Text style={s.muted}>Amauta Inversiones Financieras</Text></View>
      </View>
      <View style={s.overview}><Text style={s.lead}>{pdfText(brief.intro)}</Text>
        {brief.metrics.length > 0 && <View style={s.metrics}>{brief.metrics.map((metric,i) => <View key={i} style={s.metric} wrap={false}><Text style={s.metricLabel}>{pdfText(metric.label)}</Text><Text style={s.value}>{pdfText(metric.value)}</Text><Text style={s.muted}>{pdfText(metric.context)}</Text></View>)}</View>}
        {note?.thesis && <Link src="#research-strategy" style={{ textDecoration: "none", color: "#231F20" }}><View style={s.thesisBox} wrap={false}><Text style={s.label}>NUESTRA LECTURA</Text><Text style={s.thesisText}>{pdfParagraph(note.thesis)}</Text></View></Link>}
        <Text id="research-agenda" style={s.label}>AGENDA</Text>
        {today.length > 0 && <><Text style={s.agendaGroup}>HOY · {shortDate(publication)}</Text>{today.map((card,i) => <AgendaCard key={i} card={card}/>)}</>}
        {upcoming.length > 0 && <><Text style={s.agendaGroup}>PRÓXIMOS DÍAS</Text>{upcoming.map((card,i) => <AgendaCard key={i} card={card}/>)}</>}
        {centralCards.length>0&&<View style={{marginTop:16}}><Text style={s.label}>LO CENTRAL</Text>{centralCards.map((card,i)=><View key={i} style={{marginTop:9}}><Text style={s.agendaTitle}>{pdfText(card.title)}</Text><Text style={s.agendaText}>{pdfText(card.text)}</Text></View>)}</View>}
      </View>
    </View>
    </Page><Page size="A4" style={s.page} wrap><Header edition={edition}/><Footer/>
    {sections.map((section,i) => {
      const figures = charts.filter(chart => chart.section === section.title);
      const lateral = figures.length === 1 && !isDataChart(figures[0]) && figures[0].width / figures[0].height >= 1.8 && section.paragraphs.slice(0,2).join(" ").length <= 1100;
      const keepFigureGroup = figures.length===0 && section.paragraphs.join(" ").length<1500;
      return <View key={i} wrap={!keepFigureGroup}>
        {section.title && <Text id={`research-section-${i}`} style={s.sectionHeading} minPresenceAhead={lateral ? 190 : 60}><Text style={s.number}>{String(i + 1).padStart(2,"0")}  </Text>{pdfText(section.title)}</Text>}
        {lateral ? <><View style={s.columns} wrap={false}><View style={s.chartColumn}><Figure chart={figures[0]} width={247}/></View><View style={s.textColumn}>{section.paragraphs.slice(0,2).map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}</View></View>{section.paragraphs.slice(2).map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}</> : <>{section.paragraphs.map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}{figures.map(chart => <Figure key={chart.id} chart={chart}/>)}</>}
      </View>;
    })}
    {charts.filter(chart => !matched.has(chart.section)).map(chart => <Figure key={chart.id} chart={chart}/>)}
    {macro?.series.length ? <><Text style={s.sectionHeading} minPresenceAhead={140}>Macro Lab · contexto con fecha</Text><Text style={s.muted}>Snapshot disponible al publicar: {dateTimeART(macro.generatedAt)} ART. Cada serie conserva su fecha observada; no son cotizaciones en vivo.</Text><View style={s.noteGrid}>{macro.series.map(series => <MacroFigure key={series.id} series={series}/>)}</View>{macro.failures.length > 0 && <Text style={s.caption}>Las series retenidas conservan su fecha y están identificadas.</Text>}</> : null}
    {!note && <Disclaimer/>}
    </Page>{note && <Page size="A4" style={s.page} wrap><Header edition={edition}/><Footer/>
      <View style={s.noteStart} minPresenceAhead={180}><Text style={s.label}>NUESTRA LECTURA · FA RESEARCH</Text><Text id="research-strategy" style={s.noteTitle}>{pdfText(note.title)}</Text><Text style={s.muted}>Información al {dateTimeART(note.cutoff)} ART · Cierre {shortDate(edition.market_date)}</Text>{!note.thesis && <Text style={s.noteIntro}>{pdfText(note.intro)}</Text>}</View>
      <StrategyReading note={note}/>
      {strategyCharts.map(chart => <Figure key={chart.id} chart={chart}/>)}
      <Disclaimer/>
    </Page>}
  </Document>;
}
