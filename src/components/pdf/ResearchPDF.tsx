import React from "react";
import { Document, Page, Text, View, Image, StyleSheet, Svg, Polyline, Circle, Link, Font } from "@react-pdf/renderer";
import path from "node:path";
import { readFileSync } from "node:fs";
import { dateTimeART, editionDate, getBriefing, getStrategyNote, researchChartGroups, selectedMacro, numberLabel, plotPoints, shortDate, type ResearchEdition, type ResearchChart, type MacroSeries } from "../../lib/research-briefing";
import { pdfText, pdfParagraph, pdfSections } from "../../lib/research-pdf-layout";
export type { ResearchEdition } from "../../lib/research-briefing";
Font.registerHyphenationCallback(word => [word]);
const s=StyleSheet.create({
 page:{paddingTop:96,paddingHorizontal:32,paddingBottom:47,fontFamily:"Helvetica",fontSize:9,lineHeight:1.4,color:"#231F20",backgroundColor:"#FFFFFF"},
 header:{position:"absolute",top:24,left:32,right:32,borderBottomWidth:3,borderBottomColor:"#F3CF11",paddingBottom:8,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 logo:{width:160,height:160*475/1732,objectFit:"contain"},label:{fontSize:7,color:"#621044",letterSpacing:0.7},
 title:{fontSize:21,lineHeight:1.12,fontFamily:"Helvetica-Bold",marginBottom:7},sub:{color:"#70686C",fontSize:7.5,marginBottom:8},
 lead:{fontSize:10.5,lineHeight:1.4,color:"#621044",marginBottom:9,paddingLeft:10,borderLeftWidth:3,borderLeftColor:"#F3CF11"},row:{flexDirection:"row",gap:7,marginBottom:8},
 guide:{flexDirection:"row",gap:18,borderBottomWidth:1,borderBottomColor:"#E9E4E6",paddingBottom:5,marginBottom:6},guideText:{fontSize:7,color:"#621044"},
 index:{borderTopWidth:1,borderBottomWidth:1,borderColor:"#E9E4E6",paddingVertical:7,marginBottom:10},indexLinks:{flexDirection:"row",flexWrap:"wrap",columnGap:14,rowGap:4,marginTop:5},indexLink:{width:"48%",fontSize:8,lineHeight:1.3,color:"#621044",textDecoration:"none"},columns:{flexDirection:"row",gap:16,alignItems:"flex-start",marginTop:3,marginBottom:5},columnText:{width:265},columnChart:{width:250},
 metric:{flex:1,borderWidth:1,borderColor:"#E9E4E6",borderTopWidth:3,borderTopColor:"#F3CF11",padding:8,borderRadius:3},
 value:{fontSize:16,lineHeight:1.2,fontFamily:"Helvetica-Bold",marginTop:5,marginBottom:6},context:{fontSize:7,color:"#70686C"},
 cards:{flexDirection:"row",flexWrap:"wrap",columnGap:8},card:{width:"49%",padding:9,backgroundColor:"#FAF8F9",borderRadius:6,marginBottom:8},
 heading:{fontSize:12,fontFamily:"Helvetica-Bold",marginTop:9,marginBottom:5,color:"#621044"},cardTitle:{fontSize:10,fontFamily:"Helvetica-Bold",marginBottom:4,color:"#621044"},
 paragraph:{fontSize:9,lineHeight:1.38,marginBottom:6},cardText:{fontSize:8.5,lineHeight:1.4},attribution:{fontSize:7,color:"#70686C",marginTop:5},
 noteSection:{borderTopWidth:1,borderTopColor:"#E9E4E6",paddingTop:9,marginTop:10},noteHeading:{fontSize:12,fontFamily:"Helvetica-Bold",color:"#621044",marginBottom:6},noteText:{fontSize:10,lineHeight:1.5,marginBottom:3},
 figure:{borderWidth:1,borderColor:"#E9E4E6",padding:7,marginTop:4,marginBottom:7},chart:{width:495,alignSelf:"center"},caption:{fontSize:7,color:"#70686C",marginTop:4},
 macro:{borderWidth:1,borderColor:"#E9E4E6",borderRadius:6,padding:9,marginBottom:8},macroValue:{fontFamily:"Helvetica-Bold",fontSize:14,lineHeight:1.2,marginBottom:4},range:{flexDirection:"row",justifyContent:"space-between",fontSize:7,color:"#70686C"},
 footer:{position:"absolute",bottom:22,left:32,right:32,height:12,fontSize:7,color:"#70686C",flexDirection:"row",justifyContent:"space-between"},signature:{borderTopWidth:1,borderTopColor:"#F3CF11",marginTop:8,paddingTop:7,fontSize:8},name:{fontSize:11,fontFamily:"Helvetica-Bold"}
});
function Figure({chart,width=495}:{chart:ResearchChart;width?:number}) {
 const height=Math.min(chart.height>chart.width?410:chart.width/chart.height>2?160:220,width*chart.height/chart.width);
 return <View style={s.figure} wrap={false}><Text style={s.label}>{pdfText(chart.title)}</Text><Image src={{data:Buffer.from(chart.image.split(",")[1],"base64"),format:"png"}} style={[s.chart,{height,width:height*chart.width/chart.height}]}/><Text style={s.caption}>{pdfText(chart.caption)}</Text><Link src={chart.source} style={s.caption}>{chart.page ? "Original" : "Datos de referencia"} · {chart.date}{chart.page?` · p. ${chart.page}`:""}</Link></View>;
}
function MacroFigure({series}:{series:MacroSeries}) {
 const last=series.points[series.points.length-1];if(!last)return null;
 const coords=plotPoints(series.points,235,55,8),values=series.points.map(p=>p.value),end=coords[coords.length-1];
 return <View style={[s.macro,{width:"49%"}]} wrap={false}><Text style={s.cardTitle}>{pdfText(series.name)}</Text><Text style={s.macroValue}>{pdfText(numberLabel(last.value)+" "+series.unit)}</Text><Text style={s.context}>Dato: {shortDate(last.date)} · {pdfText(series.derived?"Cálculo Amauta con INDEC":series.provider)}{series.retained?" · serie retenida":""}</Text>
 {coords.length>1&&<Svg width={235} height={55} viewBox="0 0 235 55"><Polyline points={coords.map(p=>`${p.x},${p.y}`).join(" ")} fill="none" stroke="#621044" strokeWidth={2}/><Circle cx={end.x} cy={end.y} r={3} fill="#F3CF11" stroke="#621044"/></Svg>}
 <View style={s.range}><Text>{shortDate(series.points[0].date)}</Text><Text>{shortDate(last.date)}</Text></View><Text style={s.context}>Mínimo: {pdfText(numberLabel(Math.min(...values)))} · Máximo: {pdfText(numberLabel(Math.max(...values)))}</Text>
 {series.derived&&<Text style={s.caption}>{pdfText(series.note)}</Text>}<Link src={series.sourceUrl} style={s.caption}>{pdfText(series.provider)} · consulta {dateTimeART(series.retrievedAt)} ART</Link></View>;
}
function Header({edition}:{edition:ResearchEdition}) {return <View fixed style={s.header}><Image src={{data:readFileSync(path.join(process.cwd(),"public/assets/amauta-logo-horizontal.png")),format:"png"}} style={s.logo}/><View><Text style={s.label}>FA RESEARCH · AMAUTA</Text><Text style={s.sub}>Edición {shortDate(editionDate(edition))} · Rueda {shortDate(edition.market_date)}</Text></View></View>;}
function Footer(){return <Text fixed style={{position:"absolute",bottom:20,left:32,right:32,fontSize:7,color:"#70686C"}} render={({pageNumber,totalPages})=>`FA Research · Amauta Inversiones Financieras                         ${pageNumber} / ${totalPages}`}/>;}
export function ResearchPDF({edition}:{edition:ResearchEdition}) {
 const brief=getBriefing(edition),note=getStrategyNote(edition),macro=selectedMacro(edition),groups=researchChartGroups(edition),charts=groups.daily,sections=pdfSections(edition.body),matched=new Set(sections.map(s=>s.title));
 return <Document title={`Amauta Research ${editionDate(edition)}`} author="Facundo Argañaraz · Research & Strategy"><Page size="A4" style={s.page} wrap>
 <Header edition={edition}/><Footer/>
 <Text style={[s.label,{marginBottom:7}]}>DAILY · QUÉ PASÓ Y QUÉ MIRAR</Text><Text style={s.title}>{pdfText(edition.title)}</Text><View style={s.index} wrap={false}><Text style={s.label}>EN ESTE INFORME · ÍNDICE</Text><View style={s.indexLinks}>{sections.filter(section=>section.title&&!/agenda|qué mirar|que mirar/i.test(section.title)).map(section=>{const i=sections.indexOf(section);return <Link key={i} src={`#research-section-${i}`} style={s.indexLink}>{String(i+1).padStart(2,"0")}  {pdfText(section.title)}</Link>;})}<Link src="#research-agenda" style={s.indexLink}>Qué mirar · Agenda</Link>{note&&<Link src="#research-strategy" style={s.indexLink}>Escenarios y riesgos</Link>}</View></View><Text style={s.lead}>{pdfText(brief.intro)}</Text>
 {brief.metrics.length>0&&<View style={s.row}>{brief.metrics.slice(0,4).map(m=><View key={m.label} style={s.metric} wrap={false}><Text style={s.context}>{pdfText(m.label)}</Text><Text style={s.value}>{pdfText(m.value)}</Text><Text style={s.context}>{pdfText(m.context)}</Text></View>)}</View>}
 <Text id="research-agenda" style={s.heading} minPresenceAhead={70}>Agenda · {shortDate(editionDate(edition))}</Text>
 <View style={s.cards}>{brief.today.map((c,i)=><View key={i} style={s.card} wrap={false}><Text style={s.label}>{c.date?shortDate(c.date)+" · ":""}{pdfText(c.label||"QUÉ MIRAR")}</Text><Text style={s.cardTitle}>{pdfText(c.title)}</Text><Text style={s.cardText}>{pdfText(c.text)}</Text>{c.attribution&&<Text style={s.attribution}>{pdfText(c.attribution)}</Text>}</View>)}</View>
 {sections.map((section,i)=>{const figures=charts.filter(c=>c.section===section.title), lateral=figures.length===1&&figures[0].width/figures[0].height>=1.8&&section.paragraphs.slice(0,2).join(" ").length<=1100;return <React.Fragment key={i}>{section.title&&<Text id={`research-section-${i}`} style={s.heading} minPresenceAhead={lateral?140:40}>{String(i+1).padStart(2,"0")}  {pdfText(section.title)}</Text>}{lateral?<><View style={s.columns} wrap={false}><View style={s.columnText}>{section.paragraphs.slice(0,2).map((paragraph,j)=><Text key={j} style={s.paragraph}>{pdfParagraph(paragraph)}</Text>)}</View><View style={s.columnChart}><Figure chart={figures[0]} width={234}/></View></View>{section.paragraphs.slice(2).map((paragraph,j)=><Text key={j} style={s.paragraph} orphans={3} widows={3}>{pdfParagraph(paragraph)}</Text>)}</>:<>{section.paragraphs.map((paragraph,j)=><Text key={j} style={s.paragraph} orphans={3} widows={3}>{pdfParagraph(paragraph)}</Text>)}{figures.map(c=><Figure key={c.id} chart={c}/>)}</>}</React.Fragment>;})}
 {charts.filter(c=>!matched.has(c.section)).map(c=><Figure key={c.id} chart={c}/>)}
 {macro?.series.length ? <><Text style={s.heading} minPresenceAhead={140}>Macro Lab · contexto con fecha</Text><Text style={s.sub}>Snapshot disponible al publicar: {dateTimeART(macro.generatedAt)} ART. Cada serie conserva su fecha observada; no son cotizaciones en vivo.</Text><View style={s.cards}>{macro.series.map(series=><MacroFigure key={series.id} series={series}/>)}</View>{macro.failures.length>0&&<Text style={s.caption}>Las series retenidas conservan su fecha y están identificadas.</Text>}</>:null}
 </Page>{note&&<Page size="A4" style={s.page} wrap><Header edition={edition}/><Footer/><Text style={s.label}>NUESTRA LECTURA · FA RESEARCH / AMAUTA</Text><Text id="research-strategy" style={[s.title,{marginTop:7}]}>{pdfText(note.title)}</Text><Text style={s.sub}>{shortDate(note.date)} · Información al {dateTimeART(note.cutoff)} ART</Text><Text style={s.lead}>{pdfText(note.intro)}</Text>{note.sections.map((section,i)=><View key={i} style={s.noteSection}><Text style={s.noteHeading} minPresenceAhead={45}>{String(i+1).padStart(2,"0")}  {pdfText(section.title)}</Text><Text style={s.noteText} orphans={3} widows={3}>{pdfParagraph(section.text)}</Text>{groups.strategy.filter(c=>c.section===section.title).map(c=><Figure key={c.id} chart={c}/>)}</View>)}{groups.strategy.filter(c=>!note.sections.some(section=>section.title===c.section)).map(c=><Figure key={c.id} chart={c}/>)}</Page>}</Document>;
}



