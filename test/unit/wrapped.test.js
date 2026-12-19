// Prove del Wrapped (6/12): registro locale (src/services/wrapped-track.js) e calcolo delle schermate
// (src/logic/wrapped.js): solo dati veri, soglie, edizione della pausa estiva che prende solo quello di prima.
// Uso: node test/unit/wrapped.test.js [filtro]
const assert = require('assert');
const { createWrappedTrack, clean } = require('../../src/services/wrapped-track');
const W = require('../../src/logic/wrapped');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const mem = () => { const m = {}; return { m, get: k => m[k], set: (k, v) => { m[k] = JSON.parse(JSON.stringify(v)); } }; };
const at = s => Date.parse(s);
const RACES = [
  { id: 'r1', name: "GP d'Australia", circuit: 'Albert Park', round: 1, date: '2026-03-08T05:00:00' },
  { id: 'r2', name: 'GP di Cina', circuit: 'Shanghai', round: 2, date: '2026-03-15T08:00:00' },
  { id: 'r3', name: 'GP di Gran Bretagna', circuit: 'Silverstone', round: 3, date: '2026-07-05T15:00:00' },
  { id: 'r4', name: "GP d'Ungheria", circuit: 'Hungaroring', round: 4, date: '2026-07-26T15:00:00' },
  { id: 'r5', name: "GP d'Olanda", circuit: 'Zandvoort', round: 5, date: '2026-08-23T15:00:00' },
  { id: 'r6', name: 'GP di Abu Dhabi', circuit: 'Yas Marina', round: 6, date: '2026-12-06T14:00:00' },
];
const DRIVERS = [{ id: 'leclerc', code: 'LEC', name: 'Charles Leclerc', team: 'Ferrari', color: '#E8002D', num: 16 }, { id: 'norris', code: 'NOR', name: 'Lando Norris', team: 'McLaren', color: '#FF8000', num: 4 },
  { id: 'piastri', code: 'PIA', name: 'Oscar Piastri', team: 'McLaren', color: '#FF8000', num: 81 }, { id: 'russell', code: 'RUS', name: 'George Russell', team: 'Mercedes', color: '#27F4D2', num: 63 }];

t('registro: aperture a 45 minuti, notizia contata una volta, giri unici, salvataggio solo con flush e dati rovinati = zero', () => {
  let now = at('2026-07-05T14:00:00');
  const st = mem(), tr = createWrappedTrack({ storage: st, now: () => now });
  assert.strictEqual(tr.open(), true); now += 10 * 60000; assert.strictEqual(tr.open(), false); now += 50 * 60000; assert.strictEqual(tr.open(), true);
  assert.strictEqual(tr.read('a1', { words: 800, cat: 'Gare', drivers: ['LEC'] }), true);
  assert.strictEqual(tr.read('a1', { words: 800 }), false);
  tr.lap('s1', 'r3', 1); tr.lap('s1', 'r3', 1); tr.lap('s1', 'r3', 2);
  tr.chat('BOX BOX, che undercut!', 'r3');
  assert.strictEqual(st.m['bt-wrapped'], undefined, 'niente scritture a ogni evento');
  tr.flush();
  const s = st.m['bt-wrapped'];
  assert.strictEqual(s.days['2026-07-05'], 2); assert.strictEqual(s.words['2026-07'], 800); assert.deepStrictEqual(s.laps.s1.l, [1, 2]);
  assert.strictEqual(s.chatWords['2026-07'].box, 2); assert.strictEqual(s.chatWords['2026-07'].undercut, 1);
  assert.deepStrictEqual(clean({ v: 2, days: 'x' }).days, {}); assert.deepStrictEqual(clean('rovinato').ids, []);
});

t('Wrapped di fine stagione: schermate solo coi dati veri e sopra le soglie', () => {
  const track = { days: {}, heat: {}, words: { '2026-05': 9000 }, reads: { '2026-05': 12 }, longest: { '2026-05': 2100 }, cats: { '2026-05': { Gare: 3, Tecnica: 1 } }, drvNews: { '2026-05': { LEC: 5 } }, drvVisits: {}, chatN: { '2026-06': 4 }, chatGp: {}, chatWords: {},
    laps: { s1: { l: Array.from({ length: 52 }, (_, i) => i + 1), r: 'r3', d: '2026-07-05', at: '15:00' }, s2: { l: [1, 2, 3], r: 'r1', d: '2026-03-08', at: '05:02', n: 1 } }, ads: {} };
  for (let i = 0; i < 9; i++) track.days[`2026-04-${String(10 + i).padStart(2, '0')}`] = 1;
  const squadLog = [{ t: at('2026-03-01T10:00:00'), d: ['leclerc', 'norris'], c: [] }, { t: at('2026-07-01T10:00:00'), d: ['leclerc', 'piastri'], c: [] }];
  const w = W.buildWrapped({ ed: 'st', year: 2026, until: at('2026-12-06T20:00:00'), races: RACES, drivers: DRIVERS, track, favDriver: 'leclerc', saved: 7, squadLog,
    fantaWeekends: [{ raceId: 'r3', total: 41 }, { raceId: 'r1', total: 12 }], elo: [{ round: 1, rating: 1220 }, { round: 2, rating: 1205 }, { round: 3, rating: 1260 }],
    preds: { made: 6, hit: 2, byType: [['Previsioni', 4, 1], ['Sondaggi', 2, 1]] }, trophies: [['t1', 'Primo', 'x', at('2026-05-01T10:00:00')], ['t2', 'Secondo', 'y', null]], chatLoaded: 30 });
  const d = w.d;
  assert.deepStrictEqual(w.order, ['intro', 'laps', 'night', 'words', 'driver', 'streak', 'preds', 'fanta', 'elo', 'trophies', 'gp', 'sum']);
  assert.strictEqual(d.laps.total, 55); assert.strictEqual(d.laps.top.name, 'GP di Gran Bretagna');
  assert.deepStrictEqual(d.night, { sessions: 1, first: '05:02', list: [['Australia', 1]] });
  assert.strictEqual(d.words.saved, 7); assert.strictEqual(d.words.longest, 2100); assert.deepStrictEqual(d.words.cats, [['Gare', 75], ['Tecnica', 25]]);
  assert.strictEqual(d.driver.last, 'Leclerc'); assert.strictEqual(d.driver.news, 5); assert.strictEqual(d.driver.squad, 6);
  assert.deepStrictEqual(d.streak.max, 9); assert.strictEqual(d.streak.from, '10 aprile');
  assert.strictEqual(d.fanta.swaps, 1); assert.deepStrictEqual(d.fanta.last[0], { gp: 'Gran Bretagna', out: 'NOR', inn: 'PIA' }); assert.strictEqual(d.fanta.pts, 53); assert.deepStrictEqual(d.fanta.best, ['Gran Bretagna', 41]);
  assert.deepStrictEqual(d.elo.vals, [1200, 1220, 1205, 1260]); assert.deepStrictEqual(d.elo.best, ['GP di Gran Bretagna', 55]);
  assert.strictEqual(d.trophies.n, 1); assert.strictEqual(d.trophies.tot, 2);
  assert.strictEqual(d.gp.name, 'GP di Gran Bretagna'); assert.deepStrictEqual(d.gp.stats, [['52', 'giri guardati'], ['41', 'punti Fanta']]);
  assert.ok(!d.chat && !d.moment && !d.ads, 'sotto soglia: niente chat (34 < 100), momento e pubblicità');
  assert.ok(W.summaryTiles(d).some(x => x[0] === 'Giri guardati' && x[1] === 55));
});

t('pausa estiva: si apre tra Ungheria e Olanda e conta solo quello di prima; fine stagione dopo l\'ultima gara', () => {
  const br = W.summerBreak(RACES);
  assert.strictEqual(br.last.id, 'r4'); assert.strictEqual(br.next.id, 'r5');
  assert.strictEqual(W.editionNow(RACES, at('2026-08-01T10:00:00')).ed, 'es');
  assert.strictEqual(W.editionNow(RACES, at('2026-09-01T10:00:00')), null);
  assert.strictEqual(W.editionNow(RACES, at('2026-12-06T18:30:00')).ed, 'st');
  const e = W.editionNow(RACES, at('2026-08-01T10:00:00'));
  const w = W.buildWrapped({ ed: 'es', year: 2026, until: e.until, races: RACES, drivers: DRIVERS, track: { laps: { a: { l: Array.from({ length: 40 }, (_, i) => i + 1), r: 'r3', d: '2026-07-05' }, b: { l: Array.from({ length: 60 }, (_, i) => i + 1), r: 'r6', d: '2026-12-06' } } } });
  assert.strictEqual(w.tag, 'estate 2026'); assert.strictEqual(w.d.laps.total, 40, 'solo i giri prima della pausa');
});

(async () => {
  const filter = process.argv[2] || '';
  for (const [name, fn] of tests) {
    if (filter && !name.includes(filter)) continue;
    try { await fn(); pass++; console.log('ok  ', name); } catch (e) { fail++; console.log('FAIL', name, '\n     →', e.message); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
