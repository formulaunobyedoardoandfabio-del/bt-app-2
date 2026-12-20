// 6/12: modalità fine stagione (src/logic/offseason.js) coi dati veri dell'app (real-weekend.js).
// Uso: node test/unit/offseason.test.js
const assert = require('assert');
const O = require('../../src/logic/offseason');
const W = require('../../src/data/real-weekend');

let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + '\n      → ' + e.message); } };
const start = r => Date.parse(r.t);

t('stagione finita 3 ore dopo il via dell\'ultima gara, non prima; senza calendario no', () => {
  const R = [{ t: '2026-11-29T16:00:00Z' }, { t: '2026-12-06T13:00:00Z' }];
  assert.strictEqual(O.seasonOver(R, Date.parse('2026-12-06T15:59:00Z'), start), false);
  assert.strictEqual(O.seasonOver(R, Date.parse('2026-12-06T16:00:00Z'), start), true);
  assert.strictEqual(O.seasonOver([], Date.now(), start), false);
  assert.strictEqual(O.seasonOver([{ t: 'boh' }], Date.now(), start), false);
});

t('campione coi numeri veri dei weekend: vittorie, podi e pole contati per sigla', () => {
  const races = W.races || [], quali = W.quali || [];
  const first = races.map(r => Object.entries(r.drivers || {}).find(([, d]) => d && d.pos === 1)).filter(Boolean)[0];
  assert(first, 'nei dati c\'è almeno un vincitore');
  const code = first[0];
  const st = { drivers: [{ id: 'a', position: 1, points: 400 }, { id: 'b', position: 2, points: 380 }] };
  const c = O.champion({ standings: st, weekend: { races, quali }, codeOf: id => (id === 'a' ? code : 'ZZZ') });
  assert.strictEqual(c.id, 'a'); assert.strictEqual(c.margin, 20); assert.strictEqual(c.second, 'b');
  assert(c.wins >= 1 && c.podiums >= c.wins, JSON.stringify(c));
  assert(c.poles === null || c.poles >= 0);
  assert.strictEqual(O.champion({ standings: { drivers: [st.drivers[0]] }, weekend: {}, codeOf: () => 'X' }), null, 'con un solo pilota niente');
});

t('classifica finale in ordine; righe rovinate scartate; giorni che mancano', () => {
  assert.deepStrictEqual(O.finalTable([{ id: 'b', position: 2, points: 10 }, { id: 'a', position: 1, points: 20 }, { id: 'c', position: null, points: 1 }]).map(x => x.id), ['a', 'b']);
  const now = Date.parse('2026-12-06T12:00:00Z');
  assert.strictEqual(O.daysTo('2026-12-08T12:00:00Z', now), 2);
  assert.strictEqual(O.daysTo('2026-12-01', now), null);
  assert.strictEqual(O.daysTo('', now), null);
});

t('card a tempo: classifica finale 7 giorni, Second Screen e Ghost Lap fino a 2 giorni dopo la gara', () => {
  const st = r => Date.parse(r.t);
  const R = [{ t: '2026-11-29T16:00:00Z' }, { t: '2026-12-06T13:00:00Z' }];
  assert.strictEqual(O.finalCardOn(R, Date.parse('2026-12-06T15:00:00Z'), st), false, 'gara non ancora finita');
  assert.strictEqual(O.finalCardOn(R, Date.parse('2026-12-13T16:00:00Z'), st), true, 'ultimo momento dei 7 giorni');
  assert.strictEqual(O.finalCardOn(R, Date.parse('2026-12-13T16:01:00Z'), st), false, 'dopo 7 giorni sparisce');
  assert.strictEqual(O.nearRace(R, Date.parse('2026-12-08T16:00:00Z'), st), true, 'fino a 2 giorni dopo la fine');
  assert.strictEqual(O.nearRace(R, Date.parse('2026-12-08T16:01:00Z'), st), false, 'dopo 2 giorni niente');
  assert.strictEqual(O.nearRace(R, Date.parse('2026-12-19T12:00:00Z'), st), false, 'in inverno niente');
  assert.strictEqual(O.nearRace(R, Date.parse('2026-12-03T13:00:00Z'), st), true, 'da 3 giorni prima del via');
  assert.strictEqual(O.nearRace(R, Date.parse('2026-12-03T12:59:00Z'), st), false);
  assert.strictEqual(O.raceLongGone(R[0], Date.parse('2026-12-01T19:01:00Z'), st), true);
  assert.strictEqual(O.raceLongGone(R[0], Date.parse('2026-12-01T19:00:00Z'), st), false);
});

console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
