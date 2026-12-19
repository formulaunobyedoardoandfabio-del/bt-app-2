// 12/12 (Job 18): eliminazione dell'account dal server (api/delete-account.js) con un Google finto in memoria, Stripe
// finto e le richieste vere che api/_lib/pay.js manda a Firestore e Authentication per le pulizie.
// Uso: node test/unit/delete-account.test.js [filtro]
const assert = require('assert');
const crypto = require('crypto');
const { createDeleteAccount } = require('../../api/delete-account');
const { createGoogle } = require('../../api/_lib/pay');
const { authorId } = require('../../src/services/compat');
const PR = require('../../src/logic/promo');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const NOW = Date.UTC(2026, 11, 12, 12), NOW_S = Math.floor(NOW / 1000);
const EMAIL = 'del@b.it', UID = 'uid-del', AID = authorId(EMAIL), NAME = 'Fabio';
const OTHER = authorId('altro@b.it');
// Gettone come quelli di Firebase (intestazione.contenuto.firma), con l'ora dell'ultimo accesso (auth_time, secondi).
const b64u = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const tok = (uid, authTime = NOW_S - 30) => b64u({ alg: 'RS256', typ: 'JWT' }) + '.' + b64u({ sub: uid, user_id: uid, ...(authTime == null ? {} : { auth_time: authTime }) }) + '.firma-finta-0123456789';
const TOKEN = tok(UID);
const clone = v => JSON.parse(JSON.stringify(v));
const pathGet = (o, p) => p.split('.').reduce((x, k) => (x && typeof x === 'object' ? x[k] : undefined), o);

// Firestore finto: db[col][id] = campi; log = ordine delle operazioni (per vedere che Authentication è l'ultima).
// userOfToken come Authentication: il gettone vale solo se l'account c'è ancora.
function fakeGoogle({ seed = {}, authUsers = { [UID]: { email: EMAIL } }, failOnce = {} } = {}) {
  const db = clone(seed), log = [], auth = clone(authUsers), queries = [];
  const col = c => (db[c] = db[c] || {});
  const boom = k => { if (failOnce[k]) { failOnce[k] = false; throw Object.assign(new Error(k), { code: 'firestore' }); } };
  return {
    db, log, auth, queries,
    userOfToken: async tk => {
      let p = null;
      try { p = JSON.parse(Buffer.from(String(tk).split('.')[1], 'base64url').toString('utf8')); } catch (e) { p = null; }
      const u = p && auth[p.sub];
      return u ? { uid: p.sub, email: u.email, disabled: !!u.disabled } : null;
    },
    getDoc: async (c, id) => (col(c)[id] ? clone(col(c)[id]) : null),
    putDoc: async (c, id, d) => { log.push('put ' + c + '/' + id); col(c)[id] = clone(d); return true; },
    delDoc: async (c, id) => { boom('del ' + c); log.push('del ' + c + '/' + id); delete col(c)[id]; return true; },
    queryDocs: async (c, f, v, limit, op = 'EQUAL') => {
      queries.push([c, f, op, v]);
      return Object.entries(col(c)).filter(([, d]) => (op === 'IN' ? v.includes(pathGet(d, f)) : pathGet(d, f) === v)).map(([id, d]) => ({ id, data: clone(d) }));
    },
    pullFromArray: async (c, id, field, drop) => {
      const d = col(c)[id];
      if (!d || !Array.isArray(d[field])) return 0;
      const all = clone(d[field]), keep = d[field].filter((x, i) => !drop(all[i], all)), n = d[field].length - keep.length;
      if (n) { d[field] = keep; log.push('pull ' + c + '/' + id); }
      return n;
    },
    patchDoc: async (c, id, data) => {
      const d = col(c)[id];
      if (!d) return false;
      for (const [path, v] of Object.entries(data)) { const p = path.split('.'); let at = d; p.slice(0, -1).forEach(k => { at = at[k] = at[k] || {}; }); at[p[p.length - 1]] = clone(v); }
      log.push('patch ' + c + '/' + id);
      return true;
    },
    deleteAuthUser: async uid => { boom('auth'); log.push('auth ' + uid); delete auth[uid]; return true; },
  };
}
// Tutto quello che l'inventario (HANDOFF.md, Job 18) lega all'account, più i dati di un altro tifoso che devono restare.
function seed() {
  const key = PR.emailKey(EMAIL);
  return {
    users: {
      [EMAIL]: { name: NAME, email: EMAIL, uid: UID, stripeSubscriptionId: 'sub_123', app2: { leagues: ['BT-AB12', 'BT-ZZ99', 'BT-NOME1', 'non-valido'], squad: { name: 'Ferrari dei poveri' } } },
      [UID]: { name: NAME, old: true },                       // profilo della 1.0
      'altro@b.it': { name: 'Marco' },
    },
    resets: { [EMAIL]: { code: '123456' } },
    admins: { [EMAIL]: { admin: true }, 'altro@b.it': { admin: true } },
    shared: {
      'bt-feedback-1': { user: EMAIL, text: 'bella app' },
      'bt-feedback-2': { user: 'altro@b.it', text: 'ok' },
      'bt-lettera-1': { user: EMAIL, text: 'caro Babbo' },
      'bt-chat-generale': { __arr: [
        { id: 'm1', user: NAME, aid: AID, txt: 'ciao', t: 1 },
        { id: 'm2', user: 'Marco', aid: OTHER, txt: 'ciao Fabio', t: 2 },
        { id: 'r1', user: NAME, aid: AID, re: 'm2', e: '👍', t: 3 },
        { id: 'm0', user: NAME, txt: 'vecchio senza aid: può essere di un altro Fabio', t: 0 },
      ] },
      'bt-chat-boxradio': { __arr: [{ id: 'p1', user: NAME, aid: AID, pe: 1, p: { t: 'ferrari' }, t: 4 }] },
      'bt-chat-reports': { __arr: [
        { id: 'rep1', msgId: 'm2', aid: OTHER, author: 'Marco', by: NAME, byAid: AID, t: 5 },
        { id: 'rep2', msgId: 'm1', aid: AID, author: NAME, by: 'Marco', byAid: OTHER, t: 6 },
        { id: 'rep3', msgId: 'mx', aid: OTHER, author: 'Marco', by: 'Luca', byAid: 'u0000000000000001', t: 7 },
        { id: 'rep4', msgId: 'm0', author: NAME, by: 'Marco', byAid: OTHER, t: 8 },   // su un messaggio vecchio senza aid
      ] },
      'bt-chat-banned': { __arr: [{ aid: AID, name: NAME, t: 8 }] },
      'bt-promo': { codes: [
        { code: '111111', to: key, days: 7, at: 1 },
        { code: '222222', to: PR.emailKey('altro@b.it'), days: 7, at: 1 },
        { code: '333333', to: 'nuovi', days: 7, fresh: 7, at: 1 },
      ] },
    },
    fanta: {
      ['profilo-' + AID]: { name: NAME, aid: AID, elo: { rating: 1300, games: 4 }, gone: false },
      ['profilo-' + OTHER]: { name: 'Marco', aid: OTHER, gone: false },
      'lega-BT-AB12': { name: 'Amici', owner: AID, members: { [AID]: { name: NAME, team: 'Ferrari dei poveri', log: [{ r: 1 }], bonus: 5, gone: false }, [OTHER]: { name: 'Marco', team: 'M', log: [], bonus: 1, gone: false } } },
      'lega-BT-ZZ99': { name: 'Altri', owner: OTHER, members: { [AID]: { name: NAME, team: 'F', log: [], bonus: 0, gone: false }, [OTHER]: { name: 'Marco', team: 'M', log: [], bonus: 0, gone: false } } },
      // lasciata prima (non più in app2.leagues): il posto "uscito" teneva ancora nome, squadra e storia
      'lega-BT-LEFT1': { name: 'Vecchia', owner: OTHER, members: { [AID]: { gone: true, name: NAME, team: 'Vecchia squadra', log: [{ r: 2 }], bonus: 3 }, [OTHER]: { name: 'Marco', team: 'M', log: [], bonus: 0, gone: false } } },
      // in app2.leagues ma senza un suo posto: non se ne crea uno
      'lega-BT-NOME1': { name: 'Senza di lui', owner: OTHER, members: { [OTHER]: { name: 'Marco', team: 'M', log: [], bonus: 0, gone: false } } },
      'pitswipe-voti': { __arr: [{ k: 't', id: 'x', aid: AID, v: 1 }, { k: 't', id: 'x', aid: OTHER, v: -1 }] },
      'pitswipe-sfide': { __arr: [
        { t: 'c', id: 's1', from: AID, to: OTHER, time: 2.1 }, { t: 'r', id: 's1', aid: OTHER, time: 2.0 },
        { t: 'c', id: 's2', from: OTHER, to: AID, time: 2.3 }, { t: 'r', id: 's2', aid: AID, time: 2.2 },
        { t: 'c', id: 's3', from: OTHER, to: 'u0000000000000001', time: 2.5 },
      ] },
    },
    pair: { '123456': { owner: UID, name: NAME, exp: 1 }, '654321': { owner: 'uid-altro', exp: 1 } },
    f1pass: { hashA: { uid: UID, at: 1 }, hashB: { uid: 'uid-altro', at: 1 } },
    // 999999 non è più in shared/bt-promo: lo trova l'uid nel documento
    promouse: { ['333333_' + UID]: { at: 1 }, '333333_uid-altro': { at: 1 }, ['999999_' + UID]: { at: 1, uid: UID } },
    promodev: { '333333_devhash': { at: 1 } },
    playPurchases: { hashP: { email: EMAIL, productId: 'premium_stagione', at: 1 }, hashQ: { email: 'altro@b.it', productId: 'premium_stagione', at: 1 } },
    avvento: { ['2026_' + UID + '_24']: { code: '444444', at: 1 }, ['2026_' + UID + '_5']: { code: '555555', at: 1 }, '2026_uid-altro_24': { code: '666666', at: 1 } },
    advcode: {
      444444: { kind: 'self', uid: UID, days: 7, year: 2026, box: 24, at: 1 },
      555555: { kind: 'regalo', uid: UID, days: 7, year: 2026, box: 5, at: 1 },
      666666: { kind: 'self', uid: 'uid-altro', days: 7, year: 2026, box: 24, at: 1 },
      777777: { kind: 'regalo', uid: 'uid-altro', days: 7, year: 2026, box: 9, at: 1 },
    },
    advuse: { 777777: { uid: UID, at: 2 }, 444444: { uid: UID, at: 3 } },
  };
}
function stripeFake({ del = 200, get = null } = {}) {
  const calls = [];
  const fetchImpl = async (url, opt = {}) => {
    calls.push({ url, method: opt.method || 'GET', auth: opt.headers && opt.headers.Authorization });
    if (opt.method === 'DELETE') return { ok: del === 200, status: del, json: async () => ({ id: 'sub_123', status: 'canceled' }) };
    const st = get || { status: 200, body: { id: 'sub_123', status: 'active' } };
    return { ok: st.status === 200, status: st.status, json: async () => st.body || {} };
  };
  return { calls, fetchImpl };
}
function call(handler, { headers = { authorization: 'Bearer ' + TOKEN }, method = 'POST' } = {}) {
  return new Promise(resolve => {
    const req = { method, headers, body: {} };
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { resolve({ status: this.statusCode, body: s ? JSON.parse(s) : null, headers: this.headers }); } };
    handler(req, res);
  });
}
const KEY = { FIREBASE_SERVICE_ACCOUNT: '{}', STRIPE_SECRET_KEY: 'sk_test_x' };
const H = (o = {}) => createDeleteAccount({ env: KEY, now: () => NOW, fetchImpl: stripeFake().fetchImpl, ...o });
// console.warn catturato (per il log dell'abbonamento da annullare a mano)
async function warns(fn) {
  const out = [], orig = console.warn;
  console.warn = (...a) => out.push(a.join(' '));
  try { await fn(); } finally { console.warn = orig; }
  return out;
}

t('tutto ciò che è legato all\'account sparisce, i contenuti degli altri restano', async () => {
  const G = fakeGoogle({ seed: seed() }), S = stripeFake();
  const r = await call(H({ google: G, fetchImpl: S.fetchImpl }));
  assert.strictEqual(r.status, 200, JSON.stringify(r.body));
  assert.strictEqual(r.body.ok, true);
  const db = G.db, all = JSON.stringify(db);
  // email
  assert.strictEqual(db.users[EMAIL], undefined, 'profilo');
  assert.strictEqual(db.users[UID], undefined, 'profilo della 1.0');
  assert.strictEqual(db.resets[EMAIL], undefined, 'resets');
  assert.strictEqual(db.admins[EMAIL], undefined, 'admin');
  assert.strictEqual(db.shared['bt-feedback-1'], undefined, 'feedback');
  assert.strictEqual(db.shared['bt-lettera-1'], undefined, 'lettera');
  assert.deepStrictEqual(db.shared['bt-promo'].codes.map(c => c.code), ['222222', '333333'], 'codice promo personale');
  assert.deepStrictEqual(Object.keys(db.playPurchases), ['hashQ'], 'acquisti di Google Play con la sua email');
  assert.ok(!all.includes(EMAIL), 'l\'email è rimasta da qualche parte');
  // aid
  assert.strictEqual(db.fanta['profilo-' + AID], undefined, 'profilo pubblico');
  assert.deepStrictEqual(db.shared['bt-chat-generale'].__arr.map(m => m.id), ['m2', 'm0'], 'messaggi e reazioni col suo aid; il vecchio senza aid resta');
  assert.deepStrictEqual(db.shared['bt-chat-boxradio'].__arr, []);
  assert.deepStrictEqual(db.shared['bt-chat-reports'].__arr.map(x => x.id), ['rep3', 'rep4'], 'segnalazioni fatte da lui o sui suoi messaggi');
  assert.deepStrictEqual(db.fanta['pitswipe-voti'].__arr.map(v => v.aid), [OTHER]);
  assert.deepStrictEqual(db.fanta['pitswipe-sfide'].__arr.map(s => s.id), ['s3']);
  const l1 = db.fanta['lega-BT-AB12'], l2 = db.fanta['lega-BT-ZZ99'];
  assert.deepStrictEqual(l1.members[AID], { gone: true, name: '', team: '', log: [], bonus: 0 }, 'posto nella lega vuoto');
  assert.strictEqual(l1.owner, '', 'non è più il creatore');
  assert.strictEqual(l1.members[OTHER].name, 'Marco');
  assert.strictEqual(l2.members[AID].gone, true);
  assert.strictEqual(l2.owner, OTHER, 'il creatore di un\'altra lega resta');
  assert.deepStrictEqual(db.fanta['lega-BT-LEFT1'].members[AID], { gone: true, name: '', team: '', log: [], bonus: 0 }, 'lega lasciata prima');
  assert.deepStrictEqual(Object.keys(db.fanta['lega-BT-NOME1'].members), [OTHER], 'nessun posto creato dove non c\'era');
  // uid
  assert.deepStrictEqual(Object.keys(db.pair), ['654321']);
  assert.deepStrictEqual(Object.keys(db.f1pass), ['hashB']);
  assert.deepStrictEqual(Object.keys(db.promouse), ['333333_uid-altro']);
  assert.ok(db.promodev['333333_devhash'], 'promodev è del telefono: resta');
  assert.deepStrictEqual(Object.keys(db.avvento), ['2026_uid-altro_24']);
  assert.strictEqual(db.advcode['444444'], undefined, 'codice per sé');
  assert.deepStrictEqual(db.advcode['555555'], { kind: 'regalo', uid: '', days: 7, year: 2026, box: 5, at: 1 }, 'regalo ancora valido, senza uid');
  assert.deepStrictEqual(db.advuse['777777'], { uid: '', at: 2 }, 'codice usato resta usato, senza uid');
  assert.ok(!all.includes(UID + '"') && !all.includes('"' + UID), 'l\'uid è rimasto da qualche parte');
  // la sospensione della chat resta (moderazione)
  assert.strictEqual(db.shared['bt-chat-banned'].__arr.length, 1);
  // altri account intatti
  assert.ok(db.users['altro@b.it'] && db.admins['altro@b.it'] && db.shared['bt-feedback-2'] && db.fanta['profilo-' + OTHER] && db.advcode['777777'].uid === 'uid-altro');
  // Authentication per ultimo
  assert.strictEqual(G.auth[UID], undefined);
  assert.strictEqual(G.log[G.log.length - 1], 'auth ' + UID, G.log.join(', '));
  assert.ok(G.log.indexOf('del users/' + EMAIL) < G.log.indexOf('auth ' + UID));
  const rm = r.body.removed;
  assert.strictEqual(rm.users, 2); assert.strictEqual(rm.chat, 3); assert.strictEqual(rm.segnalazioni, 2); assert.strictEqual(rm.leghe, 3);
  assert.strictEqual(rm.auth, 1); assert.strictEqual(rm.promo, 1); assert.strictEqual(rm.feedback, 1); assert.strictEqual(rm.lettere, 1);
  assert.strictEqual(rm.play, 1); assert.strictEqual(rm.promouse, 2);
});

t('email non verificata: profilo di un altro uid, senza uid o con la pw di oggi → 403 e niente cancellato', async () => {
  for (const [label, change] of [['altro uid', p => { p.uid = 'uid-vittima'; }], ['senza uid', p => { delete p.uid; }], ['pw di oggi', p => { p.pw = 'vecchia'; }]]) {
    const s = seed(); change(s.users[EMAIL]);
    const G = fakeGoogle({ seed: s }), S = stripeFake();
    const before = JSON.stringify(G.db);
    const r = await call(H({ google: G, fetchImpl: S.fetchImpl }));
    assert.deepStrictEqual([r.status, r.body], [403, { ok: false, reason: 'not-owner' }], label);
    assert.strictEqual(JSON.stringify(G.db), before, label + ': cancellato qualcosa');
    assert.deepStrictEqual(G.log, [], label);
    assert.ok(G.auth[UID], label + ': account di Authentication cancellato');
    assert.strictEqual(S.calls.length, 0, label + ': Stripe chiamato');
  }
});

t('profilo che non c\'è: solo i dati dell\'uid e l\'account di Authentication; quelli dell\'email restano', async () => {
  const s = seed(); delete s.users[EMAIL];
  const G = fakeGoogle({ seed: s }), S = stripeFake();
  const r = await call(H({ google: G, fetchImpl: S.fetchImpl }));
  assert.strictEqual(r.status, 200, JSON.stringify(r.body));
  assert.strictEqual(r.body.stripe, 'none');
  const db = G.db;
  assert.ok(db.resets[EMAIL] && db.admins[EMAIL] && db.shared['bt-feedback-1'] && db.playPurchases.hashP, 'dati dell\'email toccati');
  assert.ok(db.fanta['profilo-' + AID] && db.shared['bt-chat-generale'].__arr.length === 4 && db.fanta['lega-BT-AB12'].members[AID].name === NAME, 'dati dell\'aid toccati');
  assert.strictEqual(db.shared['bt-promo'].codes.length, 3);
  assert.strictEqual(db.users[UID], undefined, 'profilo della 1.0 (uid)');
  assert.deepStrictEqual(Object.keys(db.pair), ['654321']);
  assert.deepStrictEqual(Object.keys(db.f1pass), ['hashB']);
  assert.strictEqual(G.auth[UID], undefined);
  assert.ok(!G.queries.some(q => q[0] === 'fanta' || q[0] === 'playPurchases' || q[1] === 'user'), JSON.stringify(G.queries));
});

t('accesso confermato più di 5 minuti fa (o senza auth_time) → 401 "recent-login" e niente cancellato', async () => {
  for (const at of [NOW_S - 301, null]) {
    const G = fakeGoogle({ seed: seed() });
    const r = await call(H({ google: G }), { headers: { authorization: 'Bearer ' + tok(UID, at) } });
    assert.deepStrictEqual([r.status, r.body], [401, { ok: false, reason: 'recent-login' }], String(at));
    assert.deepStrictEqual(G.log, []);
    assert.ok(G.db.users[EMAIL] && G.auth[UID]);
  }
  const G = fakeGoogle({ seed: seed() });
  assert.strictEqual((await call(H({ google: G }), { headers: { authorization: 'Bearer ' + tok(UID, NOW_S - 299) } })).status, 200, 'entro 5 minuti');
});

t('leghe: anche quelle lasciate prima (trovate per membro), niente posto dove non c\'era', async () => {
  const G = fakeGoogle({ seed: seed() });
  await call(H({ google: G }));
  assert.ok(G.queries.some(q => q[0] === 'fanta' && q[1] === 'members.' + AID + '.gone' && q[2] === 'IN' && JSON.stringify(q[3]) === '[true,false]'), JSON.stringify(G.queries));
  assert.deepStrictEqual(G.db.fanta['lega-BT-LEFT1'].members[AID], { gone: true, name: '', team: '', log: [], bonus: 0 });
  assert.strictEqual(G.db.fanta['lega-BT-LEFT1'].members[OTHER].name, 'Marco');
  assert.deepStrictEqual(G.db.fanta['lega-BT-NOME1'], seed().fanta['lega-BT-NOME1'], 'lega senza un suo posto: intatta');
  assert.ok(!G.log.includes('patch fanta/lega-BT-NOME1'));
});

t('chat: i messaggi vecchi senza aid col suo stesso nome (magari di un altro) restano', async () => {
  const s = seed();
  s.shared['bt-chat-live-gara'] = { __arr: [{ id: 'x1', user: NAME, txt: 'sono un altro Fabio', t: 1 }, { id: 'x2', user: NAME, aid: OTHER, txt: 'anche io', t: 2 }] };
  const G = fakeGoogle({ seed: s });
  await call(H({ google: G }));
  assert.deepStrictEqual(G.db.shared['bt-chat-live-gara'].__arr.map(m => m.id), ['x1', 'x2']);
  assert.ok(G.db.shared['bt-chat-reports'].__arr.some(r => r.id === 'rep4'), 'segnalazione su un messaggio senza aid');
});

t('Stripe: con abbonamento e chiave si annulla prima di cancellare il profilo', async () => {
  const G = fakeGoogle({ seed: seed() }), S = stripeFake();
  const r = await call(H({ google: G, fetchImpl: S.fetchImpl }));
  assert.strictEqual(r.body.stripe, 'cancelled');
  assert.strictEqual(S.calls.length, 1);
  assert.deepStrictEqual(S.calls[0], { url: 'https://api.stripe.com/v1/subscriptions/sub_123', method: 'DELETE', auth: 'Bearer sk_test_x' });
});

// 12/12 revisione B: gli abbonamenti stanno in stripe.subs (possono essere più di uno): si annullano tutti quelli non finiti.
t('Stripe: tutti gli abbonamenti non finiti di stripe.subs si annullano, non solo stripeSubscriptionId', async () => {
  const s = seed();
  s.users[EMAIL].stripe = { customerId: 'cus_1', subs: { sub_123: { status: 'active' }, sub_due: { status: 'past_due' }, sub_nuovo: { status: 'trialing' }, sub_fine: { status: 'canceled' }, sub_scad: { status: 'incomplete_expired' } } };
  const G = fakeGoogle({ seed: s }), S = stripeFake();
  const r = await call(H({ google: G, fetchImpl: S.fetchImpl }));
  assert.strictEqual(r.status, 200, JSON.stringify(r.body));
  assert.strictEqual(r.body.stripe, 'cancelled');
  assert.deepStrictEqual(S.calls.filter(c => c.method === 'DELETE').map(c => c.url.split('/').pop()).sort(), ['sub_123', 'sub_due', 'sub_nuovo']);
  assert.strictEqual(G.db.users[EMAIL], undefined);
  // senza stripeSubscriptionId (profili di dopo la revisione A) si annullano lo stesso
  const s2 = seed(); delete s2.users[EMAIL].stripeSubscriptionId;
  s2.users[EMAIL].stripe = { subs: { sub_solo: { status: 'active' } } };
  const S2 = stripeFake();
  assert.strictEqual((await call(H({ google: fakeGoogle({ seed: s2 }), fetchImpl: S2.fetchImpl }))).body.stripe, 'cancelled');
  assert.deepStrictEqual(S2.calls.map(c => [c.method, c.url.split('/').pop()]), [['DELETE', 'sub_solo']]);
  // uno annullato e uno che Stripe non conosce: "pending" con l'ID di quello nel log
  const s3 = seed(); delete s3.users[EMAIL].stripeSubscriptionId;
  s3.users[EMAIL].stripe = { subs: { sub_ok: { status: 'active' }, sub_ignoto: { status: 'active' } } };
  const S3 = stripeFake();
  const f3 = S3.fetchImpl;
  S3.fetchImpl = async (url, opt = {}) => (url.endsWith('sub_ignoto') ? (S3.calls.push({ url, method: opt.method || 'GET' }), { ok: false, status: 404, json: async () => ({ error: { code: 'resource_missing' } }) }) : f3(url, opt));
  let r3;
  const w = await warns(async () => { r3 = await call(H({ google: fakeGoogle({ seed: s3 }), fetchImpl: S3.fetchImpl })); });
  assert.strictEqual(r3.body.stripe, 'pending');
  assert.ok(w.some(x => x.includes('sub_ignoto')) && !w.some(x => x.includes('sub_ok')), JSON.stringify(w));
});

t('Stripe: senza chiave non blocca, "pending" (ID nel log); senza abbonamento "none"', async () => {
  const G = fakeGoogle({ seed: seed() }), S = stripeFake();
  let r;
  const w = await warns(async () => { r = await call(H({ google: G, fetchImpl: S.fetchImpl, env: { FIREBASE_SERVICE_ACCOUNT: '{}' } })); });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.ok, true);
  assert.strictEqual(r.body.stripe, 'pending');
  assert.ok(w.some(x => x.includes('sub_123')), JSON.stringify(w));
  assert.ok(!w.some(x => x.includes('sk_') || x.includes(EMAIL)), 'niente segreti né email nel log');
  assert.strictEqual(S.calls.length, 0);
  assert.strictEqual(G.db.users[EMAIL], undefined);
  const s2 = seed(); delete s2.users[EMAIL].stripeSubscriptionId;
  const G2 = fakeGoogle({ seed: s2 });
  assert.strictEqual((await call(H({ google: G2, fetchImpl: S.fetchImpl }))).body.stripe, 'none');
  assert.strictEqual(S.calls.length, 0);
});

t('Stripe: abbonamento già finito conta come annullato; Stripe giù = 502 e non si cancella niente', async () => {
  const G = fakeGoogle({ seed: seed() }), S = stripeFake({ del: 400, get: { status: 200, body: { id: 'sub_123', status: 'canceled' } } });
  assert.strictEqual((await call(H({ google: G, fetchImpl: S.fetchImpl }))).body.stripe, 'cancelled');
  const G2 = fakeGoogle({ seed: seed() }), S2 = stripeFake({ del: 500, get: { status: 500 } });
  const r = await call(H({ google: G2, fetchImpl: S2.fetchImpl }));
  assert.deepStrictEqual([r.status, r.body], [502, { ok: false, reason: 'stripe' }]);
  assert.ok(G2.db.users[EMAIL] && G2.db.users[EMAIL].stripeSubscriptionId === 'sub_123', 'il profilo resta con l\'abbonamento: si riprova');
  assert.ok(G2.auth[UID]);
  assert.deepStrictEqual(G2.log, []);
});

t('Stripe: abbonamento che Stripe non conosce (404) non conta come annullato: "pending" con l\'ID nel log', async () => {
  const G = fakeGoogle({ seed: seed() }), S = stripeFake({ del: 404, get: { status: 404, body: { error: { code: 'resource_missing' } } } });
  let r;
  const w = await warns(async () => { r = await call(H({ google: G, fetchImpl: S.fetchImpl })); });
  assert.strictEqual(r.status, 200, JSON.stringify(r.body));
  assert.strictEqual(r.body.stripe, 'pending');
  assert.ok(w.some(x => x.includes('sub_123')), JSON.stringify(w));
});

t('due volte: dopo un\'eliminazione riuscita l\'account non c\'è più e lo stesso gettone non vale (401); un passo fallito si riprova', async () => {
  const G = fakeGoogle({ seed: seed() }), S = stripeFake();
  const h = H({ google: G, fetchImpl: S.fetchImpl });
  assert.strictEqual((await call(h)).body.ok, true);
  const snap = JSON.stringify(G.db);
  const r2 = await call(h);
  assert.deepStrictEqual([r2.status, r2.body], [401, { ok: false, reason: 'auth' }]);
  assert.strictEqual(JSON.stringify(G.db), snap, 'la seconda chiamata non tocca niente');
  // Authentication non risponde la prima volta: 502, profilo e tutto il resto si riprovano senza danni
  const G3 = fakeGoogle({ seed: seed(), failOnce: { auth: true } });
  const h3 = H({ google: G3 });
  assert.strictEqual((await call(h3)).status, 502);
  assert.ok(G3.auth[UID], 'l\'account resta finché non riesce');
  const r3 = await call(h3);
  assert.strictEqual(r3.body.ok, true);
  assert.strictEqual(G3.auth[UID], undefined);
  assert.strictEqual(G3.db.fanta['lega-BT-AB12'].members[AID].gone, true);
  // Firestore non risponde su un passo: il profilo (con le leghe) resta per il secondo tentativo
  const G4 = fakeGoogle({ seed: seed(), failOnce: { 'del shared': true } });
  const h4 = H({ google: G4 });
  assert.strictEqual((await call(h4)).status, 502);
  assert.ok(G4.db.users[EMAIL] && G4.auth[UID]);
  assert.strictEqual((await call(h4)).body.ok, true);
  assert.strictEqual(G4.db.users[EMAIL], undefined);
  assert.strictEqual(G4.db.shared['bt-feedback-1'], undefined);
});

t('401 senza gettone, con gettone falso o account disattivato; 503 senza account di servizio; 405', async () => {
  const G = fakeGoogle({ seed: seed(), authUsers: { [UID]: { email: EMAIL }, 'uid-off': { email: 'off@b.it', disabled: true } } });
  const h = H({ google: G });
  assert.deepStrictEqual(await call(h, { headers: {} }).then(r => [r.status, r.body]), [401, { ok: false, reason: 'auth' }]);
  assert.strictEqual((await call(h, { headers: { authorization: 'Bearer ' + tok('nessuno') } })).status, 401);
  assert.strictEqual((await call(h, { headers: { authorization: TOKEN } })).status, 401, 'senza "Bearer"');
  assert.strictEqual((await call(h, { headers: { authorization: 'Bearer ' + tok('uid-off') } })).status, 401);
  assert.ok(G.db.users[EMAIL] && G.auth[UID], 'niente cancellato');
  assert.deepStrictEqual(G.log, []);
  const r = await call(createDeleteAccount({ fetchImpl: stripeFake().fetchImpl, env: {} }));
  assert.deepStrictEqual([r.status, r.body], [503, { ok: false, reason: 'config' }]);
  assert.strictEqual((await call(h, { method: 'GET' })).status, 405);
});

t('OPTIONS (preflight del browser): 204 e permette POST con l\'intestazione Authorization', async () => {
  const G = fakeGoogle({ seed: seed() });
  const o = await call(H({ google: G }), { method: 'OPTIONS', headers: {} });
  assert.strictEqual(o.status, 204);
  assert.ok(/\bAuthorization\b/.test(o.headers['Access-Control-Allow-Headers']), JSON.stringify(o.headers));
  assert.ok(/\bPOST\b/.test(o.headers['Access-Control-Allow-Methods']));
  assert.strictEqual(o.headers['Access-Control-Allow-Origin'], '*');
  assert.deepStrictEqual(G.log, []);
});

// ── Le richieste vere di api/_lib/pay.js (Firestore REST e Identity Toolkit) ──
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'x@p.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'proj' });
const BASE = 'https://firestore.googleapis.com/v1/projects/proj/databases/(default)/documents';
function http(answer) {
  const calls = [];
  const fetchImpl = async (url, opt = {}) => {
    if (url === 'https://oauth2.googleapis.com/token') return { ok: true, status: 200, json: async () => ({ access_token: 'g', expires_in: 3600 }) };
    calls.push({ url, method: opt.method || 'GET', body: opt.body ? JSON.parse(opt.body) : null });
    const a = answer(url, opt) || { status: 200, body: {} };
    return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body };
  };
  return { calls, G: createGoogle({ fetchImpl, env: { FIREBASE_SERVICE_ACCOUNT: SA }, now: () => NOW }) };
}

t('pay.js queryDocs: runQuery con field == valore, documenti con id e campi', async () => {
  const { calls, G } = http(() => ({ status: 200, body: [{ document: { name: 'projects/proj/databases/(default)/documents/pair/123456', fields: { owner: { stringValue: 'u1' }, exp: { integerValue: '5' } } } }, { readTime: 'x' }] }));
  assert.deepStrictEqual(await G.queryDocs('pair', 'owner', 'u1'), [{ id: '123456', data: { owner: 'u1', exp: 5 } }]);
  assert.strictEqual(calls[0].url, BASE + ':runQuery');
  assert.strictEqual(calls[0].method, 'POST');
  assert.deepStrictEqual(calls[0].body.structuredQuery.from, [{ collectionId: 'pair' }]);
  assert.deepStrictEqual(calls[0].body.structuredQuery.where, { fieldFilter: { field: { fieldPath: 'owner' }, op: 'EQUAL', value: { stringValue: 'u1' } } });
});

t('pay.js queryDocs con IN: percorso "members.<aid>.gone" e un elenco di valori', async () => {
  const { calls, G } = http(() => ({ status: 200, body: [{ readTime: 'x' }] }));
  assert.deepStrictEqual(await G.queryDocs('fanta', 'members.u0123456789abcdef.gone', [true, false], 300, 'IN'), []);
  assert.deepStrictEqual(calls[0].body.structuredQuery.where, { fieldFilter: { field: { fieldPath: 'members.u0123456789abcdef.gone' }, op: 'IN', value: { arrayValue: { values: [{ booleanValue: true }, { booleanValue: false }] } } } });
  assert.strictEqual(calls[0].body.structuredQuery.limit, 300);
});

t('pay.js pullFromArray: toglie con removeAllFromArray i valori esatti letti, niente scrittura se non c\'è niente', async () => {
  const raw = [{ mapValue: { fields: { aid: { stringValue: 'a' }, v: { integerValue: '1' }, x: { doubleValue: 1.5 } } } }, { mapValue: { fields: { aid: { stringValue: 'b' } } } }];
  const name = 'projects/proj/databases/(default)/documents/fanta/pitswipe-voti';
  const { calls, G } = http((url, opt) => (opt.method === 'POST' ? { status: 200, body: {} } : { status: 200, body: { name, fields: { __arr: { arrayValue: { values: raw } } } } }));
  assert.strictEqual(await G.pullFromArray('fanta', 'pitswipe-voti', '__arr', v => v.aid === 'a'), 1);
  assert.strictEqual(calls[0].url, BASE + '/fanta/pitswipe-voti');
  assert.strictEqual(calls[1].url, BASE + ':commit');
  assert.deepStrictEqual(calls[1].body, { writes: [{ transform: { document: name, fieldTransforms: [{ fieldPath: '__arr', removeAllFromArray: { values: [raw[0]] } }] } }] });
  assert.strictEqual(await G.pullFromArray('fanta', 'pitswipe-voti', '__arr', v => v.aid === 'z'), 0);
  assert.strictEqual(calls.length, 3, 'nessun commit senza elementi da togliere');
  const { G: G404 } = http(() => ({ status: 404, body: {} }));
  assert.strictEqual(await G404.pullFromArray('shared', 'bt-chat', '__arr', () => true), 0);
});

t('pay.js patchDoc: solo i campi indicati (anche "members.<aid>"), solo se il documento c\'è', async () => {
  const { calls, G } = http(() => ({ status: 200, body: {} }));
  assert.strictEqual(await G.patchDoc('fanta', 'lega-BT-AB12', { 'members.u1234': { gone: true, log: [], bonus: 0 }, owner: '' }), true);
  const c = calls[0];
  assert.strictEqual(c.method, 'PATCH');
  assert.ok(c.url.startsWith(BASE + '/fanta/lega-BT-AB12?'));
  assert.ok(c.url.includes('updateMask.fieldPaths=members.u1234') && c.url.includes('updateMask.fieldPaths=owner') && c.url.includes('currentDocument.exists=true'), c.url);
  assert.deepStrictEqual(c.body.fields, { members: { mapValue: { fields: { u1234: { mapValue: { fields: { gone: { booleanValue: true }, log: { arrayValue: { values: [] } }, bonus: { integerValue: '0' } } } } } } }, owner: { stringValue: '' } });
  const { G: G404 } = http(() => ({ status: 404, body: {} }));
  assert.strictEqual(await G404.patchDoc('fanta', 'x', { a: 1 }), false);
});

t('pay.js deleteAuthUser: accounts:delete col localId; già cancellato va bene; altri errori no', async () => {
  const { calls, G } = http(() => ({ status: 200, body: {} }));
  assert.strictEqual(await G.deleteAuthUser('u1'), true);
  assert.deepStrictEqual([calls[0].url, calls[0].method, calls[0].body], ['https://identitytoolkit.googleapis.com/v1/projects/proj/accounts:delete', 'POST', { localId: 'u1' }]);
  const { G: Gone } = http(() => ({ status: 400, body: { error: { message: 'USER_NOT_FOUND' } } }));
  assert.strictEqual(await Gone.deleteAuthUser('u1'), true);
  const { G: Gbad } = http(() => ({ status: 403, body: { error: { message: 'PERMISSION_DENIED' } } }));
  await assert.rejects(Gbad.deleteAuthUser('u1'), e => e.code === 'auth');
});

(async () => {
  const filter = process.argv[2] ? new RegExp(process.argv[2], 'i') : null;
  for (const [name, fn] of tests) {
    if (filter && !filter.test(name)) continue;
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + (e && e.message)); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
