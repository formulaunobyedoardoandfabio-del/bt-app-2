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
//  - 13/12 (job B): conti del Fanta (fanta_value, fanta_budget, fanta_sell; data.fanta = la squadra vera con i prezzi pagati e
//    di oggi), allegati solo dell'app (answer({ intent: "attach", kind }): squad, drivers, teams, gp, news) e azioni con
//    conferma (act_*: answer → { action }: Enzo prepara e non fa niente finché non confermi), con il limite di azioni al
//    giorno (20, 50 con Premium: dayKey, usedToday, bump, limitFor). Pagamenti, rimborsi, disdette ed eliminazioni non le fa
//    mai: porta alla pagina.
// Prove: test/unit/enzo-brain.test.js.
const Enzo = require("./enzo");
const BtLogic = require("./bt-logic");
const Know = require("./enzo-know");
const Subject = require("./enzo-subject");

const FANTA_SRC_HELP = [{ label: "Fonte: i testi del Fanta nell'app" }];
const UNKNOWN = "Questa non la so: chiedimi orari, classifiche, notizie o il Fanta. Per tutto il resto c'è Google. Aria!";
const CAN = "So fare poche cose, ma vere: gli orari del prossimo GP in ora italiana, le classifiche piloti e costruttori e le ultime notizie dell'app. Faccio i conti della tua squadra del Fanta e, solo se confermi, qualche azione: creare o entrare in una lega, salvare una notizia, accendere i promemoria. E ti porto alla telemetria, al Fanta o alla Community. Il resto lo fa Google.";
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
  strongTime: ["orari", "orario", "calendario", "ripart", "schedule", "timetable"],
  when: ["quando", "=manca", "=mancano", "inizi", "comincia", "prossim", "=giorno", "=when", "=next"],
  race: ["=gara", "=gare", "=gp", "granpremio", "=premio", "sessio", "qualific", "sprint", "libere", "=prove", "weekend", "=corre", "corron", "=corsa", "=race", "=qualifying"],
  rank: ["classific", "mondial", "campion", "=punti", "punteggi", "leader", "comanda", "=titolo", "standing", "=points"],
  teams: ["costrutt", "scuderi", "=team", "=squadre", "constructor"],
  news: ["notizi", "=news", "articol", "paddock", "novita"],
  verbs: ["portami", "=porta", "=apri", "aprimi", "=vai", "andare", "=dove", "mostra", "=fammi"],
  telemetry: ["telemetr", "cronometr", "=tempi", "=diretta", "=live", "distacch", "=gomme"],
  fanta: ["=fanta", "=lega", "=leghe", "pronostic", "=budget", "=squadra"],
  community: ["community", "comunity", "=chat", "tifosi", "chiacchier", "sondagg"],
};

// Azioni da fare nell'app (con conferma). "come creo una lega" resta una domanda: porta al Fanta.
function actionOf(text, t) {
  if (/\bcome\b/.test(t)) return null;
  const code = /\bBT-[A-Z0-9]{4,6}\b/i.exec(String(text));
  if (/\b(entra|entrare|unisci|unirmi|iscrivimi|partecipa|aggiungimi)\b/.test(t) && /\bleg(a|he)\b/.test(t)) return { intent: "act_league_join", code: code ? code[0].toUpperCase() : null };
  if (/\b(crea|creami|creare|fai|fammi|fare|apri|aprimi)\b/.test(t) && /\bleg(a|he)\b/.test(t)) {
    const m = /\bleg(?:a|he)\s+(?:chiamata\s+|di nome\s+|che si chiama\s+|col nome\s+|nome\s+)?[:"«“']?\s*(.+?)[\s"»”']*$/i.exec(String(text).replace(/\s+/g, " ").trim());
    const name = m ? m[1].trim().slice(0, 40) : "";
    return { intent: "act_league_create", name: /^(nuova|mia|con i miei amici|per i miei amici|per gli amici)$/i.test(name) ? "" : name };
  }
  if (/\b(salva|salvami|salvare|segna|metti)\b/.test(t) && /notizi|articol|preferit/.test(t)) return { intent: "act_save_news" };
  if (/\b(attiva|attivami|accendi|abilita|avvisami|mandami)\b/.test(t) && /promemoria|ricordar|notific|avvis|gp|gara/.test(t)) return { intent: "act_reminders" };
  if (/\b(elimina|eliminare|cancella|cancellare|cancellami)\b/.test(t) && /\baccount\b|\bprofilo\b/.test(t)) return { intent: "act_delete" };
  if (/\bpremium\b/.test(t)) return { intent: "act_premium" };
  return null;
}

// Nuove intenzioni (19/12). Solo domande a cui i dati o i testi dell'app rispondono davvero; il resto va all'AI.
const LAST_WORD = /\b(ultim[ao]|scors[ao]|precedente|appena (finita|conclusa|corsa)|last)\b/;
const RESULT_WORD = /chi ha vinto|vincitore|\bpodio\b|risultat|com e andata|who won|winner|\bresults?\b|\bha vinto\b/;
const TEAM_NAMES = /\b(scuderia|team|costruttor\w*|ferrari|mercedes|mclaren|red bull|williams|alpine|haas|audi|cadillac|racing bulls|aston martin)\b/;
const ASK_STAT = /quanti punti (ha|fa|ci ha|hanno|ha fatto)|\bpunti (di|del|della|dell)\b|in che posizione|che posizione|posizione (di|del|della)|a che punto (e|sta)|dove (e|sta) in classifica|per chi corre|con chi corre|dove corre|che (team|scuderia)|in che (team|scuderia|squadra)|di che (team|scuderia|squadra)|^chi e [a-z]+( [a-z]+)?$|how many points|\bwhere is\b/;
function newIntent(t) {
  const fanta = /fanta|fnata|fatna/.test(t);
  if (fanta && /\b(regole|regolamento|come (funziona|funzionano|si gioca|gioco|giocare|si fa|faccio)|spiega|spiegami|cos e|che cos e|a cosa serve|how does|how to)\b/.test(t)) return { intent: "fanta_help" };
  if (/\bcome si gioca\b/.test(t)) return { intent: "fanta_help" };
  if (/\bchi (e|sta|e il|e in) (primo|in testa|davanti|il primo|il leader|vincendo)\b|\bchi (vince|comanda|guida il mondiale)\b|\bwho leads\b|\bwho is (first|leading)\b/.test(t)) return { intent: "standings_drivers" };
  const lastRace = !/qualific|libere|prove|sprint|fanta|sondagg|mondial|campion|prossim|quando|a che ora|orari/.test(t) && (
    (RESULT_WORD.test(t) && LAST_WORD.test(t)) || /^(i |il |gli )?(risultati|risultato|podio|results|last race|ultima gara)( della gara| gara| gp| dell ultima gara| dell ultimo gp)?$/.test(t) ||
    (LAST_WORD.test(t) && /\b(gara|gp|gran premio|corsa|race)\b/.test(t) && /com e andata|come e andata|chi ha|risultat|podio|vincitore|winner|who/.test(t)));
  if (lastRace) return { intent: "last_race" };
  if (ASK_STAT.test(t) && !/fanta|\bho\b|\bmia\b|\bmio\b|\bmie\b|\bmiei\b|budget|lega/.test(t)) return { intent: TEAM_NAMES.test(t) ? "team_info" : "driver_info", q: t };
  if (/\b(dove|come) (trovo|vedo|apro|si trova|e|sta|vado|faccio a vedere)\b|\bwhere (is|do i find)\b|\bcosa c e\b|\bquali (sono le )?(schede|sezioni)\b|\bsegui(rvi|rci)\b/.test(t)) {
    const hit = Know.APP_HELP.find(x => x.re.test(t));
    if (hit) return { intent: "app_help", key: hit.key };
  }
  return null;
}

function understand(text) {
  const t = norm(text), words = t ? t.split(" ") : [];
  const has = key => words.some(w => W[key].some(s => like(w, s)));
  if (!words.length) return { intent: "unknown" };
  const act = actionOf(text, t);
  if (act) return act;
  // 19/12: "chi era Senna?", "cos'è il DRS", "storia della Ferrari": prima Wikipedia (poi, se serve, l'AI)
  const subject = Subject.subjectOf(text);
  if (subject) return { intent: "who_what", subject };
  const ni = newIntent(t);
  if (ni) return ni;
  // domande di storia o "perché ...": le sa l'AI, non le classifiche di oggi
  if (/^(perche|come mai|cosa significa|che cosa significa|cos e|che cos e|chi e stato|chi e il piu|chi era|chi fu)\b|\bmondiali\b|\btitoli\b|\b(19\d\d|200\d|201\d|202[0-5])\b|\bstori[ac]/.test(t) && !/fanta|\bleg(a|he)\b/.test(t)) return { intent: "unknown" };
  if (/\b(what can you do|cosa puoi fare|che cosa fai|cosa fai)\b/.test(t)) return { intent: "capabilities" };
  if (/\b(next (race|gp|grand prix)|race (time|times|schedule)|when is the (next )?(race|gp|grand prix))\b/.test(t)) return { intent: "gp_times" };
  if (has("help") || /\b(cosa|che) (sai|puoi) fare\b|\bcome funzion/.test(t)) return { intent: "capabilities" };
  if (has("strongTime") || ((has("when") || /\ba che ora\b/.test(t)) && has("race"))) return { intent: "gp_times" };
  if (/\bvend(ere|o|i|iamo|erlo|erla)\b|\bcedere\b/.test(t)) return { intent: "fanta_sell", text: String(text) };
  if (/\b(vale|valore|valgono|valutazione)\b/.test(t) && /squadr|scuderi|team|fanta|piloti/.test(t)) return { intent: "fanta_value" };
  if (/\bbudget\b|\bsoldi\b|\bcrediti\b|\bmilioni\b|quanto (mi )?(resta|rimane|avanza|rimangono)/.test(t) && !/\bcome\b/.test(t)) return { intent: "fanta_budget" };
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

function standings(teams, data, gaps = false) {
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
  const lead = list[0], gap = x => Math.round((lead.points - x) * 10) / 10;
  const text = gaps
    ? `Classifica ${teams ? "costruttori" : "piloti"}, il primo e i distacchi:\n` + list.slice(0, 3).map((r, i) => `${r.position}° ${r.name}, ${pts(r.points)} pt` + (i ? `, a ${pts(gap(r.points))} dal primo` : "")).join("\n") + favLine
    : `Classifica ${teams ? "costruttori" : "piloti"}, te la leggo io:\n` + list.slice(0, 3).map(r => `${r.position}° ${r.name}, ${pts(r.points)} pt`).join("\n") + favLine;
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

// ---- 19/12: domande su un pilota o una scuderia, ultima gara, regole del Fanta, dove trovo ... ----
const STOP = new Set(["quanti", "punti", "posizione", "classifica", "squadra", "scuderia", "team", "corre", "dove", "chi", "come", "sono", "della", "dello", "delle", "degli", "nella", "nello", "quale", "which", "where", "many", "points", "ancora", "adesso", "oggi"]);
function resolveName(q, data, teamFirst) {
  const st = data.standings || null;
  const words = norm(q).split(" ").filter(w => w.length >= 4 && !STOP.has(w));
  const hit = name => norm(name).split(" ").some(nw => nw.length >= 4 && !STOP.has(nw) && words.some(w => like(w, nw)));
  const list = (st && Array.isArray(st.drivers) ? st.drivers : []).filter(r => r && r.name && Number.isInteger(r.position) && isFinite(r.points));
  const tl = (st && Array.isArray(st.teams) ? st.teams : []).filter(r => r && r.name && Number.isInteger(r.position) && isFinite(r.points));
  const d = list.find(r => hit(r.name)), t = tl.find(r => hit(r.name));
  if (teamFirst && t) return { team: t, list, tl };
  return d ? { driver: d, list, tl } : t ? { team: t, list, tl } : { list, tl };
}
const stSrc = st => [{ label: "Fonte: classifica " + (st && st.source === "jolpica" ? "Jolpica F1" : "dell'app") }];
function whoInfo(u, d) {
  const steps = ["Leggo la classifica dell'app"];
  const r = resolveName(u.q || "", d, u.intent === "team_info");
  if (r.driver) {
    const x = r.driver, lead = Math.min(...r.list.map(y => y.position)) === x.position, first = r.list.slice().sort((a, b) => a.position - b.position)[0];
    steps.push("Cerco " + x.name);
    const gap = !lead && first ? `, a ${pts(Math.round((first.points - x.points) * 10) / 10)} dal primo` : "";
    return { steps, text: `${x.name}${x.team ? " corre per " + x.team + " e" : ""} è ${x.position}° nella classifica piloti con ${pts(x.points)} pt${gap}.`, sources: stSrc(d.standings) };
  }
  if (r.team) {
    const x = r.team, mates = r.list.filter(y => y.team && y.team === x.name).sort((a, b) => a.position - b.position);
    steps.push("Cerco " + x.name);
    return { steps, text: `${x.name} è ${x.position}° nella classifica costruttori con ${pts(x.points)} pt.` + (mates.length ? " Piloti: " + mates.map(y => `${y.name} (${y.position}°)`).join(", ") + "." : ""), sources: stSrc(d.standings) };
  }
  // nome non trovato nella classifica: se è una domanda sulla classifica si risponde con quella, altrimenti la sa l'AI
  if (/classific|mondial|campion|punti del|points/.test(norm(u.q || "")) && r.list.length) return standings(false, d);
  return { steps: [...steps, "Non lo trovo nella classifica"], text: UNKNOWN, sources: [], toAi: true };
}
// Cosa sa l'app di un soggetto (pilota, scuderia o circuito dell'anno): una riga vera dai dati, o null. Va sotto il testo di Wikipedia.
function appFacts(subject, data) {
  const d = data || {}, q = String(subject || "");
  if (!norm(q)) return null;
  const r = resolveName(q, d, false);
  if (r.driver) {
    const x = r.driver, first = r.list.slice().sort((a, b) => a.position - b.position)[0];
    const gap = first && first.position !== x.position ? `, a ${pts(Math.round((first.points - x.points) * 10) / 10)} dal primo` : "";
    return { text: `Nel 2026 su Sector 4: ${x.position}° con ${pts(x.points)} pt${x.team ? ", " + x.team : ""}${gap}.` };
  }
  if (r.team) {
    const x = r.team, mates = r.list.filter(y => y.team && y.team === x.name).sort((a, b) => a.position - b.position);
    return { text: `Nel 2026 su Sector 4: ${x.position}° nei costruttori con ${pts(x.points)} pt.` + (mates.length ? " Piloti: " + mates.map(y => `${y.name} (${y.position}°)`).join(", ") + "." : "") };
  }
  const words = norm(q).split(" ").filter(w => w.length >= 4 && !STOP.has(w));
  const races = (Array.isArray(d.races) ? d.races : []).filter(x => x && x.name);
  const race = words.length ? races.find(x => [x.circuit, x.name, x.country].some(f => f && norm(f).split(" ").some(nw => nw.length >= 4 && words.some(w => w === nw)))) : null;
  if (race) {
    const ms = Date.parse(String(race.date || "").slice(0, 10) + "T12:00:00Z");
    const next = race.status === "LIVE" || race.status === "IN ARRIVO";
    return { text: `${next ? "Prossimo GP qui" : "GP di quest'anno qui"}: ${race.name}${isFinite(ms) ? ", " + dayLong(ms) : ""}${race.status === "CONCLUSA" ? " (già corso)" : ""}.` };
  }
  return null;
}
function lastRace(d) {
  const steps = ["Leggo l'ultima gara dell'app"], l = d.lastRace;
  const p = l && Array.isArray(l.podium) ? l.podium.filter(Boolean) : [];
  if (!l || !l.name || !p.length) return { steps, text: "Il risultato dell'ultima gara nell'app non c'è ancora. Riprova tra poco, io intanto non mi muovo.", sources: [] };
  steps.push("Prendo il podio");
  return { steps, text: `Ultima gara, ${l.name}: ha vinto ${p[0]}.` + (p.length > 1 ? " Podio: " + p.slice(0, 3).map((x, i) => `${i + 1}° ${x}`).join(", ") + "." : ""), sources: [{ label: "Fonte: risultato ufficiale dell'app" }] };
}
function appHelp(u, d) {
  const h = Know.APP_HELP.find(x => x.key === u.key);
  if (!h) return { steps: ["Cerco tra le cose che so fare"], text: UNKNOWN, sources: [] };
  return { steps: ["Cerco dove sta nell'app"], text: typeof h.text === "function" ? h.text(d.igHandle) : h.text, sources: [{ label: "Fonte: le schede dell'app" }] };
}

// ---- Conti del Fanta: solo i numeri veri della squadra (pagato = quanto è costato, oggi = prezzo di adesso) ----
const r1 = v => Math.round((Number(v) || 0) * 10) / 10;
const money = v => "$" + r1(v).toFixed(1) + "M";   // come lo scrive il Fanta
const signed = v => { const r = r1(v); return (r > 0 ? "+" : r < 0 ? "-" : "") + "$" + Math.abs(r).toFixed(1) + "M"; };
const priceIn = (st, kind, id) => (id && st && st[kind] && st[kind][id] ? Number(st[kind][id].price) || 0 : 0);
const NO_SQUAD = "Una squadra nel Fanta non ce l'hai ancora, quindi i conti non li so fare. Falla e poi ne riparliamo.";
const FANTA_SRC = [{ label: "Fonte: la tua squadra nel Fanta, prezzi di oggi dell'app" }];

function fantaView(d) {
  const f = d && d.fanta;
  if (!f || !f.squad || !f.stats) return null;
  const sq = { ...f.squad, drivers: Array.isArray(f.squad.drivers) ? f.squad.drivers : [], teams: Array.isArray(f.squad.teams) ? f.squad.teams : [] };
  const listing = f.listing || f.stats;
  const members = [];
  for (const kind of ["drivers", "teams"]) {
    for (const id of sq[kind].filter(Boolean)) {
      const p = sq.paid && sq.paid[kind] ? sq.paid[kind][id] : undefined;
      const name = (f.names && f.names[id]) || String(id);
      members.push({ kind, id, name, short: kind === "drivers" ? name.split(" ").pop() : name, paid: typeof p === "number" && isFinite(p) ? p : priceIn(listing, kind, id), now: priceIn(f.stats, kind, id) });
    }
  }
  if (!members.length) return null;
  return { f, sq, listing, members, budget: Number(f.budget) || 0, bank: BtLogic.bank(sq, f.stats, Number(f.budget) || 0, listing), tr: f.base !== undefined ? BtLogic.transfers(f.base, sq, f.freeTransfers) : null };
}
const noSquad = () => ({ steps: ["Cerco la tua squadra nel Fanta", "Non c'è"], text: NO_SQUAD, sources: [], offer: { label: "Apri il Fanta", go: Enzo.DEMO.fanta } });
const pad = (s, n) => s + " ".repeat(Math.max(0, n - s.length));
const FANTA_STEPS = ["Leggo la tua squadra nel Fanta", "Prendo quanto hai pagato e i prezzi di oggi"];

function fantaValue(d) {
  const v = fantaView(d);
  if (!v) return noSquad();
  const w = Math.max(...v.members.map(m => m.short.length));
  const paid = r1(v.members.reduce((s, m) => s + m.paid, 0)), now = r1(v.members.reduce((s, m) => s + m.now, 0)), diff = r1(now - paid);
  const lines = v.members.map(m => `${pad(m.short, w)}  ${money(m.paid)} → ${money(m.now)}  ${signed(m.now - m.paid)}`)
    .concat(["", `pagato      ${money(paid)}`, `oggi        ${money(now)}`, `differenza  ${signed(diff)}`]);
  const lead = diff > 0 ? `La tua squadra oggi vale di più di quando l'hai comprata: ${signed(diff)}. Ecco i conti.`
    : diff < 0 ? `La tua squadra oggi vale di meno di quando l'hai comprata: ${signed(diff)}. Ecco i conti.` : "La tua squadra vale esattamente quanto l'hai pagata. Che noia. Ecco i conti.";
  return { steps: [...FANTA_STEPS, "Faccio la somma e la differenza"], text: lead, sources: FANTA_SRC, card: { kind: "calc", lead, lines } };
}

function fantaBudget(d) {
  const v = fantaView(d);
  if (!v) return noSquad();
  const paid = r1(v.members.reduce((s, m) => s + m.paid, 0)), gain = r1(v.sq.gain);
  const lines = [`budget      ${money(v.budget)}`, `guadagni    ${signed(gain)}`, `pagato     -${money(paid)}`, `libero      ${money(v.bank)}`];
  const free = v.tr && !v.tr.unlimited ? ` Cambi gratis: ${Math.max(0, v.tr.free - v.tr.used)} di ${v.tr.free}.` : "";
  const lead = (v.bank >= 0 ? `Ti restano ${money(v.bank)} da spendere.` : `Sei sotto di ${money(-v.bank)}: troppo.`) + free + " Ecco i conti.";
  return { steps: [...FANTA_STEPS, "Sottraggo quanto hai pagato dal budget"], text: lead, sources: FANTA_SRC, card: { kind: "calc", lead, lines } };
}

function fantaSell(d, query) {
  const v = fantaView(d);
  if (!v) return noSquad();
  const words = norm(query).split(" ");
  const match = name => norm(name).split(" ").some(nw => nw.length >= 4 && words.some(w => like(w, nw)));
  const m = v.members.find(x => match(x.name));
  if (!m) {
    const other = Object.values((v.f.names) || {}).find(match);
    return { steps: [...FANTA_STEPS, "Cerco chi vuoi vendere"], text: other ? `${other} nella tua squadra non c'è, quindi non c'è niente da vendere.` : "Chi vuoi vendere? Dimmi il nome di uno dei tuoi, tipo «conviene vendere Russell?».", sources: FANTA_SRC };
  }
  const diff = r1(m.now - m.paid);
  const lines = [m.short, `pagato        ${money(m.paid)}`, `oggi          ${money(m.now)}`, `guadagno      ${signed(diff)}`, `libero dopo   ${money(v.bank + m.now)}`];
  if (v.tr && !v.tr.unlimited) lines.push(`cambi gratis  ${Math.max(0, v.tr.free - v.tr.used)} di ${v.tr.free}`);
  const lead = `Vendendo ${m.name} oggi incassi ${money(m.now)}, ${diff ? signed(diff) + " rispetto a quanto l'hai pagato" : "quanto l'hai pagato"}. Se conviene dipende da come andranno le prossime gare e quello non lo so: è una scommessa, non un consiglio. Ti do solo i numeri.`;
  return { steps: [...FANTA_STEPS, "Trovo " + m.name, "Guardo quanto incasseresti oggi"], text: lead, sources: FANTA_SRC, card: { kind: "calc", lead, lines } };
}

// ---- Allegati dell'app (solo dati dell'app, niente foto o file del telefono) ----
function attach(u, d, now) {
  switch (u.kind) {
    case "squad": return fantaValue(d);
    case "drivers": return standings(false, d, true);
    case "teams": return standings(true, d, true);
    case "gp": return gpTimes(d, now);
    case "news": {
      const a = (Array.isArray(d.news) ? d.news : []).find(x => x && String(x.id) === String(u.id));
      const steps = ["Leggo la notizia che hai allegato"];
      if (!a) return { steps, text: "Quella notizia nell'app non c'è più. Non guardare me.", sources: [] };
      steps.push("Copio la prima frase");
      const item = { id: String(a.id), title: a.title, author: a.author || "", first: firstSentence(a.text) };
      return { steps, text: "La notizia che hai allegato, con la prima frase copiata pari pari. Il resto leggilo tu.", sources: [{ label: `Fonte: notizia «${a.title}»`, articleId: item.id }], card: { kind: "news", items: [item] } };
    }
    default: return { steps: ["Cerco tra le cose che so fare"], text: UNKNOWN, sources: [] };
  }
}

// ---- Azioni con conferma: 20 al giorno (giorno di Roma), 50 con Premium. Risposte e navigazione non contano. ----
const LIMIT_FREE = 20, LIMIT_PREMIUM = 50;
const limitFor = premium => (premium ? LIMIT_PREMIUM : LIMIT_FREE);
const dayKey = now => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
// rec = { day, n } come lo tiene l'app per ogni account: da un altro giorno si riparte da zero
const usedToday = (rec, now) => (rec && rec.day === dayKey(now) && Number.isInteger(rec.n) && rec.n > 0 ? rec.n : 0);
const bump = (rec, now) => ({ day: dayKey(now), n: usedToday(rec, now) + 1 });
const CANCEL = "Va bene, non faccio niente. Il mio lavoro preferito.";

const ACTIONS = {
  act_league_create: { kind: "league_create", title: "Creo la lega", counts: true, manual: { label: "Apri il Fanta", tab: "fanta" } },
  act_league_join: { kind: "league_join", title: "Entro nella lega", counts: true, manual: { label: "Apri il Fanta", tab: "fanta" } },
  act_save_news: { kind: "save_news", title: "Salvo la notizia", counts: true },
  act_reminders: { kind: "reminders", title: "Accendo i promemoria dei GP", counts: true, manual: { label: "Apri le notifiche", view: "notifiche" } },
  act_premium: { kind: "premium", title: "Apro la pagina Premium", counts: false, nav: { premium: true } },
  act_delete: { kind: "delete", title: "Ti porto alla pagina dell'account", counts: false, nav: { view: "profilo", sel: "[data-delete-account]" } },
};

function newestNews(d) {
  const at = a => { const v = Date.parse(a.date); return isFinite(v) ? v : -Infinity; };
  return (Array.isArray(d.news) ? d.news : []).filter(a => a && a.id != null && a.title).map((a, i) => ({ a, i })).sort((x, y) => at(y.a) - at(x.a) || x.i - y.i).map(x => x.a)[0] || null;
}

function actionAnswer(u, d) {
  const def = ACTIONS[u.intent];
  const steps = ["Capisco cosa vuoi fare"];
  const limit = Number.isInteger(d.acts && d.acts.limit) ? d.acts.limit : limitFor(d.isPremium), used = Math.max(0, (d.acts && d.acts.used) || 0);
  if (u.intent === "act_delete" && d.guest) return { steps, text: "Da ospite un account da eliminare non ce l'hai. Una cosa in meno da fare.", sources: [] };
  if (d.guest) return { steps: [...steps, "Controllo se sei dentro: no"], text: "Per questo serve l'account: da ospite non posso salvarti niente, nemmeno la pazienza.", sources: [], action: { kind: def.kind, title: def.title, lines: [], needsLogin: true } };
  steps.push(def.counts ? `Controllo le azioni di oggi: ${used} su ${limit}` : "Controllo se posso: questa è solo una pagina da aprire");
  if (def.counts && used >= limit) {
    return { steps, text: `Oggi di azioni ne ho fatte ${used} su ${limit}: basta così, ho una reputazione da svogliato. Se hai fretta, falla tu dalla pagina.`, sources: [], action: { kind: def.kind, title: def.title, lines: [], atLimit: true, used, limit, manual: def.manual } };
  }
  const base = { kind: def.kind, title: def.title, counts: def.counts, used, limit, nav: def.nav || null, manual: def.manual || null, lines: [] };
  const ready = (text, extra) => ({ steps: [...steps, "Preparo la scheda: non faccio niente finché non confermi"], text, sources: [], action: { ...base, ...extra } });
  switch (u.intent) {
    case "act_league_create": {
      const name = String(u.name || "").trim().slice(0, 40);
      if (!name) return { steps, text: "Come la chiamiamo? Scrivimi il nome, oppure dimmi «annulla».", sources: [], ask: "league_name" };
      return ready(`Una lega chiamata «${name}». Prima di farla mi serve il tuo sì.`, { name, lines: [`Creo la lega «${name}»`, "Il codice da dare agli amici te lo mostro dopo"] });
    }
    case "act_league_join": {
      const code = /^BT-[A-Z0-9]{4,6}$/.test(String(u.code || "")) ? u.code : "";
      if (!code) return { steps, text: u.retry ? "Questo non sembra un codice: sono fatti così, BT-AB12. Riprova, oppure dimmi «annulla»." : "Mi serve il codice della lega, fatto così: BT-AB12. Scrivilo qui, oppure dimmi «annulla».", sources: [], ask: "league_code" };
      return ready(`Entro nella lega con il codice ${code}. Aspetto il tuo sì.`, { code, lines: [`Entro nella lega con il codice ${code}`, "Gli altri vedranno il nome e la squadra che hai nel Fanta"] });
    }
    case "act_save_news": {
      const a = newestNews(d);
      if (!a) return { steps, text: "Notizie nell'app adesso non ce ne sono: niente da salvare.", sources: [] };
      if (Array.isArray(d.saved) && d.saved.map(String).includes(String(a.id))) return { steps, text: `«${a.title}» è già tra i tuoi preferiti. Hai già fatto, non farmi lavorare.`, sources: [{ label: `Fonte: notizia «${a.title}»`, articleId: String(a.id) }] };
      return ready("L'ultima notizia, cioè questa. La salvo se dici sì.", { id: String(a.id), lines: [`Salvo tra i preferiti: «${a.title}»`] });
    }
    case "act_reminders":
      if (d.reminders === true) return { steps, text: "I promemoria dei GP sono già accesi. Pensa che bello, ho già fatto.", sources: [] };
      return ready("I promemoria dei GP: ti avviso prima delle sessioni. Se dici sì.", { lines: ["Accendo i promemoria dei GP nelle notifiche"] });
    case "act_premium":
      if (d.isPremium) return { steps, text: "Sei già Premium. Io non devo fare niente, finalmente.", sources: [] };
      return ready("Ti apro la pagina Premium. Pagare, se vuoi, lo fai tu: io i soldi non li tocco.", { lines: ["Apro la pagina Premium", "Non pago e non compro niente: decidi tu lì"] });
    default:
      return ready("Ti porto alla pagina dell'account. Eliminarlo lo confermi tu lì: io non cancello niente.", { lines: ["Ti porto alla pagina dell'account", "Eliminarlo non lo faccio io: lo confermi tu, lì"] });
  }
}

// Risposta di chi doveva dirmi il nome della lega o il codice (ask = "league_name" | "league_code")
function followUp(ask, text) {
  const t = norm(text);
  if (/^(annulla|lascia stare|lascia perdere|niente|no|basta|stop|ferma)$/.test(t)) return { intent: "cancel" };
  if (ask === "league_name") return { intent: "act_league_create", name: String(text || "").replace(/\s+/g, " ").trim().replace(/^["«“']+|["»”']+$/g, "").slice(0, 40) };
  const m = /\bBT-[A-Z0-9]{4,6}\b/i.exec(String(text));
  return { intent: "act_league_join", code: m ? m[0].toUpperCase() : null, retry: !m };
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
    case "driver_info": case "team_info": return whoInfo(u, d);
    case "last_race": return lastRace(d);
    case "who_what": return { steps: ["Cerco su Wikipedia", "Non trovo niente"], text: UNKNOWN, sources: [], toAi: true };   // senza Wikipedia: all'AI
    case "fanta_help": return { steps: ["Leggo le regole del Fanta nell'app"], text: Know.FANTA_HELP, sources: FANTA_SRC_HELP, offer: { label: "Apri il Fanta", go: Enzo.DEMO.fanta } };
    case "app_help": return appHelp(u, d);
    case "fanta_value": return fantaValue(d);
    case "fanta_budget": return fantaBudget(d);
    case "fanta_sell": return fantaSell(d, u.text);
    case "attach": return attach(u, d, now);
    case "cancel": return { steps: [], text: CANCEL, sources: [] };
    case "act_league_create": case "act_league_join": case "act_save_news": case "act_reminders": case "act_premium": case "act_delete": return actionAnswer(u, d);
    case "go": if (Enzo.ANSWER[u.target]) return { steps: ["Cerco dove sta nell'app"], text: Enzo.ANSWER[u.target], sources: [], go: Enzo.DEMO[u.target] };
    // falls through: scheda che non c'è
    default: return { steps: ["Cerco tra le cose che so fare"], text: UNKNOWN, sources: [] };
  }
}

module.exports = { understand, answer, appFacts, followUp, firstSentence, norm, like, limitFor, dayKey, usedToday, bump, money, signed, LIMIT_FREE, LIMIT_PREMIUM, CANCEL, UNKNOWN, CAN, SESSION_NAMES };
