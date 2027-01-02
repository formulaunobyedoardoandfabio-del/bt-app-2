// Wikipedia in italiano per le domande "chi / che cos'è ..." di Enzo (19/12): gratis, senza chiave, con la fonte. Si cerca
// il soggetto su it.wikipedia.org (ricerca delle pagine → riassunto) e si prendono le prime frasi INTERE del riassunto,
// senza cambiare una parola (licenza CC BY-SA: l'app mostra sempre "Fonte: Wikipedia (CC BY-SA)" col link alla pagina).
// lookup(domanda) → { title, text, url } oppure null (mai errori). Risposte in cache sul telefono 7 giorni (max 100).
// Dal browser: Wikipedia lascia chiamare le sue API REST da qualsiasi sito (CORS) e chiede un Api-User-Agent con un contatto.
// Prove: test/unit/wiki.test.js (con fetch finto).
const Sub = require("../logic/enzo-subject");

const SEARCH = "https://it.wikipedia.org/w/rest.php/v1/search/page";
const SUMMARY = "https://it.wikipedia.org/api/rest_v1/page/summary/";
const UA = "Sector4App (bt.formula1@gmail.com)";
const TIMEOUT_MS = 6000, TTL_MS = 7 * 24 * 3600 * 1000, MAX_ENTRIES = 100, MAX_CHARS = 450, MAX_SENTENCES = 3;
const CACHE_KEY = "bt-wiki-cache";
const MOTOR = /pilota|automobilismo|automobilistic|formula 1|formula uno|\bf1\b|circuito|autodromo|scuderia|motore|costruttor|gran premio|motorsport|motociclismo|casa automobil/i;
const MOTOR_Q = /\b(pilota|f1|formula|gp|gran premio|scuderia|circuito|autodromo|gomme|motore|box|pole|ferrari|mercedes|mclaren|red bull|williams|alpine|haas|audi|cadillac|aston martin|drs|ers|kers)\b/i;

const tags = s => String(s || "").replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

// Divide in frasi INTERE: un punto, ! o ? seguito da spazio e da una maiuscola, tranne dopo sigle e abbreviazioni.
const ABBR = /(?:^|[\s(])(?:[A-ZÀ-Þ]|sig|sigg|ing|dott|prof|ecc|n|nn|cfr|es|pag|sec|a\.C|d\.C|S\.p\.A|s\.p\.a|S\.r\.l|vs|ca|c\.a|tel|art|fig|vol|ed)\.$/;
function sentences(text) {
  const s = String(text || "").replace(/\s+/g, " ").trim(), out = [];
  let from = 0;
  for (let i = 0; i < s.length; i++) {
    if (!/[.!?]/.test(s[i])) continue;
    let j = i;
    while (j + 1 < s.length && /[.!?]/.test(s[j + 1])) j++;
    const next = s.slice(j + 1);
    if (!/^\s+[A-ZÀ-Þ0-9«“"'(]/.test(next)) { i = j; continue; }
    if (s[j] === "." && ABBR.test(s.slice(0, j + 1))) { i = j; continue; }
    out.push(s.slice(from, j + 1).trim()); from = j + 1; i = j;
  }
  const rest = s.slice(from).trim();
  if (rest) out.push(rest);
  return out;
}
// Le prime 1-3 frasi intere, al massimo ~450 caratteri; la prima c'è sempre (se è troppo lunga: nessuna risposta).
function cut(text) {
  const list = sentences(text);
  if (!list.length || list[0].length > 700) return "";
  let out = list[0];
  for (let k = 1; k < list.length && k < MAX_SENTENCES; k++) { if ((out + " " + list[k]).length > MAX_CHARS) break; out += " " + list[k]; }
  return out;
}

// Ultima possibilità per una domanda libera (l'AI non ha risposto): se è corta, si cerca com'è, senza le parole interrogative.
function fallbackSubject(question) {
  const s = String(question || "").replace(/[?!.,;:"«»“”]/g, " ").replace(/\s+/g, " ").trim().replace(/^(?:e|ma|allora|senti|scusa|dimmi)\s+/i, "");
  const words = s.split(" ").filter(Boolean);
  if (!words.length || words.length > 5 || s.length < 3 || /^(quando|dove|come|perche|perché|quanto|quanti|quale|quali|chi|cosa|che|si|posso|puoi|mi|ho)\b/i.test(s)) return null;
  return s.replace(/^(?:(?:il|lo|la|i|gli|le|un|uno|una)\s+|l['’]\s*)/i, "").trim() || null;
}

function createWiki({ fetchImpl = (...a) => fetch(...a), now = () => Date.now(), store = null, timeoutMs = TIMEOUT_MS } = {}) {
  async function getJson(url) {
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    let timer;
    try {
      const r = await Promise.race([
        fetchImpl(url, { method: "GET", headers: { "Api-User-Agent": UA, Accept: "application/json" }, ...(ctl ? { signal: ctl.signal } : {}) }).then(x => (x && x.ok !== false ? x.json() : null)),
        new Promise((_, rej) => { timer = setTimeout(() => { if (ctl) { try { ctl.abort(); } catch (e) {} } rej(new Error("timeout")); }, timeoutMs); }),
      ]);
      return r || null;
    } catch (e) { return null; } finally { clearTimeout(timer); }
  }
  const readCache = () => { try { const v = store && store.get(CACHE_KEY); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  function writeCache(key, value) {
    if (!store) return;
    try {
      const c = readCache(), t = now();
      c[key] = { t, v: value };
      const keys = Object.keys(c).filter(k => c[k] && typeof c[k].t === "number" && t - c[k].t < TTL_MS).sort((a, b) => c[b].t - c[a].t).slice(0, MAX_ENTRIES);
      const keep = {};
      for (const k of keys) keep[k] = c[k];
      store.set(CACHE_KEY, keep);
    } catch (e) {}
  }
  const nameWords = s => Sub.norm(s).split(" ").filter(w => w.length >= 4);
  // la pagina deve nominare almeno una parola del soggetto (la ricerca di Wikipedia a volte risponde con altro)
  const related = (subject, title) => { const t = nameWords(title), w = nameWords(subject); return !w.length || w.some(x => t.some(y => y.startsWith(x.slice(0, 4)) || x.startsWith(y.slice(0, 4)))); };

  async function lookup(question) {
    try {
      const subject = Sub.subjectOf(question) || fallbackSubject(question);
      if (!subject) return null;
      const key = Sub.norm(subject), hit = readCache()[key];
      if (hit && typeof hit.t === "number" && now() - hit.t < TTL_MS && hit.v && hit.v.text) return hit.v;
      const found = await getJson(SEARCH + "?q=" + encodeURIComponent(subject) + "&limit=5");
      const pages = found && Array.isArray(found.pages) ? found.pages.filter(p => p && p.title) : [];
      if (!pages.length) return null;
      const info = p => p.title + " " + tags(p.description) + " " + tags(p.excerpt);
      const motor = pages.filter(p => MOTOR.test(info(p)));
      // prima una pagina di motori; senza ambiguità (la domanda non parla di motori) anche la prima in assoluto
      const order = [...motor, ...(MOTOR_Q.test(String(question)) && !motor.length ? [] : pages.filter(p => !motor.includes(p)))];
      for (const p of order.slice(0, 3)) {
        if (!related(subject, p.title)) continue;
        if (/disambiguazione/i.test(tags(p.description))) continue;
        const sum = await getJson(SUMMARY + encodeURIComponent(String(p.key || p.title).replace(/ /g, "_")));
        if (!sum || sum.type === "disambiguation" || /disambiguazione/i.test(String(sum.description || ""))) continue;
        const text = cut(sum.extract);
        const cu = sum.content_urls || {}, url = (cu.mobile && cu.mobile.page) || (cu.desktop && cu.desktop.page) || "";
        if (!text || !/^https:\/\/it\.(m\.)?wikipedia\.org\//.test(url)) continue;
        const out = { title: String(sum.title || p.title), text, url };
        writeCache(key, out);
        return out;
      }
      return null;
    } catch (e) { return null; }
  }
  return { lookup };
}

module.exports = { createWiki, sentences, cut, UA, SEARCH, SUMMARY };
