#!/usr/bin/env node
'use strict';
// Laboratorio offline: inventario statico + 100 profili simulati associati a verifiche concrete.
// Non simula navigazione, giudizi umani o agenti AI autonomi.
const fs=require('fs');
const path=require('path');
const {spawnSync}=require('child_process');
const {scan,summarize}=require('./sector4-agent-audit');
const {buildPersonas}=require('./sector4-agent-personas');
const ROOT=path.resolve(__dirname,'..');
const OUT=path.join(ROOT,'test','logs','sector4-agent-lab-report.md');
const args=new Set(process.argv.slice(2));
function walk(dir,rel=''){
  if(!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    if(entry.name==='node_modules'||entry.name==='.git'||entry.name==='build'||entry.name==='dist') return [];
    const full=path.join(dir,entry.name), next=path.posix.join(rel,entry.name);
    if(entry.isDirectory()) return walk(full,next);
    if(/\.(js|jsx|ts|tsx|css|scss|html|json|md)$/i.test(entry.name)) {
      try{return [{path:next,content:fs.readFileSync(full,'utf8')}];}catch(_){return [];}
    }
    return [];
  });
}
function run(file){
  const r=spawnSync(process.execPath,[file],{cwd:ROOT,encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});
  return {file:path.relative(ROOT,file),code:r.status===null?1:r.status,output:(r.stdout||'')+(r.stderr||''),error:r.error?r.error.message:''};
}
const sourceFiles=['src','api','test','tools','public'].flatMap(dir=>walk(path.join(ROOT,dir),dir));
const packageFile=path.join(ROOT,'package.json');
if(fs.existsSync(packageFile)) sourceFiles.push({path:'package.json',content:fs.readFileSync(packageFile,'utf8')});
const checks=scan(sourceFiles), summary=summarize(checks);
const personas=buildPersonas({});
const groups={uiux:'UI/UX',f1:'F1',functions:'Funzionalità',users:'Utenti simulati'};
const byGroup=key=>checks.filter(c=>c.group===key);
const reviews=personas.map((p,i)=>{
  const rows=byGroup(Object.keys(groups).find(k=>groups[k]===p.group));
  const check=rows[i%rows.length];
  const result=check.status==='PRESENTE'
    ? 'Il controllo statico ha trovato: '+check.label+'. Non dimostra che funzioni durante l’uso.'
    : 'Il controllo statico non ha trovato: '+check.label+'. Serve verifica manuale: potrebbe esistere con un’altra implementazione.';
  return {...p,check,result};
});
const execution=[];
if(args.has('--unit')){
  const tests=walk(path.join(ROOT,'test','unit'),'test/unit').filter(f=>/\.test\.(js|cjs)$/i.test(f.path)).map(f=>path.join(ROOT,f.path));
  for(const file of tests) execution.push(run(file));
}
const passed=execution.filter(x=>x.code===0).length, failed=execution.filter(x=>x.code!==0).length;
const md=[
'# Sector 4 — Rapporto Agent Lab','',
'Generato: '+new Date().toISOString(),'',
'> I 100 profili sono personas simulate, non persone reali né agenti AI autonomi. Ogni osservazione qui sotto è generata da una verifica statica riproducibile. “Presente” non significa funzionante: i flussi runtime richiedono test browser/dispositivo.','',
'## Riepilogo verifiche statiche','',
'- Controlli: **'+summary.present+'/'+summary.total+' presenti** (copertura inventario '+summary.coverage+'%).',
'- Profili simulati: **100** (25 per gruppo).',
'- Test unitari eseguiti: **'+execution.length+'** ('+passed+' PASS, '+failed+' FAIL).',
'',
'| Gruppo | Controlli presenti | Non rilevati | Copertura inventario |',
'|---|---:|---:|---:|',
...summary.groups.map(g=>'| '+groups[g.key]+' | '+g.present+'/'+g.total+' | '+g.missing+' | '+g.coverage+'% |'),
'',
'## Evidenze e lacune','',
'| ID | Area | Controllo | Esito | File indicativi |',
'|---|---|---|---|---|',
...checks.map(c=>'| '+c.id+' | '+groups[c.group]+' | '+c.label+' | '+c.status+' | '+(c.evidence.join(', ')||'nessun percorso individuato')+' |'),
'',
'## Cosa segnalano i 100 profili','',
...reviews.flatMap(p=>['### '+p.id+' — '+p.name+' ('+p.group+')','- Profilo: '+p.profile+'.','- Scenario: '+p.scenario+'.','- Focus: '+p.check.label+'.','- Esito: **'+p.check.status+'**. '+p.result,'- Evidenza: '+(p.check.evidence.join(', ')||'nessun file individuato')+'.','']),
'## Test unitari eseguiti','',
...(execution.length?execution.map(x=>'### '+(x.code===0?'PASS':'FAIL')+' — '+x.file+'\n\n'+(x.error?'Errore: '+x.error+'\n\n':'')+'\n\x60\x60\x60text\n'+(x.output||'(nessun output)')+'\n\x60\x60\x60'):['Non eseguiti. Avviare con `node tools/sector4-agent-lab.js --unit`.']),
'',
'## Limiti','',
'- I profili non “usano” l’app e non producono opinioni umane: associano priorità diverse agli stessi controlli documentati.',
'- I controlli cercano indicatori nel codice; possono avere falsi positivi e falsi negativi.',
'- Nessuna build, test browser, emulatore, Android, Firebase live o OpenF1 live viene eseguito da questo rapporto.',
'- La copertura è una percentuale di indicatori trovati, non un voto di qualità o un’approvazione dell’app.'
];
fs.mkdirSync(path.dirname(OUT),{recursive:true});
fs.writeFileSync(OUT,md.join('\n')+'\n','utf8');
console.log('Agent Lab: '+personas.length+' profili, '+summary.present+'/'+summary.total+' controlli statici presenti.');
console.log('Test unitari: '+execution.length+' ('+passed+' PASS, '+failed+' FAIL).');
console.log('Rapporto: '+path.relative(ROOT,OUT));
if(failed) process.exitCode=1;
