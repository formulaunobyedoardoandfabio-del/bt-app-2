// Circuit Challenge: schermate. Regole in src/games/circuit.js, tracciati veri in src/data/circuits.json.
import React, { useEffect, useMemo, useRef, useState } from "react";
import CIRCUITS from "../data/circuits.json";
import GEO from "../data/circuit-geo.json";
import { fx } from "../services/fx";
import { useBack } from "../App";
import CC from "./circuit";
import Zoom from "./zoom";
import { Confirm, SaveState, Sheet, Top, whereSaved } from "./ui";

const COUNTRY = { au: "Australia", cn: "Cina", jp: "Giappone", us: "Stati Uniti", ca: "Canada", mc: "Monaco", es: "Spagna", at: "Austria", gb: "Gran Bretagna", be: "Belgio", hu: "Ungheria", nl: "Paesi Bassi", it: "Italia", az: "Azerbaigian", my: "Malesia", sg: "Singapore", mx: "Messico", br: "Brasile", qa: "Qatar", ae: "Emirati Arabi Uniti" };
const LIST = Object.values(CIRCUITS).map(c => ({ id: c.id, name: c.name, place: (GEO[c.id] || {}).place || "", country: COUNTRY[c.id.slice(0, 2)] || "" })).sort((a, b) => a.place.localeCompare(b.place, "it"));
const IDS = LIST.map(c => c.id);
const byId = id => LIST.find(c => c.id === id);
const pct = v => (v == null ? "–" : v + "%");
const avg = v => (v == null ? "–" : v.toFixed(1).replace(".", ",") + "/6");

function Track({ g }) {
  const pts = useMemo(() => CIRCUITS[g.answer].pts.trim().split(/\s+/).map(p => p.split(",").map(Number)), [g.answer]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, m = Math.max(w, h) * .05;
  const line = CC.slice(pts, g.from, CC.shown(g));
  return (
    <svg data-cc-track="" data-cc-share={CC.shown(g).toFixed(2)} viewBox={`${x0 - m} ${y0 - m} ${w + 2 * m} ${h + 2 * m}`} role="img" aria-label={g.phase === "playing" ? `Tracciato visibile al ${Math.round(CC.shown(g) * 100)}%` : "Tracciato completo"} style={{ display: "block", width: "100%", height: "100%", pointerEvents: "none" }}>
      <polyline points={line.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")} fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Tracciato a tutto schermo: si trascina con un dito, si ingrandisce con due, con la rotella o coi tasti.
function ZoomView({ g, onClose }) {
  useBack(true, onClose);
  const box = useRef(null), fingers = useRef(new Map()), [z, setZ] = useState(Zoom.BASE);
  const size = () => { const r = box.current.getBoundingClientRect(); return [r.width, r.height]; };
  const mid = (x, y) => { const r = box.current.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2]; };
  const move = e => {
    const f = fingers.current, was = f.get(e.pointerId); if (!was) return;
    const now = [e.clientX, e.clientY], sz = size(), other = [...f].find(([id]) => id !== e.pointerId);
    f.set(e.pointerId, now);
    if (!other) { setZ(v => Zoom.pan(v, now[0] - was[0], now[1] - was[1], sz)); return; }
    const o = other[1], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c = mid((now[0] + o[0]) / 2, (now[1] + o[1]) / 2);
    setZ(v => Zoom.pan(Zoom.scale(v, d(now, o) / d(was, o), sz, c[0], c[1]), (now[0] - was[0]) / 2, (now[1] - was[1]) / 2, sz));
  };
  const up = e => fingers.current.delete(e.pointerId);
  const by = f => setZ(v => Zoom.scale(v, f, size()));
  return (
    <div data-cc-zoom="" role="dialog" aria-modal="true" aria-label="Tracciato ingrandito" style={{ position: "absolute", inset: 0, zIndex: 25, display: "flex", flexDirection: "column", background: "#000" }}>
      <Top title="Tracciato" onBack={onClose} />
      <div ref={box} data-cc-zoom-k={z.k.toFixed(2)} onPointerDown={e => { fingers.current.set(e.pointerId, [e.clientX, e.clientY]); if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onWheel={e => { const c = mid(e.clientX, e.clientY); setZ(v => Zoom.scale(v, e.deltaY < 0 ? 1.15 : 1 / 1.15, size(), c[0], c[1])); }} style={{ flex: 1, minHeight: 0, overflow: "hidden", touchAction: "none" }}>
        <div style={{ width: "100%", height: "100%", transform: `translate(${z.x}px, ${z.y}px) scale(${z.k})` }}><Track g={g} /></div>
      </div>
      <div style={{ display: "flex", gap: 8, padding: "10px 16px 16px" }}>
        <button type="button" className="ib" style={{ width: 54, height: 50 }} aria-label="Rimpicciolisci" disabled={z.k <= 1} onClick={() => by(1 / 1.5)}>−</button>
        <button type="button" className="ib" style={{ width: 54, height: 50 }} aria-label="Ingrandisci" disabled={z.k >= Zoom.MAX} onClick={() => by(1.5)}>+</button>
        <button type="button" className="b2" data-cc-zoom-reset="" disabled={!Zoom.moved(z)} style={{ opacity: Zoom.moved(z) ? 1 : .5 }} onClick={() => setZ(Zoom.BASE)}>Reimposta zoom</button>
      </div>
    </div>
  );
}

function Picker({ tried, value, onPick, onClose }) {
  const [q, setQ] = useState("");
  const rows = CC.search(LIST, q);
  return (
    <Sheet title="Scegli circuito" onClose={onClose} attr={{ "data-cc-picker": "" }}>
      <label style={{ fontSize: 14, color: "var(--muted)" }}>Cerca paese, circuito o località
        <input className="in" data-cc-search="" type="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} style={{ marginTop: 6 }} />
      </label>
      <div style={{ overflowY: "auto", minHeight: 260 }}>
        {rows.map(c => { const old = tried.includes(c.id); return (
          <button key={c.id} type="button" className="rowb" data-cc-opt={c.id} disabled={old} aria-pressed={value === c.id ? "true" : "false"} onClick={() => onPick(c.id)}>
            <span>{c.place}<small>{c.name}, {c.country}</small></span>{old ? <i style={{ color: "var(--muted)" }}>Già scelto</i> : value === c.id ? <i>Scelto</i> : null}
          </button>
        ); })}
        {!rows.length && <p data-cc-empty="" style={{ padding: "16px 0" }}>Nessun circuito trovato per "{q.trim()}".</p>}
      </div>
    </Sheet>
  );
}

const Help = ({ who, onClose }) => (
  <Sheet title="Come si gioca" onClose={onClose} attr={{ "data-cc-help": "" }}>
    <p>Vedi solo un pezzo del tracciato: indovina quale circuito è. Hai 6 tentativi.</p>
    <p>Ogni risposta sbagliata consuma un tentativo e mostra un altro pezzo di pista. Anche "Rivela di più" consuma un tentativo.</p>
    <p>"Rivela risposta" chiude la partita senza successo.</p>
    <p>{whereSaved(who)}</p>
    <p>Accessibilità: il tracciato si ingrandisce a tutto schermo e ogni comando funziona anche con la tastiera e il lettore dello schermo. Il gioco però si basa su un disegno, che il lettore non può descrivere.</p>
    <button type="button" className="b1" onClick={onClose}>Ho capito</button>
  </Sheet>
);

export default function CircuitChallenge({ store, who, onBack }) {
  const [data, setData] = useState(() => { const d = store.get("circuit") || {}; return { stats: d.stats || {}, game: CC.valid(d.game, IDS) ? d.game : null }; });
  const [page, setPage] = useState("hub");       // hub | game
  const [open, setOpen] = useState(null);        // levels | help | pick | zoom | replace | giveUp
  const [sel, setSel] = useState(null);
  const g = data.game, playing = !!g && g.phase === "playing";
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } store.set("circuit", data); }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  useBack(page === "game", () => setPage("hub"));
  const close = () => setOpen(null);
  const send = e => {
    const n = CC.reduce(g, e); if (n === g) return;
    setSel(null); setOpen(null);
    fx.play(n.phase === "won" ? "done" : "tick"); fx.buzz(n.phase === "won" ? "success" : e.type === "guess" ? "error" : "light");
    setData(d => ({ game: { ...n, at: Date.now() }, stats: { ...d.stats, [store.device]: CC.addResult(d.stats[store.device], n) } }));
  };
  const begin = level => { setData(d => ({ ...d, game: { ...CC.newGame(level, IDS), at: Date.now() } })); setSel(null); setOpen(null); setPage("game"); };
  const help = <button type="button" className="lk" onClick={() => setOpen("help")}>Aiuto</button>;
  const levels = open === "levels" && (
    <Sheet title="Difficoltà" onClose={close} attr={{ "data-cc-levels": "" }}>
      <p>Scegli quanta pista vedi all'inizio.</p>
      <div>{CC.LEVELS.map(l => <button key={l.id} type="button" className="rowb" data-cc-level={l.id} onClick={() => begin(l.id)}><span>{l.name}<small>Tracciato visibile al {Math.round(l.start * 100)}%</small></span><i>Gioca</i></button>)}</div>
    </Sheet>
  );

  if (page === "hub" || !g) {
    const s = CC.summary(CC.total(data.stats));
    return <>
      <Top title="Circuit Challenge" onBack={onBack} right={help} />
      <div className="body scrollcol" data-cc-hub="">
        <div className="card stack">
          <h2>Indovina il circuito</h2>
          <p>Riconosci la pista da un pezzo di tracciato, in 6 tentativi al massimo.</p>
          {playing && <><div className="lv">{CC.levelOf(g.level).name}, rivelazione {g.step} di 6</div><button type="button" className="b1" data-cc-resume="" onClick={() => setPage("game")}>Riprendi partita</button></>}
          <button type="button" className={playing ? "b2" : "b1"} data-cc-new="" onClick={() => setOpen(playing ? "replace" : "levels")}>Nuova partita</button>
        </div>
        <div className="card" data-cc-stats="">
          <h2 style={{ marginBottom: 8 }}>Le tue statistiche</h2>
          <div className="kv"><span>Partite completate</span><b>{s.n}</b></div>
          <div className="kv"><span>Circuiti indovinati</span><b>{s.won}</b></div>
          <div className="kv"><span>Percentuale di successo</span><b>{pct(s.pct)}</b></div>
          {s.rows.map(r => <div key={r.id} data-cc-stat={r.id} style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line)" }}><b style={{ fontSize: 16 }}>{r.name}</b><p style={{ fontSize: 14 }}>{r.n} {r.n === 1 ? "completata" : "completate"}, {pct(r.pct)} indovinate, media tentativi {avg(r.avg)}</p></div>)}
        </div>
        <SaveState store={store} />
      </div>
      {levels}
      {open === "help" && <Help who={who} onClose={close} />}
      {open === "replace" && <Confirm title="Iniziare una nuova partita?" text="La partita salvata si perde. Le partite non finite non contano nelle statistiche." yes="Nuova partita" onYes={() => setOpen("levels")} onClose={close} />}
    </>;
  }

  const c = byId(g.answer), picked = sel && byId(sel), used = g.phase === "won" ? g.tries : g.step;
  return <>
    <Top title="Circuit Challenge" onBack={() => setPage("hub")} right={help} />
    <div className="body scrollcol" data-cc-game={g.phase}>
      <div className="card">
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ flex: 1 }}><div className="lv">{CC.levelOf(g.level).name}</div><h2 data-cc-head="" role="status">{playing ? `Rivelazione ${g.step} di 6` : g.phase === "won" ? `Indovinato in ${g.tries}/6` : "Circuito rivelato"}</h2></div>
          <button type="button" className="ib" data-cc-expand="" aria-label="Ingrandisci il tracciato a tutto schermo" onClick={() => setOpen("zoom")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg></button>
        </div>
        <div className="bar" aria-hidden="true">{[1, 2, 3, 4, 5, 6].map(i => <i key={i} className={i <= used ? "on" : ""} />)}</div>
        <div style={{ height: 250, marginTop: 14 }}><Track g={g} /></div>
        {!playing && <div data-cc-answer="" style={{ marginTop: 14, textAlign: "center" }}><h2>{c.name}</h2><p>{c.place}, {c.country}</p></div>}
      </div>
      <div className="stack">
        {playing ? <>
          <button type="button" className="b2" data-cc-pick="" aria-haspopup="dialog" onClick={() => setOpen("pick")} style={{ textAlign: "left", fontWeight: 600 }}><small style={{ display: "block", color: "var(--a)", fontSize: 13 }}>La tua risposta</small>{picked ? `${picked.place} (${picked.name})` : "Scegli circuito"}</button>
          <button type="button" className="b1" data-cc-confirm="" disabled={!sel} onClick={() => send({ type: "guess", id: sel })}>Conferma risposta</button>
          <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap" }}>
            {g.step < CC.STEPS && <button type="button" className="lk" data-cc-more="" onClick={() => send({ type: "reveal" })}>Rivela di più</button>}
            <button type="button" className="lk" data-cc-giveup="" style={g.step < CC.STEPS ? { color: "var(--muted)" } : undefined} onClick={() => setOpen("giveUp")}>Rivela risposta</button>
          </div>
        </> : <>
          <button type="button" className="b1" data-cc-again="" onClick={() => begin(g.level)}>Gioca ancora</button>
          <button type="button" className="b2" data-cc-change="" onClick={() => setOpen("levels")}>Cambia difficoltà</button>
        </>}
        <SaveState store={store} />
      </div>
    </div>
    {open === "zoom" && <ZoomView g={g} onClose={close} />}
    {open === "pick" && <Picker tried={g.tried} value={sel} onPick={id => { setSel(id); setOpen(null); }} onClose={close} />}
    {open === "giveUp" && <Confirm title="Rivelare la risposta?" text="Stai per terminare la partita senza successo. Conterà nelle statistiche." yes="Rivela risposta" onYes={() => send({ type: "giveUp" })} onClose={close} />}
    {open === "help" && <Help who={who} onClose={close} />}
    {levels}
  </>;
}
