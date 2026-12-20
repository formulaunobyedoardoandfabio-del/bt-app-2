// Prove di src/logic/pole.js (pagina Pole position, 5/12): classifica della qualifica da session_result, chi è uscito in
// Q1 e in Q2, settori del giro della pole (viola solo se il più veloce di tutti), griglia con le penalità e le stesse
// tre parti dell'ordine della qualifica. Dati veri della qualifica del Qatar 2026 (test/fixtures/openf1-qatar-quali.json).
// Uso: node test/unit/pole.test.js [filtro]
const assert = require('assert');
const P = require('../../src/logic/pole');
const FX = require('../fixtures/openf1-qatar-quali.json');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const APP = [{ id: 'russell', code: 'RUS', color: '#27F4D2' }, { id: 'antonelli', code: 'ANT', color: '#27F4D2' }];

t('pole, distacco del secondo e parti della qualifica (10 in Q3, fuori in Q2 dall\'11° al 16°, fuori in Q1 dal 17°)', () => {
  const p = P.poleFromSession(FX, { drivers: APP });
  assert.strictEqual(p.pole.code, 'RUS');
  assert.strictEqual(p.pole.id, 'russell');
  assert.strictEqual(p.pole.first, 'George');
  assert.strictEqual(p.pole.lap, 81.695);
  assert.strictEqual(P.fmtLap(p.pole.lap), '1:21.695');
  assert.deepStrictEqual(p.second, { code: 'ANT', last: 'Antonelli', gap: 0.128 });
  assert.strictEqual(p.n3, 10); assert.strictEqual(p.n2, 16);
  assert.deepStrictEqual(p.rows.map(x => x.stage), [...Array(10).fill(3), ...Array(6).fill(2), ...Array(6).fill(1)]);
  const out2 = p.rows[10], out1 = p.rows[16];
  assert.strictEqual(out2.time, out2.q[1]); assert.strictEqual(out1.time, out1.q[0]);
  assert.strictEqual(p.rows[1].gap, 0.128);
  assert.strictEqual(p.place, 'Lusail');
});

t('settori della pole: viola solo il secondo (nel primo e nel terzo Antonelli è stato più veloce)', () => {
  const p = P.poleFromSession(FX, { drivers: APP });
  assert.deepStrictEqual(p.pole.sectors, [{ t: 30.173, best: false }, { t: 27.514, best: true }, { t: 24.008, best: false }]);
});

t('senza i giri: niente settori; senza session_result: niente pagina', () => {
  const p = P.poleFromSession({ ...FX, laps: [] });
  assert.strictEqual(p.pole.sectors, null);
  assert.strictEqual(p.pole.lap, 81.695);
  assert.strictEqual(P.poleFromSession({ ...FX, session_result: [] }), null);
  assert.strictEqual(P.poleFromSession(null), null);
});

t('griglia con le penalità: stessa divisione in tre parti; chi è penalizzato scende con ▼', () => {
  const p = P.poleFromSession(FX);
  const none = P.gridWithPenalties(p, []);
  assert.strictEqual(none.official, false);
  // Verstappen (6°) parte 5 posti indietro: 11°; dal 7° all'11° salgono di uno.
  const ver = p.rows.find(x => x.code === 'VER');
  const official = p.rows.map(x => ({ driver_number: x.number, position: x.code === 'VER' ? 11 : x.pos > 6 && x.pos <= 11 ? x.pos - 1 : x.pos }));
  const g = P.gridWithPenalties(p, official);
  assert.strictEqual(g.official, true); assert.strictEqual(g.changed, true);
  assert.strictEqual(g.rows[10].code, 'VER'); assert.strictEqual(g.rows[10].delta, -5);
  assert.strictEqual(g.rows[5].delta, 1);
  const parts = P.gridParts(g.rows, p);
  assert.deepStrictEqual(parts.map(x => x.length), [10, 6, 6]);
  assert.ok(parts[1].some(x => x.number === ver.number), 'Verstappen nella seconda parte');
});

t('notifica "Pole position": 70 minuti dopo l\'inizio della qualifica della gara (non della Sprint), nel canale della gara', () => {
  const R = require('../../src/services/reminders');
  const now = Date.parse('2026-12-05T13:30:00Z');   // 13/12: un solo avviso al giorno, il promemoria delle qualifiche (13:00Z) vince: si parte da dopo
  const sessions = [{ key: 'SQ', utc: '2026-12-04T15:00:00Z' }, { key: 'QUALI', utc: '2026-12-05T14:00:00Z' }, { key: 'RACE', utc: '2026-12-06T13:00:00Z' }];
  const list = R.plan({ now, race: { name: 'GP di Abu Dhabi', date: '2026-12-06' }, sessions, deckDone: true, decks: 0, startSeen: true, prefs: {} });
  const pole = list.filter(x => x.id === R.ID.pole);
  assert.strictEqual(pole.length, 1);
  assert.strictEqual(pole[0].at, Date.parse('2026-12-05T15:10:00Z'));
  assert.strictEqual(pole[0].title, 'Pole position: GP di Abu Dhabi');
  assert.strictEqual(R.look(R.ID.pole).channelId, 'bt-gara');
  const late = R.plan({ now: Date.parse('2026-12-05T15:20:00Z'), race: { name: 'X' }, sessions, decks: 0, startSeen: true, prefs: {} });
  assert.ok(!late.some(x => x.id === R.ID.pole), 'passata: niente');
  assert.deepStrictEqual(R.plan({ now, sessions, prefs: { reminders: false } }), [], 'promemoria spenti');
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
