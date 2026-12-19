// Il soggetto di una domanda "chi/che cos'è ..." (19/12): "chi era Senna?" → "Senna", "cos'è il DRS" → "DRS", "storia della
// Ferrari" → "Ferrari". Lo usano il cervello di Enzo (intent who_what) e la ricerca su Wikipedia (src/services/wiki.js).
// subjectOf(testo) → stringa di 1-5 parole, o null se non è una domanda di questo tipo (o è una domanda sulla classifica
// o sul Fanta: "chi è primo in classifica", "cos'è il Fanta"). Prove: test/unit/wiki.test.js, test/unit/enzo-brain.test.js.
const E = "(?:è|e'|e’|e)";
const PATTERNS = [
  new RegExp("^(?:dimmi\\s+)?chi\\s+(?:" + E + "|era|fu|erano|sono|furono)\\s+(.+)$", "i"),
  new RegExp("^(?:dimmi\\s+)?(?:che\\s+)?cos['’]?\\s*" + E + "\\s+(.+)$", "i"),
  new RegExp("^(?:dimmi\\s+)?(?:che\\s+)?cosa\\s+(?:" + E + "|sono)\\s+(.+)$", "i"),
  new RegExp("^(?:dimmi\\s+)?che\\s+cosa\\s+(?:" + E + "|sono)\\s+(.+)$", "i"),
  /^(?:dimmi|parlami|parlaci|mi\s+parli|informazioni|info|dimmi\s+qualcosa)\s+(?:di|del|della|dello|dei|delle|degli|sul|sulla|su)\s+(.+)$/i,
  /^(?:raccontami\s+|dimmi\s+|parlami\s+)?(?:la\s+)?storia\s+(?:di|del|della|dello|dei|delle|degli)\s+(.+)$/i,
];
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
// Parole con cui comincia ciò che NON è il nome di qualcosa: posizioni, "in testa", "stato il più", ecc.
const NOT_A_NAME = /^(primo|prima|primi|secondo|seconda|terzo|terza|ultimo|ultima|in|davanti|dietro|leader|capolista|campione|campioni|piu|stato|stata|stati|ha|sta|vince|comanda|qui|questo|questa|quello|quella|che|chi|io|tu|te|me|mio|mia|miei|mie|meglio|peggio|successo|accaduto|cambiato|sector|b t|bt)\b/;
const SKIP_ALL = /fanta|\bleg(a|he)\b|\bho\b|\bmia\b|\bmio\b|\bmie\b|\bmiei\b|budget|\bpremium\b|\baccount\b/;
const ARTICLE = /^(?:(?:il|lo|la|i|gli|le|un|uno|una)\s+|l['’]\s*|un['’]\s*)/i;

function subjectOf(question) {
  const q = String(question == null ? "" : question).replace(/\s+/g, " ").trim().replace(/^[\s"«“'‘]+/, "").replace(/[\s?!.,;:"»”'’]+$/, "");
  if (!q || q.length > 90) return null;
  let m = null;
  for (const re of PATTERNS) { m = re.exec(q); if (m) break; }
  if (!m) return null;
  let s = m[1].trim().replace(/^[\s"«“'‘]+/, "").replace(/[\s?!.,;:"»”'’]+$/, "");
  s = s.replace(ARTICLE, "").trim();
  const n = norm(s);
  if (!n || n.length < 2 || SKIP_ALL.test(norm(q)) || NOT_A_NAME.test(n) || n === "enzo" || /\b(19|20)\d\d\b/.test(n)) return null;
  const words = s.split(" ").filter(Boolean);
  if (!words.length || words.length > 5) return null;
  return s;
}

module.exports = { subjectOf, norm };
