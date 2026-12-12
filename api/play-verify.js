// Google Play (12/12, revisione dei pagamenti: il Premium di Google Play lo dava l'app da sola, senza controllo, e un
// acquisto rimasto a metà non si recuperava). L'APK manda qui ogni acquisto di Google Play subito dopo averlo fatto e a
// ogni apertura (così un acquisto rimasto a metà, app chiusa o rete persa, si recupera):
// POST { idToken, purchaseToken, productId }
// La funzione chiede a Google Play (API Google Play Developer v3: purchases.subscriptionsv2.get per l'abbonamento,
// purchases.products.get per il caffè) se l'acquisto è vero e valido, lo conferma (acknowledge) se non era ancora
// confermato e solo allora scrive il Premium in users/<email> dell'account del gettone: isPremium, plan ("stagione" o
// "mese"), premiumSource "play", premiumUntil (la scadenza data da Google Play, in ms). Un acquisto vale per un solo
// account: playPurchases/<impronta del token> = { email } (lo scrive solo questa funzione). Il caffè si conferma e basta.
// Serve FIREBASE_SERVICE_ACCOUNT, invitato nella Play Console e con l'API Google Play Android Developer attiva (HANDOFF.md).
// Risposte: { ok: true, premium: true, until, plan } (abbonamento) | { ok: true, premium: false } (caffè) |
// { ok: false, reason }: auth 401, input 400, invalid 400 (Google non lo conosce), pending 200, expired 200, owned 409
// (di un altro account), no-user 404, config 503, play-access 503 (account di servizio senza permessi), failed/ack 502.
const crypto = require("crypto");
const { send, jsonBody, createGoogle } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");
const PACKAGE = require("../capacitor.config.json").appId;

const SUBS = ["premium_stagione"];   // come PRODUCTS di src/services/billing.js
const ONE_TIME = ["caffe"];
const PLANS = ["stagione", "mese"];
// Stati in cui l'abbonamento dà il Premium: attivo, nel periodo di tolleranza (Google riprova il pagamento), disdetto ma
// non ancora scaduto (vale fino a expiryTime).
const ON = ["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD", "SUBSCRIPTION_STATE_CANCELED"];
const TOKEN = /^[^\s/?#]{1,4096}$/;   // il token di Google Play va nell'indirizzo: niente spazi né / ? #

// Risposta di Google Play che non è un acquisto: { status, body } da mandare, null se va bene.
function playErr(g) {
  if (g.status === 401 || g.status === 403) return { status: 503, body: { ok: false, reason: "play-access" } };
  if (g.status === 400 || g.status === 404 || g.status === 410) return { status: 400, body: { ok: false, reason: "invalid" } };
  if (!g.ok) return { status: 502, body: { ok: false, reason: "failed" } };
  return null;
}

function createPlayVerify({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null, packageName = PACKAGE } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const b = await jsonBody(req);
    if (typeof b.idToken !== "string" || !b.idToken) return send(res, 401, { ok: false, reason: "auth" });
    const productId = typeof b.productId === "string" ? b.productId : "";
    const purchaseToken = typeof b.purchaseToken === "string" ? b.purchaseToken.trim() : "";
    const sub = SUBS.includes(productId), one = ONE_TIME.includes(productId);
    if ((!sub && !one) || !TOKEN.test(purchaseToken)) return send(res, 400, { ok: false, reason: "input" });
    const G = google || createGoogle({ fetchImpl, env, now });
    const enc = encodeURIComponent, app = enc(packageName);
    try {
      const u = await G.userOfToken(b.idToken);
      if (!u || u.disabled || !u.email) return send(res, 401, { ok: false, reason: "auth" });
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
      const g = await G.playApi(`${app}/purchases/subscriptionsv2/tokens/${enc(purchaseToken)}`), bad = playErr(g);
      if (bad) return send(res, bad.status, bad.body);
      const s = g.json || {};
      const items = (Array.isArray(s.lineItems) ? s.lineItems : []).filter(x => x && x.productId === productId);
      if (!items.length) return send(res, 400, { ok: false, reason: "invalid" });
      if (s.subscriptionState === "SUBSCRIPTION_STATE_PENDING") return send(res, 200, { ok: false, reason: "pending" });
      const until = Math.max(...items.map(x => Date.parse(x.expiryTime) || 0));
      if (!ON.includes(s.subscriptionState) || !(until > now())) return send(res, 200, { ok: false, reason: "expired" });
      // Un acquisto, un account: il primo che lo manda (chi l'ha comprato, subito dopo l'acquisto) lo tiene.
      const key = crypto.createHash("sha256").update(purchaseToken).digest("hex");
      if (!(await G.createDoc("playPurchases", key, { email: u.email, productId, at: now() }))) {
        const d = await G.getDoc("playPurchases", key);
        if (d && d.email && d.email !== u.email) return send(res, 409, { ok: false, reason: "owned" });
      }
      if (s.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING") {
        const a = await G.playApi(`${app}/purchases/subscriptions/${enc(productId)}/tokens/${enc(purchaseToken)}:acknowledge`, { method: "POST", body: {} });
        if (!a.ok) return send(res, 502, { ok: false, reason: "ack" });   // senza conferma Google rimborsa: niente Premium
      }
      const plan = items.map(x => x.offerDetails && x.offerDetails.basePlanId).find(p => PLANS.includes(p)) || "stagione";
      const w = await G.patchUser(u.email, { isPremium: true, plan, premiumSource: "play", premiumUntil: until });
      if (!w.ok) return send(res, w.reason === "no-user" ? 404 : 502, { ok: false, reason: w.reason === "no-user" ? "no-user" : "failed" });
      return send(res, 200, { ok: true, premium: true, until, plan });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: (e && e.code) || "failed" });
    }
  };
}

module.exports = createPlayVerify();
Object.assign(module.exports, { createPlayVerify, PACKAGE });
