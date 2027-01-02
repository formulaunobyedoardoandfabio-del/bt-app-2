// 19/12 (Edoardo, design "Sector 4: Pre-gara"): strategie possibili prima del via, scelte col tocco (stesse proposte del
// Tire Strategy Predictor: mescole fisse, giri in proporzione alla gara), "Cosa ha scelto la lega" coi voti veri dei
// membri, +5 al FantaF1 se le soste sono quelle del vincitore. Solo calcoli; prove in test/unit/pregara.test.js.
const BONUS = 5;
const NAMES = { S: "Morbide", M: "Medie", H: "Dure", I: "Intermedie", W: "Bagnato" };
const PRESETS = [
  { key: "MH", mix: [["M", .42], ["H", 1]] },
  { key: "SH", mix: [["S", .3], ["H", 1]] },
  { key: "SMH", mix: [["S", .25], ["M", .6], ["H", 1]] },
];
const keyOf = stints => (Array.isArray(stints) ? stints.map(s => s && s.c).join("") : "");
const stopsLabel = n => (n === 1 ? "1 SOSTA" : n + " SOSTE");
const desc = key => key.split("").map(c => NAMES[c] || c).join(" → ");
// Le proposte per una gara di `laps` giri: [{ key, stops, label, desc, stints: [{ c, to }] }].
function presets(laps) {
  const L = Number.isInteger(laps) && laps > 10 ? laps : 56;
  return PRESETS.map(p => {
    const stints = p.mix.map(([c, f]) => ({ c, to: f === 1 ? L : Math.round(L * f) }));
    return { key: p.key, stops: stints.length - 1, label: stopsLabel(stints.length - 1), desc: desc(p.key), stints };
  });
}
// La mia strategia è una delle proposte? (conta l'ordine delle mescole, non il giro della sosta)
const presetOf = (stints, laps) => presets(laps).find(p => p.key === keyOf(stints)) || null;
// Chiusa 15 minuti prima del via, come il Tire Strategy Predictor.
const lockAt = startMs => startMs - 15 * 60e3;
// Voti della lega per la gara: solo membri presenti con una strategia valida. { total, members, rows: [{ key, n, pct }] }
function leaguePicks(members, raceId) {
  const list = (members || []).filter(m => m && !m.gone);
  const keys = list.map(m => (m.strat && typeof m.strat[raceId] === "string" ? m.strat[raceId] : null)).filter(k => /^[SMHIW]{2,5}$/.test(k || ""));
  const count = {};
  keys.forEach(k => { count[k] = (count[k] || 0) + 1; });
  const total = keys.length;
  const rows = Object.entries(count).map(([key, n]) => ({ key, n, pct: total ? Math.round(n / total * 100) : 0 })).sort((a, b) => b.n - a.n || a.key.localeCompare(b.key));
  return { total, members: list.length, rows };
}
// { <raceId>: "MH" } per la lega: le ultime 30 strategie salvate.
const stratKeys = preds => Object.fromEntries(Object.entries(preds || {}).filter(([, p]) => p && /^[SMHIW]{2,5}$/.test(keyOf(p.stints))).slice(-30).map(([id, p]) => [id, keyOf(p.stints)]));
// Soste del vincitore da un risultato vero ({ drivers: { SIG: { pos, st: [[mescola, da, a], ...] } } }), null se manca.
function winnerStops(R) {
  const w = R && R.drivers ? Object.values(R.drivers).find(d => d && d.pos === 1) : null;
  return w && Array.isArray(w.st) && w.st.length ? w.st.length - 1 : null;
}
// +5 se la strategia, salvata prima della chiusura, ha le stesse soste del vincitore.
function stratBonus(pred, R, startMs) {
  if (!pred || !Array.isArray(pred.stints) || !Number.isFinite(startMs) || !(pred.at <= lockAt(startMs))) return 0;
  const ws = winnerStops(R);
  return ws !== null && pred.stints.length - 1 === ws ? BONUS : 0;
}

module.exports = { BONUS, NAMES, presets, presetOf, keyOf, desc, stopsLabel, lockAt, leaguePicks, stratKeys, winnerStops, stratBonus };
