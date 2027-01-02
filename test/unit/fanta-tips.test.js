// Prove di src/logic/fanta-tips.js (19/12, Aiuti Fanta automatici e dell'admin).
const assert = require('assert');
const T = require('../../src/logic/fanta-tips');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS ', name); } catch (e) { fail++; console.log('FAIL ', name, '\n   ', e.message); } };

const drivers = [
  { id: 'leclerc', code: 'LEC', name: 'C. Leclerc' }, { id: 'antonelli', code: 'ANT', name: 'K. Antonelli' },
  { id: 'norris', code: 'NOR', name: 'L. Norris' }, { id: 'lawson', code: 'LAW', name: 'L. Lawson' },
];
const races = [
  { round: 1, drivers: { LEC: { pos: 5 }, ANT: { pos: 2 }, NOR: { pos: 3 }, LAW: { pos: 9 } } },
  { round: 2, drivers: { LEC: { pos: 1 }, ANT: { pos: 4 }, NOR: { pos: 2 }, LAW: { pos: 10 } } },
  { round: 3, drivers: { LEC: { pos: 2 }, ANT: { pos: 3 }, NOR: { pos: 1 }, LAW: { pos: 11 } } },
  { round: 4, drivers: { LEC: { pos: 1 }, ANT: { pos: 1 }, NOR: { pos: 6 }, LAW: { pos: 12 } } },
];
const standings = { drivers: [{ id: 'antonelli', position: 1, points: 120 }, { id: 'leclerc', position: 2, points: 100 }] };
const fanta = { drivers: { leclerc: { price: 20, pts: 200 }, antonelli: { price: 25, pts: 250 }, lawson: { price: 9, pts: 180 }, norris: { price: 0, pts: 99 } } };

t('forma: più punti nelle ultime 3 gare già corse, con i piazzamenti veri', () => {
  const tips = T.autoTips({ drivers, races, round: 5 });
  assert.strictEqual(tips.length, 1);
  // ultime 3: round 2-4. LEC 1,2,1 = 25+18+25 = 68; ANT 4,3,1 = 12+15+25 = 52; NOR 2,1,6 = 18+25+8 = 51
  assert.deepStrictEqual(tips[0], { id: 'auto:forma', kind: 'forma', driverId: 'leclerc', driver: 'C. Leclerc', note: 'Nelle ultime 3 gare: 1°, 2°, 1° (68 punti)' });
});
t('forma: una gara non ancora corsa (round uguale o dopo il weekend) non conta', () => {
  const tips = T.autoTips({ drivers, races, round: 4 });
  // ultime 3 prima del round 4: 1-3. LEC 5,1,2 = 10+25+18 = 53; NOR 3,2,1 = 15+18+25 = 58
  assert.strictEqual(tips[0].driverId, 'norris');
  assert.strictEqual(tips[0].note, 'Nelle ultime 3 gare: 3°, 2°, 1° (58 punti)');
});
t('forma: con una sola gara corsa il testo dice "ultima gara"', () => {
  const tips = T.autoTips({ drivers, races: [races[0]], round: 2 });
  assert.strictEqual(tips[0].note, "Nell'ultima gara: 2° (18 punti)");
});
t('leader: chi ha più punti nel mondiale, con i punti veri', () => {
  const tips = T.autoTips({ drivers, standings });
  assert.deepStrictEqual(tips.map(x => x.kind), ['leader']);
  assert.strictEqual(tips[0].note, 'Leader del mondiale con 120 punti: il 2X più sicuro');
});
t('affare: miglior rapporto punti FantaF1 per M$, solo con prezzo e punti veri', () => {
  const tips = T.autoTips({ drivers, fanta });
  assert.strictEqual(tips.length, 1);
  assert.strictEqual(tips[0].driverId, 'lawson');
  assert.strictEqual(tips[0].note, '180 punti FantaF1 a 9 M$: il rapporto migliore');
});
t('dati mancanti: il consiglio si salta, niente vuoti né numeri inventati', () => {
  assert.deepStrictEqual(T.autoTips({}), []);
  assert.deepStrictEqual(T.autoTips({ drivers, races: [], standings: { drivers: [{ id: 'leclerc', points: 0 }] }, fanta: { drivers: { leclerc: { price: 20, pts: 0 } } } }), []);
  assert.deepStrictEqual(T.autoTips({ drivers, races: [{ round: 1, drivers: { LEC: { pos: null } } }] }), []);
});
t('massimo 3 consigli e nessun pilota doppio se ce n\'è un altro adatto', () => {
  const tips = T.autoTips({ drivers, races, standings, fanta, round: 5 });
  assert.deepStrictEqual(tips.map(x => x.kind), ['forma', 'leader', 'affare']);
  assert.deepStrictEqual(tips.map(x => x.driverId), ['leclerc', 'antonelli', 'lawson']);
  // se il leader è anche il migliore in forma, la forma passa al successivo
  const t2 = T.autoTips({ drivers, races: [{ round: 1, drivers: { ANT: { pos: 1 }, LEC: { pos: 2 } } }], standings, round: 2 });
  assert.deepStrictEqual(t2.map(x => x.driverId), ['leclerc', 'antonelli']);
});
t('documento admin: pulizia, 160 caratteri, al massimo 5 per gara', () => {
  const custom = Array.from({ length: 8 }, (_, i) => ({ id: 'c' + i, driverId: 'norris', note: 'x'.repeat(200), at: i }));
  const c = T.cleanTips({ races: { r1: { auto: false, custom: [...custom, { id: '', driverId: 'a', note: 'no' }, null] }, r2: 'no' } });
  assert.strictEqual(c.races.r1.custom.length, 5);
  assert.strictEqual(c.races.r1.custom[0].note.length, 160);
  assert.strictEqual(c.races.r1.auto, false);
  assert.strictEqual(c.races.r2, undefined);
  assert.deepStrictEqual(T.cleanTips(null), { races: {} });
});
t('cosa mostra la scheda: redazione per prima, automatici spenti dall\'interruttore', () => {
  const auto = T.autoTips({ drivers, races, standings, fanta, round: 5 });
  const nameOf = id => (drivers.find(d => d.id === id) || {}).name || null;
  const doc = { races: { r1: { auto: true, custom: [{ id: 'c1', driverId: 'norris', note: 'Ottimo in qualifica', at: 1 }, { id: 'c2', driverId: 'ghost', note: 'sconosciuto', at: 2 }] } } };
  const on = T.tipsFor({ doc, raceId: 'r1', auto, nameOf });
  assert.deepStrictEqual(on[0], { id: 'c1', source: 'custom', driver: 'L. Norris', note: 'Ottimo in qualifica' });
  assert.strictEqual(on.length, 4, 'pilota sconosciuto saltato');
  doc.races.r1.auto = false;
  assert.deepStrictEqual(T.tipsFor({ doc, raceId: 'r1', auto, nameOf }).map(x => x.id), ['c1']);
  assert.strictEqual(T.tipsFor({ doc: null, raceId: 'r9', auto, nameOf }).length, 3);
});

console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
