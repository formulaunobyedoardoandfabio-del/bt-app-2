// F1 Pass e codice promo dei nuovi account, lato app (25/11). Parla con api/f1pass.js e api/promo.js su Vercel.
// L'ID del telefono viene dal plugin nativo BtIcon (deviceId: ANDROID_ID); sul sito non c'è e queste funzioni non si
// vedono. Nessuna funzione lancia errori.
const API = "https://bt-app-2.vercel.app/api/";
const DEVICE = /^[0-9a-fA-F]{8,64}$/;

function createPass({ plugin = () => null, fetchImpl = (...a) => fetch(...a), api = API, timeoutMs = 6000 } = {}) {
  const P = () => { try { return plugin() || null; } catch (e) { return null; } };
  const available = () => { const p = P(); return !!(p && typeof p.deviceId === "function"); };
  let idCache = null;
  async function deviceId() {
    if (idCache) return idCache;
    const p = P();
    if (!p || typeof p.deviceId !== "function") return null;
    try { const r = await p.deviceId(); const id = r && typeof r.id === "string" ? r.id.trim() : ""; if (DEVICE.test(id)) idCache = id; return idCache; } catch (e) { return null; }
  }
  // POST con un tempo massimo: risposta JSON, oppure null (niente rete, server giù).
  async function post(path, body) {
    let timer;
    try {
      const r = await Promise.race([
        fetchImpl(api + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("timeout")), timeoutMs); }),
      ]);
      let j = null;
      try { j = await r.json(); } catch (e) { j = null; }
      return j && typeof j === "object" ? j : null;
    } catch (e) { return null; } finally { clearTimeout(timer); }
  }
  // Lega questo telefono all'account (idToken: gettone dell'accesso appena fatto). true se il server l'ha salvato.
  async function save(idToken) {
    const device = await deviceId();
    if (!device || !idToken) return false;
    const j = await post("f1pass", { action: "save", idToken, device });
    return !!(j && j.ok);
  }
  async function drop() {
    const device = await deviceId();
    if (!device) return true;   // niente telefono, niente legame
    const j = await post("f1pass", { action: "drop", device });
    return !!(j && j.ok);
  }
  // { token } per rientrare, { none: true } se questo telefono non ha un F1 Pass, null se non si sa (rete).
  async function login() {
    const device = await deviceId();
    if (!device) return { none: true };
    const j = await post("f1pass", { action: "login", device });
    if (!j) return null;
    if (j.ok && typeof j.token === "string" && j.token) return { token: j.token };
    return j.reason === "none" ? { none: true } : null;
  }
  // Codice promo dei nuovi account: { ok: true } o { ok: false, why }.
  async function promo(code, idToken) {
    const device = await deviceId();
    if (!device) return { ok: false, why: "app" };
    if (!idToken) return { ok: false, why: "rete" };
    const j = await post("promo", { code, idToken, device });
    if (!j) return { ok: false, why: "rete" };
    return j.ok ? { ok: true } : { ok: false, why: j.reason || "rete" };
  }
  // 6/12: griglia dell'Avvento (api/promo.js), anche sul sito: niente ID del telefono, basta l'account.
  // Codice della casella: { ok: true, code, days, kind: "self" | "regalo" } o { ok: false, why }.
  async function advent(box, idToken) {
    if (!idToken) return { ok: false, why: "rete" };
    const j = await post("promo", { action: "avvento", box, idToken });
    if (!j) return { ok: false, why: "rete" };
    return j.ok && typeof j.code === "string" ? { ok: true, code: j.code, days: Number(j.days) || 7, kind: j.kind } : { ok: false, why: j.reason || "rete" };
  }
  // Usa un codice della griglia: { ok: true, days, kind } o { ok: false, why: "nessuno" | "altro" | "tuo" | "usato" | "preso"... }.
  async function adventRedeem(code, idToken) {
    if (!idToken) return { ok: false, why: "rete" };
    const j = await post("promo", { action: "riscatta", code, idToken });
    if (!j) return { ok: false, why: "rete" };
    return j.ok ? { ok: true, days: Number(j.days) || 7, kind: j.kind } : { ok: false, why: j.reason || "rete" };
  }
  return { available, deviceId, save, drop, login, promo, advent, adventRedeem };
}

module.exports = { createPass, DEVICE };
