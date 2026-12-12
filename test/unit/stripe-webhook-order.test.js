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
// Revisione A: + oggetti (campi stripe e play), date (expireAt), Stripe finto (stripe: id → abbonamento di adesso, o un
// numero = stato HTTP), patch400 (Firestore risponde 400 INVALID_ARGUMENT).
function fakeStore({ user = { name: 'Edo' }, failPatch = false, beforePatch = null, stripe = {}, patch400 = false } = {}) {
  const S = { docs: {}, patches: 0, calls: [], stripe: { ...stripe } };
  let ver = 1;
  const put = (path, fields) => { S.docs[path] = { fields, ver: ++ver }; };
  if (user) put('users/' + EMAIL, { ...user });
  const enc = v => (typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : v === null ? { nullValue: null }
    : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } } : { stringValue: String(v) });
  const dec = v => ('booleanValue' in v ? v.booleanValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'nullValue' in v ? null
    : 'timestampValue' in v ? v.timestampValue : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])) : v.stringValue);
  const ut = n => `2026-12-12T10:00:00.${String(n).padStart(6, '0')}Z`;
  const out = (status, j) => ({ ok: status >= 200 && status < 300, status, json: async () => j });
  S.write = (path, fields) => put(path, { ...(S.docs[path] || { fields: {} }).fields, ...fields });   // un altro avviso, scritto "intanto"
  S.fetchImpl = async (url, opt = {}) => {
    const method = opt.method || 'GET';
    S.calls.push({ url, method, auth: opt.headers && opt.headers.Authorization });
    if (url === 'https://oauth2.googleapis.com/token') return out(200, { access_token: 'tok', expires_in: 3600 });
    if (url.startsWith('https://api.stripe.com/v1/subscriptions/')) {
      const s = S.stripe[decodeURIComponent(url.split('/').pop())];
      return s === undefined ? out(404, { error: { code: 'resource_missing' } }) : typeof s === 'number' ? out(s, {}) : out(200, s);
    }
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
      if (patch400) return out(400, { error: { status: 'INVALID_ARGUMENT' } });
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
// key: STRIPE_SECRET_KEY (con la chiave lo stato si chiede a Stripe). Gli avvisi nel log finiscono in S.logs.
const hook = (S, key = '') => createWebhook({ fetchImpl: S.fetchImpl, env: { STRIPE_WEBHOOK_SECRET: SECRET, FIREBASE_SERVICE_ACCOUNT: SA, ...(key ? { STRIPE_SECRET_KEY: key } : {}) }, now: () => NOW, log: { warn: m => (S.logs = S.logs || []).push(m) } });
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
  // revisione A: l'abbonamento vecchio si segna come disdetto in stripe.subs, ma quello salvato (account di prima della
  // revisione, solo campi piatti) resta attivo e il Premium resta.
  const S = fakeStore({ user: { name: 'Edo', isPremium: true, stripeSubscriptionId: 'sub_nuovo', stripeEventAt: T1 * 1000 } }), h = hook(S);
  const r = await deliver(h, deleted('evt_x', T2, 'sub_vecchio'));
  assert.strictEqual(r.json().user, 'updated');
  assert.strictEqual(S.user().isPremium, true);
  assert.strictEqual(S.user().stripeSubscriptionId, 'sub_nuovo', 'resta quello attivo (lo annulla api/delete-account.js)');
  assert.strictEqual(S.user().stripe.subs.sub_vecchio.status, 'canceled');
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
  // revisione A: l'avviso NON si segna, così un "Resend" da Stripe dopo che l'account c'è vale
  assert.ok(!S.docs['stripeEvents/evt_m'], 'avviso per un account che non c\'è non segnato come applicato');
  S.write('users/' + EMAIL, { name: 'Edo' });
  const again = await deliver(hook(S), updated('evt_m', T1));
  assert.deepStrictEqual(again.json(), { ok: true, user: 'updated' });
  assert.strictEqual(S.user().isPremium, true);
});

// ── Revisione A ──
const future = NOW + 20 * 864e5;
const playOn = { status: 'active', until: future, plan: 'mese', productId: 'premium_stagione', key: 'k1', checkedAt: NOW };
const stripeSubNow = (id, status, end = T2 + 86400 * 30) => ({ id, object: 'subscription', status, metadata: { email: EMAIL }, items: { data: [{ current_period_end: end, price: { id: 'price_x' } }] } });

t('Stripe e Google Play insieme: un "deleted" di Stripe non toglie il Premium di Google Play attivo', async () => {
  const S = fakeStore({ user: { name: 'Edo', play: playOn, isPremium: true, premiumSource: 'play', premiumUntil: future } }), h = hook(S);
  await deliver(h, updated('evt_s1', T1, 'active'));
  assert.strictEqual(S.user().isPremium, true);
  const r = await deliver(h, deleted('evt_s2', T2));
  assert.strictEqual(r.json().user, 'updated');
  assert.strictEqual(S.user().stripe.subs.sub_1.status, 'canceled', 'Stripe disdetto nel suo campo');
  assert.strictEqual(S.user().isPremium, true, 'Google Play attivo: Premium resta');
  assert.strictEqual(S.user().premiumSource, 'play');
  assert.strictEqual(S.user().premiumUntil, future);
  assert.deepStrictEqual(S.user().play, playOn, 'il campo di Google Play non si tocca');
});

t('due abbonamenti Stripe: il "deleted" del vecchio arrivato dopo non spegne il nuovo attivo', async () => {
  const S = fakeStore({ stripe: { sub_vecchio: stripeSubNow('sub_vecchio', 'canceled', T1 + 86400), sub_nuovo: stripeSubNow('sub_nuovo', 'active') } }), h = hook(S, 'sk_test_x');
  await deliver(h, updated('evt_n', T2, 'active', 'sub_nuovo'));
  const r = await deliver(h, deleted('evt_v', T2 + 60, 'sub_vecchio'));
  assert.strictEqual(r.json().user, 'updated');
  assert.strictEqual(S.user().isPremium, true, 'il nuovo è attivo');
  assert.strictEqual(S.user().premiumSource, 'stripe');
  assert.strictEqual(S.user().stripeSubscriptionId, 'sub_nuovo');
  assert.strictEqual(S.user().premiumUntil, (T2 + 86400 * 30) * 1000);
});

t('avvisi dello stesso secondo in ordine inverso: vale lo stato di adesso chiesto a Stripe', async () => {
  // Su Stripe l'abbonamento è stato attivato e disdetto nello stesso secondo: adesso è "canceled". Arrivano al contrario:
  // prima il "deleted", poi l'"updated" attivo (stesso created). Con lo stato dall'avviso finirebbe attivo.
  const S = fakeStore({ stripe: { sub_1: stripeSubNow('sub_1', 'canceled') } }), h = hook(S, 'sk_test_x');
  await deliver(h, deleted('evt_del', T1));
  const r = await deliver(h, updated('evt_upd', T1, 'active'));
  assert.deepStrictEqual(r.json(), { ok: true, user: 'updated' });
  assert.strictEqual(S.user().isPremium, false, 'stato di adesso: disdetto');
  assert.strictEqual(S.user().stripe.subs.sub_1.status, 'canceled');
  const get = S.calls.filter(c => c.url.startsWith('https://api.stripe.com/'));
  assert.strictEqual(get.length, 2);
  assert.ok(get.every(c => c.method === 'GET' && c.url === 'https://api.stripe.com/v1/subscriptions/sub_1' && c.auth === 'Bearer sk_test_x'));
  // e al contrario (adesso attivo): finisce attivo anche se l'ultimo arrivato è un "deleted"
  const S2 = fakeStore({ stripe: { sub_1: stripeSubNow('sub_1', 'active') } }), h2 = hook(S2, 'sk_test_x');
  await deliver(h2, updated('evt_a', T1, 'active'));
  await deliver(h2, updated('evt_b', T1, 'canceled'));
  assert.strictEqual(S2.user().isPremium, true);
});

t('Stripe non risponde: 500 e avviso non segnato (Stripe riprova)', async () => {
  const S = fakeStore({ stripe: { sub_1: 503 } });
  const r = await deliver(hook(S, 'sk_test_x'), updated('evt_f', T1));
  assert.strictEqual(r.statusCode, 500);
  assert.ok(!S.docs['stripeEvents/evt_f']);
  assert.strictEqual(S.patches, 0);
});

t('senza STRIPE_SECRET_KEY: stato dell\'avviso, nessuna chiamata a Stripe, avviso nel log', async () => {
  const S = fakeStore();
  await deliver(hook(S), updated('evt_k', T1));
  assert.strictEqual(S.user().isPremium, true);
  assert.ok(!S.calls.some(c => c.url.startsWith('https://api.stripe.com/')));
  assert.ok(S.logs && /STRIPE_SECRET_KEY/.test(S.logs[0]), 'nel log');
});

t('Firestore risponde 400 che non è FAILED_PRECONDITION: errore (500), non si riprova', async () => {
  const S = fakeStore({ patch400: true });
  const r = await deliver(hook(S), updated('evt_400', T1));
  assert.strictEqual(r.statusCode, 500);
  assert.strictEqual(S.patches, 1, 'una sola scrittura, niente giri di rilettura');
  assert.ok(!S.docs['stripeEvents/evt_400']);
});

t('stripeEvents/<id> ha expireAt (fra 90 giorni) per la regola TTL', async () => {
  const S = fakeStore();
  await deliver(hook(S), updated('evt_ttl', T1));
  const d = S.docs['stripeEvents/evt_ttl'].fields;
  assert.strictEqual(d.expireAt, new Date(NOW + 90 * 864e5).toISOString());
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
