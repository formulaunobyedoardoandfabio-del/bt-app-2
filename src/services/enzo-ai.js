// Enzo con l'AI vera, lato app (13/12). Solo per le domande che il cervello di Enzo non sa (intent "unknown"):
// manda a api/enzo-ai.js il testo e un CONTEXT corto coi dati veri dell'app (classifiche, prossimo GP, ultime notizie,
// la squadra se allegata). Il server sceglie il fornitore (Groq, Cloudflare, Gemini, OpenAI) e conta i limiti.
// ask(testo, context) → { ok: true, text, provider, go? } o { ok: false, reason: "guest" | "limit" | "none" | "rete" }.
// Non lancia errori. Prove: test/unit/enzo-ai-api.test.js.
const API = "https://bt-app-2.vercel.app/api/enzo-ai";
const TZ = "Europe/Rome";
const SESSION_NAMES = { FP1: "Prove libere 1", FP2: "Prove libere 2", FP3: "Prove libere 3", SQ: "Qualifiche Sprint", SPRINT: "Sprint", QUALI: "Qualifiche", RACE: "Gara" };

function firstSentence(text) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  const m = /^.*?[.!?](?=\s|$)/.exec(s);
  return (m ? m[0] : s).slice(0, 200);
}

// I dati di enzoData() (App.jsx) → il CONTEXT compatto (il server lo ricontrolla e lo taglia comunque).
function buildContext(d, now = Date.now(), { squad = false } = {}) {
  const data = d || {}, out = {};
  const st = data.standings || null;
  const top = (rows, max) => (Array.isArray(rows) ? rows : []).filter(r => r && Number.isInteger(r.position) && r.name).sort((a, b) => a.position - b.position).slice(0, max).map(r => ({ p: r.position, name: String(r.name), ...(r.team ? { team: String(r.team) } : {}), pts: Number(r.points) || 0 }));
  if (st) { out.drivers = top(st.drivers, 24); out.teams = top(st.teams, 12); }
  const races = Array.isArray(data.races) ? data.races : [];
  const next = races.find(r => r && r.status === "LIVE") || races.find(r => r && r.status === "IN ARRIVO");
  if (next) {
    const f = new Intl.DateTimeFormat("it-IT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const sessions = (Array.isArray(next.sessions) ? next.sessions : []).map(s => ({ key: s && s.key, at: Date.parse(s && s.utc) })).filter(s => s.key && isFinite(s.at)).sort((a, b) => a.at - b.at)
      .map(s => ({ name: SESSION_NAMES[s.key] || s.key, rome: f.format(new Date(s.at)) }));
    out.gp = { name: next.name || "", circuit: next.circuit || "", date: String(next.date || "").slice(0, 10), sessions };
  }
  // calendario della stagione: corsa / prossima / da fare (i nomi e le date sono quelli del calendario dell'app)
  let marked = false;
  out.calendar = races.filter(r => r && r.name).slice(0, 26).map(r => {
    const upcoming = r.status === "LIVE" || r.status === "IN ARRIVO";
    const state = r.status === "CONCLUSA" ? "fatta" : upcoming && !marked ? (marked = true, "prossima") : "da fare";
    return { name: String(r.name), date: String(r.date || "").slice(0, 10), state };
  });
  const lr = data.lastRace;
  if (lr && lr.name && Array.isArray(lr.podium) && lr.podium.length) out.lastRace = { name: String(lr.name), podium: lr.podium.slice(0, 3).map(String) };
  const fd = data.favDriver && data.favDriver.name, ft = data.favTeam && data.favTeam.name;
  if (fd || ft) out.fav = { ...(fd ? { driver: String(fd) } : {}), ...(ft ? { team: String(ft) } : {}) };
  const at = a => { const v = Date.parse(a.date); return isFinite(v) ? v : -Infinity; };
  out.news = (Array.isArray(data.news) ? data.news : []).filter(a => a && a.title).slice().sort((x, y) => at(y) - at(x)).slice(0, 5).map(a => ({ title: String(a.title), first: firstSentence(a.text) }));
  const fa = data.fanta;
  if (squad && fa && fa.squad) {
    const name = id => (fa.names && fa.names[id]) || String(id);
    out.squad = { drivers: (fa.squad.drivers || []).filter(Boolean).map(name), teams: (fa.squad.teams || []).filter(Boolean).map(name) };
  }
  return out;
}

// Solo gli admin ricevono diag dal server: righe di testo, al massimo 12 e corte.
const diagOf = r => (r && Array.isArray(r.diag) ? { diag: r.diag.filter(x => typeof x === "string").slice(0, 12).map(x => x.slice(0, 200)) } : {});

function createEnzoAi({ fetchImpl = (...a) => fetch(...a), url = API, idToken = async () => null, timeoutMs = 15000 } = {}) {
  async function ask(text, context, model) {
    let tok = null;
    try { tok = await idToken(); } catch (e) { tok = null; }
    if (!tok) return { ok: false, reason: "guest" };
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    let timer;
    try {
      const r = await Promise.race([
        fetchImpl(url, { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ text: String(text || "").slice(0, 500), context: context || {}, ...(typeof model === "string" && model ? { model } : {}) }), ...(ctl ? { signal: ctl.signal } : {}) })
          .then(x => x.json()),
        new Promise((_, rej) => { timer = setTimeout(() => { if (ctl) { try { ctl.abort(); } catch (e) {} } rej(new Error("timeout")); }, timeoutMs); }),
      ]);
      if (r && r.ok === true && typeof r.text === "string" && r.text.trim()) return { ok: true, text: r.text.trim(), provider: String(r.provider || "AI"), ...(typeof r.go === "string" ? { go: r.go } : {}), ...diagOf(r) };
      return { ok: false, reason: r && typeof r.reason === "string" ? r.reason : "none", ...diagOf(r) };
    } catch (e) { return { ok: false, reason: "rete" }; } finally { clearTimeout(timer); }
  }
  // I modelli configurati sul server (GET ?models=1): [{ id, name, model, adult }]; se non risponde, nessuno (niente selettore).
  let cached = null;
  async function models() {
    if (cached) return cached;
    try {
      const r = await fetchImpl(url + "?models=1", { method: "GET" }).then(x => x.json());
      cached = r && r.ok === true && Array.isArray(r.models) ? r.models.filter(m => m && typeof m.id === "string" && typeof m.name === "string").map(m => ({ id: m.id, name: m.name, model: String(m.model || ""), adult: !!m.adult })) : [];
    } catch (e) { return []; }
    return cached;
  }
  return { ask, models };
}

module.exports = { createEnzoAi, buildContext, API };
