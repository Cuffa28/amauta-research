const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const code=ts.transpileModule(fs.readFileSync('src/lib/research-briefing.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const mod={exports:{}};new Function('module','exports',code)(mod,mod.exports);
const {getStrategyNote,selectedMacro,researchChartGroups}=mod.exports;
const note={title:'Escenarios y riesgos',market_date:'2026-12-03',date:'2026-12-04',cutoff:'2026-12-04T11:00:00Z',status:'working',intro:'Hipótesis para discutir.',sections:[{title:'Condiciones',text:'Revisar con nueva evidencia.'}]};
test('Optional annex accepts a complete note for this wheel, without inventing one for legacy editions',()=>{
 assert.equal(getStrategyNote({market_date:'2026-12-03'}),null);
 assert.equal(getStrategyNote({market_date:'2026-12-03',briefing:{strategyNote:note}}),note);
 assert.equal(getStrategyNote({market_date:'2026-12-02',briefing:{strategyNote:note}}),null);
});
test('Annex figures are private edition charts placed once, outside the daily gallery',()=>{
 const chart=id=>({id,image:'data:image/png;base64,AAAA',width:1200,height:500});
 const charts=[chart('daily'),chart('sensitivity')];
 const edition={market_date:note.market_date,charts,briefing:{strategyNote:{...note,chartIds:['sensitivity','sensitivity','missing']}}};
 assert.deepEqual(researchChartGroups(edition).daily.map(c=>c.id),['daily']);
 assert.deepEqual(researchChartGroups(edition).strategy.map(c=>c.id),['sensitivity']);
 assert.deepEqual(researchChartGroups({...edition,market_date:'2026-12-02'}).strategy,[]);
 assert.deepEqual(researchChartGroups({market_date:note.market_date,charts}).daily,charts);
});
test('Malformed annex chart references do not silently relocate figures',()=>{
 for(const chartIds of ['x',[null],[''],Array(9).fill('x')]) assert.equal(getStrategyNote({market_date:note.market_date,briefing:{strategyNote:{...note,chartIds}}}),null);
});
test('Malformed notes cannot render a blank or misleading annex',()=>{
 for(const patch of [{sections:[]},{sections:[{title:'',text:'x'}]},{cutoff:'unknown'},{status:'approved'}]){
  assert.equal(getStrategyNote({market_date:'2026-12-03',briefing:{strategyNote:{...note,...patch}}}),null);
 }
});
test('Editorial macro selection is identical for web and PDF and leaves historical defaults intact',()=>{
 const macro={generatedAt:'2026-12-02T09:00:00Z',failures:[],series:[{id:'reserves'},{id:'ipc'}]};
 assert.equal(selectedMacro({macro}),macro);
 assert.equal(selectedMacro({macro,briefing:{macroSeries:[]}}),null);
 assert.deepEqual(selectedMacro({macro,briefing:{macroSeries:['reserves']}}).series,[{id:'reserves'}]);
});
test('PDF logo dimensions preserve the actual high-resolution asset aspect ratio',()=>{
 const png=fs.readFileSync('public/assets/amauta-logo-horizontal.png');
 assert.equal(png.readUInt32BE(16),1732);assert.equal(png.readUInt32BE(20),475);
 const source=fs.readFileSync('src/components/pdf/ResearchPDF.tsx','utf8');
 assert.match(source,/height:160\*475\/1732,objectFit:"contain"/);
});
