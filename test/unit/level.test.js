// Livello di spiegazione, "Cosa succede adesso" e domande di Allenamento (2/1/2027).
// Uso: node test/unit/level.test.js
const assert = require('assert');
const L = require('../../src/logic/level');
const P = require('../../src/logic/plain-live');
const Q = require('../../src/logic/term-quiz');
const { GLOSSARY, isHard } = require('../../src/logic/glossary');
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; } catch (e) { fail++; console.log('FALLITA: ' + n + '\n  ' + e.message); } };
const DAY = 864e5, WEEK = 7 * DAY, NOW = Date.parse('2026-10-07T10:00:00Z');   // mercoledì

t('si parte dal tipo di tifoso; la scelta salvata vince', () => {
  assert.deepStrictEqual(['nuovo', 'matricola', 'vroom', null, 'vivo'].map(f => L.current(L.INIT, f)), [0, 0, 1, 1, 2]);
  assert.strictEqual(L.current(L.move(L.INIT, 1, NOW), 'nuovo'), 1);
});
t('la settimana cambia di lunedì', () => {
  assert.strictEqual(L.weekOf(Date.parse('2026-10-05T00:00:00Z')), L.weekOf(Date.parse('2026-10-11T23:00:00Z')));
  assert.strictEqual(L.weekOf(Date.parse('2026-10-12T00:00:00Z')), L.weekOf(NOW) + 1);
});
t('sale con due settimane di fila buone, non con una', () => {
  let v = L.note(L.INIT, { ok: 7, tot: 8 }, NOW - WEEK);
  assert.strictEqual(L.decide(v, 'nuovo', NOW), null);
  v = L.note(v, { ok: 8, tot: 8 }, NOW);
  assert.deepStrictEqual(L.decide(v, 'nuovo', NOW), { to: 1, kind: 'up' });
  assert.strictEqual(L.decide(v, 'vivo', NOW), null, 'oltre Ingegnere non si sale');
  assert.strictEqual(L.decide({ ...v, auto: false }, 'nuovo', NOW), null, 'spento: niente');
});
t('sale se non tocca più parole per 3 settimane, ma solo se prima le toccava', () => {
  let v = L.INIT;
  for (let w = 3; w >= 1; w--) for (const d of [0, 1]) v = L.note(v, { seen: true }, NOW - w * WEEK + d * DAY);
  assert.strictEqual(L.decide(v, 'nuovo', NOW), null);
  assert.deepStrictEqual(L.decide({ ...v, used: true }, 'nuovo', NOW), { to: 1, kind: 'up' });
});
t('scende solo come proposta; dopo un no aspetta 4 settimane', () => {
  const v = L.note(L.INIT, { ok: 1, tot: 8 }, NOW);
  assert.deepStrictEqual(L.decide(v, null, NOW), { to: 0, kind: 'down' });
  assert.deepStrictEqual(L.decide(L.note(L.INIT, { taps: 12 }, NOW), null, NOW), { to: 0, kind: 'down' });
  assert.strictEqual(L.decide(v, 'nuovo', NOW), null, 'sotto Primo giro non si scende');
  assert.strictEqual(L.decide(L.decline(v, NOW), null, NOW), null);
});
t('un cambio fa ripartire i conti e ne blocca un altro per una settimana', () => {
  const v = L.note(L.move(L.INIT, 1, NOW), { ok: 0, tot: 8 }, NOW + DAY);
  assert.strictEqual(L.decide(v, 'nuovo', NOW + DAY), null);
});
t('dati rovinati non rompono niente; il giorno già segnato non si risalva', () => {
  assert.deepStrictEqual(L.clean('x'), L.INIT);
  assert.deepStrictEqual(L.clean({ lv: 9, wk: { a: 1, 5: { ok: 99, tot: 3 } } }).wk, { 5: { ok: 3, tot: 3, taps: 0, days: [] } });
  const v = L.note(L.INIT, { seen: true }, NOW);
  assert.strictEqual(L.note(v, { seen: true }, NOW), v);
});

const car = (id, pos, x) => ({ id, pos, interval: null, lapsDown: 0, ...x });
t('cosa succede: gara, bandiera e pilota preferito', () => {
  const st = { type: 'RACE', flag: 'sc', cars: [car('a', 1), car('b', 2, { interval: .4 }), car('c', 3, { pit: true })] };
  const l = P.lines(st, { favId: 'c' });
  assert.ok(l.length <= 4 && /safety car/.test(l[0]) && /In testa c'è a/.test(l[1]) && /meno di 1 secondo/.test(l[2]) && /Il tuo pilota, c, è in posizione 3/.test(l[3]), l.join('|'));
});
t('cosa succede: senza dati niente frasi inventate; prove senza punti; gara finita', () => {
  assert.deepStrictEqual(P.lines(null), []);
  assert.ok(P.lines({ type: 'RACE', cars: [car('a', 1), car('b', 2)] }).every(x => !/distacco/.test(x)));
  assert.ok(/non danno punti/.test(P.lines({ type: 'FP1', cars: [car('a', 1, { best: { time: 80 } })] })[0]));
  assert.deepStrictEqual(P.lines({ type: 'RACE', finished: true, cars: [car('a', 1)] }), ['È finita: ha vinto a.']);
});

t('Allenamento: domande giuste per ogni livello', () => {
  [0, 1, 2].forEach(lv => { for (let k = 0; k < 40; k++) {
    const r = Q.round(lv);
    assert.strictEqual(r.length, Q.ROUND);
    assert.strictEqual(new Set(r.map(x => x.id)).size, Q.ROUND);
    r.forEach(q => {
      assert.strictEqual(q.options.length, Q.RULES[lv].options);
      assert.strictEqual(q.options.filter(o => o.id === q.answer).length, 1);
      assert.strictEqual(new Set(q.options.map(o => o.label)).size, q.options.length);
      const g = GLOSSARY.find(x => x.id === q.id);
      assert.ok(!g.words.some(w => q.text.toLowerCase().includes(w.toLowerCase())), 'la risposta è nel testo: ' + q.id);
      if (lv !== 1) assert.strictEqual(isHard(q.id), lv === 2);
    });
  } });
});
console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
