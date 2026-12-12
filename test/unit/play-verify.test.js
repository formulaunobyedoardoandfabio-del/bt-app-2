// 12/12: api/play-verify.js, gli acquisti di Google Play controllati dal server, con Google (Authentication, Google Play
// Developer API) e Firestore finti: nessuna rete, nessuna chiave vera. Uso: node test/unit/play-verify.test.js [filtro]
const assert = require('assert');
const crypto = require('crypto');
const { createPlayVerify, PACKAGE } = require('../../api/play-verify');

const NOW = Date.parse('2026-12-12T10:00:00Z');
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'pagamenti@bt-app-50703.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'bt-app-50703' });
const ENV = { FIREBASE_SERVICE_ACCOUNT: SA };
const fakeRes = () => { const r = { statusCode: 0, headers: {}, body: '' }; r.setHeader = (k, v) => { r.headers[k.toLowerCase()] = v; }; r.end = s => { r.body = s || ''; }; r.json = () => JSON.parse(r.body || '{}'); return r; };
const iso = ms => new Date(ms).toISOString();
const sub = (o = {}) => ({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
  lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW + 30 * 864e5), offerDetails: { basePlanId: 'mese' } }], ...o });

// Google finto. subs / products: token → risposta di Google Play (o un numero = stato HTTP). users: account di Firestore.
function fakeGoogle({ subs = {}, products = {}, users = ['a@b.it', 'c@d.it'], claims = {}, ackFail = false } = {}) {
  const S = { calls: [], acks: [], patches: [], claims: { ...claims }, scopes: [] };
  const out = (status, j) => ({ ok: status >= 200 && status < 300, status, json: async () => { if (j === undefined) throw new Error('vuota'); return j; } });
  S.fetchImpl = async (url, opt = {}) => {
    const method = opt.method || 'GET', auth = opt.headers && opt.headers.Authorization;
    S.calls.push({ url, method, auth });
    if (url === 'https://oauth2.googleapis.com/token') {
      const claim = JSON.parse(Buffer.from(new URLSearchParams(opt.body).get('assertion').split('.')[1], 'base64').toString());
      S.scopes.push(claim.scope);
      return out(200, { access_token: /androidpublisher/.test(claim.scope) ? 'tok-play' : 'tok-fs', expires_in: 3600 });
    }
    if (url.includes('identitytoolkit.googleapis.com')) {
      const b = JSON.parse(opt.body);
      if (b.idToken === 'idtok-account-a-0123456789') return out(200, { users: [{ localId: 'uid-a', email: 'A@b.it' }] });
      if (b.idToken === 'idtok-account-c-0123456789') return out(200, { users: [{ localId: 'uid-c', email: 'c@d.it' }] });
      return out(400, { error: { message: 'INVALID_ID_TOKEN' } });
    }
    if (url.startsWith('https://androidpublisher.googleapis.com/')) {
      const path = url.split('/applications/')[1];
      if (method === 'POST') { S.acks.push({ path, auth }); return ackFail ? out(500, {}) : out(200); }
      const m = path.match(/^([^/]+)\/purchases\/(subscriptionsv2|products\/([^/]+))\/tokens\/([^/]+)$/);
      const table = m[2] === 'subscriptionsv2' ? subs : products, r = table[decodeURIComponent(m[4])];
      if (r === undefined) return out(404, { error: { code: 404 } });
      return typeof r === 'number' ? out(r, { error: { code: r } }) : out(200, r);
    }
    if (url.startsWith('https://firestore.googleapis.com/')) {
      const rest = url.split('/documents/')[1];
      if (rest.startsWith('playPurchases?documentId=')) {
        const id = decodeURIComponent(rest.split('=')[1]);
        if (S.claims[id]) return out(409, {});
        S.claims[id] = JSON.parse(opt.body).fields.email.stringValue;
        return out(200, {});
      }
      if (rest.startsWith('playPurchases/')) {
        const id = decodeURIComponent(rest.split('/')[1]);
        return S.claims[id] ? out(200, { fields: { email: { stringValue: S.claims[id] } } }) : out(404, {});
      }
      if (rest.startsWith('users/') && method === 'PATCH') {
        const who = decodeURIComponent(rest.slice(6).split('?')[0]);
        if (!users.includes(who)) return out(404, {});
        S.patches.push({ who, mask: new URL(url).searchParams.getAll('updateMask.fieldPaths').sort(), fields: JSON.parse(opt.body).fields });
        return out(200, {});
      }
    }
    return out(500, {});
  };
  S.handler = (env = ENV) => createPlayVerify({ fetchImpl: S.fetchImpl, env, now: () => NOW });
  return S;
}
const post = async (h, body, method = 'POST') => { const res = fakeRes(); await h({ method, body }, res); return res; };
const keyOf = tok => crypto.createHash('sha256').update(tok).digest('hex');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

t('abbonamento attivo: Google lo conferma (acknowledge) e solo dopo il Premium nell\'account dal gettone', async () => {
  const G = fakeGoogle({ subs: { 'tok-sub-1': sub() } });
  const res = await post(G.handler(), { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  const until = NOW + 30 * 864e5;
  assert.strictEqual(res.statusCode, 200, res.body);
  assert.deepStrictEqual(res.json(), { ok: true, premium: true, until, plan: 'mese' });
  assert.strictEqual(PACKAGE, 'com.bt.formula1');
  const get = G.calls.find(c => c.url.includes('androidpublisher'));
  assert.strictEqual(get.url, 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.bt.formula1/purchases/subscriptionsv2/tokens/tok-sub-1');
  assert.strictEqual(get.auth, 'Bearer tok-play', 'pass di Google col permesso androidpublisher');
  assert.ok(G.scopes.includes('https://www.googleapis.com/auth/androidpublisher'));
  assert.deepStrictEqual(G.acks.map(a => a.path), ['com.bt.formula1/purchases/subscriptions/premium_stagione/tokens/tok-sub-1:acknowledge']);
  const ackAt = G.calls.findIndex(c => c.method === 'POST' && c.url.includes(':acknowledge')), patchAt = G.calls.findIndex(c => c.method === 'PATCH');
  assert.ok(ackAt >= 0 && patchAt > ackAt, 'prima la conferma a Google, poi il Premium');
  assert.strictEqual(G.patches.length, 1);
  const p = G.patches[0];
  assert.strictEqual(p.who, 'a@b.it', 'l\'account del gettone, mai uno scelto dal telefono');
  assert.deepStrictEqual(p.mask, ['isPremium', 'plan', 'premiumSource', 'premiumUntil']);
  assert.deepStrictEqual(p.fields, { isPremium: { booleanValue: true }, plan: { stringValue: 'mese' }, premiumSource: { stringValue: 'play' }, premiumUntil: { integerValue: String(until) } });
  assert.strictEqual(G.claims[keyOf('tok-sub-1')], 'a@b.it', 'acquisto legato a questo account');
});

t('già confermato, rinnovato o disdetto ma non scaduto: Premium senza riconfermare; stessa persona di nuovo va bene', async () => {
  const G = fakeGoogle({ subs: {
    'tok-ack': sub({ acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' }),
    'tok-disdetto': sub({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW + 864e5), offerDetails: { basePlanId: 'stagione' } }] }),
  } });
  const h = G.handler();
  let res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-ack', productId: 'premium_stagione' });
  assert.strictEqual(res.json().premium, true);
  res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-ack', productId: 'premium_stagione' });
  assert.strictEqual(res.json().premium, true, 'all\'apertura lo stesso acquisto dello stesso account');
  res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-disdetto', productId: 'premium_stagione' });
  assert.deepStrictEqual(res.json(), { ok: true, premium: true, until: NOW + 864e5, plan: 'stagione' });
  assert.strictEqual(G.acks.length, 0, 'niente conferme doppie');
  assert.strictEqual(G.patches.length, 3);
});

t('scaduto, in sospeso, sconosciuto a Google, prodotto sbagliato, in attesa: niente Premium e niente conferma', async () => {
  const G = fakeGoogle({ subs: {
    'tok-scaduto': sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW - 864e5) }] }),
    'tok-disdetto-finito': sub({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW - 1000) }] }),
    'tok-sospeso': sub({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD' }),
    'tok-attesa': sub({ subscriptionState: 'SUBSCRIPTION_STATE_PENDING' }),
    'tok-altro': sub({ lineItems: [{ productId: 'premium_finto', expiryTime: iso(NOW + 864e5) }] }),
    'tok-410': 410,
  } });
  const h = G.handler();
  const ask = async tok => { const r = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: tok, productId: 'premium_stagione' }); return [r.statusCode, r.json().ok, r.json().reason]; };
  assert.deepStrictEqual(await ask('tok-scaduto'), [200, false, 'expired']);
  assert.deepStrictEqual(await ask('tok-disdetto-finito'), [200, false, 'expired']);
  assert.deepStrictEqual(await ask('tok-sospeso'), [200, false, 'expired']);
  assert.deepStrictEqual(await ask('tok-attesa'), [200, false, 'pending']);
  assert.deepStrictEqual(await ask('tok-altro'), [400, false, 'invalid']);
  assert.deepStrictEqual(await ask('tok-inventato'), [400, false, 'invalid'], 'Google risponde 404');
  assert.deepStrictEqual(await ask('tok-410'), [400, false, 'invalid']);
  assert.strictEqual(G.patches.length, 0, 'niente Premium');
  assert.strictEqual(G.acks.length, 0, 'niente conferma');
});

t('senza gettone 401 (nessuna chiamata), gettone falso 401, dati sbagliati 400, solo POST', async () => {
  const G = fakeGoogle({ subs: { 'tok-sub-1': sub() } });
  const h = G.handler();
  let res = await post(h, { purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 401); assert.strictEqual(res.json().reason, 'auth');
  assert.strictEqual(G.calls.length, 0, 'senza gettone non si chiama nessuno');
  res = await post(h, { idToken: 'tok-falso-lungo-abbastanza-per-provare', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 401);
  res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_gratis' });
  assert.strictEqual(res.statusCode, 400); assert.strictEqual(res.json().reason, 'input');
  res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'a/b', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 400);
  res = await post(h, {}, 'GET');
  assert.strictEqual(res.statusCode, 405);
  assert.strictEqual(G.patches.length, 0);
});

t('non configurato 503; account di servizio senza permessi nella Play Console 503 (play-access)', async () => {
  const G = fakeGoogle({ subs: { 'tok-401': 401, 'tok-403': 403 } });
  let res = await post(G.handler({}), { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 503); assert.strictEqual(res.json().reason, 'config');
  assert.strictEqual(G.calls.length, 0);
  res = await post(G.handler({ FIREBASE_SERVICE_ACCOUNT: 'non è JSON' }), { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 503, 'account di servizio rotto');
  for (const tok of ['tok-401', 'tok-403']) {
    res = await post(G.handler(), { idToken: 'idtok-account-a-0123456789', purchaseToken: tok, productId: 'premium_stagione' });
    assert.strictEqual(res.statusCode, 503); assert.strictEqual(res.json().reason, 'play-access');
  }
  assert.strictEqual(G.patches.length, 0);
});

t('un acquisto, un account: lo stesso token da un altro account 409, niente Premium e niente conferma', async () => {
  const G = fakeGoogle({ subs: { 'tok-sub-1': sub() }, claims: { [keyOf('tok-sub-1')]: 'c@d.it' } });
  const res = await post(G.handler(), { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 409); assert.strictEqual(res.json().reason, 'owned');
  assert.strictEqual(G.patches.length, 0); assert.strictEqual(G.acks.length, 0);
  const own = await post(G.handler(), { idToken: 'idtok-account-c-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(own.json().premium, true, 'chi l\'ha comprato sì');
});

t('conferma a Google non riuscita: 502 e niente Premium (Google rimborserebbe)', async () => {
  const G = fakeGoogle({ subs: { 'tok-sub-1': sub() }, ackFail: true });
  const res = await post(G.handler(), { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 502); assert.strictEqual(res.json().reason, 'ack');
  assert.strictEqual(G.patches.length, 0);
});

t('account che non c\'è più: 404, niente account nuovi', async () => {
  const G = fakeGoogle({ subs: { 'tok-sub-1': sub() }, users: [] });
  const res = await post(G.handler(), { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-sub-1', productId: 'premium_stagione' });
  assert.strictEqual(res.statusCode, 404); assert.strictEqual(res.json().reason, 'no-user');
});

t('caffè (purchases.products): confermato se non lo era, mai Premium; annullato o in attesa no', async () => {
  const G = fakeGoogle({ products: {
    'tok-caffe': { purchaseState: 0, acknowledgementState: 0, consumptionState: 0 },
    'tok-consumato': { purchaseState: 0, acknowledgementState: 0, consumptionState: 1 },
    'tok-annullato': { purchaseState: 1, acknowledgementState: 0, consumptionState: 0 },
    'tok-attesa-caffe': { purchaseState: 2 },
  } });
  const h = G.handler();
  let res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-caffe', productId: 'caffe' });
  assert.deepStrictEqual([res.statusCode, res.json()], [200, { ok: true, premium: false }]);
  assert.strictEqual(G.calls.find(c => c.url.includes('androidpublisher') && c.method === 'GET').url, 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.bt.formula1/purchases/products/caffe/tokens/tok-caffe');
  assert.deepStrictEqual(G.acks.map(a => a.path), ['com.bt.formula1/purchases/products/caffe/tokens/tok-caffe:acknowledge']);
  res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-consumato', productId: 'caffe' });
  assert.strictEqual(res.json().ok, true); assert.strictEqual(G.acks.length, 1, 'consumato = già confermato');
  res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-annullato', productId: 'caffe' });
  assert.deepStrictEqual(res.json(), { ok: false, reason: 'expired' });
  res = await post(h, { idToken: 'idtok-account-a-0123456789', purchaseToken: 'tok-attesa-caffe', productId: 'caffe' });
  assert.deepStrictEqual(res.json(), { ok: false, reason: 'pending' });
  assert.strictEqual(G.patches.length, 0, 'il caffè non scrive niente nell\'account');
});

(async () => {
  const filter = process.argv[2] ? new RegExp(process.argv[2], 'i') : null;
  for (const [name, fn] of tests) {
    if (filter && !filter.test(name)) continue;
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e.message).split('\n')[0].slice(0, 300)); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
