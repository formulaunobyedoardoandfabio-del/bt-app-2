// 25/11 (Edoardo: codice promo 123456 "solo per i nuovi account, una volta sola su quel dispositivo"; "Mantieni il
// mio F1 Pass" che tiene dentro dopo aver disinstallato l'app). Server (api/f1pass.js, api/promo.js) con un Google
// finto in memoria, logica dei codici aperti, servizio dell'app e accesso all'avvio.
// Uso: node test/unit/f1pass-promo.test.js
const assert = require('assert');
const crypto = require('crypto');
const { createF1Pass } = require('../../api/f1pass');
const { createPromo } = require('../../api/promo');
const { createGoogle } = require('../../api/_lib/pay');
const PR = require('../../src/logic/promo');
const { createPass } = require('../../src/services/f1pass');
const { createAccount } = require('../../src/services/account');

let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); } };
const DAY = 86400000, NOW = Date.UTC(2026, 10, 25, 12);
const DEV = 'a1b2c3d4e5f60718', DEV2 = 'ffeeddccbbaa0099';

function fakeGoogle({ users = {}, promo = null } = {}) {
  const db = { f1pass: {}, promouse: {}, promodev: {}, shared: promo ? { 'bt-promo': promo } : {} };
  const tokens = {};
  for (const [uid, u] of Object.entries(users)) tokens['tok-' + uid + '-0123456789abcdef'] = uid;
  return {
    db,
    secretHash: (k, v) => crypto.createHash('sha256').update('pepe:' + k + ':' + v).digest('hex'),
    getDoc: async (c, id) => (db[c] && db[c][id] ? { ...db[c][id] } : null),
    putDoc: async (c, id, d) => { db[c][id] = { ...d }; return true; },
    createDoc: async (c, id, d) => { if (db[c][id]) return false; db[c][id] = { ...d }; return true; },
    delDoc: async (c, id) => { delete db[c][id]; return true; },
    userOfToken: async tok => { const uid = tokens[tok]; return uid ? { uid, ...users[uid] } : null; },
    userOfUid: async uid => (users[uid] ? { uid, ...users[uid] } : null),
    customToken: uid => 'custom-' + uid,
  };
}
function call(handler, body) {
  return new Promise(resolve => {
    const req = { method: 'POST', body };
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { resolve({ status: this.statusCode, body: s ? JSON.parse(s) : null }); } };
    handler(req, res);
  });
}
const tokOf = uid => 'tok-' + uid + '-0123456789abcdef';

(async () => {
  // ── F1 Pass sul server ──
  await t('F1 Pass: salva col gettone, poi dal solo ID del telefono si rientra; l\'ID non è salvato in chiaro', async () => {
    const G = fakeGoogle({ users: { u1: { email: 'a@b.it', created: NOW - DAY } } });
    const h = createF1Pass({ google: G, now: () => NOW });
    assert.deepStrictEqual((await call(h, { action: 'save', idToken: tokOf('u1'), device: DEV })).body, { ok: true });
    assert(!JSON.stringify(G.db.f1pass).includes(DEV), 'ID in chiaro');
    assert.deepStrictEqual((await call(h, { action: 'login', device: DEV.toUpperCase() })).body, { ok: true, token: 'custom-u1' });
    assert.deepStrictEqual((await call(h, { action: 'login', device: DEV2 })).body, { ok: false, reason: 'none' });
  });
  await t('F1 Pass: senza accesso vero non si salva; "Esci" toglie il legame; account eliminato non rientra', async () => {
    const G = fakeGoogle({ users: { u1: { email: 'a@b.it', created: 1 } } });
    const h = createF1Pass({ google: G, now: () => NOW });
    assert.strictEqual((await call(h, { action: 'save', idToken: 'falso-0123456789abcdefgh', device: DEV })).status, 401);
    await call(h, { action: 'save', idToken: tokOf('u1'), device: DEV });
    await call(h, { action: 'drop', device: DEV });
    assert.strictEqual((await call(h, { action: 'login', device: DEV })).body.reason, 'none');
    await call(h, { action: 'save', idToken: tokOf('u1'), device: DEV });
    delete G.userOfUid; G.userOfUid = async () => null;   // account eliminato
    assert.strictEqual((await call(h, { action: 'login', device: DEV })).body.reason, 'none');
    assert.strictEqual(Object.keys(G.db.f1pass).length, 0);
  });
  await t('F1 Pass: ID del telefono strano rifiutato; senza account di servizio 503', async () => {
    const h = createF1Pass({ google: fakeGoogle(), now: () => NOW });
    assert.strictEqual((await call(h, { action: 'login', device: '../x' })).status, 400);
    assert.strictEqual((await call(createF1Pass({ env: {} }), { action: 'login', device: DEV })).status, 503);
  });
  await t('gettone personalizzato firmato bene (RS256, aud di Identity Toolkit, uid)', async () => {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const sa = { client_email: 'sa@p.iam.gserviceaccount.com', project_id: 'p', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
    const G = createGoogle({ env: { FIREBASE_SERVICE_ACCOUNT: JSON.stringify(sa) }, now: () => NOW });
    const [h, b, s] = G.customToken('u1').split('.');
    const body = JSON.parse(Buffer.from(b, 'base64url').toString());
    assert.strictEqual(body.uid, 'u1'); assert.strictEqual(body.iss, sa.client_email);
    assert(/identitytoolkit/.test(body.aud)); assert.strictEqual(body.exp - body.iat, 3600);
    assert(crypto.createVerify('RSA-SHA256').update(h + '.' + b).verify(publicKey, Buffer.from(s, 'base64url')));
    assert.notStrictEqual(G.secretHash('f1pass', DEV), G.secretHash('promo', DEV));
  });

  // ── Codice dei nuovi account ──
  const doc = PR.addOpenCode({ codes: [] }, { code: '123456', days: 7, fresh: 7, at: NOW });
  await t('logica: 123456 aperto vale per un account nuovo nell\'app; non sul sito, non per uno vecchio', () => {
    assert.strictEqual(PR.cleanPromo(doc).codes[0].to, 'nuovi');
    const base = { promo: doc, code: '123456', email: 'x@y.it', mine: null, now: NOW };
    const ok = PR.redeem({ ...base, created: NOW - 2 * DAY, native: true });
    assert(ok.ok && ok.open && ok.days === 7);
    assert.strictEqual(PR.redeem({ ...base, created: NOW - 2 * DAY, native: false }).why, 'app');
    assert.strictEqual(PR.redeem({ ...base, created: NOW - 30 * DAY, native: true }).why, 'vecchio');
    assert.strictEqual(PR.redeem({ ...base, created: NOW - 2 * DAY, native: true, mine: ok.mine }).why, 'usato');
    assert.throws(() => PR.addOpenCode(doc, { code: '123456', days: 7 }), /c'è già/);
  });
  await t('server: una volta per account e una per telefono; account vecchio no; codice per email no', async () => {
    const withMail = PR.addCode(doc, { code: '654321', email: 'z@z.it', days: 3, at: NOW });
    const G = fakeGoogle({ users: { u1: { created: NOW - DAY }, u2: { created: NOW - DAY }, old: { created: NOW - 60 * DAY } }, promo: withMail });
    const h = createPromo({ google: G, now: () => NOW });
    assert.deepStrictEqual((await call(h, { code: '123456', idToken: tokOf('u1'), device: DEV })).body, { ok: true, days: 7 });
    assert.strictEqual((await call(h, { code: '123456', idToken: tokOf('u1'), device: DEV2 })).body.reason, 'usato');
    assert.strictEqual((await call(h, { code: '123456', idToken: tokOf('u2'), device: DEV })).body.reason, 'dispositivo');
    assert.deepStrictEqual((await call(h, { code: '123456', idToken: tokOf('u2'), device: DEV2 })).body, { ok: true, days: 7 });
    assert.strictEqual((await call(h, { code: '123456', idToken: tokOf('old'), device: 'abcdefabcdef0001' })).body.reason, 'vecchio');
    assert.strictEqual((await call(h, { code: '654321', idToken: tokOf('old'), device: 'abcdefabcdef0001' })).body.reason, 'nessuno');
    assert.strictEqual((await call(h, { code: '123456', idToken: 'falso-0123456789abcdefgh', device: DEV })).status, 401);
  });

  // ── Lato app ──
  const fakeFetch = handlers => async (url, opt) => {
    const path = url.split('/api/')[1], r = await call(handlers[path], JSON.parse(opt.body));
    return { json: async () => r.body };
  };
  await t('servizio dell\'app: senza plugin (sito) niente; col plugin salva, rientra, toglie', async () => {
    assert.strictEqual(createPass().available(), false);
    const G = fakeGoogle({ users: { u1: { created: NOW } } });
    const P = createPass({ plugin: () => ({ deviceId: async () => ({ id: DEV }) }), fetchImpl: fakeFetch({ f1pass: createF1Pass({ google: G, now: () => NOW }) }) });
    assert.strictEqual(P.available(), true);
    assert.deepStrictEqual(await P.login(), { none: true });
    assert.strictEqual(await P.save(tokOf('u1')), true);
    assert.deepStrictEqual(await P.login(), { token: 'custom-u1' });
    assert.strictEqual(await P.drop(), true);
    const off = createPass({ plugin: () => ({ deviceId: async () => ({ id: DEV }) }), fetchImpl: async () => { throw new Error('rete'); } });
    assert.strictEqual(await off.login(), null);
  });

  await t('avvio dopo una reinstallazione: col F1 Pass si rientra da soli; senza, una prova sola e poi più', async () => {
    const store = {};
    const local = { get: k => store[k], set: (k, v) => { store[k] = v; }, del: k => { delete store[k]; } };
    let listener = null, customs = 0;
    const user = { email: 'a@b.it', uid: 'u1' };
    const auth = {
      currentUser: null,
      onAuthStateChanged(f) { listener = f; setTimeout(() => f(null), 0); },
      async signInWithCustomToken(tok) { customs++; assert.strictEqual(tok, 'custom-u1'); this.currentUser = user; setTimeout(() => listener(user), 0); },
    };
    let answer = { token: 'custom-u1' }, logins = 0;
    const fakePass = { available: () => true, login: async () => { logins++; return answer; }, drop: async () => true, save: async () => true };
    const mk = () => createAccount({ getAuth: async () => auth, dbGet: async (c, id) => (c === 'users' && id === 'a@b.it' ? { name: 'Edo', email: 'a@b.it', uid: 'u1' } : null), dbSet: async () => {}, local, pass: fakePass });
    const A = mk();
    const u = await A.start();
    assert(u && u.email === 'a@b.it', 'non è rientrato');
    assert.strictEqual(customs, 1);
    // Telefono senza F1 Pass: una prova, poi la volta dopo niente chiamate.
    answer = { none: true }; logins = 0; auth.currentUser = null;
    await mk().start(); await mk().start();
    assert.strictEqual(logins, 1);
    assert.strictEqual(store['bt-f1pass-none'], true);
  });

  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
