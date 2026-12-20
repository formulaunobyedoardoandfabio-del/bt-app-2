// Voti veri del pilota e della scuderia del giorno e delle pagelle della community (19/12, Edoardo: "con i voti veri
// non demo"). Un voto per account di Firebase per sessione: key "<gara>:<SESSIONE>" come nell'app (per esempio "r16:RACE").
// POST { idToken, key, kind: "dotd" | "rate", driver?, team?, vals? }   (idToken anche come Authorization: Bearer)
//   dotd: driver e/o team (id dell'app); rate: driver e vals = { pace, aggr, gomme, fortuna, strategia }, interi da 1 a 10.
//   → { ok: true, tally } o { ok: false, reason: "guest" | "input" | "limit" | "busy" | "error" | "config" | "method" }
// Documenti, scritti solo da qui (docs/firestore.rules):
//   gpvote/<key con "_" al posto di ":">__<uid>   { d, t, r: { <pilota>: vals } }: il voto di quell'account (privato)
//   gptally/<key con "_" al posto di ":">         { d: { <pilota>: n }, t: { <scuderia>: n }, r: { <pilota>: { pace, ..., n } },
//                                                 voters }: le somme, che l'app legge (chi ha l'accesso)
// Cambiare un voto sposta i conteggi (-1 al vecchio, +1 al nuovo) nella stessa scrittura che salva il voto (:commit con la
// condizione che il voto salvato sia ancora quello letto: due richieste insieme non contano doppio).
// Limite: 60 voti per account al giorno di Roma (gpvoteuse/<giorno>_<uid>). Niente email nei documenti, nelle risposte e
// nei log. La finestra di voto non si controlla qui: dall'id della gara ("r16") non si ricava la data.
const { send, jsonBody, createGoogle } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");
const BtLogic = require("../src/logic/bt-logic");

const DAILY = 60;
const KEY = /^[A-Za-z0-9_-]{1,40}:[A-Z_]{2,12}$/, ID = /^[a-z0-9_]{2,24}$/;
const METRICS = BtLogic.RATING_PARAMS.map(p => p[0]);   // pace, aggr, gomme, fortuna, strategia (come la RatingsCard)
const romeDay = t => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
const isId = v => typeof v === "string" && ID.test(v);
const isVal = v => Number.isInteger(v) && v >= 1 && v <= 10;
const valsOk = v => !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === METRICS.length && METRICS.every(k => isVal(v[k]));

// Il voto chiesto, ricontrollato: null se qualcosa non va.
function parseVote(b) {
  if (!b || typeof b !== "object" || typeof b.key !== "string" || !KEY.test(b.key)) return null;
  if (b.kind === "dotd") {
    if (b.driver != null && !isId(b.driver)) return null;
    if (b.team != null && !isId(b.team)) return null;
    if (!b.driver && !b.team) return null;
    return { key: b.key, kind: "dotd", driver: b.driver || null, team: b.team || null };
  }
  if (b.kind === "rate") {
    if (!isId(b.driver) || !valsOk(b.vals)) return null;
    return { key: b.key, kind: "rate", driver: b.driver, vals: Object.fromEntries(METRICS.map(k => [k, b.vals[k]])) };
  }
  return null;
}
// Il voto salvato di un account (scritto solo da qui, ma ricontrollato lo stesso).
function savedVote(d) {
  const r = {};
  if (d && d.r && typeof d.r === "object") for (const [id, v] of Object.entries(d.r)) if (isId(id) && valsOk(v)) r[id] = v;
  return { d: d && isId(d.d) ? d.d : null, t: d && isId(d.t) ? d.t : null, r };
}
// Voto salvato + voto nuovo → il voto da salvare e i numeri da sommare a gptally ({} = stesso voto di prima).
function applyVote(old, v) {
  const next = { d: old.d, t: old.t, r: { ...old.r } }, deltas = {};
  const add = (p, n) => { const x = (deltas[p] || 0) + n; if (x) deltas[p] = x; else delete deltas[p]; };
  if (v.kind === "dotd") {
    if (v.driver && v.driver !== old.d) { if (old.d) add("d." + old.d, -1); add("d." + v.driver, 1); next.d = v.driver; }
    if (v.team && v.team !== old.t) { if (old.t) add("t." + old.t, -1); add("t." + v.team, 1); next.t = v.team; }
    if (!old.d && !old.t && (next.d || next.t)) add("voters", 1);
  } else {
    const prev = old.r[v.driver] || null;
    METRICS.forEach(k => add(`r.${v.driver}.${k}`, v.vals[k] - (prev ? prev[k] : 0)));
    if (!prev) add(`r.${v.driver}.n`, 1);
    next.r[v.driver] = v.vals;
  }
  const data = { ...(next.d ? { d: next.d } : {}), ...(next.t ? { t: next.t } : {}), r: next.r };
  return { data, deltas };
}
// gptally come lo vede l'app: solo id validi e numeri positivi.
function tallyOf(doc) {
  const cnt = m => Object.fromEntries(Object.entries(m && typeof m === "object" ? m : {}).filter(([id, n]) => isId(id) && Number.isInteger(n) && n > 0));
  const r = {};
  for (const [id, x] of Object.entries(doc && doc.r && typeof doc.r === "object" ? doc.r : {})) {
    if (!isId(id) || !x || !Number.isInteger(x.n) || x.n <= 0) continue;
    r[id] = { n: x.n, ...Object.fromEntries(METRICS.map(k => [k, Number(x[k]) || 0])) };
  }
  return { d: cnt(doc && doc.d), t: cnt(doc && doc.t), r, voters: doc && Number.isInteger(doc.voters) && doc.voters > 0 ? doc.voters : 0 };
}

function createGpVote({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    const b = await jsonBody(req);
    const h = (req.headers && (req.headers.authorization || req.headers.Authorization)) || "";
    const tok = (b && typeof b.idToken === "string" && b.idToken) || (/^Bearer\s+(\S+)$/i.exec(String(h)) || [])[1] || null;
    if (!tok) return send(res, 401, { ok: false, reason: "guest" });
    const v = parseVote(b);
    if (!v) return send(res, 400, { ok: false, reason: "input" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const G = google || createGoogle({ fetchImpl, env, now });
    try {
      const u = await G.userOfToken(tok);
      if (!u || u.disabled || !u.uid) return send(res, 401, { ok: false, reason: "guest" });
      if ((await G.bump("gpvoteuse", `${romeDay(now())}_${u.uid}`)) > DAILY) return send(res, 429, { ok: false, reason: "limit" });
      const tid = v.key.replace(":", "_"), vid = `${tid}__${u.uid}`;
      for (let i = 0; i < 3; i++) {
        const cur = await G.getDocMeta("gpvote", vid);
        const { data, deltas } = applyVote(savedVote(cur && cur.data), v);
        if (!Object.keys(deltas).length) return send(res, 200, { ok: true, tally: tallyOf(await G.getDoc("gptally", tid)) });   // stesso voto di prima
        const w = await G.incr("gptally", tid, deltas, { put: { col: "gpvote", id: vid, data, updateTime: cur ? cur.updateTime || null : null } });
        if (w.ok) return send(res, 200, { ok: true, tally: tallyOf(await G.getDoc("gptally", tid)) });
      }
      return send(res, 409, { ok: false, reason: "busy" });
    } catch (e) {
      const cfg = e && e.code === "config";
      return send(res, cfg ? 503 : 502, { ok: false, reason: cfg ? "config" : "error" });
    }
  };
}

module.exports = createGpVote();
Object.assign(module.exports, { createGpVote, parseVote, applyVote, savedVote, tallyOf, DAILY, METRICS });
