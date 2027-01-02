'use strict';

// Indicatori statici: la presenza nel sorgente non prova il funzionamento a runtime.
function scan(files) {
  const all=files.map(f=>({path:f.path.replace(/\\/g,'/'),content:String(f.content||'')}));
  const app=all.filter(f=>/^(src|api|public)\\//i.test(f.path));
  const tests=all.filter(f=>/^test\\//i.test(f.path));
  const appText=app.map(f=>f.content).join('\\n');
  const testText=tests.map(f=>f.content).join('\\n');
  const pick=(list,re)=>list.filter(f=>re.test(f.path)).map(f=>f.path);
  const check=(id,group,label,ok,evidence)=>({id,group,label,status:ok?'PRESENTE':'NON RILEVATO',evidence:evidence.slice(0,4)});
  const checks=[
    check('UI-01','uiux','Etichette accessibili',/aria-label|aria-labelledby/i.test(appText),pick(app,/\\.(jsx|tsx|html)$/i)),
    check('UI-02','uiux','Semantica e ruoli',/\\brole\\s*=|<main\\b|<nav\\b|<button\\b/i.test(appText),pick(app,/\\.(jsx|tsx|html)$/i)),
    check('UI-03','uiux','Hook per test UI',/data-testid|data-test(?:id)?\\s*=/i.test(appText),pick(app,/\\.(jsx|tsx|html)$/i)),
    check('UI-04','uiux','Supporto movimento ridotto',/prefers-reduced-motion/i.test(appText),pick(app,/\\.(css|scss)$/i)),
    check('UI-05','uiux','Layout responsive',/@media[^\\n]*(max-width|min-width)|@container/i.test(appText),pick(app,/\\.(css|scss)$/i)),
    check('UI-06','uiux','Focus tastiera',/:focus-visible|:focus\\b/i.test(appText),pick(app,/\\.(css|scss)$/i)),
    check('F1-01','f1','Integrazione OpenF1',/openf1/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx)$/i)),
    check('F1-02','f1','Integrazione Jolpica',/jolpica/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx)$/i)),
    check('F1-03','f1','Gestione weekend/stagione',/weekend|season|racecalendar/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx)$/i)),
    check('F1-04','f1','Dati circuiti',/circuit/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx|json)$/i)),
    check('F1-05','f1','Disclaimer non ufficiale',/non ufficiale|unofficial|disclaimer/i.test(appText),pick(app,/\\.(js|jsx|tsx|md|html)$/i)),
    check('FN-01','functions','Test unitari presenti',tests.some(f=>/^test\\/unit\\//.test(f.path)&&/\\.test\\.(js|jsx|ts|tsx)$/i.test(f.path)),pick(tests,/^test\\/unit\\//)),
    check('FN-02','functions','Test browser/E2E presenti',tests.some(f=>/^test\\/e2e\\//.test(f.path)),pick(tests,/^test\\/e2e\\//)),
    check('FN-03','functions','Script build definito',/"build"\\s*:/i.test((all.find(f=>f.path==='package.json')||{}).content||''),['package.json']),
    check('FN-04','functions','Test offline identificabile',/offline/i.test(testText),pick(tests,/offline/i)),
    check('FN-05','functions','Suite runner identificabile',tests.some(f=>/runner|run.*test|suite/i.test(f.path)),pick(tests,/runner|run.*test|suite/i)),
    check('USR-01','users','Percorso ospite',/guest|ospite/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx)$/i)),
    check('USR-02','users','Autenticazione/login',/signIn|sign-in|login|autenticazione/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx)$/i)),
    check('USR-03','users','Stato o gestione offline',/offline|navigator\\.onLine|online/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx)$/i)),
    check('USR-04','users','Navigazione principale',/bottom.?nav|navigation|navigate\\(/i.test(appText),pick(app,/\\.(js|jsx|ts|tsx)$/i))
  ];
  return checks;
}
function summarize(checks){
  const groups=['uiux','f1','functions','users'].map(key=>{
    const rows=checks.filter(c=>c.group===key),present=rows.filter(c=>c.status==='PRESENTE').length;
    return {key,total:rows.length,present,missing:rows.length-present,coverage:rows.length?Math.round(present/rows.length*100):0};
  });
  const present=checks.filter(c=>c.status==='PRESENTE').length;
  return {groups,present,total:checks.length,coverage:checks.length?Math.round(present/checks.length*100):0};
}
module.exports={scan,summarize};
