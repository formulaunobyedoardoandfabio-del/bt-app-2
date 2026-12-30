// 30/12 (Edoardo): dati di una gara per le classifiche Overtake Masters, Last Lap Heroes, Rain Masters e Tire Whisperers.
// GET /api/race-stats?season=2026&round=5 → { ok, season, round, complete, stats } (stats: src/logic/race-stats.js).
// Chiama Jolpica (risultati, posizioni giro per giro, pit stop) e, dal 2023, OpenF1 (gomme, tempi sul giro, direzione
// gara). Gratis e senza chiavi. Una gara finita non cambia più: la cache di Vercel la tiene 30 giorni, così Jolpica e
// OpenF1 vengono chiamati una volta sola per gara per tutti gli utenti. Se i dati non sono ancora completi, solo un'ora.
const { fetchT } = require("./net");
const { raceStats } = require("../../src/logic/race-stats");
const { driverIdOf } = require("../../src/services/compat");

const JOLPICA = "https://api.jolpi.ca/ergast/f1";
const OPENF1 = "https://api.openf1.org/v1";
const pause = ms => new Promise(r => setTimeout(r, ms));
// 30/12: Cloudflare di Jolpica rifiuta (403) le richieste col nome di serie di Node ("node"): ci presentiamo con il nostro.
const UA = "Sector4/1.0 (+https://bt-app-2.vercel.app)";
const GAP = 500;   // tra una pagina e l'altra di Jolpica: 2 richieste al secondo, sotto il limite di 4
const idOf = d => driverIdOf([d && d.givenName, d && d.familyName].filter(Boolean).join(" ")) || null;

// Jolpica, quando riceve troppe richieste di fila, per qualche secondo risponde 429 o 403 (succede subito dai server
// di Vercel, che condividono l'indirizzo con altri siti). Si aspetta e si riprova fino a 3 volte: 5, 10, 20 secondi
// (provato dal vivo il 30/12: con 2-4-8 secondi una gara su due non passava).
async function getJson(url) {
  for (let i = 0; ; i++) {
    const r = await fetchT(url, { headers: { Accept: "application/json", "User-Agent": UA } }, 15000);
    if (r && r.ok) return r.json();
    const st = r && r.status;
    if (i >= 3 || !(st === 429 || st === 403 || st >= 500)) throw new Error("http " + st + " " + url);
    await pause(5000 * 2 ** i);
  }
}
// Tutte le pagine di una lista di Jolpica (100 per pagina).
async function jolpicaAll(path, pick) {
  const out = [];
  for (let offset = 0; offset < 3000; offset += 100) {
    const j = await getJson(`${JOLPICA}/${path}.json?limit=100&offset=${offset}`);
    const race = ((j.MRData || {}).RaceTable || {}).Races || [];
    if (race[0]) out.push(...pick(race[0]));
    const total = Number((j.MRData || {}).total) || 0;
    if (offset + 100 >= total) break;
    await pause(GAP);
  }
  return out;
}
// La sessione Race di OpenF1 del giorno della gara (la più vicina entro un giorno).
async function of1Data(season, date) {
  const sessions = await getJson(`${OPENF1}/sessions?year=${season}&session_name=Race`);
  const t = Date.parse(date + "T12:00:00Z");
  const s = (sessions || []).map(x => ({ x, d: Math.abs(Date.parse(x.date_start) - t) })).filter(o => o.d <= 864e5 * 1.5).sort((a, b) => a.d - b.d)[0];
  if (!s) return null;
  const key = s.x.session_key;
  const stints = await getJson(`${OPENF1}/stints?session_key=${key}`); await pause(400);
  const laps = await getJson(`${OPENF1}/laps?session_key=${key}`); await pause(400);
  const rc = await getJson(`${OPENF1}/race_control?session_key=${key}`);
  const small = (laps || []).map(l => ({ driver_number: l.driver_number, lap_number: l.lap_number, lap_duration: l.lap_duration, is_pit_out_lap: l.is_pit_out_lap }));
  return { stints: stints || [], laps: small, rc: rc || [] };
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const season = Number((req.query && req.query.season) || 0), round = Number((req.query && req.query.round) || 0);
  if (!Number.isInteger(season) || season < 1996 || season > 2100 || !Number.isInteger(round) || round < 1 || round > 30) {
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(400).json({ ok: false, reason: "bad-request" });
    return;
  }
  try {
    const rj = await getJson(`${JOLPICA}/${season}/${round}/results.json`);
    const race = (((rj.MRData || {}).RaceTable || {}).Races || [])[0];
    if (!race || !(race.Results || []).length) {
      res.setHeader("Cache-Control", "public, max-age=600, s-maxage=1800");
      res.status(404).json({ ok: false, reason: "not-ready" });
      return;
    }
    await pause(GAP);
    const laps = await jolpicaAll(`${season}/${round}/laps`, r => r.Laps || []);
    await pause(GAP);
    const pits = await jolpicaAll(`${season}/${round}/pitstops`, r => r.PitStops || []);
    let of1 = null;
    if (season >= 2023) { try { of1 = await of1Data(season, race.date); } catch (e) { of1 = null; } }
    const winnerLaps = Math.max(0, ...race.Results.map(r => Number(r.laps) || 0));
    const lapsDone = Math.max(0, ...laps.map(l => Number(l.number) || 0));
    const complete = lapsDone >= winnerLaps && winnerLaps > 0 && (season < 2023 || !!of1);
    const stats = raceStats({ results: race.Results, laps, pits, of1 }, idOf);
    res.setHeader("Cache-Control", complete ? "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400" : "public, max-age=600, s-maxage=3600");
    res.status(200).json({ ok: true, season, round, complete, stats });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ ok: false, reason: "source" });
  }
};
Object.assign(module.exports, { idOf });
