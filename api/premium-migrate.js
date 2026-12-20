// Premium della versione 1.0 dal server (12/12, revisione B dei pagamenti). Prima il Premium della 1.0 (isPremium dato a
// mano) l'app lo spostava in users/<email>.app2.premium.sub, che l'utente può scrivere da solo: ora l'app non lo legge più
// (vale solo il Premium scritto dal server). Questa funzione, solo per gli admin (admins/<email> senza admin: false, come le
// regole di Firestore), lo fa scrivere al server: legacyPremium: { at } e, ricalcolati con writePremium (api/_lib/pay.js),
// isPremium true, premiumSource "legacy", premiumUntil null (senza scadenza). L'admin la lancia una volta dal Pannello
// Admin (PROMO, "Sposta i Premium vecchi") dopo aver pubblicato l'aggiornamento; si può ripetere (chi è già Premium sul
// server si salta).
// POST { idToken } → tutti gli account con app2.premium.sub true (non quelli di Google Play, src "play": li controlla
// Google con api/play-verify.js) o con isPremium true senza fonte (1.0 mai sistemati), senza Premium del server.
// POST { idToken, email } → solo quell'account (se non ha già il Premium del server).
// Risposte: { ok: true, found, migrated, left } (left > 0: tempo finito, si preme di nuovo) |
// { ok: false, reason }: auth 401, not-admin 403, input 400, no-user 404, config 503, failed 502.
// Serve FIREBASE_SERVICE_ACCOUNT nelle variabili di Vercel.
const { send, jsonBody, createGoogle, writePremium, premiumOf, EMAIL } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");

const LIMIT = 1000;
const BUDGET_MS = 7000;   // le funzioni di Vercel si fermano dopo 10 secondi: quello che resta si fa premendo di nuovo
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
// Premium della 1.0 senza Premium del server.
function legacyOf(d, now) {
  if (!isObj(d) || premiumOf(d, now).isPremium) return false;
  const pr = isObj(d.app2) && isObj(d.app2.premium) ? d.app2.premium : null;
  if (pr && pr.sub === true && pr.src !== "play") return true;
  return d.isPremium === true && !d.premiumSource && !d.stripeSubscriptionId && !isObj(d.stripe) && !isObj(d.play);
}

function createPremiumMigrate({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null, clock = () => Date.now() } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const b = await jsonBody(req);
    if (typeof b.idToken !== "string" || !b.idToken) return send(res, 401, { ok: false, reason: "auth" });
    const one = typeof b.email === "string" && b.email ? b.email.trim().toLowerCase() : null;
    if (one !== null && !EMAIL.test(one)) return send(res, 400, { ok: false, reason: "input" });
    const G = google || createGoogle({ fetchImpl, env, now });
    try {
      const u = await G.userOfToken(b.idToken);
      if (!u || u.disabled || !u.email) return send(res, 401, { ok: false, reason: "auth" });
      const adm = await G.getDoc("admins", u.email);
      if (!adm || adm.admin === false) return send(res, 403, { ok: false, reason: "not-admin" });
      // Riletto a ogni scrittura (writePremium): chi intanto ha avuto il Premium dal server si salta.
      const move = (email, check) => writePremium(G, email, d => (check(d) ? { fields: { legacyPremium: { at: now() } } } : { skip: "premium" }), now);
      if (one) {
        const w = await move(one, d => !premiumOf(d, now()).isPremium);
        if (w.reason === "no-user") return send(res, 404, { ok: false, reason: "no-user" });
        if (!w.ok && !w.skip) return send(res, 502, { ok: false, reason: "failed" });
        return send(res, 200, { ok: true, found: 1, migrated: w.ok ? 1 : 0, left: 0 });
      }
      const t0 = clock(), seen = new Map();
      for (const d of (await G.queryDocs("users", "app2.premium.sub", true, LIMIT)).concat(await G.queryDocs("users", "isPremium", true, LIMIT))) {
        if (legacyOf(d.data, now())) seen.set(d.id, d);
      }
      let migrated = 0, left = 0;
      for (const id of seen.keys()) {
        if (clock() - t0 > BUDGET_MS) { left++; continue; }
        const w = await move(id, d => legacyOf(d, now()));
        if (w.ok) migrated++;
        else if (!w.skip && w.reason !== "no-user") left++;
      }
      return send(res, 200, { ok: true, found: seen.size, migrated, left });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: e && e.code === "config" ? "config" : "failed" });
    }
  };
}

module.exports = createPremiumMigrate();
Object.assign(module.exports, { createPremiumMigrate, legacyOf });
