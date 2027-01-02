// 12/12: Fanta Oscar 2026 (src/logic/fantaoscar.js): i premi di fine stagione di una lega, coi dati veri della lega
// (la storia delle squadre) e i risultati dei GP. Qui una lega finta piccola: 4 membri, 4 GP di sola gara.
// Uso: node test/unit/fantaoscar.test.js
const assert = require('assert');
const O = require('../../src/logic/fantaoscar');
const C = require('../../src/services/compat');

let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + '\n      → ' + e.message); } };

// GP di sola gara: punti 25, 18, 15, 12, 10, 8, 6, 4, 2, 1 (griglia = arrivo, niente sorpassi).
const race = (round, ids) => ({ round, race: { order: ids.map((id, i) => ({ id, pos: i + 1, grid: i + 1, dnf: false })), fastest: null }, quali: null, sprint: null });
const ROUNDS = [
  race(1, ['antonelli', 'russell', 'leclerc', 'hamilton', 'norris', 'piastri', 'verstappen', 'hadjar', 'sainz', 'albon']),
  race(2, ['russell', 'antonelli', 'norris', 'piastri', 'leclerc', 'hamilton', 'hadjar', 'verstappen', 'albon', 'sainz']),
  race(3, ['hadjar', 'antonelli', 'russell', 'norris', 'piastri', 'leclerc', 'hamilton', 'verstappen', 'sainz', 'albon']),
  race(4, ['hadjar', 'russell', 'antonelli', 'leclerc', 'norris', 'piastri', 'verstappen', 'hamilton', 'albon', 'sainz']),
];
const LOCK = r => Date.UTC(2026, 2, r * 7, 12);   // blocco di ogni GP
const DAY = 864e5, MIN = 60000;
const e = (t, d, c, b) => ({ t, d, c, b });
const START = Date.UTC(2026, 1, 1);
const MEMBERS = [
  { aid: 'uA', name: 'MarcoBox', color: '#2A7FFF', bonus: 0, log: [
    e(START, ['norris', 'piastri', 'leclerc', 'hamilton', 'sainz'], ['mclaren', 'ferrari'], 'norris'),
    e(LOCK(3) - DAY, ['norris', 'piastri', 'leclerc', 'hamilton', 'hadjar'], ['mclaren', 'ferrari'], 'norris'),
  ] },
  { aid: 'uB', name: 'PitStopPaolo', color: '#FF8A1E', bonus: 0, log: [
    e(START, ['antonelli', 'russell', 'verstappen', 'albon', 'gasly'], ['mercedes', 'redbull'], 'antonelli'),
    e(LOCK(3) - 3 * DAY, ['alonso', 'russell', 'verstappen', 'albon', 'gasly'], ['mercedes', 'redbull'], 'russell'),
  ] },
  { aid: 'uC', name: 'Fede_Kerb', color: '#14B8A6', bonus: 0, log: [
    e(START, ['antonelli', 'russell', 'hadjar', 'verstappen', 'albon'], ['mercedes', 'williams'], 'hadjar'),
  ] },
  { aid: 'uD', name: 'LucaPole', color: '#06B6D4', bonus: 0, log: [
    e(START, ['gasly', 'alonso', 'albon', 'sainz', 'verstappen'], ['alpine', 'astonmartin'], 'verstappen'),
    e(LOCK(3) - 2 * MIN, ['antonelli', 'russell', 'norris', 'leclerc', 'piastri'], ['mercedes', 'mclaren'], 'antonelli'),
  ] },
];
const run = (over = {}) => O.computeOscar({ members: MEMBERS, rounds: ROUNDS, lockOf: LOCK, meAid: 'uC', ...over });
const award = (o, id) => o.awards.find(a => a.id === id);

t('numeri della serata: GP coi risultati e squadre della lega; premi nell\'ordine del design', () => {
  const o = run();
  assert.strictEqual(o.gps, 4); assert.strictEqual(o.teams, 4);
  assert.deepStrictEqual(o.awards.map(a => a.id), ['acquisto', 'scambio', 'boost', 'ultimo', 'fedelta', 'rimonta']);
});

t('miglior acquisto: Hadjar preso al GP 3 da MarcoBox, 25 + 25 punti finché è rimasto; candidati in fila', () => {
  const a = award(run(), 'acquisto');
  assert.strictEqual(a.winner.name, 'MarcoBox');
  assert.deepStrictEqual(a.detail, { driver: 'hadjar', round: 3, pts: 50, gps: 2 });
  assert.strictEqual(a.stat, '+50');
  assert.strictEqual(a.why, 'Hadjar preso al GP 3 → +50 punti');
  assert.deepStrictEqual(a.nominees.map(n => [n.name, n.stat]), [['MarcoBox', '+50'], ['LucaPole', '+33']], 'chi ha comprato solo piloti a zero punti non è candidato');
  assert.strictEqual(a.nominees[1].sub, 'K. Antonelli · preso al GP 3');
});

t('peggior scambio: Antonelli venduto per Alonso, dal GP 3 a fine stagione 33 punti contro 0', () => {
  const a = award(run(), 'scambio');
  assert.strictEqual(a.winner.name, 'PitStopPaolo');
  assert.deepStrictEqual(a.detail, { sold: 'antonelli', bought: 'alonso', round: 3, soldPts: 33, boughtPts: 0, regret: 33, gps: 2, last: 4 });
  assert.strictEqual(a.stat, '−33');
  assert.strictEqual(a.nominees.length, 1, 'gli scambi andati bene (Sainz per Hadjar) non contano');
});

t('re del 2X: 3 su 4 per PitStopPaolo e LucaPole, a pari merito vince chi è più su in classifica', () => {
  const a = award(run(), 'boost');
  assert.deepStrictEqual(a.nominees.map(n => [n.name, n.stat]), [['PitStopPaolo', '3/4'], ['LucaPole', '3/4'], ['Fede_Kerb', '2/4']]);
  assert.strictEqual(a.why, '2X sul pilota migliore 3 volte su 4');
});

t('ultimo secondo: il cambio 2 minuti prima della chiusura del GP 3; quello del giorno prima no', () => {
  const a = award(run(), 'ultimo');
  assert.strictEqual(a.winner.name, 'LucaPole'); assert.strictEqual(a.detail.count, 1);
  assert.strictEqual(a.nominees.length, 1);
  assert.strictEqual(a.why, '1 cambio a meno di 5 minuti dalla chiusura');
});

t('fedeltà assoluta: zero cambi dal GP 1 (e TU per chi guarda)', () => {
  const a = award(run(), 'fedelta');
  assert.strictEqual(a.winner.name, 'Fede_Kerb'); assert.strictEqual(a.mine, true);
  assert.strictEqual(a.why, 'Stessa squadra dal GP 1, zero cambi');
  assert.deepStrictEqual(a.nominees.map(n => n.stat), ['0', '1', '1']);
});

t('rimonta dell\'anno: da 2° a 1° all\'ultimo GP coi punti dei GP', () => {
  const a = award(run(), 'rimonta');
  assert.strictEqual(a.winner.name, 'Fede_Kerb');
  assert.deepStrictEqual([a.detail.from, a.detail.to, a.detail.gps], [2, 1, 1]);
  assert.strictEqual(a.stat, '2°→1°');
  // LucaPole sotto zero nei primi due GP (Gasly e Alonso ritirati): senza la regola "supererebbe" chi non ha mai giocato.
  const dnf = r => (r.round > 2 ? r : { ...r, race: { ...r.race, order: r.race.order.concat([{ id: 'gasly', pos: null, grid: 11, dnf: true }, { id: 'alonso', pos: null, grid: 12, dnf: true }]) } });
  const idle = run({ rounds: ROUNDS.map(dnf), members: MEMBERS.concat([{ aid: 'uZ', name: 'Mai giocato', color: '#999999', bonus: 0, log: [] }]) });
  const names = award(idle, 'rimonta').nominees.map(n => n.name);
  assert(names.length && !names.includes('LucaPole'), 'chi non ha mai fatto la squadra non conta nella classifica della rimonta: ' + names);
  assert.strictEqual(idle.teams, 5, 'ma è tra le squadre della lega');
});

t('premi senza dati non ci sono: nessun cambio all\'ultimo, lega di uno, stagione senza GP', () => {
  const calm = MEMBERS.map(m => m.aid !== 'uD' ? m : { ...m, log: [m.log[0], { ...m.log[1], t: LOCK(3) - DAY }] });
  assert(!award(run({ members: calm }), 'ultimo'), 'nessuno ha cambiato a meno di 5 minuti');
  const solo = run({ members: [MEMBERS[0]] });
  assert(!award(solo, 'fedelta') && !award(solo, 'rimonta'), 'in una lega di uno niente fedeltà né rimonta');
  assert.strictEqual(run({ rounds: [] }).awards.length, 0, 'senza risultati nessun premio');
  assert.strictEqual(O.computeOscar({}).awards.length, 0);
  const late = MEMBERS.map(m => ({ ...m, log: m.log.map(x => ({ ...x, t: LOCK(4) + DAY })) }));
  assert.strictEqual(run({ members: late }).awards.length, 0, 'squadre fatte dopo l\'ultimo GP: niente');
});

t('card per la chat: link "oscar" che passa i controlli della chat, una riga per premio', () => {
  const o = run(), k = O.chatLink(o, 'Amici del Box', 2026), clean = C.linkOf(k);
  assert(clean, 'linkOf lo accetta');
  assert.strictEqual(clean.t, 'oscar');
  assert.strictEqual(clean.ti, 'Fanta Oscar 2026 · Amici del Box');
  assert.strictEqual(clean.su, '6 premi · 4 squadre · 4 GP');
  assert.strictEqual(clean.ln.length, 6);
  assert.strictEqual(clean.ln[0], 'Miglior acquisto: MarcoBox (+50 punti)');
  assert(!/—/.test(JSON.stringify(o) + JSON.stringify(k)), 'niente lineette lunghe');
});

console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
