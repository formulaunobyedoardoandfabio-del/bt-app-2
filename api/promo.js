// Codice promo per tutti i nuovi account (25/11, Edoardo: "solo per i nuovi account, quell'account può utilizzarlo
// una volta sola su quel dispositivo"). L'app manda il codice, il gettone di accesso e l'ID di Android del telefono.
// Il server controlla da sé che il codice sia di quelli "nuovi" (shared/bt-promo), che l'account sia nato da al massimo
// fresh giorni (data di Authentication, non quella che dice il telefono), e segna l'uso una volta per account
// (promouse/<codice>_<uid>) e una per telefono (promodev/<codice>_<impronta segreta dell'ID>).
// POST { code, idToken, device } → { ok: true, days } o { ok: false, reason: "nessuno" | "vecchio" | "usato" |
// "dispositivo" | "auth" | "device" | ... }
const { send, jsonBody, createGoogle } = require("./_lib/pay");
const PR = require("../src/logic/promo");
const { DEVICE } = require("./f1pass");

function createPromo({ fetchImpl = (...a) => fetch(...a), env = process.env, now = () => Date.now(), google = null } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const G = google || createGoogle({ fetchImpl, env, now });
    const b = await jsonBody(req);
    const code = typeof b.code === "string" ? b.code.trim() : "", device = typeof b.device === "string" ? b.device.trim().toLowerCase() : "";
    if (!PR.CODE_RE.test(code)) return send(res, 400, { ok: false, reason: "formato" });
    if (!DEVICE.test(device)) return send(res, 400, { ok: false, reason: "device" });
    try {
      const u = await G.userOfToken(b.idToken);
      if (!u || u.disabled) return send(res, 401, { ok: false, reason: "auth" });
      const doc = await G.getDoc("shared", "bt-promo");
      const hit = PR.cleanPromo(doc).codes.find(x => x.code === code && x.to === PR.OPEN);
      if (!hit) return send(res, 200, { ok: false, reason: "nessuno" });
      if (!PR.freshEnough(hit, u.created, now())) return send(res, 200, { ok: false, reason: "vecchio" });
      const userId = code + "_" + u.uid, devId = code + "_" + G.secretHash("promo", device);
      if (!(await G.createDoc("promouse", userId, { at: now() }))) return send(res, 200, { ok: false, reason: "usato" });
      if (!(await G.createDoc("promodev", devId, { at: now() }))) {
        await G.delDoc("promouse", userId).catch(() => {});   // il telefono l'ha già usato: l'account resta libero
        return send(res, 200, { ok: false, reason: "dispositivo" });
      }
      return send(res, 200, { ok: true, days: hit.days });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: (e && e.code) || "failed" });
    }
  };
}

module.exports = createPromo();
Object.assign(module.exports, { createPromo });
