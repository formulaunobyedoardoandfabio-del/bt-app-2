// Funzione su Vercel (1/11): gli avvisi di Stripe (webhook) dopo un pagamento sul sito.
// Indirizzo da mettere in Stripe → Sviluppatori → Webhook: https://bt-app-2.vercel.app/api/stripe-webhook, con gli
// eventi checkout.session.completed, customer.subscription.updated, customer.subscription.deleted. Il segreto di
// firma va in STRIPE_WEBHOOK_SECRET; l'account di servizio di Firebase in FIREBASE_SERVICE_ACCOUNT.
// Scrive SOLO questi campi di users/<email>: isPremium, plan, premiumSource ("stripe"), premiumUntil, stripeSubscriptionId,
// stripeCustomerId (account.js li lascia stare: li cambia solo il server). Il caffè non scrive niente.
// 12/12: + stripeEventAt (quando Stripe ha creato l'ultimo avviso applicato) e stripeEvents/<id> (avvisi già applicati).
const { send, rawBody, stripeSigOk, createGoogle } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");   // 6/12: chiamate esterne con un tempo massimo

const ON = ["active", "trialing", "past_due"];   // past_due: Stripe sta ancora riprovando la carta
const em = s => (typeof s === "string" ? s.trim().toLowerCase() : "");
const periodEnd = o => { const t = o.current_period_end || (o.items && o.items.data && o.items.data[0] && o.items.data[0].current_period_end); return t ? t * 1000 : null; };

// 12/12: un avviso si applica solo se non è più vecchio dell'ultimo applicato (stripeEventAt, in ms) e, se toglie il
// Premium, solo se è dell'abbonamento salvato nell'account: un "deleted" o un "updated" non attivo arrivato in ritardo non
// spegne il Premium di chi paga. Si scrive solo se l'account è ancora quello letto (updateTime); se intanto un altro avviso
// l'ha cambiato si rilegge, al massimo 3 volte (poi 500 e Stripe riprova).
async function inOrder(G, email, fields, at) {
  for (let i = 0; i < 3; i++) {
    const d = await G.getDocMeta("users", email);
    if (!d) return { ok: false, reason: "no-user" };
    const last = Number(d.data.stripeEventAt);
    if (Number.isFinite(last) && at < last) return { ok: false, skip: "old" };
    const saved = d.data.stripeSubscriptionId;
    if (!fields.isPremium && saved && fields.stripeSubscriptionId && saved !== fields.stripeSubscriptionId) return { ok: false, skip: "other-subscription" };
    const r = await G.patchUser(email, { ...fields, stripeEventAt: at }, { updateTime: d.updateTime });
    if (r.reason !== "changed") return r;
  }
  return { ok: false, reason: "busy" };
}

function createWebhook({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null } = {}) {
  const G = google || createGoogle({ fetchImpl, env, now });
  return async function handler(req, res) {
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.STRIPE_WEBHOOK_SECRET) return send(res, 503, { ok: false, reason: "config" });
    const payload = await rawBody(req);
    const sig = req.headers && (req.headers["stripe-signature"] || req.headers["Stripe-Signature"]);
    if (!stripeSigOk(payload, sig, env.STRIPE_WEBHOOK_SECRET, Math.floor(now() / 1000))) return send(res, 400, { ok: false, reason: "signature" });
    let ev = null;
    try { ev = JSON.parse(payload); } catch (e) { return send(res, 400, { ok: false, reason: "json" }); }
    const o = (ev && ev.data && ev.data.object) || {};
    let email = "", fields = null;
    if (ev.type === "checkout.session.completed" && o.mode === "subscription") {
      email = em((o.metadata || {}).email) || em(o.client_reference_id) || em((o.customer_details || {}).email);
      fields = { isPremium: true, plan: "stagione", premiumSource: "stripe", stripeSubscriptionId: o.subscription || null, stripeCustomerId: o.customer || null };
    } else if (ev.type === "customer.subscription.updated" || ev.type === "customer.subscription.deleted") {
      email = em((o.metadata || {}).email);
      const on = ev.type === "customer.subscription.updated" && ON.includes(o.status);
      fields = { isPremium: on, plan: "stagione", premiumSource: "stripe", stripeSubscriptionId: o.id || null, premiumUntil: periodEnd(o) };
    }
    if (!fields || !email) return send(res, 200, { ok: true, ignored: true });   // caffè e altri eventi: niente da scrivere
    // 12/12: Stripe può mandare lo stesso avviso più volte e in disordine. stripeEvents/<id> = avviso già applicato (lo
    // scrive solo il server): la seconda volta 200 e niente. created = quando Stripe l'ha creato (stripeEventAt nell'account).
    const evId = typeof ev.id === "string" && ev.id ? ev.id : null;
    const at = Number.isFinite(ev.created) ? ev.created * 1000 : null;
    try {
      if (evId && await G.getDoc("stripeEvents", evId)) return send(res, 200, { ok: true, duplicate: true });
      const r = at === null ? await G.patchUser(email, fields) : await inOrder(G, email, fields, at);
      if (!r.ok && !r.skip && r.reason !== "no-user") return send(res, 500, { ok: false, reason: "firestore" });   // Stripe riprova da sé
      if (evId) await G.createDoc("stripeEvents", evId, { type: ev.type, created: at || 0, at: now() }).catch(() => {});   // se non riesce, rifarlo non cambia niente
      if (r.skip) return send(res, 200, { ok: true, ignored: r.skip });
      return send(res, 200, { ok: true, user: r.ok ? "updated" : "missing" });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 500, { ok: false, reason: (e && e.code) || "error" });
    }
  };
}

module.exports = createWebhook();
module.exports.createWebhook = createWebhook;
module.exports.config = { api: { bodyParser: false } };   // la firma va controllata sul corpo così com'è
