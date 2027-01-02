// 25/11 (Edoardo: "modificare il prezzo del premium e gli sconti, visibili anche nell'app es. -50%"): sconto del
// Premium da Firebase (shared/bt-sconto, src/logic/sale.js). Uso: node test/unit/sale.test.js
const assert = require('assert');
const S = require('../../src/logic/sale');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); } };
const NOW = Date.UTC(2026, 11, 10);

t('acceso con l\'id dell\'offerta: { id, name, pct }; spento, scaduto o senza id: niente', () => {
  assert.deepStrictEqual(S.activeSale({ on: true, offer: 'sconto50', name: 'di Natale', pct: 50, until: NOW + 1 }, NOW), { id: 'sconto50', name: 'di Natale', pct: 50, until: NOW + 1 });
  assert.strictEqual(S.activeSale({ on: false, offer: 'sconto50' }, NOW), null);
  assert.strictEqual(S.activeSale({ on: true, offer: 'sconto50', until: NOW - 1 }, NOW), null);
  assert.strictEqual(S.activeSale({ on: true, offer: 'Sconto 50!' }, NOW), null);
  assert.strictEqual(S.activeSale(null, NOW), null);
});
t('valori strani ripuliti: percentuale tra 0 e 90, nome corto', () => {
  const c = S.cleanSale({ on: true, offer: ' SCONTO-50 ', pct: 140, name: 'x'.repeat(60) });
  assert.strictEqual(c.offer, 'sconto-50'); assert.strictEqual(c.pct, 90); assert.strictEqual(c.name.length, 40);
});
t('percentuale vera dai prezzi di Google Play', () => {
  assert.strictEqual(S.realPct(29.99, 14.99), 50);
  assert.strictEqual(S.realPct(29.99, 29.99), null);
  assert.strictEqual(S.realPct(NaN, 10), null);
});
t('documento di serie in appdata: sconto spento', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/services/appdata.js'), 'utf8');
  assert(/"bt-sconto": \{ on: false/.test(src));
  assert(/sale: \{ docs: \["bt-sconto"\]/.test(src));
});
console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
