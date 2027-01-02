// Voti veri del pilota/scuderia del giorno e delle pagelle (19/12): api/gp-vote.js con le richieste vere di
// api/_lib/pay.js verso un Firestore REST finto (fetch finto: gettone di Google, accounts:lookup, lettura dei documenti,
// :commit con condizioni e increment). Un voto per account, cambio di voto che sposta i conteggi, input sbagliati,
// limite di 60 al giorno, due richieste insieme che non contano doppio. Più il servizio dell'app (src/services/gpvotes.js).
// Uso: node test/unit/gp-vote-api.test.js
const assert = require('assert');
const crypto = require('crypto');
const { createGpVote, parseVote, DAILY } = require('../../api/_lib/gp-vote');
const { createGoogle } = require('../../api/_lib/pay');
const Svc = require('../../src/services/gpvotes');
let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const NOW = Date.parse('2026-12-19T20:00:00Z');
const DAY = '2026-12-19';
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'x@p.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), project_id: 'proj' });
const BASE = 'https://firestore.googleapis.com/v1/projects/proj/databases/(default)/documents';
const PRE = 'projects/proj/databases/(default)/documents/';
const VALS = { pace: 8, aggr: 7, gomme: 6, fortuna: 5, strategia: 9 };

// ── Firestore REST finto ──
const enc = v => (v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } });
const dec = v => ('integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue
  : 'nullValue' in v ? null : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])));
// "d.`33x`.n" → ["d", "33x", "n"]
function parsePath(p) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (q && c === '\\') { cur += p[++i]; continue; }
    if (c === '`') { q = !q; continue; }
    if (c === '.' && !q) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out;
}
function fakeFs({ tokens = { 'good-token-0123456789abc': { localId: 'u1', email: 'mario.rossi@gmail.com' }, 'tok-2-0123456789abcdefgh': { localId: 'u2', email: 'luigi@x.it' }, 'tok-3-0123456789abcdefgh': { localId: 'u3', email: 'anna@x.it' } }, beforeCommit = null } = {}) {
  const docs = {}, calls = [];
  let clock = 0, commits = 0;
  const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
  function commit(body) {
    for (const w of body.writes) {
      if (!w.currentDocument) continue;
      const path = w.update.name.slice(PRE.length), d = docs[path];
      if (w.currentDocument.exists === false && d) return resp(409, { error: { status: 'ALREADY_EXISTS' } });
      if (w.currentDocument.updateTime && (!d || d.updateTime !== w.currentDocument.updateTime)) return resp(400, { error: { status: 'FAILED_PRECONDITION' } });
    }
    const results = [];
    for (const w of body.writes) {
      if (w.update) { docs[w.update.name.slice(PRE.length)] = { data: dec({ mapValue: { fields: w.update.fields } }), updateTime: 't' + (++clock) }; results.push({}); continue; }
      const path = w.transform.document.slice(PRE.length);
      const d = docs[path] || (docs[path] = { data: {}, updateTime: null });
      const tr = w.transform.fieldTransforms.map(f => {
        const parts = parsePath(f.fieldPath); let at = d.data;
        parts.slice(0, -1).forEach(p => { at[p] = at[p] && typeof at[p] === 'object' ? at[p] : {}; at = at[p]; });
        const last = parts[parts.length - 1];
        at[last] = (Number(at[last]) || 0) + Number(f.increment.integerValue);
        return { integerValue: String(at[last]) };
      });
      d.updateTime = 't' + (++clock);
      results.push({ transformResults: tr });
    }
    return resp(200, { writeResults: results });
  }
  const fetchImpl = async (url, opt = {}) => {
    if (url === 'https://oauth2.googleapis.com/token') return resp(200, { access_token: 'g', expires_in: 3600 });
    const body = opt.body ? JSON.parse(opt.body) : null;
    calls.push({ url, method: opt.method || 'GET', body });
    if (/accounts:lookup$/.test(url)) { const u = tokens[body.idToken]; return u ? resp(200, { users: [u] }) : resp(400, { error: { message: 'INVALID_ID_TOKEN' } }); }
    if (url === BASE + ':commit') {
      commits++;
      if (beforeCommit) beforeCommit(commits, docs, body);
      return commit(body);
    }
    if (url.startsWith(BASE + '/') && (opt.method || 'GET') === 'GET') {
      const path = decodeURIComponent(url.slice(BASE.length + 1)), d = docs[path];
      return d ? resp(200, { name: PRE + path, fields: enc(d.data).mapValue.fields, updateTime: d.updateTime }) : resp(404, { error: { status: 'NOT_FOUND' } });
    }
    return resp(500, {});
  };
  return { docs, calls, fetchImpl, data: path => (docs[path] ? docs[path].data : null) };
}
function call(h, body, { method = 'POST', headers = {} } = {}) {
  return new Promise(resolve => {
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { resolve({ status: this.statusCode, json: s ? JSON.parse(s) : null, headers: this.headers }); } };
    h({ method, headers, body }, res);
  });
}
const make = (o = {}) => {
  const fs = fakeFs(o);
  return { fs, h: createGpVote({ fetchImpl: fs.fetchImpl, env: { FIREBASE_SERVICE_ACCOUNT: SA }, now: () => NOW }) };
};
const dotd = (extra = {}, tok = 'good-token-0123456789abc') => ({ idToken: tok, key: 'r16:RACE', kind: 'dotd', ...extra });
const rate = (driver, vals, tok = 'good-token-0123456789abc') => ({ idToken: tok, key: 'r16:RACE', kind: 'rate', driver, vals });
const commitsOf = fs => fs.calls.filter(c => c.url === BASE + ':commit' && !(c.body.writes.length === 1 && c.body.writes[0].transform && /gpvoteuse/.test(c.body.writes[0].transform.document)));

t('serve l\'accesso: senza gettone o con un gettone falso niente voto', async () => {
  const { h, fs } = make();
  const a = await call(h, { key: 'r16:RACE', kind: 'dotd', driver: 'verstappen' });
  const b = await call(h, dotd({ driver: 'verstappen' }, 'gettone-falso-123456789012345'));
  assert.deepStrictEqual([a.status, a.json], [401, { ok: false, reason: 'guest' }]);
  assert.deepStrictEqual([b.status, b.json], [401, { ok: false, reason: 'guest' }]);
  assert.strictEqual(commitsOf(fs).length, 0, 'un voto senza accesso è stato scritto');
  assert.strictEqual(fs.data('gptally/r16_RACE'), null);
});
t('anche col gettone nell\'intestazione Authorization', async () => {
  const { h } = make();
  const r = await call(h, { key: 'r16:RACE', kind: 'dotd', driver: 'verstappen' }, { headers: { authorization: 'Bearer good-token-0123456789abc' } });
  assert.strictEqual(r.json.ok, true);
  assert.deepStrictEqual(r.json.tally.d, { verstappen: 1 });
});
t('primo voto: voto privato salvato e somme in una sola scrittura, niente email', async () => {
  const { h, fs } = make();
  const r = await call(h, dotd({ driver: 'verstappen' }));
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.json, { ok: true, tally: { d: { verstappen: 1 }, t: {}, r: {}, voters: 1 } });
  assert.deepStrictEqual(fs.data('gpvote/r16_RACE__u1'), { d: 'verstappen', r: {} });
  assert.deepStrictEqual(fs.data('gptally/r16_RACE'), { d: { verstappen: 1 }, voters: 1 });
  const c = commitsOf(fs);
  assert.strictEqual(c.length, 1, 'voto e somme devono andare nello stesso :commit');
  assert.deepStrictEqual(c[0].body.writes.map(w => Object.keys(w).sort().join('+')), ['currentDocument+update', 'transform']);
  assert.deepStrictEqual(c[0].body.writes[0].currentDocument, { exists: false });
  assert.ok(!/mario|gmail/i.test(JSON.stringify(fs.calls.filter(x => !/accounts:lookup/.test(x.url))) + JSON.stringify(r.json) + JSON.stringify(fs.docs)), 'l\'email è finita nei documenti o nella risposta');
});
t('un voto per account: lo stesso voto di nuovo non conta', async () => {
  const { h, fs } = make();
  await call(h, dotd({ driver: 'verstappen' }));
  const r = await call(h, dotd({ driver: 'verstappen' }));
  assert.deepStrictEqual(r.json.tally, { d: { verstappen: 1 }, t: {}, r: {}, voters: 1 });
  assert.strictEqual(commitsOf(fs).length, 1, 'il voto ripetuto ha riscritto le somme');
});
t('cambiare voto sposta i conteggi (-1 al vecchio, +1 al nuovo); la scuderia non aggiunge un votante', async () => {
  const { h, fs } = make();
  await call(h, dotd({ driver: 'verstappen' }));
  await call(h, dotd({ driver: 'verstappen' }, 'tok-2-0123456789abcdefgh'));
  const r = await call(h, dotd({ driver: 'hamilton' }));
  assert.deepStrictEqual(r.json.tally.d, { verstappen: 1, hamilton: 1 });
  assert.strictEqual(r.json.tally.voters, 2);
  const t2 = await call(h, dotd({ team: 'ferrari' }));
  assert.deepStrictEqual(t2.json.tally.t, { ferrari: 1 });
  assert.strictEqual(t2.json.tally.voters, 2, 'votare anche la scuderia non è un votante in più');
  const t3 = await call(h, dotd({ team: 'mclaren' }));
  assert.deepStrictEqual(t3.json.tally.t, { mclaren: 1 }, 'la scuderia di prima ha ancora il voto');
  assert.deepStrictEqual(fs.data('gptally/r16_RACE').t, { ferrari: 0, mclaren: 1 });
  assert.deepStrictEqual(fs.data('gpvote/r16_RACE__u1'), { d: 'hamilton', t: 'mclaren', r: {} });
});
t('pagelle: somme per parametro e numero di voti; cambiare il voto non aggiunge un voto', async () => {
  const { h, fs } = make();
  const a = await call(h, rate('norris', VALS));
  assert.deepStrictEqual(a.json.tally.r, { norris: { n: 1, ...VALS } });
  const b = await call(h, rate('norris', { pace: 10, aggr: 7, gomme: 6, fortuna: 1, strategia: 9 }));
  assert.deepStrictEqual(b.json.tally.r.norris, { n: 1, pace: 10, aggr: 7, gomme: 6, fortuna: 1, strategia: 9 });
  const c = await call(h, rate('norris', VALS, 'tok-2-0123456789abcdefgh'));
  assert.deepStrictEqual(c.json.tally.r.norris, { n: 2, pace: 18, aggr: 14, gomme: 12, fortuna: 6, strategia: 18 });
  assert.strictEqual(c.json.tally.voters, 0, 'le pagelle non contano come votanti del pilota del giorno');
  await call(h, rate('piastri', VALS));
  assert.deepStrictEqual(Object.keys(fs.data('gpvote/r16_RACE__u1').r).sort(), ['norris', 'piastri']);
  const same = await call(h, rate('piastri', VALS));
  assert.strictEqual(same.json.tally.r.piastri.n, 1);
});
t('input sbagliati rifiutati senza scrivere nulla', async () => {
  const { h, fs } = make();
  const bad = [
    { key: 'r16', kind: 'dotd', driver: 'verstappen' }, { key: 'r16:race', kind: 'dotd', driver: 'verstappen' }, { key: 'r/16:RACE', kind: 'dotd', driver: 'verstappen' },
    { key: 'r16:RACE', kind: 'altro', driver: 'verstappen' }, { key: 'r16:RACE', kind: 'dotd' }, { key: 'r16:RACE', kind: 'dotd', driver: 'Verstappen' },
    { key: 'r16:RACE', kind: 'dotd', driver: 'x' }, { key: 'r16:RACE', kind: 'dotd', team: 'a'.repeat(25) },
    { key: 'r16:RACE', kind: 'rate', driver: 'norris' }, { key: 'r16:RACE', kind: 'rate', driver: 'norris', vals: { ...VALS, pace: 11 } },
    { key: 'r16:RACE', kind: 'rate', driver: 'norris', vals: { ...VALS, pace: 0 } }, { key: 'r16:RACE', kind: 'rate', driver: 'norris', vals: { ...VALS, pace: 7.5 } },
    { key: 'r16:RACE', kind: 'rate', driver: 'norris', vals: { pace: 8, aggr: 7, gomme: 6, fortuna: 5 } }, { key: 'r16:RACE', kind: 'rate', driver: 'norris', vals: { ...VALS, extra: 3 } },
    { key: 'r16:RACE', kind: 'rate', driver: 'norris', vals: [8, 7, 6, 5, 9] },
  ];
  for (const b of bad) {
    const r = await call(h, { idToken: 'good-token-0123456789abc', ...b });
    assert.deepStrictEqual([r.status, r.json], [400, { ok: false, reason: 'input' }], JSON.stringify(b));
  }
  assert.strictEqual(fs.calls.filter(c => c.url === BASE + ':commit').length, 0);
  assert.deepStrictEqual(parseVote({ key: 'r16:SPRINT', kind: 'rate', driver: 'norris', vals: { strategia: 9, ...VALS } }), { key: 'r16:SPRINT', kind: 'rate', driver: 'norris', vals: VALS });
});
t(`limite: al massimo ${DAILY} voti per account al giorno di Roma`, async () => {
  const { h, fs } = make();
  fs.docs[`gpvoteuse/${DAY}_u1`] = { data: { n: DAILY - 1 }, updateTime: 't0' };
  const ok = await call(h, dotd({ driver: 'verstappen' }));
  const no = await call(h, dotd({ driver: 'hamilton' }));
  const other = await call(h, dotd({ driver: 'hamilton' }, 'tok-2-0123456789abcdefgh'));
  assert.strictEqual(ok.json.ok, true);
  assert.deepStrictEqual([no.status, no.json], [429, { ok: false, reason: 'limit' }]);
  assert.strictEqual(other.json.ok, true, 'il limite di un account ha fermato un altro');
  assert.deepStrictEqual(fs.data('gpvote/r16_RACE__u1').d, 'verstappen', 'il voto oltre il limite è passato');
});
t('due richieste insieme: il voto cambiato intanto si rilegge e non conta doppio', async () => {
  // Prima del primo :commit un'altra richiesta dello stesso account ha già salvato lo stesso voto e le somme.
  const fs0 = { hit: false };
  const { h, fs } = make({ beforeCommit: (n, docs, body) => {
    if (fs0.hit || !body.writes.some(w => w.update)) return;
    fs0.hit = true;
    docs['gpvote/r16_RACE__u1'] = { data: { d: 'verstappen', r: {} }, updateTime: 'x1' };
    docs['gptally/r16_RACE'] = { data: { d: { verstappen: 1 }, voters: 1 }, updateTime: 'x2' };
  } });
  const r = await call(h, dotd({ driver: 'verstappen' }));
  assert.deepStrictEqual(r.json, { ok: true, tally: { d: { verstappen: 1 }, t: {}, r: {}, voters: 1 } });
  assert.deepStrictEqual(fs.data('gptally/r16_RACE'), { d: { verstappen: 1 }, voters: 1 }, 'contato due volte');
});
t('condizione con updateTime quando il voto c\'era già', async () => {
  const { h, fs } = make();
  await call(h, dotd({ driver: 'verstappen' }));
  await call(h, dotd({ team: 'ferrari' }));
  const c = commitsOf(fs);
  assert.ok(c[1].body.writes[0].currentDocument.updateTime, JSON.stringify(c[1].body.writes[0].currentDocument));
});
t('senza account di servizio 503; GET 405; OPTIONS 204 con CORS', async () => {
  const h0 = createGpVote({ fetchImpl: async () => { throw new Error('no'); }, env: {}, now: () => NOW });
  const a = await call(h0, dotd({ driver: 'verstappen' }));
  assert.deepStrictEqual([a.status, a.json.reason], [503, 'config']);
  const { h } = make();
  const g = await call(h, null, { method: 'GET' });
  const o = await call(h, null, { method: 'OPTIONS' });
  assert.strictEqual(g.status, 405);
  assert.strictEqual(o.status, 204);
  assert.strictEqual(o.headers['Access-Control-Allow-Origin'], '*');
});
t('Firestore che non risponde: errore, niente voto a metà', async () => {
  const fs = fakeFs();
  const broken = async (url, opt) => (url === BASE + ':commit' && /gptally/.test(opt.body) ? { ok: false, status: 500, json: async () => ({}) } : fs.fetchImpl(url, opt));
  const h = createGpVote({ fetchImpl: broken, env: { FIREBASE_SERVICE_ACCOUNT: SA }, now: () => NOW });
  const r = await call(h, dotd({ driver: 'verstappen' }));
  assert.deepStrictEqual([r.status, r.json], [502, { ok: false, reason: 'error' }]);
  assert.strictEqual(fs.data('gpvote/r16_RACE__u1'), null);
});
t('pay.js incr: percorsi con id che iniziano per cifra tra apici inversi, increment negativi', async () => {
  const fs = fakeFs();
  const G = createGoogle({ fetchImpl: fs.fetchImpl, env: { FIREBASE_SERVICE_ACCOUNT: SA }, now: () => NOW });
  assert.deepStrictEqual(await G.incr('gptally', 'k', { 'd.33x': 2, 'd.ab': -1, 'd.zero': 0 }), { ok: true });
  const w = fs.calls.find(c => c.url === BASE + ':commit').body.writes;
  assert.deepStrictEqual(w, [{ transform: { document: PRE + 'gptally/k', fieldTransforms: [{ fieldPath: 'd.`33x`', increment: { integerValue: '2' } }, { fieldPath: 'd.ab', increment: { integerValue: '-1' } }] } }]);
  assert.deepStrictEqual(fs.data('gptally/k'), { d: { '33x': 2, ab: -1 } });
});

// ── App: src/services/gpvotes.js ──
function svc({ tok = 'tok', answer, db = {}, failDb = false } = {}) {
  let now = 1000;
  const posts = [], reads = [];
  const fetchImpl = async (url, opt) => { posts.push({ url, body: JSON.parse(opt.body) }); const a = await answer(posts.length); return { json: async () => a }; };
  const dbGet = async (col, id) => { reads.push(col + '/' + id); if (failDb) throw new Error('offline'); return db[col + '/' + id] || null; };
  const s = Svc.createGpVotes({ fetchImpl, idToken: async () => tok, dbGet, now: () => now });
  return { s, posts, reads, tick: ms => { now += ms; } };
}
t('app: send manda gettone e voto al server e avvisa chi guarda le somme', async () => {
  const tally = { d: { verstappen: 3 }, t: {}, r: {}, voters: 3 };
  const { s, posts } = svc({ answer: () => ({ ok: true, tally }) });
  const seen = [];
  const off = s.listen('r16:RACE', x => seen.push(x));
  const r = await s.send({ key: 'r16:RACE', kind: 'dotd', driver: 'verstappen' });
  off();
  assert.deepStrictEqual(r, { ok: true, tally });
  assert.strictEqual(posts[0].url, Svc.API);
  assert.deepStrictEqual(posts[0].body, { idToken: 'tok', key: 'r16:RACE', kind: 'dotd', driver: 'verstappen' });
  assert.deepStrictEqual(seen, [tally]);
  assert.deepStrictEqual(s.peek('r16:RACE'), tally);
});
t('app: senza accesso niente richiesta', async () => {
  const { s, posts } = svc({ tok: null, answer: () => ({ ok: true }) });
  assert.deepStrictEqual(await s.send({ key: 'r16:RACE', kind: 'dotd', driver: 'verstappen' }), { ok: false, reason: 'guest' });
  assert.strictEqual(posts.length, 0);
});
t('app: voto non arrivato per la rete, rimandato alla lettura dopo', async () => {
  const { s, posts } = svc({ answer: n => { if (n === 1) throw new Error('rete'); return { ok: true, tally: { d: { hamilton: 1 } } }; } });
  const r = await s.send({ key: 'r16:RACE', kind: 'dotd', driver: 'hamilton' });
  assert.deepStrictEqual(r, { ok: false, reason: 'rete' });
  await s.tally('r16:RACE');
  assert.strictEqual(posts.length, 2, 'il voto non è stato rimandato');
  await s.tally('r16:RACE', { force: true });
  assert.strictEqual(posts.length, 2, 'il voto arrivato è stato rimandato di nuovo');
});
t('app: somme da gptally al massimo ogni 60 secondi; se non si leggono, quelle di prima', async () => {
  const db = { 'gptally/r16_RACE': { d: { verstappen: 2, x: 5, leclerc: 0 }, r: { norris: { n: 3, pace: 24, aggr: 21, gomme: 18, fortuna: 15, strategia: 27 } }, voters: 2 } };
  const v = svc({ db });
  const a = await v.s.tally('r16:RACE');
  assert.deepStrictEqual(a.d, { verstappen: 2 }, 'id non validi o a zero');
  await v.s.tally('r16:RACE'); v.tick(59000); await v.s.tally('r16:RACE');
  assert.deepStrictEqual(v.reads, ['gptally/r16_RACE']);
  v.tick(2000); await v.s.tally('r16:RACE');
  assert.strictEqual(v.reads.length, 2);
  const none = svc({ failDb: true });
  assert.strictEqual(await none.s.tally('r16:RACE'), null, 'somme inventate quando non si leggono');
  const empty = svc();
  assert.deepStrictEqual(await empty.s.tally('r9:RACE'), { d: {}, t: {}, r: {}, voters: 0 }, 'sessione senza voti');
});
t('app: percentuali e medie solo con almeno 3 voti, mai inventate', () => {
  const T = { d: { verstappen: 2, hamilton: 1 }, t: { ferrari: 1 }, r: { norris: { n: 3, pace: 24, aggr: 21, gomme: 20, fortuna: 3, strategia: 30 }, piastri: { n: 2, pace: 20, aggr: 20, gomme: 20, fortuna: 20, strategia: 20 } } };
  assert.deepStrictEqual(Svc.dotdShares(T, 'driver'), { total: 3, list: [{ id: 'verstappen', n: 2, pct: 66.7 }, { id: 'hamilton', n: 1, pct: 33.3 }] });
  assert.deepStrictEqual(Svc.dotdShares(T, 'team'), { total: 1, list: [{ id: 'ferrari', n: 1, pct: 100 }] });
  assert.deepStrictEqual(Svc.dotdShares(null, 'driver'), { total: 0, list: [] });
  assert.deepStrictEqual(Svc.ratingOf(T, 'norris'), { n: 3, avg: { pace: 8, aggr: 7, gomme: 6.7, fortuna: 1, strategia: 10 } });
  assert.deepStrictEqual(Svc.ratingOf(T, 'piastri'), { n: 2, avg: null });
  assert.deepStrictEqual(Svc.ratingOf(null, 'norris'), { n: 0, avg: null });
  assert.strictEqual(Svc.MIN_VOTES, 3);
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
