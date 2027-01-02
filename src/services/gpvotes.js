// Voti veri del pilota e della scuderia del giorno e delle pagelle della community, lato app (19/12, Edoardo: "con i
// voti veri non demo"). send(voto) manda il voto a api/gp-vote.js col gettone dell'accesso (mai nome o email): il server
// conta un voto per account e risponde con le somme. tally(key) legge gptally/<key con "_" al posto di ":"> da Firestore
// (solo chi ha l'accesso), al massimo ogni 60 secondi per sessione; listen(key, fn) avvisa quando arrivano somme nuove
// (anche subito dopo il proprio voto). Un voto non arrivato per la rete si rimanda alla lettura dopo (finché l'app è aperta).
// Somme: { d: { <pilota>: n }, t: { <scuderia>: n }, r: { <pilota>: { pace, aggr, gomme, fortuna, strategia, n } }, voters }.
// dotdShares e ratingOf le trasformano in quello che mostrano le schede: sotto i 3 voti niente medie né percentuali.
// Prove: test/unit/gp-vote-api.test.js.
const FB = require("./firebase");

const API = "https://bt-app-2.vercel.app/api/gp-vote";
const GAP_MS = 60000;
const MIN_VOTES = 3;
const METRICS = ["pace", "aggr", "gomme", "fortuna", "strategia"];
const ID = /^[a-z0-9_]{2,24}$/;
const docId = key => String(key).replace(":", "_");

// Somme come arrivano (Firestore o server) → solo id validi e numeri positivi; null resta null (non lette).
function cleanTally(doc) {
  if (doc === null || doc === undefined) return { d: {}, t: {}, r: {}, voters: 0 };
  const cnt = m => Object.fromEntries(Object.entries(m && typeof m === "object" ? m : {}).map(([id, n]) => [id, Number(n)]).filter(([id, n]) => ID.test(id) && Number.isInteger(n) && n > 0));
  const r = {};
  for (const [id, x] of Object.entries(doc.r && typeof doc.r === "object" ? doc.r : {})) {
    const n = x ? Number(x.n) : 0;
    if (ID.test(id) && Number.isInteger(n) && n > 0) r[id] = { n, ...Object.fromEntries(METRICS.map(k => [k, Number(x[k]) || 0])) };
  }
  const v = Number(doc.voters);
  return { d: cnt(doc.d), t: cnt(doc.t), r, voters: Number.isInteger(v) && v > 0 ? v : 0 };
}
// Pilota (kind "driver") o scuderia ("team") del giorno: { total, list: [{ id, n, pct }] } dal più votato.
function dotdShares(tally, kind) {
  const m = (tally && (kind === "driver" ? tally.d : tally.t)) || {};
  const rows = Object.entries(m).filter(([, n]) => Number.isInteger(n) && n > 0);
  const total = rows.reduce((a, [, n]) => a + n, 0);
  return { total, list: rows.map(([id, n]) => ({ id, n, pct: Math.round(n / total * 1000) / 10 })).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1)) };
}
// Pagella di un pilota: { n, avg } con avg = media della community per parametro (1 decimale), null sotto i 3 voti.
function ratingOf(tally, id, metrics = METRICS) {
  const x = tally && tally.r && tally.r[id];
  const n = x && Number.isInteger(x.n) && x.n > 0 ? x.n : 0;
  if (n < MIN_VOTES) return { n, avg: null };
  return { n, avg: Object.fromEntries(metrics.map(k => [k, Math.max(1, Math.min(10, Math.round((Number(x[k]) || 0) / n * 10) / 10))])) };
}

function createGpVotes({ fetchImpl = (...a) => fetch(...a), url = API, idToken = async () => null, dbGet = FB.dbGet, now = () => Date.now(), timeoutMs = 10000 } = {}) {
  const cache = new Map();     // key → { at, tally }
  const subs = new Map();      // key → Set di funzioni
  const pending = new Map();   // voti da rimandare (rete), uno per sessione + tipo
  const pkey = v => `${v.key}|${v.kind}|${v.kind === "rate" ? v.driver : v.driver ? "d" : "t"}`;
  const emit = (key, t) => { cache.set(key, { at: now(), tally: t }); (subs.get(key) || new Set()).forEach(fn => { try { fn(t); } catch (e) {} }); };
  async function post(vote) {
    let tok = null;
    try { tok = await idToken(); } catch (e) { tok = null; }
    if (!tok) return { ok: false, reason: "guest" };
    let timer;
    try {
      const r = await Promise.race([
        fetchImpl(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: tok, ...vote }) }).then(x => x.json()),
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("timeout")), timeoutMs); }),
      ]);
      if (r && r.ok === true && r.tally && typeof r.tally === "object") { const t = cleanTally(r.tally); emit(vote.key, t); return { ok: true, tally: t }; }
      return { ok: false, reason: r && typeof r.reason === "string" ? r.reason : "error" };
    } catch (e) { return { ok: false, reason: "rete" }; } finally { clearTimeout(timer); }
  }
  // vote: { key, kind: "dotd", driver | team } o { key, kind: "rate", driver, vals } → { ok, tally } o { ok: false, reason }.
  async function send(vote) {
    const r = await post(vote);
    if (!r.ok && (r.reason === "rete" || r.reason === "error" || r.reason === "busy")) pending.set(pkey(vote), vote);
    else pending.delete(pkey(vote));
    return r;
  }
  // Le somme della sessione (null se non si riescono a leggere); con meno di 60 secondi dall'ultima lettura, quelle di prima.
  async function tally(key, { force = false } = {}) {
    for (const [k, v] of [...pending]) if (v.key === key) { pending.delete(k); await send(v); }
    const c = cache.get(key);
    if (!force && c && now() - c.at < GAP_MS) return c.tally;
    try {
      const t = cleanTally(await dbGet("gptally", docId(key)));
      emit(key, t);
      return t;
    } catch (e) { return c ? c.tally : null; }
  }
  const peek = key => (cache.has(key) ? cache.get(key).tally : null);
  function listen(key, fn) {
    if (!subs.has(key)) subs.set(key, new Set());
    subs.get(key).add(fn);
    return () => { const s = subs.get(key); if (s) s.delete(fn); };
  }
  return { send, tally, peek, listen };
}

module.exports = { createGpVotes, cleanTally, dotdShares, ratingOf, docId, MIN_VOTES, GAP_MS, API };
