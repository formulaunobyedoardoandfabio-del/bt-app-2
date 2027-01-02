// 30/12 (Edoardo): dati giro per giro delle gare finite per Overtake Masters, Last Lap Heroes, Rain Masters e Tire
// Whisperers (calcolo in src/logic/race-stats.js, sul server in api/_lib/race-stats.js). Il telefono chiede una gara
// alla volta; le gare complete si salvano sul telefono e non si chiedono più. Senza rete restano quelle salvate.
const URL_STATS = "https://bt-app-2.vercel.app/api/race-stats";
const keyOf = season => "bt-race-stats-" + season;
const RETRY_MS = 20000;
const wait = ms => new Promise(r => setTimeout(r, ms));

function loadSaved(season) {
  try { const j = JSON.parse(localStorage.getItem(keyOf(season)) || "{}"); return j && typeof j === "object" ? j : {}; } catch (e) { return {}; }
}
function save(season, byRound) {
  try { localStorage.setItem(keyOf(season), JSON.stringify(byRound)); } catch (e) { /* spazio pieno: si richiederà */ }
}

// rounds: numeri delle gare finite. onUpdate({ [round]: stats }) a ogni gara arrivata. stop() interrompe.
function loadSeason(season, rounds, onUpdate, fetchFn = typeof fetch === "function" ? fetch : null, retryMs = RETRY_MS) {
  let stopped = false;
  const saved = loadSaved(season), out = {};
  Object.keys(saved).forEach(r => { if (saved[r] && saved[r].stats) out[r] = saved[r].stats; });
  if (Object.keys(out).length) onUpdate({ ...out });
  // Jolpica, quando riceve troppe richieste dal server, per qualche secondo dice di no: una gara che non arriva si
  // riprova dopo le altre (fino a 3 giri) e dopo un errore si aspetta 20 secondi prima di chiedere la successiva.
  (async () => {
    let todo = rounds.filter(r => !(saved[r] && saved[r].complete));
    for (let pass = 0; pass < 3 && todo.length; pass++) {
      const failed = [];
      for (const r of todo) {
        if (stopped || !fetchFn) return;
        let ok = false;
        try {
          const res = await fetchFn(`${URL_STATS}?season=${season}&round=${r}`);
          if (res && res.ok) {
            const j = await res.json();
            if (stopped) return;
            if (j && j.ok && j.stats) {
              ok = true;
              out[r] = j.stats;
              if (j.complete) { saved[r] = { complete: true, stats: j.stats }; save(season, saved); }
              onUpdate({ ...out });
            }
          }
        } catch (e) { /* senza rete: si riprova */ }
        if (!ok) { failed.push(r); await wait(retryMs); }
      }
      todo = failed;
    }
  })();
  return () => { stopped = true; };
}

module.exports = { URL_STATS, loadSeason, loadSaved };
