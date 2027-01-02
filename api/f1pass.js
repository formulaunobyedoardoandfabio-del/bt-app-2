// F1 Pass (25/11, Edoardo: "un tasto che ricorda e tiene loggato un user dopo aver disinstallato l'app"). Nell'APK,
// con "Mantieni il mio F1 Pass" acceso, l'app lega l'account all'ID di Android del telefono (resta uguale se si
// reinstalla l'app). Se dopo una reinstallazione non c'è la sessione, l'app manda l'ID e riceve un gettone per
// rientrare senza password (auth.signInWithCustomToken).
// POST { action: "save", idToken, device } → lega questo telefono all'account (serve l'accesso fatto)
// POST { action: "login", device }         → { ok: true, token } o { ok: false, reason: "none" }
// POST { action: "drop", device }          → toglie il legame di questo telefono ("Esci", casella spenta)
// In Firestore f1pass/<impronta segreta dell'ID> = { uid, at }: mai l'ID in chiaro, mai l'email. Lo scrive solo questa
// funzione (account di servizio). Un account eliminato o disattivato non rientra: il legame si cancella.
const { send, jsonBody, createGoogle } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");   // 6/12: chiamate esterne con un tempo massimo

const DEVICE = /^[0-9a-fA-F]{8,64}$/;   // ANDROID_ID: 16 cifre esadecimali (qualche telefono vecchio ne ha meno)

function createF1Pass({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const G = google || createGoogle({ fetchImpl, env, now });
    const b = await jsonBody(req);
    const device = typeof b.device === "string" ? b.device.trim() : "";
    if (!DEVICE.test(device)) return send(res, 400, { ok: false, reason: "device" });
    try {
      const key = G.secretHash("f1pass", device.toLowerCase());
      if (b.action === "save") {
        const u = await G.userOfToken(b.idToken);
        if (!u || u.disabled) return send(res, 401, { ok: false, reason: "auth" });
        await G.putDoc("f1pass", key, { uid: u.uid, at: now() });
        return send(res, 200, { ok: true });
      }
      if (b.action === "drop") {
        await G.delDoc("f1pass", key);
        return send(res, 200, { ok: true });
      }
      if (b.action === "login") {
        const d = await G.getDoc("f1pass", key);
        if (!d || typeof d.uid !== "string" || !d.uid) return send(res, 200, { ok: false, reason: "none" });
        const u = await G.userOfUid(d.uid);
        if (!u || u.disabled) { await G.delDoc("f1pass", key).catch(() => {}); return send(res, 200, { ok: false, reason: "none" }); }
        return send(res, 200, { ok: true, token: G.customToken(u.uid) });
      }
      return send(res, 400, { ok: false, reason: "action" });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: (e && e.code) || "failed" });
    }
  };
}

module.exports = createF1Pass();
Object.assign(module.exports, { createF1Pass, DEVICE });
