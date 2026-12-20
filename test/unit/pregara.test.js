// Prove di src/logic/pregara.js (19/12, design "Sector 4: Pre-gara").
const assert = require('assert');
const P = require('../../src/logic/pregara');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS ', name); } catch (e) { fail++; console.log('FAIL ', name, '\n   ', e.message); } };

t('proposte: 1 sosta M-H, 1 sosta S-H, 2 soste S-M-H, coi giri della gara', () => {
  const p = P.presets(57);
  assert.deepStrictEqual(p.map(x => x.key), ['MH', 'SH', 'SMH']);
  assert.deepStrictEqual(p.map(x => x.label), ['1 SOSTA', '1 SOSTA', '2 SOSTE']);
  assert.deepStrictEqual(p[0].stints, [{ c: 'M', to: 24 }, { c: 'H', to: 57 }]);
  assert(p.every(x => x.stints[x.stints.length - 1].to === 57));
  assert.strictEqual(p[2].desc, 'Morbide → Medie → Dure');
  assert.strictEqual(P.presetOf([{ c: 'M', to: 30 }, { c: 'H', to: 57 }], 57).key, 'MH', 'il giro della sosta non conta');
  assert.strictEqual(P.presetOf([{ c: 'H', to: 30 }, { c: 'M', to: 57 }], 57), null);
});

t('voti della lega: solo strategie valide dei membri presenti, in percentuale', () => {
  const m = [{ strat: { r1: 'MH' } }, { strat: { r1: 'MH' } }, { strat: { r1: 'SH' } }, { strat: { r1: 'x<' } }, { strat: {} }, { gone: true, strat: { r1: 'SH' } }];
  const r = P.leaguePicks(m, 'r1');
  assert.strictEqual(r.total, 3); assert.strictEqual(r.members, 5);
  assert.deepStrictEqual(r.rows, [{ key: 'MH', n: 2, pct: 67 }, { key: 'SH', n: 1, pct: 33 }]);
  assert.deepStrictEqual(P.leaguePicks(null, 'r1'), { total: 0, members: 0, rows: [] });
});

t('+5 se le soste sono quelle del vincitore, solo se scelta prima della chiusura', () => {
  const R = { drivers: { VER: { pos: 2, st: [['M', 1, 20], ['H', 21, 57]] }, NOR: { pos: 1, st: [['S', 1, 15], ['M', 16, 40], ['H', 41, 57]] } } };
  const start = Date.parse('2026-12-06T13:00:00Z');
  const two = { stints: [{ c: 'S', to: 14 }, { c: 'M', to: 34 }, { c: 'H', to: 57 }], at: start - 3600e3 };
  assert.strictEqual(P.winnerStops(R), 2);
  assert.strictEqual(P.stratBonus(two, R, start), 5);
  assert.strictEqual(P.stratBonus({ ...two, at: start - 10 * 60e3 }, R, start), 0, 'dopo la chiusura niente');
  assert.strictEqual(P.stratBonus({ stints: [{ c: 'M', to: 24 }, { c: 'H', to: 57 }], at: 0 }, R, start), 0, 'soste diverse');
  assert.strictEqual(P.stratBonus(two, {}, start), 0, 'senza risultato niente');
});

t('strategie per la lega: solo chiavi valide, le ultime 30', () => {
  const preds = {}; for (let i = 0; i < 35; i++) preds['r' + i] = { stints: [{ c: 'M', to: 20 }, { c: 'H', to: 50 }] };
  preds.bad = { stints: [{ c: 'Z', to: 3 }] };
  const k = P.stratKeys(preds);
  assert.strictEqual(Object.keys(k).length, 30); assert(!k.bad); assert.strictEqual(k.r34, 'MH');
});

console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
