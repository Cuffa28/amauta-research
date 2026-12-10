import React from "react";
import { Document, Page, Text, View, Image, StyleSheet, Svg, Polyline, Circle, Link, Font } from "@react-pdf/renderer";
import path from "node:path";
import { readFileSync } from "node:fs";
import { dateTimeART, editionDate, getBriefing, getStrategyNote, researchChartGroups, selectedMacro, numberLabel, plotPoints, shortDate, type ResearchEdition, type ResearchChart, type MacroSeries } from "../../lib/research-briefing";
import { pdfText, pdfParagraph, pdfSections } from "../../lib/research-pdf-layout";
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
  footer: { position: "absolute", bottom: 21, left: 40, right: 40, borderTopWidth: 1, borderTopColor: "#EAE5E7", paddingTop: 6, height: 18, fontSize: 7, color: "#756D71", flexDirection: "row", justifyContent: "space-between" },
});

function Narrative({ text }: { text: string }) {
  const value = pdfParagraph(text), lead = value.match(/^(.{25,170}?[.!?])\s+([\s\S]*)$/);
  return <Text style={s.paragraph} orphans={3} widows={3}>{lead ? <><Text style={{ fontWeight: 700 }}>{lead[1]}</Text>{" "}{lead[2]}</> : value}</Text>;
}
function Figure({ chart, width = 470 }: { chart: ResearchChart; width?: number }) {
  const height = Math.min(440, width * chart.height / chart.width);
  return <View style={s.figure} wrap={false}><Text style={s.figureTitle}>{pdfText(chart.title)}</Text>
    <Image src={chart.image} style={[s.image, { height, width: height * chart.width / chart.height }]} />
    <Text style={s.caption}>{pdfText(chart.caption)}</Text><Link src={chart.source} style={s.source}>{chart.page ? "Original" : "Datos de referencia"} · {chart.date}{chart.page ? ` · p. ${chart.page}` : ""}</Link>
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

export function ResearchPDF({ edition }: { edition: ResearchEdition }) {
  const brief = getBriefing(edition), note = getStrategyNote(edition), macro = selectedMacro(edition), groups = researchChartGroups(edition), charts = groups.daily, sections = pdfSections(edition.body), matched = new Set(sections.map(section => section.title));
  return <Document title={`Amauta Research ${editionDate(edition)}`} author="Facundo Argañaraz · Research & Strategy"><Page size="A4" style={s.page} wrap>
    <Header edition={edition}/><Footer/>
    <Text style={s.label}>EL CIERRE ANTERIOR · LA APERTURA DE HOY</Text><Text style={s.title}>{pdfText(edition.title)}</Text>
    <View style={s.opening}>
      <View style={s.rail} wrap={false}><Text style={s.label}>EN ESTE INFORME</Text>
        {sections.filter(section => section.title && !/agenda|qué mirar|que mirar/i.test(section.title)).map(section => { const i = sections.indexOf(section); return <Link key={i} src={`#research-section-${i}`} style={s.railLink}>{String(i + 1).padStart(2, "0")}  {pdfText(section.title)}</Link>; })}
        <Link src="#research-agenda" style={s.railLink}>Qué mirar · Agenda</Link>{note && <Link src="#research-strategy" style={s.railLink}>Escenarios y riesgos</Link>}
        <View style={s.railSignature}><Text style={s.label}>FA RESEARCH</Text><Text style={[s.muted,{marginTop:5}]}>Research &amp; Strategy</Text><Text style={s.muted}>Amauta Inversiones Financieras</Text></View>
      </View>
      <View style={s.overview}><Text style={s.lead}>{pdfText(brief.intro)}</Text>
        {brief.metrics.length > 0 && <View style={s.metrics}>{brief.metrics.map((metric,i) => <View key={i} style={s.metric} wrap={false}><Text style={s.metricLabel}>{pdfText(metric.label)}</Text><Text style={s.value}>{pdfText(metric.value)}</Text><Text style={s.muted}>{pdfText(metric.context)}</Text></View>)}</View>}
        <Text id="research-agenda" style={s.label}>PARA LA APERTURA · {shortDate(editionDate(edition))}</Text>
        {brief.today.map((card,i) => <View key={i} style={s.agendaItem} wrap={false}><Text style={s.agendaTitle}>{card.date ? `${shortDate(card.date)} · ` : ""}{pdfText(card.title)}</Text><Text style={s.agendaText}>{pdfText(card.text)}</Text>{card.attribution && <Text style={s.muted}>{pdfText(card.attribution)}</Text>}</View>)}
        {brief.yesterday.length>0&&<View style={{marginTop:16}}><Text style={s.label}>LO CENTRAL</Text>{brief.yesterday.map((card,i)=><View key={i} style={{marginTop:9}}><Text style={s.agendaTitle}>{pdfText(card.title)}</Text><Text style={s.agendaText}>{pdfText(card.text.match(/^([\s\S]+?[.!?])\s+/)?.[1]||card.text)}</Text></View>)}</View>}
      </View>
    </View>
    </Page><Page size="A4" style={s.page} wrap><Header edition={edition}/><Footer/>
    {sections.map((section,i) => {
      const figures = charts.filter(chart => chart.section === section.title);
      const lateral = figures.length === 1 && figures[0].width / figures[0].height >= 1.8 && section.paragraphs.slice(0,2).join(" ").length <= 1100;
      const keepFigureGroup = figures.length===0 && section.paragraphs.join(" ").length<1500;
      return <View key={i} wrap={!keepFigureGroup}>
        {section.title && <Text id={`research-section-${i}`} style={s.sectionHeading} minPresenceAhead={lateral ? 190 : 60}><Text style={s.number}>{String(i + 1).padStart(2,"0")}  </Text>{pdfText(section.title)}</Text>}
        {lateral ? <><View style={s.columns} wrap={false}><View style={s.chartColumn}><Figure chart={figures[0]} width={247}/></View><View style={s.textColumn}>{section.paragraphs.slice(0,2).map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}</View></View>{section.paragraphs.slice(2).map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}</> : <>{section.paragraphs.map((paragraph,j) => <Narrative key={j} text={paragraph}/>)}{figures.map(chart => <Figure key={chart.id} chart={chart}/>)}</>}
      </View>;
    })}
    {charts.filter(chart => !matched.has(chart.section)).map(chart => <Figure key={chart.id} chart={chart}/>)}
    {macro?.series.length ? <><Text style={s.sectionHeading} minPresenceAhead={140}>Macro Lab · contexto con fecha</Text><Text style={s.muted}>Snapshot disponible al publicar: {dateTimeART(macro.generatedAt)} ART. Cada serie conserva su fecha observada; no son cotizaciones en vivo.</Text><View style={s.noteGrid}>{macro.series.map(series => <MacroFigure key={series.id} series={series}/>)}</View>{macro.failures.length > 0 && <Text style={s.caption}>Las series retenidas conservan su fecha y están identificadas.</Text>}</> : null}
    </Page>{note && <Page size="A4" style={s.page} wrap><Header edition={edition}/><Footer/>
      <View style={s.noteStart} minPresenceAhead={180}><Text style={s.label}>NUESTRA LECTURA · FA RESEARCH / AMAUTA</Text><Text id="research-strategy" style={s.noteTitle}>{pdfText(note.title)}</Text><Text style={s.muted}>{shortDate(note.date)} · Información al {dateTimeART(note.cutoff)} ART</Text><Text style={s.noteIntro}>{pdfText(note.intro)}</Text></View>
      <View style={s.noteGrid}>{note.sections.map((section,i) => <View key={i} style={s.noteSection} wrap={section.text.length>=1500}><Text style={s.noteHeading}>{String(i + 1).padStart(2,"0")}  {pdfText(section.title)}</Text><Text style={s.noteText}>{pdfParagraph(section.text)}</Text></View>)}</View>
      {groups.strategy.map(chart => <Figure key={chart.id} chart={chart}/>)}
    </Page>}
  </Document>;
}
