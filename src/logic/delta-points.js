// 30/12 (Edoardo): "Classifica B&T", i punti guadagnati o persi in gara rispetto alla griglia (Delta Points).
// Per ogni gara: punti della posizione d'arrivo meno punti della posizione di partenza, con la scala F1 (25-18-15-12-
// 10-8-6-4-2-1; dall'11° in giù, ritiri e squalifiche 0). Partenza dalla pit lane o senza griglia = 0 punti di partenza.
// Solo dati veri: i risultati di Jolpica che l'app ha già (FantaSeason.roundsFromJolpica → race.order).
// Prove in test/unit/delta-points.test.js.

/** @typedef {'front_runner' | 'midfield' | 'backmarker'} TeamTier */
/**
 * @typedef {Object} RaceEntry
 * @property {number} season
 * @property {number} round
 * @property {string} driver
 * @property {string} team
 * @property {TeamTier | null} team_tier
 * @property {number | null} grid_pos   null = pit lane o griglia sconosciuta
 * @property {number | 'DNF'} finish_pos   'DNF' anche per squalifica e non classificato
 * @property {number} grid_pts
 * @property {number} finish_pts
 * @property {number} delta_pts
 */
/**
 * @typedef {Object} DriverSummary
 * @property {string} driver
 * @property {string} team
 * @property {TeamTier | null} team_tier
 * @property {number} total_delta_pts
 * @property {number | null} avg_grid_pos
 * @property {number | null} avg_finish_pos   media sulle gare finite
 * @property {number} races_count
 * @property {number} dnf_count
 */

const POINTS = { 1: 25, 2: 18, 3: 15, 4: 12, 5: 10, 6: 8, 7: 6, 8: 4, 9: 2, 10: 1 };
const TIERS = ["front_runner", "midfield", "backmarker"];

/** Punti F1 di una posizione; 'DNF', null e dall'11° in giù = 0. */
const pointsFor = pos => (Number.isInteger(pos) && POINTS[pos]) || 0;

/** Delta di una gara: punti(arrivo) - punti(partenza). */
const deltaOf = (grid, finish) => pointsFor(finish) - pointsFor(grid);

/**
 * Fascia della squadra dalla classifica costruttori vera: prime 3 front_runner, ultime 3 backmarker, il resto midfield.
 * teams: [{ id, position }]. Senza classifica: mappa vuota (filtro per fascia spento).
 * @returns {Record<string, TeamTier>}
 */
function tiersFromStandings(teams) {
  const t = (teams || []).filter(x => x && x.id && Number.isFinite(x.position)).slice().sort((a, b) => a.position - b.position);
  if (t.length < 6) return {};
  return Object.fromEntries(t.map((x, i) => [x.id, i < 3 ? "front_runner" : i >= t.length - 3 ? "backmarker" : "midfield"]));
}

/**
 * Gare della stagione → RaceEntry. rounds: [{ round, race: { order: [{ id, pos, grid, dnf }] } }].
 * @returns {RaceEntry[]}
 */
function entriesFromRounds(rounds, { season, teamOf = {}, tiers = {} } = {}) {
  const out = [];
  (rounds || []).forEach(r => {
    const order = r && r.race && Array.isArray(r.race.order) ? r.race.order : [];
    order.forEach(x => {
      if (!x || !x.id) return;
      const team = teamOf[x.id] || "";
      const grid = Number.isInteger(x.grid) && x.grid > 0 ? x.grid : null;
      const finish = x.dnf || !Number.isInteger(x.pos) ? "DNF" : x.pos;
      const gp = pointsFor(grid), fp = pointsFor(finish);
      out.push({ season, round: r.round, driver: x.id, team, team_tier: tiers[team] || null, grid_pos: grid, finish_pos: finish, grid_pts: gp, finish_pts: fp, delta_pts: fp - gp });
    });
  });
  return out;
}

const avg = a => (a.length ? Math.round((a.reduce((s, v) => s + v, 0) / a.length) * 10) / 10 : null);

/**
 * Somma per pilota, dal più alto al più basso (a parità: meno gare prima, poi nome).
 * includeDnf false: le gare non finite non contano. tier: solo quella fascia ('all' = tutte).
 * @returns {DriverSummary[]}
 */
function summarize(entries, { includeDnf = true, tier = "all" } = {}) {
  const by = new Map();
  (entries || []).forEach(e => {
    if (!includeDnf && e.finish_pos === "DNF") return;
    if (tier !== "all" && e.team_tier !== tier) return;
    const s = by.get(e.driver) || { driver: e.driver, team: e.team, team_tier: e.team_tier, total: 0, grids: [], finishes: [], races: 0, dnf: 0 };
    s.total += e.delta_pts; s.races += 1;
    if (e.grid_pos != null) s.grids.push(e.grid_pos);
    if (e.finish_pos === "DNF") s.dnf += 1; else s.finishes.push(e.finish_pos);
    by.set(e.driver, s);
  });
  return [...by.values()].map(s => ({ driver: s.driver, team: s.team, team_tier: s.team_tier, total_delta_pts: s.total, avg_grid_pos: avg(s.grids), avg_finish_pos: avg(s.finishes), races_count: s.races, dnf_count: s.dnf }))
    .sort((a, b) => b.total_delta_pts - a.total_delta_pts || a.races_count - b.races_count || a.driver.localeCompare(b.driver));
}

/** Etichetta breve per il riquadro del pilota. */
function tagOf(s) {
  if (s.total_delta_pts > 0) return "Massimizza la domenica";
  if (s.total_delta_pts === 0) return "La domenica come il sabato";
  if (s.avg_grid_pos != null && s.avg_grid_pos <= 4) return "Forte al sabato, penalizzato dal tetto dei punti";
  if (s.dnf_count >= 2) return "Domeniche sfortunate: tanti ritiri";
  return "Perde posizioni in gara";
}

/** "+55", "-98", "0". */
const signed = n => (n > 0 ? "+" + n : String(n));


// 30/12 (Edoardo): Classifica della costanza = scarto medio dei piazzamenti (gare finite, almeno 3), più basso è meglio.
// Coppie perfette = per scuderia, punti veri dei due piloti sommati e scarto tra i loro arrivi medi.
const sd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / a.length); };
const consistency = (entries, minRaces = 3) => {
  const by = new Map();
  (entries || []).forEach(e => { if (e.finish_pos === "DNF") return; const a = by.get(e.driver) || []; a.push(e.finish_pos); by.set(e.driver, a); });
  return [...by.entries()].filter(([, a]) => a.length >= minRaces)
    .map(([driver, a]) => ({ driver, races: a.length, avg: a.reduce((x, y) => x + y, 0) / a.length, spread: sd(a) }))
    .sort((x, y) => x.spread - y.spread || x.avg - y.avg);
};
const partnership = entries => {
  const by = new Map();
  (entries || []).forEach(e => {
    if (!e.team) return;
    const t = by.get(e.team) || { team: e.team, points: 0, drivers: new Map() };
    t.points += e.finish_pts;
    if (e.finish_pos !== "DNF") { const a = t.drivers.get(e.driver) || []; a.push(e.finish_pos); t.drivers.set(e.driver, a); }
    by.set(e.team, t);
    return;
  });
  return [...by.values()].map(t => {
    const avgs = [...t.drivers.values()].map(a => a.reduce((x, y) => x + y, 0) / a.length);
    return { team: t.team, points: t.points, gap: avgs.length === 2 ? Math.abs(avgs[0] - avgs[1]) : null };
  }).sort((a, b) => b.points - a.points || (a.gap ?? 99) - (b.gap ?? 99));
};

// 30/12 (Edoardo): Classifica delle qualifiche = posizione media in qualifica (almeno 3), con pole e volte in Q3.
// rounds come per entriesFromRounds: [{ round, quali: { order: [{ id, pos, out }] } }].
const qualifying = (rounds, minSessions = 3) => {
  const by = new Map();
  (rounds || []).forEach(r => {
    const order = r && r.quali && Array.isArray(r.quali.order) ? r.quali.order : [];
    order.forEach(x => {
      if (!x || !x.id || !Number.isInteger(x.pos) || x.pos < 1) return;
      const d = by.get(x.id) || { driver: x.id, sessions: 0, sum: 0, poles: 0, q3: 0 };
      d.sessions += 1; d.sum += x.pos;
      if (x.pos === 1) d.poles += 1;
      if (x.out == null) d.q3 += 1;
      by.set(x.id, d);
    });
  });
  return [...by.values()].filter(d => d.sessions >= minSessions)
    .map(d => ({ driver: d.driver, sessions: d.sessions, avg: d.sum / d.sessions, poles: d.poles, q3: d.q3 }))
    .sort((a, b) => a.avg - b.avg || b.poles - a.poles);
};

// 30/12 (Edoardo): Classifica sandwich = il contrario delle coppie perfette. Gara per gara, per ogni scuderia, si
// sommano i punti veri dei piloti arrivati IN MEZZO ai due compagni. Un compagno ritirato conta come arrivato dopo
// l'ultimo classificato, quindi stanno "in mezzo" tutti quelli dietro l'altro compagno. Due ritiri: 0.
const sandwich = entries => {
  const rounds = new Map();
  (entries || []).forEach(e => { if (!e.team) return; const a = rounds.get(e.round) || []; a.push(e); rounds.set(e.round, a); });
  const by = new Map();
  rounds.forEach(list => {
    const last = Math.max(0, ...list.map(e => (e.finish_pos === "DNF" ? 0 : e.finish_pos)));
    const teams = new Map();
    list.forEach(e => { const a = teams.get(e.team) || []; a.push(e); teams.set(e.team, a); });
    teams.forEach((pair, team) => {
      if (pair.length !== 2) return;
      const pos = pair.map(e => (e.finish_pos === "DNF" ? last + 1 : e.finish_pos));
      const t = by.get(team) || { team, points: 0, races: 0, best: 0 };
      t.races += 1;
      if (pos[0] <= last || pos[1] <= last) {
        const lo = Math.min(...pos), hi = Math.max(...pos);
        const mid = list.filter(e => e.team !== team && e.finish_pos !== "DNF" && e.finish_pos > lo && e.finish_pos < hi).reduce((x, e) => x + e.finish_pts, 0);
        t.points += mid; t.best = Math.max(t.best, mid);
      }
      by.set(team, t);
    });
  });
  return [...by.values()].sort((a, b) => b.points - a.points || b.races - a.races || b.best - a.best);
};

module.exports = { sandwich, qualifying, consistency, partnership, POINTS, TIERS, pointsFor, deltaOf, tiersFromStandings, entriesFromRounds, summarize, tagOf, signed };
