// Prove di Enzo che risponde con i dati veri dell'app (src/logic/enzo-brain.js, 13/12): niente AI, solo parole chiave e
// i dati passati. Uso: node test/unit/enzo-brain.test.js
const assert = require('assert');
const B = require('../../src/logic/enzo-brain');
const Enzo = require('../../src/logic/enzo');
const INFO = require('../../src/data/circuit-info.json');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); } };
const I = s => B.understand(s).intent;

// Dati come li passa App.jsx: Singapore con gli orari ufficiali veri dell'app (circuit-info.json), Austin senza orari.
const RACES = [
  { name: 'GP dell\'Azerbaigian', circuit: 'Baku', country: 'Azerbaigian', date: '2026-09-27', status: 'CONCLUSA', sprint: false, sessions: [] },
  { name: 'GP di Singapore', circuit: 'Marina Bay', country: 'Singapore', date: '2026-10-11', status: 'IN ARRIVO', sprint: true, sessions: INFO['sg-2008'].weekend },
  { name: 'GP degli Stati Uniti', circuit: 'Austin', country: 'USA', date: '2026-10-25', status: 'IN ARRIVO', sprint: false, sessions: [] },
];
const NOW = Date.parse('2026-10-07T10:00:00Z');
const STAND = {
  source: 'jolpica', note: 'Aggiornata dopo il GP dell\'Azerbaigian (round 17) · dati Jolpica F1',
  drivers: [{ id: 'russell', name: 'George Russell', position: 2, points: 236 }, { id: 'antonelli', name: 'Kimi Antonelli', position: 1, points: 302 }, { id: 'hamilton', name: 'Lewis Hamilton', position: 3, points: 199 }, { id: 'leclerc', name: 'Charles Leclerc', position: 5, points: 179.5 }],
  teams: [{ id: 'mercedes', name: 'Mercedes', position: 1, points: 538 }, { id: 'ferrari', name: 'Ferrari', position: 2, points: 378 }, { id: 'mclaren', name: 'McLaren', position: 3, points: 306 }],
};
const NEWS = [
  { id: 'a1', title: 'Vecchia notizia', author: 'Team B&T', date: '2026-09-01T10:00:00', text: 'Prima frase vecchia. Seconda frase.' },
  { id: 'a2', title: 'Leclerc in pole', author: 'Redazione', date: '2026-10-05T10:00:00', text: 'Leclerc ha fatto la pole a Baku! Poi altro testo che non si legge.' },
  { id: 'a3', title: 'Mercato piloti', author: 'Team B&T', date: '2026-10-06T09:00:00', text: 'Il mercato è fermo.\n\nSecondo paragrafo.' },
  { id: 'a4', title: 'Meteo a Singapore', author: '', date: '2026-10-07T08:00:00', text: 'Pioggia prevista per sabato? Forse.' },
];
const DATA = { races: RACES, standings: STAND, news: NEWS, favDriver: { id: 'leclerc', name: 'Charles Leclerc' }, favTeam: { id: 'ferrari', name: 'Ferrari' } };
// i numeri della risposta sono tutti nei dati (niente inventato)
const numbersIn = s => (String(s).match(/\d+(?:[.,]\d+)?/g) || []);

t('intenzioni: orari del GP (anche con accenti ed errori di battitura)', () => {
  for (const s of ['quando è la prossima gara', 'Quando si riparte?', 'Orari GP', 'a che ora sono le qualifiche?', 'orrari del gp', 'calendàrio', 'quanto manca alla gara', 'Prossimo GRAN PREMIO']) assert.strictEqual(I(s), 'gp_times', s);
});
t('intenzioni: classifiche piloti e costruttori', () => {
  for (const s of ['classifica piloti', 'chi ha vinto il mondiale 2026 e con quanti punti?', 'clasifica', 'chi comanda il mondiale?', 'dove vedo la classifica']) assert.strictEqual(I(s), 'standings_drivers', s);
  for (const s of ['classifica costruttori', 'clasifica costrutori', 'mondiale scuderie', 'classifica dei team']) assert.strictEqual(I(s), 'standings_teams', s);
});
t('intenzioni: notizie, saluto, cosa sai fare', () => {
  for (const s of ['News', 'ultime notizie', 'novità dal paddock? dammi le notize', 'articoli nuovi']) assert.strictEqual(I(s), 'news', s);
  for (const s of ['ciao', 'Ciao Enzo!', 'buongiorno', 'ehi']) assert.strictEqual(I(s), 'greet', s);
  for (const s of ['cosa sai fare?', 'aiuto', 'help', 'come funzioni']) assert.strictEqual(I(s), 'capabilities', s);
});
t('intenzioni: portami nelle schede (go) come le schede di enzo.js', () => {
  const g = s => B.understand(s);
  assert.deepStrictEqual(g('Telemetria live'), { intent: 'go', target: 'telemetry' });
  assert.deepStrictEqual(g('dove vedo i tempi in diretta?'), { intent: 'go', target: 'telemetry' });
  assert.deepStrictEqual(g('telemetira'), { intent: 'go', target: 'telemetry' });
  assert.deepStrictEqual(g('Fanta F1'), { intent: 'go', target: 'fanta' });
  assert.deepStrictEqual(g('come creo una lega'), { intent: 'go', target: 'fanta' });
  assert.deepStrictEqual(g('classifica del fanta'), { intent: 'go', target: 'fanta' });
  assert.deepStrictEqual(g('Community'), { intent: 'go', target: 'community' });
  assert.deepStrictEqual(g('portami in chat con i tifosi'), { intent: 'go', target: 'community' });
  assert.deepStrictEqual(g('apri le notizie'), { intent: 'go', target: 'news' });
  for (const k of ['telemetry', 'fanta', 'news', 'community']) assert.ok(Enzo.DEMO[k] && Enzo.ANSWER[k], k);
});
t('intenzioni: il resto non lo sa (niente falsi positivi)', () => {
  for (const s of ['', '   ', 'mi dai la ricetta della carbonara?', 'che tempo fa domani', 'chi ha vinto la gara di ieri', 'tanta voglia di niente', 'salva questa cosa per dopo']) assert.strictEqual(I(s), 'unknown', JSON.stringify(s));
});

t('orari: il prossimo GP dal calendario, in ora italiana con il giorno, passi veri e fonte', () => {
  const a = B.answer('gp_times', DATA, NOW);
  assert.deepStrictEqual(a.steps, ['Leggo il calendario dell\'app', 'Trovo il prossimo GP: GP di Singapore', 'Converto in ora italiana']);
  // orari ufficiali (UTC) di circuit-info.json: FP1 08:30Z, SQ 12:30Z, SPRINT 09:00Z, QUALI 13:00Z, RACE 12:00Z → CEST (+2)
  assert.ok(/^Il prossimo è il GP di Singapore, a Marina Bay, weekend con la Sprint\./.test(a.text), a.text);
  for (const line of ['venerdì 9 ottobre, 10:30: Prove libere 1', 'venerdì 9 ottobre, 14:30: Qualifiche Sprint', 'sabato 10 ottobre, 11:00: Sprint', 'sabato 10 ottobre, 15:00: Qualifiche', 'domenica 11 ottobre, 14:00: Gara']) assert.ok(a.text.includes(line), line + ' in ' + a.text);
  assert.ok(!/già iniziata/.test(a.text), 'nessuna sessione già iniziata il 7 ottobre');
  assert.deepStrictEqual(a.card.rows.map(r => [r.dow, r.day, r.time]), [['VEN', '9', '10:30'], ['VEN', '9', '14:30'], ['SAB', '10', '11:00'], ['SAB', '10', '15:00'], ['DOM', '11', '14:00']]);
  assert.strictEqual(a.card.title, 'GP di Singapore'); assert.strictEqual(a.card.sprint, true);
  assert.strictEqual(a.card.lead, 'Il prossimo è il GP di Singapore, a Marina Bay, weekend con la Sprint. Te li dico in ora italiana, così non mi svegli di notte.');
  assert.ok(a.text.startsWith(a.card.lead.slice(0, -1) + ':\n'), 'il fumetto è l\'inizio della risposta');
  assert.deepStrictEqual(a.sources, [{ label: 'Fonte: calendario dell\'app, orari ufficiali del weekend' }]);
  const ok = new Set(['9', '10', '11', '10:30', '14:30', '11:00', '15:00', '14:00'].flatMap(x => x.split(':')).concat(['30', '00', '1']));   // 1: "Prove libere 1"
  for (const n of numbersIn(a.text)) assert.ok(ok.has(n), 'numero non nei dati: ' + n);
});
t('orari: weekend in corso (LIVE) e sessioni già iniziate segnate', () => {
  const races = RACES.map(r => (r.name === 'GP di Singapore' ? { ...r, status: 'LIVE' } : r));
  const a = B.answer('gp_times', { races }, Date.parse('2026-10-10T10:00:00Z'));
  assert.ok(/^Il weekend è questo: GP di Singapore/.test(a.text), a.text);
  assert.ok(a.text.includes('venerdì 9 ottobre, 10:30: Prove libere 1 (già iniziata)') && a.text.includes('sabato 10 ottobre, 15:00: Qualifiche') && !a.text.includes('15:00: Qualifiche (già'), a.text);
});
t('orari: senza orari ufficiali dice solo il giorno della gara; fine calendario e niente calendario: lo dice', () => {
  const a = B.answer('gp_times', { races: RACES.filter(r => r.name !== 'GP di Singapore') }, NOW);
  assert.strictEqual(a.text, 'Il prossimo è il GP degli Stati Uniti, a Austin. Gli orari delle sessioni nell\'app non ci sono ancora: so solo che la gara è domenica 25 ottobre.');
  assert.ok(!a.card && a.steps.includes('Cerco gli orari delle sessioni: non ci sono ancora'));
  const end = B.answer('gp_times', { races: RACES.map(r => ({ ...r, status: 'CONCLUSA' })) }, NOW);
  assert.ok(/^Il calendario dell'app finisce con il GP degli Stati Uniti, domenica 25 ottobre\. Il calendario nuovo nell'app non c'è ancora/.test(end.text), end.text);
  assert.deepStrictEqual(end.sources, [{ label: 'Fonte: calendario dell\'app' }]);
  const none = B.answer('gp_times', {}, NOW);
  assert.ok(/non l'ho trovato/.test(none.text) && !none.sources.length, none.text);
});

t('classifiche: primi 3 con i punti, il tuo pilota/la tua scuderia, fonte con la nota', () => {
  const d = B.answer('standings_drivers', DATA, NOW);
  assert.strictEqual(d.text, 'Classifica piloti, te la leggo io:\n1° Kimi Antonelli, 302 pt\n2° George Russell, 236 pt\n3° Lewis Hamilton, 199 pt\nIl tuo Charles Leclerc: 5° con 179,5 pt.');
  assert.deepStrictEqual(d.steps, ['Leggo la classifica di Jolpica F1', 'Prendo i primi 3', 'Cerco il tuo pilota']);
  assert.deepStrictEqual(d.sources, [{ label: 'Fonte: classifica Jolpica F1, aggiornata dopo il GP dell\'Azerbaigian (round 17)' }]);
  const tm = B.answer('standings_teams', DATA, NOW);
  assert.strictEqual(tm.text, 'Classifica costruttori, te la leggo io:\n1° Mercedes, 538 pt\n2° Ferrari, 378 pt\n3° McLaren, 306 pt\nLa tua Ferrari è lì, 2°. Contento?');
  const admin = B.answer('standings_teams', { standings: { ...STAND, source: undefined, note: 'Aggiornata dopo il GP di Monza (round 16)' } }, NOW);
  assert.deepStrictEqual(admin.sources, [{ label: 'Fonte: classifica dell\'app, aggiornata dopo il GP di Monza (round 16)' }]);
  assert.ok(!/tua/.test(admin.text), 'senza preferita niente riga in più');
  const fav = B.answer('standings_drivers', { standings: STAND, favDriver: { id: 'bortoleto', name: 'Gabriel Bortoleto' } }, NOW);
  assert.ok(/Il tuo Gabriel Bortoleto in questa classifica non c'è\.$/.test(fav.text), fav.text);
  const ok = new Set(['1', '2', '3', '5', '302', '236', '199', '179,5', '538', '378', '306']);
  for (const n of numbersIn(d.text + tm.text)) assert.ok(ok.has(n), 'numero non nei dati: ' + n);
  const empty = B.answer('standings_drivers', { standings: null }, NOW);
  assert.ok(/non ce l'ho/.test(empty.text) && !empty.sources.length, empty.text);
});

t('notizie: le 3 più recenti, titolo, fonte e prima frase copiata; la fonte apre la notizia', () => {
  const a = B.answer('news', DATA, NOW);
  assert.deepStrictEqual(a.card.items, [
    { id: 'a4', title: 'Meteo a Singapore', author: '', first: 'Pioggia prevista per sabato?' },
    { id: 'a3', title: 'Mercato piloti', author: 'Team B&T', first: 'Il mercato è fermo.' },
    { id: 'a2', title: 'Leclerc in pole', author: 'Redazione', first: 'Leclerc ha fatto la pole a Baku!' },
  ]);
  assert.deepStrictEqual(a.sources, [{ label: 'Fonte: notizia «Meteo a Singapore»', articleId: 'a4' }, { label: 'Fonte: notizia «Mercato piloti»', articleId: 'a3' }, { label: 'Fonte: notizia «Leclerc in pole»', articleId: 'a2' }]);
  assert.deepStrictEqual(a.steps, ['Leggo le notizie dell\'app', 'Prendo le 3 più recenti', 'Copio la prima frase di ognuna']);
  for (const it of a.card.items) assert.ok(NEWS.find(n => n.id === it.id).text.replace(/\s+/g, ' ').startsWith(it.first), 'estratto, non riscritto: ' + it.first);
  assert.strictEqual(B.firstSentence('x'.repeat(300)).length <= 221, true);
  const none = B.answer('news', { news: [] }, NOW);
  assert.ok(/non ce ne sono/.test(none.text) && !none.sources.length, none.text);
});

t('fuori tema, saluto, cosa so fare, vai nella scheda: frasi oneste e del copione', () => {
  const u = B.answer(B.understand('mi dai la ricetta della carbonara?'), DATA, NOW);
  assert.ok(u.text.startsWith('Questa non la so: chiedimi orari, classifiche, notizie o il Fanta.'), u.text);
  assert.ok(!u.sources.length && !u.go && u.steps.length === 1);
  assert.strictEqual(B.answer('greet', { raceToday: false }, NOW).text, Enzo.GREET.C);
  assert.ok(/orari del prossimo GP/.test(B.answer('capabilities', DATA, NOW).text));
  const go = B.answer(B.understand('Fanta F1'), DATA, NOW);
  assert.strictEqual(go.text, Enzo.ANSWER.fanta); assert.deepStrictEqual(go.go, Enzo.DEMO.fanta);
  assert.strictEqual(B.answer({ intent: 'go', target: 'boh' }, DATA, NOW).text, B.UNKNOWN);
  assert.strictEqual(B.answer(null, DATA, NOW).text, B.UNKNOWN);
});

console.log(`\n${pass} passati, ${fail} falliti`);
if (fail) process.exit(1);
