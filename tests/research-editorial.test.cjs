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
const { curveLayout, niceStep } = load('./research-chart');
const { lintEdition } = load('./research-editorial-lint');
const { isAgendaSection } = load('./research-pdf-layout');

const png = 'data:image/png;base64,AAAA';
const capture = (id, source) => ({ id, source, image: png, width: 1200, height: 600, title: id, caption: '', date: '2026-12-10', page: 9, section: '' });
const curve = { id: 'fa-curve', kind: 'curve', title: 'Tasa fija', caption: '', source: 'https://www.byma.com.ar/', date: '2026-12-10', page: 0, image: '', width: 0, height: 0, section: '', series: [{ name: 'Lecaps', points: [{ x: 2.2, y: 2.12, label: 'feb-27' }, { x: 7.2, y: 2.46, label: 'jul-27' }] }] };

test('Broker captures are kept in the web archive but never printed in the PDF', () => {
  const charts = [capture('ppi', 'https://cdn1.portfoliopersonal.com/Attachs/24907.pdf'), capture('ipcba', 'https://www.estadisticaciudad.gob.ar/x.pdf'), curve];
  assert.deepEqual(charts.map(chartOrigin), ['tercero', 'oficial', 'amauta']);
  assert.deepEqual(printableCharts(charts).map(c => c.id), ['ipcba', 'fa-curve']);
  assert.equal(chartOrigin({ ...capture('x', 'https://cdn1.portfoliopersonal.com/a.pdf'), origin: 'oficial' }), 'oficial');
});

test('Private links (Gmail, ChatGPT, Drive) are never treated as public sources', () => {
  for (const url of ['https://mail.google.com/mail/u/?authuser=x#all/1', 'https://chatgpt.com/space/page_1', 'https://drive.google.com/file/d/1', 'http://example.com', 'nada']) assert.equal(isPublicSource(url), false, url);
  assert.equal(isPublicSource('https://www.bcra.gob.ar/x.pdf'), true);
  assert.equal(chartOrigin(capture('gmail', 'https://mail.google.com/mail/u/#all/1')), 'tercero');
});

test('Amauta data charts are valid without an image; malformed series are rejected', () => {
  assert.deepEqual(validCharts([curve]).map(c => c.id), ['fa-curve']);
  assert.deepEqual(validCharts([{ ...curve, series: [{ name: 'x', points: [{ x: 'a', y: 1 }] }] }]), []);
  assert.deepEqual(validCharts([{ ...curve, series: [] }]), []);
});

test('Curve geometry uses round ticks that contain every point', () => {
  assert.equal(niceStep(0.44), 0.1);
  const layout = curveLayout(curve.series, 470, 190);
  const ys = layout.yTicks.map(t => t.v);
  assert.ok(ys[0] <= 2.12 && ys[ys.length - 1] >= 2.46);
  for (const p of layout.series[0]) { assert.ok(p.cx >= layout.plot.left && p.cx <= layout.plot.right); assert.ok(p.cy >= layout.plot.top && p.cy <= layout.plot.bottom); }
  assert.equal(curveLayout([], 100, 100), null);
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
  for (const r of ['extension', 'voz-propia', 'aclaraciones', 'lectura']) assert.ok(rules.includes(r), r);
  const clean = { ...dirty, charts: [curve], body: '## Pesos\n\n' + ['La curva de tasa fija paga más que la caución.', words(60)].join(' ') + '\n\n' + Array.from({ length: 6 }, () => 'Seguimos prefiriendo plazo. ' + words(60)).join('\n\n'), briefing: { ...dirty.briefing, strategyNote: note } };
  assert.deepEqual(lintEdition(clean).filter(f => f.level === 'error'), []);
});
