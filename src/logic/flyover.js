// 6/12 (Edoardo): presentazione del circuito sulla mappa. La telecamera fa un giro di pista seguendo il tracciato vero
// (src/data/circuit-lines.json) e intanto passano i numeri veri del circuito (src/data/circuit-info.json).
// Qui solo i calcoli (senza mappa), provati in test/unit/flyover.test.js.
const R = 6371000;
const rad = d => (d * Math.PI) / 180, deg = r => (r * 180) / Math.PI;
const INTRO_MS = 3200, LAP_MS = 38000;
// 6/12 sera (Edoardo, come le presentazioni TV): titolo, globo col round, ripresa dall'alto sul satellite, poi la pista
// in 3D su fondo notte coi numeri del circuito in due pagine. Tempi in ms dall'inizio.
const T = { globe: 2600, aerial: 6200, map: 13000, stats2: 20500, end: 28000 };
// la pista come nastro largo `w` metri (poligono attorno al tracciato), per alzarla in 3D sulla mappa
function ribbon(coords, w = 9) {
  if (!Array.isArray(coords) || coords.length < 3) return null;
  const n = coords.length, L = [], Rr = [];
  for (let i = 0; i < n; i++) {
    const a = coords[Math.max(0, i - 1)], b = coords[Math.min(n - 1, i + 1)], p = coords[i];
    const k = Math.cos(rad(p[1]));
    let dx = (b[0] - a[0]) * k, dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const off = w / 111320;   // metri in gradi di latitudine
    L.push([p[0] - (dy * off) / k, p[1] + dx * off]);
    Rr.push([p[0] + (dy * off) / k, p[1] - dx * off]);
  }
  const ring = L.concat(Rr.reverse());
  ring.push(ring[0]);
  return ring;
}

function dist(a, b) {
  const dLat = rad(b[1] - a[1]), dLng = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
// il tracciato come anello: punti, distanza percorsa a ogni punto e lunghezza totale (metri)
function buildPath(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const c = coords.slice();
  const f = c[0], l = c[c.length - 1];
  if (f[0] !== l[0] || f[1] !== l[1]) c.push(f);
  const cum = [0];
  for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + dist(c[i - 1], c[i]));
  const total = cum[cum.length - 1];
  return total > 0 ? { c, cum, total } : null;
}
// il punto a `s` metri dalla partenza del disegno (si gira in tondo)
function at(path, s) {
  const t = ((s % path.total) + path.total) % path.total;
  let lo = 0, hi = path.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path.cum[m] <= t) lo = m; else hi = m; }
  const seg = path.cum[hi] - path.cum[lo] || 1, k = (t - path.cum[lo]) / seg;
  const a = path.c[lo], b = path.c[hi];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
function bearing(a, b) {
  const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]));
  const x = Math.cos(rad(a[1])) * Math.sin(rad(b[1])) - Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
// dove guarda la telecamera: verso un punto un po' più avanti sulla pista
const bearingAt = (path, s, ahead = 240) => bearing(at(path, s), at(path, s + ahead));
// gira verso la nuova direzione per la strada più corta, un po' alla volta (niente scatti nelle curve)
function smoothAngle(prev, next, k = 0.08) {
  if (prev == null) return next;
  const d = ((next - prev + 540) % 360) - 180;
  return (prev + d * k + 360) % 360;
}
// frenata e ripartenza dolci all'inizio e alla fine del giro (slow in, slow out)
const ease = x => (x < 0 ? 0 : x > 1 ? 1 : x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2);
// lunghezza percorsa al tempo t del giro: piano all'inizio e alla fine, a velocità costante in mezzo
function sAt(path, t, T = LAP_MS) {
  const x = Math.max(0, Math.min(1, t / T)), r = 0.06;   // 6% del giro per accelerare e 6% per frenare
  const v = 1 / (1 - r);   // velocità di crociera con le rampe
  let f;
  if (x < r) f = (v * x * x) / (2 * r);
  else if (x > 1 - r) { const y = 1 - x; f = 1 - (v * y * y) / (2 * r); }
  else f = v * (x - r / 2);
  return Math.max(0, Math.min(1, f)) * path.total;
}
const km = n => String(Math.round(n * 1000) / 1000).replace(".", ",") + " km";
// i numeri veri del circuito, nell'ordine in cui passano; quelli che mancano non si mostrano
function facts(info) {
  const i = info || {}, out = [];
  if (Number.isFinite(i.lengthKm)) out.push({ id: "lunghezza", label: "Lunghezza del giro", value: km(i.lengthKm) });
  if (Number.isFinite(i.corners)) out.push({ id: "curve", label: "Curve", value: String(i.corners) });
  if (Number.isFinite(i.laps)) out.push({ id: "giri", label: "Giri in gara", value: String(i.laps) + (Number.isFinite(i.distanceKm) ? ` · ${km(i.distanceKm)}` : "") });
  if (i.lapRecord && i.lapRecord.time) out.push({ id: "record", label: "Giro record", value: i.lapRecord.time + (i.lapRecord.driver ? ` · ${i.lapRecord.driver}` : "") + (i.lapRecord.year ? `, ${i.lapRecord.year}` : "") });
  if (Number.isFinite(i.firstGP)) out.push({ id: "primo", label: "Primo Gran Premio", value: String(i.firstGP) });
  return out;
}
// quale numero si vede al punto `frac` (0..1) del giro: ognuno per la stessa parte del giro
const factIndex = (n, frac) => (n > 0 ? Math.min(n - 1, Math.floor(Math.max(0, frac) * n)) : -1);

module.exports = { T, ribbon, INTRO_MS, LAP_MS, dist, buildPath, at, bearing, bearingAt, smoothAngle, ease, sAt, facts, factIndex };
