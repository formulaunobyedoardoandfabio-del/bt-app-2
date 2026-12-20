// 30/11 (Edoardo: "metti la possibilità di accedere con Google, con GitHub"). Accesso con Google e GitHub
// (src/services/oauth-login.js + account.js) col Firebase finto: prima volta col profilo da completare (nome e data
// di nascita), account già esistente con la stessa email, GitHub senza email, annullato, iscrizione lasciata a metà,
// eliminazione dell'account confermata con Google, plugin nativo dell'APK.
// Uso: node test/unit/oauth-login.test.js [filtro]
const assert = require('assert');
const { setupWindow } = require('./node-window');
const F = require('../../src/services/firebase');
const { createAccount } = require('../../src/services/account');
const { createOAuth } = require('../../src/services/oauth-login');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
function ctx({ docs = {}, users } = {}) {
  const { firebase } = setupWindow({ seed: { addDocs: docs, ...(users ? { users } : {}) } });
  window.__btSocialNext = {};
  return { firebase, fs: p => firebase.__fake.doc(p), auth: () => firebase.__fake.authState() };
}
const make = (o = {}) => createAccount({ ...F, social: createOAuth(), ...o });
const ABOUT = { birth: 2000, follow: 3, fan: 'vivo', years: 6, birthDate: '2000-05-04' };

t('Google, prima volta: chiede nome e data di nascita, poi crea il profilo users/<email>', async () => {
  const c = ctx();
  window.__btSocialNext = { 'google.com': { email: 'Gio@Gmail.com', name: 'Gio Rossi' } };
  const A = make();
  await A.start();
  const r = await A.loginWith('google.com');
  assert.deepStrictEqual([r.needProfile, r.email, r.name], [true, 'gio@gmail.com', 'Gio Rossi']);
  assert.strictEqual(A.current(), null, 'non è ancora dentro');
  assert.strictEqual(c.fs('users/gio@gmail.com'), undefined);
  await assert.rejects(A.completeSocial({ name: 'Gio', about: { ...ABOUT, birthDate: null, birth: null } }), e => e.code === 'need-birth');
  await assert.rejects(A.completeSocial({ name: 'Gio', about: { ...ABOUT, birthDate: '2020-01-01', birth: 2020 } }), e => e.code === 'too-young');
  const done = await A.completeSocial({ name: 'Gio', about: ABOUT });
  assert.strictEqual(done.created, true);
  assert.strictEqual(A.current().name, 'Gio');
  const doc = c.fs('users/gio@gmail.com');
  assert.deepStrictEqual([doc.name, doc.via, doc.about.birthDate, doc.pw], ['Gio', 'google.com', '2000-05-04', undefined]);
});

t('Google con la stessa email di un account esistente: entra nel suo profilo (niente profilo nuovo)', async () => {
  const c = ctx({ docs: { 'users/a@b.it': { email: 'a@b.it', name: 'Edo', app2: { trophies: { casco: 1 } } } }, users: { 'a@b.it': { pw: 'segreta123', uid: 'u-a' } } });
  window.__btSocialNext = { 'google.com': { email: 'a@b.it', name: 'Edoardo B' } };
  const A = make(); await A.start();
  const r = await A.loginWith('google.com');
  assert.strictEqual(r.created, false);
  assert.strictEqual(A.current().name, 'Edo');
  assert.ok(c.fs('users/a@b.it').app2.trophies.casco, 'dati di prima');
  // (Firebase vero: se l'email dell'account con password non era verificata, Google toglie la password; con
  // "Password dimenticata?" se ne sceglie una nuova. Il profilo e i dati restano comunque.)
});

t('GitHub con la stessa email di un account con password: messaggio chiaro, non entra', async () => {
  ctx({ docs: { 'users/a@b.it': { email: 'a@b.it', name: 'Edo' } }, users: { 'a@b.it': { pw: 'segreta123', uid: 'u-a' } } });
  window.__btSocialNext = { 'github.com': { email: 'a@b.it', name: 'edo' } };
  const A = make(); await A.start();
  await assert.rejects(A.loginWith('github.com'), e => e.code === 'social-exists');
  assert.strictEqual(A.current(), null);
});

t('GitHub senza email: social-no-email e si esce; annullato: cancelled', async () => {
  const c = ctx();
  window.__btSocialNext = { 'github.com': { email: '', name: 'anon' } };
  const A = make(); await A.start();
  await assert.rejects(A.loginWith('github.com'), e => e.code === 'social-no-email');
  assert.strictEqual(c.auth().current, null, 'resta fuori');
  window.__btSocialNext = { 'google.com': { cancel: true } };
  await assert.rejects(A.loginWith('google.com'), e => e.code === 'cancelled');
});

t('iscrizione con Google lasciata a metà: alla riapertura niente profilo minimo, si esce', async () => {
  const c = ctx();
  window.__btSocialNext = { 'google.com': { email: 'meta@gmail.com', name: 'Meta' } };
  let A = make(); await A.start();
  await A.loginWith('google.com');
  assert.ok(c.auth().current, 'sessione aperta in Authentication');
  // l'app si chiude qui; alla riapertura
  A = make();
  const u = await A.start();
  assert.strictEqual(u, null);
  assert.strictEqual(c.fs('users/meta@gmail.com'), undefined, 'nessun profilo senza data di nascita');
  assert.strictEqual(c.auth().current, null);
});

t('Annulla sul completamento: esce da Authentication', async () => {
  const c = ctx();
  window.__btSocialNext = { 'google.com': { email: 'x@gmail.com', name: 'X' } };
  const A = make(); await A.start();
  await A.loginWith('google.com');
  await A.cancelSocial();
  assert.strictEqual(c.auth().current, null);
  await assert.rejects(A.completeSocial({ name: 'X', about: ABOUT }), e => e.code === 'not-found');
});

t('eliminare un account Google: si conferma con Google (niente password), profilo e account via', async () => {
  const c = ctx();
  window.__btSocialNext = { 'google.com': { email: 'del@gmail.com', name: 'Del' } };
  const A = make(); await A.start();
  await A.loginWith('google.com');
  await A.completeSocial({ name: 'Del', about: ABOUT });
  assert.strictEqual(await A.signInMethod(), 'google.com');
  await A.deleteAccount();
  assert.strictEqual(c.fs('users/del@gmail.com'), undefined);
  assert.strictEqual(c.auth().users['del@gmail.com'], undefined);
  assert.strictEqual(A.current(), null);
});

t('APK: il plugin nativo dà il gettone e si entra con signInWithCredential; Esci esce anche dal plugin', async () => {
  const c = ctx();
  const calls = [];
  const plugin = {
    signInWithGoogle: async () => { calls.push('google'); return { credential: { idToken: 'fake:nat@gmail.com:Nat', accessToken: 'at' } }; },
    signInWithGithub: async o => { calls.push('github:' + (o && o.scopes || []).join(',')); return { credential: { accessToken: 'fake:gh@x.it:Gh' } }; },
    signOut: async () => { calls.push('signOut'); },
  };
  const A = make({ social: createOAuth({ plugin: () => plugin }) }); await A.start();
  const r = await A.loginWith('google.com');
  assert.strictEqual(r.needProfile, true);
  await A.completeSocial({ name: 'Nat', about: ABOUT });
  assert.strictEqual(A.current().email, 'nat@gmail.com');
  await A.logout();
  assert.ok(calls.includes('signOut'), 'Esci esce anche dalla sessione nativa');
  const g = await A.loginWith('github.com');
  assert.strictEqual(g.email, 'gh@x.it');
  assert.ok(calls.includes('github:user:email'), 'chiede l\'email a GitHub');
  void c;
});

t('senza Firebase con i provider né plugin: social-off', async () => {
  ctx();
  const A = make({ social: createOAuth({ fb: () => ({ auth: {} }) }) });
  assert.strictEqual(A.socialAvailable(), false);
  await assert.rejects(A.loginWith('google.com'), e => e.code === 'social-off');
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
