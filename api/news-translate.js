// Notizie in inglese (20/12, Edoardo: "traduci inizialmente in auto per le Notizie"). Le notizie le scrive l'admin in
// italiano (shared/bt-news); chi usa l'app in inglese le legge tradotte. Le traduce questo server, una volta sola per
// ogni testo, e le mette in shared/bt-news-en (letto da tutti, come le notizie: nessuna regola nuova di Firebase).
// Il testo da tradurre non arriva mai dal telefono: il server legge da solo shared/bt-news, quindi nessuno può usare
// questa funzione per tradurre testi suoi. Solo le notizie pubblicate, le più nuove (src/logic/news-i18n.js).
// POST con Authorization: Bearer <ID token di Firebase>   (body vuoto o { lang: "en" })
//   → { ok: true, done, pending, diag? } | { ok: false, reason: "guest" | "limit" | "cap" | "none" | "config" | "firestore" | "method" }
//   done = notizie tradotte in questa chiamata (al massimo 3), pending = quante ne restano da tradurre.
// Catena: Groq → Cloudflare Workers AI (gli stessi fornitori e le stesse chiavi di Enzo, api/enzo-ai.js; nessuna chiave
// qui, solo nelle variabili di Vercel). Gemini (solo maggiorenni) e OpenAI (a pagamento) NON si usano: nessun costo e
// nessuna questione di età, chi tocca la funzione può essere minorenne. Si passa al successivo su errore, 429, tempo
// scaduto o se la risposta non è una traduzione buona (vuota, tagliata, rimasta italiana).
// Limiti: 30 chiamate al giorno per account, 150 notizie tradotte al giorno in tutto (variabile NEWS_TR_DAILY_MAX).
// admin (admins/<email>): vede anche diag, una riga per tentativo.
const { send, jsonBody, createGoogle } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");
const Enzo = require("./enzo-ai");
const NI = require("../src/logic/news-i18n");

const USER_CALLS_DAILY = 30, PER_CALL = 3, DAY_MAX = 150;
const CALL_MS = 25000, BUDGET_MS = 50000, MAX_OUT = 4000, LIST_MS = 5000, LIST_TTL = 3600000, LIST_FAIL_TTL = 600000;
const FREE = Enzo.PROVIDERS.filter(p => !p.adult && !p.paid);   // Groq e Cloudflare
const COL = "shared", NEWS_DOC = "bt-news", EN_DOC = "bt-news-en";

const romeDay = t => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
const isTimeout = e => !!e && (e.name === "TimeoutError" || e.name === "AbortError" || /time(d)? ?out|abort/i.test(String(e.message || "")));
async function bodyOf(r) {
  try { if (typeof r.text === "function") return String(await r.text()); } catch (e) { /* sotto */ }
  try { return JSON.stringify(await r.json()); } catch (e) { return ""; }
}

function createNewsTranslate({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null, providers = FREE, log = (...a) => console.warn(...a) } = {}) {
  const ready1 = p => !!Enzo.envGet(env, p.keys) && (!p.needs || !!p.needs(env));
  const keyOf = p => Enzo.envGet(env, p.keys);

  // Una chiamata a un modello → { text } oppure { why, status?, body }.
  async function callOne(p, key, model, messages) {
    const body = { model, messages, temperature: 0.1, [p.maxField || "max_tokens"]: MAX_OUT };
    let r;
    try { r = await fetchImpl(p.url(env), { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify(body) }, CALL_MS); }
    catch (e) { return { why: isTimeout(e) ? "timeout" : "network", body: "" }; }
    if (!r) return { why: "network", body: "" };
    if (!r.ok) return { why: "http " + r.status, status: r.status, body: Enzo.redact(await bodyOf(r)).slice(0, 120) };
    let j = null;
    try { j = await r.json(); } catch (e) { return { why: "bad-json", body: "" }; }
    const c = j && Array.isArray(j.choices) && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    return typeof c === "string" && c.trim() ? { text: c } : { why: "bad-json", body: Enzo.redact(JSON.stringify(j)).slice(0, 120) };
  }

  // Elenco dei modelli del fornitore (i nomi cambiano): una volta l'ora per istanza.
  const listCache = new Map();
  async function discover(p, key) {
    const L = Enzo.LISTS[p.id];
    if (!L) return null;
    const t = now(), c = listCache.get(p.id);
    if (c && t - c.at < (c.ids ? LIST_TTL : LIST_FAIL_TTL)) return c;
    let rec;
    try {
      const r = await fetchImpl(L.url(env), { method: "GET", headers: L.headers(key) }, LIST_MS);
      if (!r) rec = { why: "network" };
      else if (!r.ok) rec = { why: "http " + r.status };
      else { const ids = L.ids(await r.json()); rec = ids.length ? { ids } : { why: "elenco vuoto" }; }
    } catch (e) { rec = { why: isTimeout(e) ? "timeout" : "network" }; }
    const out = { at: t, ...rec };
    listCache.set(p.id, out);
    return out;
  }

  // Una notizia → { title, excerpt, body } o null. Per ogni fornitore prima il modello più grande (traduce meglio).
  async function translateOne(a, ready, t0, diag) {
    const messages = NI.buildMessages(a);
    for (const p of ready) {
      if (now() - t0 > BUDGET_MS) { diag.push(`${p.name}: timeout (tempo totale finito)`); break; }
      let models = Enzo.modelsOf(p, env);
      if (Enzo.LISTS[p.id]) {
        const d = await discover(p, keyOf(p));
        const picked = d && d.ids ? Enzo.pickModels(p, env, d.ids) : null;
        if (picked) models = [...picked].reverse();
      }
      for (let i = 0; i < models.length; i++) {
        if (i > 0 && now() - t0 > BUDGET_MS) break;
        const r = await callOne(p, keyOf(p), models[i], messages);
        if (r.text) {
          const out = NI.parseTranslation(r.text, a);
          if (out) { diag.push(`${p.name} (${models[i]}): ok`); return out; }
          diag.push(`${p.name} (${models[i]}): risposta non valida`);
          continue;   // l'altro modello dello stesso fornitore, poi il fornitore dopo
        }
        const line = `${p.name} (${models[i]}): ${r.why}${r.body ? " " + r.body : ""}`;
        diag.push(line);
        try { log("news-translate", line); } catch (e) { /* il log non deve rompere la risposta */ }
        if (!(i + 1 < models.length && (r.status === 400 || r.status === 404) && /model/i.test(r.body || ""))) break;
      }
    }
    return null;
  }

  // Scrive le traduzioni nuove in shared/bt-news-en: rilegge, unisce, toglie quelle di notizie che non ci sono più, e
  // scrive solo se il documento è ancora quello letto (updateTime); se è cambiato intanto, riprova.
  async function save(G, fresh, liveIds) {
    for (let k = 0; k < 3; k++) {
      const meta = await G.getDocMeta(COL, EN_DOC);
      const have = NI.cleanItems(meta && meta.data);
      const merged = {};
      Object.keys(have).filter(id => liveIds.has(id)).forEach(id => { merged[id] = have[id]; });
      Object.assign(merged, fresh);
      const w = await G.incr(COL, EN_DOC, {}, { put: { col: COL, id: EN_DOC, data: { items: merged, at: now() }, updateTime: meta ? meta.updateTime : null } });
      if (w && w.ok) return true;
      if (!(w && w.reason === "changed")) return false;
    }
    return false;
  }

  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    const h = (req.headers && (req.headers.authorization || req.headers.Authorization)) || "";
    const tok = /^Bearer\s+(\S+)$/i.exec(String(h));
    if (!tok) return send(res, 200, { ok: false, reason: "guest" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const G = google || createGoogle({ fetchImpl, env, now });
    const t0 = now();
    try {
      const u = await G.userOfToken(tok[1]);
      if (!u || u.disabled || !u.email) return send(res, 200, { ok: false, reason: "guest" });
      const adm = await G.getDoc("admins", u.email).catch(() => null);
      const isAdmin = !!adm && adm.admin !== false;
      const diag = [];
      const done = body => send(res, 200, isAdmin ? { ...body, diag } : body);
      const ready = providers.filter(ready1);
      if (!ready.length) { providers.forEach(p => diag.push(`${p.name}: no-key`)); return done({ ok: false, reason: "none" }); }
      const day = romeDay(t0);
      // Limite per account: contato sul server prima di tutto (l'app non lo può azzerare).
      if ((await G.bump("trcalls", `${day}_${u.uid}`)) > USER_CALLS_DAILY) return done({ ok: false, reason: "limit" });
      const news = await G.getDoc(COL, NEWS_DOC);
      const arts = news && Array.isArray(news.__arr) ? news.__arr : [];
      const cache = await G.getDoc(COL, EN_DOC);
      const todo = NI.missing(arts, NI.cleanItems(cache));
      if (!todo.length) return done({ ok: true, done: 0, pending: 0 });
      const maxDay = Number.isFinite(Number(env.NEWS_TR_DAILY_MAX)) && String(env.NEWS_TR_DAILY_MAX).trim() !== "" && Number(env.NEWS_TR_DAILY_MAX) >= 0 ? Math.floor(Number(env.NEWS_TR_DAILY_MAX)) : DAY_MAX;
      const liveIds = new Set(arts.map(a => String(a && a.id)));
      let n = 0, capped = false, saveFailed = false;
      for (const a of todo.slice(0, PER_CALL)) {
        if (now() - t0 > BUDGET_MS) break;
        if ((await G.bump("trlog", day)) > maxDay) { capped = true; diag.push("cap"); break; }   // tetto delle notizie tradotte al giorno
        const out = await translateOne(a, ready, t0, diag);
        if (!out) continue;
        // Si salva dopo ogni notizia: se la funzione viene fermata (tempo massimo) quelle già tradotte restano.
        if (await save(G, { [String(a.id)]: { h: NI.hashOf(a), title: out.title, excerpt: out.excerpt, body: out.body } }, liveIds)) n++;
        else { saveFailed = true; break; }
      }
      if (saveFailed && !n) return done({ ok: false, reason: "firestore" });
      if (!n && capped) return done({ ok: false, reason: "cap" });
      return done({ ok: true, done: n, pending: Math.max(0, todo.length - n) });
    } catch (e) {
      return send(res, 200, { ok: false, reason: "firestore" });
    }
  };
}

module.exports = createNewsTranslate();
Object.assign(module.exports, { createNewsTranslate, USER_CALLS_DAILY, PER_CALL, DAY_MAX, FREE });
