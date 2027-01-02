'use strict';

// Controlli statici riproducibili. "Presente" significa trovato nel sorgente, non testato a runtime.
function scan(files) {
  const all = files.map(f => ({ path: f.path.replace(/\\\\/g, '/'), content: String(f.content || '') }));
  const text = all.map(f => f.content).join('\n');
  const pick = re => all.filter(f => re.test(f.path)).map(f => f.path);
  const count = re => (text.match(re) || []).length;
  const has = re => re.test(text);
  const checks = [
    ['UI-01','uiux','Etichette accessibili',/aria-label|aria-labelledby/i.test(text),pick(/\\.(jsx|tsx|html)$/i)],
    ['UI-02','uiux','Semantica e ruoli',/\\brole\\s*=|<main\\b|<nav\\b|<button\\b/i.test(text),pick(/\\.(jsx|tsx|html)$/i)],
    ['UI-03','uiux','Hook per test UI',/data-testid|data-test(?:id)?\\s*=/i.test(text),pick(/\\.(jsx|tsx|html)$/i)],
    ['UI-04','uiux','Supporto movimento ridotto',/prefers-reduced-motion/i.test(text),pick(/\\.(css|scss)$/i)],
    ['UI-05','uiux','Layout responsive',/@media[^\\n]*(max-width|min-width)|@container/i.test(text),pick(/\\.(css|scss)$/i)],
    ['UI-06','uiux','Focus tastiera',/:focus-visible|:focus\\b/i.test(text),pick(/\\.(css|scss)$/i)],
    ['F1-01','f1','Integrazione OpenF1',/openf1/i.test(text),pick(/\\.(js|jsx|ts|tsx)$/i)],
    ['F1-02','f1','Integrazione Jolpica',/jolpica/i.test(text),pick(/\\.(js|jsx|ts|tsx)$/i)],
    ['F1-03','f1','Gestione weekend/stagione',/weekend|season|racecalendar/i.test(text),pick(/\\.(js|jsx|ts|tsx)$/i)],
    ['F1-04','f1','Dati circuiti',/circuit/i.test(text),pick(/\\.(js|jsx|ts|tsx|json)$/i)],
    ['F1-05','f1','Disclaimer non ufficiale',/non ufficiale|unofficial|disclaimer/i.test(text),pick(/\\.(js|jsx|tsx|md|html)$/i)],
    ['FN-01','functions','Test unitari presenti',pick(/\\.test\\.(js|jsx|ts|tsx)$/i).length>0,pick(/\\.test\\.(js|jsx|ts|tsx)$/i)],
    ['FN-02','functions','Test browser/E2E presenti',pick(/(^|\\/)e2e\\//i).length>0,pick(/(^|\\/)e2e\\//i)],
    ['FN-03','functions','Script build definito',/"build"\\s*:/i.test(all.find(f=>f.path==='package.json')?.content||''),['package.json']],
    ['FN-04','functions','Test offline identificabile',/offline/i.test(all.filter(f=>/test/i.test(f.path)).map(f=>f.content).join('\n')),pick(/test/i).filter(p=>/offline/i.test(p))],
    ['FN-05','functions','Suite runner identificabile',/test\\/(unit|e2e)|run.*test|jest|playwright/i.test(all.find(f=>f.path==='package.json')?.content||'') || all.some(f=>/test\\/(unit|e2e)/.test(f.path)),pick(/(^|\\/)test\\//i)],
    ['USR-01','users','Percorso ospite',/guest|ospite/i.test(text),pick(/\\.(js|jsx|ts|tsx)$/i)],
    ['USR-02','users','Autenticazione/login',/signIn|sign-in|login|autenticazione/i.test(text),pick(/\\.(js|jsx|ts|tsx)$/i)],
    ['USR-03','users','Stato o gestione offline',/offline|navigator\\.onLine|online/i.test(text),pick(/\\.(js|jsx|ts|tsx)$/i)],
    ['USR-04','users','Navigazione principale',/bottom.?nav|navigation|navigate\\(/i.test(text),pick(/\\.(js|jsx|ts|tsx)$/i)]
  ];
  return checks.map(([id,group,label,ok,paths])=>({id,group,label,status:ok?'PRESENTE':'NON RILEVATO',evidence:paths.slice(0,4)}));
}
function summarize(checks) {
  const groups = ['uiux','f1','functions','users'].map(key=>{
    const rows=checks.filter(c=>c.group===key), passed=rows.filter(c=>c.status==='PRESENTE').length;
    return {key,total:rows.length,present:passed,missing:rows.length-passed,coverage:rows.length?Math.round(passed/rows.length*100):0};
  });
  const present=checks.filter(c=>c.status==='PRESENTE').length;
  return {groups,present,total:checks.length,coverage:checks.length?Math.round(present/checks.length*100):0};
}
module.exports={scan,summarize};
