// Pagamenti veri (1/11, Edoardo: "connetti Stripe per il premium e per Buy me a coffee"; poi "nell'app con Google Play").
// - Nell'APK solo Google Play: Google vieta altri pagamenti, e anche i link o le schede del browser che portano a un
//   pagamento esterno, nelle app del Play Store. Plugin @capgo/native-purchases (Google Play Billing).
//   Premium = abbonamento "premium_stagione" con il piano base "stagione"; caffè = prodotto "caffe" da consumare (si
//   può offrire più volte). Edoardo li crea nella Play Console con questi nomi (vedi HANDOFF.md).
// - Sul sito Stripe: la nostra funzione su Vercel (api/stripe-checkout.js) apre la pagina di pagamento di Stripe; al
//   ritorno Stripe avvisa api/stripe-webhook.js, che scrive il Premium nell'account (users/<email>: isPremium).
// - 12/12: nell'APK il Premium di Google Play lo scrive il server (api/play-verify.js), mai l'app da sola: dopo l'acquisto
//   e a ogni apertura (sync) l'app manda a quella funzione gli acquisti che Google Play vede su questo telefono; lei li
//   controlla con Google, li conferma (acknowledge: senza conferma Google rimborsa entro 3 giorni) e scrive il Premium
//   nell'account (isPremium, premiumSource "play", premiumUntil). Così un acquisto rimasto a metà (app chiusa, rete persa,
//   pagamento in attesa) si recupera alla prossima apertura.
// Nessuna funzione lancia errori: rispondono { ok: false, reason } (cancelled, pending, unsupported, product, config,
// offline, failed, verify, owned).
const PRODUCTS = {
  premium: { id: "premium_stagione", plan: "stagione", month: "mese", type: "subs" },   // 7/11: + piano base "mese" (Mensile)
  coffee: { id: "caffe", type: "inapp" },
};
const API = "https://bt-app-2.vercel.app/api/";
const PURCHASED = ["PURCHASED", "1", 1];
// 12/12 revisione B: risposte certe del server su un abbonamento (le altre, come offline, si riprovano).
const SURE = ["expired", "invalid", "owned"];

// plugin: () => NativePurchases (o null); native: () => true nell'APK (lì mai Stripe, anche senza plugin);
// go: url => apre la pagina di Stripe (sul sito: la stessa scheda).
// 12/12 revisione B: una chiamata al server senza risposta entro timeoutMs vale come "offline" (si riprova).
function createBilling({ plugin = () => null, native = () => false, fetchImpl = (...a) => fetch(...a), api = API, go = url => { window.location.assign(url); }, timeoutMs = 15000 } = {}) {
  const P = () => { try { return plugin() || null; } catch (e) { return null; } };
  // 12/12 revisione B: acquisto e sync uno alla volta (sync parte anche quando l'app torna davanti, cioè anche alla fine
  // dell'acquisto): mai due giri con Google Play e col server insieme.
  let lane = Promise.resolve();
  const serial = fn => { const p = lane.then(fn); lane = p.catch(() => {}); return p; };
  // POST alla nostra funzione: { status, json } (json null se non è JSON); lancia senza rete o dopo timeoutMs.
  async function post(path, body) {
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    let timer = null;
    const late = new Promise((_, no) => { timer = setTimeout(() => { if (ac) ac.abort(); no(new Error("timeout")); }, timeoutMs); });
    try {
      return await Promise.race([late, (async () => {
        const r = await fetchImpl(api + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), ...(ac ? { signal: ac.signal } : {}) });
        let j = null;
        try { j = await r.json(); } catch (e) { j = null; }
        return { status: r.status, json: j };
      })()]);
    } finally { clearTimeout(timer); }
  }
  const isNative = () => { try { return !!native(); } catch (e) { return false; } };
  const where = () => (P() ? "play" : isNative() ? null : "stripe");
  async function supported() {
    const A = P();
    if (!A) return false;
    try { const r = await A.isBillingSupported(); return !!(r && r.isBillingSupported); } catch (e) { return false; }
  }
  async function products(kind) {
    const k = PRODUCTS[kind], A = P();
    if (!k || !A) return [];
    try { const r = await A.getProducts({ productIdentifiers: [k.id], productType: k.type }); return (r && Array.isArray(r.products)) ? r.products : []; } catch (e) { return []; }
  }
  // Il piano base dell'abbonamento (senza offerte), altrimenti il primo con quel piano.
  const basePlan = list => list.find(x => x.planIdentifier === PRODUCTS.premium.plan && !x.offerId) || list.find(x => x.planIdentifier === PRODUCTS.premium.plan) || list[0] || null;
  // 1/11 sera: offerta della festa (Black Friday, Natale, Befana, Monza) creata nella Play Console con lo stesso nome.
  // 7/11: il piano Mensile solo se esiste davvero nella Play Console (piano base "mese"), mai al posto della Stagione.
  const monthPlan = list => list.find(x => x.planIdentifier === PRODUCTS.premium.month && !x.offerId) || list.find(x => x.planIdentifier === PRODUCTS.premium.month) || null;
  const saleOffer = (list, sale) => (sale ? list.find(x => x.planIdentifier === PRODUCTS.premium.plan && x.offerId === sale) || null : null);
  // Prezzi veri di Google Play (con la valuta del telefono); sul sito {}.
  async function prices(sale = null) {
    const out = {};
    const list = await products("premium"), pr = basePlan(list), so = saleOffer(list, sale), co = (await products("coffee"))[0];
    if (pr && pr.priceString) out.premium = pr.priceString;
    const pm = monthPlan(list);
    if (pm && pm.priceString) out.premiumMonth = pm.priceString;
    if (so && so.priceString) out.sale = { id: sale, price: so.priceString };
    if (co && co.priceString) out.coffee = co.priceString;
    return out;
  }
  // 12/12: un acquisto di Google Play al server (api/play-verify.js) col gettone dell'accesso (idToken).
  // { ok: true, premium, until } se il server l'ha controllato; altrimenti { ok: false, reason } (pending, expired,
  // invalid, owned...; offline se il server non risponde o non è ancora configurato: si riprova alla prossima apertura).
  async function verify(purchaseToken, productId, idToken) {
    if (!idToken || !purchaseToken) return { ok: false, reason: "offline" };
    return ask("play-verify", { idToken, purchaseToken, productId });
  }
  // Risposta della nostra funzione: { ok: true, ...json } o { ok: false, reason } (offline: senza rete, tempo scaduto,
  // errore 5xx o risposta non JSON: si riprova).
  async function ask(path, body) {
    try {
      const { status, json: j } = await post(path, body);
      if (j && j.ok) return { ...j, ok: true, ...(path === "play-verify" ? { premium: !!j.premium, until: j.until || null } : {}) };
      return { ok: false, reason: (status >= 500 || !j) ? "offline" : (j.reason || "failed") };
    } catch (e) { return { ok: false, reason: "offline" }; }
  }
  // who: { email, token, idToken } (token: identificativo dell'account non leggibile, per Google; mai l'email in chiaro;
  // idToken: gettone dell'accesso, per il server che controlla l'acquisto).
  const buy = (kind, who = {}) => serial(() => buyNow(kind, who));
  async function buyNow(kind, who) {
    const k = PRODUCTS[kind];
    if (!k) return { ok: false, reason: "kind" };
    const A = P();
    if (A) {
      if (!(await supported())) return { ok: false, reason: "unsupported" };
      let extra = { isConsumable: true };
      if (kind === "premium") {
        const month = who.plan === "month";
        const list = await products("premium"), p = month ? monthPlan(list) : saleOffer(list, who.sale) || basePlan(list);
        if (!p) return { ok: false, reason: "product" };
        // 12/12: la conferma a Google Play la dà il server dopo averlo controllato (autoAcknowledgePurchases: false).
        extra = { planIdentifier: month ? k.month : k.plan, ...(p.offerToken ? { offerToken: p.offerToken } : {}), autoAcknowledgePurchases: false };
      }
      try {
        const tx = await A.purchaseProduct({ productIdentifier: k.id, productType: k.type, ...extra, ...(who.token ? { appAccountToken: String(who.token).slice(0, 64) } : {}) });
        const st = tx && tx.purchaseState;
        if (st === "PENDING" || st === "2" || st === 2) return { ok: false, reason: "pending" };
        if (!tx || !(tx.purchaseToken || tx.transactionId)) return { ok: false, reason: "failed" };
        const done = { ok: true, via: "play", token: tx.purchaseToken || null, orderId: tx.orderId || null };
        if (kind !== "premium") return done;   // il caffè non dà niente: lo consuma il plugin
        // Premium solo col sì del server; se non risponde il pagamento resta da confermare e si riprova all'apertura.
        const v = await verify(tx.purchaseToken, k.id, who.idToken);
        if (v.ok && v.premium) return done;
        return { ok: false, reason: v.reason === "pending" || v.reason === "owned" ? v.reason : v.reason === "offline" ? "verify" : "failed" };
      } catch (e) {
        const m = String((e && (e.code || e.message)) || "");
        return { ok: false, reason: /cancel/i.test(m) ? "cancelled" : /not.?found|unavailable|item/i.test(m) ? "product" : "failed" };
      }
    }
    if (isNative()) return { ok: false, reason: "unsupported" };   // APK senza Google Play: mai Stripe nell'app
    try {
      const r = await fetchImpl(api + "stripe-checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, email: who.email || null, ...(kind === "premium" && who.plan === "month" ? { plan: "month" } : {}), ...(who.sale ? { sale: who.sale } : {}) }) });
      let j = null;
      try { j = await r.json(); } catch (e) { j = null; }
      if (!r.ok || !j || !j.url) return { ok: false, reason: (j && j.reason) || "failed" };
      go(j.url);
      return { ok: true, via: "stripe", redirect: true };
    } catch (e) { return { ok: false, reason: "offline" }; }
  }
  // Abbonamento di Google Play attivo su questo telefono: true, false, o null se non si sa (sito, errore).
  async function playActive() {
    const A = P();
    if (!A) return null;
    try {
      const r = await A.getPurchases({ productType: PRODUCTS.premium.type });
      const list = (r && Array.isArray(r.purchases)) ? r.purchases : [];
      return list.some(t => t && t.productIdentifier === PRODUCTS.premium.id && PURCHASED.includes(t.purchaseState));
    } catch (e) { return null; }
  }
  // 12/12: all'apertura (solo APK) gli acquisti che Google Play vede su questo telefono vanno al server, che li controlla,
  // li conferma e scrive il Premium: si recupera così un acquisto rimasto a metà. Il caffè rimasto da consumare si
  // conferma e si consuma (si può offrire di nuovo). { premium: true } se il server ha scritto il Premium, sent = quanti.
  // 12/12 revisione B: decided = risposta certa sull'abbonamento (Google Play non ne vede nessuno, oppure il server li ha
  // controllati tutti: attivo, scaduto, non valido o di un altro account); false se Google Play o il server non hanno
  // risposto (senza rete, 503, tempo scaduto) o se un acquisto è ancora in attesa. Uno alla volta con buy.
  const sync = idToken => serial(() => syncNow(idToken));
  async function syncNow(idToken) {
    const A = P();
    if (!A || !idToken) return { premium: false, sent: 0, decided: false };
    let premium = false, sent = 0, decided = true;
    for (const k of [PRODUCTS.premium, PRODUCTS.coffee]) {
      const sub = k === PRODUCTS.premium;
      let list = [];
      try { const r = await A.getPurchases({ productType: k.type }); list = (r && Array.isArray(r.purchases)) ? r.purchases : []; } catch (e) { list = []; if (sub) decided = false; }
      for (const t of list) {
        if (!t || t.productIdentifier !== k.id) continue;
        if (!t.purchaseToken || !PURCHASED.includes(t.purchaseState)) { if (sub) decided = false; continue; }   // in attesa: alla prossima
        const v = await verify(t.purchaseToken, k.id, idToken);
        sent++;
        if (v.ok && v.premium) premium = true;
        if (sub && !v.ok && !SURE.includes(v.reason)) decided = false;
        if (k === PRODUCTS.coffee && A.consumePurchase) { try { await A.consumePurchase({ purchaseToken: t.purchaseToken }); } catch (e) {} }
      }
    }
    return { premium, sent, decided };
  }
  // 12/12 revisione B: rinnovo di Google Play (anche sul sito): il server ricontrolla con Google gli acquisti dell'account
  // (api/play-verify.js, refresh) e riscrive il Premium. { ok: true, premium, until, source } o { ok: false, reason }.
  const refresh = idToken => (idToken ? serial(() => ask("play-verify", { idToken, refresh: true })) : Promise.resolve({ ok: false, reason: "offline" }));
  // 12/12 revisione B: Pannello Admin, "Sposta i Premium vecchi" (api/premium-migrate.js, solo admin):
  // { ok: true, found, migrated, left } o { ok: false, reason } (auth, not-admin, config, offline, failed).
  const migrateLegacy = idToken => (idToken ? ask("premium-migrate", { idToken }) : Promise.resolve({ ok: false, reason: "auth" }));
  // Disdetta: la pagina degli abbonamenti di Google Play.
  async function manage() {
    const A = P();
    if (!A) return false;
    try { await A.manageSubscriptions(); return true; } catch (e) { return false; }
  }
  return { where, supported, prices, buy, playActive, sync, refresh, migrateLegacy, manage };
}

// Messaggi per chi paga (in italiano, senza dettagli tecnici).
const BUY_MSG = {
  cancelled: "Pagamento annullato",
  pending: "Pagamento in attesa: il Premium si attiva quando Google Play lo conferma",
  unsupported: "Su questo telefono i pagamenti di Google Play non sono disponibili",
  product: "Acquisto non ancora disponibile: riprova più avanti",
  config: "Pagamenti non ancora attivi: riprova più avanti",
  offline: "Nessuna connessione: riprova",
  email: "Per il Premium serve un account con l'email",
  failed: "Pagamento non riuscito: riprova",
  verify: "Pagamento ricevuto da Google Play: il Premium si attiva appena lo confermiamo. Se non succede, riapri l'app tra poco",
  owned: "Questo abbonamento di Google Play è già legato a un altro account",
};

module.exports = { createBilling, PRODUCTS, BUY_MSG };
