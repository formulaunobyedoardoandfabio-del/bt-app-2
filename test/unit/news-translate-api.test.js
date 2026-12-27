// Notizie in inglese (20/12): api/news-translate.js con fetch finto (Groq e Cloudflare) e Firestore finto (account, notizie,
// documento delle traduzioni, contatori). Solo notizie vere dell'admin, mai testo dal telefono; solo Groq e Cloudflare (mai
// Gemini né OpenAI); al massimo 3 notizie a chiamata; tetti per account e per giorno; traduzione sbagliata (rimasta italiana,
// vuota) scartata e riprovata col fornitore dopo; documento riscritto solo se non è cambiato (due telefoni insieme).
// Più la logica (src/logic/news-i18n.js) e il servizio dell'app (src/services/news-translate.js).
// Uso: node test/unit/news-translate-api.test.js
const assert = require('assert');
const { createNewsTranslate, PER_CALL, USER_CALLS_DAILY } = require('../../api/_lib/news-translate');
const NI = require('../../src/logic/news-i18n');
const Svc = require('../../src/services/news-translate');
const { setupWindow } = require('./node-window');
let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const NOW = Date.parse('2026-12-20T10:00:00Z');
const DAY = '2026-12-20';
const KEYS = { GROQ_API_KEY: 'g', Cloudfare: 'c', CLOUDFLARE_ACCOUNT_ID: 'acc' };
const ALL_KEYS = { ...KEYS, Gemini_API_Key: 'm', ChatGPT_API_Key: 'o' };

// Notizie come le salva l'app (Firestore: title, summary, content, category, published, date).
const ART = (id, title, summary, content, extra = {}) => ({ id, title, summary, content, category: 'GARA', author: 'Team B&T', image: '', published: true, date: '2026-12-1' + id.slice(-1) + 'T10:00:00', ...extra });
const A = [
  ART('a1', 'Norris vince il GP di Baku', 'Una gara piena di colpi di scena.', "Lando Norris ha vinto il Gran Premio dell'Azerbaigian davanti a Leclerc e Verstappen.\n\nLa gara è stata decisa negli ultimi giri dopo una safety car."),
  ART('a2', 'Leclerc in pole a Monza', 'Prima fila tutta Ferrari.', "Charles Leclerc ha conquistato la pole position a Monza davanti al compagno di squadra.\n\nIl tempo migliore è arrivato nell'ultimo tentativo del Q3."),
  ART('a3', 'Antonelli campione del mondo', 'Il più giovane di sempre.', "Kimi Antonelli è campione del mondo a fine 2026: un titolo che nessuno si aspettava a inizio stagione.\n\nLa Mercedes ha festeggiato nel box fino a tardi."),
  ART('a4', 'Il mercato piloti si accende', 'Voci e conferme per il 2027.', "Il mercato piloti entra nel vivo: diverse squadre hanno già confermato la formazione per il prossimo anno.\n\nResta aperto il sedile della Cadillac."),
  ART('a5', 'Nuovo regolamento tecnico', 'Cosa cambia dal 2027.', "La FIA ha pubblicato le bozze del nuovo regolamento tecnico con importanti novità sulle power unit.\n\nLe squadre hanno tempo fino a marzo per i commenti."),
];
const EN = {
  'Norris vince il GP di Baku': ['Norris wins the Baku GP', 'A race full of twists.', 'Lando Norris won the Azerbaijan Grand Prix ahead of Leclerc and Verstappen.\n\nThe race was decided in the final laps after a safety car.'],
  'Leclerc in pole a Monza': ['Leclerc on pole at Monza', 'An all-Ferrari front row.', 'Charles Leclerc took pole position at Monza ahead of his teammate.\n\nThe best time came on the last attempt of Q3.'],
  'Antonelli campione del mondo': ['Antonelli is world champion', 'The youngest ever.', "Kimi Antonelli is world champion at the end of 2026: a title nobody expected at the start of the season.\n\nMercedes celebrated in the garage until late."],
  'Il mercato piloti si accende': ['The driver market heats up', 'Rumors and confirmations for 2027.', 'The driver market is getting serious: several teams have already confirmed their line-up for next year.\n\nThe Cadillac seat is still open.'],
  'Nuovo regolamento tecnico': ['New technical regulations', 'What changes from 2027.', 'The FIA has published the drafts of the new technical regulations with important changes to the power units.\n\nTeams have until March to comment.'],
};
const reply = (a, [ti, su, bo]) => `###TITLE\n${ti}\n###SUMMARY\n${su}\n###BODY\n${bo}`;
const answerFor = body => {
  const user = body.messages[1].content, title = /###TITLE\n(.*)\n/.exec(user)[1];
  const tr = EN[title];
  return tr ? `###TITLE\n${tr[0]}\n###SUMMARY\n${tr[1]}\n###BODY\n${tr[2]}` : null;
};

// ── Firestore finto (le funzioni di createGoogle che usa la funzione) ──
function fakeGoogle({ arts = A, admin = false, tokens = { 'good-token': { uid: 'u1', email: 'mario.rossi@gmail.com', disabled: false } }, cache = null, noNews = false } = {}) {
  const docs = {}, counters = {}, writes = [];
  let clock = 0, beforePut = null;
  if (!noNews) docs['shared/bt-news'] = { data: { __arr: arts }, updateTime: 't0' };
  if (cache) docs['shared/bt-news-en'] = { data: cache, updateTime: 't-cache' };
  const g = {
    docs, counters, writes,
    onPut(fn) { beforePut = fn; },
    async userOfToken(tok) { return tokens[tok] || null; },
    async getDoc(col, id) { if (col === 'admins') return admin && id === 'mario.rossi@gmail.com' ? { ruolo: 'admin' } : null; const d = docs[col + '/' + id]; return d ? JSON.parse(JSON.stringify(d.data)) : null; },
    async getDocMeta(col, id) { const d = docs[col + '/' + id]; return d ? { data: JSON.parse(JSON.stringify(d.data)), updateTime: d.updateTime } : null; },
    async bump(col, id) { const k = col + '/' + id; counters[k] = (counters[k] || 0) + 1; return counters[k]; },
    async incr(col, id, deltas, { put } = {}) {
      assert.deepStrictEqual(deltas, {}, 'la funzione non somma niente');
      if (beforePut) { const f = beforePut; beforePut = null; f(g); }
      const key = put.col + '/' + put.id, d = docs[key];
      if ((put.updateTime ? !d || d.updateTime !== put.updateTime : !!d)) return { ok: false, reason: 'changed' };
      docs[key] = { data: JSON.parse(JSON.stringify(put.data)), updateTime: 't' + (++clock) };
      writes.push(key);
      return { ok: true };
    },
  };
  return g;
}
// fail: { groq: 429 | 'throw' | 'empty' | 'italian' | 'garbage', cloudflare: ... }; ogni risposta buona traduce con EN
function fakeFetch(fail = {}) {
  const calls = [];
  const which = url => (/groq/.test(url) ? 'groq' : /cloudflare/.test(url) ? 'cloudflare' : /generativelanguage/.test(url) ? 'gemini' : /openai\.com/.test(url) ? 'openai' : '?');
  const fn = async (url, opts) => {
    const id = which(url);
    if (opts.method === 'GET') return { ok: false, status: 500, json: async () => ({}) };   // elenco dei modelli non letto: modelli di serie
    const body = JSON.parse(opts.body);
    calls.push({ id, url, model: body.model, body });
    const f = typeof fail[id] === 'function' ? fail[id](calls.filter(c => c.id === id).length, body) : fail[id];
    if (f === 'throw') throw new Error('timeout');
    if (typeof f === 'number') return { ok: false, status: f, text: async () => 'x', json: async () => ({}) };
    const ok = c => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: c } }] }) });
    if (f === 'empty') return ok('');
    if (f === 'italian') return ok(`###TITLE\n${/###TITLE\n(.*)\n/.exec(body.messages[1].content)[1]}\n###SUMMARY\nQuesta è la gara che ha deciso il campionato della squadra.\n###BODY\nIl pilota ha vinto la gara con un vantaggio che non è mai stato in discussione per tutto il weekend.`);
    if (f === 'garbage') return ok("Sure, here's the translation: it was great.");
    const out = answerFor(body);
    return out ? ok(out) : { ok: false, status: 500, text: async () => 'no', json: async () => ({}) };
  };
  return { fn, calls };
}
function mock(method = 'POST', token = 'good-token', body = {}) {
  const res = { statusCode: 0, headers: {}, body: '', setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b || ''; } };
  const req = { method, headers: token ? { authorization: 'Bearer ' + token } : {}, body };
  return { req, res, out: () => (res.body ? JSON.parse(res.body) : null) };
}
const mk = (o = {}) => {
  const f = o.fetch || fakeFetch(o.fail || {}), g = o.google || fakeGoogle(o.g || {});
  const h = createNewsTranslate({ fetchImpl: f.fn, env: o.env || KEYS, now: () => NOW, google: g, log: () => {} });
  return { h, f, g };
};
const call = async (h, token = 'good-token', method = 'POST') => { const m = mock(method, token); await h(m.req, m.res); return { status: m.res.statusCode, ...m.out(), _res: m.res }; };
const itemsOf = g => (g.docs['shared/bt-news-en'] && g.docs['shared/bt-news-en'].data.items) || {};
const hosts = f => [...new Set(f.calls.map(c => c.id))];

// ── La logica ──
t('impronta: stessa per il formato dell\'app e quello salvato, cambia con il testo', () => {
  const store = A[0], app = { id: 'a1', title: store.title, excerpt: store.summary, body: store.content };
  assert.strictEqual(NI.hashOf(store), NI.hashOf(app));
  assert.match(NI.hashOf(store), /^[0-9a-f]{8}$/);
  assert.notStrictEqual(NI.hashOf(store), NI.hashOf({ ...store, content: store.content + '.' }));
  assert.notStrictEqual(NI.hashOf(store), NI.hashOf({ ...store, title: 'Altro' }));
  assert.strictEqual(NI.hashOf(null), NI.hashOf({}), 'senza notizia: impronta del vuoto, mai un errore');
});

t('da tradurre: pubblicate, le più nuove, non troppo lunghe; il resto no', () => {
  const many = Array.from({ length: 45 }, (_, i) => ART('n' + i, 'Titolo ' + i, 'x', 'testo', { date: new Date(Date.parse('2026-01-01') + i * 864e5).toISOString() }));
  const out = NI.candidates([...many, ART('bozza', 'Bozza', '', 'x', { published: false }), ART('lunga', 'Lunga', '', 'x'.repeat(9000)), ART('senza titolo', '', '', 'x'), { id: 'a b', title: 'id strano' }, null, 'x']);
  assert.strictEqual(out.length, NI.MAX_ITEMS);
  assert.strictEqual(out[0].id, 'n44', 'la più nuova per prima');
  assert.ok(!out.some(a => ['bozza', 'lunga', 'a b'].includes(a.id)));
  assert.deepStrictEqual(NI.candidates(undefined), []);
});

t('cleanItems: solo traduzioni complete e con impronta valida', () => {
  const ok = { h: '0123abcd', title: 'T', excerpt: 'E', body: 'B' };
  const out = NI.cleanItems({ items: { a1: ok, 'id strano': ok, a2: { ...ok, h: 'XYZ' }, a3: { ...ok, title: '' }, a4: { ...ok, body: 5 }, a5: null, a6: 'x', a7: { ...ok, excerpt: 'e'.repeat(1001) } } });
  assert.deepStrictEqual(Object.keys(out), ['a1']);
  assert.deepStrictEqual(NI.cleanItems(null), {}); assert.deepStrictEqual(NI.cleanItems({ items: [1] }), {}); assert.deepStrictEqual(NI.cleanItems({}), {});
});

t('apply: la traduzione si vede solo se è del testo di adesso; il tempo è inglese per tutte', () => {
  const app = A.map(a => ({ id: a.id, title: a.title, excerpt: a.summary, body: a.content, time: '2 h fa', date: a.date, cat: 'GARA' }));
  const items = { a1: { h: NI.hashOf(A[0]), title: 'Norris wins', excerpt: 'Twists.', body: 'Body.' }, a2: { h: 'deadbeef', title: 'Vecchia', excerpt: '', body: '' } };
  const out = NI.apply(app, items, { now: NOW, relTime: () => '2 h ago' });
  assert.deepStrictEqual([out[0].title, out[0].excerpt, out[0].body, out[0].time, out[0].tr], ['Norris wins', 'Twists.', 'Body.', '2 h ago', 'en']);
  assert.strictEqual(out[1].title, A[1].title, 'traduzione di un testo che è cambiato: si vede l\'italiano');
  assert.strictEqual(out[1].time, '2 h ago'); assert.strictEqual(out[1].tr, undefined);
  assert.strictEqual(out[2].title, A[2].title);
  assert.strictEqual(app[0].title, A[0].title, 'l\'originale non si tocca');
  assert.deepStrictEqual(NI.apply(null, {}, {}), []);
  assert.strictEqual(NI.apply([app[2]], {}, {})[0], app[2], 'senza relTime niente cambia');
});

t('risposta dell\'AI: buona, con i blocchi in disordine o con ``` e premessa; scartata se vuota, tagliata, italiana, rifiuto', () => {
  const a = A[0], good = reply(a, EN[a.title]);
  assert.deepStrictEqual(NI.parseTranslation(good, a), { title: EN[a.title][0], excerpt: EN[a.title][1], body: EN[a.title][2] });
  assert.ok(NI.parseTranslation('Here you go:\n```\n' + good + '\n```', a), 'recinto di codice e premessa');
  assert.ok(NI.parseTranslation(good.replace(/###TITLE/, '### TITLE').replace(/\n/g, '\r\n'), a), 'a capo di Windows e spazi nel segnalino');
  assert.strictEqual(NI.parseTranslation('', a), null);
  assert.strictEqual(NI.parseTranslation('Ecco la traduzione senza blocchi', a), null);
  assert.strictEqual(NI.parseTranslation(good.replace(/###BODY[\s\S]*$/, '###BODY\n'), a), null, 'testo vuoto');
  assert.strictEqual(NI.parseTranslation(good.replace(/###SUMMARY\n.*\n/, '###SUMMARY\n\n'), a), null, 'riassunto vuoto con un riassunto italiano');
  assert.strictEqual(NI.parseTranslation(reply(a, [EN[a.title][0], EN[a.title][1], 'Short.']), a), null, 'troppo corto rispetto all\'italiano');
  assert.strictEqual(NI.parseTranslation(reply(a, [a.title, a.summary, a.content]), a), null, 'rimasto italiano');
  assert.strictEqual(NI.parseTranslation(reply(a, [EN[a.title][0], EN[a.title][1], "I'm sorry, I cannot translate this text because it is too long for me to handle properly right now."]), a), null, 'rifiuto');
  assert.strictEqual(NI.parseTranslation(reply(a, ['A '.repeat(200), EN[a.title][1], EN[a.title][2]]), a), null, 'titolo lunghissimo');
  const noSum = { ...a, summary: '' };
  assert.ok(NI.parseTranslation('###TITLE\nNorris wins\n###SUMMARY\n\n###BODY\n' + EN[a.title][2], noSum), 'senza riassunto italiano va bene vuoto');
  assert.strictEqual(NI.parseTranslation('###TITLE\nNorris wins\n###SUMMARY\nInvented summary.\n###BODY\n' + EN[a.title][2], noSum), null, 'riassunto inventato');
});

t('richiesta all\'AI: il prompt chiede di tenere i nomi e gli a capo; il testo italiano è nel messaggio', () => {
  const m = NI.buildMessages(A[0]);
  assert.strictEqual(m[0].role, 'system'); assert.match(m[0].content, /B&T/); assert.match(m[0].content, /line break/);
  assert.strictEqual(m[1].content, `###TITLE\n${A[0].title}\n###SUMMARY\n${A[0].summary}\n###BODY\n${A[0].content}`);
});

// ── La funzione ──
t('ospite o gettone falso: guest, nessuna richiesta all\'AI; metodo sbagliato 405; OPTIONS 204; senza configurazione 503', async () => {
  const { h, f } = mk();
  assert.deepStrictEqual(await call(h, null).then(({ status, ok, reason }) => ({ status, ok, reason })), { status: 200, ok: false, reason: 'guest' });
  assert.strictEqual((await call(h, 'falso')).reason, 'guest');
  assert.strictEqual((await call(h, 'good-token', 'GET')).status, 405);
  const o = mock('OPTIONS'); await h(o.req, o.res); assert.strictEqual(o.res.statusCode, 204);
  assert.strictEqual(f.calls.length, 0);
  const noCfg = createNewsTranslate({ fetchImpl: f.fn, env: KEYS, now: () => NOW, google: null });
  const m = mock(); await noCfg(m.req, m.res);
  assert.strictEqual(m.res.statusCode, 503); assert.strictEqual(m.out().reason, 'config');
  const dis = mk({ g: { tokens: { 'd-token': { uid: 'u9', email: 'x@y.it', disabled: true }, 'n-token': { uid: 'u8', email: null, disabled: false } } } });
  assert.strictEqual((await call(dis.h, 'd-token')).reason, 'guest', 'account disattivato'); assert.strictEqual((await call(dis.h, 'n-token')).reason, 'guest', 'senza email');
});

t('nessuna chiave: none; l\'admin vede perché, gli altri no', async () => {
  const a = mk({ env: {} }), r = await call(a.h);
  assert.deepStrictEqual([r.ok, r.reason, r.diag], [false, 'none', undefined]);
  const b = mk({ env: {}, g: { admin: true } }), rb = await call(b.h);
  assert.ok(rb.diag.some(x => /Groq: no-key/.test(x)) && rb.diag.some(x => /Cloudflare: no-key/.test(x)), JSON.stringify(rb.diag));
  assert.strictEqual(a.f.calls.length, 0);
});

t('prima chiamata: le 3 notizie più nuove tradotte e salvate; seconda: le altre 2; terza: niente da fare e niente AI', async () => {
  const { h, f, g } = mk();
  const r1 = await call(h);
  assert.deepStrictEqual([r1.ok, r1.done, r1.pending, r1.diag], [true, PER_CALL, 2, undefined]);
  assert.deepStrictEqual(Object.keys(itemsOf(g)).sort(), ['a3', 'a4', 'a5'], 'le più nuove: a5, a4, a3 (date più alte)');
  const it = itemsOf(g).a5;
  assert.deepStrictEqual([it.h, it.title, it.excerpt], [NI.hashOf(A[4]), 'New technical regulations', 'What changes from 2027.']);
  assert.strictEqual(g.docs['shared/bt-news-en'].data.at, NOW);
  assert.strictEqual(g.writes.length, 3, 'una scrittura dopo ogni notizia: se la funzione si ferma, quelle fatte restano');
  const r2 = await call(h);
  assert.deepStrictEqual([r2.done, r2.pending], [2, 0]);
  assert.deepStrictEqual(Object.keys(itemsOf(g)).sort(), ['a1', 'a2', 'a3', 'a4', 'a5']);
  const n = f.calls.length, r3 = await call(h);
  assert.deepStrictEqual([r3.ok, r3.done, r3.pending], [true, 0, 0]);
  assert.strictEqual(f.calls.length, n, 'niente da tradurre: nessuna richiesta all\'AI');
  // Quello che arriva al telefono: dal documento alle notizie in inglese
  const app = NI.apply(A.map(a => ({ id: a.id, title: a.title, excerpt: a.summary, body: a.content, date: a.date })), NI.cleanItems(g.docs['shared/bt-news-en'].data), { relTime: () => 'x' });
  assert.deepStrictEqual(app.map(a => a.title), ['Norris wins the Baku GP', 'Leclerc on pole at Monza', 'Antonelli is world champion', 'The driver market heats up', 'New technical regulations']);
});

t('solo Groq e poi Cloudflare: mai Gemini né OpenAI, anche con le loro chiavi; il testo da tradurre viene dalle notizie del server', async () => {
  const { h, f } = mk({ env: ALL_KEYS, fail: { groq: 500, cloudflare: 'throw' } });
  const r = await call(h);
  assert.strictEqual(r.done, 0);
  assert.deepStrictEqual(hosts(f).sort(), ['cloudflare', 'groq'], 'solo i due gratuiti');
  const m = f.calls[0].body.messages;
  assert.strictEqual(m[1].content.split('\n')[1], A[4].title, 'la notizia più nuova, letta dal server');
  assert.ok(f.calls.filter(c => c.id === 'cloudflare').every(c => c.url.includes('/accounts/acc/')), 'Cloudflare con l\'account di Vercel');
  assert.ok(f.calls.filter(c => c.id === 'cloudflare').length > 0 && f.calls.filter(c => c.id === 'groq').length > 0, 'prima Groq, poi Cloudflare');
  assert.ok(f.calls.every(c => c.body.temperature <= 0.2 && c.body.max_tokens >= 2000), 'poca fantasia, spazio per un articolo intero');
});

t('Groq non risponde (429): si passa a Cloudflare e la traduzione c\'è', async () => {
  const { h, f, g } = mk({ fail: { groq: 429 } });
  const r = await call(h);
  assert.strictEqual(r.done, 3);
  assert.ok(f.calls.some(c => c.id === 'groq') && f.calls.some(c => c.id === 'cloudflare'));
  assert.ok(f.calls.filter(c => c.id === 'groq').length <= 6, 'al massimo due modelli per notizia: ' + f.calls.filter(c => c.id === 'groq').length);
  assert.strictEqual(Object.keys(itemsOf(g)).length, 3);
});

t('risposta rimasta italiana, vuota o senza blocchi: scartata, ci prova il fornitore dopo; mai salvata', async () => {
  for (const bad of ['italian', 'empty', 'garbage']) {
    const { h, f, g } = mk({ fail: { groq: bad } });
    const r = await call(h);
    assert.strictEqual(r.done, 3, bad);
    assert.ok(f.calls.some(c => c.id === 'cloudflare'), bad);
    Object.values(itemsOf(g)).forEach(x => assert.ok(!/gara che ha deciso|non è mai stato/.test(x.excerpt + x.body), 'testo italiano salvato (' + bad + ')'));
  }
  const all = mk({ fail: { groq: 'italian', cloudflare: 'italian' } }), r = await call(all.h);
  assert.deepStrictEqual([r.ok, r.done, r.pending], [true, 0, 5]);
  assert.strictEqual(all.g.writes.length, 0, 'niente da salvare: nessuna scrittura');
});

t('l\'admin cambia una notizia: la traduzione di prima non vale e si rifà; una notizia tolta sparisce dal documento', async () => {
  const { h, g } = mk();
  await call(h); await call(h);
  assert.strictEqual(Object.keys(itemsOf(g)).length, 5);
  const edited = { ...A[0], content: A[0].content + '\n\nAggiornamento: Norris squalificato? No, tutto regolare dopo i controlli della FIA sulla monoposto.' };
  EN[edited.title] = EN[A[0].title].map((x, i) => (i === 2 ? x + '\n\nUpdate: Norris disqualified? No, all clear after the FIA checks on the car.' : x));
  g.docs['shared/bt-news'].data.__arr = [edited, ...A.slice(2)];   // a2 tolta
  const r = await call(h);
  assert.deepStrictEqual([r.done, r.pending], [1, 0]);
  assert.strictEqual(itemsOf(g).a1.h, NI.hashOf(edited));
  assert.ok(/Update: Norris/.test(itemsOf(g).a1.body));
  assert.ok(!('a2' in itemsOf(g)), 'la notizia tolta non resta nel documento');
  EN[A[0].title] = EN[A[0].title].slice(0, 3).map((x, i) => (i === 2 ? x.split('\n\nUpdate')[0] : x));
});

t('due telefoni insieme: se il documento cambia mentre si scrive si rilegge e si uniscono; non si perde niente', async () => {
  const g = fakeGoogle(), { h } = mk({ google: g });
  g.onPut(gg => { gg.docs['shared/bt-news-en'] = { data: { items: { a1: { h: NI.hashOf(A[0]), title: 'Altro telefono', excerpt: 'x', body: 'y' } }, at: 1 }, updateTime: 'other' }; });
  const r = await call(h);
  assert.strictEqual(r.ok, true); assert.strictEqual(r.done, 3);
  assert.deepStrictEqual(Object.keys(itemsOf(g)).sort(), ['a1', 'a3', 'a4', 'a5'], 'la traduzione dell\'altro telefono resta');
  assert.strictEqual(itemsOf(g).a1.title, 'Altro telefono');
  const stubborn = fakeGoogle(); const orig = stubborn.incr; stubborn.incr = async (...a) => { await orig(...a); return { ok: false, reason: 'changed' }; };
  stubborn.incr = async () => ({ ok: false, reason: 'changed' });
  const s = mk({ google: stubborn }); const rs = await call(s.h);
  assert.deepStrictEqual([rs.ok, rs.reason], [false, 'firestore'], 'dopo 3 tentativi si arrende senza perdere nulla');
});

t('limite di 30 chiamate al giorno per account; tetto di 150 notizie al giorno (NEWS_TR_DAILY_MAX); il giorno è quello di Roma', async () => {
  const a = mk(); a.g.counters['trcalls/' + DAY + '_u1'] = USER_CALLS_DAILY;
  const r = await call(a.h);
  assert.deepStrictEqual([r.ok, r.reason], [false, 'limit']); assert.strictEqual(a.f.calls.length, 0);
  const other = mk({ google: fakeGoogle({ tokens: { 'good-token': { uid: 'u1', email: 'mario.rossi@gmail.com' }, 'tok2': { uid: 'u2', email: 'l@x.it' } } }) });
  other.g.counters['trcalls/' + DAY + '_u1'] = USER_CALLS_DAILY;
  assert.strictEqual((await call(other.h, 'tok2')).ok, true, 'il limite è per account');
  // tetto del giorno: 2 notizie, la terza no
  const c = mk({ env: { ...KEYS, NEWS_TR_DAILY_MAX: '2' } }), rc = await call(c.h);
  assert.deepStrictEqual([rc.ok, rc.done, rc.pending], [true, 2, 3]);
  assert.strictEqual(c.g.counters['trlog/' + DAY], 3);
  const rc2 = await call(c.h);
  assert.deepStrictEqual([rc2.ok, rc2.reason], [false, 'cap'], 'tetto finito e niente tradotto: cap');
  const zero = mk({ env: { ...KEYS, NEWS_TR_DAILY_MAX: '0' } });
  assert.strictEqual((await call(zero.h)).reason, 'cap'); assert.strictEqual(zero.f.calls.length, 0);
  const late = mk({ google: fakeGoogle() }), lateH = createNewsTranslate({ fetchImpl: late.f.fn, env: KEYS, now: () => Date.parse('2026-12-20T23:30:00Z'), google: late.g, log: () => {} });
  await call(lateH); assert.ok(late.g.counters['trlog/2026-12-21'], 'le 23:30 UTC sono già il giorno dopo a Roma');
});

t('nessuna notizia (o documento mancante): niente da fare', async () => {
  const a = mk({ g: { noNews: true } }); assert.deepStrictEqual(await call(a.h).then(r => [r.ok, r.done, r.pending]), [true, 0, 0]);
  const b = mk({ g: { arts: [ART('b1', 'Bozza', '', 'x', { published: false })] } }); assert.deepStrictEqual(await call(b.h).then(r => [r.done, r.pending]), [0, 0]);
  assert.strictEqual(a.f.calls.length + b.f.calls.length, 0);
});

t('Firestore rotto: risposta chiara, mai un errore', async () => {
  const g = fakeGoogle(); g.getDoc = async () => { throw new Error('boom'); };
  const { h } = mk({ google: g });
  const r = await call(h); assert.deepStrictEqual([r.status, r.ok, r.reason], [200, false, 'firestore']);
});

// ── Il servizio dell'app ──
t('app: senza gettone guest; con il gettone Bearer; risposta ok con i numeri; errori di rete e di server', async () => {
  const sent = [];
  const mkSvc = (resp, tok = 'tk') => Svc.createNewsTranslate({ idToken: async () => tok, fetchImpl: async (u, o) => { sent.push({ u, o }); if (resp === 'throw') throw new Error('rete'); return { json: async () => resp }; } });
  assert.deepStrictEqual(await mkSvc({}, null).request(), { ok: false, reason: 'guest' });
  assert.deepStrictEqual(await mkSvc({ ok: true, done: 3, pending: 2 }).request(), { ok: true, done: 3, pending: 2 });
  assert.strictEqual(sent[0].u, Svc.API); assert.strictEqual(sent[0].o.headers.Authorization, 'Bearer tk'); assert.strictEqual(sent[0].o.body, '{"lang":"en"}');
  assert.ok(!/tk/.test(sent[0].o.body), 'il gettone non sta nel corpo');
  assert.deepStrictEqual(await mkSvc({ ok: false, reason: 'limit' }).request(), { ok: false, reason: 'limit' });
  assert.deepStrictEqual(await mkSvc('throw').request(), { ok: false, reason: 'rete' });
  assert.deepStrictEqual(await mkSvc(null).request(), { ok: false, reason: 'error' });
  const slow = Svc.createNewsTranslate({ idToken: async () => 'tk', timeoutMs: 20, fetchImpl: () => new Promise(() => {}) });
  assert.deepStrictEqual(await slow.request(), { ok: false, reason: 'rete' }, 'senza risposta: scade');
  const thr = Svc.createNewsTranslate({ idToken: async () => { throw new Error('x'); }, fetchImpl: async () => ({ json: async () => ({ ok: true }) }) });
  assert.deepStrictEqual(await thr.request(), { ok: false, reason: 'guest' });
});

// ── Il contenuto nell'app (appdata) ──
t('appdata: newsEn è lazy (non si legge all\'avvio), si legge a richiesta e scarta le traduzioni rotte; il valore di serie è vuoto', async () => {
  const D = require('../../src/services/appdata');
  const good = { h: NI.hashOf(A[0]), title: 'Norris wins', excerpt: 'x', body: 'y' };
  setupWindow({ seed: { addDocs: { 'shared/bt-news-en': { items: { a1: good, 'bad id': good, a2: { h: 'zz', title: 't', excerpt: '', body: '' } }, at: 5 } } } });
  const AD = D.createAppData();
  assert.strictEqual(D.KINDS.newsEn.lazy, true);
  assert.ok(!('newsEn' in (await AD.loadShared(NOW)).values), 'non è tra quelli dell\'avvio');
  const r = await AD.loadShared(NOW, { kinds: ['newsEn'] });
  assert.deepStrictEqual(r.values.newsEn, { a1: good }); assert.deepStrictEqual(r.fresh, ['newsEn']);
  setupWindow();
  const none = await D.createAppData().loadShared(NOW, { kinds: ['newsEn'] });
  assert.deepStrictEqual(none.values.newsEn, {}, 'senza documento: nessuna traduzione');
  assert.ok(!D.KINDS.newsEn.to, 'l\'app non scrive le traduzioni: le scrive solo il server');
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e.stack || e.message).split('\n').slice(0, 3).join(' | ').slice(0, 500)); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
