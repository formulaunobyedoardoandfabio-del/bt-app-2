// 6/12: calcoli della presentazione del circuito (src/logic/flyover.js) sui tracciati e i numeri veri.
// Uso: node test/unit/flyover.test.js
const assert = require('assert');
const F = require('../../src/logic/flyover');
const LINES = require('../../src/data/circuit-lines.json');
const INFO = require('../../src/data/circuit-info.json');

let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + '\n      → ' + e.message); } };

t('ogni tracciato è lungo come il circuito vero (entro il 15%)', () => {
  const bad = [];
  Object.keys(LINES).filter(k => k !== '_fonte').forEach(id => {
    const p = F.buildPath(LINES[id]), real = INFO[id] && INFO[id].lengthKm;
    if (!p) { bad.push(id + ' senza percorso'); return; }
    if (real && Math.abs(p.total / 1000 - real) / real > 0.15) bad.push(`${id} ${(p.total / 1000).toFixed(2)} vs ${real}`);
  });
  assert.deepStrictEqual(bad, []);
});
t('il giro torna al punto di partenza e i punti stanno sulla pista', () => {
  const p = F.buildPath(LINES['it-1922']);
  const a = F.at(p, 0), b = F.at(p, p.total), m = F.at(p, p.total / 2);
  assert.ok(F.dist(a, b) < 1, 'chiuso');
  assert.ok(Math.abs(m[1] - 45.62) < 0.02 && Math.abs(m[0] - 9.28) < 0.03, 'Monza: ' + m);
});
t('velocità: parte piano, arriva in fondo, sempre in avanti', () => {
  const p = F.buildPath(LINES['it-1922']);
  let prev = -1;
  for (let i = 0; i <= 100; i++) { const s = F.sAt(p, (i / 100) * F.LAP_MS); assert.ok(s >= prev - 1e-6, 'in avanti'); prev = s; }
  assert.ok(F.sAt(p, 0) === 0 && Math.abs(F.sAt(p, F.LAP_MS) - p.total) < 1e-6, 'da 0 al giro intero');
  assert.ok(F.sAt(p, F.LAP_MS * 0.02) < p.total * 0.01, 'all\'inizio piano');
});
t('la direzione gira per la strada più corta', () => {
  assert.ok(Math.abs(F.smoothAngle(350, 10, 0.5) - 0) < 1e-9, '350 → 10 passa da 0');
  assert.strictEqual(F.smoothAngle(null, 90), 90);
  const b = F.bearing([0, 0], [0, 1]);
  assert.ok(Math.abs(b) < 1e-6, 'nord = 0: ' + b);
});
t('numeri veri del circuito, niente se mancano', () => {
  const f = F.facts(INFO['it-1922']);
  assert.ok(f.length === 5 && f[0].value === '5,793 km' && f[3].label === 'Giro record' && f[3].value.startsWith(INFO['it-1922'].lapRecord.time), JSON.stringify(f));
  assert.deepStrictEqual(F.facts({}), []);
  assert.strictEqual(F.factIndex(5, 0), 0); assert.strictEqual(F.factIndex(5, 0.99), 4); assert.strictEqual(F.factIndex(5, 1), 4); assert.strictEqual(F.factIndex(0, 0.5), -1);
});

console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
