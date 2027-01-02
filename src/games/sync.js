// Minigiochi salvati nell'account (2/1/2027): unione di due copie degli stessi dati (telefono e account, o due telefoni).
// Dati: { at, lights: [risultati], gone: [id tolti], cross: { "settimana:livello": partita }, circuit: { stats: { telefono: {...} }, game } }.
// Niente liste dentro liste: Firestore le rifiuta.
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const LIGHTS_MAX = 200, GONE_MAX = 200, WEEKS = 4;
const times = l => Array.isArray(l) && l.every(x => x === null || Number.isFinite(x));
const okLight = r => isObj(r) && typeof r.id === "string" && Number.isFinite(r.at)
  && ((r.mode === "solo" && times(r.list)) || (r.mode === "vs" && times(r.a) && times(r.b) && Array.isArray(r.names) && r.names.length === 2));

// Dati letti da fuori: le parti rovinate si tolgono, le altre restano come sono.
function clean(v) {
  if (!isObj(v)) return {};
  const out = { ...v };
  if ("lights" in out) { if (!Array.isArray(out.lights)) delete out.lights; else if (!out.lights.every(okLight)) out.lights = out.lights.filter(okLight); }
  if ("gone" in out && !Array.isArray(out.gone)) delete out.gone;
  ["cross", "circuit"].forEach(k => { if (k in out && !isObj(out[k])) delete out[k]; });
  return out;
}
const newer = (a, b) => (!a ? b : !b ? a : (b.at || 0) > (a.at || 0) ? b : a);

function mergeCross(a, b) {
  const out = {};
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const v = newer(a[k], b[k]); if (isObj(v)) out[k] = v; });
  const week = k => Number(k.split(":")[0]), last = Math.max(...Object.keys(out).map(week));
  Object.keys(out).forEach(k => { if (!(week(k) > last - WEEKS)) delete out[k]; });
  return out;
}
// Statistiche: ogni telefono conta le sue partite, quindi per lo stesso telefono vale il conto più alto.
function mergeStats(a, b) {
  const out = { ...b, ...a };
  Object.keys(out).forEach(dev => {
    const x = a[dev] || {}, y = b[dev] || {};
    out[dev] = Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(l => [l, !x[l] || (y[l] && y[l].n > x[l].n) ? y[l] : x[l]]));
  });
  return out;
}

function merge(mine, other) {
  const a = clean(mine), b = clean(other), out = {};
  if (a.at || b.at) out.at = Math.max(a.at || 0, b.at || 0);
  const gone = [...new Set([...(b.gone || []), ...(a.gone || [])])].slice(-GONE_MAX);
  if (gone.length) out.gone = gone;
  if (a.lights || b.lights) {
    const seen = new Set(gone);
    out.lights = [...(a.lights || []), ...(b.lights || [])].filter(r => !seen.has(r.id) && seen.add(r.id)).sort((x, y) => y.at - x.at).slice(0, LIGHTS_MAX);
  }
  if (a.cross || b.cross) out.cross = mergeCross(a.cross || {}, b.cross || {});
  if (a.circuit || b.circuit) {
    const x = a.circuit || {}, y = b.circuit || {}, game = newer(x.game, y.game);
    out.circuit = { stats: mergeStats(isObj(x.stats) ? x.stats : {}, isObj(y.stats) ? y.stats : {}), ...(game ? { game } : {}) };
  }
  return out;
}

// Stesso contenuto, in qualunque ordine siano le chiavi (Firestore le riordina).
const sorted = v => (Array.isArray(v) ? v.map(sorted) : isObj(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v);
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

module.exports = { clean, merge, same };
