// Promemoria di Sector 4 (1/11, stile Duolingo ma gentili): li programma il telefono con @capacitor/local-notifications,
// senza server. Ogni volta che l'app si apre si cancellano e si rifanno: il giro di domani alle 8:30, le sessioni che
// contano (qualifiche, sprint, gara) un'ora prima, la serie in pericolo la domenica del GP alle 18. Mai tra le 22 e le 8
// di Roma, si spengono dal Profilo (prefs.reminders === false). Il permesso si chiede solo dopo il primo giro completato.
// 2/1/2027 (Edoardo: "il primo problema dell'app sono gli utenti che non sanno molto di F1" e "non opprimere l'utente"):
//  - chi comincia (tipo di tifoso "matricola" o "nuovo", simple) legge testi che spiegano cosa succede;
//  - niente sensi di colpa nei testi (la serie "in pericolo" è diventata un invito);
//  - Parc fermé 2 ore prima che si chiuda la squadra, solo se è iniziata e manca qualcuno;
//  - "Bentornato" una sola volta dopo 7 giorni senza aprire l'app; il primo GP della stagione una settimana prima;
//  - pausa di una settimana (prefs.pause), al massimo uno a settimana (prefs.freq "week");
//  - un invito ad aprire l'app ignorato 3 volte di fila si spegne da solo (judge, muted) e la campanella lo dice;
//    sessioni, squadra e primo GP no: servono anche a chi poi guarda la gara in TV senza aprire l'app;
//  - chi apre l'app ogni giorno (daily) non riceve il promemoria del giro: non serve ricordarglielo.
const HOUR = 3600000, DAY = 86400000;
const ID = { deck: 101, streak: 102, session: 110, half: 120, halfLive: 121, trial: 130, pole: 140, parc: 150, back: 160, season: 170 };
const PARC_MS = 2 * HOUR, BACK_DAYS = 7, SEASON_DAYS = 7;
const IGNORE_MS = 3 * HOUR, IGNORE_MAX = 3;
const INVITES = ["deck", "streak", "half", "pole", "back"];   // gli unici che si spengono se ignorati
// Il tipo di un promemoria (per spegnerlo se ignorato): la prova Premium non si spegne mai (è una promessa).
const kindOf = id => id === ID.deck ? "deck" : id === ID.streak ? "streak" : id === ID.half || id === ID.halfLive ? "half" : id === ID.trial ? "trial"
  : id === ID.pole ? "pole" : id === ID.parc ? "parc" : id === ID.back ? "back" : id === ID.season ? "season" : id >= ID.session && id < ID.session + 10 ? "session" : "altro";
// Come si chiamano i tipi nella campanella e nelle impostazioni.
const KIND_LABEL = { deck: "Il giro di Pit Swipe", streak: "La serie di Pit Swipe", session: "Sessioni tra un'ora", half: "Metà gara", pole: "Pole position", parc: "Squadra del Fanta che si chiude", back: "Bentornato", season: "Primo GP della stagione" };
// 5/12 (Edoardo, pagina Pole position): avviso dopo la qualifica della gara, 70 minuti dopo l'inizio (la qualifica dura
// un'ora). Il telefono non sa chi ha fatto la pole (niente server): l'avviso invita ad aprire; toccandolo l'app apre la
// pagina Pole position con l'intro, coi dati veri di OpenF1.
const POLE_MS = 70 * 60000;
// 8/11: avviso di metà gara, 50 minuti dopo il via (una gara dura di solito un'ora e mezza): solo se non hai visto la
// partenza (startSeen). Il telefono non sa chi è in testa (niente server): l'avviso invita ad aprire; con l'app aperta a
// metà gara il riassunto vero lo dà l'app (src/logic/halfway.js).
const HALF_MS = 50 * 60000;
// 8/11: prova gratuita del Premium (14 giorni, finisce da sola): avviso 2 giorni prima della fine, alle 18 di Roma. È la
// promessa della schermata Conferma ("Giorno 12: ti avvisiamo"), quindi resta anche coi promemoria spenti.
const TRIAL_WARN_DAYS = 2;
// 13/12 (Edoardo: "massimo una notifica al giorno"): se due promemoria cadono nello stesso giorno di Roma resta il più
// importante. Ordine, dal più importante: inizio gara, qualifiche, sprint (e qualifiche sprint), altri avvisi delle
// sessioni (pole position, metà gara), serie in pericolo, giro di Pit Swipe, prova Premium.
// 2/1/2027: la squadra che si chiude (se manca qualcosa) viene subito dopo la gara; il primo GP dopo le sessioni; il
// Bentornato dopo il giro.
const PRIO = { race: 0, parc: 0.5, quali: 1, sprint: 2, session: 3, season: 3.5, streak: 4, deck: 5, back: 5.5, trial: 6 };
const LABEL = { SQ: "Qualifiche Sprint", SPRINT: "Sprint", QUALI: "Qualifiche", RACE: "Gara" };
// Per chi comincia: cosa succede in quella sessione, in parole semplici.
const SIMPLE = {
  SQ: "decidono chi parte davanti nella Sprint, la gara corta del weekend.",
  SPRINT: "la gara corta del weekend: dà punti per il Mondiale e per il Fanta.",
  QUALI: "decidono l'ordine di partenza della gara: il più veloce parte primo.",
  RACE: "la gara che vale di più per il Mondiale. Alla fine puoi votare il pilota del giorno.",
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const WEEKDAY = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const romeWeekday = ms => WEEKDAY[new Date(Date.parse(romeHM(ms).day + "T12:00:00Z")).getUTCDay()];

function romeHM(ms) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour), m: Number(p.minute) };
}
// Il momento (ms) di un'ora di Roma in un giorno di Roma (YYYY-MM-DD): si prova con +1 e +2 ore di fuso.
function romeAt(day, h, m = 0) {
  for (const off of [1, 2]) {
    const ms = Date.parse(`${day}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`) - off * HOUR;
    const r = romeHM(ms);
    if (r.day === day && r.h === h && r.m === m) return ms;
  }
  return NaN;
}
// Ore di silenzio (22/11, Edoardo: modificabili toccandole): { from, to } in minuti del giorno, ora di Roma; se from è
// dopo to il silenzio passa la mezzanotte. Inizio uguale alla fine = nessun silenzio; valori non validi = le 22-8.
const QUIET_DEF = { from: 22 * 60, to: 8 * 60 };
const okMin = v => Number.isInteger(v) && v >= 0 && v < 24 * 60;
function quietOf(q) {
  if (!q || !okMin(q.from) || !okMin(q.to)) return { ...QUIET_DEF };
  return q.from === q.to ? null : { from: q.from, to: q.to };
}
const quiet = (ms, q = QUIET_DEF) => {
  if (!q) return false;
  const r = romeHM(ms), m = r.h * 60 + r.m;
  return q.from > q.to ? m >= q.from || m < q.to : m >= q.from && m < q.to;
};

// decks: giri di Pit Swipe fatti (0 = niente promemoria del giro e della serie; non indicato = come prima).
function trialWarn(now, trialEnd) {
  if (!isFinite(trialEnd) || trialEnd == null) return null;
  const at = romeAt(romeHM(trialEnd - TRIAL_WARN_DAYS * DAY).day, 18, 0);
  if (!(at > now) || at >= trialEnd) return null;
  return { id: ID.trial, at, p: PRIO.trial, title: "La prova Premium finisce tra 2 giorni", body: "Finisce da sola, senza addebiti. Se vuoi restare Premium scegli Stagione o Mensile." };
}

// trialEnd: fine della prova gratuita in corso (ms), solo se non è già diventata un abbonamento.
// 2/1/2027, campi nuovi (tutti facoltativi: senza, i promemoria sono quelli di prima):
//   simple: chi comincia ("matricola" o "nuovo"): testi che spiegano.
//   predsLeft: pronostici ancora da fare per sessione, { QUALI: 2, RACE: 3 } (ognuno si chiude all'inizio della sua).
//   squad: { started, drivers, teams } = squadra iniziata e quanti piloti e scuderie mancano.
//   lock: { at, key } = quando si chiude la squadra (BtLogic.teamLock: "SQ" nei weekend Sprint).
//   daily: apre l'app tutti i giorni (niente promemoria del giro). muted: { tipo: true } spenti perché ignorati.
//   back: programma il Bentornato (7 giorni da adesso). seasonAt: partenza del primo GP della stagione (se deve ancora venire).
//   prefs.pause: fino a quando sono in pausa (ms); quelli dopo la fine si programmano già, così ripartono da soli. prefs.freq: "week" = al massimo uno a settimana.
function plan({ now, race = null, sessions = [], deckDone = false, streak = null, prefs = {}, decks = undefined, startSeen = false, trialEnd = null,
  simple = false, predsLeft = undefined, squad = null, lock = null, daily = false, muted = null, back = false, seasonAt = null } = {}) {
  const tw = trialWarn(now, trialEnd);
  if (prefs && prefs.reminders === false) return tw ? [tw] : [];
  const from = prefs && prefs.pause > now ? prefs.pause : now;   // in pausa: solo quelli dopo la fine della pausa
  const q = quietOf(prefs && prefs.quiet);
  const out = [];
  const what = race && race.name ? race.name : "il GP";
  // Giro del giorno: le 8:30 di Roma successive (oggi se non sono ancora passate e il giro non è fatto).
  const today = romeHM(from).day;
  let deckAt = romeAt(today, 8, 30);
  if (!(deckAt > from) || (deckDone && from === now)) deckAt = romeAt(romeHM(from + DAY).day, 8, 30);
  if (isFinite(deckAt) && decks !== 0 && !daily) out.push({ id: ID.deck, at: deckAt, p: PRIO.deck, title: "Il giro di oggi è pronto", body: simple ? "10 carte, 2 minuti: notizie facili e un vero o falso per imparare la F1." : "10 carte, 2 minuti: notizie, opinioni e un vero o falso." });
  // Sessioni che contano, nei prossimi 7 giorni. Il pronostico si chiede solo se ne manca davvero uno.
  (sessions || []).filter(s => s && LABEL[s.key]).forEach((s, i) => {
    const start = Date.parse(s.utc), at = start - HOUR;
    if (!isFinite(at) || at <= from || at > from + 7 * DAY || quiet(at, q)) return;
    const left = predsLeft ? predsLeft[s.key] || 0 : undefined;
    const ask = left === undefined || left > 0;
    const body = simple
      ? `${what}: ${SIMPLE[s.key]}${left > 0 ? " Puoi ancora fare il pronostico." : ""}`
      : s.key === "RACE" ? `${what}: vota il pilota del giorno a fine gara.` : ask ? `${what}: hai fatto il pronostico?` : `${what}: si parte tra un'ora.`;
    out.push({ id: ID.session + i, at, p: s.key === "RACE" ? PRIO.race : s.key === "QUALI" ? PRIO.quali : PRIO.sprint, title: `${LABEL[s.key]} tra un'ora`, body });
  });
  // Parc fermé: 2 ore prima che si chiuda la squadra, solo se manca qualcosa a chi ha già cominciato.
  if (lock && isFinite(lock.at)) {
    const at = lock.at - PARC_MS, miss = [];
    if (squad && squad.started && squad.drivers > 0) miss.push(plural(squad.drivers, "pilota", "piloti"));
    if (squad && squad.started && squad.teams > 0) miss.push(plural(squad.teams, "scuderia", "scuderie"));
    if (miss.length && at > from && at <= from + 7 * DAY) {
      const sprint = lock.key === "SQ";
      const title = simple ? "La squadra del Fanta si chiude tra 2 ore" : sprint ? "Weekend Sprint: squadra chiusa tra 2 ore" : "Parc fermé tra 2 ore";
      const when = sprint ? ` Nel weekend Sprint si chiude prima, ${romeWeekday(lock.at)} con le Qualifiche Sprint.` : "";
      out.push({ id: ID.parc, at, p: PRIO.parc, title, body: `${miss.length === 1 && /^1 /.test(miss[0]) ? "Ti manca" : "Ti mancano"} ${miss.join(" e ")}. Poi non si cambia fino a fine gara.${when}` });
    }
  }
  // La serie: la domenica del GP alle 18, se c'è e il giro di questo GP non è ancora fatto. Un invito, non una minaccia.
  if (decks !== 0 && streak && streak.danger && streak.n > 0 && race && race.date) {
    const at = romeAt(String(race.date).slice(0, 10), 18, 0);
    if (at > now) out.push({ id: ID.streak, at, p: PRIO.streak, title: "Un giro per la tua serie", body: `Se ti va: un giro di Pit Swipe e la serie di ${plural(streak.n, "GP", "GP")} di fila continua.` });
  }
  // Pole position: dopo la qualifica della gara (non la Sprint).
  const qs = (sessions || []).find(x => x && x.key === "QUALI");
  if (qs) {
    const at = Date.parse(qs.utc) + POLE_MS;
    if (isFinite(at) && at > now && at <= now + 7 * DAY) out.push({ id: ID.pole, at, p: PRIO.session, title: `Pole position: ${what}`, body: simple ? "La pole position è il primo posto in griglia: apri B&T e guarda chi l'ha presa." : "Le qualifiche sono finite: apri B&T e guarda chi parte davanti, con la griglia di partenza." });
  }
  // Metà gara, se non hai visto la partenza e non l'hai spento dal Profilo.
  const rs = (sessions || []).find(x => x && x.key === "RACE");
  if (rs && !startSeen && !(prefs && prefs.halfway === false)) {
    const at = Date.parse(rs.utc) + HALF_MS;
    if (isFinite(at) && at > now && at <= now + 7 * DAY) out.push({ id: ID.half, at, p: PRIO.session, title: `Metà gara: ${what}`, body: simple ? "Ti sei perso la partenza? Apri B&T: chi è primo e chi si è già fermato ai box a cambiare le gomme." : "Ti sei perso la partenza? Apri B&T: chi è in testa, distacchi e chi ha già fermato." });
  }
  // Primo GP della stagione: una settimana prima alle 18 (si programma fino a 30 giorni prima).
  if (isFinite(seasonAt) && seasonAt > now) {
    const at = romeAt(romeHM(seasonAt - SEASON_DAYS * DAY).day, 18, 0);
    if (isFinite(at) && at > now && at <= now + 30 * DAY) out.push({ id: ID.season, at, p: PRIO.season, title: "Tra una settimana il primo GP", body: simple ? "Comincia la stagione: in B&T trovi gli orari e, nelle notizie, le parole difficili spiegate." : "C'è tempo per fare la squadra del Fanta e i pronostici." });
  }
  // Bentornato: una sola volta, se per 7 giorni non apri l'app (ogni apertura lo sposta più in là).
  if (back) {
    const at = romeAt(romeHM(now + BACK_DAYS * DAY).day, 18, 0);
    if (isFinite(at)) out.push({ id: ID.back, at, p: PRIO.back, title: "Passa da B&T quando vuoi", body: simple ? "Le ultime notizie di F1, con le parole difficili spiegate." : decks ? "Le ultime notizie di F1 e il giro di Pit Swipe ti aspettano." : "Le ultime notizie di F1 ti aspettano." });
  }
  const live = out.filter(x => isFinite(x.at) && x.at > from && !quiet(x.at, q) && !(muted && muted[kindOf(x.id)]));
  // Un solo promemoria per giorno di Roma (dopo le ore di silenzio, così uno tolto non ne nasconde un altro).
  const pick = (list, keyOf) => {
    const best = new Map();
    for (const x of list) {
      const d = keyOf(x), c = best.get(d);
      if (!c || x.p < c.p || (x.p === c.p && x.at < c.at)) best.set(d, x);
    }
    return [...best.values()];
  };
  let res = pick(tw && !quiet(tw.at, q) ? [tw, ...live] : live, x => romeHM(x.at).day);
  // Al massimo uno a settimana (la prova Premium resta: è una promessa).
  if (prefs && prefs.freq === "week") res = [...res.filter(x => x.id === ID.trial), ...pick(res.filter(x => x.id !== ID.trial), x => Math.floor((x.at - now) / (7 * DAY)))];
  return res.sort((a, b) => a.at - b.at).map(({ p, ...x }) => x);
}

// Un avviso uscito (log: { id, kind, at }) è "visto" se è stato toccato o se l'app si apre entro 3 ore; altrimenti è
// "ignorato". Va chiamato a ogni apertura prima di rifare i promemoria: gli avvisi usciti da giudicare sono solo quelli
// dopo l'ultima volta (ogni apertura cancella e rifà quelli futuri). Al terzo ignorato di fila il tipo si spegne (mute).
function judge({ log = [], taps = [], counts = {}, now }) {
  const c = { ...(counts || {}) }, pending = [], mute = [];
  for (const x of Array.isArray(log) ? log : []) {
    if (!x || !isFinite(x.at) || !INVITES.includes(x.kind)) continue;
    if (x.at > now) { pending.push(x); continue; }
    const seen = (taps || []).some(t => t && Number(t.id) === Number(x.id) && t.at >= x.at - 60000) || now <= x.at + IGNORE_MS;
    if (seen) { c[x.kind] = 0; continue; }
    c[x.kind] = (c[x.kind] || 0) + 1;
    if (c[x.kind] >= IGNORE_MAX && !mute.includes(x.kind)) mute.push(x.kind);
  }
  return { counts: c, pending, mute };
}
// Chi apre l'app tutti i giorni: aperture (giorni di Roma) degli ultimi 3 giorni, oggi compreso.
const dayOf = ms => romeHM(ms).day;
function openDays(days, now) {
  const d = dayOf(now), list = Array.isArray(days) ? days.filter(x => typeof x === "string") : [];
  return [...new Set([...list, d])].sort().slice(-7);
}
const isDaily = (days, now) => [0, 1, 2].every(i => (days || []).includes(dayOf(now - i * DAY)));

// Programma i promemoria col plugin (null nel browser: niente). ask: chiedere il permesso se manca.
// 13/11 (Edoardo: "migliora la grafica della notifica del Pit Swipe"): icona bianca con la bandiera a scacchi, rosso
// B&T, logo grande a destra, testo intero quando si apre la notifica e in basso da dove arriva (Pit Swipe, Weekend di
// gara...). Icona e logo li mette scripts/prepare_android.py; se mancano Android usa quelli di serie.
const LOOK = { smallIcon: "ic_stat_bt", iconColor: "#FF1801", largeIcon: "bt_logo" };
const FROM = id => (id === ID.deck || id === ID.streak ? "Pit Swipe" : id === ID.half || id === ID.halfLive ? "Gara in corso" : id === ID.trial ? "B&T Premium"
  : id === ID.parc ? "FantaF1" : id === ID.back || id === ID.season ? "B&T" : "Weekend di gara");
// 22/11 (Edoardo: suoni suoi): canali Android col suono (resources/sounds, in res/raw con scripts/prepare_android.py).
// Il suono di un canale lo decide Android quando il canale nasce: per questo gli id sono nuovi.
// "bt-news": notizie in generale (push del team, giro di Pit Swipe, prova Premium) con l'avvitatore del pit stop;
// "bt-gara": inizio e metà gara (sessioni che partono, metà gara) col fruscio della F1.
const CHANNELS = [
  { id: "bt-news", name: "Novità da B&T", description: "Notizie e avvisi del team B&T", importance: 4, visibility: 1, sound: "bt_news.ogg", vibration: true },
  { id: "bt-gara", name: "Gara: inizio e metà", description: "Quando parte una sessione e a metà gara", importance: 4, visibility: 1, sound: "bt_gara.ogg", vibration: true },
];
const isGara = id => id === ID.half || id === ID.halfLive || id === ID.pole || (id >= ID.session && id < ID.session + 10);
const look = id => ({ ...LOOK, summaryText: FROM(id), channelId: isGara(id) ? "bt-gara" : "bt-news" });
// Crea i canali (una volta basta; rifarlo non cambia niente). Senza plugin (sito) non fa niente.
async function ensureChannels(plugin) {
  if (!plugin || !plugin.createChannel) return false;
  try { for (const c of CHANNELS) await plugin.createChannel(c); return true; } catch (e) { return false; }
}

async function apply(plugin, list, { ask = false } = {}) {
  if (!plugin || !plugin.schedule) return false;
  try {
    let perm = plugin.checkPermissions ? await plugin.checkPermissions() : { display: "granted" };
    if (perm.display !== "granted" && ask && plugin.requestPermissions) perm = await plugin.requestPermissions();
    if (perm.display !== "granted") return false;
    const ids = [ID.deck, ID.streak, ID.half, ID.trial, ID.pole, ID.parc, ID.back, ID.season, ...Array.from({ length: 10 }, (_, i) => ID.session + i)];
    if (plugin.cancel) await plugin.cancel({ notifications: ids.map(id => ({ id })) });
    if (!list.length) return true;
    await plugin.schedule({ notifications: list.map(x => ({ id: x.id, title: x.title, body: x.body, ...look(x.id), largeBody: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true } })) });
    return true;
  } catch (e) { return false; }
}

// Toglie l'avviso di metà gara già programmato (partenza vista, o riassunto dato dall'app aperta).
async function cancelHalf(plugin) {
  try { if (plugin && plugin.cancel) await plugin.cancel({ notifications: [{ id: ID.half }] }); return true; } catch (e) { return false; }
}

// 8/11 (Edoardo: "notifica vera nel centro notifiche"): notifica del telefono subito, coi dati veri, quando l'app è aperta o
// in sottofondo (metà gara: id 121, così non la toglie chi cancella quella programmata). Il permesso non si chiede qui:
// a metà gara nessuno lo aspetta; se manca, niente.
async function notifyNow(plugin, { id, title, body }) {
  if (!plugin || !plugin.schedule) return false;
  try {
    const perm = plugin.checkPermissions ? await plugin.checkPermissions() : { display: "granted" };
    if (perm.display !== "granted") return false;
    await plugin.schedule({ notifications: [{ id, title, body, ...look(id), largeBody: body, schedule: { at: new Date(Date.now() + 1000), allowWhileIdle: true } }] });
    return true;
  } catch (e) { return false; }
}

module.exports = { plan, apply, cancelHalf, notifyNow, look, ID, romeAt, HALF_MS, quietOf, QUIET_DEF, CHANNELS, ensureChannels,
  judge, kindOf, KIND_LABEL, openDays, isDaily, IGNORE_MAX, IGNORE_MS };
