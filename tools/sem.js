// Controllo dei nomi: variabili non definite e dichiarazioni doppie. node tools/sem.js src/App.jsx
const ts = require('/opt/node-tools/node_modules/typescript');
const fs = require('fs');
const file = process.argv[2];
if (!file) { console.error('uso: node tools/sem.js <file>'); process.exit(2); }
const p = ts.createProgram([file], { allowJs: true, checkJs: true, noEmit: true, jsx: ts.JsxEmit.Preserve, noResolve: true, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], types: [] });
const CODES = new Set([2304, 2448, 2451, 2552]);   // nome non trovato, usato prima della dichiarazione, dichiarato due volte, refuso
const ds = ts.getPreEmitDiagnostics(p).filter(d => CODES.has(d.code) && d.file && d.file.fileName.endsWith(file.replace(/^\.\//, '')));
const seen = new Set();
ds.forEach(d => {
  const m = ts.flattenDiagnosticMessageText(d.messageText, ' ');
  if (seen.has(m)) return; seen.add(m);
  const { line } = d.file.getLineAndCharacterOfPosition(d.start);
  console.log(`L${line + 1} [${d.code}] ${m}`);
});
// 2/1/2027: due `function X` in cima al file sono JavaScript valido (la seconda sostituisce la prima in silenzio) e
// TypeScript nei .js non lo segnala: una seconda OnboardCard ha mandato in crash la scheda dei primi passi.
const at = new Map();
fs.readFileSync(file, 'utf8').split('\n').forEach((l, i) => {
  const m = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/.exec(l);
  if (!m) return;
  if (at.has(m[1])) { const msg = `funzione '${m[1]}' dichiarata due volte (riga ${at.get(m[1])})`; if (!seen.has(msg)) { seen.add(msg); console.log(`L${i + 1} [dup] ${msg}`); } }
  else at.set(m[1], i + 1);
});
console.log('total unique', seen.size);
process.exit(seen.size ? 1 : 0);
