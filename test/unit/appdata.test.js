// Prove dei contenuti condivisi e dei dati personali su Firebase (src/services/appdata.js), col Firebase finto.
// Uso: node test/unit/appdata.test.js [filtro]
const assert = require('assert');
const { setupWindow } = require('./node-window');
const D = require('../../src/services/appdata');
const S = require('../fixtures/store-oggi.json');

const NOW = Date.parse('2026-10-07T10:00:00Z');   // mercoledì prima del GP di Singapore, come le prove nel browser
const wait = ms => new Promise(r => setTimeout(r, ms));
const seed = docs => setupWindow({ seed: { addDocs: docs } });
let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

// ── Contenuti condivisi ─────────────────────────────────────────────────
t('senza documenti: valori di serie (notizia di benvenuto, calendario 2026, classifiche dopo Baku, solo le domande di storia)', async () => {
  setupWindow();
  const A = D.createAppData();
  const { values, offline } = await A.loadShared(NOW);
  assert.strictEqual(offline, false);
  assert.deepStrictEqual(values.news.map(a => a.title), ["Vi presentiamo l'app B&T!!"]);
  assert.strictEqual(values.news[0].cat, 'APP');
  assert.strictEqual(values.races.races.length, 23);
  assert.strictEqual(values.races.races.find(r => r.circuitId === 'my-1999').status, 'CONCLUSA');   // corsa il 4 ottobre
  assert.strictEqual(values.races.races.find(r => r.circuitId === 'sg-2008').status, 'IN ARRIVO');
  assert.deepStrictEqual(values.races.extra, []);
  assert.deepStrictEqual(values.standings.drivers.slice(0, 2).map(r => [r.id, r.position, r.points]), [['antonelli', 1, 302], ['russell', 2, 236]]);
  assert.deepStrictEqual(values.standings.teams[0].id, 'mercedes');
  assert.strictEqual(values.standings.note, "Aggiornata dopo il GP dell'Azerbaigian (round 15)");
  assert.ok(Object.values(values.standings.guests).some(g => g.full === 'Yuki Tsunoda'), 'manca Tsunoda');
  assert.deepStrictEqual(values.predictions.map(q => q.id), ['h1', 'h2', 'h3', 'h4']);
  assert.deepStrictEqual(values.predictions[0].options[0], ['hamilton', 'L. Hamilton']);   // forma della 2.0
  assert.strictEqual(values.homePoll, null);
  assert.deepStrictEqual(values.highlights, []);
  assert.deepStrictEqual(values.notifs, []);
  assert.deepStrictEqual(values.ig, { handle: 'bt_formula1', followers: null, posts: null, videos: [] });
  assert.strictEqual(values.fantaStats.drivers.antonelli.pts, 622);
  assert.deepStrictEqual(values.silly, {});
  assert.deepStrictEqual(values.driverPhotos, {});
  assert.deepStrictEqual(D.sharedDefaults(NOW), values, 'i valori di prima della lettura devono essere gli stessi');
});

t('documenti di oggi: notizie, gare (stato salvato), classifiche, Instagram e notifiche convertiti', async () => {
  seed({
    'shared/bt-news': { __arr: S.news }, 'shared/bt-races': { __arr: S.races },
    'shared/bt-piloti': { __arr: S.piloti }, 'shared/bt-costruttori': { __arr: S.costruttori },
    'shared/bt-ig-config': S.ig, 'shared/bt-notifs': { __arr: S.notifs },
  });
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  assert.deepStrictEqual(values.news.map(a => a.id), S.news.map(n => n.id));
  assert.strictEqual(values.news[0].excerpt, S.news[0].summary);
  const baku = values.races.races.find(r => r.circuitId === 'az-2016');
  assert.strictEqual(baku.status, S.races.find(r => /Baku/i.test(r.circuit)).status);
  assert.ok(values.races.extra.some(r => r.name === 'GP di Fantasia'), 'la gara senza circuito deve restare per il salvataggio');
  assert.strictEqual(values.standings.drivers[0].id, 'antonelli');
  assert.strictEqual(values.standings.drivers[0].oldId, 'p1');
  assert.strictEqual(values.ig.followers, 128544);
  assert.strictEqual(values.ig.videos[0].url, S.ig.videos[0].url);
  assert.deepStrictEqual(values.notifs.map(n => n.id), ['nt1', 'nt2']);   // come sono salvate: l'app le converte con notifSeenAt
});

// Tappa 3 (G30): foto di Commons scelte dall'admin; dal documento passano solo nomi di file per pilota e scuderia.
// 25/10: i trofei si cambiano da Firebase (shared/bt-trophies); l'admin crea il documento coi valori di serie se manca.
t('trophies: dal documento solo i campi validi; ensureTrophyDoc lo scrive solo se manca', async () => {
  const { firebase } = seed({});
  const A = D.createAppData();
  assert.deepStrictEqual((await A.loadShared(NOW)).values.trophies, {}, 'senza documento: nessuna modifica');
  assert.strictEqual(await A.ensureTrophyDoc(), true, 'scritto');
  const doc = firebase.__fake.doc('shared/bt-trophies');
  assert.deepStrictEqual(doc.pitcrew, { name: 'Pit crew', how: 'Pit Stop Challenge in 2,35 secondi o meno', goal: 2.35, attivo: true });
  assert.strictEqual(Object.keys(doc).length, require('../../src/logic/trophies').TROPHIES.length);   // 23 dal 1/11 (+4 di Pit Swipe)
  // L'admin lo cambia nella console di Firebase: l'app lo legge e non lo riscrive.
  const f2 = seed({ 'shared/bt-trophies': { pitcrew: { goal: 2.1 }, sgasata: { attivo: false }, radar: { goal: 'tanti' } } }).firebase;
  const B = D.createAppData();
  assert.strictEqual(await B.ensureTrophyDoc(), false, 'c\'è già: non si tocca');
  assert.deepStrictEqual(f2.__fake.doc('shared/bt-trophies').pitcrew, { goal: 2.1 });
  const v = (await B.loadShared(NOW)).values.trophies;
  assert.strictEqual(v.pitcrew.goal, 2.1); assert.strictEqual(v.sgasata.off, true); assert.strictEqual(v.radar.goal, undefined);
  assert.deepStrictEqual(D.sharedDefaults(NOW).trophies, {});
  // 29/10: documento rimasto coi 2,30 di serie → 2,35; cambiato a mano (2,1) → resta.
  const f3 = seed({ 'shared/bt-trophies': { pitcrew: { name: 'Pit crew', how: 'Pit Stop Challenge in 2,30 secondi o meno', goal: 2.3, attivo: true }, sgasata: { attivo: false } } }).firebase;
  const E = D.createAppData();
  assert.strictEqual(await E.ensureTrophyDoc(), true);
  assert.deepStrictEqual(f3.__fake.doc('shared/bt-trophies').pitcrew, { name: 'Pit crew', how: 'Pit Stop Challenge in 2,35 secondi o meno', goal: 2.35, attivo: true });
  assert.deepStrictEqual(f3.__fake.doc('shared/bt-trophies').sgasata, { attivo: false });
});

t('commonsPhotos: di serie vuote; dal documento solo i nomi dei file; si salvano in bt-commons-photos', async () => {
  const { firebase } = seed({ 'shared/bt-commons-photos': { drivers: { leclerc: 'File:Leclerc.jpg', norris: 7 }, cars: { ferrari: 'File:SF-26.jpg' }, logos: null, altro: 1 } });
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  assert.deepStrictEqual(values.commonsPhotos, { drivers: { leclerc: 'File:Leclerc.jpg' }, cars: { ferrari: 'File:SF-26.jpg' }, logos: {} });
  assert.deepStrictEqual(D.sharedDefaults(NOW).commonsPhotos, { drivers: {}, cars: {}, logos: {} });
  await A.saveShared('commonsPhotos', { drivers: { hamilton: 'File:Ham.jpg' }, cars: {}, logos: {} });
  // Firestore unisce le mappe (merge): le scelte di prima restano accanto a quella nuova.
  assert.strictEqual(firebase.__fake.doc('shared/bt-commons-photos').drivers.hamilton, 'File:Ham.jpg');
  const again = await D.createAppData().loadShared(NOW);
  assert.deepStrictEqual(again.values.commonsPhotos.drivers, { leclerc: 'File:Leclerc.jpg', hamilton: 'File:Ham.jpg' });
});

t('saveShared("news"): bt-news nel formato di oggi; rilette uguali', async () => {
  const { firebase } = setupWindow();
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  const art = { id: 77, title: 'Leclerc in pole', excerpt: 'Giro perfetto', cat: 'GARA', author: 'Team B&T', image: '', body: 'Testo', published: true, teams: ['ferrari'], drivers: ['leclerc'], circuits: [], date: '2026-10-07T09:55:00.000Z' };
  const back = await A.saveShared('news', [art, ...values.news], NOW);
  const doc = firebase.__fake.doc('shared/bt-news').__arr;
  assert.deepStrictEqual(Object.keys(doc[0]).filter(k => ['id', 'title', 'summary', 'category', 'author', 'image', 'content', 'published', 'date'].includes(k)).sort(),
    ['author', 'category', 'content', 'date', 'id', 'image', 'published', 'summary', 'title']);
  assert.strictEqual(doc[0].id, '77');
  assert.strictEqual(doc[0].summary, 'Giro perfetto');
  assert.strictEqual(doc[0].content, 'Testo');
  assert.strictEqual(doc[1].id, 'n1');
  assert.strictEqual(back[0].time, '5 min fa');
  assert.deepStrictEqual(back[0].teams, ['ferrari']);
  const again = await D.createAppData().loadShared(NOW);
  assert.deepStrictEqual(again.values.news.map(a => a.id), ['77', 'n1']);
});

t('saveShared("predictions"): opzioni salvate come [{id,label}] (Firestore rifiuta gli array dentro gli array)', async () => {
  const { firebase } = setupWindow();
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  const q = { id: 'p9', kind: 'poll', cat: 'Sondaggio', q: 'Chi vince?', answer: null, options: [['o0', 'Norris'], ['o1', 'Leclerc']], about: 'RACE', raceId: 'r17' };
  const back = await A.saveShared('predictions', [...values.predictions, q], NOW);
  const doc = firebase.__fake.doc('shared/bt-predictions').__arr;
  assert.deepStrictEqual(doc[4].options, [{ id: 'o0', label: 'Norris' }, { id: 'o1', label: 'Leclerc' }]);
  assert.deepStrictEqual(doc[0].options[1], { id: 'verstappen', label: 'M. Verstappen' });
  assert.deepStrictEqual(back[4].options, [['o0', 'Norris'], ['o1', 'Leclerc']]);
  assert.strictEqual(back[0].answer, 'verstappen');
});

t('saveShared("standings"): bt-piloti, bt-costruttori e bt-standings-note; gli id e gli ospiti di oggi restano', async () => {
  const { firebase } = seed({ 'shared/bt-piloti': { __arr: S.piloti }, 'shared/bt-costruttori': { __arr: S.costruttori } });
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  const st = values.standings;
  const next = { ...st, note: 'Dopo Singapore', drivers: st.drivers.map(r => r.id === 'antonelli' ? { ...r, points: 290 } : r) };
  const back = await A.saveShared('standings', next, NOW);
  const piloti = firebase.__fake.doc('shared/bt-piloti').__arr;
  assert.strictEqual(piloti[0].id, 'p1');
  assert.strictEqual(piloti[0].points, 290);
  assert.strictEqual(piloti[0].name, 'Andrea Kimi Antonelli');
  const guest = piloti.find(p => p.id === 'p11');
  assert.strictEqual(guest.name, 'Mario Rossi', 'l\'ospite deve tenere il suo nome');
  assert.ok(firebase.__fake.doc('shared/bt-costruttori').__arr.length > 0);
  assert.deepStrictEqual(firebase.__fake.doc('shared/bt-standings-note'), { text: 'Dopo Singapore' });
  assert.strictEqual(back.note, 'Dopo Singapore');
});

t('saveShared("races"): stato e circuitId in bt-races, le gare fuori calendario restano', async () => {
  const { firebase } = seed({ 'shared/bt-races': { __arr: S.races } });
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  const races = values.races.races.map(r => r.circuitId === 'sg-2008' ? { ...r, status: 'LIVE' } : r);
  const back = await A.saveShared('races', { races, extra: values.races.extra }, NOW);
  const doc = firebase.__fake.doc('shared/bt-races').__arr;
  const sg = doc.find(r => r.circuitId === 'sg-2008');
  assert.strictEqual(sg.status, 'LIVE');
  assert.strictEqual(typeof sg.round, 'number');
  assert.ok(/^2026-10-11T\d{2}:\d{2}:00$/.test(sg.date), 'data di Singapore: ' + sg.date);
  assert.ok(doc.some(r => r.name === 'GP di Fantasia'));
  assert.strictEqual(back.races.find(r => r.circuitId === 'sg-2008').status, 'LIVE');
});

t('senza rete all\'avvio: offline vero, valori di serie, e niente salvataggi sopra i dati veri finché non si rilegge', async () => {
  const { firebase } = seed({ 'shared/bt-news': { __arr: S.news } });
  const A = D.createAppData();
  firebase.__fake.offline = true;
  const first = await A.loadShared(NOW);
  assert.strictEqual(first.offline, true);
  assert.deepStrictEqual(first.values.news.map(a => a.title), ["Vi presentiamo l'app B&T!!"]);
  assert.deepStrictEqual(first.fresh, []);
  firebase.__fake.offline = false;
  // La rete è tornata ma le notizie sullo schermo sono quelle di serie: salvarle cancellerebbe quelle vere. Il rifiuto
  // porta le notizie vere (revisione della Fase B: si rileggono prima di ogni salvataggio).
  let err = null;
  await A.saveShared('news', first.values.news, NOW).catch(e => { err = e; });
  assert.ok(err && err.code === 'stale', 'errore: ' + (err && err.code));
  assert.deepStrictEqual(err.value.map(a => a.id), S.news.map(n => n.id));
  assert.deepStrictEqual(firebase.__fake.doc('shared/bt-news').__arr.map(n => n.id), S.news.map(n => n.id));
  assert.ok(!A.staleKinds().includes('news'), 'dopo il rifiuto le notizie vere sono quelle sullo schermo');
  const again = await A.loadShared(NOW, { kinds: A.staleKinds() });
  assert.strictEqual(again.offline, false);
  assert.deepStrictEqual(A.staleKinds(), []);
  await A.saveShared('news', err.value, NOW);   // ora sì
});

// Revisione della Fase B (C2, I4): due telefoni (o l'app di oggi) scrivono gli stessi documenti.
t('saveShared con una funzione: si applica ai documenti riletti (una notizia aggiunta intanto dall\'app di oggi resta)', async () => {
  const { firebase } = seed({ 'shared/bt-news': { __arr: S.news } });
  const A = D.createAppData();
  await A.loadShared(NOW);
  const other = { id: 'oggi-1', title: 'Scritta con l\'app di oggi', summary: '', category: 'NEWS', author: 'Team B&T', image: '', content: 'x', published: true, date: '2026-10-07T09:00:00' };
  firebase.__fake.setDoc('shared/bt-news', { __arr: [other, ...S.news] });   // intanto, da un altro telefono
  const mine = { id: 'mia-1', title: 'Mia', excerpt: '', cat: 'NEWS', author: 'Team B&T', image: '', body: 'y', published: true, date: '2026-10-07T10:00:00.000Z' };
  const back = await A.saveShared('news', list => [mine, ...list], NOW);
  const ids = firebase.__fake.doc('shared/bt-news').__arr.map(n => n.id);
  assert.deepStrictEqual(ids, ['mia-1', 'oggi-1', ...S.news.map(n => n.id)]);
  assert.deepStrictEqual(back.map(a => a.id), ids);
});

t('saveShared con una funzione anche se all\'avvio il documento non si era letto (si rilegge prima di scrivere)', async () => {
  const { firebase } = seed({ 'shared/bt-news': { __arr: S.news } });
  const A = D.createAppData();
  firebase.__fake.offline = true;
  await A.loadShared(NOW);
  firebase.__fake.offline = false;
  await A.saveShared('news', list => list.filter(a => a.id !== S.news[0].id), NOW);
  assert.deepStrictEqual(firebase.__fake.doc('shared/bt-news').__arr.map(n => n.id), S.news.slice(1).map(n => n.id));
});

t('saveShared con un valore (bozza del Pannello): se i documenti sono cambiati rifiuta "changed" col valore nuovo e non scrive', async () => {
  const { firebase } = seed({ 'shared/bt-ig-config': { handle: 'bt_formula1', followers: 1500, posts: 12, videos: [] } });
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  firebase.__fake.setDoc('shared/bt-ig-config', { handle: 'bt_formula1', followers: 2000, posts: 12, videos: [] });   // l'app di oggi
  let err = null;
  await A.saveShared('ig', { ...values.ig, posts: 13 }, NOW).catch(e => { err = e; });
  assert.ok(err && err.code === 'changed', 'errore: ' + (err && err.code));
  assert.strictEqual(err.value.followers, 2000);
  assert.strictEqual(firebase.__fake.doc('shared/bt-ig-config').posts, 12, 'non doveva scrivere');
  const back = await A.saveShared('ig', { ...err.value, posts: 13 }, NOW);   // rifatta sopra i dati nuovi: si salva
  assert.deepStrictEqual([back.followers, back.posts], [2000, 13]);
  assert.deepStrictEqual([firebase.__fake.doc('shared/bt-ig-config').followers, firebase.__fake.doc('shared/bt-ig-config').posts], [2000, 13]);
});

t('saveShared con un valore mai letto (avvio senza rete): rifiuta "stale" col valore vero e non scrive sopra i dati veri', async () => {
  const piloti = [{ id: 'p1', name: 'Andrea Kimi Antonelli', team: 'MERCEDES', position: 1, points: 333 }];
  const { firebase } = seed({ 'shared/bt-piloti': { __arr: piloti } });
  const A = D.createAppData();
  firebase.__fake.offline = true;
  const first = await A.loadShared(NOW);
  firebase.__fake.offline = false;
  let err = null;
  await A.saveShared('standings', first.values.standings, NOW).catch(e => { err = e; });
  assert.ok(err && err.code === 'stale', 'errore: ' + (err && err.code));
  assert.deepStrictEqual(err.value.drivers.map(r => [r.id, r.points]), [['antonelli', 333]]);
  assert.deepStrictEqual(firebase.__fake.doc('shared/bt-piloti').__arr, piloti);
  await A.saveShared('standings', err.value, NOW);   // la bozza rifatta sui dati veri: ora sì
  assert.deepStrictEqual(firebase.__fake.doc('shared/bt-piloti').__arr.map(r => [r.id, r.points]), [['p1', 333]]);
});

t('saveShared con un valore: i campi in più che scrive l\'app di oggi non contano come un cambiamento', async () => {
  const { firebase } = seed({ 'shared/bt-ig-config': { followers: 1500, videos: [] } });
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  await A.saveShared('ig', { ...values.ig, posts: 3 }, NOW);
  firebase.__fake.setDoc('shared/bt-ig-config', { ...firebase.__fake.doc('shared/bt-ig-config'), campoDiOggi: true });
  const back = await A.saveShared('ig', { ...values.ig, posts: 4 }, NOW);
  assert.strictEqual(back.posts, 4);
});

t('scrittura rifiutata: saveShared lancia l\'errore e il documento resta com\'era', async () => {
  const { firebase } = setupWindow();
  const A = D.createAppData();
  const { values } = await A.loadShared(NOW);
  firebase.__fake.failWrites = true;
  await assert.rejects(A.saveShared('highlights', [{ id: 'h1', title: 'Video', dur: '', link: '', thumb: null }], NOW), e => e.code === 'permission-denied');
  assert.strictEqual(firebase.__fake.doc('shared/bt-highlights'), undefined);
  assert.deepStrictEqual(values.highlights, []);
});

t('notifiche dell\'admin: aggiunte con sharedAppend e tolte con sharedRemoveWhere, nel formato di oggi', async () => {
  const { firebase } = seed({ 'shared/bt-notifs': { __arr: S.notifs } });
  const A = D.createAppData();
  await A.loadShared(NOW);
  const n = await A.appendNotif({ title: 'Pole!', body: 'Leclerc davanti a tutti' }, NOW);
  let doc = firebase.__fake.doc('shared/bt-notifs').__arr;
  assert.deepStrictEqual(Object.keys(doc[2]).sort(), ['date', 'id', 'read', 'text', 'title']);
  assert.deepStrictEqual(doc.map(x => x.id), ['nt1', 'nt2', n.id]);
  assert.strictEqual(doc[2].text, 'Leclerc davanti a tutti');
  await A.removeNotif('nt1');
  doc = firebase.__fake.doc('shared/bt-notifs').__arr;
  assert.deepStrictEqual(doc.map(x => x.id), ['nt2', n.id]);
});

// Task 18: radio "gomme" del rilevatore di bluff, un documento per sessione di OpenF1 (shared/bt-bluff-<sessione>).
t('radio del bluff: segnate e tolte una alla volta nel documento della sessione; senza documento elenco vuoto', async () => {
  const { firebase } = seed({});
  const A = D.createAppData();
  assert.deepStrictEqual(await A.loadBluff(99915), []);
  const r1 = { code: 'RUS', date: '2026-09-26T11:39:00.000000+00:00', lap: 20, text: 'Le gomme sono finite!', by: 'a@b.it' };
  const r2 = { code: 'LEC', date: '2026-09-26T11:53:00.000000+00:00', lap: 28, text: '', by: 'a@b.it' };
  await A.tagBluff(99915, r1); await A.tagBluff(99915, r2); await A.tagBluff(99915, r1);   // la stessa due volte: una sola
  assert.deepStrictEqual(firebase.__fake.doc('shared/bt-bluff-99915').__arr, [r1, r2]);
  assert.deepStrictEqual(await A.loadBluff(99915), [r1, r2]);
  await A.untagBluff(99915, 'RUS', r1.date);
  assert.deepStrictEqual(await A.loadBluff('99915'), [r2]);
  assert.strictEqual(firebase.__fake.doc('shared/bt-bluff-99916'), undefined);   // le altre sessioni non si toccano
});

// Revisione della Fase B (minore 2): un invio che va in tempo scaduto può arrivare lo stesso più tardi; riprovando con
// lo stesso titolo e testo si rimanda la stessa notifica, che arrayUnion non aggiunge due volte.
t('notifica rimandata dopo un invio in tempo scaduto (che poi arriva): una sola notifica', async () => {
  const { firebase } = setupWindow();
  const F = require('../../src/services/firebase');
  let calls = 0;
  const A = D.createAppData({ fb: { ...F, sharedAppend: async (k, item) => { calls++; await F.sharedAppend(k, item); if (calls === 1) throw Object.assign(new Error('timeout'), { code: 'timeout' }); } } });
  await assert.rejects(A.appendNotif({ title: 'Gara rinviata', body: 'Pioggia' }, NOW), e => e.code === 'timeout');
  const n = await A.appendNotif({ title: 'Gara rinviata', body: 'Pioggia' }, NOW + 5000);
  const doc = firebase.__fake.doc('shared/bt-notifs').__arr;
  assert.strictEqual(doc.length, 1, 'notifiche: ' + JSON.stringify(doc));
  assert.strictEqual(doc[0].id, n.id);
  const other = await A.appendNotif({ title: 'Altra', body: 'x' }, NOW + 9000);   // un'altra notifica è nuova
  assert.notStrictEqual(other.id, n.id);
  assert.strictEqual(firebase.__fake.doc('shared/bt-notifs').__arr.length, 2);
});

// ── Dati personali (users/<email>.app2) ─────────────────────────────────
t('saveUserData: dopo 800 ms un solo salvataggio con le modifiche unite, nel campo app2', async () => {
  const { firebase } = setupWindow();
  const A = D.createAppData();
  let writes = 0;
  const db = firebase.firestore(), real = db.collection.bind(db);
  db.collection = c => { const col = real(c); const doc = col.doc.bind(col); col.doc = id => { const r = doc(id), set = r.set.bind(r); r.set = (...a) => { writes++; return set(...a); }; return r; }; return col; };
  const p1 = A.saveUserData('a@b.it', { saved: ['n1'] });
  await wait(300);
  const p2 = A.saveUserData('a@b.it', { favTeam: 'ferrari' });
  await wait(500);
  assert.strictEqual(writes, 0, 'troppo presto: non sono passati 800 ms dall\'ultima modifica');
  await Promise.all([p1, p2]);
  assert.strictEqual(writes, 1);
  const u = firebase.__fake.doc('users/a@b.it');
  assert.deepStrictEqual(u.app2, { saved: ['n1'], favTeam: 'ferrari' });
  assert.strictEqual(u.name, 'Tester', 'gli altri campi dell\'account restano');
});

// 14/11 (avvio lento): a ogni avvio l'app aspettava Firebase prima di togliere lo splash (18 documenti, fino a 15 s).
// Ora i documenti letti si mettono da parte sul telefono e all'avvio dopo l'app parte da quelli (sharedCached), mentre
// Firebase li rilegge. Si tiene il documento com'è su Firebase, così passa dagli stessi controlli di una lettura vera.
t('14/11 copia sul telefono: dopo una lettura riuscita, all\'avvio dopo sharedCached ridà gli stessi contenuti senza Firebase', async () => {
  seed({ 'shared/bt-news': S['bt-news'], 'shared/bt-races': S['bt-races'], 'shared/bt-flags': { pitSwipe: true } });
  const first = await D.createAppData().loadShared(NOW);
  window.firebase.__fake.offline = true;                 // app riaperta senza rete
  const A = D.createAppData();
  const c = A.sharedCached(NOW);
  assert.strictEqual(c.complete, true, 'tutti i contenuti hanno la loro copia');
  assert.deepStrictEqual(c.values.news, first.values.news);
  assert.deepStrictEqual(c.values.races, first.values.races);
  assert.deepStrictEqual(c.values.flags, { pitSwipe: true, hiddenQs: [] });
  assert.deepStrictEqual(c.values.predictions.map(q => q.id), ['h1', 'h2', 'h3', 'h4'], 'documento che su Firebase non c\'è: vale quello di serie');
  // la lettura che fallisce non cancella la copia
  const r = await A.loadShared(NOW);
  assert.strictEqual(r.offline, true);
  assert.deepStrictEqual(D.createAppData().sharedCached(NOW).values.news, first.values.news);
});

t('14/11 copia sul telefono: mai letto niente → complete false e valori di serie', () => {
  setupWindow();
  const c = D.createAppData().sharedCached(NOW);
  assert.strictEqual(c.complete, false);
  assert.deepStrictEqual(c.kinds, []);
  assert.deepStrictEqual(c.values, {});
});

t('14/11 copia sul telefono: un documento troppo grande non si mette da parte (gli altri sì) e la copia vecchia si toglie', async () => {
  seed({ 'shared/bt-flags': { pitSwipe: true } });
  await D.createAppData().loadShared(NOW);
  assert.ok(D.createAppData().sharedCached(NOW).kinds.includes('driverPhotos'));
  window.firebase.__fake.setDoc('shared/bt-driver-photos', { russell: 'data:image/jpeg;base64,' + 'A'.repeat(D.SHARED_CACHE_DOC_MAX + 10) });
  await D.createAppData().loadShared(NOW);
  const c = D.createAppData().sharedCached(NOW);
  assert.ok(!c.kinds.includes('driverPhotos'), 'le foto troppo grandi non stanno nella copia');
  assert.strictEqual(c.complete, false);
  assert.ok(c.kinds.includes('flags') && c.kinds.includes('news'));
  assert.strictEqual(window.localStorage.getItem('bt_bt-sc:bt-driver-photos'), null, 'niente copia vecchia rimasta');
});

t('14/11 copia sul telefono: una copia rovinata non rompe l\'avvio', async () => {
  seed({ 'shared/bt-flags': { pitSwipe: true } });
  await D.createAppData().loadShared(NOW);
  window.localStorage.setItem('bt_bt-sc:bt-news', '{"v":');          // scritta a metà
  window.localStorage.setItem('bt_bt-sc:bt-races', JSON.stringify({ v: 'boh' }));
  const c = D.createAppData().sharedCached(NOW);
  assert.ok(!c.kinds.includes('news'), 'copia illeggibile: quel contenuto aspetta Firebase');
  assert.strictEqual(c.values.races.races.length, 23, 'forma sbagliata: passa dai controlli e torna il calendario di serie');
});

// 14/11 (scimmia sul Fanta): i dati personali si salvavano con set({app2}, {merge: true}), che in Firestore fonde le
// mappe in profondità: una chiave tolta (un pilota venduto in squad.paid) non spariva mai e tornava a ogni avvio.
t('14/11 saveUserData: ogni chiave salvata si sostituisce intera (un pilota venduto sparisce da paid), le altre restano', async () => {
  seed({ 'users/a@b.it': { email: 'a@b.it', name: 'A', app2: { saved: ['n1'], squad: { drivers: ['x'], paid: { drivers: { x: 10, y: 9 } } } } } });
  const A = D.createAppData();
  A.saveUserData('a@b.it', { squad: { drivers: ['z'], paid: { drivers: { z: 4 } } } }, 0);
  await A.flushUserData();
  const doc = window.firebase.__fake.doc('users/a@b.it');
  assert.deepStrictEqual(doc.app2.squad, { drivers: ['z'], paid: { drivers: { z: 4 } } }, 'x e y non ci sono più');
  assert.deepStrictEqual(doc.app2.saved, ['n1'], 'gli altri dati personali restano');
  assert.strictEqual(doc.name, 'A');
});

t('14/11 funzioni: hiddenQs tiene solo gli id delle domande di storia automatiche, senza doppioni', () => {
  const { KINDS } = require('../../src/services/appdata');
  const out = KINDS.flags.to({ pitSwipe: true, hiddenQs: ['auto:r21:h-first', 'auto:r21:h-first', 'auto:r21:win', 'x', 5, 'auto:r20:h-rec'] });
  // 21/11: in scrittura c'è sempre anche maintenance (false = spenta), vedi la prova del codice 08 spento.
  assert.deepStrictEqual(out, { 'bt-flags': { pitSwipe: true, hiddenQs: ['auto:r21:h-first', 'auto:r20:h-rec'], maintenance: false } });
  assert.deepStrictEqual(KINDS.flags.from({ 'bt-flags': null }), { pitSwipe: false, hiddenQs: [] });
  assert.deepStrictEqual(KINDS.flags.from({ 'bt-flags': { pitSwipe: true } }), { pitSwipe: true, hiddenQs: [] }, 'documento di prima: nessuna domanda tolta');
});

t('15/11 interruttore d\'emergenza (codice 08): maintenance nei bt-flags solo quando è acceso', () => {
  const { KINDS } = require('../../src/services/appdata');
  assert.deepStrictEqual(KINDS.flags.to({ pitSwipe: false, maintenance: true }), { 'bt-flags': { pitSwipe: false, hiddenQs: [], maintenance: true } });
  assert.deepStrictEqual(KINDS.flags.from({ 'bt-flags': { maintenance: 'sì' } }), { pitSwipe: false, hiddenQs: [] }, 'solo true accende');
});

// 21/11 (Edoardo): codici promo da 6 cifre (src/logic/promo.js) in shared/bt-promo. Li legge solo chi ne scrive uno
// (o l'admin): all'avvio non si legge (lazy), così niente letture in più per tutti. Nell'account: app2.promo.
t('21/11 codici promo: kind promo pulito, non letto all\'avvio, letto quando si chiede; promo nei dati dell\'account', async () => {
  const P = require('../../src/logic/promo');
  const k = P.emailKey('a@b.it');
  assert.deepStrictEqual(D.KINDS.promo.from({ 'bt-promo': { codes: [{ code: '274851', to: k, days: 7, at: 5 }, { code: '1', to: k, days: 1 }] } }), { codes: [{ code: '274851', to: k, days: 7, at: 5 }] });
  assert.deepStrictEqual(D.KINDS.promo.to({ codes: [{ code: '274851', to: k, days: 7, at: 5 }] }), { 'bt-promo': { codes: [{ code: '274851', to: k, days: 7, at: 5 }] } });
  assert.strictEqual(D.KINDS.promo.lazy, true);
  seed({ 'shared/bt-promo': { codes: [{ code: '274851', to: k, days: 7, at: 5 }] } });
  const A = D.createAppData();
  const all = await A.loadShared(NOW);
  assert.ok(!('promo' in all.values), 'all\'avvio non si legge');
  const one = await A.loadShared(NOW, { kinds: ['promo'] });
  assert.deepStrictEqual(one.values.promo.codes.map(c => c.code), ['274851']);
  assert.ok(D.USER_KEYS.includes('promo'));
});
t('21/11 codici promo: senza il documento su Firebase si legge e si scrive lo stesso (il primo codice dell\'admin)', async () => {
  setupWindow();
  const A = D.createAppData();
  const one = await A.loadShared(NOW, { kinds: ['promo'] });
  assert.deepStrictEqual(one.values.promo, { codes: [] });
  const P = require('../../src/logic/promo');
  const v = await A.saveShared('promo', cur => P.addCode(cur, { code: '274851', email: 'a@b.it', days: 7, at: 5 }), NOW);
  assert.deepStrictEqual(v.codes.map(c => c.code), ['274851']);
});

// 21/11 (Edoardo: "se viene sbloccata è solo momentanea su quel telefono"): il documento si scrive con merge, quindi
// spegnendo bisogna scrivere maintenance: false; prima la chiave mancava e su Firebase restava true.
t('21/11 codice 08 spento: si scrive maintenance: false (con merge non resta il true di prima)', () => {
  const { KINDS } = require('../../src/services/appdata');
  assert.deepStrictEqual(KINDS.flags.to({ pitSwipe: false, maintenance: false }), { 'bt-flags': { pitSwipe: false, hiddenQs: [], maintenance: false } });
  assert.deepStrictEqual(KINDS.flags.to({ pitSwipe: true }), { 'bt-flags': { pitSwipe: true, hiddenQs: [], maintenance: false } }, 'senza la chiave: spenta');
  const merged = { pitSwipe: false, hiddenQs: [], maintenance: true, ...KINDS.flags.to({ pitSwipe: false })['bt-flags'] };
  assert.strictEqual(KINDS.flags.from({ 'bt-flags': merged }).maintenance, undefined, 'dopo il merge su Firebase è spenta');
});

t('15/11 codici del terminale dell\'admin (shared/bt-terminal-codes): puliti in lettura e in scrittura', () => {
  const { KINDS } = require('../../src/services/appdata');
  assert.deepStrictEqual(KINDS.termCodes.from({ 'bt-terminal-codes': null }), [], 'niente documento: nessun codice');
  const out = KINDS.termCodes.to([{ code: 'monza', title: 'Monza', say: 'ciao', action: 'tour', at: 3 }, { code: '02', title: 'come il giro', say: 'x' }]);
  assert.deepStrictEqual(out, { 'bt-terminal-codes': [{ code: 'MONZA', title: 'Monza', say: 'ciao', action: 'tour', at: 3 }] });
  assert.deepStrictEqual(KINDS.termCodes.from(out), out['bt-terminal-codes']);
});

t('13/11 userDataOf: i dati personali dal profilo già letto, solo le chiavi note e in copia', () => {
  const { userDataOf } = require('../../src/services/appdata');
  const app2 = { saved: ['n1'], votes: { home: 'norris' }, altro: 1 };
  const out = userDataOf(app2);
  assert.deepStrictEqual(out, { saved: ['n1'], votes: { home: 'norris' } });
  out.saved.push('n2');
  assert.deepStrictEqual(app2.saved, ['n1'], 'copia: cambiare il risultato non tocca il profilo');
  assert.deepStrictEqual(userDataOf(null), {});
  assert.deepStrictEqual(userDataOf('x'), {});
});

t('loadUserData: solo le chiavi dei dati personali; flushUserData salva subito', async () => {
  const { firebase } = setupWindow();
  firebase.__fake.setDoc('users/a@b.it', { name: 'Tester', app2: { saved: ['n1'], votes: { home: 'norris' }, strano: 1 } });
  const A = D.createAppData();
  assert.deepStrictEqual(await A.loadUserData('a@b.it'), { saved: ['n1'], votes: { home: 'norris' } });
  assert.deepStrictEqual(await A.loadUserData('nuovo@b.it'), {});
  A.saveUserData('a@b.it', { pitBest: 2.41, strano: 2 });
  await A.flushUserData();
  assert.deepStrictEqual(firebase.__fake.doc('users/a@b.it').app2, { saved: ['n1'], votes: { home: 'norris' }, strano: 1, pitBest: 2.41 });
  // Tappa 3: colori dell'app, suoni, vibrazioni, casco e notizie nascoste si salvano nell'account.
  assert.ok(D.USER_KEYS.includes('notifSeenAt') && ['theme', 'sounds', 'haptics', 'helmet', 'hidden'].every(k => D.USER_KEYS.includes(k)) && ['squadLog', 'leagues'].every(k => D.USER_KEYS.includes(k)) && D.USER_KEYS.length === 34 && D.USER_KEYS.includes("games") && D.USER_KEYS.includes("lvl") && D.USER_KEYS.includes("lang") && D.USER_KEYS.includes("look") && D.USER_KEYS.includes('autoLeagues') && D.USER_KEYS.includes('swipe') && D.USER_KEYS.includes('holidays'))   // 31/10: storia della squadra e leghe FantaF1;
  // Trofei vinti (G31): { id: data in ms } nell'account.
  assert.ok(D.USER_KEYS.includes('trophies'), 'trofei nei dati dell\'account');
  // 24/10: il Premium dell'anteprima (abbonamento di prova e prova per un GP) resta nell'account.
  assert.ok(D.USER_KEYS.includes('premium'), 'Premium nei dati dell\'account');
});

t('cancelUserData: le modifiche in attesa non si salvano più (account eliminato)', async () => {
  const { firebase } = setupWindow();
  const A = D.createAppData();
  const p = A.saveUserData('a@b.it', { saved: ['n1'] }, 50);
  A.cancelUserData('a@b.it');
  await assert.rejects(p, e => e.code === 'cancelled');
  await wait(120);
  assert.strictEqual(firebase.__fake.doc('users/a@b.it').app2, undefined);
});

t('12/12 freezeUserData: durante l\'eliminazione nessun salvataggio ricrea users/<email> (in attesa, nuovi o flush); unfreeze li riapre', async () => {
  const { firebase } = setupWindow();
  const A = D.createAppData();
  const before = JSON.stringify(firebase.__fake.doc('users/a@b.it'));   // profilo di prova del Firebase finto, senza app2
  const pend = A.saveUserData('a@b.it', { saved: ['n1'] }, 50);
  await A.freezeUserData('a@b.it');
  await assert.rejects(pend, e => e.code === 'cancelled', 'quello in attesa si butta');
  // il server cancella il profilo; intanto l'app prova a salvare (cambio di un dato, timer della rete, nuova conferma)
  await assert.rejects(A.saveUserData('a@b.it', { favTeam: 'ferrari' }, 0), e => e.code === 'frozen');
  await A.flushUserData();
  await wait(120);
  assert.strictEqual(JSON.stringify(firebase.__fake.doc('users/a@b.it')), before, 'profilo riscritto durante l\'eliminazione');
  assert.strictEqual(firebase.__fake.doc('users/a@b.it').app2, undefined);
  // un altro account non è bloccato
  await A.saveUserData('b@b.it', { favTeam: 'mclaren' }, 0);
  assert.strictEqual(firebase.__fake.doc('users/b@b.it').app2.favTeam, 'mclaren');
  // eliminazione non riuscita (o account chiuso): si salva di nuovo
  A.unfreezeUserData('a@b.it');
  await A.saveUserData('a@b.it', { favTeam: 'ferrari' }, 0);
  assert.strictEqual(firebase.__fake.doc('users/a@b.it').app2.favTeam, 'ferrari');
  A.freezeUserData('c@b.it'); A.unfreezeUserData();
  await A.saveUserData('c@b.it', { favTeam: 'williams' }, 0);
  assert.strictEqual(firebase.__fake.doc('users/c@b.it').app2.favTeam, 'williams', 'unfreeze senza email li toglie tutti');
});

t('12/12 freezeUserData aspetta la scrittura già partita', async () => {
  const { firebase } = setupWindow();
  const fb = { ...require('../../src/services/firebase') };
  let release;
  const gate = new Promise(r => { release = r; });
  const order = [];
  fb.dbSet = async (...a) => { order.push('write-start'); await gate; await require('../../src/services/firebase').dbSet(...a); order.push('write-end'); };
  const A = D.createAppData({ fb });
  A.saveUserData('a@b.it', { saved: ['n1'] }, 0).catch(() => {});
  await wait(10);
  assert.deepStrictEqual(order, ['write-start']);
  const fz = A.freezeUserData('a@b.it').then(() => order.push('frozen'));
  await wait(10);
  assert.deepStrictEqual(order, ['write-start'], 'il blocco non deve finire prima della scrittura');
  release();
  await fz;
  assert.deepStrictEqual(order, ['write-start', 'write-end', 'frozen']);
  assert.deepStrictEqual(firebase.__fake.doc('users/a@b.it').app2.saved, ['n1']);
});

t('clearUserData: via i dati personali dell\'account (anche quelli in attesa), il resto del profilo resta', async () => {
  const { firebase } = setupWindow();
  firebase.__fake.setDoc('users/a@b.it', { name: 'Tester', app2: { saved: ['n1'], votes: { home: 'norris' } } });
  const A = D.createAppData();
  A.saveUserData('a@b.it', { favTeam: 'ferrari' }, 50).catch(() => {});
  await A.clearUserData('a@b.it');
  await wait(120);
  const u = firebase.__fake.doc('users/a@b.it');
  assert.deepStrictEqual(u.app2, {});
  assert.strictEqual(u.name, 'Tester');
  assert.deepStrictEqual(await A.loadUserData('a@b.it'), {});
});

t('saveUserData senza rete: rifiuta e riprova con la modifica dopo', async () => {
  const { firebase } = setupWindow();
  const A = D.createAppData();
  firebase.__fake.failWrites = true;
  await assert.rejects(A.saveUserData('a@b.it', { saved: ['n1'] }, 10));
  firebase.__fake.failWrites = false;
  await A.saveUserData('a@b.it', { favDriver: 'leclerc' }, 10);
  assert.deepStrictEqual(firebase.__fake.doc('users/a@b.it').app2, { saved: ['n1'], favDriver: 'leclerc' });
});

// 13/12 (QA 19): lo stesso account su due telefoni. Ogni chiave si salvava intera: se tutti e due vincevano un trofeo,
// restava solo quello dell'ultimo che salvava. I trofei (GROW_KEYS) ora si uniscono a quelli su Firebase.
const TWO = { 'users/a@b.it': { email: 'a@b.it', name: 'A', app2: { trophies: { pitcrew: 1 }, favTeam: 'ferrari', saved: ['n1'] } } };
t('13/12 due telefoni vincono trofei diversi: restano tutti e due (unione in una transazione)', async () => {
  const { firebase } = seed(TWO);
  const A = D.createAppData(), B = D.createAppData();   // due telefoni, ognuno coi suoi dati letti all'accesso
  const a = await A.loadUserData('a@b.it'), b = await B.loadUserData('a@b.it');
  await A.saveUserData('a@b.it', { trophies: { ...a.trophies, radar: 2 } }, 0);
  await B.saveUserData('a@b.it', { trophies: { ...b.trophies, sgasata: 3 } }, 0);
  const doc = firebase.__fake.doc('users/a@b.it');
  assert.deepStrictEqual(doc.app2.trophies, { pitcrew: 1, radar: 2, sgasata: 3 }, 'trofei: ' + JSON.stringify(doc.app2.trophies));
  assert.strictEqual(doc.app2.favTeam, 'ferrari'); assert.strictEqual(doc.name, 'A');
  assert.deepStrictEqual(D.GROW_KEYS, ['trophies', 'games']);
  // insieme a una chiave normale nello stesso salvataggio: tutte e due scritte, la data di un trofeo di qui resta la sua
  await A.saveUserData('a@b.it', { trophies: { pitcrew: 9, radar: 2 }, favDriver: 'leclerc' }, 0);
  const d2 = firebase.__fake.doc('users/a@b.it').app2;
  assert.deepStrictEqual(d2.trophies, { pitcrew: 9, radar: 2, sgasata: 3 });
  assert.strictEqual(d2.favDriver, 'leclerc');
});

t('2/1/2027 minigiochi da due telefoni: risultati e statistiche si uniscono, un risultato tolto non torna', async () => {
  const { firebase } = seed(TWO), rec = (id, at) => ({ id, at, mode: 'solo', list: [200, null] }), st = n => ({ facile: { n, won: 1, tries: 2 } });
  const A = D.createAppData(), B = D.createAppData();
  await A.saveUserData('a@b.it', { games: { at: 1, lights: [rec('x', 1)], circuit: { stats: { telA: st(3) } } } }, 0);
  await B.saveUserData('a@b.it', { games: { at: 2, lights: [rec('y', 2)], circuit: { stats: { telB: st(2) } } } }, 0);
  let g = firebase.__fake.doc('users/a@b.it').app2.games;
  assert.deepStrictEqual([g.lights.map(r => r.id), Object.keys(g.circuit.stats).sort()], [['y', 'x'], ['telA', 'telB']]);
  await A.saveUserData('a@b.it', { games: { at: 3, gone: ['x'], lights: [] } }, 0);
  await B.saveUserData('a@b.it', { games: { at: 4, lights: [rec('y', 2), rec('x', 1)] } }, 0);
  g = firebase.__fake.doc('users/a@b.it').app2.games;
  assert.deepStrictEqual(g.lights.map(r => r.id), ['y']);
});

t('13/12 due telefoni su una chiave normale (squadra del cuore, notizie salvate): vince l\'ultimo, come prima', async () => {
  const { firebase } = seed(TWO);
  const A = D.createAppData(), B = D.createAppData();
  await A.saveUserData('a@b.it', { favTeam: 'mclaren', saved: ['n1', 'n2'] }, 0);
  await B.saveUserData('a@b.it', { favTeam: 'williams', saved: ['n3'] }, 0);
  const app2 = firebase.__fake.doc('users/a@b.it').app2;
  assert.strictEqual(app2.favTeam, 'williams');
  assert.deepStrictEqual(app2.saved, ['n3'], 'una lista che l\'utente cambia non si unisce');
  assert.deepStrictEqual(app2.trophies, { pitcrew: 1 });
});

t('13/12 Elimina account: i trofei non si salvano più, neanche con la transazione già partita', async () => {
  const { firebase } = seed(TWO);
  const A = D.createAppData();
  const pend = A.saveUserData('a@b.it', { trophies: { pitcrew: 1, radar: 2 } }, 50);
  await A.freezeUserData('a@b.it');
  await assert.rejects(pend, e => e.code === 'cancelled');
  await assert.rejects(A.saveUserData('a@b.it', { trophies: { radar: 2 } }, 0), e => e.code === 'frozen');
  A.unfreezeUserData('a@b.it');
  // transazione partita, poi l'eliminazione: quando legge, l'account è bloccato e non scrive niente
  const fb = { ...require('../../src/services/firebase') };
  let release;
  const gate = new Promise(r => { release = r; });
  fb.dbTransact = async (...x) => { await gate; return require('../../src/services/firebase').dbTransact(...x); };
  const B = D.createAppData({ fb });
  B.saveUserData('a@b.it', { trophies: { pitcrew: 1, sgasata: 3 } }, 0).catch(() => {});
  await wait(10);
  const fz = B.freezeUserData('a@b.it');
  release();
  await fz;
  assert.deepStrictEqual(firebase.__fake.doc('users/a@b.it').app2.trophies, { pitcrew: 1 }, 'trofei salvati durante l\'eliminazione');
});

t('13/12 rilettura al ritorno nell\'app: arriva quello cambiato sull\'altro telefono, tranne le chiavi in attesa qui (pendingKeys)', async () => {
  seed(TWO);
  const A = D.createAppData(), B = D.createAppData();
  await B.saveUserData('a@b.it', { favTeam: 'williams', saved: ['n9'], trophies: { pitcrew: 1, radar: 2 } }, 0);   // telefono B
  assert.deepStrictEqual(A.pendingKeys('a@b.it'), []);
  const pend = A.saveUserData('a@b.it', { saved: ['n1', 'n2'] }, 5000);   // telefono A: modifica non ancora salvata
  assert.deepStrictEqual(A.pendingKeys('a@b.it'), ['saved']);
  const r = await A.reloadUserData('a@b.it');
  assert.strictEqual(r.favTeam, 'williams');
  assert.deepStrictEqual(r.trophies, { pitcrew: 1, radar: 2 });
  assert.ok(!('saved' in r), 'la chiave in attesa tiene il valore di qui');
  await A.flushUserData(); await pend;
  assert.deepStrictEqual(A.pendingKeys('a@b.it'), []);
  assert.deepStrictEqual((await A.reloadUserData('a@b.it')).saved, ['n1', 'n2']);
  // anche una scrittura già partita e non ancora finita conta come in attesa
  const fb = { ...require('../../src/services/firebase') };
  let release;
  const gate = new Promise(r2 => { release = r2; });
  fb.dbSet = async (...x) => { await gate; return require('../../src/services/firebase').dbSet(...x); };
  const C = D.createAppData({ fb });
  const flying = C.saveUserData('a@b.it', { favTeam: 'ferrari' }, 0);
  await wait(10);
  assert.deepStrictEqual(C.pendingKeys('a@b.it'), ['favTeam']);
  assert.ok(!('favTeam' in await C.reloadUserData('a@b.it')));
  release(); await flying;
  assert.deepStrictEqual(C.pendingKeys('a@b.it'), []);
  assert.strictEqual((await C.reloadUserData('a@b.it')).favTeam, 'ferrari');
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
