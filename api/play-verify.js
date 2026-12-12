// Google Play (12/12, revisione dei pagamenti: il Premium di Google Play lo dava l'app da sola, senza controllo, e un
// acquisto rimasto a metà non si recuperava). L'APK manda qui ogni acquisto di Google Play subito dopo averlo fatto e a
// ogni apertura (così un acquisto rimasto a metà, app chiusa o rete persa, si recupera):
// POST { idToken, purchaseToken, productId }
// La funzione chiede a Google Play (API Google Play Developer v3: purchases.subscriptionsv2.get per l'abbonamento,
// purchases.products.get per il caffè) se l'acquisto è vero e valido, lo conferma (acknowledge) se non era ancora
// confermato e solo allora scrive il Premium in users/<email> dell'account del gettone. Un acquisto vale per un solo
// account: playPurchases/<impronta del token> = { email, productId, token, status, state, until, plan, checkedAt } (lo
// scrive solo questa funzione; il token serve per ricontrollarlo). Il caffè si conferma e basta.
// 12/12 revisione A: lo stato di Google Play va nel campo play dell'account (riassunto di tutti i suoi acquisti) e
// isPremium, premiumSource, premiumUntil, plan si ricalcolano con anche Stripe (api/_lib/pay.js writePremium): un
// abbonamento scaduto, sospeso o rimborsato toglie il Premium di Google Play ma non quello di Stripe. Se Google dice a
// quale account è legato l'acquisto (obfuscatedExternalAccountId = appAccountToken dell'app = aid, impronta dell'email,
// src/services/compat.js authorId) deve essere quello del gettone, se no 409; "il primo che lo manda" vale solo per gli
// acquisti senza. L'account deve esistere prima della conferma a Google (se no 404 e niente conferma).
// POST { idToken, refresh: true }: ricontrolla con Google tutti gli acquisti di quell'email e riscrive i campi (per il
// sito, che non ha Google Play: dopo un rinnovo o una scadenza).
// Serve FIREBASE_SERVICE_ACCOUNT, invitato nella Play Console e con l'API Google Play Android Developer attiva (HANDOFF.md).
// Risposte: { ok: true, premium: true, until, plan } (abbonamento) | { ok: true, premium: false } (caffè) |
// { ok: true, refreshed, premium, until, plan, source } (refresh) |
// { ok: false, reason }: auth 401, input 400, invalid 400 (Google non lo conosce), pending 200, expired 200, owned 409
// (di un altro account), no-user 404, config 503, play-access 503 (account di servizio senza permessi), failed/ack 502.
const crypto = require("crypto");
const { send, jsonBody, createGoogle, writePremium, PLANS } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");
const { authorId } = require("../src/services/compat");
const PACKAGE = require("../capacitor.config.json").appId;

const SUBS = ["premium_stagione"];   // come PRODUCTS di src/services/billing.js
const ONE_TIME = ["caffe"];
// Stati in cui l'abbonamento dà il Premium (guida di Google Play sul ciclo di vita degli abbonamenti): attivo, nel periodo
// di tolleranza (Google riprova il pagamento e allunga expiryTime), disdetto ma non ancora scaduto (vale fino a
// expiryTime). Sospeso (ON_HOLD), in pausa, scaduto o rimborsato no.
const ON = ["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD", "SUBSCRIPTION_STATE_CANCELED"];
const TOKEN = /^[^\s/?#]{1,4096}$/;   // il token di Google Play va nell'indirizzo: niente spazi né / ? #
const enc = encodeURIComponent;
const keyOf = tok => crypto.createHash("sha256").update(tok).digest("hex");

// Risposta di Google Play che non è un acquisto: { status, body } da mandare, null se va bene.
function playErr(g) {
  if (g.status === 401 || g.status === 403) return { status: 503, body: { ok: false, reason: "play-access" } };
  if (g.status === 400 || g.status === 404 || g.status === 410) return { status: 400, body: { ok: false, reason: "invalid" } };
  if (!g.ok) return { status: 502, body: { ok: false, reason: "failed" } };
  return null;
}
// Lo stato dell'abbonamento da Google: { bad } | { pending } | { active, until, plan, state, needsAck, obf }.
async function checkSub(G, app, productId, purchaseToken, now) {
  const g = await G.playApi(`${app}/purchases/subscriptionsv2/tokens/${enc(purchaseToken)}`), bad = playErr(g);
  if (bad) return { bad };
  const s = g.json || {};
  const items = (Array.isArray(s.lineItems) ? s.lineItems : []).filter(x => x && x.productId === productId);
  if (!items.length) return { bad: { status: 400, body: { ok: false, reason: "invalid" } } };
  if (s.subscriptionState === "SUBSCRIPTION_STATE_PENDING") return { pending: true };
  const until = Math.max(...items.map(x => Date.parse(x.expiryTime) || 0));
  const plan = items.map(x => x.offerDetails && x.offerDetails.basePlanId).find(p => PLANS.includes(p)) || "stagione";
  const ext = s.externalAccountIdentifiers || {}, obf = ext.obfuscatedExternalAccountId;
  return { active: ON.includes(s.subscriptionState) && until > now, until: until || null, plan, state: s.subscriptionState || null,
    needsAck: s.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING", obf: typeof obf === "string" && obf ? obf : null };
}
// Conferma a Google. Se non riesce ma l'acquisto risulta già confermato (un'altra richiesta l'ha fatto intanto) o il
// Premium di questo acquisto era già scritto (lo si scrive solo dopo una conferma riuscita), va bene lo stesso.
async function ack(G, app, productId, purchaseToken, prev, now) {
  const a = await G.playApi(`${app}/purchases/subscriptions/${enc(productId)}/tokens/${enc(purchaseToken)}:acknowledge`, { method: "POST", body: {} });
  if (a.ok || /already.?acknowledged/i.test(JSON.stringify(a.json || ""))) return true;
  if (prev && prev.status === "active" && Number(prev.until) > now) return true;
  const again = await G.playApi(`${app}/purchases/subscriptionsv2/tokens/${enc(purchaseToken)}`).catch(() => null);
  return !!(again && again.ok && again.json && again.json.acknowledgementState === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED");
}
// Riassunto degli acquisti dell'email (campo play dell'account): attivo se almeno uno lo è; scadenza la più lontana.
function playSummary(docs, now) {
  const st = docs.filter(d => d && d.data && (d.data.status === "active" || d.data.status === "inactive"));
  if (!st.length) return null;
  const on = st.filter(d => d.data.status === "active" && Number(d.data.until) > now), pool = on.length ? on : st;
  const best = pool.slice().sort((a, b) => (Number(b.data.until) || 0) - (Number(a.data.until) || 0))[0];
  return { status: on.length ? "active" : "inactive", until: Number(best.data.until) || null, plan: PLANS.includes(best.data.plan) ? best.data.plan : "stagione", productId: best.data.productId || null, key: best.id, checkedAt: now };
}
// Riscrive play (dagli acquisti appena aggiornati più gli altri dell'email) e i campi ricalcolati.
function savePlay(G, email, updated, now) {
  return writePremium(G, email, async () => {
    const ids = new Set(updated.map(d => d.id));
    const docs = (await G.queryDocs("playPurchases", "email", email)).filter(d => !ids.has(d.id)).concat(updated);
    const play = playSummary(docs, now());
    return play ? { fields: { play } } : { skip: "none" };
  }, now);
}
const failed = (res, w) => send(res, w.reason === "no-user" ? 404 : 502, { ok: false, reason: w.reason === "no-user" ? "no-user" : "failed" });

function createPlayVerify({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null, packageName = PACKAGE } = {}) {
  const app = enc(packageName);
  // Ricontrolla tutti gli acquisti dell'email (refresh). Google che non risponde: 502/503 e niente cambiato.
  async function refresh(G, u, res) {
    const user = await G.getDoc("users", u.email);
    if (!user) return send(res, 404, { ok: false, reason: "no-user" });
    const aid = authorId(u.email), updated = [];
    for (const d of await G.queryDocs("playPurchases", "email", u.email)) {
      const x = d.data || {};
      if (!SUBS.includes(x.productId) || typeof x.token !== "string" || !TOKEN.test(x.token)) continue;   // acquisti di prima, senza token
      const c = await checkSub(G, app, x.productId, x.token, now());
      if (c.pending) continue;
      if (c.bad && c.bad.status !== 400) return send(res, c.bad.status, c.bad.body);
      const mine = !c.bad && !(c.obf && c.obf !== aid);
      if (mine && c.active && c.needsAck && !(await ack(G, app, x.productId, x.token, x, now()))) return send(res, 502, { ok: false, reason: "ack" });
      const doc = c.bad ? { ...x, status: "inactive", checkedAt: now() }
        : { ...x, status: mine && c.active ? "active" : "inactive", state: c.state, until: c.until, plan: c.plan, checkedAt: now() };
      await G.putDoc("playPurchases", d.id, doc);
      updated.push({ id: d.id, data: doc });
    }
    let p = user;
    if (updated.length) {
      const w = await savePlay(G, u.email, updated, now);
      if (!w.ok && !w.skip) return failed(res, w);
      if (w.fields) p = w.fields;
    }
    return send(res, 200, { ok: true, refreshed: updated.length, premium: p.isPremium === true, until: p.premiumUntil || null, plan: p.plan || null, source: p.premiumSource || null });
  }

  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const b = await jsonBody(req);
    if (typeof b.idToken !== "string" || !b.idToken) return send(res, 401, { ok: false, reason: "auth" });
    const again = b.refresh === true;
    const productId = typeof b.productId === "string" ? b.productId : "";
    const purchaseToken = typeof b.purchaseToken === "string" ? b.purchaseToken.trim() : "";
    const sub = SUBS.includes(productId), one = ONE_TIME.includes(productId);
    if (!again && ((!sub && !one) || !TOKEN.test(purchaseToken))) return send(res, 400, { ok: false, reason: "input" });
    const G = google || createGoogle({ fetchImpl, env, now });
    try {
      const u = await G.userOfToken(b.idToken);
      if (!u || u.disabled || !u.email) return send(res, 401, { ok: false, reason: "auth" });
      if (again) return await refresh(G, u, res);
      if (one) {
        const path = `${app}/purchases/products/${enc(productId)}/tokens/${enc(purchaseToken)}`;
        const g = await G.playApi(path), bad = playErr(g);
        if (bad) return send(res, bad.status, bad.body);
        const p = g.json || {};
        if (p.purchaseState === 2) return send(res, 200, { ok: false, reason: "pending" });
        if (p.purchaseState !== 0) return send(res, 200, { ok: false, reason: "expired" });   // annullato o rimborsato
        if (p.acknowledgementState !== 1 && p.consumptionState !== 1) {
          const a = await G.playApi(path + ":acknowledge", { method: "POST", body: {} });
          if (!a.ok) return send(res, 502, { ok: false, reason: "ack" });
        }
        return send(res, 200, { ok: true, premium: false });
      }
      // Prima l'account: senza account niente conferma a Google (Google rimborsa da sé dopo 3 giorni).
      if (!(await G.getDoc("users", u.email))) return send(res, 404, { ok: false, reason: "no-user" });
      const c = await checkSub(G, app, productId, purchaseToken, now());
      if (c.bad) return send(res, c.bad.status, c.bad.body);
      if (c.pending) return send(res, 200, { ok: false, reason: "pending" });
      if (c.obf && c.obf !== authorId(u.email)) return send(res, 409, { ok: false, reason: "owned" });   // comprato da un altro account
      // Un acquisto, un account: senza il legame di Google il primo che lo manda (chi l'ha comprato, subito dopo) lo tiene.
      const key = keyOf(purchaseToken), base = { email: u.email, productId, token: purchaseToken, at: now() };
      let prev = null;
      if (!(await G.createDoc("playPurchases", key, { ...base, status: "new" }))) {
        prev = await G.getDoc("playPurchases", key);
        if (prev && prev.email && prev.email !== u.email && !c.obf) return send(res, 409, { ok: false, reason: "owned" });
      }
      // Senza conferma Google rimborsa: niente Premium.
      if (c.active && c.needsAck && !(await ack(G, app, productId, purchaseToken, prev && prev.email === u.email ? prev : null, now()))) return send(res, 502, { ok: false, reason: "ack" });
      const doc = { ...base, at: (prev && Number(prev.at)) || base.at, status: c.active ? "active" : "inactive", state: c.state, until: c.until, plan: c.plan, checkedAt: now() };
      await G.putDoc("playPurchases", key, doc);
      const w = await savePlay(G, u.email, [{ id: key, data: doc }], now);
      if (!w.ok) return failed(res, w);
      if (!c.active) return send(res, 200, { ok: false, reason: "expired" });   // scaduto, sospeso, rimborsato: Premium di Google Play tolto
      return send(res, 200, { ok: true, premium: true, until: c.until, plan: c.plan });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: (e && e.code) || "failed" });
    }
  };
}

module.exports = createPlayVerify();
Object.assign(module.exports, { createPlayVerify, PACKAGE });
