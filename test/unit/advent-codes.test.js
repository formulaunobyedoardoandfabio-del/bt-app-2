// 6/12 (Edoardo): codici della griglia dell'Avvento sul server (api/promo.js, azioni "avvento" e "riscatta") con un
// Google finto in memoria, il servizio dell'app (src/services/f1pass.js) e il calcolo dei giorni (BtPromo.addDays).
// Il 24 un codice per sé; due caselle a caso un codice da regalare che chi l'ha trovato non può usare, una volta sola.
// Uso: node test/unit/advent-codes.test.js
const assert = require('assert');
const { createPromo } = require('../../api/promo');
const { createPass } = require('../../src/services/f1pass');
const A = require('../../src/logic/advent');
const PR = require('../../src/logic/promo');

let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); } };
const DAY = 864e5, DEC24 = Date.parse('2026-12-24T09:00:00Z'), DEC3 = Date.parse('2026-12-03T09:00:00Z');
const USERS = { u1: { email: 'Mario@Esempio.it', created: 1 }, u2: { email: 'luigi@esempio.it', created: 1 } };
const tok = uid => 'tok-' + uid + '-0123456789abcdef';

function fakeGoogle({ adminCodes = [] } = {}) {
  const db = { avvento: {}, advcode: {}, advuse: {}, shared: { 'bt-promo': { codes: adminCodes } } };
  return {
    db,
    getDoc: async (c, id) => (db[c] && db[c][id] ? JSON.parse(JSON.stringify(db[c][id])) : null),
    putDoc: async (c, id, d) => { db[c][id] = { ...d }; return true; },
    createDoc: async (c, id, d) => { if (db[c][id]) return false; db[c][id] = { ...d }; return true; },
    delDoc: async (c, id) => { delete db[c][id]; return true; },
    userOfToken: async x => { const uid = Object.keys(USERS).find(k => tok(k) === x); return uid ? { uid, ...USERS[uid] } : null; },
  };
}
function call(handler, body) {
  return new Promise(resolve => {
    const req = { method: 'POST', body };
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { resolve({ status: this.statusCode, body: s ? JSON.parse(s) : null }); } };
    handler(req, res);
  });
}

(async () => {
  await t('il 24 dà un codice per sé: sempre lo stesso, salvato solo sul server; prima del giorno o in una casella vuota niente', async () => {
    const G = fakeGoogle(), h = createPromo({ google: G, now: () => DEC24 });
    const r = (await call(h, { action: 'avvento', box: 24, idToken: tok('u1') })).body;
    assert(r.ok && PR.CODE_RE.test(r.code) && r.kind === 'self' && r.days === A.DAYS.self, JSON.stringify(r));
    assert.strictEqual((await call(h, { action: 'avvento', box: 24, idToken: tok('u1') })).body.code, r.code, 'di nuovo: stesso codice');
    assert.strictEqual(G.db.advcode[r.code].uid, 'u1');
    const early = createPromo({ google: fakeGoogle(), now: () => DEC3 });
    assert.strictEqual((await call(early, { action: 'avvento', box: 24, idToken: tok('u1') })).body.reason, 'presto');
    const empty = A.FREE.find(n => !A.giftBoxes(A.seedOf(USERS.u1.email), 2026).includes(n));
    assert.strictEqual((await call(h, { action: 'avvento', box: empty, idToken: tok('u1') })).body.reason, 'casella');
    assert.strictEqual((await call(h, { action: 'avvento', box: 1, idToken: tok('u1') })).body.reason, 'casella', 'casella di un pilota');
    assert.strictEqual((await call(h, { action: 'avvento', box: 24, idToken: 'falso-0123456789abcdefgh' })).status, 401);
  });

  await t('codice per sé: lo usa solo chi l\'ha trovato, una volta', async () => {
    const G = fakeGoogle(), h = createPromo({ google: G, now: () => DEC24 });
    const { code } = (await call(h, { action: 'avvento', box: 24, idToken: tok('u1') })).body;
    assert.strictEqual((await call(h, { action: 'riscatta', code, idToken: tok('u2') })).body.reason, 'altro');
    assert.deepStrictEqual((await call(h, { action: 'riscatta', code, idToken: tok('u1') })).body, { ok: true, days: A.DAYS.self, kind: 'self' });
    assert.strictEqual((await call(h, { action: 'riscatta', code, idToken: tok('u1') })).body.reason, 'usato');
  });

  await t('codice da regalare: chi l\'ha trovato no, un amico sì, una volta sola; le caselle sono quelle dell\'account', async () => {
    const G = fakeGoogle(), h = createPromo({ google: G, now: () => DEC24 });
    const [g1, g2] = A.giftBoxes(A.seedOf(USERS.u1.email), 2026);
    const a = (await call(h, { action: 'avvento', box: g1, idToken: tok('u1') })).body, b = (await call(h, { action: 'avvento', box: g2, idToken: tok('u1') })).body;
    assert(a.ok && b.ok && a.kind === 'regalo' && a.code !== b.code, JSON.stringify([a, b]));
    assert.strictEqual((await call(h, { action: 'riscatta', code: a.code, idToken: tok('u1') })).body.reason, 'tuo');
    assert.deepStrictEqual((await call(h, { action: 'riscatta', code: a.code, idToken: tok('u2') })).body, { ok: true, days: A.DAYS.regalo, kind: 'regalo' });
    assert.strictEqual((await call(h, { action: 'riscatta', code: a.code, idToken: tok('u2') })).body.reason, 'preso');
    assert.strictEqual((await call(h, { action: 'riscatta', code: '123456', idToken: tok('u2') })).body.reason, 'nessuno');
  });

  await t('mai un codice uguale a uno dell\'admin; il vecchio codice dei nuovi account funziona come prima', async () => {
    const G = fakeGoogle({ adminCodes: [{ code: '111111', to: PR.OPEN, days: 3, fresh: 7, at: 1 }] });
    const orig = Math.random;
    let k = 0;
    Math.random = () => (k++ < 2 ? (111111 - 100000) / 900000 : orig());   // le prime estrazioni cadono sul codice dell'admin
    try {
      const h = createPromo({ google: G, now: () => DEC24 });
      const r = (await call(h, { action: 'avvento', box: 24, idToken: tok('u1') })).body;
      assert(r.ok && r.code !== '111111', JSON.stringify(r));
    } finally { Math.random = orig; }
    const h2 = createPromo({ google: G, now: () => DEC24 });
    assert.strictEqual((await call(h2, { code: '111111', idToken: tok('u1'), device: 'zz' })).body.reason, 'device', 'senza azione resta il controllo del telefono');
  });

  await t('servizio dell\'app: advent e adventRedeem parlano col server senza ID del telefono; giorni sommati ai precedenti', async () => {
    const G = fakeGoogle(), h = createPromo({ google: G, now: () => DEC24 });
    const fetchImpl = async (url, o) => ({ json: async () => (await call(h, JSON.parse(o.body))).body });
    const P = createPass({ plugin: () => null, fetchImpl });
    const r = await P.advent(24, tok('u1'));
    assert(r.ok && PR.CODE_RE.test(r.code) && r.days === A.DAYS.self, JSON.stringify(r));
    assert.deepStrictEqual(await P.adventRedeem(r.code, tok('u1')), { ok: true, days: A.DAYS.self, kind: 'self' });
    assert.deepStrictEqual(await P.adventRedeem(r.code, tok('u1')), { ok: false, why: 'usato' });
    assert.deepStrictEqual(await P.advent(24, null), { ok: false, why: 'rete' });
    const now = DEC24, mine = PR.addDays({ until: now + 2 * DAY, used: ['222222'] }, r.code, 7, now);
    assert.strictEqual(mine.until, now + 9 * DAY);
    assert.deepStrictEqual(mine.used, ['222222', r.code]);
    assert.strictEqual(PR.addDays(null, r.code, 7, now).until, now + 7 * DAY);
  });

  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
