// Contenuti condivisi (shared/<documento>) e dati personali (users/<email>.app2) della nuova app su Firebase.
// I documenti restano nel formato dell'app di oggi (B2 di docs/riferimenti/confronto-app-oggi-2.0.md), che continua a
// leggerli; le conversioni da e verso le forme della 2.0 sono in compat.js. Qui si decide cosa si legge, cosa si scrive
// e quando:
// - loadShared legge tutti i documenti insieme; se un documento non c'è vale il suo valore di serie (SHARED_DOCS);
// - saveShared rilegge i documenti, converte e scrive, oppure lancia l'errore (chi chiama avvisa "Non salvato"). Gli
//   stessi documenti li scrivono anche l'app di oggi e gli altri telefoni degli admin (revisione della Fase B, C2 e I4):
//   una modifica data come funzione si applica ai documenti appena riletti; un valore intero (la bozza di una scheda
//   del Pannello) si scrive solo se i documenti sono ancora come all'ultima lettura di questo telefono, altrimenti
//   errore "changed" (o "stale", se all'avvio non si erano potuti leggere) con il valore nuovo da rimettere sullo schermo;
// - i dati personali si salvano 800 ms dopo l'ultima modifica, tutti insieme, nel campo app2 dell'account.
const { merge: mergeGames } = require("../games/sync");
const FB = require("./firebase");
const C = require("./compat");
const H = require("../logic/holidays");
const F1 = require("../data/f1-2026");
const T = require("../logic/trophies");
const SC = require("../logic/secret-codes");   // 15/11: codici del terminale aggiunti dall'admin
const PR = require("../logic/promo");   // 21/11: codici promo da 6 cifre
const FT = require("../logic/fanta-tips");   // 19/12: consigli Fanta scritti dall'admin
const NI = require("../logic/news-i18n");   // 20/12: notizie tradotte in inglese dal server (api/news-translate.js)
const SL = require("../logic/sale");    // 25/11: sconto del Premium da Firebase

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const list = v => (Array.isArray(v) ? v.filter(isObj) : []);
const obj = v => (isObj(v) ? v : {});
// Foto di Commons scelte dall'admin (G30): { drivers, cars, logos } con solo nomi di file ("File:…").
const fileMap = v => Object.fromEntries(Object.entries(obj(v)).filter(([, f]) => typeof f === "string" && f));
const commonsOf = v => ({ drivers: fileMap(obj(v).drivers), cars: fileMap(obj(v).cars), logos: fileMap(obj(v).logos) });
const clone = v => JSON.parse(JSON.stringify(v));
const mkErr = (code, message) => Object.assign(new Error(message || code), { code });

// Notizia di benvenuto dell'app di oggi (D_NEWS di bt-app-flutter/src/App.jsx): si vede finché l'admin non salva bt-news.
const D_NEWS = [{ id: "n1", title: "Vi presentiamo l'app B&T!!", summary: "Introduzione all'app ufficiale", category: "APP", author: "Team B&T", image: "", published: true, date: "2026-09-01T10:00:00",
  content: "Benvenuti nell'app ufficiale B&T Formula1!\n\nQui troverete tutte le ultime notizie, classifiche mondiali in tempo reale, live race tracking con dati dalle gomme ai distacchi, e presto anche il Fanta F1.\n\nRestate sintonizzati per tutti gli aggiornamenti della stagione 2026!" }];

// Previsioni: nella 2.0 le risposte sono [id, testo]; Firestore non accetta array dentro array, quindi si salvano {id, label}.
const predictionsToStore = qs => list(qs).map(q => (Array.isArray(q.options) ? { ...q, options: q.options.map(o => (Array.isArray(o) ? { id: o[0], label: o[1] } : o)) } : q));
const predictionsFromStore = qs => list(qs).map(q => (Array.isArray(q.options) ? { ...q, options: q.options.map(o => (isObj(o) ? [o.id, o.label] : o)) } : q));

// FantaF1: { drivers: { id: { price, change, pts } }, teams: {…} } (documento nuovo, già nella forma della 2.0).
const fantaRows = o => Object.fromEntries(Object.entries(o).map(([id, [price, change, pts]]) => [id, { price, change, pts }]));
const FANTA_DEFAULT = { drivers: fantaRows(F1.FANTASY.drivers), teams: fantaRows(F1.FANTASY.teams) };
// 8/11: asOf = ultimo round già dentro i prezzi; da lì in poi cambiano da soli (src/logic/fanta-prices.js). Il listino
// di serie è quello di F1 Fantasy dopo il round 15. Un listino salvato dall'admin senza asOf resta com'è (a mano).
const fantaOf = d => (isObj(d) && isObj(d.drivers) && isObj(d.teams) ? { drivers: d.drivers, teams: d.teams, ...(Number.isInteger(d.asOf) ? { asOf: d.asOf } : {}) } : { ...clone(FANTA_DEFAULT), asOf: 15 });

// Classifiche della 2.0 (R02) nel formato di oggi.
const ST = F1.STANDINGS;
const ST_STORE = C.standingsToStore({
  drivers: ST.drivers.map(([id, points], i) => ({ id, position: i + 1, points })),
  teams: ST.teams.map(([id, points], i) => ({ id, position: i + 1, points })),
  guests: ST.guests,
});
const noteOf = d => (isObj(d) && typeof d.text === "string" ? d.text : "");

// Documento → valore di serie se manca, nel formato in cui sta su Firebase. bt-fanta-pilots (FantaF1 dell'app di oggi)
// non si tocca.
const SHARED_DOCS = {
  "bt-news": D_NEWS,
  "bt-races": null,                       // niente di salvato: calendario 2026 con lo stato dalla data (mergeRaces)
  "bt-piloti": ST_STORE.piloti,
  "bt-costruttori": ST_STORE.costruttori,
  "bt-standings-note": { text: ST.note },
  "bt-notifs": [],
  "bt-ig-config": { handle: "bt_formula1", followers: null, posts: null, videos: [] },
  "bt-highlights": [],
  "bt-fantatips": { races: {} },
  "bt-news-en": { items: {} },            // 20/12: notizie tradotte in inglese, le scrive solo il server (api/news-translate.js)
  "bt-silly-official": {},
  "bt-predictions": predictionsToStore(F1.HISTORY_QUESTIONS),   // solo le domande di storia h1-h4
  "bt-home-poll": null,                   // riquadro del sondaggio nascosto
  "bt-fanta-stats": { ...FANTA_DEFAULT, asOf: 15 },   // 13/11: senza asOf i prezzi automatici dell'8/11 non partivano mai col listino di serie
  "bt-driver-photos": {},
  "bt-commons-photos": { drivers: {}, cars: {}, logos: {} },   // Tappa 3 (G30): foto di Commons scelte dall'admin
  "bt-trophies": null,                    // 25/10: trofei cambiati da Firebase (niente documento: quelli di serie)
  "bt-holidays": { force: null, off: [] }, // 31/10: temi delle feste: force = tema acceso sempre, off = temi spenti
  "bt-takes": [],
  "bt-terminal-codes": [],                 // 15/11: codici del terminale aggiunti dall'admin nel Pannello
  "bt-promo": { codes: [] },               // 21/11: codici promo da 6 cifre (src/logic/promo.js)
  "bt-sconto": { on: false, offer: "", name: "", pct: 0, until: 0 },   // 25/11: sconto del Premium (src/logic/sale.js)
  "bt-flags": { pitSwipe: false },         // 7/11: funzioni accese dall'admin (Pit Swipe spento di serie)                          // 1/11: opinioni di Pit Swipe scritte dall'admin [{ id, text, on, at }]
};
// Opinioni di Pit Swipe: solo quelle con id e testo, al massimo 140 caratteri, le più nuove prima, al massimo 60.
const cleanTakes = v => (Array.isArray(v) ? v : []).filter(t => isObj(t) && typeof t.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(t.id) && typeof t.text === "string" && t.text.trim())
  .map(t => ({ id: t.id, text: t.text.trim().slice(0, 140), on: t.on !== false, at: Number(t.at) || 0 }))
  .sort((a, b) => b.at - a.at).slice(0, 60);

const mapboxTokenOk = v => (typeof v === "string" && /^pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v.trim()) && v.trim().length <= 400 ? v.trim() : null);

// 7/11: funzioni accese dall'admin; ogni valore che non è true è spento.
// 13/11: hiddenQs = domande di storia automatiche tolte dall'admin (id "auto:<gara>:h-<tipo>"), le ultime 200.
const cleanFlags = v => ({ pitSwipe: !!(isObj(v) && v.pitSwipe === true), hiddenQs: isObj(v) && Array.isArray(v.hiddenQs) ? [...new Set(v.hiddenQs.filter(x => typeof x === "string" && /^auto:[A-Za-z0-9_-]{1,12}:h-[a-z]{1,12}$/.test(x)))].slice(-200) : [],
  // 15/11 (codice 08): schermata di manutenzione per tutti tranne l'admin; c'è solo quando è accesa
  ...(isObj(v) && v.maintenance === true ? { maintenance: true } : {}) });

// Ogni contenuto dell'app (nome dello stato della 2.0) → i suoi documenti e le conversioni.
// from(documenti, ora) dà il valore per l'app; to(valore) dà i documenti da scrivere (null = documento da cancellare).
const KINDS = {
  news: { docs: ["bt-news"], from: (d, now) => C.newsFromStore(d["bt-news"], now), to: v => ({ "bt-news": C.newsToStore(v) }) },
  // { races: le 23 gare della 2.0 con lo stato salvato, extra: gare salvate fuori calendario, che restano nel documento }
  races: { docs: ["bt-races"], from: (d, now) => C.mergeRaces(F1.RACES, d["bt-races"], now), to: v => ({ "bt-races": C.racesToStore(v.races, v.extra) }) },
  standings: {
    docs: ["bt-piloti", "bt-costruttori", "bt-standings-note"],
    from: d => ({ ...C.standingsFromStore({ piloti: d["bt-piloti"], costruttori: d["bt-costruttori"] }), note: noteOf(d["bt-standings-note"]) }),
    to: st => { const s = C.standingsToStore(st); return { "bt-piloti": s.piloti, "bt-costruttori": s.costruttori, "bt-standings-note": { text: st.note || "" } }; },
  },
  // Notifiche come sono salvate: l'app le converte con l'ora dell'ultima lettura (compat.notifsFromStore). Si aggiungono
  // e si tolgono una alla volta (appendNotif, removeNotif), come oggi.
  notifs: { docs: ["bt-notifs"], from: d => list(d["bt-notifs"]) },
  ig: { docs: ["bt-ig-config"], from: d => C.igFromStore(d["bt-ig-config"]), to: v => ({ "bt-ig-config": C.igToStore(v) }) },
  highlights: { docs: ["bt-highlights"], from: d => list(d["bt-highlights"]), to: v => ({ "bt-highlights": list(v) }) },
  fantatips: { docs: ["bt-fantatips"], from: d => FT.cleanTips(d["bt-fantatips"]), to: v => ({ "bt-fantatips": FT.cleanTips(v) }) },
  // 20/12: { <id notizia>: { h, title, excerpt, body } }; lazy: si legge solo con l'app in inglese. Nessun to: non lo scrive l'app.
  newsEn: { docs: ["bt-news-en"], lazy: true, from: d => NI.cleanItems(d["bt-news-en"]) },
  silly: { docs: ["bt-silly-official"], from: d => obj(d["bt-silly-official"]), to: v => ({ "bt-silly-official": obj(v) }) },
  predictions: { docs: ["bt-predictions"], from: d => predictionsFromStore(d["bt-predictions"]), to: v => ({ "bt-predictions": predictionsToStore(v) }) },
  homePoll: { docs: ["bt-home-poll"], from: d => (isObj(d["bt-home-poll"]) && Array.isArray(d["bt-home-poll"].options) ? d["bt-home-poll"] : null), to: v => ({ "bt-home-poll": isObj(v) ? v : null }) },
  fantaStats: { docs: ["bt-fanta-stats"], from: d => fantaOf(d["bt-fanta-stats"]), to: v => ({ "bt-fanta-stats": fantaOf(v) }) },
  driverPhotos: { docs: ["bt-driver-photos"], from: d => obj(d["bt-driver-photos"]), to: v => ({ "bt-driver-photos": obj(v) }) },
  commonsPhotos: { docs: ["bt-commons-photos"], from: d => commonsOf(d["bt-commons-photos"]), to: v => ({ "bt-commons-photos": commonsOf(v) }) },
  // 25/10: { <id trofeo>: { name, how, goal, attivo } } in Firebase, { name, how, goal, off } qui solo con i campi validi (src/logic/trophies.js, cleanTrophyConfig).
  // Si cambia dalla console di Firebase (shared/bt-trophies); l'app non lo riscrive (ensureTrophyDoc lo crea se manca).
  trophies: { docs: ["bt-trophies"], from: d => T.cleanTrophyConfig(d["bt-trophies"]) },
  // 31/10: temi delle feste comandati dall'admin (src/logic/holidays.js).
  holidays: { docs: ["bt-holidays"], from: d => H.cleanConfig(d["bt-holidays"]), to: v => ({ "bt-holidays": H.cleanConfig(v) }) },
  takes: { docs: ["bt-takes"], from: d => cleanTakes(d["bt-takes"]), to: v => ({ "bt-takes": cleanTakes(v) }) },
  // 21/11: in scrittura maintenance c'è sempre (true o false). shared/ si scrive con merge: senza la chiave, spegnendo
  // il codice 08 su Firebase restava true e l'app era aperta solo su quel telefono fino al riavvio.
  // 21/11: codici promo (src/logic/promo.js). lazy: non si legge all'avvio, solo quando qualcuno scrive un codice o
  // l'admin apre la sua sezione (loadShared con kinds: ["promo"]).
  promo: { docs: ["bt-promo"], lazy: true, from: d => PR.cleanPromo(d["bt-promo"]), to: v => ({ "bt-promo": PR.cleanPromo(v) }) },
  // 25/11: sconto del Premium (offerta di Google Play da mostrare, src/logic/sale.js).
  sale: { docs: ["bt-sconto"], from: d => SL.cleanSale(d["bt-sconto"]), to: v => ({ "bt-sconto": SL.cleanSale(v) }) },
  // 5/12: chiave pubblica di Mapbox (shared/bt-mappe { token: "pk..." }, la scrive Edoardo dalla console di Firebase).
  // lazy: si legge solo quando qualcuno apre una mappa. Solo chiavi pubbliche (pk.): una segreta (sk.) non passa mai.
  mappe: { docs: ["bt-mappe"], lazy: true, from: d => ({ token: mapboxTokenOk(isObj(d["bt-mappe"]) ? d["bt-mappe"].token : null) }) },
  flags: { docs: ["bt-flags"], from: d => cleanFlags(d["bt-flags"]), to: v => ({ "bt-flags": { ...cleanFlags(v), maintenance: !!(isObj(v) && v.maintenance === true) } }) },
  // 15/11: codici del terminale aggiunti dall'admin (src/logic/secret-codes.js, cleanCustom): solo messaggi e azioni di serie.
  termCodes: { docs: ["bt-terminal-codes"], from: d => SC.cleanCustom(list(d["bt-terminal-codes"])), to: v => ({ "bt-terminal-codes": SC.cleanCustom(v) }) },
};
const eagerKinds = () => Object.keys(KINDS).filter(k => !KINDS[k].lazy);

// Dati personali dell'account (users/<email>.app2): ognuno vede e modifica solo i suoi.
// Tappa 3: colori dell'app (theme), suoni e vibrazioni (sounds, haptics), casco (helmet), notizie nascoste (hidden).
// 24/10: Premium dell'anteprima (premium = { sub, trial }): prima restava solo in memoria e chiudendo l'app spariva.
const USER_KEYS = ["saved", "favTeam", "favDriver", "notifPrefs", "votes", "squad", "squadBase", "freeTransfers", "predAnswers", "sillyPreds", "stratPreds", "pitBest", "wxGuess", "ratings", "dotd", "notifSeenAt",
  "theme", "sounds", "haptics", "helmet", "hidden", "trophies", "premium", "squadLog", "leagues", "holidays", "swipe", "autoLeagues", "promo", "pubHide", "look", "lang", "lvl", "games"];   // 2/1/2027: games = minigiochi del Garage (src/games/sync.js)   // 27/12: lang = lingua dell'app ("auto", "it", "en")
   // 22/11: look = icona e avvio   // 1/11: Pit Swipe (gusti, mazzo, serie, missioni, easter egg)   // 31/10: temi delle feste   // 31/10: FantaF1 vero
const USER_SAVE_MS = 800;
const pickUser = v => { const out = {}; if (isObj(v)) USER_KEYS.forEach(k => { if (v[k] !== undefined) out[k] = v[k]; }); return out; };
// 13/12 (QA 19): lo stesso account su due telefoni. Ogni chiave si salva intera, quindi vince l'ultimo che salva e quello
// che l'altro telefono aveva aggiunto si perdeva. Per le mappe di cose vinte da cui l'utente non toglie mai niente, il
// salvataggio rilegge la chiave su Firebase in una transazione e aggiunge le voci che qui mancano. Solo i trofei vinti
// ({ id: data in ms }): le altre chiavi sono impostazioni, scelte che si cambiano, liste da cui si toglie, oppure
// (swipe, promo) oggetti con dentro anche contatori e date che un'unione renderebbe sbagliati.
// 2/1/2027: anche i minigiochi si uniscono, con la loro regola (src/games/sync.js: risultati, statistiche per telefono, tolti).
const GROW_KEYS = ["trophies", "games"];
const growMerge = (mine, remote, key) => (key === "games" ? mergeGames(mine, remote) : isObj(mine) && isObj(remote) ? { ...remote, ...mine } : mine);   // le voci di qui restano come sono
// 13/11 (accesso lento): i dati personali stanno nel profilo (users/<email>.app2) che l'accesso ha appena letto: l'app li
// prende da lì invece di rileggere lo stesso documento. In copia: cambiarli non tocca il profilo.
const userDataOf = app2 => pickUser(isObj(app2) ? clone(app2) : null);

// 14/11 (avvio lento): copia sul telefono dei documenti condivisi letti da Firebase. A ogni avvio l'app aspettava
// Firebase prima di togliere lo splash (18 documenti, fino a 15 secondi con la rete lenta); ora dal secondo avvio parte
// dalla copia e Firebase la aggiorna appena risponde. Si tiene il documento com'è su Firebase ({ v: documento }, null =
// su Firebase non c'è), così all'avvio passa dagli stessi controlli di una lettura vera (KINDS[...].from). Un documento
// più grande di SHARED_CACHE_DOC_MAX caratteri (foto) non si copia; in tutto al massimo SHARED_CACHE_TOTAL_MAX.
const SHARED_CACHE_KEY = d => "bt-sc:" + d, SHARED_CACHE_SIZES = "bt-sc-sizes";
const SHARED_CACHE_DOC_MAX = 200000, SHARED_CACHE_TOTAL_MAX = 1200000;

function createAppData({ fb = FB } = {}) {
  const store = fb.local && fb.local.putRaw ? fb.local : null;   // senza telefono (prove con un Firebase su misura): niente copia
  const cacheSizes = () => { const v = store ? store.get(SHARED_CACHE_SIZES) : null; return isObj(v) ? v : {}; };
  const cachePut = (doc, raw) => {
    if (!store) return;
    const sizes = cacheSizes(), text = JSON.stringify({ v: raw == null ? null : raw });
    const others = Object.keys(sizes).reduce((n, k) => n + (k === doc ? 0 : Number(sizes[k]) || 0), 0);
    const fits = text.length <= SHARED_CACHE_DOC_MAX && others + text.length <= SHARED_CACHE_TOTAL_MAX;
    if (fits && store.getRaw(SHARED_CACHE_KEY(doc)) === text) return;          // uguale a prima: niente da scrivere
    if (fits && store.putRaw(SHARED_CACHE_KEY(doc), text)) sizes[doc] = text.length;
    else { store.del(SHARED_CACHE_KEY(doc)); delete sizes[doc]; }
    store.set(SHARED_CACHE_SIZES, sizes);
  };
  // Copia di un documento: { v } se c'è ed è leggibile, undefined se manca o è rovinata.
  const cacheGet = doc => {
    if (!store) return undefined;
    try { const o = JSON.parse(store.getRaw(SHARED_CACHE_KEY(doc)) || "null"); return isObj(o) && "v" in o ? o : undefined; } catch (e) { return undefined; }
  };
  // Ultima versione di ogni documento letta da Firebase (o scritta) da questo telefono: null = il documento non c'è.
  // Un documento che non c'è in base non si è mai potuto leggere.
  const base = new Map();
  const pending = new Map();        // email → { patch, timer, waiters }
  const writing = new Map();        // email → scrittura dei dati personali già partita
  const inflight = new Map();       // 13/12: email → [chiavi di ogni scrittura partita e non ancora finita]
  const frozen = new Set();         // 12/12: account in eliminazione (freezeUserData): niente salvataggi
  const docsOf = kinds => [...new Set(kinds.flatMap(k => KINDS[k].docs))];
  const isFresh = kind => KINDS[kind].docs.every(d => base.has(d));
  // Valore per l'app dai documenti com'erano su Firebase (null = manca: vale quello di serie).
  const valueOf = (kind, raw, now) => {
    const data = {};
    KINDS[kind].docs.forEach(d => { data[d] = clone(raw[d] == null ? SHARED_DOCS[d] : raw[d]); });
    return KINDS[kind].from(data, now);
  };

  // Legge i documenti dei contenuti richiesti (tutti, se non si dice). values: un valore per ogni contenuto (quello di
  // serie se il documento manca o non si è potuto leggere); fresh: i contenuti letti davvero; offline: qualcosa non si
  // è potuto leggere.
  async function loadShared(now = Date.now(), { kinds = eagerKinds() } = {}) {
    const docs = docsOf(kinds), raw = {}, ok = new Set();
    await Promise.all(docs.map(async k => {
      try {
        const v = await fb.sgStrict(k);
        raw[k] = v == null ? null : v;
        ok.add(k); base.set(k, clone(raw[k]));
      } catch (e) { raw[k] = null; }
    }));
    ok.forEach(k => cachePut(k, raw[k]));   // 14/11: quello che si è letto davvero si mette da parte per l'avvio dopo
    const values = {};
    kinds.forEach(kind => { values[kind] = valueOf(kind, raw, now); });
    return { values, offline: ok.size < docs.length, fresh: kinds.filter(k => KINDS[k].docs.every(d => ok.has(d))) };
  }
  // 14/11: i contenuti dell'ultima volta, dalla copia sul telefono (senza Firebase). values: solo i contenuti che hanno
  // la copia di tutti i loro documenti; kinds: quali; complete: ci sono tutti (l'app può aprirsi senza aspettare).
  // 21/11: i contenuti lazy (codici promo) non contano: non si leggono all'avvio.
  function sharedCached(now = Date.now()) {
    const values = {}, kinds = [], eager = eagerKinds();
    eager.forEach(kind => {
      const raw = {};
      for (const d of KINDS[kind].docs) { const c = cacheGet(d); if (!c) return; raw[d] = c.v; }
      try { values[kind] = valueOf(kind, raw, now); kinds.push(kind); } catch (e) { delete values[kind]; }
    });
    return { values, kinds, complete: kinds.length === eager.length };
  }
  const staleKinds = () => eagerKinds().filter(k => !isFresh(k));

  // Converte e scrive un contenuto; restituisce il valore per l'app come si rilegge da quello che si è scritto.
  // update: funzione (valore riletto → valore da scrivere) oppure il valore intero da scrivere (vedi in cima).
  async function saveShared(kind, update, now = Date.now()) {
    const K = KINDS[kind];
    if (!K || !K.to) throw mkErr("unknown", "contenuto senza salvataggio: " + kind);
    const latestRaw = {};
    for (const d of K.docs) { const v = await fb.sgStrict(d); latestRaw[d] = v == null ? null : v; }   // senza rete: errore, niente scritto
    const latest = valueOf(kind, latestRaw, now);
    let next;
    if (typeof update === "function") next = update(latest);
    else {
      const known = isFresh(kind);
      const same = known && JSON.stringify(valueOf(kind, Object.fromEntries(K.docs.map(d => [d, base.get(d)])), now)) === JSON.stringify(latest);
      if (!same) {
        K.docs.forEach(d => base.set(d, clone(latestRaw[d])));   // d'ora in poi lo schermo mostra questi
        throw Object.assign(mkErr(known ? "changed" : "stale", "documento cambiato o mai letto: " + kind), { value: latest });
      }
      next = update;
    }
    const out = clone(K.to(next));   // come lo scrive ss: senza undefined, NaN → null
    for (const [doc, v] of Object.entries(out)) {
      if (v == null) await fb.sd(doc, true); else await fb.ss(doc, v);
      base.set(doc, v == null ? null : clone(v));
    }
    return valueOf(kind, out, now);
  }

  // Notifiche dell'admin (shared/bt-notifs): una alla volta senza riscrivere le altre, come oggi. Un invio andato in tempo
  // scaduto può arrivare lo stesso più tardi: riprovando con lo stesso titolo e testo si rimanda la stessa notifica
  // (stesso id e data), che arrayUnion non aggiunge due volte (revisione della Fase B, minore 2).
  let failedNotif = null;
  async function appendNotif({ title, body } = {}, now = Date.now()) {
    const fresh = C.notifToStore({ title, body }, now);
    const n = failedNotif && failedNotif.title === fresh.title && failedNotif.text === fresh.text ? failedNotif : fresh;
    try { await fb.sharedAppend("bt-notifs", n); } catch (e) { failedNotif = n; throw e; }
    failedNotif = null;
    return n;
  }
  const removeNotif = id => fb.sharedRemoveWhere("bt-notifs", x => x && String(x.id) === String(id));

  // Rilevatore di bluff: le radio "gomme" che l'admin segna, un documento per sessione di OpenF1
  // (shared/bt-bluff-<sessione>) = [{ code, date, lap, text, by }]. Si aggiungono e si tolgono una alla volta, senza
  // riscrivere le altre (come le notifiche); la stessa radio segnata due volte resta una.
  const bluffDoc = sessionKey => "bt-bluff-" + String(sessionKey).replace(/[^0-9A-Za-z_-]/g, "");
  const loadBluff = async sessionKey => list(await fb.sgStrict(bluffDoc(sessionKey)));
  const tagBluff = (sessionKey, { code, date, lap, text = "", by = "" } = {}) =>
    fb.sharedAppend(bluffDoc(sessionKey), { code: String(code), date: String(date), lap: Number(lap) || null, text: String(text || ""), by: String(by || "") });
  const untagBluff = (sessionKey, code, date) => fb.sharedRemoveWhere(bluffDoc(sessionKey), x => x && x.code === code && x.date === date);

  // Trofei da Firebase (25/10): se shared/bt-trophies non c'è, lo scrive con i valori di serie (lo chiama l'app di un
  // admin), così nella console ci sono già tutti i trofei da cambiare. Se c'è non lo tocca. → true se l'ha scritto.
  async function ensureTrophyDoc() {
    const cur = await fb.sgStrict("bt-trophies");
    // 29/10: il Pit crew passa da 2,30 a 2,35 secondi; un documento rimasto coi 2,30 di serie si aggiorna (se l'admin
    // l'ha cambiato a mano, resta il suo).
    const old = cur && cur.pitcrew;
    if (old && old.goal === 2.3 && old.how === "Pit Stop Challenge in 2,30 secondi o meno") {
      const pitcrew = { ...old, goal: 2.35, how: "Pit Stop Challenge in 2,35 secondi o meno" };
      await fb.ss("bt-trophies", { ...cur, pitcrew });
      base.set("bt-trophies", { ...cur, pitcrew });
      return true;
    }
    if (cur != null) return false;
    await fb.ss("bt-trophies", T.trophyConfigDefaults());
    base.set("bt-trophies", T.trophyConfigDefaults());
    return true;
  }

  async function loadUserData(email) {
    const u = await fb.dbGet("users", email);
    return pickUser(u && u.app2);
  }
  // Unisce la modifica a quelle in attesa e salva tutto delay ms dopo l'ultima. La promessa si risolve quando è salvato;
  // se il salvataggio non riesce rifiuta, e la modifica resta in attesa per il prossimo tentativo.
  function saveUserData(email, patch, delay = USER_SAVE_MS) {
    if (frozen.has(email)) return Promise.reject(mkErr("frozen"));
    const p = pending.get(email) || { patch: {}, timer: null, waiters: [] };
    Object.assign(p.patch, pickUser(patch));
    pending.set(email, p);
    clearTimeout(p.timer);
    return new Promise((res, rej) => { p.waiters.push({ res, rej }); p.timer = setTimeout(() => { writeUser(email); }, delay); });
  }
  async function writeUser(email) {
    const p = pending.get(email);
    if (!p) return;
    pending.delete(email); clearTimeout(p.timer);
    if (frozen.has(email)) { p.waiters.forEach(w => w.rej(mkErr("frozen"))); return; }
    const keys = Object.keys(p.patch), flying = inflight.get(email) || [];
    flying.push(keys); inflight.set(email, flying);
    // Scrittura finita: le chiavi non sono più in volo (prima di avvisare chi aspetta; se non è riuscita sono già
    // tornate in attesa).
    const landed = () => {
      flying.splice(flying.indexOf(keys), 1);
      if (!flying.length && inflight.get(email) === flying) inflight.delete(email);
    };
    const job = (async () => {
      try {
        // 14/11: ogni chiave dei dati personali si scrive intera (mergeFields), così quello che si toglie sparisce davvero.
        const plain = keys.every(k => /^[A-Za-z_][A-Za-z0-9_]*$/.test(k));
        // 13/12 (QA 19): le chiavi che crescono soltanto (GROW_KEYS) si uniscono a quelle su Firebase in una transazione.
        const grow = plain ? keys.filter(k => GROW_KEYS.includes(k)) : [], rest = keys.filter(k => !grow.includes(k));
        const writes = [];
        if (rest.length || !grow.length) {
          const data = { app2: Object.fromEntries(rest.map(k => [k, p.patch[k]])) };
          writes.push(fb.dbSet("users", email, data, plain && rest.length ? { fields: rest.map(k => "app2." + k) } : {}));
        }
        if (grow.length) writes.push(fb.dbTransact("users", email, cur => {
          if (frozen.has(email)) return null;   // account in eliminazione: non si scrive niente
          const now = isObj(cur) && isObj(cur.app2) ? cur.app2 : {};
          return { data: { app2: Object.fromEntries(grow.map(k => [k, growMerge(p.patch[k], now[k], k)])) }, fields: grow.map(k => "app2." + k) };
        }));
        const bad = (await Promise.allSettled(writes)).find(r => r.status === "rejected");
        if (bad) throw bad.reason;
        landed();
        p.waiters.forEach(w => w.res());
      } catch (e) {
        const cur = pending.get(email);   // modifiche arrivate intanto: le più nuove valgono di più
        if (cur) cur.patch = { ...p.patch, ...cur.patch };
        else if (!frozen.has(email)) pending.set(email, { patch: p.patch, timer: null, waiters: [] });
        landed();
        p.waiters.forEach(w => w.rej(e));
      }
    })();
    writing.set(email, job);
    try { await job; } finally { if (writing.get(email) === job) writing.delete(email); }
  }
  // 13/12 (QA 19): chiavi dei dati personali che questo telefono deve ancora salvare (in attesa o in scrittura).
  const pendingKeys = email => {
    const p = pending.get(email);
    return [...new Set([...(p ? Object.keys(p.patch) : []), ...(inflight.get(email) || []).flat()])];
  };
  // Rilettura al ritorno nell'app (lo stesso account su un altro telefono): i dati personali come sono adesso su
  // Firebase, senza le chiavi che questo telefono deve ancora salvare, che tengono il valore di qui.
  async function reloadUserData(email) {
    const data = await loadUserData(email);
    pendingKeys(email).forEach(k => { delete data[k]; });
    return data;
  }
  // Salva subito quello che è in attesa (per esempio prima di uscire dall'account).
  const flushUserData = () => Promise.all([...pending.keys()].map(writeUser));
  // 12/12 (revisione del Job 18): account in eliminazione. Da qui i salvataggi dei dati personali di questa email (anche
  // quelli del timer della rete, di flushUserData e durante una nuova conferma dell'accesso) si buttano finché
  // unfreezeUserData non lo toglie: con la scrittura "merge" ricreerebbero users/<email> mentre si cancella. Butta quelli
  // in attesa e aspetta quello già partito, se c'è.
  async function freezeUserData(email) {
    frozen.add(email);
    cancelUserData(email);
    const job = writing.get(email);
    if (job) await job;
  }
  // Toglie il blocco di un'email (eliminazione non riuscita), o di tutte senza email (account chiuso: resetUser in App.jsx).
  const unfreezeUserData = email => { if (email) frozen.delete(email); else frozen.clear(); };
  // Butta le modifiche in attesa di un account (per esempio quando lo si elimina: non devono ricrearlo).
  function cancelUserData(email) {
    const p = pending.get(email);
    if (!p) return;
    clearTimeout(p.timer); pending.delete(email);
    p.waiters.forEach(w => w.rej(mkErr("cancelled")));
  }
  // Toglie dall'account tutti i dati personali dell'app (app2 vuoto; il resto del profilo resta).
  async function clearUserData(email) {
    cancelUserData(email);
    await fb.dbSet("users", email, { app2: {} });
  }

  return { loadShared, sharedCached, staleKinds, saveShared, ensureTrophyDoc, appendNotif, removeNotif, loadBluff, tagBluff, untagBluff, loadUserData, reloadUserData, pendingKeys, saveUserData, flushUserData, cancelUserData, clearUserData, freezeUserData, unfreezeUserData };
}

// I valori di serie di tutti i contenuti, già convertiti per l'app: quelli che si vedono finché Firebase non risponde.
function sharedDefaults(now = Date.now()) {
  const data = clone(SHARED_DOCS), values = {};
  eagerKinds().forEach(kind => { values[kind] = KINDS[kind].from(data, now); });   // 21/11: senza i lazy, come loadShared
  return values;
}

module.exports = { D_NEWS, SHARED_DOCS, KINDS, USER_KEYS, GROW_KEYS, USER_SAVE_MS, SHARED_CACHE_DOC_MAX, sharedDefaults, userDataOf, createAppData, ...createAppData() };
