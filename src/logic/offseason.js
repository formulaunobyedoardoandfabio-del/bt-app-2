// 6/12 (Edoardo, design "Fine stagione"): l'app in versione inverno quando la stagione è finita. Solo calcoli, coi dati
// veri dell'app: calendario (gare con orario di partenza), classifiche (standings di Jolpica) e risultati dei weekend
// (real-weekend.js: gare e qualifiche per sigla del pilota). Prove in test/unit/offseason.test.js.
const A = require("./advent");

// Stagione finita: c'è un calendario e l'ultima gara è partita da almeno 3 ore. startMs(r): partenza della gara.
function seasonOver(races, now, startMs) {
  const t = (races || []).map(startMs).filter(Number.isFinite);
  return t.length > 0 && t.length === (races || []).length && Math.max(...t) + 3 * 3600e3 <= now;
}

// 19/12 (Edoardo): quanto restano le card a tempo. Fine gara = via + 3 ore, come per seasonOver.
const RACE_END = 3 * 3600e3, DAY = 864e5;
// La card "Classifica finale" resta 7 giorni dopo la fine dell'ultima gara.
function finalCardOn(races, now, startMs) {
  if (!seasonOver(races, now, startMs)) return false;
  return now <= Math.max(...races.map(startMs)) + RACE_END + 7 * DAY;
}
// Second Screen e Ghost Lap: da 3 giorni prima del via di una gara fino a 2 giorni dopo la sua fine. Fuori dai
// weekend, e quindi anche in inverno, niente.
function nearRace(races, now, startMs) {
  return (races || []).some(r => { const t = startMs(r); return Number.isFinite(t) && now >= t - 3 * DAY && now <= t + RACE_END + 2 * DAY; });
}
// La gara r è finita da più di 2 giorni?
function raceLongGone(r, now, startMs) {
  const t = startMs(r);
  return Number.isFinite(t) && now > t + RACE_END + 2 * DAY;
}

// Campione e numeri della stagione, solo se i dati ci sono. standings: { drivers: [{ id, position, points }], teams };
// weekend: { races: [...], quali: [...] } per sigla; codeOf(id) → sigla del pilota.
function champion({ standings, weekend, codeOf }) {
  const ds = ((standings && standings.drivers) || []).filter(d => Number.isFinite(d.points) && Number.isFinite(d.position)).slice().sort((a, b) => a.position - b.position);
  if (ds.length < 2) return null;
  const c = ds[0], code = codeOf(c.id), R = (weekend && weekend.races) || [], Q = (weekend && weekend.quali) || [];
  const wins = code ? R.filter(r => A.winnerOf(r) === code).length : null;
  const podiums = code ? R.filter(r => A.podiumOf(r).includes(code)).length : null;
  const poles = code ? Q.filter(q => A.poleOf(q) === code).length : null;
  return { id: c.id, code, points: c.points, margin: c.points - ds[1].points, second: ds[1].id, wins: R.length ? wins : null, podiums: R.length ? podiums : null, poles: Q.length ? poles : null, races: R.length };
}

// Classifica finale ordinata (piloti o squadre): [{ id, pos, points }].
function finalTable(list) {
  return (list || []).filter(x => x && x.id && Number.isFinite(x.points) && Number.isFinite(x.position))
    .slice().sort((a, b) => a.position - b.position).map(x => ({ id: x.id, pos: x.position, points: x.points }));
}

// Giorni che mancano a una data (giorno intero, dal mezzogiorno), null se la data non c'è o è passata.
function daysTo(iso, now) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t) || t < now) return null;
  return Math.ceil((t - now) / 864e5);
}

module.exports = { seasonOver, finalCardOn, nearRace, raceLongGone, champion, finalTable, daysTo };
