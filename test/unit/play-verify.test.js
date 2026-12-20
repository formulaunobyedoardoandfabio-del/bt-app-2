// 12/12: api/play-verify.js, gli acquisti di Google Play controllati dal server, con Google (Authentication, Google Play
// Developer API) e Firestore finti: nessuna rete, nessuna chiave vera. Uso: node test/unit/play-verify.test.js [filtro]
const assert = require('assert');
const crypto = require('crypto');
const { createPlayVerify, PACKAGE } = require('../../api/play-verify');
const { authorId } = require('../../src/services/compat');

const NOW = Date.parse('2026-12-12T10:00:00Z');
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'pagamenti@bt-app-50703.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'bt-app-50703' });
const ENV = { FIREBASE_SERVICE_ACCOUNT: SA };
const fakeRes = () => { const r = { statusCode: 0, headers: {}, body: '' }; r.setHeader = (k, v) => { r.headers[k.toLowerCase()] = v; }; r.end = s => { r.body = s || ''; }; r.json = () => JSON.parse(r.body || '{}'); return r; };
const iso = ms => new Date(ms).toISOString();
const sub = (o = {}) => ({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
  lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW + 30 * 864e5), offerDetails: { basePlanId: 'mese' } }], ...o });

// Google finto. subs / products: token → risposta di Google Play (o un numero = stato HTTP). users: account di Firestore.
// Revisione A: users = account che ci sono; userDocs = loro campi; claims = { impronta: email } (playPurchases di prima);
// onAck(S, path) = cosa succede a Google mentre si conferma (es. un'altra richiesta l'ha già confermato).
const enc = v => (typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : v === null || v === undefined ? { nullValue: null }
  : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } } : { stringValue: String(v) });
const dec = v => ('booleanValue' in v ? v.booleanValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'nullValue' in v ? null
  : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])) : v.stringValue);
function fakeGoogle({ subs = {}, products = {}, users = ['a@b.it', 'c@d.it'], userDocs = {}, claims = {}, ackFail = false, onAck = null } = {}) {
  const S = { calls: [], acks: [], patches: [], scopes: [], docs: {}, subs };
  for (const e of users) S.docs['users/' + e] = { name: e.split('@')[0], ...(userDocs[e] || {}) };
  for (const [id, email] of Object.entries(claims)) S.docs['playPurchases/' + id] = { email };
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
      if (method === 'POST') { S.acks.push({ path, auth }); if (onAck) return onAck(S, path, out); return ackFail ? out(500, {}) : out(200); }
      const m = path.match(/^([^/]+)\/purchases\/(subscriptionsv2|products\/([^/]+))\/tokens\/([^/]+)$/);
      const table = m[2] === 'subscriptionsv2' ? subs : products, r = table[decodeURIComponent(m[4])];
      if (r === undefined) return out(404, { error: { code: 404 } });
      return typeof r === 'number' ? out(r, { error: { code: r } }) : out(200, r);
    }
    if (url.startsWith('https://firestore.googleapis.com/')) {   // revisione A: Firestore finto con documenti veri
      const u = new URL(url), rest = decodeURIComponent(u.pathname.split('/documents')[1] || '');
      const fieldsOf = b => Object.fromEntries(Object.entries(JSON.parse(b).fields || {}).map(([k, v]) => [k, dec(v)]));
      if (rest === ':runQuery') {
        const q = JSON.parse(opt.body).structuredQuery, col = q.from[0].collectionId, f = q.where.fieldFilter, want = dec(f.value);
        return out(200, Object.entries(S.docs).filter(([p, d]) => p.startsWith(col + '/') && d[f.field.fieldPath] === want)
          .map(([p, d]) => ({ document: { name: 'projects/x/databases/(default)/documents/' + p, fields: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, enc(v)])) } })));
      }
      if (method === 'POST') {   // createDoc
        const path = rest.slice(1) + '/' + u.searchParams.get('documentId');
        if (S.docs[path]) return out(409, {});
        S.docs[path] = fieldsOf(opt.body);
        return out(200, {});
      }
      const path = rest.slice(1);
      if (method === 'GET') return S.docs[path] ? out(200, { fields: Object.fromEntries(Object.entries(S.docs[path]).map(([k, v]) => [k, enc(v)])) }) : out(404, {});
      if (method === 'PATCH') {
        const mask = u.searchParams.getAll('updateMask.fieldPaths');
        if (!mask.length) { S.docs[path] = fieldsOf(opt.body); return out(200, {}); }   // putDoc: riscrive tutto
        if (!S.docs[path]) return out(404, {});
        const f = fieldsOf(opt.body);
        S.docs[path] = { ...S.docs[path], ...Object.fromEntries(mask.map(k => [k, f[k]])) };
        if (path.startsWith('users/')) S.patches.push({ who: path.slice(6), mask: mask.slice().sort(), fields: f });
        return out(200, {});
      }
    }
    return out(500, {});
  };
  S.user = email => S.docs['users/' + email];
  S.claim = tok => S.docs['playPurchases/' + keyOf(tok)];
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
  const ackAt = G.calls.findIndex(c => c.method === 'POST' && c.url.includes(':acknowledge')), patchAt = G.calls.findIndex(c => c.method === 'PATCH' && c.url.includes('/users/'));
  assert.ok(ackAt >= 0 && patchAt > ackAt, 'prima la conferma a Google, poi il Premium');
  const userAt = G.calls.findIndex(c => c.method === 'GET' && c.url.includes('/documents/users/'));
  assert.ok(userAt >= 0 && userAt < ackAt, 'prima si guarda che l\'account ci sia, poi si conferma');
  assert.strictEqual(G.patches.length, 1);
  const p = G.patches[0];
  assert.strictEqual(p.who, 'a@b.it', 'l\'account del gettone, mai uno scelto dal telefono');
  assert.deepStrictEqual(p.mask, ['isPremium', 'plan', 'play', 'premiumSource', 'premiumUntil']);
  const usr = G.user('a@b.it');
  assert.deepStrictEqual([usr.isPremium, usr.plan, usr.premiumSource, usr.premiumUntil], [true, 'mese', 'play', until]);
  assert.deepStrictEqual(usr.play, { status: 'active', until, plan: 'mese', productId: 'premium_stagione', key: keyOf('tok-sub-1'), checkedAt: NOW });
  const c = G.claim('tok-sub-1');
  assert.strictEqual(c.email, 'a@b.it', 'acquisto legato a questo account');
  assert.deepStrictEqual([c.productId, c.token, c.status, c.until], ['premium_stagione', 'tok-sub-1', 'active', until], 'stato e token salvati (solo server) per ricontrollarlo');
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
  // revisione A: scaduto o sospeso riscrive il campo play (inattivo) e i campi ricalcolati: mai Premium
  assert.ok(G.patches.every(p => p.fields.isPremium === false), 'niente Premium');
  assert.strictEqual(G.user('a@b.it').isPremium, false);
  assert.strictEqual(G.user('a@b.it').play.status, 'inactive');
  assert.ok(!G.claim('tok-attesa') && !G.claim('tok-altro'), 'in attesa o prodotto sbagliato: niente salvato');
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
  // revisione A: l'account si guarda PRIMA della conferma: senza account niente conferma a Google e niente salvato
  assert.strictEqual(G.acks.length, 0, 'non confermato');
  assert.ok(!G.calls.some(c => c.url.includes('androidpublisher')), 'Google Play nemmeno chiamato');
  assert.ok(!G.claim('tok-sub-1'));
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

// ── Revisione A ──
const A = { idToken: 'idtok-account-a-0123456789', productId: 'premium_stagione' };
const D = 864e5;

t('periodo di tolleranza (IN_GRACE_PERIOD, Google riprova il pagamento): vale come attivo', async () => {
  const G = fakeGoogle({ subs: { 'tok-grazia': sub({ subscriptionState: 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW + 3 * D), offerDetails: { basePlanId: 'mese' } }] }) } });
  const res = await post(G.handler(), { ...A, purchaseToken: 'tok-grazia' });
  assert.deepStrictEqual(res.json(), { ok: true, premium: true, until: NOW + 3 * D, plan: 'mese' });
  assert.strictEqual(G.user('a@b.it').isPremium, true);
});

t('acquisto tornato scaduto, sospeso o rimborsato: isPremium false (Google Play era l\'unica fonte)', async () => {
  const G = fakeGoogle({ subs: { 'tok-1': sub() } }), h = G.handler();
  assert.strictEqual((await post(h, { ...A, purchaseToken: 'tok-1' })).json().premium, true);
  assert.strictEqual(G.user('a@b.it').isPremium, true);
  for (const st of ['SUBSCRIPTION_STATE_EXPIRED', 'SUBSCRIPTION_STATE_ON_HOLD', 'SUBSCRIPTION_STATE_PAUSED']) {
    G.subs['tok-1'] = sub({ subscriptionState: st, acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW - D) }] });
    const r = await post(h, { ...A, purchaseToken: 'tok-1' });
    assert.deepStrictEqual([r.statusCode, r.json()], [200, { ok: false, reason: 'expired' }], st);
    assert.strictEqual(G.user('a@b.it').isPremium, false, st);
    assert.strictEqual(G.user('a@b.it').play.status, 'inactive');
    assert.strictEqual(G.claim('tok-1').status, 'inactive');
  }
});

t('Google Play scaduto mentre Stripe è attivo: il Premium resta (fonte stripe)', async () => {
  const stripe = { subs: { sub_1: { status: 'active', until: NOW + 10 * D, plan: 'stagione', at: 1 } }, customerId: 'cus_1' };
  const G = fakeGoogle({ subs: { 'tok-1': sub() }, userDocs: { 'a@b.it': { stripe, isPremium: true, premiumSource: 'stripe', premiumUntil: NOW + 10 * D, plan: 'stagione' } } });
  const h = G.handler();
  assert.strictEqual((await post(h, { ...A, purchaseToken: 'tok-1' })).json().premium, true);
  assert.deepStrictEqual([G.user('a@b.it').premiumSource, G.user('a@b.it').premiumUntil], ['play', NOW + 30 * D], 'Google Play scade dopo: fonte play');
  G.subs['tok-1'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW - D) }] });
  const r = await post(h, { ...A, purchaseToken: 'tok-1' });
  assert.strictEqual(r.json().reason, 'expired');
  const u = G.user('a@b.it');
  assert.deepStrictEqual([u.isPremium, u.premiumSource, u.premiumUntil], [true, 'stripe', NOW + 10 * D]);
  assert.deepStrictEqual(u.stripe, stripe, 'il campo di Stripe non si tocca');
});

t('refresh (sito, senza APK): ricontrolla con Google gli acquisti salvati e riscrive i campi', async () => {
  const G = fakeGoogle({ subs: { 'tok-r': sub() } }), h = G.handler();
  await post(h, { ...A, purchaseToken: 'tok-r' });
  // rinnovato: Google dà una scadenza più lontana
  G.subs['tok-r'] = sub({ acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW + 60 * D), offerDetails: { basePlanId: 'mese' } }] });
  let r = await post(h, { idToken: A.idToken, refresh: true });
  assert.deepStrictEqual([r.statusCode, r.json()], [200, { ok: true, refreshed: 1, premium: true, until: NOW + 60 * D, plan: 'mese', source: 'play' }]);
  assert.strictEqual(G.user('a@b.it').premiumUntil, NOW + 60 * D);
  assert.ok(G.calls.filter(c => c.url.endsWith('/purchases/subscriptionsv2/tokens/tok-r')).length === 2, 'chiesto di nuovo a Google col token salvato');
  // poi scaduto
  G.subs['tok-r'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED', lineItems: [{ productId: 'premium_stagione', expiryTime: iso(NOW - D) }] });
  r = await post(h, { idToken: A.idToken, refresh: true });
  assert.strictEqual(r.json().premium, false);
  assert.strictEqual(G.user('a@b.it').isPremium, false);
  // senza gettone 401; senza acquisti nessuna scrittura
  assert.strictEqual((await post(h, { refresh: true })).statusCode, 401);
  const n = G.patches.length;
  r = await post(h, { idToken: 'idtok-account-c-0123456789', refresh: true });
  assert.deepStrictEqual(r.json(), { ok: true, refreshed: 0, premium: false, until: null, plan: null, source: null });
  assert.strictEqual(G.patches.length, n);
});

t('acquisto legato da Google a un altro account (obfuscatedExternalAccountId): 409, niente conferma né Premium', async () => {
  const other = { externalAccountIdentifiers: { obfuscatedExternalAccountId: authorId('c@d.it') } };
  const G = fakeGoogle({ subs: { 'tok-c': sub(other), 'tok-a': sub({ externalAccountIdentifiers: { obfuscatedExternalAccountId: authorId('a@b.it') } }) }, claims: { [keyOf('tok-a')]: 'c@d.it' } });
  const r = await post(G.handler(), { ...A, purchaseToken: 'tok-c' });
  assert.deepStrictEqual([r.statusCode, r.json()], [409, { ok: false, reason: 'owned' }]);
  assert.strictEqual(G.acks.length, 0); assert.strictEqual(G.patches.length, 0); assert.ok(!G.claim('tok-c'));
  // legato a questo account da Google: vale anche se un altro l'aveva mandato prima ("il primo che lo manda" solo senza legame)
  const ok = await post(G.handler(), { ...A, purchaseToken: 'tok-a' });
  assert.strictEqual(ok.json().premium, true);
  assert.strictEqual(G.claim('tok-a').email, 'a@b.it');
});

t('conferma contemporanea: Google risponde che è già confermato → va bene, Premium scritto', async () => {
  const G = fakeGoogle({ subs: { 'tok-x': sub() }, onAck: (S, path, out) => { S.subs['tok-x'] = sub({ acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' }); return out(400, { error: { code: 400, message: 'The purchase is not in a valid state to perform the desired operation.' } }); } });
  const r = await post(G.handler(), { ...A, purchaseToken: 'tok-x' });
  assert.deepStrictEqual([r.statusCode, r.json().premium], [200, true]);
  assert.strictEqual(G.user('a@b.it').isPremium, true);
  const G2 = fakeGoogle({ subs: { 'tok-y': sub() }, onAck: (S, path, out) => out(400, { error: { message: 'Purchase already acknowledged' } }) });
  assert.strictEqual((await post(G2.handler(), { ...A, purchaseToken: 'tok-y' })).json().premium, true, 'risposta "already acknowledged"');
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
