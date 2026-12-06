// Wrapped (6/12, design "Sector 4: Wrapped" di Edoardo): calcolo delle schermate coi dati veri, solo quando si apre.
// Due edizioni: "st" fine stagione (tutto l'anno) e "es" pausa estiva (solo quello che c'era fino all'inizio della pausa).
// Fonti: il registro locale (src/services/wrapped-track.js: aperture, letture, profili, chat, giri guardati, video con
// premio) e i dati dell'account già nell'app (pilota del cuore, notizie salvate, storia della squadra Fanta, punti dei
// weekend, ELO B&T, pronostici, trofei). Una schermata compare solo se il dato c'è ed è abbastanza (soglie sotto);
// niente classifiche contro gli altri tifosi (servirebbe un server), niente "ore di sonno" o "sveglia" dedotte.
const LAPS_MIN = 30, WORDS_MIN = 1500, READS_MIN = 5, OPENS_MIN = 20, STREAK_MIN = 7, ADS_MIN = 3, PREDS_MIN = 3, MSG_MIN = 100, ELO_MIN = 3;
const MESI = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];
const GIORNI = ["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"];
const STOP = new Set("che per non con una uno del della dei delle gli lui lei sono era hai ho ha the and per più come anche ora poi già qui cosa questo questa quello quella tutti tutto fra tra dal dalla alla allo agli alle nel nella sul sulla vero".split(" "));
const SHORT = { "Stati Uniti": "USA", "Gran Bretagna": "GBR", "Arabia Saudita": "SAU", "Città del Messico": "MEX", "Messico": "MEX", "Las Vegas": "LVG", "Abu Dhabi": "ABU", "Emilia-Romagna": "EMI", "Paesi Bassi": "NED", "Olanda": "NED", "Azerbaigian": "AZE", "San Paolo": "BRA", "Brasile": "BRA", "Spagna": "ESP" };

const pad = n => String(n).padStart(2, "0");
const sum = a => a.reduce((x, y) => x + y, 0);
const num = v => (Number.isFinite(+v) ? +v : 0);
// "GP d'Italia" → "Italia"
const gpPlace = name => String(name || "").replace(/^(Gran Premio|GP)\s+(di |del |dell'|della |degli |dei |d')?/i, "").trim() || String(name || "");
const gpShort = name => { const p = gpPlace(name); return SHORT[p] || p.replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 3).toUpperCase(); };
const dayStr = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const monthStr = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const fmtDay = s => { const [, m, d] = s.split("-").map(Number); return `${d === 1 ? "1°" : d} ${["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"][m - 1]}`; };
const top = obj => Object.entries(obj || {}).sort((a, b) => b[1] - a[1]);
const addAll = (dst, src) => Object.entries(src || {}).forEach(([k, v]) => { dst[k] = (dst[k] || 0) + num(v); });

// Inizio della pausa estiva: la gara prima del buco più lungo (almeno 3 settimane) tra luglio e agosto; fine: la gara
// dopo. null se il calendario non ha una pausa così.
function summerBreak(races) {
  const R = (races || []).map(r => ({ r, t: Date.parse(r.date) })).filter(x => isFinite(x.t)).sort((a, b) => a.t - b.t);
  let best = null;
  for (let i = 0; i + 1 < R.length; i++) {
    const a = R[i], b = R[i + 1], gap = b.t - a.t, m = new Date(a.t).getMonth();
    if (gap >= 21 * 864e5 && gap <= 45 * 864e5 && (m === 6 || m === 7) && (!best || gap > best.gap)) best = { from: a.t, to: b.t, gap, last: a.r, next: b.r };
  }
  return best;
}

// Quale Wrapped si può aprire adesso (null = nessuno): fine stagione dalla fine dell'ultima gara (+3 ore) a quando
// comincia la stagione dopo; pausa estiva dalla fine dell'ultima gara prima della pausa alla gara dopo.
function editionNow(races, now) {
  const R = (races || []).map(r => Date.parse(r.date)).filter(isFinite).sort((a, b) => a - b);
  if (!R.length) return null;
  const year = new Date(R[R.length - 1]).getFullYear();
  if (now >= R[R.length - 1] + 3 * 3600e3) return { ed: "st", year, until: now };
  const br = summerBreak(races);
  if (br && now >= br.from + 3 * 3600e3 && now < br.to) return { ed: "es", year, until: br.from + 3 * 3600e3 };
  return null;
}

function longestRun(days) {
  const S = [...days].sort();
  let best = { n: 0, from: null, to: null }, cur = 0, start = null, prev = null;
  S.forEach(s => {
    const t = Date.parse(s + "T12:00:00");
    if (prev != null && Math.round((t - prev) / 864e5) === 1) cur += 1; else { cur = 1; start = s; }
    if (cur > best.n) best = { n: cur, from: start, to: s };
    prev = t;
  });
  return best;
}
function currentRun(days, untilDay) {
  const set = new Set(days);
  let t = Date.parse(untilDay + "T12:00:00");
  if (!set.has(dayStr(t))) t -= 864e5;   // oggi non ancora aperta: conta da ieri
  let n = 0;
  while (set.has(dayStr(t))) { n += 1; t -= 864e5; }
  return n;
}

// a: dati dell'app (vedi App.jsx, wrappedData). Restituisce { ed, year, tag, d, order } con d = dati delle schermate.
function buildWrapped(a) {
  const { track = {}, ed = "st", year, until, races = [], drivers = [] } = a;
  const mFrom = `${year}-01`, mTo = monthStr(until), dTo = dayStr(until);
  const inMonths = k => k >= mFrom && k <= mTo;
  const inDays = k => k >= `${year}-01-01` && k <= dTo;
  const months = obj => Object.entries(obj || {}).filter(([k]) => inMonths(k));
  const merged = obj => { const o = {}; months(obj).forEach(([, v]) => addAll(o, v)); return o; };
  const R = races.map(r => ({ ...r, t: Date.parse(r.date) })).filter(r => isFinite(r.t) && new Date(r.t).getFullYear() === year && r.t <= until).sort((x, y) => x.t - y.t);
  const raceById = new Map(races.map(r => [r.id, r]));
  const byId = new Map(drivers.map(x => [x.id, x])), byCode = new Map(drivers.map(x => [x.code, x]));
  const d = { year };

  // Giri guardati e sessioni seguite di notte
  const L = Object.values(track.laps || {}).filter(e => e && Array.isArray(e.l) && inDays(String(e.d || "")));
  const lapsBy = new Map();
  L.forEach(e => lapsBy.set(e.r || "?", (lapsBy.get(e.r || "?") || 0) + e.l.length));
  const lapsTot = sum([...lapsBy.values()]);
  if (lapsTot >= LAPS_MIN) {
    const list = [...lapsBy.entries()].map(([rid, n]) => { const r = raceById.get(rid); return { name: r ? r.name : "Sessione", short: r ? gpShort(r.name) : "?", n, t: r ? Date.parse(r.date) : 0 }; }).sort((x, y) => x.t - y.t);
    const best = list.reduce((m, x) => (x.n > m.n ? x : m), list[0]);
    d.laps = { total: lapsTot, sessions: L.length, gps: list.length, list, top: best };
  }
  const N = L.filter(e => e.n);
  if (N.length) {
    const byGp = new Map();
    N.forEach(e => { const r = raceById.get(e.r); const k = r ? gpPlace(r.name) : "Sessione"; byGp.set(k, (byGp.get(k) || 0) + 1); });
    const first = N.map(e => e.at).filter(x => /^\d\d:\d\d$/.test(x) && x < "07:00").sort()[0] || null;
    d.night = { sessions: N.length, first, list: [...byGp.entries()].sort((x, y) => y[1] - x[1]) };
  }

  // Parole lette (contate dal testo delle notizie lette davvero)
  const words = sum(months(track.words).map(([, v]) => num(v))), reads = sum(months(track.reads).map(([, v]) => num(v)));
  if (words >= WORDS_MIN && reads >= READS_MIN) {
    const ms = months(track.words).sort((x, y) => (x[0] < y[0] ? -1 : 1));
    const cats = top(merged(track.cats)), ct = sum(cats.map(x => x[1])) || 1;
    d.words = { words, reads, saved: ed === "st" ? num(a.saved) : null, longest: Math.max(0, ...months(track.longest).map(([, v]) => num(v))),
      months: ms.map(([k, v]) => [MESI[+k.slice(5) - 1], num(v)]), cats: cats.slice(0, 4).map(([c, n]) => [c, Math.round(n / ct * 100)]) };
  }

  // Pilota del cuore: quello scelto nel profilo; se non c'è, il più seguito (notizie + profili + GP in squadra)
  const news = merged(track.drvNews), visits = merged(track.drvVisits);
  const log = (a.squadLog || []).filter(e => e && Number.isFinite(e.t) && Array.isArray(e.d)).sort((x, y) => x.t - y.t);
  const squadAt = t => { let s = null; log.forEach(e => { if (e.t <= t) s = e; }); return s; };
  const squadGps = {};
  R.forEach(r => { const s = squadAt(r.t); if (s) s.d.forEach(id => { const x = byId.get(id); if (x) squadGps[x.code] = (squadGps[x.code] || 0) + 1; }); });
  const score = c => num(news[c]) + 2 * num(visits[c]) + 3 * num(squadGps[c]);
  const codes = [...new Set([...Object.keys(news), ...Object.keys(visits), ...Object.keys(squadGps)])].filter(c => byCode.has(c)).sort((x, y) => score(y) - score(x));
  const favD = a.favDriver && byId.get(a.favDriver) ? byId.get(a.favDriver) : codes.length && score(codes[0]) > 0 ? byCode.get(codes[0]) : null;
  if (favD) {
    const [first, ...rest] = String(favD.name || favD.code).split(" ");
    d.driver = { code: favD.code, first: rest.length ? first : "", last: rest.length ? rest.join(" ") : first, team: favD.team || "", num: favD.num || "", color: favD.color || "#E10600",
      chosen: !!(a.favDriver && byId.get(a.favDriver)), news: num(news[favD.code]), visits: num(visits[favD.code]), squad: num(squadGps[favD.code]),
      others: codes.slice(0, 5).filter(c => score(c) > 0).map(c => [String(byCode.get(c).name || c).split(" ").slice(-1)[0], score(c)]) };
  }

  // Il tuo momento (aperture per giorno e ora) e giorni di fila
  const days = Object.entries(track.days || {}).filter(([k, v]) => inDays(k) && num(v) > 0).map(([k]) => k);
  const heat = new Array(168).fill(0);
  Object.entries(track.heat || {}).filter(([k, v]) => inMonths(k) && Array.isArray(v)).forEach(([, v]) => v.forEach((n, i) => { if (i < 168) heat[i] += num(n); }));
  const opens = sum(heat);
  if (opens >= OPENS_MIN) {
    const mx = Math.max(...heat), at = heat.indexOf(mx);
    d.moment = { opens, day: GIORNI[Math.floor(at / 24)], hour: at % 24, heat: Array.from({ length: 7 }, (_, dd) => heat.slice(dd * 24, dd * 24 + 24).map(v => (mx ? v / mx : 0))) };
  }
  const run = longestRun(days);
  if (run.n >= STREAK_MIN) {
    const first = [...days].sort()[0], t0 = Date.parse(first + "T12:00:00"), t1 = Date.parse(dTo + "T12:00:00");
    const set = new Set(days), cal = [];
    for (let t = t0; t <= t1 + 1; t += 864e5) cal.push(set.has(dayStr(t)) ? 1 : 0);
    d.streak = { max: run.n, from: fmtDay(run.from), to: fmtDay(run.to), current: currentRun(days, dTo), active: days.length, total: cal.length, cal,
      sStart: Math.round((Date.parse(run.from + "T12:00:00") - t0) / 864e5) };
  }

  // Video con premio guardati (pubblicità vere)
  const ads = months(track.ads).sort((x, y) => (x[0] < y[0] ? -1 : 1)), adsN = sum(ads.map(([, v]) => num(v)));
  if (adsN >= ADS_MIN) d.ads = { n: adsN, months: ads.map(([k, v]) => [MESI[+k.slice(5) - 1], num(v)]) };

  // Pronostici (previsioni, sondaggi, meteo) coi risultati veri
  const P = a.preds || null;
  if (P && P.made >= PREDS_MIN) d.preds = { made: P.made, hit: P.hit, byType: (P.byType || []).filter(x => x[1] > 0) };

  // Fanta: cambi di pilota (dalla storia della squadra), il più preso, punti dei weekend, GP migliore
  const swaps = [];
  for (let i = 1; i < log.length; i++) {
    const A = log[i - 1], B = log[i];
    if (B.t > until || new Date(B.t).getFullYear() !== year) continue;
    const out = A.d.filter(x => x && !B.d.includes(x)), inn = B.d.filter(x => x && !A.d.includes(x));
    if (!out.length || !inn.length || A.d.every(x => !x)) continue;
    const gp = R.find(r => r.t >= B.t) || null;
    inn.forEach((x, k) => swaps.push({ gp: gp ? gpPlace(gp.name) : "fine stagione", out: (byId.get(out[k]) || {}).code || "?", inn: (byId.get(x) || {}).code || "?" }));
  }
  const pts = new Map();
  (a.fantaWeekends || []).forEach(w => { const r = raceById.get(w && w.raceId); if (r && Date.parse(r.date) <= until && new Date(Date.parse(r.date)).getFullYear() === year) pts.set(r.id, (pts.get(r.id) || 0) + num(w.total)); });
  const ptsTot = Math.round(sum([...pts.values()]));
  const favF = top(squadGps)[0] || null;
  if (swaps.length || ptsTot > 0) {
    const bestId = [...pts.entries()].sort((x, y) => y[1] - x[1])[0];
    d.fanta = { swaps: swaps.length, fav: favF, pts: ptsTot, best: bestId ? [gpPlace(raceById.get(bestId[0]).name), Math.round(bestId[1])] : null, last: swaps.slice(-5).reverse() };
  }

  // ELO B&T dopo ogni GP giocato (parte da 1200)
  const H = (a.elo || []).filter(x => x && Number.isFinite(x.rating) && Number.isFinite(x.round));
  const roundRace = round => R.find(r => r.round === round);
  const Hy = H.filter(x => roundRace(x.round));
  if (Hy.length >= ELO_MIN) {
    const vals = [1200, ...Hy.map(x => x.rating)], labels = ["Inizio", ...Hy.map(x => gpShort(roundRace(x.round).name))], names = ["inizio", ...Hy.map(x => roundRace(x.round).name)];
    const dl = vals.slice(1).map((v, i) => v - vals[i]), pk = vals.indexOf(Math.max(...vals));
    const bi = dl.indexOf(Math.max(...dl)), wi = dl.indexOf(Math.min(...dl));
    d.elo = { vals, labels, names, now: vals[vals.length - 1], peak: vals[pk], peakName: names[pk], best: [names[bi + 1], dl[bi]], worst: [names[wi + 1], dl[wi]] };
  }

  // Chat
  const chatN = Math.max(sum(months(track.chatN).map(([, v]) => num(v))), ed === "st" ? num(a.chatLoaded) : 0);
  if (chatN >= MSG_MIN) {
    const gp = top(merged(track.chatGp)).map(([rid, n]) => { const r = raceById.get(rid); return [r ? gpPlace(r.name) : rid, n]; }).slice(0, 5);
    const word = top(merged(track.chatWords)).find(([w]) => !STOP.has(w));
    d.chat = { n: chatN, gp, word: word ? word[0].toUpperCase() : null };
  }

  // Bacheca dei trofei (con la data in cui sono arrivati)
  const T = (a.trophies || []).map(([id, name, desc, at]) => ({ id, name, desc, on: Number.isFinite(at) && at <= until && new Date(at).getFullYear() === year }));
  const tOn = T.filter(x => x.on).length;
  if (tOn >= 1) d.trophies = { n: tOn, tot: T.length, list: T.slice().sort((x, y) => (y.on ? 1 : 0) - (x.on ? 1 : 0)).slice(0, 12) };

  // GP dell'anno: giri guardati + 2 × messaggi in chat in quel GP + punti Fanta
  const chatGpAll = merged(track.chatGp);
  const gpScore = R.map(r => ({ r, laps: lapsBy.get(r.id) || 0, msgs: num(chatGpAll[r.id]), fanta: Math.round(pts.get(r.id) || 0) })).map(x => ({ ...x, s: x.laps + 2 * x.msgs + x.fanta })).filter(x => x.s > 0).sort((x, y) => y.s - x.s);
  if (gpScore.length) {
    const g = gpScore[0], stats = [];
    if (g.laps) stats.push([String(g.laps), "giri guardati"]);
    if (g.msgs) stats.push([String(g.msgs), "messaggi"]);
    if (g.fanta) stats.push([String(g.fanta), "punti Fanta"]);
    d.gp = { name: g.r.name, big: String(g.r.circuit || gpPlace(g.r.name)).split(" ")[0].toUpperCase(), stats };
  }

  // Tipo di tifoso: il dato più forte tra quelli che ci sono
  const P2 = [];
  if (d.night) P2.push([d.night.sessions / 3, "Gufo del paddock"]);
  if (d.preds) P2.push([d.preds.hit / d.preds.made / 0.4, "Stratega da muretto"]);
  if (d.fanta) P2.push([d.fanta.swaps / 20, "Team principal indeciso"]);
  if (d.chat) P2.push([d.chat.n / 1000, "Radio box vivente"]);
  if (d.streak) P2.push([d.streak.max / 30, "Fedelissimo del box"]);
  if (d.words) P2.push([d.words.words / 100000, "Ingegnere da biblioteca"]);
  if (d.laps) P2.push([d.laps.total / 600, "Maratoneta del muretto"]);
  d.persona = P2.length ? P2.sort((x, y) => y[0] - x[0])[0][1] : "Tifoso di Sector 4";

  const order = ["intro", "laps", "night", "words", "driver", "moment", "streak", "ads", "preds", "fanta", "elo", "chat", "trophies", "gp"].filter(k => k === "intro" || d[k]);
  order.push("sum");
  return { ed, year, tag: ed === "st" ? String(year) : `estate ${year}`, d, order };
}

// Riquadri del riepilogo e righe del CSV, solo coi dati che ci sono.
function summaryTiles(d) {
  const t = [];
  if (d.laps) t.push(["Giri guardati", d.laps.total]);
  if (d.words) t.push(["Parole lette", d.words.words]);
  if (d.driver) t.push(["Pilota del cuore", d.driver.code]);
  if (d.preds) t.push(["Pronostici azzeccati", `${d.preds.hit}/${d.preds.made}`]);
  if (d.fanta && d.fanta.pts) t.push(["Punti Fanta", d.fanta.pts]);
  if (d.elo) t.push(["ELO", d.elo.now]);
  if (d.streak) t.push(["Giorni di fila", d.streak.max]);
  if (d.trophies) t.push(["Trofei", `${d.trophies.n}/${d.trophies.tot}`]);
  if (d.chat) t.push(["Messaggi in chat", d.chat.n]);
  if (d.night) t.push(["Sessioni di notte", d.night.sessions]);
  if (d.moment) t.push(["Aperture", d.moment.opens]);
  return t.slice(0, 10);
}
function csvRows(w) {
  const d = w.d, r = [["sezione", "voce", "valore"]];
  summaryTiles(d).forEach(([l, v]) => r.push(["riepilogo", l, v]));
  if (d.laps) d.laps.list.forEach(x => r.push(["giri per GP", x.name, x.n]));
  if (d.elo) d.elo.vals.forEach((v, i) => r.push(["ELO", d.elo.names[i], v]));
  if (d.preds) d.preds.byType.forEach(([t, m, h]) => r.push(["pronostici", t, `${h}/${m}`]));
  if (d.fanta) d.fanta.last.forEach(s => r.push(["cambi Fanta", s.gp, `${s.out} → ${s.inn}`]));
  if (d.chat) d.chat.gp.forEach(([g, n]) => r.push(["messaggi per GP", g, n]));
  return r;
}

module.exports = { buildWrapped, editionNow, summerBreak, summaryTiles, csvRows, gpPlace, gpShort, longestRun, currentRun,
  LIMITS: { LAPS_MIN, WORDS_MIN, READS_MIN, OPENS_MIN, STREAK_MIN, ADS_MIN, PREDS_MIN, MSG_MIN, ELO_MIN } };
