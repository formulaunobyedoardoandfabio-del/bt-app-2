// Enzo risponde davvero (13/12, Edoardo): niente intelligenza artificiale. Capisce la domanda con parole chiave in
// italiano (accenti e piccoli errori di battitura vanno bene) e risponde SOLO con i dati che l'app gli passa
// (calendario con gli orari del weekend, classifiche, notizie). Quello che non sa lo dice. Ogni risposta ha i passi veri
// che fa il codice (steps, per il riquadro "Sto pensando…") e la fonte (sources). Le frasi del copione sono in enzo.js.
//  - understand(testo) → { intent, target? }: greet, capabilities, gp_times, standings_drivers, standings_teams, news,
//    go (target: telemetry | fanta | news | community, le schede di enzo.js), unknown.
//  - answer(intent, data, now) → { steps, text, sources: [{ label, articleId? }], go?, card? }
//    data: { races: [{ name, circuit, country, date, status, sprint, sessions: [{ key, utc }] }],
//            standings: { source, note, drivers: [{ id, name, position, points }], teams: [...] },
//            news: [{ id, title, author, date, text }], favDriver: { id, name }, favTeam: { id, name }, raceToday }
// Prove: test/unit/enzo-brain.test.js.
const Enzo = require("./enzo");

const UNKNOWN = "Questa non la so: chiedimi orari, classifiche, notizie o il Fanta. Per tutto il resto c'è Google. Aria!";
const CAN = "So fare poche cose, ma vere: gli orari del prossimo GP in ora italiana, le classifiche piloti e costruttori e le ultime notizie dell'app. E ti porto alla telemetria, al Fanta o alla Community. Il resto lo fa Google.";
const SESSION_NAMES = { FP1: "Prove libere 1", FP2: "Prove libere 2", FP3: "Prove libere 3", SQ: "Qualifiche Sprint", SPRINT: "Sprint", QUALI: "Qualifiche", RACE: "Gara" };
const TZ = "Europe/Rome";

// minuscole, senza accenti e senza punteggiatura
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
// distanza tra due parole (lettere in più, in meno, cambiate o scambiate)
function dist(a, b) {
  const d = [];
  for (let i = 0; i <= a.length; i++) d.push([i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
// La parola comincia con la radice, anche con un errore di battitura (1 sulle radici da 5 lettere, 2 da 8).
// "=radice": solo così com'è (per le parole corte che ne somigliano ad altre: "tempi" e "tempo").
function like(word, stem) {
  const exact = stem[0] === "=", s = exact ? stem.slice(1) : stem;
  if (word.startsWith(s)) return true;
  const k = exact ? 0 : s.length >= 8 ? 2 : s.length >= 5 ? 1 : 0;
  for (let n = s.length - k; k && n <= Math.min(word.length, s.length + k); n++) if (n > 0 && dist(word.slice(0, n), s) <= k) return true;
  return false;
}

const W = {
  help: ["aiut", "help", "=comandi", "istruzion"],
  greet: ["ciao", "=salve", "buongiorno", "buonasera", "=hey", "=ehi", "=ehila", "=hola"],
  strongTime: ["orari", "orario", "calendario", "ripart"],
  when: ["quando", "=manca", "=mancano", "inizi", "comincia", "prossim"],
  race: ["=gara", "=gare", "=gp", "granpremio", "=premio", "sessio", "qualific", "sprint", "libere", "=prove", "weekend", "=corre", "=corsa"],
  rank: ["classific", "mondial", "campion", "=punti", "punteggi", "leader", "comanda", "=titolo"],
  teams: ["costrutt", "scuderi", "=team", "=squadre"],
  news: ["notizi", "=news", "articol", "paddock"],
  verbs: ["portami", "=porta", "=apri", "aprimi", "=vai", "andare", "=dove", "mostra", "=fammi"],
  telemetry: ["telemetr", "cronometr", "=tempi", "=diretta", "=live", "distacch", "=gomme"],
  fanta: ["=fanta", "=lega", "=leghe", "pronostic", "=budget", "=squadra"],
  community: ["community", "comunity", "=chat", "tifosi", "chiacchier", "sondagg"],
};

function understand(text) {
  const t = norm(text), words = t ? t.split(" ") : [];
  const has = key => words.some(w => W[key].some(s => like(w, s)));
  if (!words.length) return { intent: "unknown" };
  if (has("help") || /\b(cosa|che) (sai|puoi) fare\b|\bcome funzion/.test(t)) return { intent: "capabilities" };
  if (has("strongTime") || ((has("when") || /\ba che ora\b/.test(t)) && has("race"))) return { intent: "gp_times" };
  if (has("fanta")) return { intent: "go", target: "fanta" };
  if (has("rank") && has("teams")) return { intent: "standings_teams" };
  if (has("rank")) return { intent: "standings_drivers" };
  const target = has("telemetry") ? "telemetry" : has("community") ? "community" : has("news") ? "news" : null;
  if (target && has("verbs")) return { intent: "go", target };
  if (target === "news") return { intent: "news" };
  if (target) return { intent: "go", target };
  if (has("greet") && words.length <= 4) return { intent: "greet" };
  return { intent: "unknown" };
}

const fmt = (ms, opts) => new Intl.DateTimeFormat("it-IT", { timeZone: TZ, ...opts }).format(new Date(ms));
const dayLong = ms => fmt(ms, { weekday: "long", day: "numeric", month: "long" });
const hhmm = ms => fmt(ms, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const raceDay = date => Date.parse(String(date || "").slice(0, 10) + "T12:00:00Z");
const pts = p => (Number.isInteger(p) ? String(p) : String(p).replace(".", ","));
const lcFirst = s => (s ? s[0].toLowerCase() + s.slice(1) : s);
// la prima frase del testo, così com'è (se è lunghissima si taglia a una parola, con i puntini)
function firstSentence(text) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  const m = /^.*?[.!?](?=\s|$)/.exec(s);
  const one = m ? m[0] : s;
  if (one.length <= 220) return one;
  const cut = one.slice(0, 220);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)) + "…";
}

function gpTimes(data, now) {
  const races = Array.isArray(data.races) ? data.races : [];
  const steps = ["Leggo il calendario dell'app"];
  if (!races.length) return { steps, text: "Il calendario non l'ho trovato. Riprova tra poco, io intanto riposo.", sources: [] };
  const next = races.find(r => r.status === "LIVE") || races.find(r => r.status === "IN ARRIVO");
  const cal = [{ label: "Fonte: calendario dell'app" }];
  if (!next) {
    const last = races.filter(r => isFinite(raceDay(r.date))).sort((a, b) => raceDay(b.date) - raceDay(a.date))[0];
    steps.push("Cerco il prossimo GP: non c'è");
    return { steps, text: (last ? `Il calendario dell'app finisce con il ${last.name}, ${dayLong(raceDay(last.date))}. ` : "") + "Il calendario nuovo nell'app non c'è ancora. Più riposo per me.", sources: cal };
  }
  steps.push("Trovo il prossimo GP: " + next.name);
  const where = next.circuit ? `, a ${next.circuit}` : "";
  const intro = (next.status === "LIVE" ? `Il weekend è questo: ${next.name}` : `Il prossimo è il ${next.name}`) + where + (next.sprint ? ", weekend con la Sprint" : "");
  const sessions = (Array.isArray(next.sessions) ? next.sessions : []).map(s => ({ key: s && s.key, at: Date.parse(s && s.utc) })).filter(s => s.key && isFinite(s.at)).sort((a, b) => a.at - b.at);
  if (!sessions.length) {
    steps.push("Cerco gli orari delle sessioni: non ci sono ancora");
    const day = raceDay(next.date);
    return { steps, text: `${intro}. Gli orari delle sessioni nell'app non ci sono ancora` + (isFinite(day) ? `: so solo che la gara è ${dayLong(day)}.` : "."), sources: cal };
  }
  steps.push("Converto in ora italiana");
  const rows = sessions.map(s => ({ key: s.key, name: SESSION_NAMES[s.key] || s.key, at: s.at, dow: fmt(s.at, { weekday: "short" }).replace(".", "").toUpperCase(), day: fmt(s.at, { day: "numeric" }), date: dayLong(s.at), time: hhmm(s.at), started: s.at <= now }));
  const lead = `${intro}. Te li dico in ora italiana, così non mi svegli di notte`;
  const text = lead + ":\n" + rows.map(r => `${r.date}, ${r.time}: ${r.name}${r.started ? " (già iniziata)" : ""}`).join("\n");
  const sub = [next.circuit, next.country].filter(Boolean).join(" · ");
  // lead: la frase del fumetto quando gli orari sono nella scheda del GP (così non si leggono due volte)
  return { steps, text, sources: [{ label: "Fonte: calendario dell'app, orari ufficiali del weekend" }], card: { kind: "gp", lead: lead + ".", title: next.name, sub, sprint: !!next.sprint, rows } };
}

function standings(teams, data) {
  const st = data.standings || null;
  const jol = !!st && st.source === "jolpica";
  const steps = ["Leggo la classifica " + (jol ? "di Jolpica F1" : "dell'app")];
  const list = (st && Array.isArray(teams ? st.teams : st.drivers) ? (teams ? st.teams : st.drivers) : [])
    .filter(r => r && Number.isInteger(r.position) && r.position > 0 && isFinite(r.points) && r.name).sort((a, b) => a.position - b.position);
  if (!list.length) return { steps, text: "La classifica non ce l'ho ancora. Riprova più tardi, che adesso non ho voglia.", sources: [] };
  steps.push("Prendo i primi 3");
  const fav = teams ? data.favTeam : data.favDriver;
  let favLine = "";
  if (fav && fav.id) {
    steps.push(teams ? "Cerco la tua scuderia" : "Cerco il tuo pilota");
    const r = list.find(x => x.id === fav.id);
    const who = (r && r.name) || fav.name;
    if (r && r.position <= 3) favLine = `\n${teams ? "La tua" : "Il tuo"} ${who} è lì, ${r.position}°. Contento?`;
    else if (r) favLine = `\n${teams ? "La tua" : "Il tuo"} ${who}: ${r.position}° con ${pts(r.points)} pt.`;
    else if (who) favLine = `\n${teams ? "La tua" : "Il tuo"} ${who} in questa classifica non c'è.`;
  }
  const text = `Classifica ${teams ? "costruttori" : "piloti"}, te la leggo io:\n` + list.slice(0, 3).map(r => `${r.position}° ${r.name}, ${pts(r.points)} pt`).join("\n") + favLine;
  const note = lcFirst(String((st && st.note) || "").replace(/\s*·\s*dati Jolpica F1\s*$/i, "").trim());
  return { steps, text, sources: [{ label: "Fonte: classifica " + (jol ? "Jolpica F1" : "dell'app") + (note ? ", " + note : "") }] };
}

function news(data) {
  const steps = ["Leggo le notizie dell'app"];
  const at = a => { const v = Date.parse(a.date); return isFinite(v) ? v : -Infinity; };
  const list = (Array.isArray(data.news) ? data.news : []).filter(a => a && a.id != null && a.title).map((a, i) => ({ a, i }))
    .sort((x, y) => at(y.a) - at(x.a) || x.i - y.i).map(x => x.a);
  if (!list.length) return { steps, text: "Notizie nell'app adesso non ce ne sono. Per una volta non è colpa mia.", sources: [] };
  steps.push("Prendo le " + Math.min(3, list.length) + " più recenti", "Copio la prima frase di ognuna");
  const items = list.slice(0, 3).map(a => ({ id: String(a.id), title: a.title, author: a.author || "", first: firstSentence(a.text) }));
  return {
    steps,
    text: (items.length > 1 ? `Le ultime ${items.length}` : "L'ultima") + ", con la prima frase copiata pari pari. Il resto leggilo tu.",
    sources: items.map(x => ({ label: `Fonte: notizia «${x.title}»`, articleId: x.id })),
    card: { kind: "news", items },
  };
}

function answer(intent, data = {}, now = Date.now()) {
  const u = typeof intent === "string" ? { intent } : intent || { intent: "unknown" };
  const d = data || {};
  switch (u.intent) {
    case "greet": return { steps: [], text: Enzo.greeting({ raceToday: !!d.raceToday, rand: d.rand || Math.random }), sources: [] };
    case "capabilities": return { steps: [], text: CAN, sources: [] };
    case "gp_times": return gpTimes(d, now);
    case "standings_drivers": return standings(false, d);
    case "standings_teams": return standings(true, d);
    case "news": return news(d);
    case "go": if (Enzo.ANSWER[u.target]) return { steps: ["Cerco dove sta nell'app"], text: Enzo.ANSWER[u.target], sources: [], go: Enzo.DEMO[u.target] };
    // falls through: scheda che non c'è
    default: return { steps: ["Cerco tra le cose che so fare"], text: UNKNOWN, sources: [] };
  }
}

module.exports = { understand, answer, firstSentence, norm, like, UNKNOWN, CAN, SESSION_NAMES };
