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

// 30/12 (Edoardo, regole approvate). Underdog: gara per gara, griglia media dei due piloti della scuderia meno l'arrivo
// del pilota. Ritiro: quella gara non conta. Griglia nulla (pit lane): ultimo in griglia, cioè uno dopo l'ultimo noto.
const underdog = entries => {
  const rounds = new Map();
  (entries || []).forEach(e => { const a = rounds.get(e.round) || []; a.push(e); rounds.set(e.round, a); });
  const by = new Map();
  rounds.forEach(list => {
    const lastGrid = Math.max(0, ...list.map(e => e.grid_pos || 0));
    if (!lastGrid) return;
    const teams = new Map();
    list.forEach(e => { if (!e.team) return; const a = teams.get(e.team) || []; a.push(e.grid_pos || lastGrid + 1); teams.set(e.team, a); });
    list.forEach(e => {
      const g = teams.get(e.team);
      if (!g || g.length !== 2 || e.finish_pos === "DNF") return;
      const v = (g[0] + g[1]) / 2 - e.finish_pos;
      const d = by.get(e.driver) || { driver: e.driver, total: 0, races: 0, best: -99 };
      d.total += v; d.races += 1; d.best = Math.max(d.best, v);
      by.set(e.driver, d);
    });
  });
  return [...by.values()].sort((a, b) => b.total - a.total || b.races - a.races || b.best - a.best);
};

// Giant Killers: per ogni avversario classificato battuto al traguardo, di un'altra scuderia più in alto nel mondiale
// costruttori PRIMA della gara: +2 per posizione di differenza, al massimo +8. La 1ª gara non conta (nessun mondiale prima).
// Il mondiale costruttori si ricalcola dai risultati (gara 25-18-15-12-10-8-6-4-2-1, sprint 8-1; a pari punti contano
// i migliori piazzamenti in gara, come da regolamento).
const SPRINT_PTS = [8, 7, 6, 5, 4, 3, 2, 1];
const classified = s => (s && Array.isArray(s.order) ? s.order : []).filter(x => x && x.id && !x.dnf && Number.isInteger(x.pos) && x.pos > 0).sort((a, b) => a.pos - b.pos);
const giantKillers = (rounds, teamOf = {}) => {
  const pts = new Map(), counts = new Map(), by = new Map();
  const add = (team, p) => { pts.set(team, (pts.get(team) || 0) + p); if (!counts.has(team)) counts.set(team, []); };
  (rounds || []).slice().sort((a, b) => a.round - b.round).forEach(r => {
    const race = classified(r && r.race);
    if (!race.length) return;
    if (pts.size) {
      const table = [...pts.keys()].sort((a, b) => {
        if (pts.get(b) !== pts.get(a)) return pts.get(b) - pts.get(a);
        const ca = counts.get(a), cb = counts.get(b);
        for (let i = 0; i < 22; i++) { if ((cb[i] || 0) !== (ca[i] || 0)) return (cb[i] || 0) - (ca[i] || 0); }
        return 0;
      });
      const pos = new Map(table.map((t, i) => [t, i + 1]));
      race.forEach((d, i) => {
        const td = teamOf[d.id], pd = pos.get(td);
        if (!td || !pd) return;
        let got = 0;
        race.slice(i + 1).forEach(o => { const to = teamOf[o.id], po = pos.get(to); if (to && to !== td && po && po < pd) got += Math.min(pd - po, 4) * 2; });
        const s = by.get(d.id) || { driver: d.id, total: 0, races: 0, best: 0 };
        s.total += got; s.races += 1; s.best = Math.max(s.best, got);
        by.set(d.id, s);
      });
    }
    race.forEach(d => { const t = teamOf[d.id]; if (!t) return; add(t, pointsFor(d.pos)); const c = counts.get(t); c[d.pos - 1] = (c[d.pos - 1] || 0) + 1; });
    classified(r && r.sprint).forEach(d => { const t = teamOf[d.id]; if (t) add(t, SPRINT_PTS[d.pos - 1] || 0); });
    (r.race.order || []).forEach(x => { const t = x && teamOf[x.id]; if (t) add(t, 0); });
  });
  return [...by.values()].sort((a, b) => b.total - a.total || b.races - a.races || b.best - a.best);
};

module.exports = { underdog, giantKillers, sandwich, qualifying, consistency, partnership, POINTS, TIERS, pointsFor, deltaOf, tiersFromStandings, entriesFromRounds, summarize, tagOf, signed };
