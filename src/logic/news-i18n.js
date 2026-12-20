// Notizie in inglese (20/12, Edoardo: "traduci inizialmente in auto per le Notizie"). Le notizie le scrive l'admin in
// italiano (shared/bt-news). Chi usa l'app in inglese le legge tradotte: le traduce il server (api/news-translate.js) una
// volta sola e le mette in shared/bt-news-en: { items: { <id>: { h, title, excerpt, body } }, at }. h = impronta del testo
// italiano da cui sono nate: se l'admin cambia la notizia l'impronta non torna e la traduzione vecchia non si vede più
// (si rifà). Questo modulo lo usano sia l'app sia il server: impronta, scelta delle notizie da tradurre, richiesta
// all'AI e controllo della risposta (niente testo vuoto, tagliato o rimasto italiano).
const MAX_ITEMS = 40;      // le notizie più nuove: oltre non si traduce
const MAX_SRC = 8000;      // caratteri di una notizia (titolo + riassunto + testo): oltre resta in italiano
const MAX_TITLE = 300, MAX_EXCERPT = 1000, MAX_BODY = 20000;
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;

const str = v => (typeof v === "string" ? v : "");
// Il testo italiano di una notizia, sia nel formato dell'app (excerpt, body) sia in quello salvato (summary, content).
function srcOf(a) {
  const x = a && typeof a === "object" ? a : {};
  return { title: str(x.title).trim(), excerpt: str(x.excerpt != null ? x.excerpt : x.summary).trim(), body: str(x.body != null ? x.body : x.content).trim() };
}
// Impronta (FNV-1a a 32 bit) del testo italiano: stessa sul telefono e sul server.
function hashOf(a) {
  const s = srcOf(a), text = JSON.stringify([s.title, s.excerpt, s.body]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

// Il documento letto da Firebase → solo le traduzioni valide: { <id>: { h, title, excerpt, body } }.
function cleanItems(doc) {
  const raw = doc && typeof doc === "object" && doc.items && typeof doc.items === "object" && !Array.isArray(doc.items) ? doc.items : {};
  const out = {};
  for (const [id, x] of Object.entries(raw)) {
    if (!ID_RE.test(id) || !x || typeof x !== "object") continue;
    if (typeof x.title !== "string" || typeof x.excerpt !== "string" || typeof x.body !== "string") continue;   // un campo che non è testo: traduzione rotta
    const { title, excerpt, body } = x;
    if (!/^[0-9a-f]{8}$/.test(str(x.h)) || !title || title.length > MAX_TITLE || excerpt.length > MAX_EXCERPT || body.length > MAX_BODY) continue;
    out[id] = { h: x.h, title, excerpt, body };
  }
  return out;
}

const dateOf = a => { const t = Date.parse(a && a.date); return Number.isFinite(t) ? t : 0; };
// Le notizie da avere in inglese: pubblicate, le più nuove (al massimo MAX_ITEMS), con un testo non troppo lungo.
function candidates(articles) {
  return (Array.isArray(articles) ? articles : [])
    .filter(a => a && typeof a === "object" && a.published !== false && ID_RE.test(String(a.id)) && srcOf(a).title)
    .sort((x, y) => dateOf(y) - dateOf(x))
    .slice(0, MAX_ITEMS)
    .filter(a => { const s = srcOf(a); return (s.title + s.excerpt + s.body).length <= MAX_SRC; });
}
// Quelle che non hanno ancora una traduzione buona (nessuna, o fatta da un testo italiano diverso).
function missing(articles, items) {
  const have = items && typeof items === "object" ? items : {};
  return candidates(articles).filter(a => { const it = have[String(a.id)]; return !it || it.h !== hashOf(a); });
}

// Le notizie come le vede chi usa l'app in inglese: il tempo ("2 h ago") per tutte, titolo, riassunto e testo dove c'è una
// traduzione che corrisponde al testo italiano di adesso. relTime(iso, now) → "2 h ago" (da src/services/compat.js).
function apply(articles, items, { now = Date.now(), relTime = null } = {}) {
  const have = items && typeof items === "object" ? items : {};
  return (Array.isArray(articles) ? articles : []).map(a => {
    if (!a || typeof a !== "object") return a;
    const time = relTime ? relTime(a.date, now) : a.time;
    const it = have[String(a.id)];
    if (!it || it.h !== hashOf(a)) return time === a.time ? a : { ...a, time };
    return { ...a, time, title: it.title, excerpt: it.excerpt, body: it.body, tr: "en" };
  });
}

// ── Richiesta all'AI e controllo della risposta (solo sul server) ──
const SYSTEM = [
  "You translate Formula 1 news from Italian into natural, fluent English for fans.",
  "Keep exactly as written: names of drivers, teams, circuits and people, the names \"B&T\", \"Sector 4\", \"FantaF1\", \"Fanta\", hashtags (#word), web addresses, numbers, and every line break (an empty line separates paragraphs; numbered lines such as \"1. Name (Team)\" stay on their own lines).",
  "Use the usual English Formula 1 words (pole position, Sprint, pit stop, Grand Prix, podium, fastest lap).",
  "Do not add, explain or remove anything. Do not write any comment.",
  "The user message has three blocks, each starting with a line ###TITLE, ###SUMMARY or ###BODY. Reply with the same three blocks in the same order, translated, and nothing else.",
].join(" ");

function buildMessages(a) {
  const s = srcOf(a);
  return [
    { role: "system", content: SYSTEM },
    { role: "user", content: `###TITLE\n${s.title}\n###SUMMARY\n${s.excerpt}\n###BODY\n${s.body}` },
  ];
}

const IT_WORDS = new Set(["il", "lo", "la", "gli", "le", "di", "del", "della", "dei", "delle", "che", "con", "non", "una", "un", "sono", "nel", "nella", "sul", "alla", "anche", "più", "dopo", "prima", "è", "ha", "hanno", "alle", "dal", "dalla", "questo", "questa", "gara", "squadra"]);
// Quota di parole italiane (articoli, preposizioni, verbi comuni): un testo rimasto italiano ne ha tante, uno inglese quasi nessuna.
function italianShare(text) {
  const words = String(text || "").toLowerCase().match(/[a-zàèéìòù']+/g) || [];
  if (words.length < 8) return 0;
  return words.filter(w => IT_WORDS.has(w)).length / words.length;
}
const REFUSAL = /\b(i cannot|i can't|i'm sorry|as an ai|here is the translation|here's the translation|sure[,!])/i;
const oneLine = s => String(s || "").replace(/\s+/g, " ").trim();

// La risposta dell'AI → { title, excerpt, body } oppure null se non è una traduzione buona.
function parseTranslation(raw, a) {
  const src = srcOf(a);
  let txt = String(raw == null ? "" : raw).replace(/\r\n?/g, "\n").replace(/```[a-z]*\n?/gi, "");
  const first = txt.search(/^###\s*TITLE\s*$/m);
  if (first < 0) return null;
  txt = txt.slice(first);
  const parts = {};
  const re = /^###\s*(TITLE|SUMMARY|BODY)\s*$/gm;
  const marks = [];
  let m;
  while ((m = re.exec(txt))) marks.push({ k: m[1], at: m.index, end: m.index + m[0].length });
  marks.forEach((mk, i) => { if (parts[mk.k] == null) parts[mk.k] = txt.slice(mk.end, i + 1 < marks.length ? marks[i + 1].at : txt.length).replace(/^\n+|\s+$/g, ""); });
  const title = oneLine(parts.TITLE), excerpt = oneLine(parts.SUMMARY), body = String(parts.BODY || "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!title || title.length > MAX_TITLE) return null;
  if (src.excerpt && (!excerpt || excerpt.length > MAX_EXCERPT)) return null;
  if (src.body && (!body || body.length > MAX_BODY)) return null;
  if (!src.excerpt && excerpt) return null;
  if (!src.body && body) return null;
  // lunghezza ragionevole (una traduzione non è 3 volte più lunga né un terzo)
  const ratioOk = (out, from) => from.length < 40 || (out.length >= from.length * 0.35 && out.length <= from.length * 3);
  if (!ratioOk(body, src.body) || !ratioOk(excerpt, src.excerpt)) return null;
  if ([title, excerpt, body].some(x => REFUSAL.test(x) || x.includes("###"))) return null;
  if ([title, excerpt, body].some(x => italianShare(x) > 0.2)) return null;   // è rimasto in italiano
  return { title, excerpt, body };
}

module.exports = { MAX_ITEMS, MAX_SRC, srcOf, hashOf, cleanItems, candidates, missing, apply, SYSTEM, buildMessages, italianShare, parseTranslation };
