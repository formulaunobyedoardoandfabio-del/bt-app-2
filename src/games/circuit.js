// Circuit Challenge: indovina il circuito dal tracciato, in 6 rivelazioni. Logica pura, senza schermo.
// Stati: playing → won | lost. Eventi: guess(id), reveal (ne mostra di più), giveUp (finisce senza successo).
// Un errore e "Rivela di più" consumano un tentativo; un errore alla sesta rivelazione chiude la partita.
const STEPS = 6;
const LEVELS = [
  { id: "facile", name: "Facile", start: .5 },
  { id: "media", name: "Media", start: .3 },
  { id: "difficile", name: "Difficile", start: .15 },
];
const levelOf = id => LEVELS.find(l => l.id === id) || LEVELS[0];

const newGame = (level, ids, rnd = Math.random) => ({ phase: "playing", level: levelOf(level).id, answer: ids[Math.floor(rnd() * ids.length)], from: rnd(), step: 1, tried: [], tries: 0 });

function reduce(g, e) {
  if (!g || g.phase !== "playing") return g;
  if (e.type === "giveUp") return { ...g, phase: "lost" };
  if (e.type === "reveal") return g.step < STEPS ? { ...g, step: g.step + 1 } : g;
  if (e.type === "guess") {
    if (!e.id || g.tried.includes(e.id)) return g;
    if (e.id === g.answer) return { ...g, phase: "won", tries: g.step };
    return { ...g, tried: [...g.tried, e.id], ...(g.step < STEPS ? { step: g.step + 1 } : { phase: "lost" }) };
  }
  return g;
}

// Quanta pista si vede (0-1): dalla parte iniziale del livello fino a tutta alla sesta rivelazione.
const shown = g => (g.phase !== "playing" ? 1 : levelOf(g.level).start + (1 - levelOf(g.level).start) * (g.step - 1) / (STEPS - 1));

// Pezzo di tracciato (chiuso) lungo `share` del giro, a partire da `from`: lista di punti.
function slice(points, from, share) {
  const n = points.length, seg = points.map((p, i) => { const q = points[(i + 1) % n]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const total = seg.reduce((a, b) => a + b, 0);
  const at = (i, d) => { const p = points[i], q = points[(i + 1) % n], k = seg[i] ? d / seg[i] : 0; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  let i = 0, d = (((from % 1) + 1) % 1) * total;
  while (d > seg[i] && i < n - 1) { d -= seg[i]; i++; }
  const out = [at(i, d)];
  let left = Math.min(1, Math.max(0, share)) * total;
  while (left > seg[i] - d) { left -= seg[i] - d; i = (i + 1) % n; d = 0; out.push(points[i]); if (out.length > n + 2) break; }
  out.push(at(i, d + left));
  return out;
}

// Statistiche: solo partite finite. { facile: { n, won, tries } }, tries = somma dei tentativi di quelle indovinate.
const addResult = (stats, g) => {
  if (g.phase === "playing") return stats || {};
  const s = (stats || {})[g.level] || { n: 0, won: 0, tries: 0 }, ok = g.phase === "won";
  return { ...(stats || {}), [g.level]: { n: s.n + 1, won: s.won + (ok ? 1 : 0), tries: s.tries + (ok ? g.tries : 0) } };
};
// Somma delle partite di tutti i telefoni: { telefono: { facile: {...} } } → { facile: {...} }.
const total = byDevice => Object.values(byDevice || {}).reduce((out, st) => { Object.keys(st || {}).forEach(l => { const a = out[l] || { n: 0, won: 0, tries: 0 }, b = st[l]; out[l] = { n: a.n + b.n, won: a.won + b.won, tries: a.tries + b.tries }; }); return out; }, {});
const view = s => ({ n: s.n, won: s.won, pct: s.n ? Math.round(s.won / s.n * 100) : null, avg: s.won ? s.tries / s.won : null });
function summary(stats) {
  const rows = LEVELS.map(l => ({ ...l, ...view((stats || {})[l.id] || { n: 0, won: 0, tries: 0 }) }));
  return { rows, ...view({ n: rows.reduce((a, r) => a + r.n, 0), won: rows.reduce((a, r) => a + r.won, 0), tries: 0 }) };
}

const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
// list: [{ id, name, place, country }]. Ricerca vuota = tutti.
const search = (list, q) => { const k = norm(q); return k ? list.filter(c => [c.name, c.place, c.country].some(x => norm(x).includes(k))) : list; };

// Partita letta dal telefono: se non torna (circuito tolto, dati rovinati) si butta.
const valid = (g, ids) => !!g && ["playing", "won", "lost"].includes(g.phase) && ids.includes(g.answer) && Number.isInteger(g.step) && g.step >= 1 && g.step <= STEPS && Array.isArray(g.tried) && typeof g.from === "number" && LEVELS.some(l => l.id === g.level);

module.exports = { STEPS, LEVELS, levelOf, newGame, reduce, shown, slice, addResult, total, summary, search, valid };
