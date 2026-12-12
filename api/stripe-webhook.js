// Funzione su Vercel (1/11): gli avvisi di Stripe (webhook) dopo un pagamento sul sito.
// Indirizzo da mettere in Stripe → Sviluppatori → Webhook: https://bt-app-2.vercel.app/api/stripe-webhook, con gli
// eventi checkout.session.completed, customer.subscription.updated, customer.subscription.deleted. Il segreto di
// firma va in STRIPE_WEBHOOK_SECRET; l'account di servizio di Firebase in FIREBASE_SERVICE_ACCOUNT.
// Scrive SOLO campi del server in users/<email> (account.js li lascia stare). Il caffè non scrive niente.
// 12/12: + stripeEvents/<id> (avvisi già applicati).
// 12/12 revisione A: ogni abbonamento ha il suo stato in stripe.subs (api/_lib/pay.js), e isPremium, premiumSource,
// premiumUntil, plan si ricalcolano da tutte le fonti (anche Google Play): un "deleted" di Stripe non spegne il Premium di
// Google Play, né quello di un altro abbonamento ancora attivo. Con STRIPE_SECRET_KEY lo stato si chiede a Stripe
// (GET /v1/subscriptions/<id>) e si scrive quello di adesso, così l'ordine di arrivo non conta più (anche per due avvisi
// dello stesso secondo); senza la chiave si usa quello dell'avviso, come prima, e si scrive un avviso nel log.
// Restano anche i campi di prima: stripeSubscriptionId (l'abbonamento attivo più lungo, se no l'ultimo; serve a
// api/delete-account.js), stripeCustomerId, stripeEventAt.
const { send, rawBody, stripeSigOk, createGoogle, STRIPE_ON, PLANS, stripeOf, writePremium } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");   // 6/12: chiamate esterne con un tempo massimo

const em = s => (typeof s === "string" ? s.trim().toLowerCase() : "");
const periodEnd = o => { const t = o.current_period_end || (o.items && o.items.data && o.items.data[0] && o.items.data[0].current_period_end); return t ? t * 1000 : null; };
const KEEP_DAYS = 90;   // stripeEvents/<id>.expireAt: dopo 90 giorni lo può togliere la regola TTL di Firestore
const MAX_SUBS = 5;

// Mensile se il prezzo è STRIPE_PRICE_PREMIUM_MONTH o se lo dice metadata.plan (la sessione di checkout); se no null.
function planOf(o, env) {
  const price = o && o.items && o.items.data && o.items.data[0] && o.items.data[0].price;
  if (price && env.STRIPE_PRICE_PREMIUM_MONTH && price.id === env.STRIPE_PRICE_PREMIUM_MONTH) return "mese";
  const p = o && o.metadata && o.metadata.plan;
  return PLANS.includes(p) ? p : null;
}
// Lo stato di adesso dell'abbonamento, da Stripe. Se non risponde: errore (500, Stripe riprova).
async function stripeSub(id, key, fetchImpl) {
  const r = await fetchImpl("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(id), { headers: { Authorization: "Bearer " + key } });
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j || j.id !== id) throw Object.assign(new Error("stripe"), { code: "stripe" });
  return j;
}

function createWebhook({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null, log = console } = {}) {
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
    let email = "", subId = null, customerId = null, fromEvent = null;
    if (ev.type === "checkout.session.completed" && o.mode === "subscription") {
      email = em((o.metadata || {}).email) || em(o.client_reference_id) || em((o.customer_details || {}).email);
      subId = o.subscription || null; customerId = o.customer || null;
      fromEvent = { status: "active", until: null, plan: planOf(o, env) };
    } else if (ev.type === "customer.subscription.updated" || ev.type === "customer.subscription.deleted") {
      email = em((o.metadata || {}).email);
      subId = o.id || null; customerId = o.customer || null;
      fromEvent = { status: ev.type === "customer.subscription.deleted" ? "canceled" : o.status, until: periodEnd(o), plan: planOf(o, env) };
    }
    if (!fromEvent || !email || typeof subId !== "string") return send(res, 200, { ok: true, ignored: true });   // caffè e altri eventi: niente da scrivere
    // 12/12: Stripe può mandare lo stesso avviso più volte e in disordine. stripeEvents/<id> = avviso già applicato (lo
    // scrive solo il server): la seconda volta 200 e niente. created = quando Stripe l'ha creato.
    const evId = typeof ev.id === "string" && ev.id ? ev.id : null;
    const at = Number.isFinite(ev.created) ? ev.created * 1000 : null;
    const key = env.STRIPE_SECRET_KEY || "";
    try {
      if (evId && await G.getDoc("stripeEvents", evId)) return send(res, 200, { ok: true, duplicate: true });
      if (!key) log.warn("stripe-webhook: manca STRIPE_SECRET_KEY, uso lo stato scritto nell'avviso " + String(evId));
      const r = await writePremium(G, email, async data => {
        const cur = stripeOf(data), prev = cur.subs[subId];
        // Filtro veloce: un avviso più vecchio dell'ultimo applicato per questo abbonamento non serve (senza la chiave è
        // l'unica difesa contro il disordine).
        if (at !== null && prev && Number(prev.at) > at) return { skip: "old" };
        const s = key ? await stripeSub(subId, key, fetchImpl) : null;
        const st = s ? { status: s.status, until: periodEnd(s), plan: planOf(s, env) } : fromEvent;
        const subs = { ...cur.subs, [subId]: { status: st.status || null, until: st.until || (prev && prev.until) || null, plan: st.plan || fromEvent.plan || (prev && prev.plan) || "stagione", at: Math.max(at || 0, Number(prev && prev.at) || 0) } };
        // Al massimo MAX_SUBS abbonamenti: prima quelli attivi, poi i più recenti.
        const ids = Object.keys(subs).sort((a, b) => (STRIPE_ON.includes(subs[b].status) - STRIPE_ON.includes(subs[a].status)) || ((Number(subs[b].until) || 0) - (Number(subs[a].until) || 0)) || ((Number(subs[b].at) || 0) - (Number(subs[a].at) || 0)));
        const kept = Object.fromEntries(ids.slice(0, MAX_SUBS).map(id => [id, subs[id]]));
        const main = STRIPE_ON.includes(kept[ids[0]].status) ? ids[0] : subId;
        const lastAt = Math.max(Number(data.stripeEventAt) || 0, at || 0);
        return { fields: { stripe: { subs: kept, customerId: customerId || cur.customerId }, stripeSubscriptionId: main, stripeCustomerId: customerId || cur.customerId, ...(lastAt ? { stripeEventAt: lastAt } : {}) } };
      }, now);
      // Account che non c'è: 200 (Stripe non insiste) ma l'avviso NON si segna, così un "Resend" da Stripe più tardi vale.
      if (r.reason === "no-user") return send(res, 200, { ok: true, user: "missing" });
      if (!r.ok && !r.skip) return send(res, 500, { ok: false, reason: "firestore" });   // Stripe riprova da sé
      if (evId) await G.createDoc("stripeEvents", evId, { type: ev.type, created: at || 0, at: now(), expireAt: new Date(now() + KEEP_DAYS * 864e5) }).catch(() => {});   // se non riesce, rifarlo non cambia niente
      if (r.skip) return send(res, 200, { ok: true, ignored: r.skip });
      return send(res, 200, { ok: true, user: "updated" });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 500, { ok: false, reason: (e && e.code) || "error" });
    }
  };
}

module.exports = createWebhook();
module.exports.createWebhook = createWebhook;
module.exports.config = { api: { bodyParser: false } };   // la firma va controllata sul corpo così com'è
