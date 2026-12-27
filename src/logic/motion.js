// Molle delle animazioni (27/12; prove in test/unit/motion.test.js). È il motore "Motion" dei disegni di
// designbookmark.com/motion (password-strength, plug-connect), portato una volta sola per tutta l'app.
// Una molla è { x, v, t, k, c }: x dove si trova, v la velocità, t dove deve arrivare, k la rigidità, c lo smorzamento.
// Con "Rimuovi animazioni" (prefers-reduced-motion) tune mette lo smorzamento critico 2·√k, come nell'originale: la
// molla arriva senza rimbalzi. Un solo giro di requestAnimationFrame per tutta l'app, acceso solo mentre qualcosa si
// muove (o aspetta un timer): ferme tutte le molle, il giro si spegne.

// Valori "rigidità smorzamento" dei disegni (--spring-*): gli stessi dell'originale.
const PRESETS = { follow: [900, 50], settle: [280, 22], soft: [260, 24], lead: [620, 36], trail: [190, 19], pop: [520, 16], fade: [420, 32] };

let reduceOverride = null;   // solo per le prove in Node (_setReduced)
function reduced() {
  if (reduceOverride != null) return reduceOverride;
  try { return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
}

const S = (x, k = 400, c = 30) => ({ x, v: 0, t: x, k, c });
const tune = (s, k, c) => { s.k = k; s.c = reduced() ? 2 * Math.sqrt(k) : c; return s; };
const make = (x, k, c) => tune(S(x), k, c);   // S + tune: la molla nuova rispetta già "Rimuovi animazioni"
const step = (s, dt) => { const a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * dt; s.x += s.v * dt; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EPS = 1e-3;
const settled = s => Math.abs(s.x - s.t) < EPS && Math.abs(s.v) < EPS;

// Componenti registrati: { springs, frame(dt)?, render()?, busy()? }. Senza frame le sue molle avanzano da sole;
// senza busy è fermo quando tutte le sue molle sono arrivate (e allora si mettono esattamente sul bersaglio).
const comps = new Set();
const timers = [];
let raf = 0, last = 0;

const after = (sec, fn) => { const t = { t: sec, fn }; timers.push(t); wake(); return t; };
const cancel = t => { const i = timers.indexOf(t); if (i > -1) timers.splice(i, 1); };

// Un passo di dt secondi (al massimo 1/30, in 4 sotto-passi come l'originale). true = qualcosa si muove ancora.
function tick(dt) {
  dt = Math.min(Math.max(0, dt), 1 / 30);
  for (let i = timers.length - 1; i >= 0; i--) {
    if (i < timers.length && (timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
  }
  const sub = 4, list = [...comps];
  for (let k = 0; k < sub; k++) list.forEach(c => { if (c.frame) c.frame(dt / sub); else (c.springs || []).forEach(s => step(s, dt / sub)); });
  let busy = timers.length > 0;
  list.forEach(c => {
    const moving = c.busy ? c.busy() : !(c.springs || []).every(settled);
    if (!moving) (c.springs || []).forEach(s => { s.x = s.t; s.v = 0; });
    if (c.render) c.render();
    if (moving) busy = true;
  });
  return busy;
}

function loop(ts) {
  raf = 0;
  const dt = (ts - last) / 1000; last = ts;
  if (tick(dt)) raf = requestAnimationFrame(loop);
}
function wake() {
  if (raf || typeof requestAnimationFrame !== "function") return;
  last = typeof performance !== "undefined" ? performance.now() : Date.now();
  raf = requestAnimationFrame(loop);
}
function register(c) {
  comps.add(c);
  if (c.render) c.render();
  wake();
  return () => { comps.delete(c); };
}

const _setReduced = v => { reduceOverride = v == null ? null : !!v; };

module.exports = { PRESETS, S, tune, make, step, clamp, settled, reduced, after, cancel, tick, wake, register, _setReduced };
