// 30/12 (Edoardo): dati giro per giro delle gare finite per Overtake Masters, Last Lap Heroes, Rain Masters e Tire
// Whisperers (calcolo in src/logic/race-stats.js, sul server in api/_lib/race-stats.js). Il telefono chiede una gara
// alla volta; le gare complete si salvano sul telefono e non si chiedono più. Senza rete restano quelle salvate.
const URL_STATS = "https://bt-app-2.vercel.app/api/race-stats";
const keyOf = season => "bt-race-stats-" + season;

function loadSaved(season) {
  try { const j = JSON.parse(localStorage.getItem(keyOf(season)) || "{}"); return j && typeof j === "object" ? j : {}; } catch (e) { return {}; }
}
function save(season, byRound) {
  try { localStorage.setItem(keyOf(season), JSON.stringify(byRound)); } catch (e) { /* spazio pieno: si richiederà */ }
}

// rounds: numeri delle gare finite. onUpdate({ [round]: stats }) a ogni gara arrivata. stop() interrompe.
function loadSeason(season, rounds, onUpdate, fetchFn = typeof fetch === "function" ? fetch : null) {
  let stopped = false;
  const saved = loadSaved(season), out = {};
  Object.keys(saved).forEach(r => { if (saved[r] && saved[r].stats) out[r] = saved[r].stats; });
  if (Object.keys(out).length) onUpdate({ ...out });
  (async () => {
    for (const r of rounds) {
      if (stopped || !fetchFn) return;
      if (saved[r] && saved[r].complete) continue;
      try {
        const res = await fetchFn(`${URL_STATS}?season=${season}&round=${r}`);
        if (!res || !res.ok) continue;
        const j = await res.json();
        if (stopped || !j || !j.ok || !j.stats) continue;
        out[r] = j.stats;
        if (j.complete) { saved[r] = { complete: true, stats: j.stats }; save(season, saved); }
        onUpdate({ ...out });
      } catch (e) { /* senza rete: si riprova alla prossima apertura */ }
    }
  })();
  return () => { stopped = true; };
}

module.exports = { URL_STATS, loadSeason, loadSaved };
