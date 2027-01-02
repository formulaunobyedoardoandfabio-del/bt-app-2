// Prove degli account con Firebase Authentication (src/services/account.js), col Firebase finto.
// Uso: node test/unit/account.test.js [filtro]
const assert = require('assert');
const { setupWindow } = require('./node-window');
const F = require('../../src/services/firebase');
const { createAccount, MESSAGES, messageOf, pwStrength, pwScore, strongPw } = require('../../src/services/account');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
// Firebase finto pulito; ctx.fs(path) legge un documento, ctx.auth() lo stato di Authentication.
// 13/12: con la regola vera delle letture di users/<email> (usersRule): solo da dentro con quell'email, o da admin.
function ctx({ docs = {}, users, requireRecentLogin } = {}) {
  const { firebase } = setupWindow({ seed: { addDocs: docs, ...(users ? { users } : {}), requireRecentLogin, usersRule: true } });
  return { firebase, fake: firebase.__fake, fs: p => firebase.__fake.doc(p), auth: () => firebase.__fake.authState() };
}
const make = (o = {}) => createAccount({ ...F, ...o });

t('account di oggi: entra con la sua password e passa ad Authentication senza pw', async () => {
  const c = ctx({ docs: { 'users/v@b.it': { email: 'v@b.it', name: 'Edo', pw: 'segreta', isPremium: false } } });
  const A = make();
  const u = await A.login(' V@b.it ', 'segreta');   // spazi e maiuscole come li scrive il telefono
  assert.strictEqual(u.email, 'v@b.it');
  assert.strictEqual(u.name, 'Edo');
  assert.ok(c.auth().users['v@b.it'], 'manca l\'account in Authentication');
  assert.strictEqual(c.fs('users/v@b.it').pw, undefined, 'la password in chiaro è ancora salvata');
  assert.ok(c.fs('users/v@b.it').migrated);
  assert.strictEqual(c.fs('users/v@b.it').uid, c.auth().users['v@b.it'].uid);
  assert.strictEqual(A.current().email, 'v@b.it');
  // la volta dopo entra direttamente con Authentication
  await A.logout();
  assert.strictEqual(A.current(), null);
  await A.login('v@b.it', 'segreta');
  assert.strictEqual(A.current().name, 'Edo');
});

t('password sbagliata: wrong-password e nessun passaggio; email sconosciuta: not-found', async () => {
  const c = ctx({ docs: { 'users/v@b.it': { email: 'v@b.it', name: 'Edo', pw: 'segreta' } } });
  const A = make();
  // 13/12: una password più corta di quanto vuole Firebase non si può più controllare prima di entrare (weak-old)
  await assert.rejects(A.login('v@b.it', 'nonono'), e => e.code === 'wrong-password');
  assert.strictEqual(c.auth().users['v@b.it'], undefined);
  assert.strictEqual(c.fs('users/v@b.it').pw, 'segreta');
  await assert.rejects(A.login('nessuno@b.it', 'abcdef12'), e => e.code === 'not-found');
  await assert.rejects(A.login('a@b.it', 'sbagliata'), e => e.code === 'wrong-password');   // già in Authentication
  await assert.rejects(A.login('', 'x'), e => e.code === 'empty');
  await assert.rejects(A.login('edo@', 'x'), e => e.code === 'invalid-email');
  assert.strictEqual(MESSAGES['wrong-password'], 'Password errata');
  assert.strictEqual(MESSAGES['not-found'], 'Account non trovato');
});

t('7/11 data di nascita intera: età esatta, anno ricavato dalla data, data non valida scartata', async () => {
  const c = ctx();
  const A = make();
  const y = new Date().getFullYear(), mm = String(new Date().getMonth() + 1).padStart(2, '0');
  // 14 anni compiuti per anno ma non ancora per giorno: troppo giovane (prima bastava l'anno)
  const later = new Date(Date.UTC(y - 14, new Date().getMonth(), new Date().getDate() + 1)).toISOString().slice(0, 10);
  await assert.rejects(A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: { birth: y - 14, birthDate: later }, adult: true }), e => e.code === 'too-young');
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: { birth: 1990, birthDate: '2001-' + mm + '-01', follow: 1, fan: 'vivo' }, adult: true });
  const doc = c.fs('users/f@b.it');
  assert.strictEqual(doc.about.birthDate, '2001-' + mm + '-01');
  assert.strictEqual(doc.about.birth, 2001, 'l\'anno viene dalla data');
  await A.updateAbout({ birth: 2001, follow: 1, fan: 'vivo', birthDate: '2001-02-30' });
  assert.strictEqual(c.fs('users/f@b.it').about.birthDate, null, 'il 30 febbraio non esiste');
});

// 8/11: niente casella "Ho almeno 14 anni": senza data di nascita (e senza adult, come le app vecchie) non si crea.
t('iscrizione: senza data di nascita o con meno di 14 anni non si crea l\'account', async () => {
  const c = ctx();
  const A = make();
  await assert.rejects(A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {} }), e => e.code === 'need-birth');
  await assert.rejects(A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: { birth: 2015 }, adult: true }), e => e.code === 'too-young');
  assert.strictEqual(c.fs('users/f@b.it'), undefined, 'account creato lo stesso');
  assert.ok(!c.auth().users['f@b.it'], 'account Authentication creato lo stesso');
  assert.strictEqual(MESSAGES['need-birth'], 'Scrivi la tua data di nascita: serve per controllare che tu abbia almeno 14 anni.');
  assert.strictEqual(MESSAGES['too-young'], 'Per iscriverti a Sector 4 devi avere almeno 14 anni.');
  const u = await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: { birth: 2012 }, adult: true });   // 14 anni nel 2026
  assert.strictEqual(u.email, 'f@b.it');
});

t('registrazione: About you salvato, niente pw, password robusta (8 caratteri, lettere e numeri)', async () => {
  const c = ctx();
  const A = make();
  await assert.rejects(A.register({ name: 'F', email: 'f@b.it', pw: '123', pw2: '123', about: {} }), e => e.code === 'weak');
  await assert.rejects(A.register({ name: 'F', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdeg12', about: {} }), e => e.code === 'mismatch');
  await assert.rejects(A.register({ name: '', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true }), e => e.code === 'empty');
  await assert.rejects(A.register({ name: 'Doppio', email: 'a@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true }), e => e.code === 'exists');
  const u = await A.register({ name: 'Fabio', email: 'F@b.it ', pw: 'abcdef12', pw2: 'abcdef12', about: { birth: 2001, follow: 3, fan: 'vivo' }, adult: true });
  const doc = c.fs('users/f@b.it');
  assert.deepStrictEqual(doc.about, { birth: 2001, follow: 3, fan: 'vivo' });
  assert.strictEqual(doc.pw, undefined);
  for (const [k, v] of Object.entries({ name: 'Fabio', email: 'f@b.it' })) assert.strictEqual(doc[k], v, k);
  // 31/10: un campo per cosa: niente nick (= name), isPremium/premium/plan (il Premium sta in app2.premium), notif.
  for (const k of ['nick', 'isPremium', 'premium', 'plan', 'notif']) assert.strictEqual(doc[k], undefined, k);
  assert.deepStrictEqual(doc.app2, {});
  assert.ok(doc.ts && doc.uid);
  assert.strictEqual(u.name, 'Fabio');
  assert.strictEqual(A.current().email, 'f@b.it');
  // 18/10: password robusta per gli account nuovi: almeno 8 caratteri, con lettere e numeri.
  assert.strictEqual(MESSAGES.weak, 'La password deve avere almeno 8 caratteri, con lettere e numeri');
  for (const pw of ['abcdefgh', '12345678', 'abc1234']) await assert.rejects(A.register({ name: 'F', email: 'w@b.it', pw, pw2: pw, about: {}, adult: true }), e => e.code === 'weak', pw);
  assert.deepStrictEqual(['', 'abc', 'abcdefgh', 'abcdef12', 'Abcdef12!x'].map(pwStrength), [0, 1, 1, 2, 3]);
  // 27/12: le 4 barre (pwScore): 0 meno di 8 caratteri, 1 senza lettere e numeri, 2 la regola, 3 e 4 con gli extra
  const SC = ['', 'abc1234', 'abcdefgh', '12345678', 'abcdef12', 'Abcdef12', 'abcdef12!', 'abcdefgh1234', 'Abcdef12!x', 'Abcdefgh1234', 'Abcdefgh123!'];
  assert.deepStrictEqual(SC.map(pwScore), [0, 0, 1, 1, 2, 3, 3, 3, 4, 4, 4]);
  SC.forEach(pw => assert.strictEqual(pwScore(pw) >= 2, strongPw(pw), 'le barre seguono la regola vera: ' + pw));
  assert.strictEqual(MESSAGES.exists, 'Email già registrata');
  assert.strictEqual(MESSAGES.mismatch, 'Le password non coincidono');
});

// 31/10: entrando, un profilo coi campi doppi dell'app di prima si sistema: resta un campo per cosa. Un Premium dato a
// mano (isPremium: true) passa in app2.premium.sub; nick diverso dal nome non si perde (diventa il nome se manca).
t('profilo coi campi doppi: entrando restano name, email, app2 (Premium in app2.premium); il Premium a mano resta', async () => {
  const legacy = { email: 'p@b.it', name: 'Paolo', nick: 'Paolo', isPremium: true, premium: true, plan: 'premium', notif: { news: true, live: true, fanta: true }, about: { birth: 1999, follow: 2, fan: 'vivo' }, app2: { favTeam: 'ferrari', premium: { sub: false, trial: null } } };
  const c = ctx({ docs: { 'users/p@b.it': legacy }, users: { 'p@b.it': { pw: 'abcdef12', uid: 'uid-p' } } });
  const A = make();
  const u = await A.login('p@b.it', 'abcdef12');
  await new Promise(r => setTimeout(r, 30));
  const doc = c.fs('users/p@b.it');
  for (const k of ['nick', 'premium', 'notif']) assert.strictEqual(doc[k], undefined, 'campo doppio rimasto: ' + k);
  // 12/12 revisione B: isPremium e plan li scrive solo il server (le regole non lasciano toglierli): restano
  assert.strictEqual(doc.isPremium, true); assert.strictEqual(doc.plan, 'premium');
  assert.strictEqual(doc.name, 'Paolo');
  assert.strictEqual(doc.app2.favTeam, 'ferrari', 'i dati dell\'app restano');
  assert.strictEqual(doc.app2.premium.sub, true, 'il Premium dato a mano passa in app2.premium');
  assert.strictEqual(u.isPremium, true);
  assert.strictEqual(A.current().nick, 'Paolo');
  // Un profilo già pulito non si riscrive
  const c2 = ctx({ docs: { 'users/q@b.it': { email: 'q@b.it', name: 'Qui', about: {}, app2: {} } }, users: { 'q@b.it': { pw: 'abcdef12', uid: 'uid-q' } } });
  let writes = 0;
  const B = make({ dbSet: (...a) => { writes++; return F.dbSet(...a); } });
  await B.login('q@b.it', 'abcdef12');
  await new Promise(r => setTimeout(r, 30));
  assert.strictEqual(writes, 0, 'profilo già pulito riscritto');
  assert.strictEqual(B.current().isPremium, false);
  void c2;
  // Abbonamento Stripe dell'app di prima: isPremium e plan restano (li gestisce il suo server), il resto si sistema.
  const c3 = ctx({ docs: { 'users/s@b.it': { email: 's@b.it', name: 'Sara', nick: 'Sara', isPremium: true, plan: 'annual', stripeSubscriptionId: 'sub_1', app2: {} } }, users: { 's@b.it': { pw: 'abcdef12', uid: 'uid-s' } } });
  await make().login('s@b.it', 'abcdef12');
  await new Promise(r => setTimeout(r, 30));
  const d3 = c3.fs('users/s@b.it');
  assert.strictEqual(d3.isPremium, true); assert.strictEqual(d3.plan, 'annual'); assert.strictEqual(d3.nick, undefined);
  assert.ok(!(d3.app2.premium && d3.app2.premium.sub), 'con Stripe il Premium non si copia in app2');
});

// 18/10 (Edoardo): creando l'account "Errore di connessione, riprova tra poco" senza codice: era il salvataggio del
// profilo (users/<email>) dopo Authentication. Ora si riprova una volta e, se non va, il messaggio dice il codice vero.
t('registrazione: profilo che non si salva al primo colpo, si riprova; se non va il codice vero nel messaggio', async () => {
  const c = ctx();
  let fails = 1;
  const flaky = async (...a) => { if (fails > 0) { fails--; throw Object.assign(new Error('no'), { code: 'unavailable' }); } return F.dbSet(...a); };
  const u = await make({ dbSet: flaky }).register({ name: 'Gino', email: 'g@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: { birth: 2000, follow: 2, fan: 'vivo' }, adult: true });
  assert.strictEqual(u.name, 'Gino');
  assert.strictEqual(c.fs('users/g@b.it').name, 'Gino');
  const deny = async () => { throw Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' }); };
  let err = null;
  try { await make({ dbSet: deny }).register({ name: 'Ugo', email: 'u@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true }); } catch (e) { err = e; }
  assert.ok(err && err.code === 'offline', 'errore: ' + (err && err.code));
  assert.ok(/permission-denied/.test(messageOf(err)), 'il messaggio deve dire il codice vero: ' + messageOf(err));
  assert.strictEqual(c.auth().users['u@b.it'], undefined, 'senza profilo l\'account Authentication si toglie');
});

t('registrazione con un account di oggi non ancora passato: Email già registrata', async () => {
  ctx({ docs: { 'users/v@b.it': { email: 'v@b.it', name: 'Edo', pw: 'segreta' } } });
  await assert.rejects(make().register({ name: 'Altro', email: 'v@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true }), e => e.code === 'exists');
});

// 13/12 (QA, regole del 6/12): users/<email> si legge solo da dentro con quell'email. Prima l'app lo leggeva prima di
// entrare: ogni iscrizione con email diceva "Email già registrata" e gli account di oggi non passavano più.
t('13/12 regola vera su users/<email>: iscrizione, accesso e password dimenticata controllano il profilo da dentro', async () => {
  const OLD = { 'users/v@b.it': { email: 'v@b.it', name: 'Edo', pw: 'segreta' }, 'users/w@b.it': { email: 'w@b.it', name: 'W', pw: 'vecchia1' } };
  const c = ctx({ docs: OLD });
  await assert.rejects(F.dbGet('users', 'v@b.it'), e => e.code === 'permission-denied', 'il Firebase finto deve applicare la regola');
  const A = make();
  // iscrizione con un'email nuova
  const u = await A.register({ name: 'Nuovo', email: 'n@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: ABOUT });
  assert.deepStrictEqual([u.email, u.loaded, c.fs('users/n@b.it').name], ['n@b.it', true, 'Nuovo']);
  await A.logout();
  // iscrizione sopra un account di oggi: "Email già registrata" e nessun account di Authentication lasciato
  await assert.rejects(A.register({ name: 'Altro', email: 'v@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: ABOUT }), e => e.code === 'exists');
  assert.deepStrictEqual([c.auth().users['v@b.it'], c.auth().current, c.fs('users/v@b.it').pw], [undefined, null, 'segreta']);
  // accesso di oggi: password sbagliata, email sconosciuta, password troppo corta → niente account lasciato
  await assert.rejects(A.login('v@b.it', 'sbagliata'), e => e.code === 'wrong-password');
  await assert.rejects(A.login('ignoto@b.it', 'abcdef12'), e => e.code === 'not-found');
  await assert.rejects(A.login('v@b.it', 'abc'), e => e.code === 'weak-old' && /Password dimenticata/.test(messageOf(e)));
  assert.deepStrictEqual([c.auth().users['v@b.it'], c.auth().users['ignoto@b.it'], c.auth().current], [undefined, undefined, null]);
  // password giusta: passa ad Authentication
  assert.strictEqual((await A.login('v@b.it', 'segreta')).name, 'Edo');
  assert.deepStrictEqual([c.fs('users/v@b.it').pw, c.fs('users/v@b.it').uid], [undefined, c.auth().users['v@b.it'].uid]);
  await A.logout();
  // password dimenticata: account di oggi → account creato, pw tolta, email; email sconosciuta → niente account
  await A.resetPassword('w@b.it');
  await A.resetPassword('ignoto@b.it');
  assert.ok(c.auth().users['w@b.it'], 'account di Authentication non creato');
  assert.deepStrictEqual([c.fs('users/w@b.it').pw, c.auth().users['ignoto@b.it'], c.auth().current, c.auth().resetSent], [undefined, undefined, null, ['w@b.it']]);
});

t('offline: errore offline e nessun account creato', async () => {
  const c = ctx();
  const A = make();
  c.fake.offline = true;
  await assert.rejects(A.register({ name: 'X', email: 'x@y.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true }), e => e.code === 'offline');
  await assert.rejects(A.login('a@b.it', 'x'), e => e.code === 'offline');
  c.fake.offline = false;
  assert.strictEqual(c.fs('users/x@y.it'), undefined);
  assert.strictEqual(c.auth().users['x@y.it'], undefined);
  assert.strictEqual(MESSAGES.offline, 'Errore di connessione, riprova tra poco');
});

t('password dimenticata di un account non ancora passato: account Authentication creato ed email mandata', async () => {
  const c = ctx({ docs: { 'users/v@b.it': { email: 'v@b.it', name: 'V', pw: 'vecchia' } } });
  const A = make();
  await A.resetPassword('v@b.it');
  assert.ok(c.auth().users['v@b.it']);
  assert.deepStrictEqual(c.auth().resetSent, ['v@b.it']);
  assert.strictEqual(c.auth().current, null, 'dopo la creazione si deve uscire');
  assert.strictEqual(c.fs('users/v@b.it').pw, undefined);
  await A.resetPassword('a@b.it');   // già passato: solo l'email
  assert.deepStrictEqual(c.auth().resetSent, ['v@b.it', 'a@b.it']);
  await assert.rejects(A.resetPassword(''), e => e.code === 'empty-email');
  assert.ok(/Ti abbiamo mandato un'email per scegliere una nuova password/.test(MESSAGES['reset-sent']));
});

t('eliminazione: se una pulizia fallisce il profilo resta', async () => {
  const c = ctx();
  const ok = make();
  await ok.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  const B = make({ cleanups: [async () => { throw new Error('rete'); }] });
  await B.login('f@b.it', 'abcdef12');
  await assert.rejects(B.deleteAccount('abcdef12'), e => e.code === 'delete-failed');
  assert.ok(c.fs('users/f@b.it'));
  assert.ok(c.auth().users['f@b.it']);
  assert.strictEqual(MESSAGES['delete-failed'], 'Eliminazione non riuscita, controlla la connessione e riprova.');
});

t('eliminazione: password chiesta prima di cancellare; poi via profilo, resets, Authentication e dati del telefono', async () => {
  const c = ctx({ requireRecentLogin: true });
  const seen = [];
  const A = make({ cleanups: [async u => { seen.push(u.email); }] });
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  c.fake.setDoc('resets/f@b.it', { code: '123456', exp: 1 });
  F.local.set('bt-blocked', [{ aid: 'u1', name: 'Marco' }]);
  F.local.set('bt-chat-seen-bt-chat-generale', 5);
  await assert.rejects(A.deleteAccount(''), e => e.code === 'need-password');
  await assert.rejects(A.deleteAccount('sbagliata'), e => e.code === 'wrong-password');
  assert.ok(c.fs('users/f@b.it'), 'con la password sbagliata non si cancella niente');
  await A.deleteAccount('abcdef12');
  assert.deepStrictEqual(seen, ['f@b.it']);
  assert.strictEqual(c.fs('users/f@b.it'), undefined);
  assert.strictEqual(c.fs('resets/f@b.it'), undefined);
  assert.strictEqual(c.auth().users['f@b.it'], undefined);
  assert.strictEqual(F.local.get('bt-blocked'), null);
  assert.strictEqual(F.local.get('bt-chat-seen-bt-chat-generale'), null);
  assert.strictEqual(A.current(), null);
  await assert.rejects(A.login('f@b.it', 'abcdef12'), e => e.code === 'not-found');
});

// 12/12 (Job 18): eliminazione dal server (api/delete-account.js), con l'app che fa da sé solo se il server non c'è.
const mutAuth = fn => { const st = JSON.parse(localStorage.getItem('bt-fake-auth')); fn(st); localStorage.setItem('bt-fake-auth', JSON.stringify(st)); };
function fakeServer(c, answer = { ok: true, removed: {}, stripe: 'none' }) {
  const calls = [];
  return { calls, remove: async tok => {
    calls.push(tok);
    if (answer && answer.ok) {   // come il server vero: profilo e Authentication via
      const all = c.fake.docs(); delete all['users/f@b.it']; delete all['resets/f@b.it']; localStorage.setItem('bt-fake-fs', JSON.stringify(all));
      mutAuth(st => { delete st.users['f@b.it']; });
    }
    return answer;
  } };
}

t('eliminazione dal server: prima la password, poi il server col gettone; niente pulizie dell\'app; dati del telefono via', async () => {
  const c = ctx({ requireRecentLogin: true });
  const seen = [], S = fakeServer(c);
  const A = make({ cleanups: [async u => { seen.push(u.email); }], server: S });
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  const aid = A.current().aid;
  F.local.set('bt-blocked', [{ aid: 'u1', name: 'Marco' }]);
  F.local.set('bt-pubprof-' + aid, { j: '[]', t: 1 });
  await assert.rejects(A.deleteAccount('sbagliata'), e => e.code === 'wrong-password');
  assert.deepStrictEqual(S.calls, [], 'con la password sbagliata il server non si chiama');
  await A.deleteAccount('abcdef12');
  assert.strictEqual(S.calls.length, 1);
  assert.ok(/^fake-id-/.test(S.calls[0]), 'gettone di Authentication');
  assert.deepStrictEqual(seen, [], 'le pulizie le fa il server');
  assert.strictEqual(c.fs('users/f@b.it'), undefined);
  assert.strictEqual(c.auth().users['f@b.it'], undefined);
  assert.strictEqual(c.auth().current, null, 'sessione del telefono chiusa');
  assert.strictEqual(F.local.get('bt-blocked'), null);
  assert.strictEqual(F.local.get('bt-pubprof-' + aid), null, 'profilo pubblico da rimandare con un account nuovo');
  assert.strictEqual(A.current(), null);
  // di nuovo con la stessa email: si parte da zero
  await A.register({ name: 'Fabio2', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  assert.strictEqual(A.current().name, 'Fabio2');
});

t('eliminazione dal server: se il server risponde con un errore non si cancella niente; se non c\'è fa l\'app', async () => {
  const c = ctx();
  const seen = [];
  const bad = fakeServer(c, { ok: false, reason: 'firestore' });
  const A = make({ cleanups: [async u => { seen.push(u.email); }], server: bad });
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  await assert.rejects(A.deleteAccount('abcdef12'), e => e.code === 'delete-failed');
  assert.strictEqual(bad.calls.length, 1);
  assert.deepStrictEqual(seen, []);
  assert.ok(c.fs('users/f@b.it'));
  assert.ok(c.auth().users['f@b.it']);
  assert.strictEqual(A.current().email, 'f@b.it');
  const none = fakeServer(c, null);   // niente rete, 503 o risposta non della funzione
  const B = make({ cleanups: [async u => { seen.push(u.email); }], server: none });
  await B.login('f@b.it', 'abcdef12');
  await B.deleteAccount('abcdef12');
  assert.strictEqual(none.calls.length, 1);
  assert.deepStrictEqual(seen, ['f@b.it'], 'pulizie dell\'app come prima');
  assert.strictEqual(c.fs('users/f@b.it'), undefined);
  assert.strictEqual(c.auth().users['f@b.it'], undefined);
});

t('eliminazione dall\'app: se Authentication vuole un accesso più recente dopo il profilo, riconferma e riprova', async () => {
  const c = ctx({ requireRecentLogin: true });
  // una pulizia lenta: intanto l'accesso confermato "scade"
  const A = make({ cleanups: [async () => { mutAuth(st => { st.recent = false; }); }] });
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  await A.deleteAccount('abcdef12');
  assert.strictEqual(c.fs('users/f@b.it'), undefined);
  assert.strictEqual(c.auth().users['f@b.it'], undefined, 'non resta un account senza profilo');
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  assert.strictEqual(A.current().email, 'f@b.it', 'la stessa email si iscrive di nuovo');
});

t('createDeleteServer: POST con Bearer; null senza rete, con 503 o con una risposta che non è della funzione', async () => {
  const { createDeleteServer, DELETE_API } = require('../../src/services/account');
  const calls = [];
  const with_ = (status, body, throws) => createDeleteServer({ fetchImpl: async (url, opt) => { calls.push({ url, opt }); if (throws) throw new Error('rete'); return { status, json: async () => { if (body === 'html') throw new Error('json'); return body; } }; } });
  assert.deepStrictEqual(await with_(200, { ok: true, removed: { users: 1 }, stripe: 'none' }).remove('tok'), { ok: true, removed: { users: 1 }, stripe: 'none' });
  assert.strictEqual(calls[0].url, DELETE_API);
  assert.strictEqual(DELETE_API, 'https://bt-app-2.vercel.app/api/delete-account');
  assert.strictEqual(calls[0].opt.method, 'POST');
  assert.strictEqual(calls[0].opt.headers.Authorization, 'Bearer tok');
  assert.deepStrictEqual(await with_(502, { ok: false, reason: 'stripe' }).remove('tok'), { ok: false, reason: 'stripe' });
  assert.strictEqual(await with_(503, { ok: false, reason: 'config' }).remove('tok'), null);
  assert.strictEqual(await with_(404, 'html').remove('tok'), null);
  assert.strictEqual(await with_(0, null, true).remove('tok'), null);
  assert.strictEqual(await with_(200, { ok: true }).remove(null), null, 'senza gettone non si chiama');
  // 12/12 revisione: tempo scaduto = il server potrebbe star ancora lavorando: niente eliminazione dall'app (non null)
  const slow = createDeleteServer({ fetchImpl: () => new Promise(() => {}), timeoutMs: 20, graceMs: 20 });
  assert.deepStrictEqual(await slow.remove('tok'), { ok: false, reason: 'timeout' }, 'tempo scaduto');
});

// Promessa che non si risolve entro ms: la prova fallisce invece di restare ferma.
const within = (p, ms = 2000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('ferma oltre ' + ms + ' ms')), ms))]);

t('createDeleteServer: il tempo massimo vale anche per leggere la risposta; scaduto si interrompe la richiesta e non si cancella dall\'app', async () => {
  const { createDeleteServer } = require('../../src/services/account');
  // risposta arrivata ma il corpo non arriva mai
  const body = createDeleteServer({ fetchImpl: async () => ({ status: 200, json: () => new Promise(() => {}) }), timeoutMs: 20, graceMs: 20 });
  assert.deepStrictEqual(await within(body.remove('tok')), { ok: false, reason: 'timeout' });
  // la richiesta si interrompe con AbortController
  let sig = null;
  const abortable = createDeleteServer({ timeoutMs: 20, graceMs: 200, fetchImpl: (url, opt) => new Promise((_, rej) => { sig = opt.signal; opt.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))); }) });
  assert.deepStrictEqual(await within(abortable.remove('tok')), { ok: false, reason: 'timeout' });
  assert.ok(sig && sig.aborted, 'richiesta interrotta');
  // una risposta della funzione che arriva mentre si chiude la richiesta vale
  const lateOk = createDeleteServer({ timeoutMs: 20, graceMs: 200, fetchImpl: () => new Promise(res => setTimeout(() => res({ status: 200, json: async () => ({ ok: true, removed: {}, stripe: 'none' }) }), 40)) });
  assert.deepStrictEqual(await within(lateOk.remove('tok')), { ok: true, removed: {}, stripe: 'none' });
  // senza rete (la richiesta non parte) resta null: l'app cancella da sé
  const offline = createDeleteServer({ timeoutMs: 1000, fetchImpl: async () => { throw new TypeError('Failed to fetch'); } });
  assert.strictEqual(await within(offline.remove('tok')), null);
});

t('eliminazione: server che non risponde in tempo → "delete-failed" e nessuna pulizia dell\'app (il server potrebbe star cancellando)', async () => {
  const c = ctx();
  const seen = [];
  const late = { calls: [], remove: async tok => { late.calls.push(tok); return { ok: false, reason: 'timeout' }; } };
  const A = make({ cleanups: [async u => { seen.push(u.email); }], server: late });
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  await assert.rejects(A.deleteAccount('abcdef12'), e => e.code === 'delete-failed');
  assert.strictEqual(late.calls.length, 1);
  assert.deepStrictEqual(seen, []);
  assert.ok(c.fs('users/f@b.it') && c.auth().users['f@b.it'], 'niente cancellato dall\'app');
  // profilo non di questo accesso (403 del server): lo dice
  const owner = make({ server: { remove: async () => ({ ok: false, reason: 'not-owner' }) } });
  await owner.login('f@b.it', 'abcdef12');
  const err = await owner.deleteAccount('abcdef12').then(() => null, e => e);
  assert.strictEqual(err && err.code, 'delete-owner');
  assert.strictEqual(messageOf(err), MESSAGES['delete-owner']);
  assert.ok(c.fs('users/f@b.it'));
});

t('eliminazione dall\'app (server assente) con un abbonamento Stripe: si ferma prima di cancellare, con il suo messaggio', async () => {
  const c = ctx();
  const seen = [];
  const A = make({ cleanups: [async u => { seen.push(u.email); }], server: fakeServer(c, null) });
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  c.fake.setDoc('users/f@b.it', { ...c.fs('users/f@b.it'), stripeSubscriptionId: 'sub_123' });
  c.fake.setDoc('resets/f@b.it', { code: '123456', exp: 1 });
  const err = await A.deleteAccount('abcdef12').then(() => null, e => e);
  assert.strictEqual(err && err.code, 'stripe-active');
  assert.strictEqual(messageOf(err), 'Hai un abbonamento attivo: riprova più tardi, il server non risponde');
  assert.deepStrictEqual(seen, [], 'nessuna pulizia');
  assert.strictEqual(c.fs('users/f@b.it').stripeSubscriptionId, 'sub_123', 'il profilo con l\'abbonamento resta');
  assert.ok(c.fs('resets/f@b.it'));
  assert.ok(c.auth().users['f@b.it']);
  assert.strictEqual(A.current().email, 'f@b.it');
});

t('accesso con email e password non acceso nella console di Firebase: lo dice (non "errore di connessione")', async () => {
  ctx();
  const off = Object.assign(new Error('off'), { code: 'auth/operation-not-allowed' });
  const A = make({ getAuth: async () => ({ signInWithEmailAndPassword: async () => { throw off; }, createUserWithEmailAndPassword: async () => { throw off; } }) });
  await assert.rejects(A.login('a@b.it', 'x'), e => e.code === 'not-enabled');
  await assert.rejects(A.register({ name: 'F', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true }), e => e.code === 'not-enabled');
  assert.ok(/non è ancora attivo/.test(MESSAGES['not-enabled']));
});

t('isAdmin solo con il documento admins/<email>', async () => {
  ctx();
  const A = make();
  await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: {}, adult: true });
  assert.strictEqual(A.isAdmin(), false);
  await A.logout();
  await A.login('a@b.it', 'x');
  assert.strictEqual(A.isAdmin(), true);
});

t('sessione: ricaricando la pagina l\'account torna da Authentication (dopo il primo onAuthStateChanged)', async () => {
  const first = setupWindow();
  await make().login('a@b.it', 'x');
  setupWindow({ storage: first.localStorage });   // stessa memoria del telefono: l'app riaperta
  const A = make();
  const seen = [];
  A.onChange(u => seen.push(u && u.email));
  await A.start();
  assert.strictEqual(A.current().email, 'a@b.it');
  assert.strictEqual(A.current().name, 'Tester');
  // 14/11: start() risponde subito col profilo dell'ultima volta; quello vero (e admin) arriva appena Firestore risponde.
  await A.retry();
  assert.strictEqual(A.current().loaded, true);
  assert.deepStrictEqual(seen, ['a@b.it', 'a@b.it']);
  assert.strictEqual(A.isAdmin(), true);
});

// Revisione della Fase B (C1): sessione salvata, SDK nella memoria del telefono ma Firestore irraggiungibile.
async function offlineStart({ forget = false } = {}) {
  const first = setupWindow();
  await make().login('a@b.it', 'x');
  if (forget) first.localStorage.removeItem('bt_bt-last-profile');   // telefono senza il profilo messo da parte
  const again = setupWindow({ storage: first.localStorage });   // l'app riaperta senza rete
  again.firebase.__fake.offline = true;
  const A = make();
  await A.start();
  return { A, fake: again.firebase.__fake };
}
t('sessione senza rete e senza profilo sul telefono: nessun nome (mai preso dall\'email)', async () => {
  const { A } = await offlineStart({ forget: true });
  assert.strictEqual(A.current().loaded, false);
  assert.strictEqual(A.current().name, '', 'il nome non deve venire dall\'email: ' + A.current().name);
});
t('sessione senza rete: profilo "non letto", nessun nome preso dall\'email; retry lo legge quando torna la rete', async () => {
  const { A, fake } = await offlineStart();
  const u = A.current();
  assert.strictEqual(u.email, 'a@b.it');
  assert.strictEqual(u.loaded, false);
  // 14/11: il nome è quello dell'ultima volta visto su questo telefono (profilo messo da parte), mai preso dall'email.
  assert.strictEqual(u.name, 'Tester', 'il nome dell\'ultima volta: ' + u.name);
  assert.ok(/^u[0-9a-f]{16}$/.test(u.aid));
  assert.strictEqual(A.isAdmin(), false);
  await A.retry();                       // ancora senza rete: resta non letto
  assert.strictEqual(A.current().loaded, false);
  fake.offline = false;
  const seen = [];
  A.onChange(x => seen.push(x && x.name));
  await A.retry();
  assert.strictEqual(A.current().loaded, true);
  assert.strictEqual(A.current().name, 'Tester');
  assert.strictEqual(A.isAdmin(), true);
  assert.deepStrictEqual(seen, ['Tester']);
  await A.retry();                       // già letto: non fa niente
  assert.deepStrictEqual(seen, ['Tester']);
});
// 18/10 (Edoardo): "se non c'è connessione per molto mi disconnette". L'app riaperta senza rete non riesce a scaricare
// l'SDK di Firebase: prima si vedeva l'accesso; ora si resta dentro con l'account usato l'ultima volta e, tornata la
// rete, si legge la sessione vera.
t('avvio senza rete e senza SDK: si resta dentro con l\'ultimo account; tornata la rete la sessione vera', async () => {
  const first = setupWindow();
  await make().login('a@b.it', 'x');
  setupWindow({ storage: first.localStorage });   // l'app riaperta senza rete: l'SDK non arriva
  let sdk = false;
  const A = make({ getAuth: async () => (sdk ? F.getAuth() : null) });
  await A.start();
  const u = A.current();
  assert.ok(u && u.email === 'a@b.it' && u.loaded === false && u.name === '', 'account ricordato: ' + JSON.stringify(u));
  await A.retry();                       // ancora senza rete
  assert.strictEqual(A.current().loaded, false);
  sdk = true;
  await A.retry();
  assert.strictEqual(A.current().loaded, true);
  assert.strictEqual(A.current().name, 'Tester');
});
t('avvio senza rete e senza SDK: dopo "Esci" (anche senza rete) nessun account ricordato', async () => {
  const first = setupWindow();
  const A0 = make();
  await A0.login('a@b.it', 'x');
  await A0.logout();
  setupWindow({ storage: first.localStorage });
  assert.strictEqual(await make({ getAuth: async () => null }).start(), null, 'dopo Esci non si entra da soli');
  // Esci senza rete: alla prossima apertura con la rete la sessione salvata di Firebase si chiude.
  const w2 = setupWindow();
  await make().login('a@b.it', 'x');
  setupWindow({ storage: w2.localStorage });
  let sdk = false;
  const B = make({ getAuth: async () => (sdk ? F.getAuth() : null) });
  await B.start();
  await B.logout();
  assert.strictEqual(B.current(), null);
  sdk = true;
  setupWindow({ storage: w2.localStorage });
  assert.strictEqual(await make().start(), null, 'uscito senza rete: con la rete non si rientra da soli');
});
t('profilo non letto: nome e "Su di te" non si possono cambiare (non si sovrascrivono quelli veri)', async () => {
  const { A, fake } = await offlineStart();
  await assert.rejects(A.updateAbout({ birth: 2000, follow: 1, fan: 'x' }), e => e.code === 'not-loaded' && e.message === MESSAGES['not-loaded']);
  await assert.rejects(A.updateName('Nuovo'), e => e.code === 'not-loaded');
  fake.offline = false;
  assert.deepStrictEqual(fake.doc('users/a@b.it').about, { birth: null, follow: 2, fan: 'vivo' });
  assert.strictEqual(fake.doc('users/a@b.it').name, 'Tester');
});
// 13/12 (QA): account di Authentication senza profilo (app chiusa fra i due passi dell'iscrizione). Prima l'accesso
// creava da solo un profilo minimo "Tifoso XXXX" senza data di nascita (età minima saltata, nome mai scelto); ora si
// chiedono i dati che mancano come con Google (needProfile → completeSocial) e la nuova iscrizione finisce quella interrotta.
const ORPHAN = { 'a@b.it': { pw: 'x', uid: 'uid-a' }, 'zeta.rossi@b.it': { pw: 'zzzzzz12', uid: 'uid-z' } };
const ABOUT = { birth: 2000, follow: 3, fan: 'vivo', years: 6, birthDate: '2000-05-04' };
t('accesso con email senza profilo: needProfile (niente "Tifoso XXXX"), poi il profilo con nome e data di nascita', async () => {
  const c = ctx({ users: ORPHAN });
  const A = make();
  const r = await A.login('zeta.rossi@b.it', 'zzzzzz12');
  assert.deepStrictEqual([r.needProfile, r.email, r.provider], [true, 'zeta.rossi@b.it', 'password']);
  assert.strictEqual(A.current(), null, 'non è ancora dentro');
  assert.strictEqual(c.fs('users/zeta.rossi@b.it'), undefined, 'profilo minimo creato');
  assert.strictEqual(c.auth().current, 'zeta.rossi@b.it', 'la sessione resta per finire l\'iscrizione');
  await assert.rejects(A.completeSocial({ name: 'Zeta', about: { ...ABOUT, birthDate: null, birth: null } }), e => e.code === 'need-birth');
  await assert.rejects(A.completeSocial({ name: '', about: ABOUT }), e => e.code === 'empty');
  assert.strictEqual(c.fs('users/zeta.rossi@b.it'), undefined);
  const done = await A.completeSocial({ name: 'Zeta', about: ABOUT });
  assert.strictEqual(done.created, true);
  assert.deepStrictEqual([A.current().name, A.current().loaded, A.current().uid], ['Zeta', true, 'uid-z']);
  const doc = c.fs('users/zeta.rossi@b.it');
  assert.deepStrictEqual([doc.name, doc.email, doc.uid, doc.about.birthDate, doc.about.birth, doc.via, doc.pw], ['Zeta', 'zeta.rossi@b.it', 'uid-z', '2000-05-04', 2000, undefined, undefined]);
  // la volta dopo entra direttamente
  await A.logout();
  assert.strictEqual((await A.login('zeta.rossi@b.it', 'zzzzzz12')).name, 'Zeta');
});
t('accesso con email senza profilo: troppo giovane al completamento → rifiutato, niente profilo', async () => {
  const c = ctx({ users: ORPHAN });
  const A = make();
  await A.login('zeta.rossi@b.it', 'zzzzzz12');
  const young = new Date().getFullYear() - 10;
  await assert.rejects(A.completeSocial({ name: 'Zeta', about: { ...ABOUT, birth: young, birthDate: young + '-01-01' } }), e => e.code === 'too-young');
  assert.strictEqual(c.fs('users/zeta.rossi@b.it'), undefined, 'profilo creato a meno di 14 anni');
  assert.strictEqual(A.current(), null);
});
t('accesso con email senza profilo: Annulla esce da Authentication; riaprendo l\'app con la sessione si esce', async () => {
  const c = ctx({ users: ORPHAN });
  let A = make();
  await A.login('zeta.rossi@b.it', 'zzzzzz12');
  await A.cancelSocial();
  assert.strictEqual(c.auth().current, null, 'Annulla non esce');
  await assert.rejects(A.completeSocial({ name: 'Zeta', about: ABOUT }), e => e.code === 'not-found');
  // l'app chiusa con la sessione aperta e senza profilo: alla riapertura niente profilo minimo, si esce
  await A.login('zeta.rossi@b.it', 'zzzzzz12');
  A = make();
  assert.strictEqual(await A.start(), null);
  assert.strictEqual(c.fs('users/zeta.rossi@b.it'), undefined, 'profilo minimo creato alla riapertura');
  assert.strictEqual(c.auth().current, null);
});
t('iscrizione sopra un account di Authentication senza profilo: con la sua password si crea il profilo', async () => {
  const c = ctx({ users: ORPHAN });
  const A = make();
  const u = await A.register({ name: 'Zeta', email: 'Zeta.Rossi@b.it', pw: 'zzzzzz12', pw2: 'zzzzzz12', about: ABOUT });
  assert.deepStrictEqual([u.name, u.email, u.loaded], ['Zeta', 'zeta.rossi@b.it', true]);
  const doc = c.fs('users/zeta.rossi@b.it');
  assert.deepStrictEqual([doc.name, doc.uid, doc.about.birthDate], ['Zeta', 'uid-z', '2000-05-04']);
  assert.strictEqual(c.auth().users['zeta.rossi@b.it'].uid, 'uid-z', 'account di Authentication sostituito');
  assert.strictEqual(A.current().email, 'zeta.rossi@b.it');
});
t('iscrizione sopra un account senza profilo: password diversa → "Email già registrata", niente toccato', async () => {
  const c = ctx({ users: ORPHAN });
  const A = make();
  await assert.rejects(A.register({ name: 'Zeta', email: 'zeta.rossi@b.it', pw: 'altra1234', pw2: 'altra1234', about: ABOUT }), e => e.code === 'exists' && messageOf(e) === MESSAGES.exists);
  assert.strictEqual(c.fs('users/zeta.rossi@b.it'), undefined);
  assert.deepStrictEqual([c.auth().users['zeta.rossi@b.it'].pw, c.auth().current], ['zzzzzz12', null]);
});
t('iscrizione sopra un account senza profilo: profilo non salvato → si esce ma l\'account di prima resta', async () => {
  const c = ctx({ users: ORPHAN });
  c.fake.failWrites = true;
  const A = make();
  await assert.rejects(A.register({ name: 'Zeta', email: 'zeta.rossi@b.it', pw: 'zzzzzz12', pw2: 'zzzzzz12', about: ABOUT }), e => e.code === 'offline');
  assert.ok(c.auth().users['zeta.rossi@b.it'], 'account di Authentication che c\'era già cancellato');
  assert.strictEqual(c.auth().current, null, 'resta dentro senza profilo');
  assert.strictEqual(A.current(), null);
});
t('profilo letto ma admins/<email> no: il Pannello Admin arriva al retry', async () => {
  ctx();
  let failAdmin = true;
  const A = make({ dbGet: (col, id) => (col === 'admins' && failAdmin ? Promise.reject(Object.assign(new Error('rete'), { code: 'unavailable' })) : F.dbGet(col, id)) });
  await A.login('a@b.it', 'x');
  assert.strictEqual(A.current().name, 'Tester');
  assert.strictEqual(A.isAdmin(), false);
  failAdmin = false;
  await A.retry();
  assert.strictEqual(A.isAdmin(), true);
});

t('"Su di te" dopo l\'iscrizione: un anno di nascita sotto i 14 anni si rifiuta (minore 5 della revisione)', async () => {
  const c = ctx();
  const A = make();
  await A.login('a@b.it', 'x');
  await assert.rejects(A.updateAbout({ birth: new Date().getFullYear() - 10, follow: 1, fan: 'vivo' }), e => e.code === 'too-young');
  assert.deepStrictEqual(c.fs('users/a@b.it').about, { birth: null, follow: 2, fan: 'vivo' });
});
// 11/10: sul telefono di Edoardo l'accesso diceva sempre "Errore di connessione" con la rete che funzionava. Gli errori
// che non conosciamo diventano "offline": ora il messaggio dice anche il codice vero, per capire cosa succede.
t('errore di Authentication che non conosciamo: "Errore di connessione" con il codice vero', async () => {
  ctx();
  const fail = code => make({ getAuth: async () => ({ signInWithEmailAndPassword: () => Promise.reject(Object.assign(new Error('x'), { code })) }) });
  let e1, e2;
  try { await fail('auth/requests-from-referer-https://localhost-are-blocked.').login('v@b.it', 'x'); } catch (e) { e1 = e; }
  try { await fail('auth/internal-error').login('v@b.it', 'x'); } catch (e) { e2 = e; }
  assert.strictEqual(e1 && e1.code, 'offline');
  assert.strictEqual(messageOf(e1), 'Errore di connessione, riprova tra poco (auth/requests-from-referer-https://localhost-are-blocked.)');
  assert.strictEqual(messageOf(e2), 'Errore di connessione, riprova tra poco (auth/internal-error)');
  assert.strictEqual(messageOf({ code: 'offline' }), 'Errore di connessione, riprova tra poco');   // senza codice come prima
});

t('account disattivato su Firebase: lo dice (non "Errore di connessione")', async () => {
  ctx();
  const A = make({ getAuth: async () => ({ signInWithEmailAndPassword: () => Promise.reject(Object.assign(new Error('x'), { code: 'auth/user-disabled' })) }) });
  await assert.rejects(A.login('a@b.it', 'x'), e => e.code === 'disabled' && e.message === MESSAGES.disabled);
  assert.ok(/disattivato/.test(MESSAGES.disabled));
});
t('profilo: nome e "Su di te" si modificano; account vecchio senza "Su di te" ha about vuoto', async () => {
  const c = ctx({ docs: { 'users/v@b.it': { email: 'v@b.it', name: 'Edo', pw: 'segreta' } } });
  const A = make();
  const u = await A.login('v@b.it', 'segreta');
  assert.deepStrictEqual(u.about, { birth: null, follow: null, fan: null });
  await A.updateName('  Edoardo ');
  await A.updateAbout({ birth: 1999, follow: 4, fan: 'vroom' });
  const doc = c.fs('users/v@b.it');
  assert.strictEqual(doc.name, 'Edoardo');
  assert.strictEqual(doc.nick, undefined);   // 31/10: niente nick doppio, basta name
  assert.deepStrictEqual(doc.about, { birth: 1999, follow: 4, fan: 'vroom' });
  assert.strictEqual(A.current().name, 'Edoardo');
  assert.deepStrictEqual(A.current().about, { birth: 1999, follow: 4, fan: 'vroom' });
  assert.ok(/^u[0-9a-f]{16}$/.test(A.current().aid));
});
// Tappa 3 (G16): gli anni da tifoso esatti (years) si salvano accanto alla fascia di oggi (follow, che l'app di oggi legge).
t('"Su di te": gli anni da tifoso esatti (years) restano accanto alla fascia di oggi', async () => {
  const c = ctx({ docs: { 'users/v@b.it': { email: 'v@b.it', name: 'Edo', pw: 'segreta' } } });
  const A = make();
  await A.login('v@b.it', 'segreta');
  await A.updateAbout({ birth: 2001, follow: 3, fan: 'vivo', years: 8 });
  assert.deepStrictEqual(c.fs('users/v@b.it').about, { birth: 2001, follow: 3, fan: 'vivo', years: 8 });
  await A.updateAbout({ birth: 2001, follow: 4, fan: 'vivo', years: '250' });
  assert.strictEqual(c.fs('users/v@b.it').about.years, 99, 'più di 99 anni non vale');
  await A.updateAbout({ birth: 2001, follow: 1, fan: 'vivo', years: 'tanti' });
  assert.deepStrictEqual(c.fs('users/v@b.it').about, { birth: 2001, follow: 1, fan: 'vivo', years: null }, 'senza un numero years è null (con merge non resta quello di prima)');
  await A.updateAbout({ birth: 2001, follow: 2, fan: 'vivo' });
  assert.deepStrictEqual(A.current().about, { birth: 2001, follow: 2, fan: 'vivo' }, 'chi non manda years (l\'app di oggi) non lo tocca');
});

// 13/11 (tester: "accesso lento, si blocca"): dopo Authentication c'erano tre letture una dopo l'altra (profilo, admin,
// poi di nuovo il profilo per i dati personali). Ora profilo e admin partono insieme e il profilo si legge una volta.
// spy: dbGet finto che segna le letture e risponde solo quando lo dice la prova (release).
function spyGet() {
  const calls = [], waiting = [];
  const dbGet = (col, id) => new Promise((res, rej) => { calls.push(col + '/' + id); waiting.push(() => F.dbGet(col, id).then(res, rej)); });
  return { calls, dbGet, release: () => { waiting.splice(0).forEach(go => go()); } };
}
const tick = () => new Promise(r => setTimeout(r, 0));

t('13/11 accesso svelto: profilo e admin si leggono insieme (non uno dopo l\'altro)', async () => {
  ctx({ docs: { 'users/q@b.it': { email: 'q@b.it', name: 'Qui', about: {}, app2: { saved: ['n1'] } }, 'admins/q@b.it': { on: true } }, users: { 'q@b.it': { pw: 'abcdef12', uid: 'uid-q' } } });
  const spy = spyGet();
  const A = make({ dbGet: spy.dbGet });
  const done = A.login('q@b.it', 'abcdef12');
  for (let i = 0; i < 20 && spy.calls.length < 2; i++) await tick();
  assert.deepStrictEqual(spy.calls.slice().sort(), ['admins/q@b.it', 'users/q@b.it'], 'le due letture partono prima che una risponda');
  spy.release();
  const u = await done;
  assert.strictEqual(u.name, 'Qui');
  assert.strictEqual(A.isAdmin(), true);
  assert.deepStrictEqual(u.app2, { saved: ['n1'] }, 'i dati personali arrivano già col profilo');
  assert.strictEqual(spy.calls.length, 2, 'due letture in tutto');
});

t('13/11 iscrizione svelta: il profilo appena scritto non si rilegge', async () => {
  const c = ctx();
  const calls = [];
  const A = make({ dbGet: (col, id) => { calls.push(col + '/' + id); return F.dbGet(col, id); } });
  const u = await A.register({ name: 'Fabio', email: 'f@b.it', pw: 'abcdef12', pw2: 'abcdef12', about: { birth: 1990, birthDate: '1990-05-01', follow: 1, fan: 'vivo' } });
  assert.strictEqual(u.name, 'Fabio');
  assert.strictEqual(u.loaded, true);
  assert.strictEqual(c.fs('users/f@b.it').name, 'Fabio');
  assert.deepStrictEqual(u.about.birthDate, '1990-05-01');
  assert.strictEqual(calls.filter(x => x === 'users/f@b.it').length, 1, 'users/<email> letto una volta sola (per vedere se c\'era già): ' + calls.join(', '));
  assert.strictEqual(calls.filter(x => x === 'admins/f@b.it').length, 1);
});

t('13/11 accesso svelto: senza rete sul profilo resta loaded false e non admin, anche se admins risponde', async () => {
  ctx({ docs: { 'users/q@b.it': { email: 'q@b.it', name: 'Qui', about: {}, app2: {} }, 'admins/q@b.it': { on: true } }, users: { 'q@b.it': { pw: 'abcdef12', uid: 'uid-q' } } });
  const A = make({ dbGet: (col, id) => (col === 'users' ? Promise.reject(Object.assign(new Error('unavailable'), { code: 'unavailable' })) : F.dbGet(col, id)) });
  const u = await A.login('q@b.it', 'abcdef12');
  assert.strictEqual(u.loaded, false);
  assert.strictEqual(u.name, '');
  assert.strictEqual(A.isAdmin(), false);
});

// 14/11 (avvio lento): a ogni avvio, con la sessione salvata, l'app aspettava il profilo da Firestore prima di togliere
// lo splash. Ora il profilo dell'ultima volta resta sul telefono (nome, "su di te", Premium di una volta; mai i dati
// personali): start() risponde subito con quello (loaded: false, quick: true) e il profilo vero arriva appena Firestore
// risponde. Senza profilo sul telefono (o di un altro account) si aspetta come prima.
const QDOCS = { 'users/q@b.it': { email: 'q@b.it', name: 'Qui', about: { fan: 'vivo' }, app2: { saved: ['n1'] } }, 'admins/q@b.it': { on: true } };
const QUSERS = { 'q@b.it': { pw: 'abcdef12', uid: 'uid-q' } };
async function loggedOnce() { ctx({ docs: QDOCS, users: QUSERS }); await make().login('q@b.it', 'abcdef12'); }

t('14/11 avvio svelto: sessione salvata e profilo dell\'ultima volta → start() risponde senza aspettare Firestore, poi arriva quello vero', async () => {
  await loggedOnce();
  const spy = spyGet(), seen = [];
  const A = make({ dbGet: spy.dbGet });
  A.onChange(u => seen.push(u ? [u.name, u.loaded] : null));
  const u = await A.start();                                   // Firestore non ha ancora risposto (spy trattiene le letture)
  assert.strictEqual(u.email, 'q@b.it');
  assert.strictEqual(u.name, 'Qui', 'il nome dell\'ultima volta');
  assert.strictEqual(u.loaded, false, 'profilo non ancora confermato: nome e "su di te" non si cambiano');
  assert.strictEqual(u.quick, true);
  assert.deepStrictEqual(u.app2, {}, 'i dati personali non stanno nella copia');
  assert.strictEqual(A.isAdmin(), false, 'admin solo quando Firestore lo dice');
  spy.release();
  for (let i = 0; i < 30 && !(A.current() && A.current().loaded); i++) await tick();
  assert.strictEqual(A.current().loaded, true);
  assert.deepStrictEqual(A.current().app2, { saved: ['n1'] });
  assert.strictEqual(A.isAdmin(), true);
  assert.deepStrictEqual(seen, [['Qui', false], ['Qui', true]], 'due avvisi: subito, poi col profilo vero');
  assert.strictEqual(spy.calls.filter(x => x === 'users/q@b.it').length, 1, 'profilo letto una volta: ' + spy.calls.join(', '));
});

t('14/11 avvio svelto: retry() mentre il profilo sta arrivando non fa una seconda lettura', async () => {
  await loggedOnce();
  const spy = spyGet();
  const A = make({ dbGet: spy.dbGet });
  await A.start();
  const again = A.retry();
  spy.release();
  await again;
  assert.strictEqual(A.current().loaded, true);
  assert.strictEqual(spy.calls.filter(x => x === 'users/q@b.it').length, 1, spy.calls.join(', '));
});

t('14/11 avvio svelto: senza profilo sul telefono (o di un altro account) si aspetta Firestore come prima', async () => {
  await loggedOnce();
  window.localStorage.removeItem('bt_bt-last-profile');
  let spy = spyGet(), A = make({ dbGet: spy.dbGet }), done = false;
  let st = A.start().then(u => { done = true; return u; });
  for (let i = 0; i < 10; i++) await tick();
  assert.strictEqual(done, false, 'niente copia: start() aspetta');
  spy.release();
  assert.strictEqual((await st).loaded, true);
  // copia di un altro account
  window.localStorage.setItem('bt_bt-last-profile', JSON.stringify({ email: 'altro@b.it', name: 'Altro', about: {}, isPremium: true }));
  spy = spyGet(); A = make({ dbGet: spy.dbGet }); done = false;
  st = A.start().then(u => { done = true; return u; });
  for (let i = 0; i < 10; i++) await tick();
  assert.strictEqual(done, false, 'la copia è di un altro: non si usa');
  spy.release();
  assert.strictEqual((await st).name, 'Qui');
});

t('14/11 avvio svelto: Esci dimentica il profilo sul telefono', async () => {
  await loggedOnce();
  assert.ok(JSON.parse(window.localStorage.getItem('bt_bt-last-profile')).name === 'Qui');
  const A = make(); await A.start(); await A.logout();
  assert.strictEqual(window.localStorage.getItem('bt_bt-last-profile'), null);
});

t('30/11 sito non autorizzato su Firebase: messaggio giusto, non "non attivo"', async () => {
  ctx();
  const social = { available: () => true, signIn: async () => { throw { code: 'auth/unauthorized-domain' }; }, signOut: async () => {} };
  const A = make({ social });
  let err = null;
  try { await A.loginWith('google.com'); } catch (e) { err = e; }
  assert.ok(err, 'deve fallire');
  assert.strictEqual(messageOf(err), MESSAGES['social-domain']);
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
