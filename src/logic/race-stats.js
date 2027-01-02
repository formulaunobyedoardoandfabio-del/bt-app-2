// 30/12 (Edoardo, regole approvate): dati gara per gara per Overtake Masters, Last Lap Heroes, Rain Masters e
// Tire Whisperers. Il server (api/_lib/race-stats.js) chiama Jolpica (risultati, posizioni giro per giro, pit stop) e
// OpenF1 (gomme, tempi sul giro, Safety Car e bandiere, dal 2023), poi raceStats() riduce tutto a pochi numeri per
// pilota. Le classifiche della stagione si sommano qui sotto. Solo dati veri: dove manca un dato il valore è null.

const RAIN_PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const WET = new Set(["INTERMEDIATE", "WET"]);
const MIN_STINT = 8, EDGE = 3, SLOW = 1.05;   // stint di almeno 8 giri; 3 giri all'inizio e 3 alla fine; giro lento = oltre il 105% della mediana
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r2 = n => Math.round(n * 100) / 100;

// Giri neutralizzati (Safety Car, VSC, bandiera rossa) dai messaggi della direzione gara di OpenF1.
function neutralLaps(rc, lastLap) {
  const out = new Set(), mark = (a, b) => { for (let l = a; l <= b; l++) out.add(l); };
  let open = null;
  (rc || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach(m => {
    const lap = num(m && m.lap_number), msg = String((m && m.message) || "").toUpperCase();
    if (lap == null) return;
    if (m.category === "SafetyCar" && /DEPLOYED/.test(msg)) { if (open == null) open = lap; }
    else if (m.category === "SafetyCar" && /(IN THIS LAP|ENDING)/.test(msg)) { if (open != null) { mark(open, lap + 1); open = null; } }
    else if (m.category === "Flag" && m.flag === "RED") mark(lap, lap + 1);
  });
  if (open != null) mark(open, lastLap);
  return out;
}

/**
 * Una gara → numeri per pilota.
 * @param {{ results: object[], laps: object[], pits: object[], of1?: { stints: object[], laps: object[], rc: object[] } | null }} data
 *   results/laps/pits come nelle risposte di Jolpica (Results, Laps[].Timings, PitStops); of1 come le risposte di OpenF1.
 * @param {(driver: object) => string | null} idOf  pilota di Jolpica → codice dell'app
 * @returns {{ wet: boolean | null, interrupted: boolean | null, drivers: Object<string, { g: number, l: number, last: number | null, rain: number | null, tyre: number[] | null }> }}
 */
function raceStats({ results = [], laps = [], pits = [], of1 = null } = {}, idOf) {
  const res = new Map(), byJ = new Map(), byNum = new Map();
  results.forEach(r => {
    const id = r && r.Driver ? idOf(r.Driver) : null;
    if (!id) return;
    byJ.set(r.Driver.driverId, id);
    const n = num(r.number); if (n != null) byNum.set(n, id);
    res.set(id, { pos: /^\d+$/.test(String(r.positionText)) ? num(r.position) : null, grid: num(r.grid) || 0, laps: num(r.laps) || 0 });
  });
  const posAt = new Map(), pitAt = new Map();
  let maxLap = 0;
  laps.forEach(L => {
    const n = num(L && L.number); if (n == null) return;
    maxLap = Math.max(maxLap, n);
    (L.Timings || []).forEach(t => { const id = byJ.get(t.driverId), p = num(t.position); if (!id || p == null) return; if (!posAt.has(id)) posAt.set(id, new Map()); posAt.get(id).set(n, p); });
  });
  pits.forEach(p => { const id = byJ.get(p && p.driverId), l = num(p && p.lap); if (!id || l == null) return; if (!pitAt.has(id)) pitAt.set(id, new Set()); pitAt.get(id).add(l); });

  // Gara interrotta: dopo l'ultima bandiera rossa non si corre più (nessun giro oltre quello successivo). Senza OpenF1: non si sa.
  let interrupted = null;
  if (of1) {
    const of1Max = Math.max(0, ...(of1.laps || []).map(l => num(l.lap_number) || 0));
    const reds = (of1.rc || []).filter(m => m && m.category === "Flag" && m.flag === "RED").map(m => num(m.lap_number)).filter(x => x != null);
    interrupted = reds.some(R => of1Max <= R + 1);
  }

  // Bagnata: più di metà dei piloti con almeno il 25% dei propri giri su intermedie o da bagnato. Senza OpenF1: non si sa.
  let wet = null;
  const starters = [...res.values()].filter(r => r.laps > 0).length;
  if (of1 && (of1.stints || []).length && starters) {
    const wetLaps = new Map();
    of1.stints.forEach(s => { const id = byNum.get(num(s.driver_number)); if (!id || !WET.has(s.compound)) return; const a = num(s.lap_start), b = num(s.lap_end); if (a == null || b == null) return; wetLaps.set(id, (wetLaps.get(id) || 0) + (b - a + 1)); });
    const many = [...wetLaps.entries()].filter(([id, n]) => { const r = res.get(id); return r && r.laps > 0 && n / r.laps >= 0.25; }).length;
    wet = many > starters / 2;
  }

  const neutral = of1 ? neutralLaps(of1.rc, maxLap) : new Set();
  const lapT = new Map();
  if (of1) (of1.laps || []).forEach(l => { const id = byNum.get(num(l.driver_number)); if (!id) return; if (!lapT.has(id)) lapT.set(id, new Map()); lapT.get(id).set(num(l.lap_number), l); });
  const lastStint = new Map();
  if (of1) (of1.stints || []).forEach(s => { const id = byNum.get(num(s.driver_number)); if (id) lastStint.set(id, Math.max(lastStint.get(id) || 0, num(s.stint_number) || 0)); });

  const lastGrid = Math.max(0, ...[...res.values()].map(r => r.grid));
  // Posizione di ognuno alla fine del giro n (n = 0: la griglia, pit lane = ultimo).
  const at = (id, n) => (n === 0 ? (res.get(id).grid > 0 ? res.get(id).grid : lastGrid + 1) : ((posAt.get(id) || new Map()).get(n) ?? null));
  const pitted = (id, n) => { const s = pitAt.get(id); return !!s && (s.has(n) || s.has(n - 1)); };
  // Scambi di posizione tra il giro n-1 e il giro n, avversario per avversario: contano solo quelli con chi era in
  // pista in tutti e due i giri e non si è fermato ai box (così i pit stop e i ritiri degli altri non contano).
  const swaps = (id, n) => {
    let g = 0, l = 0;
    const a0 = at(id, n - 1), a1 = at(id, n);
    if (a0 == null || a1 == null || pitted(id, n)) return { g, l, ok: false };
    res.forEach((_, o) => {
      if (o === id || pitted(o, n)) return;
      const b0 = at(o, n - 1), b1 = at(o, n);
      if (b0 == null || b1 == null) return;
      if (b0 < a0 && b1 > a1) g += 1; else if (b0 > a0 && b1 < a1) l += 1;
    });
    return { g, l, ok: true };
  };
  const drivers = {};
  res.forEach((r, id) => {
    // Posizioni recuperate: dalla griglia al traguardo, giro per giro (giri del proprio pit stop e quello dopo esclusi).
    let g = 0, l = 0;
    for (let n = 1; n <= maxLap; n++) { if (at(id, n) == null) break; const s = swaps(id, n); g += s.g; l += s.l; }
    // Ultimo giro: scambi tra la fine del penultimo giro del pilota e il traguardo (dati giro per giro).
    let last = null;
    if (interrupted !== true && r.pos != null && r.laps >= 2) { const s = swaps(id, r.laps); if (s.ok) last = s.g - s.l; }
    const rain = wet === true ? (r.pos != null && r.pos <= 10 ? RAIN_PTS[r.pos - 1] : 0) : null;
    // Gomme: stint su asciutto di almeno 8 giri; via il 1° giro della gara, giro di uscita e di rientro, giri neutralizzati e lenti.
    let tyre = null;
    if (of1 && wet === false) {   // gare bagnate escluse: la pista che si asciuga falsa il confronto
      tyre = [];
      (of1.stints || []).filter(s => byNum.get(num(s.driver_number)) === id && !WET.has(s.compound)).forEach(s => {
        const a = num(s.lap_start), b = num(s.lap_end);
        if (a == null || b == null || b - a + 1 < MIN_STINT) return;
        const inLap = (num(s.stint_number) || 0) < (lastStint.get(id) || 0);
        const t = [];
        for (let n = a; n <= b; n++) {
          if (n === 1 || (n === a && a > 1) || (n === b && inLap) || neutral.has(n)) continue;
          const lap = (lapT.get(id) || new Map()).get(n);
          if (!lap || lap.is_pit_out_lap || num(lap.lap_duration) == null) continue;
          t.push(num(lap.lap_duration));
        }
        if (t.length < EDGE * 2) return;
        const m = median(t), ok = t.filter(x => x <= m * SLOW);
        if (ok.length < EDGE * 2) return;
        const first = mean(ok.slice(0, EDGE)), lastAvg = mean(ok.slice(-EDGE));
        tyre.push(r2((lastAvg - first) / first * 100));
      });
    }
    drivers[id] = { g, l, last, rain, tyre };
  });
  return { wet, interrupted, drivers };
}

// ---- classifiche della stagione (byRound: { [round]: raceStats(...) }) ----
const order = (a, b) => b.total - a.total || b.races - a.races || b.best - a.best;
function sumBy(byRound, valueOf) {
  const by = new Map();
  Object.keys(byRound || {}).forEach(k => {
    const st = byRound[k];
    if (!st || !st.drivers) return;
    Object.entries(st.drivers).forEach(([id, d]) => {
      const v = valueOf(d, st);
      if (v == null) return;
      const s = by.get(id) || { driver: id, total: 0, races: 0, best: -Infinity };
      s.total += v; s.races += 1; s.best = Math.max(s.best, v);
      by.set(id, s);
    });
  });
  return [...by.values()].sort(order);
}
// Overtake Masters ("posizioni recuperate"): +2 per posizione guadagnata, -1 per posizione persa.
const overtakeMasters = byRound => sumBy(byRound, d => 2 * d.g - d.l);
// Last Lap Heroes: +5 per posizione guadagnata all'ultimo giro, -2 per posizione persa (sul saldo); gare interrotte escluse.
const lastLapHeroes = byRound => sumBy(byRound, (d, st) => (st.interrupted === true || d.last == null ? null : d.last > 0 ? 5 * d.last : 2 * d.last));
// Rain Masters: punti 25-18-15-12-10-8-6-4-2-1 solo nelle gare bagnate. wetRaces = quante gare bagnate ci sono.
const rainMasters = byRound => {
  const wetRaces = Object.values(byRound || {}).filter(st => st && st.wet === true).length;
  return { wetRaces, rows: wetRaces ? sumBy(byRound, (d, st) => (st.wet === true ? d.rain : null)) : [] };
};
// Tire Whisperers: degrado medio % degli stint validi (almeno 3 nella stagione); più basso è meglio.
const tireWhisperers = (byRound, minStints = 3) => {
  const by = new Map();
  Object.values(byRound || {}).forEach(st => {
    if (!st || !st.drivers) return;
    Object.entries(st.drivers).forEach(([id, d]) => { if (!d.tyre || !d.tyre.length) return; const a = by.get(id) || []; a.push(...d.tyre); by.set(id, a); });
  });
  return [...by.entries()].filter(([, a]) => a.length >= minStints).map(([driver, a]) => ({ driver, deg: r2(mean(a)), stints: a.length })).sort((x, y) => x.deg - y.deg || y.stints - x.stints);
};

module.exports = { RAIN_PTS, raceStats, neutralLaps, overtakeMasters, lastLapHeroes, rainMasters, tireWhisperers };
