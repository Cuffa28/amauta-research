import { editionDate, getStrategyNote, isDataChart, isPublicSource, TICKER_PATTERN, validCharts, type ResearchEdition } from "./research-briefing";
import { agendaMode, openingHeight, PAGE1 } from "./research-pdf-fit";

// Editorial control for the daily, run by the editorial task before queueing a draft.
// It does not judge the analysis: it measures the habits that made the daily read like a
// press summary (length, third-party attributions, defensive "X, no Y" clarifications,
// pasted competitor charts) and the requirements of a client-facing piece.
export type LintLevel = "error" | "aviso";
export type LintFinding = { level: LintLevel; rule: string; detail: string };

export const EDITORIAL_LIMITS = {
  // Same reference as docs/research-editorial-prompt.md (a warning, not a block). Monday editions cover the weekend too.
  bodyWords: { min: 400, max: 600, mondayMax: 800 },
  // Mentions of private houses in visible prose (decision of 15/12): one hard cap, the same in the
  // guide, the self-check and here. Market data goes unattributed (the source stays in `sources`).
  houseMentions: { daily: 3, weekly: 4 },
  // "Qué significa para nuestros clientes", in words.
  clientsWords: { daily: [60, 120], weekly: [80, 120] },
  // "es X, no Y" / "no equivale a" / "no implica": one or two can be precise, more is a tic.
  defensiveClarifications: 3,
  paragraphWords: 75,
  thesisWords: 90, charts: { min: 2, max: 5 },
};

const HOUSES = ["PPI", "StoneX", "Mariva", "Alberdi", "One618", "MNH", "Allaria", "Cohen", "MEGAQM", "Outlier", "1816", "Research for Traders", "Balanz", "Consultatio", "Delphos", "Facimex", "Adcap"];
const DEFENSIVE = /\b(?:no (?:equivale|implica|sustituye|determina|elimina|asegura|permite|permiten|garantiza)|(?:,|:) (?:es|son) [^.,;:]{3,60}, no (?:un|una|el|la|los|las|de|toda|todo)|, no (?:un|una|el|la|toda|todo) (?:dato|resultado|rendimiento|tasa|ley|comparaci[oó]n))\b/gi;

function host(url: string) { try { return new URL(url).hostname; } catch { return "dirección inválida"; } }
export function words(text: string) { return (text.match(/[\p{L}\p{N}][\p{L}\p{N},.%$-]*/gu) || []).length; }

const weekday = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).getUTCDay();
// A Monday edition: published on Monday, or covering a Friday wheel.
export function isMondayEdition(edition: Pick<ResearchEdition, "market_date" | "published_at">) {
  return weekday(editionDate(edition)) === 1 || weekday(edition.market_date) === 5;
}
// First opening of the market week: what the run read in the market calendar (briefing.weeklyOpening);
// only without that flag, the weekday heuristic.
export function isWeeklyOpening(edition: ResearchEdition) {
  const flag = edition.briefing?.weeklyOpening;
  return typeof flag === "boolean" ? flag : isMondayEdition(edition);
}
// Visible prose where mentions of houses are counted: everything a reader sees, except the source
// lines of the visuals ("Fuente: …") and the private `sources` record.
export function visibleProse(edition: ResearchEdition) {
  const b = edition.briefing, n = b?.strategyNote;
  const caption = (c: string) => (c || "").replace(/\bFuentes?:[\s\S]*$/i, "");
  return [edition.title, edition.summary, edition.body, b?.intro,
    ...(b?.metrics || []).flatMap(m => [m.label, m.value, m.context]),
    ...(b?.today || []).flatMap(c => [c.title, c.text]), ...(b?.yesterday || []).flatMap(c => [c.title, c.text]),
    n?.title, n?.intro, n?.thesis, n?.risks, ...(n?.sections || []).flatMap(s => [s.title, s.text]), ...(n?.triggers || []),
    ...(n?.scenarios || []).flatMap(s => [s.name, s.condition, s.action]), ...(n?.positioning || []).flatMap(p => [p.asset, p.tenor, p.why]),
    ...(edition.charts || []).flatMap(c => [c.title, caption(c.caption)])].filter(Boolean).join("\n");
}
export function houseMentions(edition: ResearchEdition) {
  const text = visibleProse(edition);
  return HOUSES.map(h => [h, (text.match(new RegExp(`(?<![\\p{L}\\p{N}])${h.replace(/ /g, "\\s+")}(?![\\p{L}\\p{N}])`, "gu")) || []).length] as const).filter(([, k]) => k > 0);
}
// Numbers as written in Spanish ("1.629", "24,2"), to check that a figure on the cover is backed in the text.
const figures = (s: string) => (s.match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g) || []);
const TICKERS = new RegExp(TICKER_PATTERN.source, "g");
export function findTickers(text: string) { return [...new Set(text.match(TICKERS) || [])]; }

function prose(body: string) {
  return body.split(/\n\s*\n/).map(b => b.trim()).filter(b => b && !/^#{1,6}\s/.test(b) && !/^!\[/.test(b));
}

export function lintEdition(edition: ResearchEdition): LintFinding[] {
  const out: LintFinding[] = [];
  const add = (level: LintLevel, rule: string, detail: string) => out.push({ level, rule, detail });
  const paragraphs = prose(edition.body || "");
  const text = paragraphs.join("\n\n"), total = words(text);

  const max = isMondayEdition(edition) ? EDITORIAL_LIMITS.bodyWords.mondayMax : EDITORIAL_LIMITS.bodyWords.max;
  // Reference, not a cap: material verified information is never cut to fit (criterion of 10/12).
  if (total > max) add("aviso", "extension", `El cuerpo tiene ${total} palabras; la referencia es ${max}${max === EDITORIAL_LIMITS.bodyWords.mondayMax ? " (edición de lunes)" : ""}. Superarla solo para conservar información material verificada, sin repeticiones, y registrar el motivo internamente.`);
  if (total && total < EDITORIAL_LIMITS.bodyWords.min) add("aviso", "extension", `El cuerpo tiene ${total} palabras; la referencia mínima es ${EDITORIAL_LIMITS.bodyWords.min}.`);

  const weekly = isWeeklyOpening(edition);
  const mentions = houseMentions(edition);
  const attributions = mentions.reduce((a, [, n]) => a + n, 0);
  const allowed = weekly ? EDITORIAL_LIMITS.houseMentions.weekly : EDITORIAL_LIMITS.houseMentions.daily;
  if (attributions > allowed) add("error", "voz-propia", `Menciona a terceros ${attributions} veces (${mentions.map(([h, n]) => `${h} ${n}`).join(", ")}); el máximo es ${allowed} ${weekly ? "en la primera apertura de la semana" : "en el diario"} (título, bajada, cuerpo, portada, lectura y gráficos; no cuentan las líneas «Fuente:» ni el registro privado de fuentes). Los datos de mercado van sin atribución; atribuir solo opiniones que Amauta discute.`);
  const doubleSourced = text.match(/seg[uú]n [A-Z][\w]+; [A-Z][\w]+ lo ubica/g);
  if (doubleSourced) add("aviso", "voz-propia", `Mismo dato con dos fuentes: «${doubleSourced[0]}». Elegir una y llevarla al pie.`);

  const defensive = text.match(DEFENSIVE) || [];
  if (defensive.length > EDITORIAL_LIMITS.defensiveClarifications) add("error", "aclaraciones", `${defensive.length} aclaraciones del tipo «es X, no Y» o «no equivale a» (máximo ${EDITORIAL_LIMITS.defensiveClarifications}). Afirmar qué es, no lo que no es.`);

  paragraphs.forEach((p, i) => { const n = words(p); if (n > EDITORIAL_LIMITS.paragraphWords) add("aviso", "densidad", `El párrafo ${i + 1} tiene ${n} palabras (máximo ${EDITORIAL_LIMITS.paragraphWords}).`); });

  const flat = (edition.briefing?.metrics || []).filter(m => !/[+−-]\s?\d|sin cambios|sin variación/i.test(m.context || ""));
  if (flat.length) add("aviso", "metricas", `Métricas sin variación contra el dato anterior: ${flat.map(m => m.label).join(", ")}. Agregarla en context (ej.: «+40 pb», «sin cambios»).`);
  if (!(edition.briefing?.yesterday || []).some(c => c.text?.trim())) add("aviso", "lo-central", "Faltan las tarjetas de «Lo central» (briefing.yesterday): dos o tres síntesis propias, sin copiar la primera oración del cuerpo.");
  const bodyTickers = findTickers([edition.title, edition.summary, text, edition.briefing?.intro || "", ...(edition.briefing?.metrics || []).flatMap(m => [m.label, m.value, m.context]), ...(edition.briefing?.today || []).flatMap(c => [c.title, c.text]), ...(edition.briefing?.yesterday || []).flatMap(c => [c.title, c.text])].join(" "));
  if (bodyTickers.length) add("error", "tickers", `El texto nombra instrumentos por ticker (${bodyTickers.join(", ")}). Nombrarlos por tipo y vencimiento: «Lecap a febrero 2027», «Boncer 2028», «Global 2030».`);

  const titles = (edition.body || "").split("\n").filter(l => /^#{1,3}\s/.test(l)).map(l => l.replace(/^#+\s*/, "").trim());
  if (edition.briefing?.today?.length && titles.some(t => /qu[eé] mirar|agenda/i.test(t))) add("aviso", "repeticion", "El cuerpo tiene una sección de agenda y el briefing ya trae la agenda: se imprimiría dos veces.");

  const charts = validCharts(edition.charts);
  const strategyIds = new Set(edition.briefing?.strategyNote?.chartIds || []);
  const headings = new Set(titles);
  charts.filter(c => !strategyIds.has(c.id) && !headings.has(c.section)).forEach(c => add("error", "grafico-huerfano", `El gráfico ${c.id} tiene section «${c.section}», que no coincide con ningún encabezado del cuerpo (${titles.map(t => `«${t}»`).join(", ")}). Copiar el texto del encabezado carácter por carácter.`));
  const chartTickers = findTickers(charts.flatMap(c => [c.title, c.caption, ...(c.series || []).flatMap(x => [x.name, ...x.points.map(p => p.label || "")]), ...(c.references || []).map(r => r.label), ...(c.events || []).map(e => e.label), c.rangeLabel || "", ...(c.table ? [...c.table.columns, ...c.table.rows.flat()] : []), ...(c.steps || []).flatMap(x => [x.title, x.text || ""])]).join(" "));
  if (chartTickers.length) add("error", "tickers", `Los gráficos usan tickers (${chartTickers.join(", ")}). Etiquetar por vencimiento («16 feb») o tipo.`);
  charts.filter(c => c.kind !== "hbar" && (c.references || []).some(r => /cauci/i.test(r.label))).forEach(c => add("error", "caucion", `El gráfico ${c.id} usa la caución como referencia. La caución se compara solo con fondos money market (gráfico hbar), nunca con la curva de tasa fija.`));
  const perSection = new Map<string, number>(); charts.filter(c => !strategyIds.has(c.id)).forEach(c => perSection.set(c.section, (perSection.get(c.section) || 0) + 1));
  [...perSection].filter(([, n]) => n > 2).forEach(([sec, n]) => add("aviso", "graficos", `La sección «${sec}» tiene ${n} gráficos; el máximo es dos por sección.`));
  if (charts.filter(c => c.kind === "flow").length > 1) add("aviso", "graficos", "Hay más de una cadena (flow). Usar como máximo una, y solo si la secuencia es la noticia del día.");
  const images = charts.filter(c => !isDataChart(c));
  if (images.length) add("error", "grafico-no-nativo", `${images.length} gráfico(s) son imágenes (${images.map(c => c.id).join(", ")}). El informe solo lleva visuales dibujados por Amauta con datos: curve, line, bar, hbar, range, timeline, table o flow.`);
  if ((edition.charts || []).length > EDITORIAL_LIMITS.charts.max) add("aviso", "graficos", `El informe tiene ${(edition.charts || []).length} gráficos; el máximo es ${EDITORIAL_LIMITS.charts.max}. Quedarse con los que sostienen una decisión.`);
  charts.filter(c => c.source && !isPublicSource(c.source)).forEach(c => add("error", "fuente-privada", `El gráfico ${c.id} enlaza a una dirección privada (${host(c.source)}).`));
  // Page 1 of the PDF: the opening has to fit beside the rail, or cards land alone on page 2.
  const fit = agendaMode(edition);
  // Today's events never shrink to fit (A12): if they do not fit, the opening has to be shortened.
  // The estimate runs up to ~40 pt short or long against the rendered PDF: within that band the
  // rendered check (scripts/check-research-pdf.mjs) decides and blocks a spilled opening.
  if (!fit.fits && openingHeight(edition, "link") > PAGE1.content) add("error", "portada", "La portada no entra en la página 1 con los eventos de hoy completos: acortar la bajada, «Lo central» o los textos de la agenda de hoy. La agenda nunca se recorta.");
  else if (!fit.fits) add("aviso", "portada", "La portada queda al límite de la página 1 con los eventos de hoy completos. Decide el control de armado del PDF: si la portada se pasa, es error y hay que acortar la bajada, «Lo central» o los textos de la agenda de hoy. La agenda nunca se recorta.");
  else if (fit.mode !== "full") add("aviso", "portada", `Los próximos días van ${fit.mode === "continued" ? "en una línea cada uno en la portada y" : "solo enlazados en la portada y"} con su detalle completo en «Agenda · próximos días», al final del análisis.`);
  if (!edition.published_at) add("aviso", "fecha-edicion", "Sin published_at, el PDF fecha la edición en la rueda y manda los eventos de hoy a «Próximos días». En el archivo de trabajo, poner la publicación prevista (08:45 ART del día de edición).");

  // A5: required structure. These block queueing; they say nothing about whether the numbers are
  // right (that is scripts/research-calc.mjs).
  if (!(edition.sources || []).length) add("error", "fuentes", "La edición no tiene fuentes (sources vacío): el publicador la rechaza y no se puede auditar. Registrar cada original con URL, fecha y estado de lectura.");
  if (!edition.briefing?.strategyNote) add("error", "lectura", "Falta la lectura (briefing.strategyNote): tesis, preferencias, escenarios, disparadores, «Qué significa para nuestros clientes» y «Para nosotros».");
  // Figures on the cover have to be backed in the text: a "972000 pb" against "972" in the body blocks.
  const backing = [edition.body, edition.briefing?.strategyNote ? JSON.stringify(edition.briefing.strategyNote) : "", ...(edition.charts || []).map(c => JSON.stringify([c.title, c.caption, c.series, c.table]))].join(" ");
  (edition.briefing?.metrics || []).forEach(m => figures(m.value).filter(f => !backing.includes(f)).forEach(f => add("error", "cifras", `La portada dice «${m.label}: ${m.value}» y ${f} no aparece en el cuerpo, la lectura ni los gráficos. Una cifra de portada tiene que salir del mismo dato que el texto.`)));
  // Visuals (decision of 15/12): two; one only with a recorded failure that prevents the second; zero blocks.
  const nVisuals = validCharts(edition.charts).length, exc = edition.briefing?.visualException;
  const excOk = !!(exc && exc.fuente?.trim() && exc.fecha?.trim() && exc.motivo?.trim() && exc.afectado?.trim());
  if (nVisuals === 0) add("error", "visuales", "La edición no tiene visuales: cero bloquea siempre.");
  else if (nVisuals === 1 && !excOk) add("error", "visuales", "Hay un solo visual. Se admite solo con briefing.visualException completo (fuente caída o atrasada, fecha, motivo y qué visual quedó afectado). Si el segundo visual es posible, rige el mínimo de dos.");
  else if (nVisuals === 1) add("aviso", "visuales", `Un solo visual por excepción registrada: ${exc!.fuente} (${exc!.fecha}) · ${exc!.motivo}. Afectado: ${exc!.afectado}.`);
  else if (exc) add("aviso", "visuales", "Hay excepción de visual registrada pero la edición tiene dos o más: quitar visualException.");
  // Caución compares only with money market funds (rule of the guide; the map of sources was fixed).
  const allProse = visibleProse(edition);
  allProse.split(/(?<=[.!?])\s+/).filter(sen => /cauci[oó]n/i.test(sen) && /plazo fijo|lecap|boncap|letras? del tesoro|cuentas? remunerad/i.test(sen) && /\b(contra|frente a|vs\.?|m[aá]s que|menos que|le gana|rinde m[aá]s|conviene)\b/i.test(sen))
    .forEach(sen => add("error", "caucion", `Compara la caución con plazo fijo, Lecap o cuentas remuneradas: «${sen.slice(0, 110)}». La caución se compara solo con fondos money market (tres fondos y su promedio).`));

  const note = getStrategyNote(edition);
  if (edition.briefing?.strategyNote && !note) {
    const raw = edition.briefing.strategyNote, missing = [!raw.thesis && "tesis", !raw.positioning?.length && "preferencias", !raw.scenarios?.length && "escenarios", !raw.triggers?.length && "disparadores", !raw.sections?.length && "secciones"].filter(Boolean);
    add("error", "lectura", `La lectura no pasa la validación${missing.length ? `: falta ${missing.join(", ")}` : " (tickers en el posicionamiento, campos vacíos o rueda distinta)"}. No se imprimiría.`);
  }
  if (note) {
    if (!note.thesis) add("error", "lectura", "Falta la tesis de la lectura (thesis): una postura afirmada en 2–4 oraciones.");
    else if (words(note.thesis) > EDITORIAL_LIMITS.thesisWords) add("aviso", "lectura", `La tesis tiene ${words(note.thesis)} palabras (máximo ${EDITORIAL_LIMITS.thesisWords}).`);
    if (!note.positioning?.length) add("error", "lectura", "Falta la tabla de posicionamiento por clase de activo, plazo y moneda.");
    if (!note.scenarios?.length) add("error", "lectura", "Faltan los escenarios de la lectura (condición y acción por eje).");
    if (!note.triggers?.length) add("error", "lectura", "Faltan los disparadores («Qué cambiaría nuestra visión»).");
    const clients = note.sections.find(sec => /qu[eé] significa para nuestros clientes/i.test(sec.title));
    const forUs = note.sections.find(sec => /^para nosotros$/i.test(sec.title.trim()));
    if (!clients) add("error", "lectura", "Falta «Qué significa para nuestros clientes» en la lectura.");
    else { const [lo, hi] = weekly ? EDITORIAL_LIMITS.clientsWords.weekly : EDITORIAL_LIMITS.clientsWords.daily, nw = words(clients.text); if (nw < lo || nw > hi) add("error", "lectura", `«Qué significa para nuestros clientes» tiene ${nw} palabras; ${weekly ? "en la primera apertura de la semana" : "en el diario"} van de ${lo} a ${hi}.`); }
    if (!forUs) add("error", "lectura", "Falta «Para nosotros» en la lectura (obligatorio y distinto de «Qué significa para nuestros clientes»).");
    const all = [note.thesis, note.intro, ...note.sections.map(s => s.text), ...(note.triggers || []), ...(note.scenarios || []).flatMap(s => [s.condition, s.action])].join(" ");
    const ticker = all.match(TICKER_PATTERN);
    if (ticker) add("error", "cnv", `La lectura nombra un instrumento (${ticker[0]}). Expresar la preferencia por clase de activo, plazo y moneda.`);
    const hedges = (all.match(/\b(?:podr[ií]a|podr[ií]an|puede|pueden|si esperamos|depender[aá])\b/gi) || []).length;
    const sentences = all.split(/[.!?]\s/).length;
    if (sentences && hedges / sentences > 0.35) add("aviso", "conviccion", `${hedges} condicionales en ${sentences} oraciones de la lectura: afirmar la preferencia y llevar las condiciones a los escenarios.`);
  }
  return out;
}
