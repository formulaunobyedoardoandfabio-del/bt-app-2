'use strict';
const assert=require('assert');
const {scan,summarize}=require('../../tools/sector4-agent-audit');
const checks=scan([
  {path:'src/App.jsx',content:'<main aria-label="Home"><button role="button">Go</button></main> data-testid="home" data-login-guest="" login navigation <nav data-bottom-nav="">'},
  {path:'src/App.css',content:'@media (max-width: 600px) {} :focus-visible {} @media (prefers-reduced-motion: reduce) {}'},
  {path:'api/openf1.js',content:'OpenF1 Jolpica weekend circuit disclaimer'},
  {path:'test/unit/offline.test.js',content:'offline unit'},
  {path:'test/e2e/home.spec.js',content:'browser test'},
  {path:'package.json',content:'{"scripts":{"build":"react-scripts build"}}'},
  {path:'docs/marketing.md',content:'OpenF1 Jolpica guest login prefers-reduced-motion'}
]);
assert.strictEqual(checks.length,20);
assert.strictEqual(checks.find(x=>x.id==='UI-01').status,'PRESENTE');
assert.strictEqual(checks.find(x=>x.id==='F1-01').status,'PRESENTE');
assert.strictEqual(checks.find(x=>x.id==='FN-04').status,'PRESENTE');
assert.strictEqual(checks.find(x=>x.id==='USR-01').status,'PRESENTE');
assert.strictEqual(checks.find(x=>x.id==='USR-02').status,'PRESENTE');
assert.strictEqual(checks.find(x=>x.id==='USR-03').status,'NON RILEVATO');
const summary=summarize(checks);
assert.strictEqual(summary.total,20);
assert.strictEqual(summary.groups.length,4);
assert(summary.coverage>0&&summary.coverage<100);
console.log('PASS 20 controlli, separazione codice/test, evidenze e riepilogo');
