// Funzione su Vercel (13/11, Edoardo: "le notifiche che scrivo nell'app non appaiono nella schermata di blocco").
// Le notifiche dell'admin stavano solo su Firebase (campanella dentro l'app): a un telefono con l'app chiusa non arrivava
// niente. Questa funzione le manda davvero, col servizio di Google (Firebase Cloud Messaging), a tutti i telefoni
// iscritti al tema "novita" (src/services/push.js).
// Sicurezza: non si fida di chi la chiama e non accetta testi. Legge shared/bt-notifs, che su Firebase può scrivere solo
// l'admin (docs/firestore.rules), e manda solo le notifiche degli ultimi 15 minuti, una volta sola: prima di mandare
// "prenota" pushlog/<id> (si crea solo se non c'è). Chiunque la chiami, al massimo fa partire ciò che l'admin ha scritto.
// 2/1/2027: GET è il lavoro di ogni mattina (crons in vercel.json): il giorno in cui comincia una festa la annuncia, una
// volta l'anno, anche se nessuno apre l'app. Chi la chiama a mano non può far partire altro.
// Segreto: FIREBASE_SERVICE_ACCOUNT nelle variabili di Vercel (lo stesso dei pagamenti), mai nell'app né su GitHub.
const { send, createGoogle } = require("./_lib/pay");
const { fetchT } = require("./_lib/net");   // 6/12: chiamate esterne con un tempo massimo
const H = require("../src/logic/holidays");
const C = require("../src/services/compat");
const F1 = require("../src/data/f1-2026");

const TOPIC = "novita";
const WINDOW_MS = 15 * 60000, MAX = 3;

// Le notifiche da mandare: scritte negli ultimi 15 minuti, le più vecchie prima, al massimo 3 per chiamata.
function fresh(list, now) {
  return (Array.isArray(list) ? list : [])
    .filter(n => n && typeof n === "object" && n.id != null && (n.title || n.text))
    .map(n => ({ n, at: Date.parse(n.date) }))
    .filter(x => Number.isFinite(x.at) && x.at <= now + 120000 && now - x.at <= WINDOW_MS)
    .sort((a, b) => a.at - b.at)
    .slice(-MAX)
    .map(x => x.n);
}
const clip = (s, n) => String(s || "").slice(0, n);
function message(n) {
  return { message: {
    topic: TOPIC,
    notification: { title: clip(n.title, 120), body: clip(n.text || n.body, 500) },
    android: { priority: "HIGH", notification: { channel_id: "bt-news", icon: "ic_stat_bt", color: "#FF1801" } },
    data: { kind: n.kind || "admin", id: String(n.id) },
  } };
}
// 13/12 (Edoardo: "massimo una notifica al giorno, mai tra le 22 e le 8"): giorno e ora di Roma di un momento.
function romeNow(ms) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour) };
}
const isQuiet = h => h >= 22 || h < 8;
const docId = id => String(id).replace(/[^0-9A-Za-z_-]/g, "_").slice(0, 100) || "x";

function createPush({ fetchImpl = fetchT, env = process.env, now = () => Date.now(), google = null } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (req.method !== "POST" && req.method !== "GET") return send(res, 405, { ok: false, reason: "method" });
    if (!env.FIREBASE_SERVICE_ACCOUNT) return send(res, 503, { ok: false, reason: "config" });
    const G = google || createGoogle({ fetchImpl, env, now });
    try {
      // Di notte (22-8 di Roma) niente ai telefoni: la notifica resta nella campanella, non si rimanda dopo.
      const rome = romeNow(now());
      if (isQuiet(rome.h)) return send(res, 200, { ok: true, sent: 0, quiet: true });
      let todo;
      if (req.method === "GET") {
        const [raw, config] = await Promise.all([G.getShared("bt-races"), G.getShared("bt-holidays")]);
        const h = H.holidayStart({ now: now(), races: C.mergeRaces(F1.RACES, raw, now()).races, config });
        todo = h ? [{ id: h.key, kind: "festa", title: h.title, text: h.body }] : [];
      } else todo = fresh(await G.getShared("bt-notifs"), now());
      let sent = 0, skipped = 0;
      for (const n of todo) {
        const id = docId(n.id);
        if (!(await G.claim(id, { at: now(), day: rome.day, title: clip(n.title, 120) }))) { skipped++; continue; }
        // Al massimo una al giorno (di Roma): il documento pushday/<giorno> si crea solo se non c'è.
        if (!(await G.createDoc("pushday", rome.day, { at: now(), id }))) { await G.release(id).catch(() => {}); return send(res, 200, { ok: true, sent: 0, daily: true }); }
        const r = await G.fcm(message(n));
        if (!r.ok) { await G.release(id).catch(() => {}); await G.delDoc("pushday", rome.day).catch(() => {}); return send(res, 502, { ok: false, reason: "fcm", status: r.status }); }
        sent++;
        break;   // una sola notifica al giorno: le altre restano nella campanella
      }
      return send(res, 200, { ok: true, sent, skipped });
    } catch (e) {
      return send(res, e && e.code === "config" ? 503 : 502, { ok: false, reason: (e && e.code) || "failed" });
    }
  };
}

module.exports = createPush();
Object.assign(module.exports, { createPush, fresh, message, TOPIC });
