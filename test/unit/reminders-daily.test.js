// Un solo promemoria al giorno (13/12, Edoardo: "massimo una notifica al giorno, mai tra le 22 e le 8").
// Se due promemoria cadono nello stesso giorno di Roma resta il più importante: inizio gara, qualifiche, sprint,
// altri avvisi delle sessioni (pole, metà gara), serie in pericolo, giro di Pit Swipe, prova Premium.
// Uso: node test/unit/reminders-daily.test.js
const assert = require('assert');
const R = require('../../src/services/reminders');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); } };
const at = s => Date.parse(s);
const day = ms => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date(ms));

// Sabato 7/11/2026 a Roma: qualifiche alle 16, gara domenica alle 14 (13 UTC).
const NOW = at('2026-11-07T09:00:00Z');
const RACE = { name: 'GP di Prova', date: '2026-11-08' };
const RACE_ONLY = [{ key: 'RACE', utc: '2026-11-08T13:00:00Z' }];
const WEEKEND = [{ key: 'QUALI', utc: '2026-11-07T15:00:00Z' }, ...RACE_ONLY];

t('gara + serie in pericolo + giro di Pit Swipe nello stesso giorno: resta solo il promemoria della gara', () => {
  const l = R.plan({ now: NOW, race: RACE, sessions: RACE_ONLY, deckDone: true, streak: { n: 3, danger: true }, startSeen: true, prefs: {} });
  assert.strictEqual(l.length, 1, JSON.stringify(l.map(x => x.title)));
  assert.ok(/^Gara/.test(l[0].title), l[0].title);
  assert.strictEqual(l[0].at, at('2026-11-08T12:00:00Z'));
});

t('senza la gara: la serie in pericolo batte il giro di Pit Swipe; senza serie resta il giro', () => {
  const a = R.plan({ now: NOW, race: RACE, sessions: [], deckDone: true, streak: { n: 3, danger: true }, prefs: {} });
  assert.deepStrictEqual(a.map(x => x.id), [R.ID.streak]);
  const b = R.plan({ now: NOW, race: RACE, sessions: [], deckDone: true, streak: { n: 0 }, prefs: {} });
  assert.deepStrictEqual(b.map(x => x.id), [R.ID.deck]);
});

t('due giorni diversi: un promemoria per giorno (qualifiche sabato, gara domenica), mai due nello stesso giorno', () => {
  const l = R.plan({ now: NOW, race: RACE, sessions: WEEKEND, deckDone: true, streak: { n: 3, danger: true }, prefs: {} });
  assert.strictEqual(l.length, 2, JSON.stringify(l.map(x => x.title)));
  assert.ok(/^Qualifiche/.test(l[0].title) && /^Gara/.test(l[1].title), JSON.stringify(l.map(x => x.title)));
  assert.strictEqual(new Set(l.map(x => day(x.at))).size, l.length);
});

t('priorità tra sessioni: qualifiche battono sprint; sprint batte pole e metà gara', () => {
  const same = [{ key: 'SPRINT', utc: '2026-11-07T12:00:00Z' }, { key: 'QUALI', utc: '2026-11-07T15:00:00Z' }];
  const a = R.plan({ now: NOW, race: RACE, sessions: same, decks: 0, prefs: {} });
  assert.ok(a.length === 1 && /^Qualifiche/.test(a[0].title), JSON.stringify(a.map(x => x.title)));
  const b = R.plan({ now: at('2026-11-07T15:30:00Z'), race: RACE, sessions: [{ key: 'QUALI', utc: '2026-11-07T15:00:00Z' }], decks: 0, prefs: {} });
  assert.deepStrictEqual(b.map(x => x.id), [R.ID.pole], 'qualifiche già partite: resta la pole');
  const c = R.plan({ now: NOW, race: RACE, sessions: [{ key: 'QUALI', utc: '2026-11-07T15:00:00Z' }], decks: 0, prefs: {} });
  assert.deepStrictEqual(c.map(x => x.id), [R.ID.session], 'promemoria delle qualifiche (15:00 UTC) prima della pole');
});

t('la prova Premium cede a ogni altro avviso dello stesso giorno, ma da sola resta', () => {
  const trialEnd = at('2026-11-10T20:00:00Z');   // avviso martedì 8/11? no: 2 giorni prima, domenica 8/11 alle 18 di Roma
  const l = R.plan({ now: NOW, race: RACE, sessions: RACE_ONLY, decks: 0, startSeen: true, prefs: {}, trialEnd });
  assert.ok(!l.some(x => x.id === R.ID.trial), 'domenica vince la gara');
  const only = R.plan({ now: NOW, race: RACE, sessions: [], decks: 0, prefs: {}, trialEnd });
  assert.deepStrictEqual(only.map(x => x.id), [R.ID.trial]);
});

t('ore di silenzio: di notte niente; se il promemoria forte tace, resta quello più debole', () => {
  const night = R.plan({ now: NOW, race: RACE, sessions: [{ key: 'QUALI', utc: '2026-11-07T22:30:00Z' }], decks: 0, prefs: {} });
  assert.ok(!night.some(x => /^Qualifiche/.test(x.title)), 'promemoria alle 23:30 di Roma: silenzio');
  const q = { from: 12 * 60, to: 15 * 60 };   // silenzio 12-15: il promemoria della gara (13 di Roma) tace
  const l = R.plan({ now: NOW, race: RACE, sessions: RACE_ONLY, deckDone: true, streak: { n: 3, danger: true }, startSeen: true, prefs: { quiet: q } });
  assert.deepStrictEqual(l.map(x => x.id), [R.ID.streak], 'resta la serie delle 18');
  const all = R.plan({ now: NOW, race: RACE, sessions: WEEKEND, deckDone: true, streak: { n: 3, danger: true }, prefs: {} });
  assert.ok(all.every(x => { const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(new Date(x.at))); return h >= 8 && h < 22; }));
});

t('un solo avviso al giorno vale anche con i promemoria spenti (resta solo la prova) e senza campi interni', () => {
  const off = R.plan({ now: NOW, race: RACE, sessions: RACE_ONLY, prefs: { reminders: false } });
  assert.deepStrictEqual(off, []);
  const l = R.plan({ now: NOW, race: RACE, sessions: RACE_ONLY, decks: 0, prefs: {} });
  assert.ok(l.every(x => !('p' in x)), 'niente campo di priorità nell\'elenco');
});

console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
