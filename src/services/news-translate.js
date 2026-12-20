// Notizie in inglese, lato app (20/12, Edoardo: "traduci inizialmente in auto per le Notizie"). request() chiede al server
// (api/news-translate.js) di tradurre le notizie che ancora non lo sono, col gettone dell'accesso (mai nome o email): il
// testo non parte dal telefono, il server legge da solo le notizie. Risponde { ok, done, pending } o { ok: false, reason }.
// Le traduzioni si leggono poi da shared/bt-news-en (appdata, contenuto newsEn). Prove: test/unit/news-translate-api.test.js.
const API = "https://bt-app-2.vercel.app/api/news-translate";

function createNewsTranslate({ fetchImpl = (...a) => fetch(...a), url = API, idToken = async () => null, timeoutMs = 70000 } = {}) {
  async function request() {
    let tok = null;
    try { tok = await idToken(); } catch (e) { tok = null; }
    if (!tok) return { ok: false, reason: "guest" };
    let timer;
    try {
      const r = await Promise.race([
        fetchImpl(url, { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ lang: "en" }) }).then(x => x.json()),
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("timeout")), timeoutMs); }),
      ]);
      if (r && r.ok === true) return { ok: true, done: Number(r.done) || 0, pending: Number(r.pending) || 0 };
      return { ok: false, reason: r && typeof r.reason === "string" ? r.reason : "error" };
    } catch (e) { return { ok: false, reason: "rete" }; } finally { clearTimeout(timer); }
  }
  return { request };
}

module.exports = { createNewsTranslate, API };
