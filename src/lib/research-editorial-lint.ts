import { editionDate, getStrategyNote, isDataChart, isPublicSource, TICKER_PATTERN, validCharts, type ResearchEdition } from "./research-briefing";
import { agendaMode } from "./research-pdf-fit";

// Editorial control for the daily, run by the editorial task before queueing a draft.
// It does not judge the analysis: it measures the habits that made the daily read like a
// press summary (length, third-party attributions, defensive "X, no Y" clarifications,
// pasted competitor charts) and the requirements of a client-facing piece.
export type LintLevel = "error" | "aviso";
export type LintFinding = { level: LintLevel; rule: string; detail: string };

export const EDITORIAL_LIMITS = {
  // Same reference as docs/research-editorial-prompt.md (a warning, not a block). Monday editions cover the weekend too.
  bodyWords: { min: 400, max: 600, mondayMax: 800 },
  // Market data goes unattributed in the text (the source stays in `sources`).
  attributionsPer100Words: 1.2,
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

  const mentions = HOUSES.map(h => [h, (text.match(new RegExp(`\\b${h.replace(/ /g, "\\s+")}\\b`, "g")) || []).length] as const).filter(([, n]) => n > 0);
  const attributions = mentions.reduce((a, [, n]) => a + n, 0);
  const allowed = Math.ceil(total / 100 * EDITORIAL_LIMITS.attributionsPer100Words);
  if (attributions > allowed) add("error", "voz-propia", `Menciona a terceros ${attributions} veces (${mentions.map(([h, n]) => `${h} ${n}`).join(", ")}); el máximo para ${total} palabras es ${allowed}. Los datos de mercado van sin atribución; atribuir solo opiniones que Amauta discute.`);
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
  if (!charts.some(isDataChart)) add("aviso", "graficos", "El informe no tiene gráficos propios.");
  if ((edition.charts || []).length > EDITORIAL_LIMITS.charts.max) add("aviso", "graficos", `El informe tiene ${(edition.charts || []).length} gráficos; el máximo es ${EDITORIAL_LIMITS.charts.max}. Quedarse con los que sostienen una decisión.`);
  charts.filter(c => c.source && !isPublicSource(c.source)).forEach(c => add("error", "fuente-privada", `El gráfico ${c.id} enlaza a una dirección privada (${host(c.source)}).`));
  // Page 1 of the PDF: the opening has to fit beside the rail, or cards land alone on page 2.
  const fit = agendaMode(edition);
  if (!fit.fits) add("aviso", "portada", "La portada no entra en la página 1 ni con la agenda solo en títulos: acortar la bajada, «Lo central» o la cantidad de eventos de la agenda.");
  else if (fit.mode !== "full") add("aviso", "portada", `La portada no entra completa en la página 1: la agenda ${fit.mode === "compact" ? "entera" : "de los próximos días"} se imprime solo con títulos. Si el detalle importa, acortar «Lo central» o la bajada.`);
  if (!edition.published_at) add("aviso", "fecha-edicion", "Sin published_at, el PDF fecha la edición en la rueda y manda los eventos de hoy a «Próximos días». En el archivo de trabajo, poner la publicación prevista (08:45 ART del día de edición).");

  const note = getStrategyNote(edition);
  if (edition.briefing?.strategyNote && !note) add("error", "lectura", "La nota de lectura no pasa la validación (tickers en el posicionamiento, campos vacíos o rueda distinta): no se imprimiría.");
  if (note) {
    if (!note.thesis) add("error", "lectura", "Falta la tesis de la lectura (thesis): una postura afirmada en 2–4 oraciones.");
    else if (words(note.thesis) > EDITORIAL_LIMITS.thesisWords) add("aviso", "lectura", `La tesis tiene ${words(note.thesis)} palabras (máximo ${EDITORIAL_LIMITS.thesisWords}).`);
    if (!note.positioning?.length) add("error", "lectura", "Falta la tabla de posicionamiento por clase de activo, plazo y moneda.");
    const all = [note.thesis, note.intro, ...note.sections.map(s => s.text), ...(note.triggers || []), ...(note.scenarios || []).flatMap(s => [s.condition, s.action])].join(" ");
    const ticker = all.match(TICKER_PATTERN);
    if (ticker) add("error", "cnv", `La lectura nombra un instrumento (${ticker[0]}). Expresar la preferencia por clase de activo, plazo y moneda.`);
    const hedges = (all.match(/\b(?:podr[ií]a|podr[ií]an|puede|pueden|si esperamos|depender[aá])\b/gi) || []).length;
    const sentences = all.split(/[.!?]\s/).length;
    if (sentences && hedges / sentences > 0.35) add("aviso", "conviccion", `${hedges} condicionales en ${sentences} oraciones de la lectura: afirmar la preferencia y llevar las condiciones a los escenarios.`);
  }
  return out;
}
