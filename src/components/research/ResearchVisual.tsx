"use client";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { dateTimeART, editionDate, getBriefing, getStrategyNote, researchChartGroups, selectedMacro, researchSections, shortDate, isDataChart, isPublicSource, dataDateLabel, type ResearchChart, type ResearchEdition } from "@/lib/research-briefing";
import ResearchDataChart from "./ResearchDataChart";
import MacroChart from "./MacroChart";
import styles from "./research.module.css";

export default function ResearchVisual({ edition }: { edition: ResearchEdition }) {
  const [tab, setTab] = useState(2);
  const [expanded, setExpanded] = useState<ResearchChart | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [destination, setDestination] = useState<string | null>(null);
  const briefing = getBriefing(edition), note = getStrategyNote(edition), macro = selectedMacro(edition), groups = researchChartGroups(edition), charts = groups.daily, publication = editionDate(edition);
  const tabs = ["En una mirada", "Agenda de la edición", "Informe completo"];
  const sections = researchSections(edition.body);
  function navigate(id: string) {
    setTab(id === "research-agenda" ? 1 : id === "research-strategy" ? 0 : 2);
    setDestination(id);
  }
  useEffect(() => {
    function fromHash() {
      const id = window.location.hash.slice(1);
      if (/^research-section-\d+$/.test(id) || id === "research-agenda" || id === "research-strategy") navigate(id);
    }
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  useEffect(() => {
    if (!destination) return;
    const target = document.getElementById(destination);
    if (target) {
      if (target instanceof HTMLDetailsElement) target.open = true;
      const disclosure = target.querySelector("details");
      if (disclosure) disclosure.open = true;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
    setDestination(null);
  }, [destination, tab]);
  function openChart(chart: ResearchChart) { setExpanded(chart); dialog.current?.showModal(); }
  return <div data-research-visual className={styles.editorialReader}>
    <nav className={styles.miniIndex} aria-label="En este informe"><span className={styles.eyebrow}>EN ESTE INFORME</span><ol>{sections.filter(s => !/agenda|qué mirar|que mirar/i.test(s.title)).map(s => { const i = sections.indexOf(s); return <li key={i}><a href={`#research-section-${i}`} onClick={e => { e.preventDefault(); window.history.pushState(null, "", `#research-section-${i}`); navigate(`research-section-${i}`); }}><b>{String(i + 1).padStart(2, "0")}</b>{s.title}</a></li>; })}<li><a href="#research-agenda" onClick={e => { e.preventDefault(); window.history.pushState(null, "", "#research-agenda"); navigate("research-agenda"); }}>Qué mirar · Agenda</a></li>{note && <li><a href="#research-strategy" onClick={e => { e.preventDefault(); window.history.pushState(null, "", "#research-strategy"); navigate("research-strategy"); }}>Escenarios y riesgos</a></li>}</ol></nav>
    <div className={styles.readerContent}>
    <div className={styles.editorialOverview}>
      <div className={styles.leadBlock}><span className={styles.eyebrow}>LA CLAVE DE LA RUEDA</span><p className={styles.signal}>{briefing.intro}</p></div>
      {briefing.metrics.length > 0 && <div className={styles.metrics}>{briefing.metrics.map(m => <div className={styles.metric} key={m.label}><span>{m.label}</span><strong>{m.value}</strong><small>{m.context}</small></div>)}</div>}
    </div>
    <div className={styles.tabs} role="tablist" aria-label="Vistas del informe">{tabs.map((label, i) => <button key={label} id={`research-tab-${i}`} role="tab" aria-selected={tab === i} aria-controls={`research-panel-${i}`} tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)} onKeyDown={e => {
      const next = e.key === "ArrowRight" ? (i + 1) % 3 : e.key === "ArrowLeft" ? (i + 2) % 3 : e.key === "Home" ? 0 : e.key === "End" ? 2 : null;
      if (next !== null) { e.preventDefault(); setTab(next); document.getElementById(`research-tab-${next}`)?.focus(); }
    }}>{label}</button>)}</div>
    <section id="research-panel-0" role="tabpanel" aria-labelledby="research-tab-0" hidden={tab !== 0}>
      <div className={styles.openingGrid}>
        <section><h2 className={styles.sectionTitle}>Qué pasó · {shortDate(edition.market_date)}</h2><div className={styles.openingCards}>{briefing.yesterday.map((card, i) => <section className={styles.topic} key={i}><span className={styles.eyebrow}>{card.label || "CIERRE ANTERIOR"}</span><h3>{card.title}</h3><p>{card.text}</p>{card.attribution && <small>{card.attribution}</small>}</section>)}</div></section>
        <section><h2 className={styles.sectionTitle}>Qué mirar · {shortDate(publication)}</h2><p className={styles.caption}>Agenda y expectativas al corte de esta edición.</p><div className={styles.openingCards}>{briefing.today.slice(0, 2).map((card, i) => <section className={styles.event} key={i}><span className={styles.eyebrow}>{card.date ? `${shortDate(card.date)} · ` : ""}{card.label || "AGENDA"}</span><h3>{card.title}</h3><p>{card.text}</p>{card.attribution && <small>{card.attribution}</small>}</section>)}</div>{briefing.today.length > 2 && <button className={styles.agendaLink} onClick={() => { setTab(1); document.getElementById("research-tab-1")?.focus(); }}>Ver agenda completa ({briefing.today.length}) →</button>}{!briefing.today.length && <p className={styles.caption}>Sin agenda separada en esta edición.</p>}</section>
      </div>
      {charts.length > 0 && <><h2 className={styles.sectionTitle}>La evidencia en gráficos</h2><div className={styles.chartGrid}>{charts.map(c => <figure className={styles.chartCard} key={c.id}><h3 className={styles.chartTitle}>{c.title}</h3><button aria-label={`Ampliar: ${c.title}`} onClick={() => openChart(c)}>{isDataChart(c) ? <ResearchDataChart chart={c}/> : <img src={c.image} alt={c.title} width={c.width} height={c.height} />}<span>Ampliar gráfico ↗</span></button><figcaption>{c.caption} {isPublicSource(c.source) && <a href={c.source} target="_blank" rel="noopener noreferrer">{isDataChart(c) ? `Elaboración FA Research · ${dataDateLabel(c.date)}` : `Original · ${c.date} · p. ${c.page}`} ↗</a>}</figcaption></figure>)}</div></>}
    </section>
    <section id="research-panel-1" role="tabpanel" aria-labelledby="research-tab-1" hidden={tab !== 1}>
      <div id="research-agenda" tabIndex={-1} className={styles.anchorTarget}/>
      <h2 className={styles.sectionTitle}>Qué mirar · {shortDate(publication)}</h2><p className={styles.caption}>Expectativas y agenda al corte del informe; no son resultados observados. Al consultar el archivo, estas fechas corresponden a la edición elegida.</p>
      <div className={styles.topicGrid}>{briefing.today.map((card, i) => <section className={styles.event} key={i}>{card.date && <time dateTime={card.date}>{shortDate(card.date)}</time>}<span className={styles.eyebrow}>{card.label || "AGENDA"}</span><h3>{card.title}</h3><p>{card.text}</p>{card.attribution && <small>{card.attribution}</small>}</section>)}</div>
      {!briefing.today.length && <p>No se registró una agenda separada en esta edición. Consultá el informe completo.</p>}
    </section>
    <section id="research-panel-2" role="tabpanel" aria-labelledby="research-tab-2" hidden={tab !== 2} className={styles.body}>
      {sections.map((s, i) => { const figures = charts.filter(c => c.section === s.title); const lateral = figures.length === 1 && figures[0].width / figures[0].height >= 1.8; return <section id={`research-section-${i}`} tabIndex={-1} className={styles.anchorTarget} key={i}><h2 className={styles.articleHeading}><span className={styles.sectionNumber}>{String(i + 1).padStart(2, "0")}</span>{s.title}</h2><div className={lateral ? styles.sectionColumns : undefined}><div><ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>, img: () => null }}>{s.blocks.join("\n\n")}</ReactMarkdown></div>{figures.length > 0 && <div className={styles.sectionFigures}>{figures.map(c => <figure className={styles.chartCard} key={c.id}><h3 className={styles.chartTitle}>{c.title}</h3><button aria-label={`Ampliar: ${c.title}`} onClick={() => openChart(c)}>{isDataChart(c) ? <ResearchDataChart chart={c}/> : <img src={c.image} alt={c.title} width={c.width} height={c.height}/>}<span>Ampliar gráfico ↗</span></button><figcaption>{c.caption}{isPublicSource(c.source) && <a href={c.source} target="_blank" rel="noopener noreferrer">{isDataChart(c) ? `Elaboración FA Research · ${dataDateLabel(c.date)}` : `Original · ${c.date} · p. ${c.page}`} ↗</a>}</figcaption></figure>)}</div>}</div></section>; })}
    </section>
    {note&&<section id="research-strategy" tabIndex={-1} className={`${styles.body} ${styles.strategyPanel}`}><span className={styles.eyebrow}>NUESTRA LECTURA · FA RESEARCH / AMAUTA</span><details open><summary>Escenarios y riesgos <span className={styles.noteHint}>Escenarios de trabajo, riesgos y condiciones a seguir</span></summary>{note.thesis ? <p className={styles.noteIntro}><b>La tesis.</b> {note.thesis}</p> : <p className={styles.noteIntro}>{note.intro}</p>}<p className={styles.caption}>Información al {dateTimeART(note.cutoff)} ART</p>
      {note.positioning?.length ? <><h3>Preferencias de trabajo</h3><p className={styles.caption}>Lectura de trabajo de FA Research para el equipo: no son recomendaciones ni posiciones aprobadas. La decisión es de cada asesor con su cliente.</p><div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}><thead><tr>{["Clase de activo", "Preferencia", "Plazo", "Por qué"].map(h => <th key={h} style={{ textAlign: "left", color: "#621044", borderBottom: "1px solid #231F20", padding: "6px 8px" }}>{h}</th>)}</tr></thead><tbody>{note.positioning.map((p, i) => <tr key={i} style={{ borderBottom: "1px solid #EAE5E7" }}><td style={{ padding: "6px 8px", fontWeight: 700 }}>{p.asset}</td><td style={{ padding: "6px 8px" }}><span style={{ fontWeight: 700, padding: "1px 6px", background: p.stance === "Sobreponderar" ? "#F3CF11" : p.stance === "Subponderar" ? "#621044" : "#EAE5E7", color: p.stance === "Subponderar" ? "#FFFFFF" : "#231F20" }}>{p.stance}</span></td><td style={{ padding: "6px 8px" }}>{p.tenor}</td><td style={{ padding: "6px 8px" }}>{p.why}</td></tr>)}</tbody></table></div></> : null}
      {note.scenarios?.length ? <><h3>Escenarios</h3><div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}><thead><tr>{["Escenario", "Qué tiene que pasar", "Qué hacemos"].map(h => <th key={h} style={{ textAlign: "left", color: "#621044", borderBottom: "1px solid #231F20", padding: "6px 8px" }}>{h}</th>)}</tr></thead><tbody>{note.scenarios.map((x, i) => <tr key={i} style={{ borderBottom: "1px solid #EAE5E7" }}><td style={{ padding: "6px 8px", fontWeight: 700 }}>{x.name}</td><td style={{ padding: "6px 8px" }}>{x.condition}</td><td style={{ padding: "6px 8px" }}>{x.action}</td></tr>)}</tbody></table></div></> : null}
      {note.triggers?.length ? <><h3>Qué cambiaría nuestra visión</h3><ul>{note.triggers.map((t, i) => <li key={i}>{t}</li>)}</ul></> : null}<div className={styles.strategySections}>{note.sections.map((section,i)=><section key={i}><h3><span className={styles.sectionNumber}>{String(i + 1).padStart(2, "0")}</span>{section.title}</h3>{section.text.split(/\n\s*\n/).map((text,j)=><p key={j}>{text}</p>)}</section>)}</div>{groups.strategy.map(c=><figure className={styles.chartCard} key={c.id}><button aria-label={`Ampliar: ${c.title}`} onClick={()=>openChart(c)}>{isDataChart(c) ? <ResearchDataChart chart={c}/> : <img src={c.image} alt={c.title} width={c.width} height={c.height}/>}<span>Ampliar gráfico ↗</span></button><figcaption>{c.caption} {isPublicSource(c.source) && <a href={c.source} target="_blank" rel="noopener noreferrer">Datos de referencia · {c.date} ↗</a>}</figcaption></figure>)}{note.risks && <p className={styles.caption}>Riesgos: {note.risks}</p>}</details></section>}
    {macro?.series.length ? <section className={styles.macroSection}><div className={styles.sectionHeader}><h2>Macro Lab · contexto del informe</h2><a href="/macro">Explorar Macro Lab ↗</a></div>
      <p className={styles.caption}>Snapshot disponible al publicar: {dateTimeART(macro.generatedAt)} ART. Cada serie conserva su fecha observada; no son precios en vivo.</p><div className={styles.macroGrid}>{macro.series.map(s => <MacroChart key={s.id} series={s} />)}</div>{macro.failures.length > 0 && <p className={styles.caption}>El snapshot registra descargas fallidas. Las series retenidas se identifican junto a cada dato.</p>}
    </section>:null}
    <dialog ref={dialog} className={styles.dialog} onClose={() => setExpanded(null)} aria-label={expanded?.title || "Gráfico ampliado"}><button className={styles.closeDialog} onClick={() => dialog.current?.close()} autoFocus>Cerrar gráfico ×</button>{expanded && <><h2>{expanded.title}</h2>{isDataChart(expanded) ? <ResearchDataChart chart={expanded}/> : <img src={expanded.image} alt={expanded.title} />}<p>{expanded.caption}</p>{isPublicSource(expanded.source) && !isDataChart(expanded) && <a href={expanded.source} target="_blank" rel="noopener noreferrer">Documento original ↗</a>}</>}</dialog>
    </div>
  </div>;
}
