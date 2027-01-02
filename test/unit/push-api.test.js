// Notifiche push dell'admin (13/11, Edoardo: "le notifiche che scrivo io nell'app non appaiono nella schermata di blocco").
// api/push.js non si fida di chi lo chiama: legge shared/bt-notifs (che su Firebase scrive solo l'admin) e manda col
// servizio di Google (FCM) solo le notifiche nuove, una volta sola. Uso: node test/unit/push-api.test.js
const assert = require('assert');
const { createPush, fresh, message, TOPIC } = require('../../api/push');
let pass = 0, fail = 0;
const jobs = [];
const t = (name, fn) => jobs.push(Promise.resolve().then(fn).then(() => { pass++; console.log('PASS  ' + name); }, e => { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); }));

const NOW = Date.parse('2026-11-13T20:00:00Z');
const iso = ms => new Date(ms).toISOString();
const N = (id, minAgo, title = 'Titolo ' + id) => ({ id, title, text: 'Testo ' + id, date: iso(NOW - minAgo * 60000), read: false });

t('fresh: solo le notifiche degli ultimi 15 minuti (non quelle col futuro), le 3 più nuove, la più vecchia prima', () => {
  const list = [N('a', 60), N('b', 14), N('c', 1), N('d', -30), { id: 'x' }, null, N('e', 2), N('f', 3), N('g', 4)];
  assert.deepStrictEqual(fresh(list, NOW).map(n => n.id), ['f', 'e', 'c']);
  assert.deepStrictEqual(fresh([N('a', 60), N('b', 14)], NOW).map(n => n.id), ['b']);
  assert.deepStrictEqual(fresh(null, NOW), []);
});

t('message: tema di tutti, titolo e testo, canale, icona e colore di B&T', () => {
  const m = message(N('a', 1, 'Qualifiche tra un\'ora'));
  assert.strictEqual(m.message.topic, TOPIC);
  assert.deepStrictEqual(m.message.notification, { title: 'Qualifiche tra un\'ora', body: 'Testo a' });
  assert.strictEqual(m.message.android.priority, 'HIGH');
  assert.deepStrictEqual(m.message.android.notification, { channel_id: 'bt-news', icon: 'ic_stat_bt', color: '#FF1801' });
  assert.strictEqual(m.message.data.id, 'a');
});

// Google finto: registra le chiamate; pushlog già presi in "taken".
const fakeGoogle = ({ list = [], taken = [], fcmOk = true, days = [] } = {}) => {
  const log = { claims: [], sent: [], released: [], days, deleted: [] };
  return { log, G: {
    project: () => 'bt-demo',
    getShared: async k => { assert.strictEqual(k, 'bt-notifs'); return list; },
    claim: async (id, data) => { if (taken.includes(id)) return false; taken.push(id); log.claims.push({ id, data }); return true; },
    release: async id => { log.released.push(id); },
    createDoc: async (col, id) => { assert.strictEqual(col, 'pushday'); if (days.includes(id)) return false; days.push(id); return true; },
    delDoc: async (col, id) => { log.deleted.push(id); const i = days.indexOf(id); if (i >= 0) days.splice(i, 1); return true; },
    fcm: async m => { log.sent.push(m); return fcmOk ? { ok: true } : { ok: false, status: 403 }; },
  } };
};
const call = async (handler, method = 'POST') => {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b ? JSON.parse(b) : null; } };
  await handler({ method, headers: {} }, res);
  return res;
};

t('POST: manda la notifica nuova una volta sola (la seconda chiamata non rimanda)', async () => {
  const { G, log } = fakeGoogle({ list: [N('old', 90), N('n1', 2)] });
  const h = createPush({ google: G, now: () => NOW, env: { FIREBASE_SERVICE_ACCOUNT: '{}' } });
  const r1 = await call(h), r2 = await call(h);
  assert.deepStrictEqual(r1.body, { ok: true, sent: 1, skipped: 0 });
  assert.deepStrictEqual(r2.body, { ok: true, sent: 0, skipped: 1 });
  assert.strictEqual(log.sent.length, 1);
  assert.strictEqual(log.sent[0].message.notification.title, 'Titolo n1');
  assert.strictEqual(r1.headers['Access-Control-Allow-Origin'], '*');
});

t('2/1/2027 GET (lavoro di ogni mattina): annuncia l\'inizio di una festa una volta sola, col massimo di una al giorno', async () => {
  const run = (iso, extra = {}) => {
    const g = fakeGoogle(extra); g.G.getShared = async k => { assert.ok(['bt-races', 'bt-holidays'].includes(k), k); return (extra.docs || {})[k] || null; };
    return { ...g, h: createPush({ google: g.G, now: () => Date.parse(iso), env: { FIREBASE_SERVICE_ACCOUNT: '{}' } }) };
  };
  const b = run('2027-01-05T09:10:00Z'), r1 = await call(b.h, 'GET'), r2 = await call(b.h, 'GET');
  assert.ok(r1.body.sent === 1 && r2.body.sent === 0); const m = b.log.sent[0].message;
  assert.ok(/Befana/.test(m.notification.title) && /6 gennaio/.test(m.notification.body) && m.data.id === 'festa-befana-2027' && m.data.kind === 'festa');
  for (const d of ['2027-01-02T09:10:00Z', '2027-01-07T09:10:00Z', '2026-12-10T09:10:00Z', '2027-01-05T22:10:00Z']) { const x = run(d); await call(x.h, 'GET'); assert.strictEqual(x.log.sent.length, 0, d); }
  const busy = run('2026-12-01T09:10:00Z', { days: ['2026-12-01'] }); assert.ok((await call(busy.h, 'GET')).body.daily, 'già una oggi');
  const next = run('2026-12-02T09:10:00Z'); assert.strictEqual((await call(next.h, 'GET')).body.sent, 1, 'recupera il giorno dopo');
  const off = run('2027-01-05T09:10:00Z', { docs: { 'bt-holidays': { off: ['befana'] } } }); assert.strictEqual((await call(off.h, 'GET')).body.sent, 0, 'festa spenta');
  assert.deepStrictEqual(require('../../vercel.json').crons, [{ path: '/api/push', schedule: '0 9 * * *' }]);
});

t('niente di nuovo: non manda niente; chi chiama non può far mandare un testo suo', async () => {
  const { G, log } = fakeGoogle({ list: [N('old', 90)] });
  const r = await call(createPush({ google: G, now: () => NOW, env: { FIREBASE_SERVICE_ACCOUNT: '{}' } }));
  assert.deepStrictEqual(r.body, { ok: true, sent: 0, skipped: 0 });
  assert.strictEqual(log.sent.length, 0);
});

t('Google rifiuta l\'invio: la prenotazione si libera (si può riprovare) e l\'errore si vede', async () => {
  const { G, log } = fakeGoogle({ list: [N('n1', 1)], fcmOk: false });
  const r = await call(createPush({ google: G, now: () => NOW, env: { FIREBASE_SERVICE_ACCOUNT: '{}' } }));
  assert.strictEqual(r.statusCode, 502);
  assert.deepStrictEqual(r.body, { ok: false, reason: 'fcm', status: 403 });
  assert.deepStrictEqual(log.released, ['n1']);
});

t('senza l\'account di servizio su Vercel: 503 "config"; GET non ammesso; OPTIONS risponde per il telefono', async () => {
  const { G } = fakeGoogle();
  const noCfg = await call(createPush({ google: null, now: () => NOW, env: {} }));
  assert.strictEqual(noCfg.statusCode, 503);
  assert.strictEqual(noCfg.body.reason, 'config');
  const h = createPush({ google: G, now: () => NOW, env: { FIREBASE_SERVICE_ACCOUNT: '{}' } });
  assert.strictEqual((await call(h, 'PUT')).statusCode, 405);   // 2/1/2027: GET ora è il lavoro delle feste
  assert.strictEqual((await call(h, 'OPTIONS')).statusCode, 204);
});

// 13/12: mai tra le 22 e le 8 di Roma, al massimo una al giorno (di Roma).
const ENV = { FIREBASE_SERVICE_ACCOUNT: '{}' };
const NIGHT = Date.parse('2026-11-13T22:30:00Z');   // 23:30 a Roma
t('di notte (23:30 a Roma): niente ai telefoni, risposta quiet, nessuna prenotazione', async () => {
  const { G, log } = fakeGoogle({ list: [N('n1', 1)] });
  const list = [{ id: 'n1', title: 'T', text: 'x', date: iso(NIGHT - 60000) }];
  const g = fakeGoogle({ list });
  const r = await call(createPush({ google: g.G, now: () => NIGHT, env: ENV }));
  assert.deepStrictEqual(r.body, { ok: true, sent: 0, quiet: true });
  assert.strictEqual(g.log.sent.length + g.log.claims.length, 0);
  const early = Date.parse('2026-11-14T05:30:00Z');   // 6:30 a Roma
  const e = fakeGoogle({ list: [{ id: 'n2', title: 'T', text: 'x', date: iso(early - 60000) }] });
  assert.strictEqual((await call(createPush({ google: e.G, now: () => early, env: ENV }))).body.quiet, true);
  assert.strictEqual(log.sent.length, 0);
});

t('seconda notifica nello stesso giorno di Roma: daily, non parte; il giorno dopo parte', async () => {
  const days = [];
  const T1 = Date.parse('2026-11-13T10:00:00Z'), T2 = Date.parse('2026-11-13T17:00:00Z'), T3 = Date.parse('2026-11-14T10:00:00Z');
  const mk = (id, t) => ({ id, title: 'T' + id, text: 'x', date: iso(t - 60000) });
  const run = async (list, now) => { const g = fakeGoogle({ list, days, taken: takenAll }); const r = await call(createPush({ google: g.G, now: () => now, env: ENV })); return { r, g }; };
  const takenAll = [];
  const a = await run([mk('a', T1)], T1);
  assert.deepStrictEqual(a.r.body, { ok: true, sent: 1, skipped: 0 });
  assert.deepStrictEqual(days, ['2026-11-13']);
  assert.deepStrictEqual(a.g.log.claims[0].data.day, '2026-11-13');
  const b = await run([mk('b', T2)], T2);
  assert.deepStrictEqual(b.r.body, { ok: true, sent: 0, daily: true });
  assert.strictEqual(b.g.log.sent.length, 0);
  assert.deepStrictEqual(b.g.log.released, ['b']);
  const c = await run([mk('c', T3)], T3);
  assert.deepStrictEqual(c.r.body, { ok: true, sent: 1, skipped: 0 });
  assert.deepStrictEqual(days, ['2026-11-13', '2026-11-14']);
});

t('più notifiche nella stessa chiamata: ne parte una sola; se Google rifiuta il giorno si libera', async () => {
  const g = fakeGoogle({ list: [N('p', 3), N('q', 2)] });
  const r = await call(createPush({ google: g.G, now: () => NOW, env: ENV }));
  assert.strictEqual(r.body.sent, 1);
  assert.strictEqual(g.log.sent.length, 1);
  const bad = fakeGoogle({ list: [N('z', 1)], fcmOk: false });
  await call(createPush({ google: bad.G, now: () => NOW, env: ENV }));
  assert.deepStrictEqual(bad.log.days, [], 'giorno liberato dopo il rifiuto');
});

Promise.all(jobs).then(() => { console.log(`\n${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0); });
