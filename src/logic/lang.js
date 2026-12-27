// Lingua dell'app (20/12, Edoardo: "traduci inizialmente in auto per le Notizie e per la schermata Login SignUp").
// La scelta segue l'account e si cambia da Profilo → Profilo (27/12).
// Per ora in inglese ci sono solo Login/Registrazione, la pagina dell'articolo e le Notizie (testi in src/logic/i18n-en.js,
// articoli in src/logic/news-i18n.js); il resto dell'app resta in italiano. Solo "it" e "en".
// Scelta (pref): "auto" = la lingua del telefono; "it" o "en" = la scelta fatta col tasto IT/EN del Login (resta salvata).
// Automatica: basta una lingua italiana nell'elenco del telefono per avere l'italiano (l'app è fatta per i tifosi
// italiani); senza elenco o senza italiano → inglese solo se c'è un'altra lingua, altrimenti italiano.
const EN = require("./i18n-en");

const KEY = "bt-lang-pref";
const PREFS = ["auto", "it", "en"];

// pref: "auto" | "it" | "en"; tags: le lingue del telefono nell'ordine (navigator.languages).
function resolve(pref, tags) {
  if (pref === "it" || pref === "en") return pref;
  const list = (Array.isArray(tags) ? tags : []).map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
  if (!list.length) return "it";
  return list.some(t => t.split(/[-_]/)[0] === "it") ? "it" : "en";
}

// Riempie i segnaposto {nome}; quelli senza valore restano com'erano.
function fill(text, vars) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? String(vars[k]) : m));
}

const phoneStorage = () => { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { return null; } };
const phoneTags = () => {
  try {
    if (typeof navigator === "undefined") return [];
    return Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : (navigator.language ? [navigator.language] : []);
  } catch (e) { return []; }
};

function createLang({ storage = phoneStorage(), tags = phoneTags, dict = EN } = {}) {
  const subs = new Set(), prefSubs = new Set();   // prefSubs: chi salva la scelta (anche "auto" → "it", lingua uguale)
  const tell = set => set.forEach(fn => { try { fn(cur); } catch (e) { /* un ascoltatore non ferma gli altri */ } });
  const readPref = () => { try { const v = storage ? storage.getItem(KEY) : null; return PREFS.includes(v) ? v : "auto"; } catch (e) { return "auto"; } };
  let pref = readPref();
  let cur = resolve(pref, tags());
  let picked = false;   // 27/12: lingua scelta col tasto del Login: al prossimo accesso vince su quella dell'account
  const api = {
    get: () => cur,
    pref: () => pref,
    // Cambia la scelta: la lingua nuova arriva a chi ascolta (subscribe).
    // pick = scelta fatta nel Login: vale anche per l'account in cui si sta entrando (vedi adopt).
    set(p, { pick = false } = {}) {
      if (!PREFS.includes(p)) return cur;
      if (pick) picked = true;
      const was = pref;
      pref = p;
      try { if (storage) { if (p === "auto") storage.removeItem(KEY); else storage.setItem(KEY, p); } } catch (e) { /* senza memoria: vale finché l'app è aperta */ }
      const next = resolve(pref, tags());
      if (next !== cur) { cur = next; tell(subs); }
      if (was !== pref) tell(prefSubs);
      return cur;
    },
    // 27/12 (Edoardo: "se una persona usa la login inglese tutta l'app sarà in inglese per lui"): la lingua salvata
    // nell'account (users/<email>.app2.lang). Se ne ha appena scelta un'altra nel Login vince quella, che poi si salva.
    adopt(p) { if (picked) { picked = false; return cur; } return api.set(PREFS.includes(p) ? p : "auto"); },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    subscribePref(fn) { prefSubs.add(fn); return () => prefSubs.delete(fn); },
    // Testo per chiave: in italiano quello scritto nel codice, in inglese quello di i18n-en.js (se manca, l'italiano).
    t: (key, it, vars) => fill(cur === "en" && dict.STR[key] != null ? dict.STR[key] : it, vars),
    // Sempre in italiano (per le schermate non ancora tradotte che usano le stesse parti): solo i segnaposto.
    ti: (key, it, vars) => fill(it, vars),
    // Testo italiano intero → inglese (i motivi sopra il Login); senza versione inglese resta com'è.
    tx: it => (cur === "en" && dict.TEXT[it] != null ? dict.TEXT[it] : it),
    cat: c => (cur === "en" && dict.CATS[String(c || "").toUpperCase()] ? dict.CATS[String(c).toUpperCase()] : c),
    months: names => (cur === "en" ? dict.MONTHS : names),
    week: letters => (cur === "en" ? dict.WEEK : letters),
  };
  return api;
}

const Lang = createLang();
module.exports = Lang;
Object.assign(module.exports, { createLang, resolve, fill, KEY, PREFS });
