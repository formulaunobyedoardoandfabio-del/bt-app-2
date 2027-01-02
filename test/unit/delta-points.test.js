// Prove della Classifica B&T (src/logic/delta-points.js) e dello slot a tempo del Fanta Oscar (src/config/seasonalModules.js).
// I numeri di prova (Max +55, Liam +45, Franco +17, Ollie +14, Isaac -29, George -98) stanno solo qui: nell'app ci sono
// solo i risultati veri di Jolpica.
// Uso: node test/unit/delta-points.test.js [filtro]
const assert = require('assert');
const D = require('../../src/logic/delta-points');
const S = require('../../src/config/seasonalModules');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

// [pilota, griglia, arrivo ('DNF' per ritiro)] per gara: ogni pilota ha le sue gare, un round per riga.
const MOCK = {
  verstappen: [[10, 1], [8, 2], [6, 3], [11, 5]],
  lawson: [[12, 4], [15, 3], [11, 2]],
  colapinto: [[14, 6], [13, 7], [12, 9], [16, 10]],
  bearman: [[18, 5], [11, 8]],
  hadjar: [[4, 9], [5, 'DNF'], [7, 12], [9, 15], [10, 13]],
  russell: [[1, 'DNF'], [1, 6], [2, 'DNF'], [1, 5], [2, 9], [3, 6]],
};
const TEAM = { verstappen: 'redbull', lawson: 'racingbulls', colapinto: 'alpine', bearman: 'haas', hadjar: 'redbull', russell: 'mercedes' };
const TIERS = { redbull: 'front_runner', mercedes: 'front_runner', racingbulls: 'midfield', alpine: 'midfield', haas: 'backmarker' };
function mockRounds() {
  const n = Math.max(...Object.values(MOCK).map(a => a.length));
  return Array.from({ length: n }, (_, i) => ({ round: i + 1, race: { order: Object.entries(MOCK).filter(([, a]) => a[i]).map(([id, a]) => ({ id, grid: a[i][0], pos: a[i][1] === 'DNF' ? 20 : a[i][1], dnf: a[i][1] === 'DNF' })) } }));
}
const entries = () => D.entriesFromRounds(mockRounds(), { season: 2026, teamOf: TEAM, tiers: TIERS });
const totals = rows => Object.fromEntries(rows.map(r => [r.driver, r.total_delta_pts]));

t('casi limite: pole + ritiro = -25, P3 → vittoria = +10, P15 → P11 = 0', () => {
  assert.strictEqual(D.deltaOf(1, 'DNF'), -25);
  assert.strictEqual(D.deltaOf(3, 1), 10);
  assert.strictEqual(D.deltaOf(15, 11), 0);
  assert.strictEqual(D.pointsFor(10), 1);
  assert.strictEqual(D.pointsFor(11), 0);
});
t('una gara: pit lane (griglia 0) e squalifica contano come 0 punti', () => {
  const e = D.entriesFromRounds([{ round: 3, race: { order: [{ id: 'a', grid: 0, pos: 4, dnf: false }, { id: 'b', grid: 2, pos: 5, dnf: true }] } }], { season: 2026, teamOf: { a: 'x', b: 'y' } });
  assert.deepStrictEqual(e.map(x => [x.driver, x.grid_pos, x.finish_pos, x.grid_pts, x.finish_pts, x.delta_pts]), [['a', null, 4, 0, 12, 12], ['b', 2, 'DNF', 18, 0, -18]]);
  assert.strictEqual(e[0].team_tier, null);
});
t('stagione: somma per pilota, dal più alto al più basso (+55 … -98)', () => {
  const rows = D.summarize(entries());
  assert.deepStrictEqual(rows.map(r => [r.driver, r.total_delta_pts]), [['verstappen', 55], ['lawson', 45], ['colapinto', 17], ['bearman', 14], ['hadjar', -29], ['russell', -98]]);
  const g = rows.find(r => r.driver === 'russell');
  assert.deepStrictEqual([g.races_count, g.dnf_count, g.avg_grid_pos, g.avg_finish_pos], [6, 2, 1.7, 6.5]);
  assert.strictEqual(D.tagOf(g), 'Forte al sabato, penalizzato dal tetto dei punti');
  assert.strictEqual(D.tagOf(rows[0]), 'Massimizza la domenica');
});
t('senza ritiri: le gare non finite non contano', () => {
  const tt = totals(D.summarize(entries(), { includeDnf: false }));
  assert.strictEqual(tt.hadjar, -19);
  assert.strictEqual(tt.russell, -55);
  assert.strictEqual(tt.verstappen, 55);
});
t('fascia: solo i piloti di quella fascia; classifica costruttori → fasce', () => {
  assert.deepStrictEqual(Object.keys(totals(D.summarize(entries(), { tier: 'midfield' }))).sort(), ['colapinto', 'lawson']);
  const tiers = D.tiersFromStandings(['mercedes', 'ferrari', 'mclaren', 'redbull', 'racingbulls', 'alpine', 'haas', 'audi', 'williams', 'astonmartin', 'cadillac'].map((id, i) => ({ id, position: i + 1 })));
  assert.strictEqual(tiers.mclaren, 'front_runner');
  assert.strictEqual(tiers.haas, 'midfield');
  assert.strictEqual(tiers.williams, 'backmarker');
  assert.deepStrictEqual(D.tiersFromStandings([]), {});
  assert.strictEqual(D.signed(55) + D.signed(-98) + D.signed(0), '+55-980');
});
t('slot del Fanta Oscar: pre, oscar 14 giorni, poi niente; override solo se valido', () => {
  const end = Date.parse('2026-12-06T16:00:00Z'), DAY = 864e5;
  const at = d => S.resolveSeasonalSlot(new Date(end + d * DAY), { seasonEnd: end });
  assert.strictEqual(at(-1), 'pre');
  assert.strictEqual(at(0), 'oscar');
  assert.strictEqual(at(13.9), 'oscar');
  assert.strictEqual(at(14), 'expired');
  assert.strictEqual(S.resolveSeasonalSlot(end, { seasonEnd: null }), 'pre');
  assert.strictEqual(S.resolveSeasonalSlot(end, { seasonEnd: end, override: 'expired' }), 'expired');
  assert.strictEqual(S.resolveSeasonalSlot(end, { seasonEnd: end, override: 'boh' }), 'oscar');
  const races = [{ t: end - 3 * 3600e3 - 7 * DAY }, { t: end - 3 * 3600e3 }];
  assert.strictEqual(S.seasonEndMs(races, r => r.t), end);
  assert.strictEqual(S.seasonEndMs([{ t: NaN }, { t: 1 }], r => r.t), null);
});

t('costanza e coppie perfette: calcoli giusti su dati di prova', () => {
  const e = (driver, team, finish) => ({ driver, team, finish_pos: finish, finish_pts: D.pointsFor(finish) });
  const ents = [e('a', 'x', 1), e('a', 'x', 1), e('a', 'x', 1), e('b', 'x', 1), e('b', 'x', 9), e('b', 'x', 5), e('c', 'y', 2), e('c', 'y', 'DNF'), e('c', 'y', 2)];
  const c = D.consistency(ents);
  assert.deepStrictEqual(c.map(r => r.driver), ['a', 'b'], 'c ha solo 2 gare finite: fuori');
  assert.strictEqual(c[0].spread, 0);
  const p = D.partnership(ents);
  assert.strictEqual(p[0].team, 'x');
  assert.strictEqual(p[0].points, 25 * 4 + 2 + 10);
  assert.strictEqual(p[0].gap, 4);
  assert.strictEqual(p[1].gap, null, 'un solo pilota: niente scarto');
});

t('classifica delle qualifiche: media, pole e Q3 dai dati di qualifica', () => {
  const q = (...o) => ({ quali: { order: o.map(([id, pos, out]) => ({ id, pos, out: out || null })) } });
  const rounds = [q(['a', 1], ['b', 3], ['c', 2]), q(['a', 2], ['b', 15, 'Q1'], ['c', 1]), q(['a', 1], ['b', 4], ['c', 3]), { quali: null }];
  const r = D.qualifying(rounds);
  assert.deepStrictEqual(r.map(x => x.driver), ['a', 'c', 'b']);
  assert.strictEqual(r[0].poles, 2);
  assert.strictEqual(r[2].q3, 2);
  assert.strictEqual(D.qualifying(rounds.slice(0, 2)).length, 0, 'meno di 3 qualifiche: nessuno');
});

t('classifica sandwich: punti di chi arriva in mezzo ai compagni, anche con un ritiro', () => {
  const e = (driver, team, finish, round = 1) => ({ round, driver, team, finish_pos: finish, finish_pts: D.pointsFor(finish) });
  const ents = [e('a1', 'A', 1), e('b1', 'B', 2), e('c1', 'C', 3), e('a2', 'A', 4), e('b2', 'B', 'DNF'), e('c2', 'C', 'DNF'), e('x', 'X', 5), e('y', 'Y', 6),
    e('c1', 'C', 'DNF', 2), e('c2', 'C', 'DNF', 2), e('a1', 'A', 1, 2), e('a2', 'A', 2, 2)];
  const r = Object.fromEntries(D.sandwich(ents).map(x => [x.team, x.points]));
  assert.strictEqual(r.A, 18 + 15, 'A: in mezzo b1 (2°) e c1 (3°)');
  assert.strictEqual(r.B, 15 + 12 + 10 + 8, 'B: b2 ritirato = ultimo, in mezzo c1, a2, x, y');
  assert.strictEqual(r.C, 12 + 10 + 8, 'C: gara 2 doppio ritiro vale 0');
});

t('underdog: griglia media della scuderia meno arrivo, ritiri esclusi, pit lane ultimo', () => {
  const e = (driver, team, grid, finish) => ({ round: 1, driver, team, grid_pos: grid, finish_pos: finish });
  const r = Object.fromEntries(D.underdog([e('a', 'A', 10, 3), e('b', 'A', 14, 'DNF'), e('c', 'B', 1, 5), e('d', 'B', null, 4)]).map(x => [x.driver, x.total]));
  assert.strictEqual(r.a, 12 - 3);
  assert.strictEqual(r.b, undefined, 'ritirato: la gara non conta');
  assert.strictEqual(r.d, (1 + 15) / 2 - 4, 'pit lane = ultimo in griglia (14 + 1)');
});

t('giant killers: avversari di scuderie più in alto prima della gara, massimo +8, niente 1ª gara', () => {
  const teamOf = { a: 'A', a2: 'A', b: 'B', b2: 'B', c: 'C', c2: 'C' };
  const race = (...ids) => ({ order: ids.map((id, i) => ({ id, pos: i + 1, dnf: false })) });
  const rounds = [{ round: 1, race: race('a', 'a2', 'b', 'b2', 'c', 'c2') }, { round: 2, race: race('c', 'a', 'b', 'a2', 'b2', 'c2') }];
  const r = Object.fromEntries(D.giantKillers(rounds, teamOf).map(x => [x.driver, x.total]));
  assert.strictEqual(r.c, 4 * 2 + 2 * 2, 'c (3ª scuderia) batte due A (+4 ciascuno) e due B (+2 ciascuno)');
  assert.strictEqual(r.b, 2, 'b batte a2 della scuderia 1ª');
  assert.strictEqual(r.a, 0);
  assert.strictEqual(D.giantKillers(rounds.slice(0, 1), teamOf).length, 0, 'la 1ª gara non conta');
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
