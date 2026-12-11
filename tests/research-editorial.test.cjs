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
  assert.deepEqual(lintEdition(clean).filter(f => f.level === 'error'), []);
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

test('Length is a 600-word reference (800 on Mondays): a warning that never blocks the queue', () => {
  assert.equal(EDITORIAL_LIMITS.bodyWords.max, 600); assert.equal(EDITORIAL_LIMITS.bodyWords.mondayMax, 800);
  const prompt = fs.readFileSync('docs/research-editorial-prompt.md', 'utf8');
  assert.match(prompt, /400–600 palabras \(lunes hasta 800\)/);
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
  assert.match(prompt, /v2\.3/); assert.match(prompt, /cada 30 días/); assert.match(prompt, /DÍAS DE LICITACIÓN/); assert.match(prompt, /HORARIO DE LA APERTURA/);
  // 2,12% to 16/2 (67 days) and 2,46% to 16/7 (217 days) from the 11/12 settlement: 2,61% every 30 days.
  const be = Math.pow(Math.pow(1.0246, 217 / 30) / Math.pow(1.0212, 67 / 30), 30 / 150) - 1;
  assert.equal(Math.round(be * 10000) / 100, 2.61);
});

test('The report font has no ligatures, so copied text keeps "fi" and "fl"', () => {
  for (const w of ['regular', 'bold']) {
    const font = fs.readFileSync(`public/fonts/amauta-report-${w}.woff`);
    const tables = font.readUInt16BE(12), tags = [];
    for (let i = 0; i < tables; i++) tags.push(font.toString('ascii', 44 + i * 20, 48 + i * 20));
    assert.ok(tags.includes('cmap') && !tags.includes('GSUB'), `${w}: ${tags.join(',')}`);
  }
});
