const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const cache = {};
function load(name) {
  const file = 'src/lib/' + name.replace('./', '') + '.ts';
  if (cache[file]) return cache[file].exports;
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = cache[file] = { exports: {} };
  new Function('require', 'module', 'exports', code)(n => n.startsWith('./') ? load(n) : require(n), mod, mod.exports);
  return mod.exports;
}
const { chartOrigin, printableCharts, isPublicSource, validCharts, getStrategyNote, CNV_DISCLAIMER } = load('./research-briefing');
const { dataChartLayout, niceStep, fixed } = load('./research-chart');
const { lintEdition } = load('./research-editorial-lint');
const { isAgendaSection } = load('./research-pdf-layout');

const png = 'data:image/png;base64,AAAA';
const capture = (id, source) => ({ id, source, image: png, width: 1200, height: 600, title: id, caption: '', date: '2026-12-10', page: 9, section: '' });
const curve = { id: 'fa-curve', kind: 'curve', title: 'Tasa fija', caption: '', source: 'https://www.byma.com.ar/', date: '2026-12-10', page: 0, image: '', width: 0, height: 0, section: '', series: [{ name: 'Lecaps', points: [{ x: 2.2, y: 2.12, label: 'feb-27' }, { x: 7.2, y: 2.46, label: 'jul-27' }] }] };

test('The PDF prints only charts drawn from data, never images (brokers or official PDFs)', () => {
  const charts = [capture('ppi', 'https://cdn1.portfoliopersonal.com/Attachs/24907.pdf'), capture('ipcba', 'https://www.estadisticaciudad.gob.ar/x.pdf'), curve];
  assert.deepEqual(charts.map(chartOrigin), ['tercero', 'oficial', 'amauta']);
  assert.deepEqual(printableCharts(charts).map(c => c.id), ['fa-curve']);
});

test('Private links (Gmail, ChatGPT, Drive) are never treated as public sources', () => {
  for (const url of ['https://mail.google.com/mail/u/?authuser=x#all/1', 'https://chatgpt.com/space/page_1', 'https://drive.google.com/file/d/1', 'http://example.com', 'nada']) assert.equal(isPublicSource(url), false, url);
  assert.equal(isPublicSource('https://www.bcra.gob.ar/x.pdf'), true);
  assert.equal(chartOrigin(capture('gmail', 'https://mail.google.com/mail/u/#all/1')), 'tercero');
});

test('Data charts of every kind validate; malformed ones are rejected', () => {
  const line = { ...curve, id: 'l', kind: 'line', series: [{ name: 'IPC', points: [{ x: '2026-09-01', y: 1.9 }, { x: '2026-10-01', y: 2.2 }] }] };
  const bar = { ...curve, id: 'b', kind: 'bar', series: [{ name: 'IPCBA', points: [{ label: 'Estacionales', y: -4.4 }, { label: 'Nivel general', y: 1.6, highlight: true }] }] };
  assert.deepEqual(validCharts([curve, line, bar]).map(c => c.id), ['fa-curve', 'l', 'b']);
  for (const bad of [{ ...curve, series: [{ name: 'x', points: [{ x: 'a', y: 1 }] }] }, { ...curve, series: [] }, { ...line, series: [{ name: 'x', points: [{ x: '10/2026', y: 1 }] }] }, { ...bar, series: [{ name: 'x', points: [{ y: 1 }] }] }, { ...curve, references: [{ value: 'x', label: 'c' }] }])
    assert.deepEqual(validCharts([bad]), []);
});

const lecaps = { ...curve, decimals: 2, references: [{ value: 1.99, label: 'Caución 1 día' }], series: [{ name: 'Lecaps', points: [['15 ene', 1.1, 2.02], ['29 ene', 1.6, 2.08], ['16 feb', 2.2, 2.12], ['26 feb', 2.5, 2.12], ['30 abr', 4.6, 2.29], ['31 may', 5.7, 2.39], ['30 jun', 6.7, 2.40], ['16 jul', 7.2, 2.46]].map(([label, x, y]) => ({ label, x, y })) }] };
const boxesOverlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('Curve labels carry the value, never overlap each other, and stay inside the plot', () => {
  const l = dataChartLayout(lecaps, 446, 187, 6.6);
  assert.equal(l.labels.length, 8);
  assert.equal(l.labels[2].text, '16 feb (2,12%)');
  for (let i = 0; i < l.labels.length; i++) for (let j = i + 1; j < l.labels.length; j++) assert.ok(!boxesOverlap(l.labels[i].box, l.labels[j].box), `${l.labels[i].text} / ${l.labels[j].text}`);
  for (const lab of l.labels) { assert.ok(lab.box.x >= l.plot.left && lab.box.x + lab.box.w <= l.plot.right + 1); assert.ok(!boxesOverlap(lab.box, l.references[0].label.box)); }
});

test('Y ticks use one fixed decimal and the reference level is a line, not a point', () => {
  const l = dataChartLayout(lecaps, 446, 187, 6.6);
  assert.ok(l.yTicks.every(t => /^\d+,\d%$/.test(t.text)), l.yTicks.map(t => t.text).join(' '));
  assert.ok(l.yTicks.some(t => t.text === '2,0%'));
  assert.equal(l.references[0].text, 'Caución 1 día · 2,0%');
  assert.ok(l.references[0].y > l.series[0].points[0].cy);
  assert.equal(fixed(2, 1), '2,0');
});

test('Bars start at zero, support negatives and label every value', () => {
  const bar = { ...curve, kind: 'bar', decimals: 1, series: [{ name: 'IPCBA', points: [{ label: 'Estacionales', y: -4.4 }, { label: 'Bienes', y: 0.5 }, { label: 'Nivel general', y: 1.6, highlight: true }] }] };
  const l = dataChartLayout(bar, 446, 160, 6.6);
  assert.equal(l.bars.length, 3); assert.ok(l.bars[0].negative); assert.ok(l.bars[2].highlight);
  assert.ok(Math.abs(l.bars[1].y + l.bars[1].h - l.zero) < 0.01 && Math.abs(l.bars[0].y - l.zero) < 0.01);
  assert.deepEqual(l.labels.map(x => x.text), ['-4,4%', '0,5%', '1,6%']);
  assert.deepEqual(l.xTicks.map(x => x.text), ['Estacionales', 'Bienes', 'Nivel general']);
});

test('Dated lines place month ticks and label the last observation', () => {
  const line = { ...curve, kind: 'line', decimals: 1, series: [{ name: 'IPC', points: Array.from({ length: 13 }, (_, i) => ({ x: new Date(Date.UTC(2025, 9 + i, 1)).toISOString().slice(0, 10), y: 2 + Math.sin(i) / 2 })) }] };
  const l = dataChartLayout(line, 446, 187, 6.6);
  assert.equal(l.xTicks[l.xTicks.length - 1].text, 'oct-26'); assert.equal(l.xTicks[0].text, 'oct-25');
  assert.equal(l.labels.length, 1);
  assert.equal(dataChartLayout({ ...curve, series: [] }, 100, 100, 6), null);
  assert.equal(niceStep(0.44), 0.1);
});

const note = { title: 'Extender tasa fija', market_date: '2026-12-10', date: '2026-12-11', cutoff: '2026-12-11T13:22:00Z', status: 'working', intro: 'Lectura.', sections: [{ title: 'Por qué ahora', text: 'Texto.' }],
  thesis: 'Preferimos tomar plazo en tasa fija con el excedente.', positioning: [{ asset: 'Pesos · tasa fija', stance: 'Sobreponderar', tenor: 'Hasta mediados de 2027', why: 'El quiebre de 2,58% mensual supera el 2,0% de la caución.' }],
  scenarios: [{ name: 'Base', condition: 'Renovación cercana al 100%.', action: 'Extendemos.' }], triggers: ['IPC por encima de 2,0%: pasamos a CER.'] };

test('Positioning is by asset class: a ticker invalidates the note (CNV framework)', () => {
  assert.equal(getStrategyNote({ market_date: '2026-12-10', briefing: { strategyNote: note } }), note);
  for (const why of ['Preferimos S16L7 sobre S16F7.', 'El GD30 rinde 17%.', 'TZX28 a CER+12%.']) {
    assert.equal(getStrategyNote({ market_date: '2026-12-10', briefing: { strategyNote: { ...note, positioning: [{ ...note.positioning[0], why }] } } }), null, why);
  }
  assert.equal(getStrategyNote({ market_date: '2026-12-10', briefing: { strategyNote: { ...note, positioning: [{ ...note.positioning[0], stance: 'Comprar' }] } } }), null);
  assert.equal(getStrategyNote({ market_date: '2026-12-10', briefing: { strategyNote: { ...note, scenarios: [] } } }), null);
});

test('The CNV notice names the registration and the non-recommendation clause', () => {
  assert.match(CNV_DISCLAIMER, /CNV/); assert.match(CNV_DISCLAIMER, /1029/); assert.match(CNV_DISCLAIMER, /no constituye/);
  const pdf = fs.readFileSync('src/components/pdf/ResearchPDF.tsx', 'utf8');
  assert.match(pdf, /<Disclaimer\/>/);
});

test('Agenda sections are recognized so the PDF does not print the agenda twice', () => {
  assert.ok(isAgendaSection('Qué mirar en la apertura del 11/12')); assert.ok(isAgendaSection('Agenda'));
  assert.ok(!isAgendaSection('Dólar contenido, sin compras del BCRA'));
});

test('Editorial control flags a press-summary daily and passes a research daily', () => {
  const words = n => Array.from({ length: n }, (_, i) => 'palabra' + i).join(' ');
  const dirty = { market_date: '2026-12-10', title: 't', summary: '', coverage: '', sources: [], charts: [capture('ppi', 'https://cdn1.portfoliopersonal.com/a.pdf')],
    body: '## Pesos\n\n' + Array.from({ length: 10 }, () => 'El dato según PPI subió; StoneX lo ubica igual. La variación no equivale a compras. Es una estimación, no un dato. ' + words(60)).join('\n\n'),
    briefing: { version: 1, intro: 'x', metrics: [], yesterday: [], today: [], strategyNote: { ...note, thesis: undefined, positioning: undefined } } };
  const rules = lintEdition(dirty).filter(f => f.level === 'error').map(f => f.rule);
  for (const r of ['voz-propia', 'aclaraciones', 'lectura', 'grafico-no-nativo']) assert.ok(rules.includes(r), r);
  const clean = { ...dirty, charts: [{ ...curve, section: 'Pesos' }], body: '## Pesos\n\n' + ['La curva de tasa fija paga más que la caución.', words(60)].join(' ') + '\n\n' + Array.from({ length: 6 }, () => 'Seguimos prefiriendo plazo. ' + words(60)).join('\n\n'), briefing: { ...dirty.briefing, strategyNote: note } };
  const cleanRules = lintEdition(clean).filter(f => f.level === 'error').map(f => f.rule);
  for (const r of ['voz-propia', 'aclaraciones', 'grafico-no-nativo']) assert.ok(!cleanRules.includes(r), r);
  // A complete research daily (sources, two visuals, full reading) passes with no errors.
  const valida = JSON.parse(fs.readFileSync('tests/fixtures/control/valida.json', 'utf8'));
  assert.deepEqual(lintEdition(valida).filter(f => f.level === 'error'), []);
});


// Caución vs. money market funds (TNA): long names, horizontal ranking.
const mm = { ...curve, id: 'mm', kind: 'hbar', decimals: 1, references: [{ value: 24.2, label: 'Caución 1 día' }], series: [{ name: 'TNA', points: [['Lombard Renta en Pesos', 23.1], ['One618 Money Market', 22.4], ['FIMA Premium', 21.9], ['FBA Renta Pesos', 21.5, true]].map(([label, y, highlight]) => ({ label, y, highlight })) }] };
// REM path: median with 25-75 percentile band, plus INDEC observed.
const rem = { ...curve, id: 'rem', kind: 'range', decimals: 1, rangeLabel: 'REM percentil 25–75', series: [
  { name: 'REM mediana', points: [['nov-26', 1.8, 1.7, 1.9], ['dic-26', 1.9, 1.8, 2.0], ['ene-27', 1.8, 1.7, 1.9], ['feb-27', 1.7, 1.6, 1.8], ['mar-27', 1.8, 1.7, 2.0], ['abr-27', 1.7, 1.6, 1.8], ['may-27', 1.6, 1.5, 1.7]].map(([label, y, low, high]) => ({ label, y, low, high })) },
  { name: 'INDEC', points: [{ label: 'nov-26', y: 2.0 }] }] };
// Maturity menu with an event marker.
const menu = { ...curve, id: 'menu', kind: 'timeline', decimals: 2, events: [{ date: '2027-10-24', label: 'Elecciones' }], references: [{ value: 2.0, label: 'Caución' }], series: [{ name: 'Lecaps y Boncaps', points: [['2027-02-16', 2.12, '16 feb'], ['2027-04-30', 2.29, '30 abr'], ['2027-07-16', 2.46, '16 jul'], ['2027-10-29', 2.55, '29 oct']].map(([x, y, label]) => ({ x, y, label })) }] };

test('New chart kinds (hbar, range, timeline, annotated line with events) validate; malformed ones are rejected', () => {
  const ann = { ...curve, id: 'ann', kind: 'line', annotate: ['max', 'min'], events: [{ date: '2026-10-26', label: 'Elecciones' }], series: [{ name: 'Riesgo país', points: [{ x: '2026-09-01', y: 1100 }, { x: '2026-10-01', y: 1300 }, { x: '2026-11-01', y: 700 }, { x: '2026-12-10', y: 620 }] }] };
  assert.deepEqual(validCharts([mm, rem, menu, ann]).map(c => c.id), ['mm', 'rem', 'menu', 'ann']);
  const bad = [
    { ...rem, series: [{ name: 'x', points: [{ label: 'nov', y: 2, low: 2.1, high: 2.3 }] }] }, // y outside the range
    { ...rem, series: [rem.series[0], { name: 'obs', points: [{ label: 'jun-27', y: 1 }] }] }, // unknown category
    { ...mm, events: [{ date: '2027-10-24', label: 'x' }] }, // events only on dated axes
    { ...menu, events: [{ date: '24/10/2027', label: 'x' }] },
    { ...menu, annotate: ['max'] }, // annotations only on lines
    { ...mm, series: [mm.series[0], mm.series[0]] },
  ];
  for (const b of bad) assert.deepEqual(validCharts([b]), [], JSON.stringify(b).slice(0, 80));
});

test('Horizontal bars: categories on the left, values right of the bar, reference as a vertical line', () => {
  const l = dataChartLayout(mm, 446, 160, 6.6);
  assert.deepEqual(l.yTicks.map(t => t.text), mm.series[0].points.map(p => p.label));
  assert.deepEqual(l.labels.map(x => x.text), ['23,1%', '22,4%', '21,9%', '21,5%']);
  const r0 = l.references[0].line.x1;
  for (const lab of l.labels) assert.ok(!(r0 >= lab.box.x && r0 <= lab.box.x + lab.box.w), `${lab.text} crosses the reference`);
  assert.ok(l.bars[3].highlight);
  const r = l.references[0];
  assert.equal(r.line.x1, r.line.x2); assert.ok(r.line.x1 > l.bars[0].x + l.bars[0].w);
  assert.ok(r.label.box.y + r.label.box.h <= l.plot.top + 1, 'reference label above the plot');
  for (let i = 1; i < l.bars.length; i++) assert.ok(l.bars[i].y >= l.bars[i - 1].y + l.bars[i - 1].h);
});

test('Range chart: one band per category containing its median, labels clear of each other', () => {
  const l = dataChartLayout(rem, 446, 187, 6.6);
  assert.equal(l.bands.length, 7);
  l.series[0].points.forEach((p, i) => assert.ok(l.bands[i].y <= p.cy && p.cy <= l.bands[i].y + l.bands[i].h));
  assert.equal(l.series[1].points[0].cx, l.series[0].points[0].cx);
  assert.equal(l.labels.length, 8);
  for (let i = 0; i < l.labels.length; i++) for (let j = i + 1; j < l.labels.length; j++) assert.ok(!boxesOverlap(l.labels[i].box, l.labels[j].box), `${l.labels[i].text} / ${l.labels[j].text}`);
});

test('Timeline: stems from the axis, event marker inside the plot, labels never overlap', () => {
  const l = dataChartLayout(menu, 446, 170, 6.6);
  assert.equal(l.stems.length, 4); assert.equal(l.series[0].connect, false);
  assert.ok(l.stems.every(s => s.y1 === l.plot.bottom && s.x1 === s.x2));
  const e = l.events[0];
  assert.ok(e.line.x1 > l.series[0].points[2].cx && e.line.x1 < l.series[0].points[3].cx);
  assert.ok(e.label.box.y + e.label.box.h <= l.plot.top + 1);
  assert.deepEqual(l.xTicks.map(t => t.text), ['16 feb', '30 abr', '16 jul', '29 oct']);
  assert.equal(l.labels[0].text, '2,12%');
  const boxes = [...l.labels.map(x => x.box), l.references[0].label.box];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) assert.ok(!boxesOverlap(boxes[i], boxes[j]));
});

test('Caución is a reference only against money market funds, never on the fixed-rate curve', () => {
  const body = '## Pesos\n\n' + 'palabra '.repeat(450);
  const ed = { market_date: '2026-12-10', title: 't', summary: 's', body, coverage: '', sources: [], charts: [{ ...menu, section: 'Pesos' }, { ...mm, section: 'Pesos' }] };
  const r = lintEdition(ed).filter(f => f.rule === 'caucion');
  assert.equal(r.length, 1); assert.match(r[0].detail, /menu/);
  assert.equal(lintEdition({ ...ed, charts: [{ ...mm, section: 'Pesos' }] }).filter(f => f.rule === 'caucion').length, 0);
});

test('Narrow charts stay readable: category labels that collide drop a row', () => {
  const { pairable, dataChartHeight } = load('./research-chart');
  const bar = { ...curve, kind: 'bar', series: [{ name: 'IPCBA', points: ['Estacionales', 'Bienes', 'Nivel general', 'Resto IPCBA', 'Servicios', 'Regulados'].map((label, i) => ({ label, y: i - 2 })) }] };
  const l = dataChartLayout(bar, 211, dataChartHeight(bar, 211, 6), 6);
  const ticks = l.xTicks;
  for (let i = 1; i < ticks.length; i++) if (!ticks[i].dy && !ticks[i - 1].dy) assert.ok(ticks[i].at - ticks[i - 1].at > 0);
  assert.ok(ticks.some(t => t.dy > 0));
  assert.ok(pairable(bar) && pairable(rem) && pairable(menu) && !pairable(lecaps));
});

test('Tables and flows are native visuals; malformed ones are rejected', () => {
  const tbl = { ...curve, id: 'tbl', kind: 'table', series: undefined, table: { columns: ['Instrumento', 'Corte', 'Cada 30 días'], rows: [['Lecap abril 2027', '2,36%', '2,33%'], ['Lecap agosto 2027', '2,60%', '2,56%']], highlight: [1] } };
  const flow = { ...curve, id: 'flow', kind: 'flow', series: undefined, steps: [{ title: 'La Fed sube' }, { title: 'Cae la deuda', text: 'Riesgo país 940 pb' }, { title: 'El Tesoro depende de los pesos' }] };
  assert.deepEqual(validCharts([tbl, flow]).map(c => c.id), ['tbl', 'flow']);
  const bad = [
    { ...tbl, table: { ...tbl.table, rows: [['solo una celda']] } },
    { ...tbl, table: { ...tbl.table, highlight: [5] } },
    { ...tbl, table: { columns: ['uno'], rows: [['a']] } },
    { ...flow, steps: flow.steps.slice(0, 2) },
    { ...flow, steps: [...flow.steps, { title: 'x'.repeat(41) }] },
  ];
  for (const b of bad) assert.deepEqual(validCharts([b]), []);
  const { pairable } = load('./research-chart');
  assert.ok(pairable(tbl)); assert.ok(!pairable(flow));
  const { lintEdition: lint } = load('./research-editorial-lint');
  const ed = { market_date: '2026-12-11', title: 't', summary: 's', body: '## Pesos\n\n' + 'palabra '.repeat(450), coverage: '', sources: [], charts: [{ ...tbl, section: 'Pesos', table: { ...tbl.table, rows: [['S30A7', '2,36%', '2,33%']], highlight: [0] } }] };
  const fr = lint(ed); assert.ok(fr.some(f => f.rule === 'tickers'), JSON.stringify(fr.map(f => f.rule)));
});

test('The reading is laid out in blocks that never split, planned page by page', () => {
  const src = fs.readFileSync('src/components/pdf/ResearchPDF.tsx', 'utf8');
  // Cut tables and titles left at the foot of a page read as broken (edition of 15/12).
  assert.match(src, /planReading\(/); assert.match(src, /<View key=\{b\.id\} wrap=\{b\.height > PAGE1\.content\}>/);
  assert.doesNotMatch(src, /break=\{/); // react-pdf loops on `break` over a block that cannot split
  const { planReading, bodyEnd, agendaMode } = load('./research-pdf-fit');
  const { getStrategyNote, researchChartGroups, printableCharts, CNV_DISCLAIMER } = load('./research-briefing');
  const ed = JSON.parse(fs.readFileSync('tests/fixtures/research-edicion-larga.json', 'utf8'));
  const note = getStrategyNote(ed), charts = printableCharts(researchChartGroups(ed).strategy);
  const plan = planReading(note, charts, CNV_DISCLAIMER);
  assert.equal(plan[0].id, 'open'); assert.ok(plan[0].breakBefore);
  assert.equal(plan.filter(b => b.last).length, 1); assert.ok(plan[plan.length - 1].last);
  // Every planned page fits: blocks never exceed the page, so nothing is cut.
  let room = 0; plan.forEach(b => { if (b.breakBefore) room = 702 - 16; room -= b.height; assert.ok(room > -60, b.id); });
  // Starts where the analysis ends when the opening fits there.
  assert.equal(planReading(note, charts, CNV_DISCLAIMER, 690)[0].breakBefore, false);
  // The body simulation lands on the real end of the analysis, now with «Agenda · próximos días»
  // at its end (rendered PDF of 15/12/2026: page 4, last line at y=455).
  const end = bodyEnd(ed, agendaMode(ed).mode); assert.equal(end.page, 4); assert.ok(Math.abs(end.y - 455) < 25, String(end.y));
});

test('Annotated line labels max and min besides the last value', () => {
  const line = { ...curve, kind: 'line', decimals: 0, unit: ' pb', annotate: ['max', 'min'], series: [{ name: 'Riesgo país', points: [1100, 1300, 900, 700, 800].map((y, i) => ({ x: `2026-0${i + 4}-01`, y })) }] };
  const l = dataChartLayout(line, 446, 187, 6.6);
  assert.deepEqual(l.labels.map(x => x.text).sort(), ['800 pb', 'máx. 1.300 pb', 'mín. 700 pb'].sort());
});

const { findTickers, isMondayEdition, EDITORIAL_LIMITS } = load('./research-editorial-lint');
const words = n => Array.from({ length: n }, (_, i) => 'palabra' + i).join(' ');
const base = (body, extra = {}) => ({ market_date: '2026-12-10', published_at: '2026-12-11T11:45:00Z', title: 'Tesis', summary: '', coverage: '', sources: [], charts: [{ ...curve, section: 'Pesos' }], body, briefing: { version: 1, intro: 'x', metrics: [], yesterday: [], today: [], strategyNote: { ...note, market_date: '2026-12-10' } }, ...extra });
const rules = e => lintEdition(e).filter(f => f.level === 'error').map(f => f.rule);

test('Tickers are rejected anywhere in the report; type and maturity names pass', () => {
  assert.deepEqual(findTickers('La Lecap S16F7 rinde más que el GD30 y el TZX28; el T30J7 y el D31M7 también.'), ['S16F7', 'GD30', 'TZX28', 'T30J7', 'D31M7']);
  assert.deepEqual(findTickers('PARA LA APERTURA: Lecap a febrero 2027, Boncer 2028, Global 2030, TNA, TEM, CER, MLC, A3, S&P 500, FCI T+0, ON de YPF 2031.'), []);
  assert.ok(rules(base('## Pesos\n\nLa Lecap S16F7 rinde 2,12% mensual. ' + words(420))).includes('tickers'));
  assert.ok(!rules(base('## Pesos\n\nLa Lecap a febrero 2027 rinde 2,12% mensual. ' + words(420))).includes('tickers'));
  const tickerChart = { ...curve, section: 'Pesos', series: [{ name: 'Lecaps', points: [{ x: 2.2, y: 2.12, label: 'S16F7' }] }] };
  assert.ok(rules(base('## Pesos\n\n' + words(420), { charts: [tickerChart] })).includes('tickers'));
});

test('A chart whose section does not match a body heading exactly is an orphan', () => {
  const body = '## Pesos: tasas, fondeo y dólar\n\n' + words(420);
  assert.ok(!rules(base(body, { charts: [{ ...curve, section: 'Pesos: tasas, fondeo y dólar' }] })).includes('grafico-huerfano'));
  for (const section of ['Pesos: tasas, fondeo y dolar', 'Pesos: Tasas, fondeo y dólar', 'Pesos: tasas, fondeo y dólar ', ''])
    assert.ok(rules(base(body, { charts: [{ ...curve, section }] })).includes('grafico-huerfano'), JSON.stringify(section));
  const inNote = { ...curve, id: 'lectura', section: 'Por qué ahora' };
  assert.ok(!rules(base(body, { charts: [{ ...curve, section: 'Pesos: tasas, fondeo y dólar' }, inNote], briefing: { ...base(body).briefing, strategyNote: { ...note, market_date: '2026-12-10', chartIds: ['lectura'] } } })).includes('grafico-huerfano'));
});

test('Length is a 600-word reference (800 on the week opening): a warning that never blocks the queue', () => {
  assert.equal(EDITORIAL_LIMITS.bodyWords.max, 600); assert.equal(EDITORIAL_LIMITS.bodyWords.mondayMax, 800); assert.equal(EDITORIAL_LIMITS.charts.max, 5);
  const prompt = fs.readFileSync('docs/research-editorial-prompt.md', 'utf8');
  assert.match(prompt, /400–600 palabras \(primera apertura de la semana hasta 800\)/);
  const body = '## Pesos\n\n' + words(700);
  assert.ok(!rules(base(body)).includes('extension'));
  assert.ok(lintEdition(base(body)).some(f => f.level === 'aviso' && f.rule === 'extension'));
  assert.ok(isMondayEdition({ market_date: '2026-12-11', published_at: '2026-12-14T11:45:00Z' }));
  assert.ok(isMondayEdition({ market_date: '2026-12-11' }));
  assert.ok(!lintEdition(base(body, { market_date: '2026-12-11', published_at: '2026-12-14T11:45:00Z', briefing: { ...base(body).briefing, strategyNote: { ...note, market_date: '2026-12-11' } } })).some(f => f.rule === 'extension'));
});

test('Front-page metrics without their change are flagged; with it they pass', () => {
  const body = '## Pesos\n\n' + words(420);
  const withMetrics = metrics => base(body, { briefing: { ...base(body).briefing, metrics } });
  const flagged = lintEdition(withMetrics([{ label: 'Caución 1 día', value: '24,2% TNA', context: 'Promedio 10/12' }])).find(f => f.rule === 'metricas');
  assert.ok(flagged && flagged.level === 'aviso' && flagged.detail.includes('Caución 1 día'));
  assert.ok(!lintEdition(withMetrics([{ label: 'Caución 1 día', value: '24,2% TNA', context: 'Promedio 10/12 · +40 pb' }, { label: 'Riesgo país', value: '932 pb', context: 'Cierre 10/12 · sin cambios' }, { label: 'CABA', value: '1,6%', context: 'Noviembre · −0,7 pp' }])).some(f => f.rule === 'metricas'));
});

test('The guide states the 30-day convention and the break-even formula used in the reading', () => {
  const prompt = fs.readFileSync('docs/research-editorial-prompt.md', 'utf8');
  assert.match(prompt, /v2\.8/); assert.match(prompt, /Ningún gráfico es fijo/); assert.match(prompt, /TASA FIJA VS CER CON EL REM/); assert.match(prompt, /CAUCIÓN VS MONEY MARKET/); assert.match(prompt, /resto IPCBA/); assert.match(prompt, /cada 30 días/); assert.match(prompt, /DÍAS DE LICITACIÓN/); assert.match(prompt, /HORARIO DE LA APERTURA/);
  // 2,12% to 16/2 (67 days) and 2,46% to 16/7 (217 days) from the 11/12 settlement: 2,61% every 30 days.
  const be = Math.pow(Math.pow(1.0246, 217 / 30) / Math.pow(1.0212, 67 / 30), 30 / 150) - 1;
  assert.equal(Math.round(be * 10000) / 100, 2.61);
  // REM de noviembre: dic-26..may-27 monthly medians and 23,5% for the next 12 months leave 1,80% a month for jun..nov-27.
  const covered = [1.9, 1.8, 1.7, 1.8, 1.7, 1.6].reduce((a, m) => a * (1 + m / 100), 1);
  assert.equal(Math.round((Math.pow(1.235 / covered, 1 / 6) - 1) * 10000) / 100, 1.8);
  assert.match(prompt, /1,80% por mes de junio a noviembre 2027/);
});

test('Data sources: Monitor Argy, Fonditos and La Pizarra are mapped one source per datum and wired into the run and the guide', () => {
  const map = fs.readFileSync('docs/research-sources.md', 'utf8');
  const run = fs.readFileSync('docs/research-run.md', 'utf8');
  const prompt = fs.readFileSync('docs/research-editorial-prompt.md', 'utf8');
  for (const s of ['Monitor Argy', 'Fonditos', 'La Pizarra']) assert.match(map, new RegExp(s));
  assert.match(map, /Una sola fuente por dato/); assert.match(map, /Barrido fijo/); assert.match(map, /expectativas_rem/); assert.match(map, /Nunca `…\/api\/…`/);
  assert.match(run, /research-sources\.md/); assert.match(run, /Leer los cinco completos/); assert.match(run, /Uso de fuentes/);
  assert.match(prompt, /docs\/research-sources\.md/); assert.match(prompt, /últimas cinco ediciones/);
});

test('The report font has no ligatures, so copied text keeps "fi" and "fl"', () => {
  for (const w of ['regular', 'bold']) {
    const font = fs.readFileSync(`public/fonts/amauta-report-${w}.woff`);
    const tables = font.readUInt16BE(12), tags = [];
    for (let i = 0; i < tables; i++) tags.push(font.toString('ascii', 44 + i * 20, 48 + i * 20));
    assert.ok(tags.includes('cmap') && !tags.includes('GSUB'), `${w}: ${tags.join(',')}`);
  }
});

test('Page 1 fit: the coming days move to «Agenda · próximos días»; today\'s events and every detail are kept (A12)', () => {
  const { agendaMode, openingHeight, agendaContinuationHeight, PAGE1 } = load('./research-pdf-fit');
  const ed = JSON.parse(fs.readFileSync('tests/fixtures/research-edicion-larga.json', 'utf8'));
  // Edition of 15/12: the full agenda overflowed page 1.
  assert.ok(openingHeight(ed, 'full') > PAGE1.content - 28);
  assert.ok(openingHeight(ed, 'link') < openingHeight(ed, 'continued') && openingHeight(ed, 'continued') < openingHeight(ed, 'full'));
  const fit = agendaMode(ed);
  assert.notEqual(fit.mode, 'full');
  // The detail of the coming days is printed at the end of the analysis, never dropped.
  assert.ok(agendaContinuationHeight(ed, fit.mode) > 0); assert.equal(agendaContinuationHeight(ed, 'full'), 0);
  const short = { ...ed, briefing: { ...ed.briefing, today: ed.briefing.today.slice(0, 2), yesterday: ed.briefing.yesterday.slice(0, 1) } };
  assert.equal(agendaMode(short).mode, 'full');
  // Near the limit the lint warns and the rendered check decides (this edition fits when rendered).
  const lint = load('./research-editorial-lint');
  assert.ok(lint.lintEdition(ed).some(f => f.rule === 'portada' && f.level === 'aviso'));
  assert.ok(!lint.lintEdition(ed).some(f => f.rule === 'portada' && f.level === 'error'));
  // An opening that clearly cannot fit blocks: it is shortened, the agenda of today never is.
  const huge = { ...ed, briefing: { ...ed.briefing, intro: ed.briefing.intro.repeat(6) } };
  assert.ok(lint.lintEdition(huge).some(f => f.rule === 'portada' && f.level === 'error'));
});

test('The PDF keeps the coming days in full in «Agenda · próximos días» with a link from page 1', () => {
  const src = fs.readFileSync('src/components/pdf/ResearchPDF.tsx', 'utf8');
  assert.match(src, /id="research-agenda-next"/); assert.match(src, /<Link src="#research-agenda-next"/);
  const pdfFit = fs.readFileSync('src/lib/research-pdf-fit.ts', 'utf8');
  assert.doesNotMatch(pdfFit, /"compact"/);
});

test('House mentions: 3 in the daily, 4 in the week opening (also a Tuesday after a holiday)', () => {
  const lint = load('./research-editorial-lint');
  assert.equal(lint.EDITORIAL_LIMITS.houseMentions.daily, 3); assert.equal(lint.EDITORIAL_LIMITS.houseMentions.weekly, 4);
  assert.deepEqual(lint.EDITORIAL_LIMITS.clientsWords.daily, [60, 120]); assert.deepEqual(lint.EDITORIAL_LIMITS.clientsWords.weekly, [80, 120]);
  assert.ok(lint.isWeeklyOpening({ market_date: '2026-12-18', published_at: '2026-12-22T11:45:00Z', briefing: { weeklyOpening: true } }));
  assert.ok(!lint.isWeeklyOpening({ market_date: '2026-12-14', published_at: '2026-12-15T11:45:00Z', briefing: { weeklyOpening: false } }));
});

test('Control fixtures: each broken case fails with its rule and each valid case passes', () => {
  const lint = load('./research-editorial-lint');
  const dir = 'tests/fixtures/control';
  const expectFail = { 'sin-fuentes': 'fuentes', 'sin-lectura': 'lectura', 'sin-escenarios': 'lectura', 'sin-disparadores': 'lectura', 'sin-que-significa': 'lectura', 'sin-para-nosotros': 'lectura', 'que-significa-corto': 'lectura', 'riesgo-972000': 'cifras', 'cero-visuales': 'visuales', 'un-visual-sin-excepcion': 'visuales', 'caucion-vs-plazo-fijo': 'caucion', 'menciones-diario-4': 'voz-propia', 'menciones-semanal-martes-5': 'voz-propia' };
  for (const [name, rule] of Object.entries(expectFail)) {
    const ed = JSON.parse(fs.readFileSync(`${dir}/falla-${name}.json`, 'utf8'));
    assert.ok(lint.lintEdition(ed).some(f => f.level === 'error' && f.rule === rule), `${name} debería fallar por ${rule}`);
  }
  for (const name of ['valida', 'pasa-un-visual-con-excepcion', 'pasa-menciones-diario-3', 'pasa-menciones-semanal-martes-4']) {
    const ed = JSON.parse(fs.readFileSync(`${dir}/${name}.json`, 'utf8'));
    assert.deepEqual(lint.lintEdition(ed).filter(f => f.level === 'error'), [], name);
  }
});

test('Calculation program: the reference set verifies and the errors of 15/12 are blocked', () => {
  const { spawnSync } = require('node:child_process');
  const ok = spawnSync(process.execPath, ['scripts/research-calc.mjs', 'tests/fixtures/calculos/referencia.json'], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  const bad = spawnSync(process.execPath, ['scripts/research-calc.mjs', 'tests/fixtures/calculos/errores-15-12.json'], { encoding: 'utf8' });
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
});

test('Layout check: the valid PDF passes and each broken PDF fails', () => {
  const { spawnSync } = require('node:child_process');
  const which = spawnSync('pdftotext', ['-v'], { encoding: 'utf8' });
  if (which.error) return; // poppler not installed: the fixtures are checked where it is
  const dir = 'tests/fixtures/pdf-armado';
  const run = f => spawnSync(process.execPath, ['scripts/check-research-pdf.mjs', `${dir}/${f}.pdf`], { encoding: 'utf8' }).status;
  assert.equal(run('valido'), 0);
  for (const f of ['margen-izquierdo', 'margen-derecho', 'margen-superior', 'margen-inferior', 'titulo-huerfano', 'portada-derramada', 'pagina-vacia', 'hueco']) assert.equal(run(f), 1, f);
});

test('A reference label that would cover the bars moves to the legend with its value', () => {
  const { dataChartLayout, dataChartHeight, referenceLegend } = load('./research-chart');
  const ed = JSON.parse(fs.readFileSync('tests/fixtures/research-edicion-larga.json', 'utf8'));
  const ipc = ed.charts.find(c => c.id === 'ipc');
  const l = dataChartLayout(ipc, 211, dataChartHeight(ipc, 211, 6), 6);
  assert.equal(l.references[0].show, false);
  assert.equal(referenceLegend(ipc, ipc.references[0], false), 'REM nov. · 1,8%');
  // No label ever leaves the plot on the right (it was cut at the edge).
  l.references.filter(r => r.show).forEach(r => assert.ok(r.label.box.x + r.label.box.w <= l.plot.right + 1));
});

test('The PDF layout check flags spilled openings, orphan headings and half-empty pages', () => {
  const src = fs.readFileSync('scripts/check-research-pdf.mjs', 'utf8');
  for (const s of ['la portada se pasó', 'queda al pie sin su texto', 'hueco grande', 'renglón(es) suelto(s)', 'fuera del margen', 'NUESTRALECTURA', '12.8']) assert.ok(src.includes(s), s);
  const run = fs.readFileSync('docs/research-run.md', 'utf8');
  assert.match(run, /check-research-pdf\.mjs/);
});
