// Griglia dell'Avvento (31/10; tema di Natale, src/logic/holidays.js; prove in test/unit/advent.test.js).
// 24 caselle come la griglia di partenza, una al giorno di dicembre (giorno di Roma). Dentro, fatti veri della stagione
// presi dai dati dell'app (real-weekend.js: gare e qualifiche): vincitore e pole di ogni GP, poi i record della stagione.
(function (root) {
  const H = typeof require === "function" ? require("./holidays") : root.BtHolidays;
  const N = 24;
  const winnerOf = R => { const e = Object.entries((R && R.drivers) || {}).find(([, d]) => d && d.pos === 1); return e ? e[0] : null; };
  const podiumOf = R => Object.entries((R && R.drivers) || {}).filter(([, d]) => d && d.pos >= 1 && d.pos <= 3).map(([c]) => c);
  // Pole: miglior tempo di Q3; se nessuno ha Q3, il miglior tempo delle qualifiche.
  function poleOf(Q) {
    const list = Object.entries((Q && Q.drivers) || {}).map(([c, d]) => ({ c, q: (d && d.q) || [] }));
    const best = k => list.filter(x => x.q[k] > 0).sort((a, b) => a.q[k] - b.q[k])[0];
    const b3 = best(2);
    if (b3) return b3.c;
    const all = list.map(x => ({ c: x.c, t: Math.min(...x.q.filter(v => v > 0)) })).filter(x => isFinite(x.t)).sort((a, b) => a.t - b.t)[0];
    return all ? all.c : null;
  }
  const top = m => Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  // races, quali: come in real-weekend.js; nameOf(sigla) → nome del pilota; gpOf(circuitId) → nome del GP.
  function adventFacts({ races = [], quali = [], nameOf = c => c, gpOf = c => c } = {}) {
    const R = races.slice().sort((a, b) => a.round - b.round);
    const out = [], wins = {}, poles = {}, pods = {};
    R.forEach(r => {
      const w = winnerOf(r), q = quali.find(x => x.round === r.round), p = poleOf(q);
      if (w) wins[w] = (wins[w] || 0) + 1;
      if (p) poles[p] = (poles[p] || 0) + 1;
      podiumOf(r).forEach(c => { pods[c] = (pods[c] || 0) + 1; });
      if (w && out.length < N - 6) out.push(`${gpOf(r.circuitId)} (round ${r.round}): vince ${nameOf(w)}${p ? `, pole di ${nameOf(p)}` : ""}.`);
    });
    const tw = top(wins), tp = top(poles), td = top(pods);
    const extra = [
      tw && `Il re delle vittorie nel 2026: ${nameOf(tw[0])}, con ${tw[1]} vittorie nei GP che abbiamo nei dati.`,
      tp && `Il più veloce il sabato: ${nameOf(tp[0])}, con ${tp[1]} pole position.`,
      td && `Sempre sul podio: ${nameOf(td[0])}, salito sul podio ${td[1]} volte.`,
      `Vincitori diversi nel 2026: ${Object.keys(wins).length} piloti hanno vinto almeno un GP.`,
      `GP corsi nei dati della stagione: ${R.length}.`,
      `${R.length ? `Pole trasformate in vittoria: ${R.filter(r => { const q = quali.find(x => x.round === r.round); return q && poleOf(q) === winnerOf(r); }).length} volte su ${R.length}.` : ""}`,
    ].filter(Boolean);
    extra.forEach(f => { if (out.length < N) out.push(f); });
    let k = 1;
    while (out.length < N) out.push(`Casella ${out.length + 1}: grazie di aver seguito la stagione con B&T (${k++}).`);
    return out.slice(0, N);
  }
  // 6/12 (Edoardo: "solo pole e vittoria è noioso"): niente più albo d'oro GP per GP, ma i record della stagione in una
  // riga da leggere in 10 secondi. { title, text }; solo quelli che i dati permettono.
  function seasonFacts({ races = [], quali = [], nameOf = c => c, year = 2026 } = {}) {
    const R = races.slice().sort((a, b) => a.round - b.round), wins = {}, poles = {}, pods = {};
    let both = 0, poleWin = 0;
    R.forEach(r => {
      const w = winnerOf(r), p = poleOf(quali.find(x => x.round === r.round));
      if (w) wins[w] = (wins[w] || 0) + 1;
      if (p) poles[p] = (poles[p] || 0) + 1;
      podiumOf(r).forEach(c => { pods[c] = (pods[c] || 0) + 1; });
      if (w && p) { both++; if (w === p) poleWin++; }
    });
    const done = Object.values(wins).reduce((a, b) => a + b, 0), tw = top(wins), tp = top(poles), td = top(pods), out = [];
    if (tw) out.push({ title: "Il re delle vittorie", text: `Nel ${year} il pilota con più vittorie è ${nameOf(tw[0])}: ${tw[1]} su ${done} GP con un vincitore nei dati dell'app.` });
    if (tp) out.push({ title: "Il più veloce il sabato", text: `${nameOf(tp[0])} è il re delle qualifiche del ${year}: ${tp[1]} pole position.` });
    if (td) out.push({ title: "Sempre lì davanti", text: `${nameOf(td[0])} è salito sul podio ${td[1]} ${td[1] === 1 ? "volta" : "volte"} nel ${year}: nessuno più di lui.` });
    if (Object.keys(wins).length >= 2) out.push({ title: "Tanti vincitori", text: `Nel ${year} ${Object.keys(wins).length} piloti diversi hanno vinto almeno un GP.` });
    if (both >= 3) out.push({ title: "Partire davanti conta?", text: `Nel ${year} la pole è diventata vittoria ${poleWin} ${poleWin === 1 ? "volta" : "volte"} su ${both}.` });
    return out;
  }

  // 6/12: caselle diverse. Il numero della casella è quello di un pilota del 2026 (1 Norris, 3 Verstappen, 14 Alonso...):
  // la sua storia e qualche curiosità. La 8 sblocca il casco di Natale, la 24 dà un codice promo per sé, due caselle a
  // caso tra quelle libere un codice da regalare (chi lo trova non lo può usare). Le altre: un fatto da 10 secondi.
  // Le stesse regole le usa il server (api/promo.js) per dare i codici: casella giusta e giorno giusto.
  const DRIVER_BOXES = { 1: "norris", 3: "verstappen", 5: "bortoleto", 6: "hadjar", 10: "gasly", 11: "perez", 12: "antonelli", 14: "alonso", 16: "leclerc", 18: "stroll", 23: "albon" };
  const HELMET_BOX = 8, CODE_BOX = 24, GIFTS = 2, DAYS = { self: 7, regalo: 7 };
  const FREE = Array.from({ length: N - 1 }, (_, i) => i + 1).filter(n => !DRIVER_BOXES[n] && n !== HELMET_BOX);
  // FNV-1a a 32 bit e un generatore piccolo (mulberry32): per lo stesso account le stesse caselle, sul telefono e sul server.
  function seeded(seed) {
    let h = 0x811c9dc5;
    const s = String(seed);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // seed: l'email dell'account (minuscola), "ospite" senza account.
  const seedOf = email => (typeof email === "string" && email.trim() ? email.trim().toLowerCase() : "ospite");
  function giftBoxes(seed, year) {
    const r = seeded(`${seed}|${year}|regalo`), free = FREE.slice(), out = [];
    while (out.length < GIFTS && free.length) out.push(free.splice(Math.floor(r() * free.length), 1)[0]);
    return out.sort((a, b) => a - b);
  }
  // { 24: "self", <a>: "regalo", <b>: "regalo" }
  function codeBoxes(seed, year) { const m = { [CODE_BOX]: "self" }; giftBoxes(seed, year).forEach(n => { m[n] = "regalo"; }); return m; }
  const romeYear = now => H.romeParts(now)[0];
  // Le 24 caselle: { n, kind: "pilota" | "casco" | "codice" | "regalo" | "fatto", driver?, fact? (0, 1, 2... tra i fatti) }
  function boxPlan(seed, year) {
    const codes = codeBoxes(seed, year);
    let f = 0;
    return Array.from({ length: N }, (_, i) => {
      const n = i + 1;
      if (codes[n] === "self") return { n, kind: "codice" };
      if (codes[n] === "regalo") return { n, kind: "regalo" };
      if (DRIVER_BOXES[n]) return { n, kind: "pilota", driver: DRIVER_BOXES[n] };
      if (n === HELMET_BOX) return { n, kind: "casco" };
      return { n, kind: "fatto", fact: f++ };
    });
  }

  // Ultima casella che si può aprire oggi (0 = nessuna): il giorno di dicembre, al massimo 24.
  function openableUpTo(now) { const [, m, d] = H.romeParts(now); return m === 12 ? Math.min(N, d) : 0; }
  const allOpen = opened => Array.isArray(opened) && new Set(opened.filter(n => Number.isInteger(n) && n >= 1 && n <= N)).size === N;
  // Il pacco sotto l'albero: dal 25 dicembre (giorno di Roma).
  function giftReady(now) { const [, m, d] = H.romeParts(now); return m === 12 && d >= 25; }
  const api = { N, adventFacts, seasonFacts, openableUpTo, allOpen, giftReady, poleOf, winnerOf, podiumOf, DRIVER_BOXES, HELMET_BOX, CODE_BOX, DAYS, FREE, seedOf, giftBoxes, codeBoxes, boxPlan, romeYear };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BtAdvent = api;
})(typeof window !== "undefined" ? window : this);
