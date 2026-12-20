// Aiuti Fanta (19/12): consigli pre-gara calcolati dai dati veri, più quelli scritti dall'admin (shared/bt-fantatips).
// Solo calcoli, senza schermo: prove in test/unit/fanta-tips.test.js. Mai numeri inventati: se manca il dato, il consiglio
// non esce.
const F1_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const MAX_NOTE = 160, MAX_CUSTOM = 5, LAST_RACES = 3;
const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const num = v => (typeof v === "number" && Number.isFinite(v) ? v : null);
const pointsOf = pos => (Number.isInteger(pos) && pos >= 1 && pos <= F1_POINTS.length ? F1_POINTS[pos - 1] : 0);
const fmt = n => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10).replace(".", ","));
const byCode = drivers => new Map((Array.isArray(drivers) ? drivers : []).filter(d => d && d.id && d.code).map(d => [d.code, d]));

// Forma: chi ha fatto più punti nelle ultime (fino a 3) gare già corse prima di `round`. Candidati in ordine, ognuno con
// il piazzamento in tutte quelle gare (chi non ha un piazzamento valido in una di loro non conta).
function formaRanked({ drivers, races, round }) {
  const map = byCode(drivers);
  const done = (Array.isArray(races) ? races : [])
    .filter(r => r && Number.isInteger(r.round) && isObj(r.drivers) && (round == null || r.round < round) && Object.values(r.drivers).some(x => x && Number.isInteger(x.pos)))
    .sort((a, b) => a.round - b.round).slice(-LAST_RACES);
  if (!done.length) return [];
  const out = [];
  map.forEach((d, code) => {
    const places = done.map(r => (r.drivers[code] && Number.isInteger(r.drivers[code].pos) ? r.drivers[code].pos : null));
    if (places.some(p => p == null)) return;
    out.push({ d, places, pts: places.reduce((a, p) => a + pointsOf(p), 0), n: done.length });
  });
  return out.filter(x => x.pts > 0).sort((a, b) => b.pts - a.pts || a.d.id.localeCompare(b.d.id));
}
const formaNote = c => {
  const last = c.n === 1 ? "Nell'ultima gara" : `Nelle ultime ${c.n} gare`;
  return `${last}: ${c.places.map(p => p + "°").join(", ")} (${c.pts} punti)`;
};

// Leader del mondiale: chi ha più punti in classifica (serve almeno 1 punto).
function leaderOf({ drivers, standings }) {
  const ids = new Set((Array.isArray(drivers) ? drivers : []).filter(d => d && d.id).map(d => d.id));
  const rows = (standings && Array.isArray(standings.drivers) ? standings.drivers : []).filter(r => r && ids.has(r.id) && num(r.points) != null && r.points > 0);
  if (!rows.length) return null;
  const top = rows.slice().sort((a, b) => b.points - a.points || (num(a.position) || 99) - (num(b.position) || 99))[0];
  return { d: (drivers || []).find(d => d.id === top.id), points: top.points };
}

// Affare: punti FantaF1 per milione di $ (serve prezzo e punti veri, entrambi sopra zero). Candidati in ordine.
function affareRanked({ drivers, fanta }) {
  const table = fanta && isObj(fanta.drivers) ? fanta.drivers : {};
  return (Array.isArray(drivers) ? drivers : []).filter(d => d && d.id).map(d => {
    const s = table[d.id], price = s ? num(s.price) : null, pts = s ? num(s.pts) : null;
    return price && price > 0 && pts && pts > 0 ? { d, price, pts, ratio: pts / price } : null;
  }).filter(Boolean).sort((a, b) => b.ratio - a.ratio || a.d.id.localeCompare(b.d.id));
}

// Fino a 3 consigli { id, kind, driverId, driver, note }, nell'ordine forma, leader, affare. Un pilota non esce due volte se
// ce n'è un altro adatto: prima si assegna il leader (uno solo), poi la forma e infine l'affare.
function autoTips({ drivers, races, standings, fanta, round = null } = {}) {
  const used = new Set(), got = {};
  const L = leaderOf({ drivers, standings });
  if (L && L.d) { got.leader = L; used.add(L.d.id); }
  const F = formaRanked({ drivers, races, round }).find(c => !used.has(c.d.id));
  if (F) { got.forma = F; used.add(F.d.id); }
  const A = affareRanked({ drivers, fanta }).find(c => !used.has(c.d.id));
  if (A) got.affare = A;
  const tip = (kind, d, note) => ({ id: "auto:" + kind, kind, driverId: d.id, driver: d.name || d.full || d.id, note });
  const out = [];
  if (got.forma) out.push(tip("forma", got.forma.d, formaNote(got.forma)));
  if (got.leader) out.push(tip("leader", got.leader.d, `Leader del mondiale con ${fmt(got.leader.points)} punti: il 2X più sicuro`));
  if (got.affare) out.push(tip("affare", got.affare.d, `${fmt(got.affare.pts)} punti FantaF1 a ${fmt(got.affare.price)} M$: il rapporto migliore`));
  return out;
}

// shared/bt-fantatips: { races: { <raceId>: { auto: true|false, custom: [{ id, driverId, note, at }] } } }
function cleanTips(v) {
  const out = {};
  Object.entries(isObj(v && v.races) ? v.races : {}).forEach(([rid, r]) => {
    if (!rid || !isObj(r)) return;
    const custom = (Array.isArray(r.custom) ? r.custom : []).filter(c => isObj(c) && typeof c.id === "string" && c.id && typeof c.driverId === "string" && c.driverId && typeof c.note === "string" && c.note.trim())
      .slice(0, MAX_CUSTOM).map(c => ({ id: c.id, driverId: c.driverId, note: c.note.trim().slice(0, MAX_NOTE), at: num(c.at) || 0 }));
    out[rid] = { auto: r.auto !== false, custom };
  });
  return { races: out };
}

// Quello che la scheda mostra: i consigli della redazione per primi, poi gli automatici se l'admin non li ha spenti.
// [{ id, source: "custom" | "auto", driver, note }]. `nameOf(driverId)` dà il nome del pilota (senza nome il consiglio si salta).
function tipsFor({ doc, raceId, auto = [], nameOf = null } = {}) {
  const r = cleanTips(doc).races[raceId] || { auto: true, custom: [] };
  const custom = r.custom.map(c => ({ id: c.id, source: "custom", driver: nameOf ? nameOf(c.driverId) : c.driverId, note: c.note })).filter(t => t.driver);
  const auts = r.auto ? (Array.isArray(auto) ? auto : []).map(t => ({ id: t.id, source: "auto", driver: t.driver, note: t.note })) : [];
  return [...custom, ...auts];
}

module.exports = { F1_POINTS, MAX_NOTE, MAX_CUSTOM, pointsOf, autoTips, cleanTips, tipsFor };
