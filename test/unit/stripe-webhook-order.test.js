// 12/12: api/stripe-webhook.js con avvisi doppi e in disordine. Firestore finto con updateTime (come quello vero: una
// scrittura con currentDocument.updateTime vecchio non passa). Nessuna rete, nessuna chiave vera.
// Uso: node test/unit/stripe-webhook-order.test.js [filtro]
const assert = require('assert');
const crypto = require('crypto');
const { createWebhook } = require('../../api/stripe-webhook');

const SECRET = 'whsec_prova';
const NOW = Date.parse('2026-12-12T10:00:00Z');
const sign = payload => { const t = Math.floor(NOW / 1000); return `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(t + '.' + payload, 'utf8').digest('hex')}`; };
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'pagamenti@bt-app-50703.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'bt-app-50703' });
const fakeRes = () => { const r = { statusCode: 0, headers: {}, body: '' }; r.setHeader = (k, v) => { r.headers[k.toLowerCase()] = v; }; r.end = s => { r.body = s || ''; }; r.json = () => JSON.parse(r.body || '{}'); return r; };
const EMAIL = 'edo@esempio.it';

// Firestore finto: docs[path] = { fields (valori normali), ver }. beforePatch(n): si chiama prima della n-esima scrittura
// di users/ (per far cambiare il documento "intanto", come un altro avviso arrivato insieme).
function fakeStore({ user = { name: 'Edo' }, failPatch = false, beforePatch = null } = {}) {
  const S = { docs: {}, patches: 0, calls: [] };
  let ver = 1;
  const put = (path, fields) => { S.docs[path] = { fields, ver: ++ver }; };
  if (user) put('users/' + EMAIL, { ...user });
  const enc = v => (typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : v === null ? { nullValue: null } : { stringValue: String(v) });
  const dec = v => ('booleanValue' in v ? v.booleanValue : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : v.stringValue);
  const ut = n => `2026-12-12T10:00:00.${String(n).padStart(6, '0')}Z`;
  const out = (status, j) => ({ ok: status >= 200 && status < 300, status, json: async () => j });
  S.write = (path, fields) => put(path, { ...(S.docs[path] || { fields: {} }).fields, ...fields });   // un altro avviso, scritto "intanto"
  S.fetchImpl = async (url, opt = {}) => {
    const method = opt.method || 'GET';
    S.calls.push({ url, method });
    if (url === 'https://oauth2.googleapis.com/token') return out(200, { access_token: 'tok', expires_in: 3600 });
    const u = new URL(url), rest = decodeURIComponent(u.pathname.split('/documents/')[1]);
    if (method === 'POST') {   // createDoc: <col>?documentId=<id>
      const path = rest + '/' + u.searchParams.get('documentId');
      if (S.docs[path]) return out(409, {});
      put(path, Object.fromEntries(Object.entries(JSON.parse(opt.body).fields).map(([k, v]) => [k, dec(v)])));
      return out(200, {});
    }
    if (method === 'GET') {
      const d = S.docs[rest];
      return d ? out(200, { fields: Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, enc(v)])), updateTime: ut(d.ver) }) : out(404, {});
    }
    if (method === 'PATCH') {
      S.patches++;
      if (beforePatch) beforePatch(S.patches, S);
      if (failPatch) return out(500, {});
      const d = S.docs[rest];
      if (!d) return out(404, {});
      const want = u.searchParams.get('currentDocument.updateTime');
      if (want && want !== ut(d.ver)) return out(400, { error: { status: 'FAILED_PRECONDITION' } });
      S.write(rest, Object.fromEntries(Object.entries(JSON.parse(opt.body).fields).map(([k, v]) => [k, dec(v)])));
      return out(200, {});
    }
    return out(500, {});
  };
  S.user = () => S.docs['users/' + EMAIL].fields;
  return S;
}
const hook = S => createWebhook({ fetchImpl: S.fetchImpl, env: { STRIPE_WEBHOOK_SECRET: SECRET, FIREBASE_SERVICE_ACCOUNT: SA }, now: () => NOW });
const T1 = 1790000000, T2 = T1 + 3600;   // created di Stripe (secondi)
const updated = (id, created, status = 'active', subId = 'sub_1') => ({ id, created, type: 'customer.subscription.updated', data: { object: { id: subId, status, metadata: { email: EMAIL }, items: { data: [{ current_period_end: T2 + 86400 * 30 }] } } } });
const deleted = (id, created, subId = 'sub_1') => ({ id, created, type: 'customer.subscription.deleted', data: { object: { id: subId, status: 'canceled', metadata: { email: EMAIL } } } });
const deliver = async (h, ev) => { const body = JSON.stringify(ev); const res = fakeRes(); await h({ method: 'POST', headers: { 'stripe-signature': sign(body) }, rawBody: body }, res); return res; };

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

t('stesso avviso due volte: la seconda 200 e niente scritto', async () => {
  const S = fakeStore(), h = hook(S);
  const a = await deliver(h, updated('evt_1', T1));
  assert.deepStrictEqual([a.statusCode, a.json()], [200, { ok: true, user: 'updated' }]);
  assert.strictEqual(S.patches, 1);
  assert.ok(S.docs['stripeEvents/evt_1'], 'avviso segnato come applicato (stripeEvents/<id>)');
  const b = await deliver(h, updated('evt_1', T1));
  assert.deepStrictEqual([b.statusCode, b.json()], [200, { ok: true, duplicate: true }]);
  assert.strictEqual(S.patches, 1, 'il doppione non riscrive');
});

t('in disordine: un "deleted" più vecchio arrivato dopo un "updated" più nuovo non toglie il Premium', async () => {
  const S = fakeStore(), h = hook(S);
  await deliver(h, updated('evt_new', T2, 'active'));
  assert.strictEqual(S.user().isPremium, true);
  assert.strictEqual(S.user().stripeEventAt, T2 * 1000);
  const r = await deliver(h, deleted('evt_old', T1));
  assert.deepStrictEqual([r.statusCode, r.json()], [200, { ok: true, ignored: 'old' }]);
  assert.strictEqual(S.user().isPremium, true, 'chi paga resta Premium');
  assert.strictEqual(S.user().stripeEventAt, T2 * 1000);
  assert.ok(S.docs['stripeEvents/evt_old'], 'anche l\'avviso vecchio è segnato: riprovato, resta ignorato');
  const old2 = await deliver(h, updated('evt_old2', T1, 'past_due'));
  assert.strictEqual(old2.json().ignored, 'old');
  const r3 = await deliver(h, updated('evt_old3', T1, 'unpaid'));
  assert.strictEqual(r3.json().ignored, 'old', 'nemmeno un "updated" vecchio non attivo');
  assert.strictEqual(S.user().isPremium, true);
});

t('in ordine: l\'avviso più nuovo si applica (attivo, poi disdetto) e stripeEventAt lo ricorda', async () => {
  const S = fakeStore(), h = hook(S);
  await deliver(h, updated('evt_a', T1, 'active'));
  const r = await deliver(h, deleted('evt_b', T2));
  assert.deepStrictEqual(r.json(), { ok: true, user: 'updated' });
  assert.strictEqual(S.user().isPremium, false);
  assert.strictEqual(S.user().stripeEventAt, T2 * 1000);
  assert.strictEqual(S.user().stripeSubscriptionId, 'sub_1');
});

t('un "deleted" di un altro abbonamento (non quello salvato) non toglie il Premium', async () => {
  const S = fakeStore({ user: { name: 'Edo', isPremium: true, stripeSubscriptionId: 'sub_nuovo', stripeEventAt: T1 * 1000 } }), h = hook(S);
  const r = await deliver(h, deleted('evt_x', T2, 'sub_vecchio'));
  assert.strictEqual(r.json().ignored, 'other-subscription');
  assert.strictEqual(S.user().isPremium, true);
  await deliver(h, deleted('evt_y', T2, 'sub_nuovo'));
  assert.strictEqual(S.user().isPremium, false, 'quello salvato sì');
});

t('due avvisi insieme: se intanto l\'account è cambiato si rilegge e vale l\'ordine', async () => {
  // mentre si applica il "deleted" vecchio, un "updated" più nuovo scrive prima: la scrittura col documento letto prima non
  // passa, si rilegge e il "deleted" risulta vecchio.
  const S = fakeStore({ beforePatch: (n, st) => { if (n === 1) st.write('users/' + EMAIL, { isPremium: true, stripeSubscriptionId: 'sub_1', stripeEventAt: T2 * 1000 }); } });
  const r = await deliver(hook(S), deleted('evt_lento', T1));
  assert.deepStrictEqual([r.statusCode, r.json()], [200, { ok: true, ignored: 'old' }]);
  assert.strictEqual(S.user().isPremium, true);
  const patch = S.calls.find(c => c.method === 'PATCH');
  assert.ok(/currentDocument\.updateTime=/.test(patch.url) && !/currentDocument\.exists/.test(patch.url), 'scrittura solo se il documento è quello letto: ' + patch.url);
});

t('scrittura non riuscita: 500 e avviso non segnato, così quando Stripe riprova si applica', async () => {
  const S = fakeStore({ failPatch: true });
  const r = await deliver(hook(S), updated('evt_r', T1));
  assert.strictEqual(r.statusCode, 500);
  assert.ok(!S.docs['stripeEvents/evt_r'], 'non segnato');
  const S2 = fakeStore();
  S2.docs = { ...S.docs, ['users/' + EMAIL]: S2.docs['users/' + EMAIL] };
  const again = await deliver(hook(S2), updated('evt_r', T1));
  assert.deepStrictEqual(again.json(), { ok: true, user: 'updated' });
});

t('account che non c\'è: 200 (Stripe non riprova), niente account nuovi', async () => {
  const S = fakeStore({ user: null });
  const r = await deliver(hook(S), updated('evt_m', T1));
  assert.deepStrictEqual([r.statusCode, r.json()], [200, { ok: true, user: 'missing' }]);
  assert.strictEqual(S.patches, 0);
  assert.ok(!S.docs['users/' + EMAIL]);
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
