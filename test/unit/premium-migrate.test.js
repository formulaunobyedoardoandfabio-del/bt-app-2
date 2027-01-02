// Premium della 1.0 spostato dal server (12/12, revisione B, api/premium-migrate.js): solo gli admin; chi aveva il Premium
// della 1.0 (app2.premium.sub, o isPremium senza fonte) riceve legacyPremium e premiumSource "legacy" senza scadenza.
// Uso: node test/unit/premium-migrate.test.js
const assert = require('assert');
const { createPremiumMigrate, legacyOf } = require('../../api/premium-migrate');

const NOW = Date.parse('2026-12-12T12:00:00Z'), D = 864e5;
const ADMIN = 'admin@b.it', USER = 'tifoso@b.it';
const get = (o, path) => path.split('.').reduce((x, k) => (x && typeof x === 'object' ? x[k] : undefined), o);
function fakeGoogle(users, { admins = { [ADMIN]: { admin: true } }, tokens = { 'tok-admin': ADMIN, 'tok-user': USER } } = {}) {
  const db = { users: JSON.parse(JSON.stringify(users)), admins }, writes = [];
  let ver = 1;
  const G = {
    db, writes,
    userOfToken: async t => (tokens[t] ? { uid: 'u-' + t, email: tokens[t], disabled: false } : null),
    getDoc: async (col, id) => (db[col] && db[col][id] ? JSON.parse(JSON.stringify(db[col][id])) : null),
    getDocMeta: async (col, id) => (db[col] && db[col][id] ? { data: JSON.parse(JSON.stringify(db[col][id])), updateTime: 'v' + ver } : null),
    patchUser: async (email, fields) => { if (!db.users[email]) return { ok: false, reason: 'no-user' }; writes.push({ email, fields }); Object.assign(db.users[email], fields); ver++; return { ok: true, status: 200 }; },
    queryDocs: async (col, field, value) => Object.entries(db[col] || {}).filter(([, d]) => get(d, field) === value).map(([id, d]) => ({ id, data: JSON.parse(JSON.stringify(d)) })),
  };
  return G;
}
function call(handler, body) {
  return new Promise(resolve => {
    const req = { method: 'POST', headers: {}, body };
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { resolve({ status: this.statusCode, body: s ? JSON.parse(s) : null }); } };
    handler(req, res);
  });
}
const H = G => createPremiumMigrate({ google: G, now: () => NOW, env: {} });
const USERS = {
  'vecchio@b.it': { name: 'Vecchio', app2: { premium: { sub: true, trial: null } } },
  'mano@b.it': { name: 'Mano', isPremium: true },
  'play@b.it': { name: 'Play', app2: { premium: { sub: true, src: 'play' } } },
  'stripe@b.it': { name: 'Stripe', isPremium: true, premiumSource: 'stripe', premiumUntil: NOW + 30 * D, stripe: { subs: { sub_1: { status: 'active', until: NOW + 30 * D } } }, app2: { premium: { sub: true } } },
  'libero@b.it': { name: 'Libero', app2: { premium: { sub: false } } },
  [USER]: { name: 'Tifoso', app2: {} },
};

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

t('admin, tutti: sposta il Premium della 1.0 (app2.premium.sub e isPremium senza fonte), salta Google Play e chi è già Premium', async () => {
  const G = fakeGoogle(USERS);
  const r = await call(H(G), { idToken: 'tok-admin' });
  assert.deepStrictEqual([r.status, r.body], [200, { ok: true, found: 2, migrated: 2, left: 0 }]);
  for (const em of ['vecchio@b.it', 'mano@b.it']) {
    const u = G.db.users[em];
    assert.deepStrictEqual([u.isPremium, u.premiumSource, u.premiumUntil, u.legacyPremium], [true, 'legacy', null, { at: NOW }], em);
  }
  assert.strictEqual(G.db.users['play@b.it'].isPremium, undefined, 'Google Play: lo controlla play-verify');
  assert.strictEqual(G.db.users['stripe@b.it'].premiumSource, 'stripe', 'già Premium dal server');
  assert.strictEqual(G.db.users['libero@b.it'].isPremium, undefined);
  assert.deepStrictEqual(G.writes.map(w => w.email).sort(), ['mano@b.it', 'vecchio@b.it']);
  // di nuovo: niente da fare
  const again = await call(H(G), { idToken: 'tok-admin' });
  assert.deepStrictEqual(again.body, { ok: true, found: 0, migrated: 0, left: 0 });
  assert.strictEqual(G.writes.length, 2);
});

t('admin, una email: solo quell\'account; chi è già Premium dal server no; email che non c\'è 404; email sbagliata 400', async () => {
  const G = fakeGoogle(USERS);
  assert.deepStrictEqual((await call(H(G), { idToken: 'tok-admin', email: ' Libero@B.it ' })).body, { ok: true, found: 1, migrated: 1, left: 0 });
  assert.strictEqual(G.db.users['libero@b.it'].premiumSource, 'legacy');
  assert.strictEqual(G.db.users['vecchio@b.it'].premiumSource, undefined, 'gli altri no');
  assert.deepStrictEqual((await call(H(G), { idToken: 'tok-admin', email: 'stripe@b.it' })).body, { ok: true, found: 1, migrated: 0, left: 0 });
  assert.strictEqual(G.db.users['stripe@b.it'].premiumSource, 'stripe');
  const nf = await call(H(G), { idToken: 'tok-admin', email: 'nessuno@b.it' });
  assert.deepStrictEqual([nf.status, nf.body], [404, { ok: false, reason: 'no-user' }]);
  assert.strictEqual((await call(H(G), { idToken: 'tok-admin', email: 'non-email' })).status, 400);
});

t('solo gli admin: utente normale 403, admin: false 403, gettone falso o assente 401; niente scritto', async () => {
  const G = fakeGoogle(USERS, { admins: { [ADMIN]: { admin: false } } });
  assert.deepStrictEqual((await call(H(G), { idToken: 'tok-user' })).body, { ok: false, reason: 'not-admin' });
  const r = await call(H(G), { idToken: 'tok-admin' });
  assert.deepStrictEqual([r.status, r.body], [403, { ok: false, reason: 'not-admin' }]);
  assert.strictEqual((await call(H(G), { idToken: 'falso' })).status, 401);
  assert.strictEqual((await call(H(G), {})).status, 401);
  assert.strictEqual(G.writes.length, 0);
  assert.deepStrictEqual((await call(createPremiumMigrate({ env: {} }), { idToken: 'tok-admin' })).body, { ok: false, reason: 'config' });
});

t('tempo finito: quelli rimasti si contano (left) e si fanno premendo di nuovo', async () => {
  const G = fakeGoogle(USERS);
  let tick = 0;
  const h = createPremiumMigrate({ google: G, now: () => NOW, env: {}, clock: () => (tick++ === 0 ? 0 : tick > 2 ? 99999 : 0) });
  const r = await call(h, { idToken: 'tok-admin' });
  assert.deepStrictEqual(r.body, { ok: true, found: 2, migrated: 1, left: 1 });
  assert.deepStrictEqual((await call(H(G), { idToken: 'tok-admin' })).body, { ok: true, found: 1, migrated: 1, left: 0 });
});

t('legacyOf: chi conta come Premium della 1.0', () => {
  assert.strictEqual(legacyOf({ app2: { premium: { sub: true } } }, NOW), true);
  assert.strictEqual(legacyOf({ app2: { premium: { sub: true, src: 'play' } } }, NOW), false);
  assert.strictEqual(legacyOf({ isPremium: true }, NOW), true);
  assert.strictEqual(legacyOf({ isPremium: true, premiumSource: 'play', premiumUntil: NOW - D }, NOW), false, 'Google Play scaduto non è 1.0');
  assert.strictEqual(legacyOf({ isPremium: true, stripeSubscriptionId: 'sub_1', premiumSource: 'stripe' }, NOW), false);
  assert.strictEqual(legacyOf({ legacyPremium: { at: 1 }, app2: { premium: { sub: true } } }, NOW), false, 'già spostato');
  assert.strictEqual(legacyOf(null, NOW), false);
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e.message).split('\n')[0].slice(0, 300)); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
