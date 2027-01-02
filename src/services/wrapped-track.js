// Wrapped (6/12, Edoardo: "rendilo vero, anche quello di metà stagione, con i dati veri presi dentro l'app").
// Registro locale e leggero di quello che si fa nell'app, per il Wrapped di fine stagione e della pausa estiva:
// - in memoria durante l'uso; su localStorage solo quando l'app va in background (visibilitychange, pagehide) o ogni
//   15 secondi se è cambiato qualcosa (niente scritture a ogni tocco o scroll);
// - niente server: i dati restano su questo telefono e si azzerano se il telefono svuota la memoria dell'app;
// - ogni lettura e scrittura in try/catch: dati rovinati = si riparte da zero.
// Tutto è diviso per giorno (YYYY-MM-DD) o per mese (YYYY-MM), così il Wrapped della pausa estiva prende solo quello
// che c'era prima della pausa.
const KEY = "bt-wrapped";
const OPEN_GAP = 45 * 60000;          // due aperture a meno di 45 minuti contano una volta
const SAVE_EVERY = 15000;
const MAX_IDS = 600, MAX_WORDS = 300;

const pad = n => String(n).padStart(2, "0");
const dayOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const blank = () => ({ v: 1, days: {}, heat: {}, lastOpen: 0, words: {}, reads: {}, longest: {}, cats: {}, drvNews: {}, drvVisits: {}, chatN: {}, chatGp: {}, chatWords: {}, laps: {}, ads: {}, ids: [] });
const obj = v => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

function clean(raw) {
  const b = blank();
  if (!raw || typeof raw !== "object" || raw.v !== 1) return b;
  for (const k of Object.keys(b)) if (k !== "v" && k !== "lastOpen" && k !== "ids") b[k] = obj(raw[k]);
  b.lastOpen = Number.isFinite(raw.lastOpen) ? raw.lastOpen : 0;
  b.ids = Array.isArray(raw.ids) ? raw.ids.filter(x => typeof x === "string").slice(-MAX_IDS) : [];
  return b;
}
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const incIn = (o, m, k, n = 1) => { const x = o[m] = obj(o[m]); inc(x, k, n); };
// Parole della chat: minuscole, senza punteggiatura, almeno 3 lettere.
const chatWordsOf = text => String(text || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(w => w.length >= 3 && !/^\d+$/.test(w));

// storage: { get(k), set(k, v) } (come `local` dell'app); now: () => ms.
function createWrappedTrack({ storage, now = () => Date.now() } = {}) {
  let S = null, dirty = false, timer = 0;
  const load = () => {
    if (S) return S;
    try { S = clean(storage && storage.get(KEY)); } catch (e) { S = blank(); }
    return S;
  };
  const flush = () => {
    if (!dirty || !S) return;
    try { storage && storage.set(KEY, S); dirty = false; } catch (e) { /* memoria piena o non disponibile: si riprova dopo */ }
  };
  const touch = () => {
    dirty = true;
    if (!timer) timer = setTimeout(() => { timer = 0; flush(); }, SAVE_EVERY);
  };
  const d = () => new Date(now());

  return {
    // Aperture (e ritorni in primo piano): giorno, ora della settimana (7 × 24), con 45 minuti di pausa minima.
    open() {
      const s = load(), t = now();
      if (t - s.lastOpen < OPEN_GAP) return false;
      const x = d(), m = monthOf(x), slot = ((x.getDay() + 6) % 7) * 24 + x.getHours();   // lunedì = 0
      s.lastOpen = t; inc(s.days, dayOf(x));
      const h = s.heat[m] = Array.isArray(s.heat[m]) && s.heat[m].length === 168 ? s.heat[m] : new Array(168).fill(0);
      h[slot] += 1;
      touch(); return true;
    },
    // Notizia letta davvero (aperta e tenuta in vista): parole contate dal testo, categoria, piloti nominati.
    read(id, { words = 0, cat = "", drivers = [] } = {}) {
      const s = load(), key = String(id || "");
      if (!key || s.ids.includes(key)) return false;
      const m = monthOf(d()), w = Math.max(0, Math.round(+words || 0));
      s.ids.push(key); if (s.ids.length > MAX_IDS) s.ids = s.ids.slice(-MAX_IDS);
      inc(s.reads, m); inc(s.words, m, w);
      if (w > (s.longest[m] || 0)) s.longest[m] = w;
      if (cat) incIn(s.cats, m, String(cat).slice(0, 30));
      (Array.isArray(drivers) ? drivers : []).slice(0, 6).forEach(c => incIn(s.drvNews, m, String(c)));
      touch(); return true;
    },
    driverVisit(code) { if (!code) return; incIn(load().drvVisits, monthOf(d()), String(code)); touch(); },
    chat(text, gp) {
      const s = load(), m = monthOf(d());
      inc(s.chatN, m);
      if (gp) incIn(s.chatGp, m, String(gp));
      const W = s.chatWords[m] = obj(s.chatWords[m]);
      chatWordsOf(text).forEach(w => inc(W, w));
      const keys = Object.keys(W);
      if (keys.length > MAX_WORDS) keys.sort((a, b) => W[a] - W[b]).slice(0, keys.length - MAX_WORDS).forEach(k => delete W[k]);
      touch();
    },
    // Giro guardato: la sessione in diretta (o rivista) era sullo schermo quando il primo ha cominciato quel giro.
    // night = guardata tra mezzanotte e le 7 (ora del telefono); at = prima volta, "HH:MM".
    // session(): la sessione (anche prove e qualifiche) era sullo schermo; lap(): i giri, solo per gare e Sprint.
    session(sessionKey, raceId) {
      if (!sessionKey) return null;
      const s = load(), k = String(sessionKey), x = d();
      const e = s.laps[k] = obj(s.laps[k]);
      if (!Array.isArray(e.l)) { e.l = []; e.r = raceId || null; e.d = dayOf(x); e.at = `${pad(x.getHours())}:${pad(x.getMinutes())}`; touch(); }
      if (x.getHours() < 7 && !e.n) { e.n = 1; if (!/^0[0-6]:/.test(e.at || "")) e.at = `${pad(x.getHours())}:${pad(x.getMinutes())}`; touch(); }
      return e;
    },
    lap(sessionKey, raceId, lap) {
      if (!sessionKey || !Number.isInteger(lap) || lap < 1 || lap > 120) return false;
      const e = this.session(sessionKey, raceId);
      if (e.l.includes(lap)) return false;
      e.l.push(lap); touch(); return true;
    },
    // Video con premio guardato fino in fondo (pubblicità vera, dal plugin AdMob).
    reward() { inc(load().ads, monthOf(d())); touch(); },
    snapshot() { return JSON.parse(JSON.stringify(load())); },
    flush() { clearTimeout(timer); timer = 0; flush(); },
    // Salva quando l'app va in background o si chiude.
    attach(win) {
      if (!win || !win.addEventListener) return () => {};
      const hide = () => { if (!win.document || win.document.visibilityState !== "visible") this.flush(); };
      const bye = () => this.flush();
      win.document && win.document.addEventListener("visibilitychange", hide);
      win.addEventListener("pagehide", bye);
      return () => { win.document && win.document.removeEventListener("visibilitychange", hide); win.removeEventListener("pagehide", bye); };
    },
  };
}

module.exports = { createWrappedTrack, clean, chatWordsOf, dayOf, monthOf, KEY };
