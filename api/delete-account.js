// Eliminazione dell'account fatta dal server (12/12, Job 18: "eliminare l'account deve togliere tutto, e chi si iscrive
// di nuovo con la stessa email deve partire da zero"). L'app manda il gettone dell'accesso appena confermato
// (Authorization: Bearer <ID token di Firebase>); il server, con l'account di servizio, toglie tutto ciò che è legato
// all'email, all'aid (impronta dell'email, src/services/compat.js authorId) o all'uid, annulla l'abbonamento Stripe e per
// ultimo cancella l'account di Authentication. Si può richiamare dopo un errore: ciò che non c'è più si salta.
// POST → { ok: true, removed: { ... }, stripe: "none" | "cancelled" | "pending" } · 401 senza gettone valido ("auth") o
// con un accesso confermato più di 5 minuti fa ("recent-login") · 403 "not-owner" se users/<email> non è di questo
// account (vedi sotto) · 503 senza FIREBASE_SERVICE_ACCOUNT (l'app allora cancella da sé, come prima) · 502 se un passo
// non riesce (si riprova). Cosa si toglie e perché: HANDOFF.md, "Job 18".
// Segreti: FIREBASE_SERVICE_ACCOUNT e STRIPE_SECRET_KEY nelle variabili di Vercel, mai nell'app né su GitHub.
const { send, createGoogle, stripeOf } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");
const { authorId } = require("../src/services/compat");
const PR = require("../src/logic/promo");

const CHAT_DOCS = ["bt-chat-generale", "bt-chat-live-gara", "bt-chat-fantaf1-talk", "bt-chat-boxradio", "bt-chat-paddocktalk", "bt-chat"];
const LEAGUE = /^BT-[A-Z0-9]{4,6}$/;   // come codeOk di src/services/fantaleague.js
const GONE_MEMBER = { gone: true, name: "", team: "", log: [], bonus: 0 };   // come FantaL.cleanupFor
const ENDED = ["canceled", "incomplete_expired"];
const RECENT_S = 300;   // accesso confermato da al massimo 5 minuti (l'app lo conferma subito prima)
const fail = code => Object.assign(new Error(code), { code });
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

// Ora dell'ultimo accesso (auth_time, in secondi) scritta nel gettone. La firma l'ha già controllata Authentication
// (userOfToken): qui si legge solo il contenuto. 0 se non c'è.
function authTime(tok) {
  try {
    const j = JSON.parse(Buffer.from(String(tok).split(".")[1] || "", "base64url").toString("utf8"));
    const t = Number(j && j.auth_time);
    return Number.isFinite(t) ? t : 0;
  } catch (e) { return 0; }
}

// Abbonamento Stripe di users/<email>.stripeSubscriptionId: annullato subito. Senza chiave non si blocca l'eliminazione
// ("pending": lo annulla Edoardo da Stripe). Uno già finito conta come annullato; uno che Stripe non conosce (404, per
// esempio la chiave di un altro ambiente) no: "pending", da controllare a mano.
async function stopStripe(subId, env, fetchImpl) {
  if (!subId) return "none";
  const key = env.STRIPE_SECRET_KEY;
  if (!key) return "pending";
  const url = "https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(subId), headers = { Authorization: "Bearer " + key };
  let r;
  try { r = await fetchImpl(url, { method: "DELETE", headers }); } catch (e) { throw fail("stripe"); }
  if (r.ok) return "cancelled";
  let g = null, j = null;
  try { g = await fetchImpl(url, { headers }); j = await g.json(); } catch (e) { throw fail("stripe"); }
  if (g.status === 404) return "pending";
  if (g.ok && j && ENDED.includes(j.status)) return "cancelled";
  throw fail("stripe");
}

// Abbonamenti Stripe da annullare: stripeSubscriptionId (sempre, come prima) e quelli di stripe.subs non finiti.
function subIdsOf(profile) {
  const ids = new Set();
  if (profile && profile.stripeSubscriptionId) ids.add(String(profile.stripeSubscriptionId));
  for (const [id, s] of Object.entries(stripeOf(profile).subs)) if (s && !ENDED.includes(s.status)) ids.add(id);
  return [...ids];
}

// email: solo se users/<email> è di questo account (controllato dal chiamante), altrimenti null e si tocca solo ciò che
// è legato all'uid. profile: users/<email> già letto.
async function wipe(G, { uid, email }, profile, env, fetchImpl) {
  const aid = email ? authorId(email) : null;
  const removed = {};
  const add = (k, n) => { removed[k] = (removed[k] || 0) + (Number(n) || 0); };
  // Cancella <col>/<id> se c'è (1) o no (0); un errore di Firestore ferma tutto (502, si riprova).
  const drop = async (col, id) => {
    if (!(await G.getDoc(col, id))) return 0;
    if (!(await G.delDoc(col, id))) throw fail("firestore");
    return 1;
  };
  const app2 = (profile && isObj(profile.app2) && profile.app2) || {};
  // 1. Prima di cancellare il profilo (che tiene gli ID degli abbonamenti): Stripe. 12/12 revisione B: tutti quelli di
  // stripe.subs non ancora finiti (possono essere più di uno), più stripeSubscriptionId dei profili di prima.
  // "pending" se almeno uno è da annullare a mano.
  let stripe = "none";
  for (const subId of subIdsOf(profile)) {
    const s = await stopStripe(subId, env, fetchImpl);
    // Solo l'ID dell'abbonamento (non è un segreto): con questo Edoardo lo trova e lo annulla da Stripe.
    if (s === "pending") console.warn("delete-account: abbonamento Stripe da annullare a mano: " + String(subId));
    if (s === "pending" || stripe === "none") stripe = s;
  }

  const jobs = [];
  if (email) {
    jobs.push(drop("resets", email).then(n => add("resets", n)));
    // Admin di un'email: chi si iscrive di nuovo con quell'email (non verificata) non deve trovarsi admin.
    jobs.push(drop("admins", email).then(n => add("admins", n)));
    // Feedback e lettere a Babbo Natale: shared/bt-feedback-*, shared/bt-lettera-* con user == email.
    jobs.push(G.queryDocs("shared", "user", email).then(docs => Promise.all(docs.map(async d => {
      const k = d.id.startsWith("bt-feedback-") ? "feedback" : d.id.startsWith("bt-lettera-") ? "lettere" : null;
      if (k) add(k, await drop("shared", d.id));
    }))));
    // Codici promo personali (shared/bt-promo, to = impronta dell'email): l'elenco degli usati stava nel profilo, quindi
    // un account nuovo potrebbe riusarli.
    const key = PR.emailKey(email);
    jobs.push(G.pullFromArray("shared", "bt-promo", "codes", c => !!c && c.to === key).then(n => add("promo", n)));
    // Acquisti di Google Play legati all'email (playPurchases/<impronta del token> = { email }, api/play-verify.js).
    jobs.push(G.queryDocs("playPurchases", "email", email).then(docs => Promise.all(docs.map(async d => add("play", await drop("playPurchases", d.id))))));
  }
  if (aid) {
    jobs.push(drop("fanta", "profilo-" + aid).then(n => add("profilo", n)));
    // Chat: i suoi messaggi, reazioni e profili delle 5 stanze e di bt-chat, e le segnalazioni fatte da lui o sui suoi
    // messaggi, solo con il suo aid: un messaggio vecchio senza aid può essere di un altro con lo stesso nome, e resta.
    // Le sospensioni (bt-chat-banned) restano: sono della moderazione.
    for (const d of CHAT_DOCS) jobs.push(G.pullFromArray("shared", d, "__arr", m => !!m && m.aid === aid).then(n => add("chat", n)));
    jobs.push(G.pullFromArray("shared", "bt-chat-reports", "__arr", r => !!r && (r.byAid === aid || r.aid === aid)).then(n => add("segnalazioni", n)));
    // Pit Swipe: i suoi voti e le sue sfide (fatte, ricevute e giocate, con le risposte dell'altro).
    jobs.push(G.pullFromArray("fanta", "pitswipe-voti", "__arr", v => !!v && v.aid === aid).then(n => add("voti", n)));
    const duel = s => !!s && s.t === "c" && (s.from === aid || s.to === aid);
    jobs.push(G.pullFromArray("fanta", "pitswipe-sfide", "__arr", (s, all) => !!s && (duel(s) || (s.t === "r" && (s.aid === aid || all.some(c => duel(c) && c.id === s.id))))).then(n => add("sfide", n)));
    // Leghe FantaF1: le vedono gli altri, quindi il suo posto resta ma vuoto (come FantaL.cleanupFor); non ne è più il
    // creatore, così con un account nuovo non la ritrova sua. Le leghe sono quelle di app2.leagues e quelle dove ha
    // ancora un posto (anche lasciate prima: non sono più in app2.leagues). Dove non ha un posto non se ne crea uno.
    jobs.push((async () => {
      const codes = new Set(Array.isArray(app2.leagues) ? app2.leagues.filter(c => typeof c === "string" && LEAGUE.test(c)) : []);
      for (const d of await G.queryDocs("fanta", "members." + aid + ".gone", [true, false], 300, "IN")) {
        const c = d.id.startsWith("lega-") ? d.id.slice(5) : "";
        if (LEAGUE.test(c)) codes.add(c);
      }
      await Promise.all([...codes].map(async c => {
        const lg = await G.getDoc("fanta", "lega-" + c);
        if (!lg) return;
        const patch = {};
        if (isObj(lg.members) && isObj(lg.members[aid])) patch["members." + aid] = GONE_MEMBER;
        if (lg.owner === aid) patch.owner = "";
        if (Object.keys(patch).length && (await G.patchDoc("fanta", "lega-" + c, patch))) add("leghe", 1);
      }));
    })());
  }
  if (uid) {
    jobs.push(drop("users", uid).then(n => add("users", n)));   // profilo della 1.0 (users/<uid>)
    jobs.push(G.queryDocs("pair", "owner", uid).then(docs => Promise.all(docs.map(async d => add("pair", await drop("pair", d.id))))));
    jobs.push(G.queryDocs("f1pass", "uid", uid).then(docs => Promise.all(docs.map(async d => add("f1pass", await drop("f1pass", d.id))))));
    // Codici dei nuovi account già usati (promouse/<codice>_<uid>): quelli col suo uid nel documento (dal 12/12) e quelli
    // dei codici ancora in shared/bt-promo. promodev resta: è del telefono, non dell'account.
    jobs.push((async () => {
      const ids = new Set((await G.queryDocs("promouse", "uid", uid)).map(d => d.id));
      PR.cleanPromo(await G.getDoc("shared", "bt-promo")).codes.filter(c => c.to === PR.OPEN).forEach(c => ids.add(c.code + "_" + uid));
      await Promise.all([...ids].map(async id => add("promouse", await drop("promouse", id))));
    })());
    // Avvento: le sue caselle (avvento/<anno>_<uid>_<casella>) e i suoi codici (advcode). Un codice "regalo" resta valido
    // per l'amico a cui l'ha dato, senza il suo uid; un codice usato (advuse) resta usato, senza il suo uid.
    jobs.push(G.queryDocs("advcode", "uid", uid).then(docs => Promise.all(docs.map(async d => {
      const c = d.data || {};
      if (Number.isInteger(c.year) && Number.isInteger(c.box)) add("avvento", await drop("avvento", `${c.year}_${uid}_${c.box}`));
      if (c.kind === "regalo") { await G.putDoc("advcode", d.id, { ...c, uid: "" }); add("advcode", 1); }
      else add("advcode", await drop("advcode", d.id));
    }))));
    jobs.push(G.queryDocs("advuse", "uid", uid).then(docs => Promise.all(docs.map(async d => { await G.putDoc("advuse", d.id, { ...(d.data || {}), uid: "" }); add("advuse", 1); }))));
  }
  await Promise.all(jobs);
  // 2. Il profilo dopo le pulizie (che leggono le leghe da lì): se una pulizia fallisce si riprova con tutto.
  if (email && profile) { if (!(await G.delDoc("users", email))) throw fail("firestore"); add("users", 1); }
  // 3. Per ultimo l'account di Authentication.
  await G.deleteAuthUser(uid);
  add("auth", 1);
  return { removed, stripe };
}

function createDeleteAccount({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const G = google || createGoogle({ fetchImpl, env, now });
    const h = (req.headers && (req.headers.authorization || req.headers.Authorization)) || "";
    const m = /^Bearer\s+(\S+)$/i.exec(String(h).trim());
    if (!m) return send(res, 401, { ok: false, reason: "auth" });
    try {
      const u = await G.userOfToken(m[1]);
      if (!u || !u.uid || u.disabled) return send(res, 401, { ok: false, reason: "auth" });
      // Come Firebase per le operazioni delicate: l'accesso dev'essere stato confermato da poco (l'app lo fa subito prima).
      if (now() / 1000 - authTime(m[1]) > RECENT_S) return send(res, 401, { ok: false, reason: "recent-login" });
      // L'email del gettone non è verificata: chiunque può creare un account di Authentication con l'email di un altro.
      // Quindi i dati legati all'email (e all'aid, che viene dall'email) si toccano solo se users/<email> è di questo
      // account: stesso uid e niente pw (account di oggi mai passato ad Authentication). Profilo di un altro, senza uid o
      // con pw: 403 e niente cancellato. Profilo che non c'è: solo i dati dell'uid e l'account di Authentication.
      const profile = u.email ? await G.getDoc("users", u.email) : null;
      if (profile && (profile.pw != null || typeof profile.uid !== "string" || profile.uid !== u.uid)) return send(res, 403, { ok: false, reason: "not-owner" });
      const { removed, stripe } = await wipe(G, { uid: u.uid, email: profile ? u.email : null }, profile, env, fetchImpl);
      return send(res, 200, { ok: true, removed, stripe });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: (e && e.code) || "failed" });
    }
  };
}

module.exports = createDeleteAccount();
Object.assign(module.exports, { createDeleteAccount, CHAT_DOCS, RECENT_S });
