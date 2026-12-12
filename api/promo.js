// Codice promo per tutti i nuovi account (25/11, Edoardo: "solo per i nuovi account, quell'account può utilizzarlo
// una volta sola su quel dispositivo"). L'app manda il codice, il gettone di accesso e l'ID di Android del telefono.
// Il server controlla da sé che il codice sia di quelli "nuovi" (shared/bt-promo), che l'account sia nato da al massimo
// fresh giorni (data di Authentication, non quella che dice il telefono), e segna l'uso una volta per account
// (promouse/<codice>_<uid>) e una per telefono (promodev/<codice>_<impronta segreta dell'ID>).
// POST { code, idToken, device } → { ok: true, days } o { ok: false, reason: "nessuno" | "vecchio" | "usato" |
// "dispositivo" | "auth" | "device" | ... }
//
// 6/12 (Edoardo): codici della griglia dell'Avvento (src/logic/advent.js), fatti qui e mai scritti in shared/ (che si
// legge senza account). Il 24 un codice per sé, due caselle a caso un codice da regalare: chi l'ha trovato non lo usa.
// POST { action: "avvento", box, idToken } → { ok: true, code, days, kind } o { ok: false, reason: "casella" | "presto" |
// "auth" | ... }. Stesso codice se lo si chiede di nuovo (avvento/<anno>_<uid>_<casella>), codice in advcode/<codice>.
// POST { action: "riscatta", code, idToken } → { ok: true, days, kind } o { ok: false, reason: "nessuno" | "altro" |
// "tuo" | "usato" | "preso" | "auth" | ... }. Una volta sola per codice (advuse/<codice>).
const { send, jsonBody, createGoogle } = require("./_lib/pay");
const PR = require("../src/logic/promo");
const AV = require("../src/logic/advent");
const { DEVICE } = require("./f1pass");
const { fetchT } = require("./_lib/net");   // 6/12: chiamate esterne con un tempo massimo

async function avvento(b, G, u, t) {
  const box = Number(b.box), year = AV.romeYear(t), kind = AV.codeBoxes(AV.seedOf(u.email), year)[box];
  if (!Number.isInteger(box) || !kind) return { ok: false, reason: "casella" };
  if (AV.openableUpTo(t) < box) return { ok: false, reason: "presto" };
  const days = AV.DAYS[kind], id = `${year}_${u.uid}_${box}`;
  const have = await G.getDoc("avvento", id);
  if (have && PR.CODE_RE.test(String(have.code || ""))) return { ok: true, code: have.code, days, kind };
  const shared = await G.getDoc("shared", "bt-promo").catch(() => null), taken = PR.cleanPromo(shared).codes.map(c => c.code);
  for (let i = 0; i < 8; i++) {
    const code = PR.newCode(Math.random, taken);
    if (!(await G.createDoc("advcode", code, { kind, uid: u.uid, days, year, box, at: t }))) { taken.push(code); continue; }
    if (await G.createDoc("avvento", id, { code, at: t })) return { ok: true, code, days, kind };
    // due richieste insieme: vale quella arrivata prima
    await G.delDoc("advcode", code).catch(() => {});
    const again = await G.getDoc("avvento", id);
    if (again && PR.CODE_RE.test(String(again.code || ""))) return { ok: true, code: again.code, days, kind };
    break;
  }
  return { ok: false, reason: "failed" };
}

async function riscatta(b, G, u, t) {
  const code = typeof b.code === "string" ? b.code.trim() : "";
  if (!PR.CODE_RE.test(code)) return { ok: false, reason: "formato" };
  const c = await G.getDoc("advcode", code);
  if (!c || (c.kind !== "self" && c.kind !== "regalo")) return { ok: false, reason: "nessuno" };
  if (c.kind === "self" && c.uid !== u.uid) return { ok: false, reason: "altro" };
  if (c.kind === "regalo" && c.uid === u.uid) return { ok: false, reason: "tuo" };
  if (!(await G.createDoc("advuse", code, { uid: u.uid, at: t }))) return { ok: false, reason: c.kind === "regalo" ? "preso" : "usato" };
  return { ok: true, days: Math.max(1, Math.min(365, Math.floor(Number(c.days) || AV.DAYS[c.kind]))), kind: c.kind };
}

function createPromo({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT && !google) return send(res, 503, { ok: false, reason: "config" });
    const G = google || createGoogle({ fetchImpl, env, now });
    const b = await jsonBody(req);
    if (b.action === "avvento" || b.action === "riscatta") {
      try {
        const u = await G.userOfToken(b.idToken);
        if (!u || u.disabled) return send(res, 401, { ok: false, reason: "auth" });
        return send(res, 200, await (b.action === "avvento" ? avvento(b, G, u, now()) : riscatta(b, G, u, now())));
      } catch (e) {
        return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: (e && e.code) || "failed" });
      }
    }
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
      // 12/12: anche l'uid nel documento, così l'eliminazione dell'account lo trova pure quando il codice non c'è più.
      if (!(await G.createDoc("promouse", userId, { at: now(), uid: u.uid }))) return send(res, 200, { ok: false, reason: "usato" });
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
