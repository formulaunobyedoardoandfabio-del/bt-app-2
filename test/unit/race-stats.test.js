// 30/12 (Edoardo): classifiche Overtake Masters, Last Lap Heroes, Rain Masters, Tire Whisperers.
// Dati veri salvati (test/fixtures/race-stats): Australia 2025 (bagnata, tre Safety Car) e Cina 2025 (asciutta, tre
// squalificati: Leclerc, Hamilton, Gasly). La rete è finta: il servizio legge gli stessi file.
// Uso: node test/unit/race-stats.test.js [filtro]
const assert = require('assert');
const path = require('path');
const R = require('../../src/logic/race-stats');
const { driverIdOf } = require('../../src/services/compat');
const AUS = require('../fixtures/race-stats/2025-01-australia.json');
const CHN = require('../fixtures/race-stats/2025-02-cina.json');
const idOf = d => driverIdOf([d.givenName, d.familyName].join(' ')) || null;
const stats = fx => R.raceStats({ results: fx.results, laps: fx.laps, pits: fx.pits, of1: fx.of1 }, idOf);

const tests = []; let pass = 0, fail = 0;
const t = (name, fn) => tests.push([name, fn]);

t('Australia 2025: gara bagnata, punti pioggia ufficiali, niente degrado gomme', () => {
  const s = stats(AUS);
  assert.strictEqual(s.wet, true);
  assert.strictEqual(s.interrupted, false);
  assert.strictEqual(s.drivers.norris.rain, 25);
  assert.strictEqual(s.drivers.verstappen.rain, 18);
  assert.strictEqual(s.drivers.hamilton.rain, 1, '10° = 1 punto');
  assert.strictEqual(s.drivers.gasly.rain, 0, '11° = 0');
  assert.ok(Object.values(s.drivers).every(d => d.tyre === null), 'gara bagnata: gomme fuori dal confronto');
});

t('Australia 2025: Piastri passa Hamilton all\'ultimo giro (+1 / -1), Antonelli rimonta in pista', () => {
  const s = stats(AUS);
  assert.strictEqual(s.drivers.piastri.last, 1);
  assert.strictEqual(s.drivers.hamilton.last, -1);
  assert.ok(s.drivers.antonelli.g >= 5, 'Antonelli da 16° a 4°: ' + JSON.stringify(s.drivers.antonelli));
  assert.strictEqual(s.drivers.sainz.last, null, 'ritirato: niente ultimo giro');
});

t('Cina 2025: asciutta, squalificati fuori dall\'ultimo giro, degrado gomme per stint', () => {
  const s = stats(CHN);
  assert.strictEqual(s.wet, false);
  ['leclerc', 'hamilton', 'gasly'].forEach(id => assert.strictEqual(s.drivers[id].last, null, id + ' squalificato'));
  assert.strictEqual(s.drivers.norris.rain, null, 'gara asciutta: niente punti pioggia');
  assert.ok(Array.isArray(s.drivers.norris.tyre) && s.drivers.norris.tyre.length >= 1, 'stint valutati: ' + JSON.stringify(s.drivers.norris.tyre));
  Object.values(s.drivers).forEach(d => (d.tyre || []).forEach(x => assert.ok(Math.abs(x) < 10, 'degrado ragionevole: ' + x)));
});

t('giri neutralizzati: Safety Car dal giro del DEPLOYED al giro dopo IN THIS LAP', () => {
  const n = R.neutralLaps([
    { date: '1', lap_number: 10, category: 'SafetyCar', message: 'SAFETY CAR DEPLOYED' },
    { date: '2', lap_number: 13, category: 'SafetyCar', message: 'SAFETY CAR IN THIS LAP' },
    { date: '3', lap_number: 30, category: 'Flag', flag: 'RED', message: 'RED FLAG' },
  ], 50);
  assert.deepStrictEqual([...n].sort((a, b) => a - b), [10, 11, 12, 13, 14, 30, 31]);
});

t('classifiche della stagione: somme, regole dei punti, parità', () => {
  const by = { 1: stats(AUS), 2: stats(CHN) };
  const ov = R.overtakeMasters(by), ov1 = ov.find(r => r.driver === 'antonelli');
  const a = by[1].drivers.antonelli, c = by[2].drivers.antonelli;
  assert.strictEqual(ov1.total, (2 * a.g - a.l) + (2 * c.g - c.l));
  assert.ok(ov.every((r, i) => i === 0 || ov[i - 1].total >= r.total), 'ordinata');
  const ll = R.lastLapHeroes(by);
  assert.strictEqual(ll.find(r => r.driver === 'piastri').total, 5 + 5 * Math.max(0, by[2].drivers.piastri.last) + 2 * Math.min(0, by[2].drivers.piastri.last));
  assert.strictEqual(ll.find(r => r.driver === 'hamilton').total, -2, 'una posizione persa = -2 (Cina: squalificato, non conta)');
  const rain = R.rainMasters(by);
  assert.strictEqual(rain.wetRaces, 1);
  assert.strictEqual(rain.rows[0].driver, 'norris');
  assert.strictEqual(rain.rows[0].total, 25);
  assert.deepStrictEqual(R.rainMasters({ 2: by[2] }), { wetRaces: 0, rows: [] }, 'nessuna gara bagnata: non disponibile');
  const tw = R.tireWhisperers(by, 2);
  assert.ok(tw.length > 0 && tw.every((r, i) => i === 0 || tw[i - 1].deg <= r.deg), 'degrado dal più basso');
  const interrupted = { 3: { ...by[2], interrupted: true } };
  assert.strictEqual(R.lastLapHeroes(interrupted).length, 0, 'gara interrotta: niente punti ultimo giro');
});

t('servizio /api/race-stats: con la rete finta risponde coi dati della gara e la cache lunga', async () => {
  const FX = { 1: AUS, 2: CHN };
  const page = obj => ({ ok: true, status: 200, json: async () => obj });
  const fake = async url => {
    const u = new URL(url), m = u.pathname.match(/\/ergast\/f1\/2025\/(\d+)\/(results|laps|pitstops)\.json/);
    if (m) {
      const fx = FX[m[1]];
      if (!fx) return page({ MRData: { total: '0', RaceTable: { Races: [] } } });
      const race = m[2] === 'results' ? { date: fx.date, Results: fx.results } : m[2] === 'laps' ? { Laps: fx.laps } : { PitStops: fx.pits };
      return page({ MRData: { total: '1', RaceTable: { Races: [race] } } });
    }
    if (u.pathname.endsWith('/sessions')) return page([{ session_key: 1, date_start: AUS.date + 'T05:00:00+00:00' }, { session_key: 2, date_start: CHN.date + 'T07:00:00+00:00' }]);
    const k = u.searchParams.get('session_key'), fx = k === '1' ? AUS : CHN;
    if (u.pathname.endsWith('/stints')) return page(fx.of1.stints);
    if (u.pathname.endsWith('/laps')) return page(fx.of1.laps);
    if (u.pathname.endsWith('/race_control')) return page(fx.of1.rc);
    return { ok: false, status: 404, json: async () => ({}) };
  };
  require.cache[require.resolve('../../api/_lib/net')] = { id: 'net', filename: 'net', loaded: true, exports: { fetchT: fake, TIMEOUT_MS: 1 } };
  delete require.cache[require.resolve('../../api/_lib/race-stats')];
  const handler = require('../../api/_lib/race-stats');
  const call = async q => { const res = { h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; } }; await handler({ query: q }, res); return res; };
  const ok = await call({ season: '2025', round: '1' });
  assert.strictEqual(ok.code, 200);
  assert.strictEqual(ok.body.complete, true);
  assert.strictEqual(ok.body.stats.wet, true);
  assert.strictEqual(ok.body.stats.drivers.norris.rain, 25);
  assert.ok(/s-maxage=2592000/.test(ok.h['Cache-Control']), 'gara completa: cache di 30 giorni');
  const none = await call({ season: '2025', round: '9' });
  assert.strictEqual(none.code, 404, 'gara non ancora corsa');
  const bad = await call({ season: 'x', round: '1' });
  assert.strictEqual(bad.code, 400);
});

t('telefono: una gara che non arriva (Jolpica dice di no) si riprova dopo le altre', async () => {
  const S = require('../../src/services/race-stats');
  const calls = [];
  let first = true;
  const fake = async url => {
    const r = +new URL(url).searchParams.get('round'); calls.push(r);
    if (r === 2 && first) { first = false; return { ok: false, status: 502, json: async () => ({ ok: false }) }; }
    return { ok: true, status: 200, json: async () => ({ ok: true, complete: true, stats: { wet: false, interrupted: false, drivers: { ['d' + r]: { g: r, l: 0, last: 0, rain: null, tyre: [] } } } }) };
  };
  const got = await new Promise(resolve => { S.loadSeason(2099, [1, 2, 3], by => { if (Object.keys(by).length === 3) resolve(by); }, fake, 1); setTimeout(() => resolve(null), 2000); });
  assert.ok(got && got[2], 'la gara 2 arriva al secondo giro: ' + JSON.stringify(calls));
  assert.deepStrictEqual(calls, [1, 2, 3, 2]);
});

(async () => {
  const filter = process.argv[2] ? new RegExp(process.argv[2], 'i') : null;
  for (const [name, fn] of tests) {
    if (filter && !filter.test(name)) continue;
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
