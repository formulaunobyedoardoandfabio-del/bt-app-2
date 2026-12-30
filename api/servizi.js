// 27/12: un solo indirizzo del server per tre servizi piccoli. Vercel gratis (Hobby) accetta al massimo 12 funzioni in
// api/: con gp-vote (19/12) e news-translate (20/12) erano 14 e ogni pubblicazione dal 20/12 falliva.
// Gli indirizzi restano quelli di sempre (/api/gp-vote, /api/news-translate, /api/meteo): vercel.json li riscrive qui
// con ?fn=…; il codice vero sta in api/_lib/ (i file che iniziano con _ non contano come funzioni).
// test/unit/servizi.test.js controlla che in api/ restino al massimo 12 funzioni e che ogni servizio risponda.
const SERVIZI = {
  "gp-vote": () => require("./_lib/gp-vote"),
  "news-translate": () => require("./_lib/news-translate"),
  meteo: () => require("./_lib/meteo"),
  "race-stats": () => require("./_lib/race-stats"),   // 30/12: classifiche alternative (giro per giro)
};

// Il nome del servizio: ?fn= della riscrittura, altrimenti l'ultima parte dell'indirizzo (/api/meteo → meteo).
function nomeServizio(req) {
  const q = req && req.query && req.query.fn;
  if (typeof q === "string" && q) return q;
  const path = String((req && req.url) || "").split("?")[0];
  return path.split("/").filter(Boolean).pop() || "";
}

module.exports = async (req, res) => {
  const fn = nomeServizio(req);
  const get = Object.prototype.hasOwnProperty.call(SERVIZI, fn) ? SERVIZI[fn] : null;
  if (!get) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ ok: false, reason: "none" }));
  }
  return get()(req, res);
};
Object.assign(module.exports, { SERVIZI, nomeServizio });
