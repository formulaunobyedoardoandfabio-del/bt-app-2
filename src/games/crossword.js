// Cruciverba: uno schema per settimana e difficoltà, uguale per tutti (nasce dalla settimana). Logica pura.
// Stati: playing → done. Una parola si controlla solo quando è tutta piena: giusta = verde e bloccata, sbagliata = +1
// errore, una volta sola finché non c'è una lettera sbagliata nuova. Cancellare, spostarsi o correggere non conta mai.
const BANK = require("./crossword-bank");

const LEVELS = [{ id: "facile", name: "Facile", words: 6, max: 0 }, { id: "medio", name: "Medio", words: 8, max: 1 }, { id: "difficile", name: "Difficile", words: 9, max: 2 }];
const SIZE = 11, WEEK = 7 * 864e5;
const K = (r, c) => r + "," + c;

// Settimana ISO in ora di Roma non serve al minuto: cambia di lunedì (UTC).
const weekNo = now => Math.floor((Math.floor(now / 864e5) + 3) / 7);
function weekLabel(n) {
  const thu = new Date((n * 7 - 3 + 3) * 864e5), y = thu.getUTCFullYear(), first = Date.UTC(y, 0, 1);
  return { year: y, week: Math.floor((thu - first) / WEEK) + 1 };
}
const themeOf = n => BANK[((n % BANK.length) + BANK.length) % BANK.length];

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (l, r) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// La parola ci sta? Deve incrociarne almeno una e non toccarne altre di lato. Ritorna quanti incroci, o -1.
function fits(grid, box, w, r, c, dir) {
  const dr = dir === "v" ? 1 : 0, dc = dir === "h" ? 1 : 0, L = w.length;
  const b = { r0: Math.min(box.r0, r), c0: Math.min(box.c0, c), r1: Math.max(box.r1, r + dr * (L - 1)), c1: Math.max(box.c1, c + dc * (L - 1)) };
  if (b.r1 - b.r0 >= SIZE || b.c1 - b.c0 >= SIZE) return -1;
  if (grid.has(K(r - dr, c - dc)) || grid.has(K(r + dr * L, c + dc * L))) return -1;
  let x = 0;
  for (let i = 0; i < L; i++) {
    const rr = r + dr * i, cc = c + dc * i, g = grid.get(K(rr, cc));
    if (g) { if (g.l !== w[i] || g.d.includes(dir)) return -1; x++; }
    else if (grid.has(K(rr + dc, cc + dr)) || grid.has(K(rr - dc, cc - dr))) return -1;
  }
  return x;
}
function layout(words, want, rnd) {
  const grid = new Map(), placed = [], box = { r0: 0, c0: 0, r1: 0, c1: 0 };
  const put = (w, r, c, dir) => {
    [...w[0]].forEach((l, i) => { const k = K(r + (dir === "v" ? i : 0), c + (dir === "h" ? i : 0)), g = grid.get(k); grid.set(k, { l, d: (g ? g.d : "") + dir }); });
    box.r0 = Math.min(box.r0, r); box.c0 = Math.min(box.c0, c);
    box.r1 = Math.max(box.r1, r + (dir === "v" ? w[0].length - 1 : 0)); box.c1 = Math.max(box.c1, c + (dir === "h" ? w[0].length - 1 : 0));
    placed.push({ w, r, c, dir });
  };
  put(words[0], 0, 0, "h"); Object.assign(box, { r1: 0, c1: words[0][0].length - 1 });
  let rest = words.slice(1);
  for (let round = 0; round < 3 && placed.length < want; round++) {
    rest = rest.filter(w => {
      if (placed.length >= want) return true;
      let best = null;
      grid.forEach((g, k) => { const [gr, gc] = k.split(",").map(Number); [...w[0]].forEach((l, i) => { if (l !== g.l) return; ["h", "v"].forEach(dir => {
        const r = gr - (dir === "v" ? i : 0), c = gc - (dir === "h" ? i : 0), x = fits(grid, box, w[0], r, c, dir);
        if (x > 0) { const s = x + rnd() * .5; if (!best || s > best.s) best = { s, r, c, dir }; }
      }); }); });
      if (!best) return true;
      put(w, best.r, best.c, best.dir); return false;
    });
  }
  return { placed, box };
}

const cache = new Map();
// { id, week, level, title, rows, cols, words: [{ n, dir, clue, hint, answer, cells: ["r,c"] }], letters: { "r,c": "A" }, numbers }
function puzzle(week, levelId) {
  const id = week + ":" + levelId;
  if (cache.has(id)) return cache.get(id);
  const lv = LEVELS.find(l => l.id === levelId), theme = themeOf(week), rnd = rng(week * 31 + LEVELS.indexOf(lv) * 7919);
  const pool = theme.words.filter(w => w[1] <= lv.max);
  let best = null;
  for (let t = 0; t < 40 && !(best && best.placed.length >= lv.words); t++) {
    // prima le parole del livello scelto, poi le più facili per riempire
    const own = shuffle(pool.filter(w => w[1] === lv.max), rnd), easy = shuffle(pool.filter(w => w[1] < lv.max), rnd);
    const l = layout([...own.slice(0, Math.ceil(lv.words * .7)), ...easy, ...own.slice(Math.ceil(lv.words * .7))], lv.words, rnd);
    if (!best || l.placed.length > best.placed.length) best = l;
  }
  const { placed, box } = best, letters = {}, numbers = {};
  const abs = placed.map(p => ({ ...p, r: p.r - box.r0, c: p.c - box.c0 })).sort((a, b) => a.r - b.r || a.c - b.c || (a.dir === "h" ? -1 : 1));
  let n = 0;
  const words = abs.map(p => {
    const cells = [...p.w[0]].map((l, i) => { const k = K(p.r + (p.dir === "v" ? i : 0), p.c + (p.dir === "h" ? i : 0)); letters[k] = l; return k; });
    if (!numbers[cells[0]]) numbers[cells[0]] = ++n;
    return { n: numbers[cells[0]], dir: p.dir, clue: p.w[2], hint: p.w[3], answer: p.w[0], cells };
  });
  const out = { id, week, level: levelId, title: theme.title, rows: box.r1 - box.r0 + 1, cols: box.c1 - box.c0 + 1, words, letters, numbers };
  cache.set(id, out);
  return out;
}

const wordAt = (p, cell, dir) => p.words.find(w => w.dir === dir && w.cells.includes(cell)) || null;
const textOf = (s, w) => w.cells.map(c => s.fill[c] || " ").join("");
const solved = (p, s, w) => textOf(s, w) === w.answer;
// given: lettere regalate dai suggerimenti di prima del 2/1/2027 sera; restano valide nelle partite già cominciate.
const locked = (p, s, cell) => !!(s.given && s.given.includes(cell)) || p.words.some(w => w.cells.includes(cell) && s.ok.includes(p.words.indexOf(w)));

// Il suggerimento è un secondo indizio, mai una lettera: uno per OGNI parola, in ogni difficoltà e tema, senza limite a
// partita (Edoardo, 2/1/2027). helped = le parole per cui è stato chiesto.
const helped = (s, i) => !!s.helped && s.helped.includes(i);

const start = p => ({ phase: "playing", id: p.id, fill: {}, cell: p.words[0].cells[0], dir: p.words[0].dir, ok: [], bad: [], given: [], helped: [], errors: 0, hints: 0, ms: 0 });

// Dopo una lettera: avanti nella parola, saltando le caselle bloccate; finita la parola, la prossima da risolvere.
function forward(p, s) {
  const w = wordAt(p, s.cell, s.dir), i = w.cells.indexOf(s.cell);
  const nx = w.cells.slice(i + 1).find(c => !locked(p, s, c));
  if (nx) return { ...s, cell: nx };
  if (!s.ok.includes(p.words.indexOf(w))) { const c = w.cells.find(x => !s.fill[x] || wrong(p, s, x)); return c ? { ...s, cell: c } : s; }   // alla prima casella vuota o rossa della parola
  const k = p.words.indexOf(w), order = [...p.words.keys()].map(x => p.words[(k + 1 + x) % p.words.length]);
  const next = order.find(x => !s.ok.includes(p.words.indexOf(x)));
  return next ? { ...s, dir: next.dir, cell: next.cells.find(c => !locked(p, s, c)) || next.cells[0] } : s;
}
// Controlla le parole piene che passano da `cell`.
function check(p, s, cell) {
  let { ok, bad, errors } = s;
  p.words.forEach((w, i) => {
    if (!w.cells.includes(cell) || ok.includes(i)) return;
    const t = textOf(s, w);
    if (t.includes(" ")) return;
    if (t === w.answer) { ok = [...ok, i]; return; }
    // conta solo se c'è una lettera sbagliata nuova: correggere una casella alla volta non aggiunge errori
    const fresh = w.cells.filter((c, k) => t[k] !== w.answer[k] && !bad.includes(c + ":" + t[k])).map(c => c + ":" + s.fill[c]);
    if (fresh.length) { bad = [...bad, ...fresh]; errors++; }
  });
  return { ...s, ok, bad, errors, phase: ok.length === p.words.length ? "done" : "playing" };
}

function reduce(p, s, e) {
  if (s.phase !== "playing") return s;
  if (e.type === "tick") return { ...s, ms: s.ms + e.ms };
  if (e.type === "select") {
    if (!p.letters[e.cell]) return s;
    const other = s.dir === "h" ? "v" : "h";
    if (e.cell === s.cell) return wordAt(p, e.cell, other) ? { ...s, dir: other } : s;
    return { ...s, cell: e.cell, dir: wordAt(p, e.cell, s.dir) ? s.dir : other };
  }
  if (e.type === "word") { const w = p.words[e.i]; return w ? { ...s, dir: w.dir, cell: w.cells.find(c => !locked(p, s, c)) || w.cells[0] } : s; }
  if (e.type === "letter") {
    if (!/^[A-Z]$/.test(e.l)) return s;
    if (locked(p, s, s.cell)) return forward(p, s);
    const n = check(p, { ...s, fill: { ...s.fill, [s.cell]: e.l } }, s.cell);
    return n.phase === "done" ? n : forward(p, n);
  }
  if (e.type === "back") {
    const w = wordAt(p, s.cell, s.dir), clear = (x, c) => { const fill = { ...x.fill }; delete fill[c]; return { ...x, fill, cell: c }; };
    if (s.fill[s.cell] && !locked(p, s, s.cell)) return clear(s, s.cell);
    const prev = w.cells.slice(0, w.cells.indexOf(s.cell)).reverse().find(c => !locked(p, s, c));
    return prev ? clear(s, prev) : s;
  }
  if (e.type === "hint") {
    const i = p.words.indexOf(wordAt(p, s.cell, s.dir));
    return s.ok.includes(i) || helped(s, i) ? s : { ...s, helped: [...(s.helped || []), i], hints: s.hints + 1 };
  }
  return s;
}

// Casella da mostrare in rosso: la sua lettera è già stata controllata in una parola piena, ed è sbagliata.
const wrong = (p, s, cell) => s.bad.includes(cell + ":" + s.fill[cell]);
const clock = ms => { const t = Math.floor(ms / 1000); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
const valid = (p, s) => !!s && s.id === p.id && ["playing", "done"].includes(s.phase) && !!p.letters[s.cell] && !!wordAt(p, s.cell, s.dir) && Array.isArray(s.ok) && Array.isArray(s.bad) && Array.isArray(s.given) && !!s.fill;

module.exports = { BANK, LEVELS, SIZE, weekNo, weekLabel, themeOf, puzzle, start, reduce, wordAt, solved, locked, wrong, helped, clock, valid };
