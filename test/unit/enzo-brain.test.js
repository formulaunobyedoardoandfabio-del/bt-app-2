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

// ---- 13/12 (job B): conti del Fanta, allegati, azioni con conferma, limite al giorno ----
// Squadra finta: Russell pagato 28,0 e oggi 28,6; Antonelli 24,0 → 23,8; Mercedes 30,0 → 30,5; guadagno già incassato 0,5.
const FSQ = { drivers: ['russell', 'antonelli', null, null, null], teams: ['mercedes', null], boost: 'russell', paid: { drivers: { russell: 28, antonelli: 24 }, teams: { mercedes: 30 } }, gain: 0.5 };
const FST = { drivers: { russell: { price: 28.6 }, antonelli: { price: 23.8 }, hamilton: { price: 22 } }, teams: { mercedes: { price: 30.5 } } };
const FANTA = { squad: FSQ, stats: FST, listing: FST, budget: 100, base: { drivers: ['russell', 'antonelli', null, null, null], teams: ['mercedes', null] }, freeTransfers: 2, names: { russell: 'George Russell', antonelli: 'Andrea Kimi Antonelli', hamilton: 'Lewis Hamilton', mercedes: 'Mercedes' } };
const FD = { ...DATA, fanta: FANTA, guest: false, isPremium: false, acts: { used: 3, limit: 20 }, saved: [], reminders: false };

t('intenzioni nuove: conti del Fanta e azioni (le domande "come si fa" restano domande)', () => {
  assert.strictEqual(I('la mia squadra vale di più o di meno?'), 'fanta_value');
  assert.strictEqual(I('quanto vale la mia scuderia'), 'fanta_value');
  assert.strictEqual(I('quanto budget mi resta'), 'fanta_budget');
  assert.strictEqual(I('quanti soldi mi restano nel fanta'), 'fanta_budget');
  assert.strictEqual(I('conviene vendere Russell?'), 'fanta_sell');
  assert.deepStrictEqual(B.understand('crea una lega Amici'), { intent: 'act_league_create', name: 'Amici' });
  assert.deepStrictEqual(B.understand('Crea una lega chiamata «Amici di Monza»'), { intent: 'act_league_create', name: 'Amici di Monza' });
  assert.deepStrictEqual(B.understand('crea una lega'), { intent: 'act_league_create', name: '' });
  assert.deepStrictEqual(B.understand('entra nella lega bt-ab12'), { intent: 'act_league_join', code: 'BT-AB12' });
  assert.strictEqual(I('salva l\'ultima notizia'), 'act_save_news');
  assert.strictEqual(I('attiva i promemoria dei GP'), 'act_reminders');
  assert.strictEqual(I('apri la pagina premium'), 'act_premium');
  assert.strictEqual(I('voglio eliminare il mio account'), 'act_delete');
  assert.deepStrictEqual(B.understand('come creo una lega'), { intent: 'go', target: 'fanta' });
  assert.deepStrictEqual(B.understand('Fanta F1'), { intent: 'go', target: 'fanta' });
});

t('conti: quanto vale la squadra (pagato → oggi, totale e differenza, tutto dai dati)', () => {
  const a = B.answer('fanta_value', FD, NOW);
  assert.deepStrictEqual(a.card.lines, [
    'Russell    $28.0M → $28.6M  +$0.6M',
    'Antonelli  $24.0M → $23.8M  -$0.2M',
    'Mercedes   $30.0M → $30.5M  +$0.5M',
    '', 'pagato      $82.0M', 'oggi        $82.9M', 'differenza  +$0.9M']);
  assert.ok(/vale di più/.test(a.text) && a.card.kind === 'calc' && a.steps.length === 3, a.text);
  assert.deepStrictEqual(a.sources, [{ label: 'Fonte: la tua squadra nel Fanta, prezzi di oggi dell\'app' }]);
  const down = B.answer('fanta_value', { ...FD, fanta: { ...FANTA, stats: { ...FST, drivers: { ...FST.drivers, russell: { price: 26 } } } } }, NOW);
  assert.ok(/vale di meno/.test(down.text) && /differenza  -\$/.test(down.card.lines.join('\n')), down.text);
  const none = B.answer('fanta_value', { ...FD, fanta: { ...FANTA, squad: { drivers: [null], teams: [null] } } }, NOW);
  assert.ok(/non ce l'hai ancora/.test(none.text) && none.offer && none.offer.go === Enzo.DEMO.fanta && !none.card, none.text);
  assert.ok(/non ce l'hai ancora/.test(B.answer('fanta_value', { ...FD, fanta: null }, NOW).text), 'senza squadra (ospite)');
});

t('conti: budget che resta = budget + guadagni - pagato, e i cambi gratis', () => {
  const a = B.answer('fanta_budget', FD, NOW);
  assert.deepStrictEqual(a.card.lines, ['budget      $100.0M', 'guadagni    +$0.5M', 'pagato     -$82.0M', 'libero      $18.5M']);
  assert.ok(/Ti restano \$18\.5M/.test(a.text) && /Cambi gratis: 2 di 2/.test(a.text), a.text);
  assert.strictEqual(a.card.lines[3].trim().split(/\s+/)[1], B.money(100 + 0.5 - 82));
  const over = B.answer('fanta_budget', { ...FD, fanta: { ...FANTA, budget: 80 } }, NOW);
  assert.ok(/Sei sotto di \$1\.5M/.test(over.text), over.text);
});

t('conti: "conviene vendere X" dà i numeri e dice che è una scommessa, non un consiglio', () => {
  const a = B.answer(B.understand('conviene vendere Russell?'), FD, NOW);
  assert.deepStrictEqual(a.card.lines, ['Russell', 'pagato        $28.0M', 'oggi          $28.6M', 'guadagno      +$0.6M', 'libero dopo   $47.1M', 'cambi gratis  2 di 2']);
  assert.ok(/è una scommessa, non un consiglio/.test(a.text) && !/conviene vendere|ti consiglio|devi vendere/i.test(a.text), a.text);
  const typo = B.answer(B.understand('vendo Antonelly?'), FD, NOW);
  assert.ok(/Andrea Kimi Antonelli oggi incassi \$23\.8M, -\$0\.2M/.test(typo.text), typo.text);
  assert.ok(/Lewis Hamilton nella tua squadra non c'è/.test(B.answer(B.understand('vendo Hamilton'), FD, NOW).text));
  assert.ok(/Chi vuoi vendere\?/.test(B.answer(B.understand('conviene vendere?'), FD, NOW).text));
  assert.ok(/non ce l'hai ancora/.test(B.answer(B.understand('vendo Russell'), { ...FD, fanta: null }, NOW).text));
});

t('allegati (solo dati dell\'app): squadra → conti; classifiche → primo e distacchi; GP → ora di Roma; notizia → titolo, fonte, prima frase', () => {
  assert.deepStrictEqual(B.answer({ intent: 'attach', kind: 'squad' }, FD, NOW).card, B.answer('fanta_value', FD, NOW).card);
  const d = B.answer({ intent: 'attach', kind: 'drivers' }, FD, NOW);
  assert.strictEqual(d.text, 'Classifica piloti, il primo e i distacchi:\n1° Kimi Antonelli, 302 pt\n2° George Russell, 236 pt, a 66 dal primo\n3° Lewis Hamilton, 199 pt, a 103 dal primo\nIl tuo Charles Leclerc: 5° con 179,5 pt.');
  assert.ok(/^Classifica costruttori, il primo e i distacchi:\n1° Mercedes, 538 pt\n2° Ferrari, 378 pt, a 160 dal primo/.test(B.answer({ intent: 'attach', kind: 'teams' }, FD, NOW).text));
  const gp = B.answer({ intent: 'attach', kind: 'gp' }, FD, NOW);
  assert.deepStrictEqual(gp, B.answer('gp_times', FD, NOW));
  assert.ok(gp.card.rows.some(r => r.key === 'RACE' && r.time === '14:00'), 'gara alle 14:00 ora di Roma');
  const n = B.answer({ intent: 'attach', kind: 'news', id: 'a2' }, FD, NOW);
  assert.deepStrictEqual(n.card.items, [{ id: 'a2', title: 'Leclerc in pole', author: 'Redazione', first: 'Leclerc ha fatto la pole a Baku!' }]);
  assert.deepStrictEqual(n.sources, [{ label: 'Fonte: notizia «Leclerc in pole»', articleId: 'a2' }]);
  assert.ok(/non c'è più/.test(B.answer({ intent: 'attach', kind: 'news', id: 'zz' }, FD, NOW).text));
  assert.strictEqual(B.answer({ intent: 'attach', kind: 'foto' }, FD, NOW).text, B.UNKNOWN);
});

t('azioni: Enzo prepara la scheda (nome, cosa succede, azioni di oggi) e non fa niente da solo', () => {
  const c = B.answer(B.understand('crea una lega Amici'), FD, NOW);
  assert.strictEqual(c.action.kind, 'league_create'); assert.strictEqual(c.action.name, 'Amici');
  assert.deepStrictEqual([c.action.counts, c.action.used, c.action.limit, c.action.needsLogin, c.action.atLimit], [true, 3, 20, undefined, undefined]);
  assert.ok(/Creo la lega «Amici»/.test(c.action.lines[0]) && c.steps.some(s => /azioni di oggi: 3 su 20/.test(s)) && !c.go, JSON.stringify(c));
  const ask = B.answer(B.understand('crea una lega'), FD, NOW);
  assert.ok(ask.ask === 'league_name' && !ask.action, 'senza nome lo chiede');
  assert.deepStrictEqual(B.followUp('league_name', '  «Amici F1» '), { intent: 'act_league_create', name: 'Amici F1' });
  assert.strictEqual(B.answer(B.followUp('league_name', 'Amici F1'), FD, NOW).action.name, 'Amici F1');
  assert.deepStrictEqual(B.followUp('league_name', 'annulla'), { intent: 'cancel' });
  assert.strictEqual(B.answer({ intent: 'cancel' }, FD, NOW).text, B.CANCEL);
  const j = B.answer(B.understand('entra nella lega BT-AB12'), FD, NOW);
  assert.ok(j.action.kind === 'league_join' && j.action.code === 'BT-AB12');
  const j0 = B.answer(B.understand('entra in una lega'), FD, NOW);
  assert.strictEqual(j0.ask, 'league_code');
  assert.strictEqual(B.answer(B.followUp('league_code', 'boh'), FD, NOW).ask, 'league_code');
  assert.strictEqual(B.answer(B.followUp('league_code', 'è bt-zz99'), FD, NOW).action.code, 'BT-ZZ99');
  const s = B.answer('act_save_news', FD, NOW);
  assert.ok(s.action.id === 'a4' && /Salvo tra i preferiti: «Meteo a Singapore»/.test(s.action.lines[0]), 'la più recente');
  assert.ok(/già tra i tuoi preferiti/.test(B.answer('act_save_news', { ...FD, saved: ['a4'] }, NOW).text));
  assert.ok(B.answer('act_reminders', FD, NOW).action.kind === 'reminders');
  assert.ok(/già accesi/.test(B.answer('act_reminders', { ...FD, reminders: true }, NOW).text));
});

t('azioni: Premium ed eliminazione account sono solo pagine da aprire (mai pagare né cancellare), e non contano', () => {
  const p = B.answer('act_premium', FD, NOW).action;
  assert.deepStrictEqual([p.kind, p.counts, p.nav], ['premium', false, { premium: true }]);
  assert.ok(/non li tocco/.test(B.answer('act_premium', FD, NOW).text));
  const dl = B.answer('act_delete', FD, NOW).action;
  assert.deepStrictEqual([dl.kind, dl.counts, dl.nav.view], ['delete', false, 'profilo']);
  assert.ok(/non cancello niente/.test(B.answer('act_delete', FD, NOW).text));
  // anche al limite pieno si possono aprire (non sono azioni contate)
  assert.ok(B.answer('act_premium', { ...FD, acts: { used: 20, limit: 20 } }, NOW).action.nav, 'navigazione non limitata');
  assert.ok(/già Premium/.test(B.answer('act_premium', { ...FD, isPremium: true }, NOW).text));
  for (const k of ['act_league_create', 'act_league_join', 'act_save_news', 'act_reminders']) assert.ok(!/\b(pago|pagherò|rimborso|disdico|elimino)\b/i.test(JSON.stringify(B.answer({ intent: k, name: 'A', code: 'BT-AB12' }, FD, NOW))), k);
});

t('azioni: l\'ospite vede la scheda con Accedi (niente Conferma); al limite offre di farlo a mano', () => {
  const g = B.answer(B.understand('crea una lega Amici'), { ...FD, guest: true }, NOW);
  assert.ok(g.action.needsLogin && !g.action.name && /serve l'account/.test(g.text), JSON.stringify(g.action));
  assert.ok(/non ce l'hai/.test(B.answer('act_delete', { ...FD, guest: true }, NOW).text));
  const lim = B.answer(B.understand('crea una lega Amici'), { ...FD, acts: { used: 20, limit: 20 } }, NOW);
  assert.ok(lim.action.atLimit && lim.action.manual.label === 'Apri il Fanta' && lim.action.manual.tab === 'fanta' && /20 su 20/.test(lim.text), lim.text);
  assert.strictEqual(B.answer('act_save_news', { ...FD, acts: { used: 50, limit: 50 }, isPremium: true }, NOW).action.atLimit, true);
  assert.strictEqual(B.answer('act_reminders', { ...FD, acts: { used: 20, limit: 20 } }, NOW).action.manual.view, 'notifiche');
  // sotto il limite (19 su 20) si può ancora
  assert.ok(!B.answer(B.understand('crea una lega Amici'), { ...FD, acts: { used: 19, limit: 20 } }, NOW).action.atLimit);
  // senza acts nei dati vale il limite di chi non è Premium / di chi lo è
  assert.strictEqual(B.answer('act_reminders', { ...FD, acts: undefined }, NOW).action.limit, 20);
  assert.strictEqual(B.answer('act_reminders', { ...FD, acts: undefined, isPremium: true }, NOW).action.limit, 50);
});

t('limite giornaliero: 20 (50 con Premium) per giorno di Roma; da un altro giorno si riparte', () => {
  assert.deepStrictEqual([B.limitFor(false), B.limitFor(true), B.LIMIT_FREE, B.LIMIT_PREMIUM], [20, 50, 20, 50]);
  // 7/10 alle 21:59 UTC = 23:59 a Roma; 22:00 UTC = mezzanotte: nuovo giorno
  const late = Date.parse('2026-10-07T21:59:00Z'), midnight = Date.parse('2026-10-07T22:00:00Z');
  assert.deepStrictEqual([B.dayKey(late), B.dayKey(midnight)], ['2026-10-07', '2026-10-08']);
  let rec = null;
  assert.strictEqual(B.usedToday(rec, late), 0);
  for (let i = 0; i < 20; i++) rec = B.bump(rec, late);
  assert.deepStrictEqual(rec, { day: '2026-10-07', n: 20 });
  assert.strictEqual(B.usedToday(rec, late), 20);
  assert.strictEqual(B.usedToday(rec, midnight), 0, 'a mezzanotte di Roma si riparte');
  assert.deepStrictEqual(B.bump(rec, midnight), { day: '2026-10-08', n: 1 });
  assert.strictEqual(B.usedToday({ day: '2026-10-07', n: 'x' }, late), 0);
  // 20 azioni: la 21ª di chi non è Premium è bloccata; con Premium no (fino a 50)
  const at = n => B.answer('act_reminders', { ...FD, acts: { used: B.usedToday(rec, late), limit: B.limitFor(n) } }, late);
  assert.ok(at(false).action.atLimit && !at(true).action.atLimit);
});

// ---- 19/12 (Enzo F): più frasi capite, nuove intenzioni con i dati veri ----
const TABLE = [
  // orari
  ['quando si corre', 'gp_times'], ['quando si corre?', 'gp_times'], ['prossimo gp', 'gp_times'], ['prossima gara', 'gp_times'], ['a che ora è la gara', 'gp_times'], ['a che ora e la gara', 'gp_times'],
  ['orari qualifiche', 'gp_times'], ['orari gp', 'gp_times'], ['orrari', 'gp_times'], ['calendario', 'gp_times'], ['quando inizia il prossimo gran premio', 'gp_times'], ['quanto manca alla gara', 'gp_times'],
  ['a che ora corrono', 'gp_times'], ['che giorno si corre', 'gp_times'], ['orario prove libere', 'gp_times'], ['next race', 'gp_times'], ['when is the next race', 'gp_times'], ['race schedule', 'gp_times'], ['a che ora le qualifiche?', 'gp_times'],
  // classifiche
  ['classifica piloti', 'standings_drivers'], ['classifica mondiale', 'standings_drivers'], ['classifica del mondiale', 'standings_drivers'], ['chi è primo', 'standings_drivers'], ['chi e primo', 'standings_drivers'], ['chi è in testa al mondiale', 'standings_drivers'],
  ['chi guida il mondiale', 'standings_drivers'], ['chi comanda', 'standings_drivers'], ['chi vince il mondiale', 'standings_drivers'], ['clasifica', 'standings_drivers'], ['punti mondiale', 'standings_drivers'], ['driver standings', 'standings_drivers'], ['who leads', 'standings_drivers'],
  ['classifica costruttori', 'standings_teams'], ['classifica scuderie', 'standings_teams'], ['mondiale costruttori', 'standings_teams'], ['clasifica costrutori', 'standings_teams'], ['constructors standings', 'standings_teams'],
  // notizie
  ['news', 'news'], ['ultime notizie', 'news'], ['novità', 'news'], ['ultime news', 'news'], ['notizie del paddock', 'news'], ['latest news', 'news'],
  // ultima gara
  ['chi ha vinto l\'ultima gara', 'last_race'], ['chi ha vinto l ultima gara?', 'last_race'], ['risultati', 'last_race'], ['risultato ultima gara', 'last_race'], ['podio', 'last_race'], ['com\'è andata l\'ultima gara', 'last_race'], ['chi ha vinto la scorsa gara', 'last_race'], ['who won the last race', 'last_race'], ['last race', 'last_race'],
  // pilota e scuderia
  ['quanti punti ha Leclerc', 'driver_info'], ['quanti punti ha leclerc?', 'driver_info'], ['in che posizione è Russell', 'driver_info'], ['per chi corre Hamilton', 'driver_info'], ['dove corre Alonso', 'driver_info'], ['posizione di Antonelli', 'driver_info'], ['chi è Norris', 'who_what'],
  ['quanti punti ha la ferrari', 'team_info'], ['che team è Williams', 'team_info'], ['in che posizione è la mercedes', 'team_info'],
  // Fanta e app
  ['come funziona il fanta', 'fanta_help'], ['come funziona il fanta f1?', 'fanta_help'], ['regole del fanta', 'fanta_help'], ['come si gioca al fanta', 'fanta_help'], ['spiegami il fanta', 'fanta_help'], ['come funziona il fnata', 'fanta_help'],
  ['quanto vale la mia squadra', 'fanta_value'], ['quanto mi resta di budget', 'fanta_budget'],
  ['come creo una lega', 'go'], ['dove vedo la telemetria', 'go'], ['portami alla community', 'go'],
  ['dove trovo il garage', 'app_help'], ['dove vedo le strategie', 'app_help'], ['dove trovo il vostro instagram', 'app_help'], ['quali sono le schede', 'app_help'],
  ['aiuto', 'capabilities'], ['cosa sai fare', 'capabilities'], ['cosa sai fare?', 'capabilities'], ['help', 'capabilities'], ['what can you do', 'capabilities'], ['ciao', 'greet'], ['buonasera', 'greet'],
  // devono restare sconosciute (vanno all'AI)
  ['chi era Senna?', 'who_what'], ['chi ha vinto la gara di ieri', 'unknown'], ['chi è stato il pilota più giovane a vincere un mondiale', 'unknown'], ['quanti mondiali ha vinto Schumacher', 'unknown'], ['perché si usano le gomme dure', 'unknown'],
  ['cosa significa DRS', 'unknown'], ['che tempo fa domani', 'unknown'], ['mi dai la ricetta della carbonara?', 'unknown'], ['raccontami di Monza', 'unknown'],
];
t('tabella: ' + TABLE.length + ' frasi → intenzione attesa', () => {
  assert.ok(TABLE.length >= 60);
  const bad = TABLE.filter(([q, want]) => I(q) !== want).map(([q, want]) => q + ' → ' + I(q) + ' (voluto ' + want + ')');
  assert.deepStrictEqual(bad, []);
});

const ST2 = {
  source: 'jolpica', note: 'x',
  drivers: [{ id: 'antonelli', name: 'Kimi Antonelli', team: 'Mercedes', position: 1, points: 302 }, { id: 'russell', name: 'George Russell', team: 'Mercedes', position: 2, points: 236 }, { id: 'leclerc', name: 'Charles Leclerc', team: 'Ferrari', position: 5, points: 179.5 }],
  teams: [{ id: 'mercedes', name: 'Mercedes', position: 1, points: 538 }, { id: 'ferrari', name: 'Ferrari', position: 2, points: 378 }],
};
const D2 = { ...DATA, standings: ST2, lastRace: { name: 'GP dell\'Azerbaigian', podium: ['George Russell', 'Kimi Antonelli', 'Charles Leclerc'] } };
t('pilota e scuderia: solo dai dati della classifica; nome sconosciuto → all\'AI', () => {
  const a = B.answer(B.understand('quanti punti ha Leclerc'), D2, NOW);
  assert.ok(/^Charles Leclerc corre per Ferrari e è 5° nella classifica piloti con 179,5 pt, a 122,5 dal primo\.$/.test(a.text) || /Charles Leclerc corre per Ferrari/.test(a.text), a.text);
  assert.ok(/5° nella classifica piloti con 179,5 pt, a 122,5 dal primo/.test(a.text) && /Jolpica/.test(a.sources[0].label), a.text);
  const k = B.answer(B.understand('quanti punti ha Kimi'), D2, NOW);
  assert.ok(/1° nella classifica piloti con 302 pt\./.test(k.text) && !/dal primo/.test(k.text), k.text);
  const tm = B.answer(B.understand('quanti punti ha la ferrari'), D2, NOW);
  assert.ok(/^Ferrari è 2° nella classifica costruttori con 378 pt\. Piloti: Charles Leclerc \(5°\)\.$/.test(tm.text), tm.text);
  const un = B.answer(B.understand('chi è Senna'), D2, NOW);
  assert.ok(un.toAi === true && un.text === B.UNKNOWN, JSON.stringify(un));
  assert.ok(B.answer(B.understand('chi è Senna'), {}, NOW).toAi === true);
  for (const o of [a, k, tm]) for (const n of numbersIn(o.text)) assert.ok(JSON.stringify(ST2).includes(n.replace(',', '.')) || n === '122,5' || /^[12]$/.test(n), n);
});
t('ultima gara: podio dai dati; senza dati lo dice', () => {
  const a = B.answer(B.understand('chi ha vinto l\'ultima gara'), D2, NOW);
  assert.strictEqual(a.text, 'Ultima gara, GP dell\'Azerbaigian: ha vinto George Russell. Podio: 1° George Russell, 2° Kimi Antonelli, 3° Charles Leclerc.');
  assert.ok(/risultato ufficiale/.test(a.sources[0].label));
  const n = B.answer('last_race', { ...D2, lastRace: null }, NOW);
  assert.ok(/non c'è ancora/.test(n.text) && !n.sources.length);
});
t('Fanta e app: regole dai testi dell\'app, offerta di aprire il Fanta, Garage e Instagram', () => {
  const f = B.answer(B.understand('come funziona il fanta'), D2, NOW);
  assert.ok(/5 piloti e 2 scuderie/.test(f.text) && /BT-AB12/.test(f.text) && f.offer && f.offer.go === Enzo.DEMO.fanta && !f.go, JSON.stringify(f));
  const g = B.answer(B.understand('dove trovo il garage'), D2, NOW);
  assert.ok(/Garage/.test(g.text) && /degrado gomme/.test(g.text) && !g.go);
  const ig = B.answer(B.understand('dove trovo il vostro instagram'), { ...D2, igHandle: 'altro_nome' }, NOW);
  assert.ok(/@altro_nome/.test(ig.text), ig.text);
  assert.ok(/@bt_formula1/.test(B.answer(B.understand('dove trovo il vostro instagram'), D2, NOW).text));
  assert.ok(/Home.*Garage.*Fanta.*Race/.test(B.answer(B.understand('quali sono le schede'), D2, NOW).text));
});

// 19/12: domande "chi / che cos'è" → Wikipedia (who_what); classifica e Fanta restano quello che erano
const WW = [
  ['chi era Senna?', 'Senna'], ['chi è Leclerc', 'Leclerc'], ['chi e Leclerc?', 'Leclerc'], ['chi fu Enzo Ferrari', 'Enzo Ferrari'], ['chi era Ayrton Senna', 'Ayrton Senna'],
  ["cos'è il DRS", 'DRS'], ["cos'è il DRS?", 'DRS'], ['cos è il drs', 'drs'], ['che cos\'è la Safety Car', 'Safety Car'], ['che cosa è un pit stop', 'pit stop'], ['cosa è il KERS', 'KERS'],
  ['dimmi di Monza', 'Monza'], ['parlami di Monza', 'Monza'], ['parlami della Ferrari', 'Ferrari'], ['mi parli di Niki Lauda', 'Niki Lauda'], ['storia della Ferrari', 'Ferrari'],
  ['la storia di Monza', 'Monza'], ['raccontami la storia della McLaren', 'McLaren'], ['dimmi chi era Gilles Villeneuve', 'Gilles Villeneuve'], ['chi sono i Williams', 'Williams'], ['che cos e il Nurburgring', 'Nurburgring'], ["cosa sono le gomme intermedie", 'gomme intermedie'],
];
t('who_what: ' + WW.length + ' frasi con il soggetto giusto', () => {
  assert.ok(WW.length >= 20);
  for (const [q, s] of WW) { const u = B.understand(q); assert.strictEqual(u.intent, 'who_what', q); assert.strictEqual(u.subject, s, q); }
});
t('who_what: classifica, ultima gara, Fanta e storia con anni restano come prima', () => {
  assert.strictEqual(I('chi è primo in classifica'), 'standings_drivers');
  assert.strictEqual(I('chi ha vinto l\'ultima gara'), 'last_race');
  assert.strictEqual(I('chi è in testa al mondiale'), 'standings_drivers');
  assert.strictEqual(I('cos\'è il fanta'), 'fanta_help');
  assert.strictEqual(I('chi è stato il pilota più giovane a vincere un mondiale'), 'unknown');
  assert.strictEqual(I('chi era il campione del 1999'), 'unknown');
  assert.strictEqual(I('cosa significa DRS'), 'unknown');
  assert.strictEqual(I('chi sono io'), 'unknown');
  assert.notStrictEqual(I('chi è Enzo'), 'who_what');
});
t('appFacts: pilota, scuderia e circuito dell\'anno dai dati; sconosciuto → null', () => {
  const d = { ...D2, races: RACES };
  assert.strictEqual(B.appFacts('Leclerc', d).text, 'Nel 2026 su Sector 4: 5° con 179,5 pt, Ferrari, a 122,5 dal primo.');
  assert.ok(/^Nel 2026 su Sector 4: 2° nei costruttori con 378 pt\. Piloti: Charles Leclerc \(5°\)\.$/.test(B.appFacts('Ferrari', d).text));
  assert.ok(/^Prossimo GP qui: GP di Singapore, domenica 11 ottobre\.$/.test(B.appFacts('Marina Bay', d).text), B.appFacts('Marina Bay', d).text);
  assert.ok(/^GP di quest'anno qui: GP dell'Azerbaigian, .* \(già corso\)\.$/.test(B.appFacts('Baku', d).text));
  assert.strictEqual(B.appFacts('Senna', d), null);
  assert.strictEqual(B.appFacts('', d), null);
  assert.strictEqual(B.answer(B.understand('chi era Senna'), d, NOW).toAi, true);
});

console.log(`\n${pass} passati, ${fail} falliti`);
if (fail) process.exit(1);
