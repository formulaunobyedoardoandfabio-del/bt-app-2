// Prove delle mappe Mapbox (5/12, src/services/mapbox.js): linee tra un GP e l'altro sul globo, coordinate vere dei
// circuiti, niente Mapbox senza chiave pubblica.
// Uso: node test/unit/mapbox.test.js
const assert = require('assert');
const { greatCircle, openMapbox } = require('../../src/services/mapbox');
const GEO = require('../../src/data/circuit-geo.json');
const CIRCUITS = require('../../src/data/circuits.json');
const F1 = require('../../src/data/f1-2026');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

t('arco tra due GP: parte e arriva sui circuiti, senza salti di 360° sulla linea del cambio di data', () => {
  const a = GEO['ae-2009'], b = GEO['au-1953'];   // Abu Dhabi → Melbourne
  const c = greatCircle([a.lat, a.lng], [b.lat, b.lng], 40);
  assert.strictEqual(c.length, 41);
  assert.ok(Math.abs(c[0][0] - a.lng) < 1e-6 && Math.abs(c[0][1] - a.lat) < 1e-6, 'parte da Abu Dhabi');
  assert.ok(Math.abs(c[40][0] - b.lng) < 1e-6 && Math.abs(c[40][1] - b.lat) < 1e-6, 'arriva a Melbourne');
  const v = GEO['us-2023'], j = GEO['jp-1962'];   // Las Vegas → Suzuka passa il Pacifico
  const d = greatCircle([v.lat, v.lng], [j.lat, j.lng], 40);
  assert.ok(d.every((p, i) => i === 0 || Math.abs(p[0] - d[i - 1][0]) < 20), 'niente salti di longitudine');
});

t('coordinate vere per tutti i circuiti del calendario dell\'app', () => {
  const ids = [...new Set(F1.RACES.map(r => r.circuitId))];
  ids.forEach(id => {
    const g = GEO[id];
    assert.ok(g, 'manca ' + id);
    assert.ok(Math.abs(g.lat) <= 90 && Math.abs(g.lng) <= 180 && g.place && g.jolpica, 'coordinate di ' + id + ': ' + JSON.stringify(g));
    assert.ok(CIRCUITS[id], 'circuito sconosciuto ' + id);
  });
  // Monza in Italia, Interlagos a sud dell'equatore e a ovest di Greenwich
  assert.ok(GEO['it-1922'].lat > 45 && GEO['it-1922'].lat < 46 && GEO['it-1922'].lng > 9 && GEO['it-1922'].lng < 9.5);
  assert.ok(GEO['br-1940'].lat < -23 && GEO['br-1940'].lng < -46);
});

t('senza chiave pubblica Mapbox non parte', async () => {
  const r = await openMapbox();
  assert.deepStrictEqual(r, { why: 'chiave' });
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e && e.message).split('\n')[0]); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
