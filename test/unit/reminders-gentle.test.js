// 2/1/2027 (Edoardo: "il primo problema sono gli utenti che non sanno molto di F1" e "non opprimere l'utente").
// Testi semplici per chi comincia, niente sensi di colpa, Parc fermé solo se manca qualcosa, Bentornato dopo 7 giorni,
// primo GP una settimana prima, pausa, uno a settimana, tipi spenti perché ignorati, chi apre ogni giorno senza giro.
// Uso: node test/unit/reminders-gentle.test.js
const assert = require('assert');
const R = require('../../src/services/reminders');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); } };
const at = s => Date.parse(s);
const DAY = 86400000;

// Sabato 7/11/2026: qualifiche alle 16 di Roma (15 UTC), gara domenica alle 14 (13 UTC).
const NOW = at('2026-11-07T07:00:00Z');
const RACE = { name: 'GP di Prova', date: '2026-11-08' };
const WEEKEND = [{ key: 'QUALI', utc: '2026-11-07T15:00:00Z' }, { key: 'RACE', utc: '2026-11-08T13:00:00Z' }];
const LOCK = { at: at('2026-11-07T15:00:00Z'), key: 'QUALI' };
const titles = l => l.map(x => x.title);

t('chi comincia: le sessioni spiegano cosa succede (qualifiche, gara) e la pole cosa vuol dire', () => {
  const l = R.plan({ now: NOW, race: RACE, sessions: WEEKEND, deckDone: true, startSeen: true, simple: true, prefs: {} });
  const q = l.find(x => /^Qualifiche tra/.test(x.title)), g = l.find(x => /^Gara tra/.test(x.title));
  assert.ok(q && /ordine di partenza della gara/.test(q.body), JSON.stringify(q));
  assert.ok(g && /vale di più per il Mondiale/.test(g.body), JSON.stringify(g));
  const p = R.plan({ now: at('2026-11-07T15:30:00Z'), race: RACE, sessions: WEEKEND.slice(0, 1), deckDone: true, simple: true, prefs: {} });
  assert.ok(p.some(x => x.id === R.ID.pole && /primo posto in griglia/.test(x.body)), JSON.stringify(p));
});

t('pronostici già fatti: nessun "hai fatto il pronostico?"', () => {
  const a = R.plan({ now: NOW, race: RACE, sessions: WEEKEND.slice(0, 1), deckDone: true, predsLeft: { RACE: 3 }, prefs: {} });   // mancano solo quelli della gara
  const qa = a.find(x => /^Qualifiche tra/.test(x.title));
  assert.ok(qa && !/pronostico/.test(qa.body), JSON.stringify(a));
  const b = R.plan({ now: NOW, race: RACE, sessions: WEEKEND.slice(0, 1), deckDone: true, predsLeft: { QUALI: 2 }, prefs: {} });
  assert.ok(/hai fatto il pronostico/.test(b.find(x => /^Qualifiche tra/.test(x.title)).body), JSON.stringify(b));
});

t('Parc fermé 2 ore prima solo se manca qualcosa a chi ha cominciato, e batte le qualifiche dello stesso giorno', () => {
  const base = { now: NOW, race: RACE, sessions: WEEKEND, deckDone: true, startSeen: true, lock: LOCK, prefs: {} };
  const miss = R.plan({ ...base, squad: { started: true, drivers: 2, teams: 1 } });
  const p = miss.find(x => x.id === R.ID.parc);
  assert.ok(p && p.at === LOCK.at - 2 * 3600000, JSON.stringify(miss));
  assert.ok(/^Ti mancano 2 piloti e 1 scuderia\. /.test(p.body), p.body);
  const one = R.plan({ ...base, squad: { started: true, drivers: 1, teams: 0 } }).find(x => x.id === R.ID.parc);
  assert.ok(/^Ti manca 1 pilota\. /.test(one.body), one.body);
  assert.ok(!miss.some(x => /^Qualifiche tra/.test(x.title)), 'stesso giorno: resta solo il Parc fermé ' + JSON.stringify(titles(miss)));
  const full = R.plan({ ...base, squad: { started: true, drivers: 0, teams: 0 } });
  assert.ok(!full.some(x => x.id === R.ID.parc), 'squadra fatta: niente Parc fermé');
  const never = R.plan({ ...base, squad: { started: false, drivers: 5, teams: 2 } });
  assert.ok(!never.some(x => x.id === R.ID.parc), 'mai iniziato il Fanta: niente pressione');
});

t('weekend Sprint: la squadra si chiude prima, venerdì con le Qualifiche Sprint', () => {
  const sprint = [{ key: 'SQ', utc: '2026-11-06T16:30:00Z' }, { key: 'SPRINT', utc: '2026-11-07T11:00:00Z' }, ...WEEKEND];
  const l = R.plan({ now: at('2026-11-05T09:00:00Z'), race: RACE, sessions: sprint, deckDone: true, startSeen: true, lock: { at: at('2026-11-06T16:30:00Z'), key: 'SQ' }, squad: { started: true, drivers: 1, teams: 0 }, prefs: {} });
  const p = l.find(x => x.id === R.ID.parc);
  assert.ok(p && /Sprint/.test(p.title) && /venerdì/.test(p.body), JSON.stringify(p));
});

t('la serie è un invito: niente "in pericolo", resta il numero dei GP', () => {
  const l = R.plan({ now: NOW, race: RACE, sessions: [], deckDone: true, streak: { n: 4, danger: true }, prefs: {} });
  const s = l.find(x => x.id === R.ID.streak);
  assert.ok(s && !/pericolo/.test(s.title + s.body) && /4 GP/.test(s.body) && /Se ti va/.test(s.body), JSON.stringify(s));
});

t('pausa di una settimana: niente promemoria, tranne l\'avviso della prova Premium (è una promessa)', () => {
  const trialEnd = at('2026-11-10T12:00:00Z');
  const l = R.plan({ now: NOW, race: RACE, sessions: WEEKEND, streak: { n: 2, danger: true }, trialEnd, prefs: { pause: NOW + 7 * DAY } });
  assert.ok(l.filter(x => x.at <= NOW + 7 * DAY).every(x => x.id === R.ID.trial) && l.some(x => x.id === R.ID.trial), JSON.stringify(l));
  assert.ok(l.some(x => x.at > NOW + 7 * DAY), 'finita la pausa ripartono da soli, anche senza riaprire l\'app: ' + JSON.stringify(l));
  const after = R.plan({ now: NOW, race: RACE, sessions: WEEKEND, prefs: { pause: NOW - 1 } });
  assert.ok(after.length > 0, 'pausa finita: tornano');
});

t('uno a settimana: resta il più importante dei prossimi 7 giorni', () => {
  const l = R.plan({ now: NOW, race: RACE, sessions: WEEKEND, startSeen: true, prefs: { freq: 'week' } });
  assert.strictEqual(l.length, 1, JSON.stringify(titles(l)));
  assert.ok(/^Gara tra/.test(l[0].title), l[0].title);
});

t('tipi spenti perché ignorati non escono; chi apre ogni giorno non riceve il giro', () => {
  const m = R.plan({ now: NOW, race: RACE, sessions: [], prefs: {}, muted: { deck: true } });
  assert.ok(!m.some(x => x.id === R.ID.deck), JSON.stringify(m));
  const d = R.plan({ now: NOW, race: RACE, sessions: [], prefs: {}, daily: true });
  assert.ok(!d.some(x => x.id === R.ID.deck), JSON.stringify(d));
  const days = ['2026-11-05', '2026-11-06'];
  assert.ok(R.isDaily(R.openDays(days, NOW), NOW), 'tre giorni di fila con oggi');
  assert.ok(!R.isDaily(R.openDays(['2026-11-05'], NOW), NOW), 'un giorno saltato');
});

t('Bentornato: uno solo, 7 giorni dopo l\'ultima apertura alle 18 di Roma; primo GP una settimana prima', () => {
  const l = R.plan({ now: NOW, sessions: [], deckDone: true, decks: 0, back: true, prefs: {} });
  const b = l.find(x => x.id === R.ID.back);
  assert.ok(b && b.at === at('2026-11-14T17:00:00Z'), JSON.stringify(b));
  const s = R.plan({ now: at('2027-02-20T10:00:00Z'), sessions: [], decks: 0, seasonAt: at('2027-03-07T05:00:00Z'), prefs: {} });
  const f = s.find(x => x.id === R.ID.season);
  assert.ok(f && f.at === at('2027-02-28T17:00:00Z'), JSON.stringify(f));
});

t('ignorati: toccato o app aperta entro 3 ore = visto; al terzo ignorato di fila il tipo si spegne', () => {
  const h = 3600000, x = id => ({ id, kind: R.kindOf(id), at: NOW });
  let r = R.judge({ log: [x(R.ID.deck)], taps: [], counts: { deck: 2 }, now: NOW + 2 * h });
  assert.deepStrictEqual([r.counts.deck, r.mute], [0, []], 'aperta dopo 2 ore: visto');
  r = R.judge({ log: [x(R.ID.deck)], taps: [{ id: R.ID.deck, at: NOW + 60000 }], counts: { deck: 2 }, now: NOW + 30 * h });
  assert.deepStrictEqual([r.counts.deck, r.mute], [0, []], 'toccato: visto');
  r = R.judge({ log: [x(R.ID.deck)], taps: [], counts: { deck: 1 }, now: NOW + 30 * h });
  assert.deepStrictEqual([r.counts.deck, r.mute], [2, []], 'secondo ignorato');
  r = R.judge({ log: [x(R.ID.deck)], taps: [], counts: { deck: 2 }, now: NOW + 30 * h });
  assert.deepStrictEqual(r.mute, ['deck'], 'terzo: spento');
  r = R.judge({ log: [x(R.ID.session), x(R.ID.parc), x(R.ID.season)], taps: [], counts: { session: 2, parc: 2, season: 2 }, now: NOW + 30 * h });
  assert.deepStrictEqual(r.mute, [], 'gara, squadra e primo GP non si spengono: servono anche a chi non apre l\'app');
  r = R.judge({ log: [x(R.ID.trial), { id: R.ID.deck, kind: 'deck', at: NOW + 5 * h }], counts: {}, now: NOW + 30 * 60000 });
  assert.ok(r.mute.length === 0 && r.pending.length === 1, 'la prova Premium non conta; quelli futuri restano in attesa');
});

console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
