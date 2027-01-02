// Lights Out: tempi di reazione alla partenza. Logica pura: i tempi (performance.now) arrivano con gli eventi.
// Tentativo: ready → lights (1-5 accese) → hold (5 accese, attesa) → go (spente) → result | early → ready... → done.
// Un tocco prima dello spegnimento, o entro 100 ms (più veloce di una reazione vera: tirato a caso), è una falsa partenza.
const LIGHTS = 5, LIGHT_MS = 1000, HOLD = [800, 3200], MIN_MS = 100, FAST_MS = 250, NAME_MAX = 24;
const TRIES = { solo: 5, vs: 3 };

const session = tries => ({ phase: "ready", tries, on: 0, outAt: null, list: [] });   // list: ms, oppure null = falsa partenza
function step(s, e) {
  const end = v => { const list = [...s.list, v]; return { ...s, list, on: 0, outAt: null, phase: v == null ? "early" : "result" }; };
  switch (e.type) {
    case "start": return s.phase === "ready" ? { ...s, phase: "lights", on: 0 } : s;
    case "light": return s.phase === "lights" ? { ...s, on: s.on + 1, phase: s.on + 1 >= LIGHTS ? "hold" : "lights" } : s;
    case "out": return s.phase === "hold" ? { ...s, phase: "go", on: 0, outAt: e.at } : s;
    case "tap":
      if (s.phase === "lights" || s.phase === "hold") return end(null);
      if (s.phase === "go") { const ms = Math.round(e.at - s.outAt); return end(ms < MIN_MS ? null : ms); }
      return s;
    case "next": return s.phase === "result" || s.phase === "early" ? { ...s, phase: s.list.length >= s.tries ? "done" : "ready" } : s;
    case "abort": return ["lights", "hold", "go"].includes(s.phase) ? { ...s, phase: "ready", on: 0, outAt: null } : s;   // app in secondo piano: il tentativo non si perde
    default: return s;
  }
}
const holdMs = (rnd = Math.random) => Math.round(HOLD[0] + rnd() * (HOLD[1] - HOLD[0]));

const ok = list => list.filter(v => v != null);
const best = list => { const v = ok(list); return v.length ? Math.min(...v) : null; };
const mean = list => { const v = ok(list); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };

// VS: setup → p0 → pass → p1 → over. me: 0, 1 oppure "none" (sto solo organizzando).
function checkSetup({ names, me }) {
  const n = names.map(x => String(x || "").trim());
  const err = {};
  n.forEach((x, i) => { if (!x) err["name" + i] = "Scrivi un nome"; else if (x.length > NAME_MAX) err["name" + i] = `Massimo ${NAME_MAX} caratteri`; });
  if (n[0] && n[0].toLowerCase() === n[1].toLowerCase()) err.name1 = "I nomi devono essere diversi";
  if (![0, 1, "none"].includes(me)) err.me = "Scegli chi sei";
  return { ok: !Object.keys(err).length, err, names: n };
}
const newVs = (names, me) => ({ phase: "p0", names, me, runs: [session(TRIES.vs), session(TRIES.vs)] });
function vsStep(v, e) {
  const i = v.phase === "p0" ? 0 : v.phase === "p1" ? 1 : null;
  if (v.phase === "pass") return e.type === "ready" ? { ...v, phase: "p1" } : v;
  if (i == null) return v;
  if (e.type === "pass") return v.runs[i].phase === "done" ? { ...v, phase: i === 0 ? "pass" : "over" } : v;
  const run = step(v.runs[i], e);
  return run === v.runs[i] ? v : { ...v, runs: v.runs.map((r, k) => (k === i ? run : r)) };
}
// winner: 0 | 1 | null. why: "best" (tempo più basso), "only" (unico con un tempo valido), "tie", "none" (nessun tempo valido).
function verdict(lists) {
  const [a, b] = lists.map(best);
  if (a == null && b == null) return { winner: null, why: "none" };
  if (a == null || b == null) return { winner: a == null ? 1 : 0, why: "only" };
  return a === b ? { winner: null, why: "tie" } : { winner: a < b ? 0 : 1, why: "best" };
}

// Risultati salvati: { id, at, mode: "solo", list } oppure { id, at, mode: "vs", names, me, a, b } (a e b: i tempi dei due).
const KEEP = 200;
const add = (records, r) => [r, ...(records || [])].slice(0, KEEP);
const remove = (records, id) => (records || []).filter(r => r.id !== id);
const mine = r => (r.mode === "solo" ? r.list : r.me === 0 ? r.a : r.me === 1 ? r.b : []);
function stats(records) {
  const all = (records || []).flatMap(mine), v = ok(all);
  const pct = (n, d) => (d ? Math.round(n / d * 1000) / 10 : null);
  return { best: best(all), avg: mean(all), early: pct(all.length - v.length, all.length), fast: pct(v.filter(x => x < FAST_MS).length, v.length) };
}

module.exports = { LIGHTS, LIGHT_MS, MIN_MS, NAME_MAX, TRIES, session, step, holdMs, best, mean, checkSetup, newVs, vsStep, verdict, add, remove, stats };
