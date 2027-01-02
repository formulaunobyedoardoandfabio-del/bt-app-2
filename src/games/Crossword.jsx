// Cruciverba della settimana: schermate. Regole in src/games/crossword.js, parole in src/games/crossword-bank.js.
import React, { useEffect, useRef, useState } from "react";
import { fx } from "../services/fx";
import { Icon, nowMs, useBack } from "../App";
import X from "./crossword";
import { Confirm, SaveState, Top, whereSaved } from "./ui";
import Zoom from "./zoom";
import { useZoom } from "./useZoom";

const WEEKS = 4;
const KEYS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const levelName = id => X.LEVELS.find(l => l.id === id).name;
const rc = k => k.split(",").map(Number);   // "riga,colonna" → numeri

function Board({ p, s, onCell }) {
  const w = X.wordAt(p, s.cell, s.dir);
  return (
    <svg data-cw-grid="" viewBox={`-.05 -.05 ${p.cols + .1} ${p.rows + .1}`} role="group" aria-label={`Griglia di ${p.rows} righe e ${p.cols} colonne`} style={{ display: "block", width: "100%", height: "100%" }}>
      {Object.keys(p.letters).map(k => {
        const [r, c] = rc(k), on = k === s.cell, inW = w.cells.includes(k), lock = X.locked(p, s, k), bad = X.wrong(p, s, k);
        const fill = on ? "#E5B82A" : lock ? "#1F6B3E" : bad ? "#8E1F18" : inW ? "#F4F4F5" : "#30313A", ink = on || (inW && !lock && !bad) ? "#17130A" : "#fff";
        return (
          <g key={k} data-cw-cell={k} data-cw-on={on ? "" : undefined} data-cw-word={inW ? "" : undefined} data-cw-lock={lock ? "" : undefined} data-cw-bad={bad ? "" : undefined} role="button" aria-label={`Riga ${r + 1}, colonna ${c + 1}: ${s.fill[k] || "vuota"}${bad ? ", sbagliata" : ""}`} onClick={() => onCell(k)} style={{ cursor: "pointer" }}>
            <rect x={c + .02} y={r + .02} width=".96" height=".96" rx=".08" fill={fill} />
            {p.numbers[k] && <text x={c + .09} y={r + .3} fontSize=".27" fontWeight="700" fill={ink}>{p.numbers[k]}</text>}
            <text x={c + .53} y={r + .78} fontSize=".62" fontWeight="800" textAnchor="middle" fill={ink}>{s.fill[k] || ""}</text>
            {bad && <path d={`M${c + .12} ${r + .88}h.76`} stroke={on ? "#8E1F18" : "#FF8A80"} strokeWidth=".06" />}
          </g>
        );
      })}
    </svg>
  );
}

function Play({ p, saved, store, onSave, onBack }) {
  const [s, setS] = useState(() => (X.valid(p, saved) ? saved : X.start(p)));
  const [ask, setAsk] = useState(false);
  const ref = useRef(s); ref.current = s;
  // Zoom della griglia: toccando una casella o cambiando parola si ingrandisce quella parola; scrivendo si segue la casella
  // scelta; con due dita si decide da sé. Alla fine si torna a vedere tutto.
  const [aim, setAim] = useState(null), zm = useZoom(size => Zoom.grid(size, p.cols, p.rows), () => { if (big.current) setAim({ word: true }); }), big = useRef(false);   // un indizio più lungo stringe la griglia: la parola si rimette nel riquadro
  big.current = zm.moved;
  useEffect(() => {
    if (!aim) return; const a = ref.current, on = rc(a.cell);
    zm.glide((z, size, min) => (aim.word ? Zoom.toWord(size, p.cols, p.rows, X.wordAt(p, a.cell, a.dir).cells.map(rc), on, min) : Zoom.toCell(z, size, p.cols, p.rows, on)));
  }, [aim]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.phase === "done") zm.reset(); }, [s.phase]);   // eslint-disable-line react-hooks/exhaustive-deps
  const done = s.phase === "done", w = X.wordAt(p, s.cell, s.dir), i = p.words.indexOf(w), { week } = X.weekLabel(p.week);
  const send = e => {
    const a = ref.current, n = X.reduce(p, a, e), word = e.type === "select" || e.type === "word";
    if (word || (n !== a && (e.type === "letter" || e.type === "back"))) setAim({ word });
    if (n === a) return;
    ref.current = n; setS(n);
    if (n.phase === "done") { fx.play("done"); fx.buzz("success"); } else if (n.errors > a.errors) fx.buzz("error"); else if (n.ok.length > a.ok.length) { fx.play("tick"); fx.buzz("light"); }
  };
  // Il tempo corre solo con la pagina visibile; si salva a ogni mossa e quando si esce, non a ogni secondo.
  useEffect(() => { if (done) return undefined; const t = setInterval(() => { if (!document.hidden) send({ type: "tick", ms: 1000 }); }, 1000); return () => clearInterval(t); }, [done]);   // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } onSave(ref.current, true); }, [s.fill, s.cell, s.dir, s.phase, s.errors, s.hints]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const keep = () => onSave(ref.current); window.addEventListener("pagehide", keep); return () => { window.removeEventListener("pagehide", keep); keep(); }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || ask) return;
      if (/^[a-zA-Z]$/.test(e.key)) send({ type: "letter", l: e.key.toUpperCase() });
      else if (e.key === "Backspace") { e.preventDefault(); send({ type: "back" }); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [ask]);   // eslint-disable-line react-hooks/exhaustive-deps
  const again = () => { const n = X.start(p); ref.current = n; setS(n); setAsk(false); };
  const go = d => send({ type: "word", i: (i + d + p.words.length) % p.words.length });
  return <>
    <Top title={p.title} onBack={onBack} right={!done && <button type="button" className="lk" data-cw-hint="" disabled={s.hints >= X.HINTS || X.helped(s, i) || s.ok.includes(i)} onClick={() => send({ type: "hint" })}>Suggerimento</button>} />
    <div data-cw-play={s.phase} className="cw" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 8, padding: "0 16px 8px", overflowY: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0, fontSize: 14, color: "var(--muted)" }}>Settimana {week} - {levelName(p.level)}
          <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}><span data-cw-time="" style={{ color: "var(--text)" }}>{X.clock(s.ms)}</span><span data-cw-errors={s.errors}>{many(s.errors, "errore", "errori")}</span><span data-cw-hints={s.hints}>{s.hints}/{X.HINTS} aiuti</span></div>
        </div>
        <button type="button" className="pill" data-cw-zoom={zm.moved ? "in" : "out"} onClick={() => (zm.moved ? zm.reset() : setAim({ word: true }))}>{zm.moved ? "Vedi tutto" : "Ingrandisci"}</button>
      </div>
      {!done && <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button type="button" className="ib" aria-label="Parola precedente" onClick={() => go(-1)}><Icon name="back" size={18} /></button>
        <div data-cw-clue="" data-cw-dir={s.dir} role="status" style={{ flex: 1, minHeight: 58, display: "flex", flexDirection: "column", justifyContent: "center", padding: "8px 12px", borderRadius: 12, background: "var(--card2)", fontSize: 15, lineHeight: 1.35 }}><small style={{ fontSize: 13, color: "var(--a)" }}>{w.n} {w.dir === "h" ? "orizzontale" : "verticale"}, {w.answer.length} lettere</small>{w.clue}{X.helped(s, i) && <span data-cw-help="" style={{ display: "block", marginTop: 4, paddingTop: 4, borderTop: "1px solid var(--line)", fontSize: 14, lineHeight: 1.3, color: "var(--a)" }}>{w.hint}</span>}</div>
        <button type="button" className="ib" aria-label="Parola successiva" onClick={() => go(1)}><Icon name="chevron" size={18} /></button>
      </div>}
      <div {...zm.bind} data-cw-k={zm.z.k.toFixed(2)} style={{ flex: done ? "1 0 240px" : "1 1 200px", minHeight: 84, maxHeight: 460, overflow: "hidden", borderRadius: 10, touchAction: "none" }}><div className="zm" style={zm.style}><Board p={p} s={s} onCell={c => send({ type: "select", cell: c })} /></div></div>
      {done && <div className="card stack" data-cw-done=""><h2>Cruciverba finito</h2><p>In {X.clock(s.ms)}, con {many(s.errors, "errore", "errori")} e {many(s.hints, "suggerimento", "suggerimenti")}.</p><button type="button" className="b1" onClick={onBack}>Altri cruciverba</button><button type="button" className="b2" data-cw-again="" onClick={() => setAsk(true)}>Rigioca questo</button></div>}
      <SaveState store={store} />
    </div>
    {!done && <div className="keys" role="group" aria-label="Tastiera">{KEYS.map((row, r) => <div key={row}>
      {[...row].map(l => <button key={l} type="button" data-cw-key={l} onClick={() => send({ type: "letter", l })}>{l}</button>)}
      {r === 2 && <button type="button" className="w" data-cw-back="" aria-label="Cancella" onClick={() => send({ type: "back" })}>⌫</button>}
    </div>)}</div>}
    {ask && <Confirm title="Rigiocare da capo?" text="Lettere, tempo ed errori ripartono da zero." yes="Rigioca" onYes={again} onClose={() => setAsk(false)} />}
  </>;
}

export default function Crossword({ store, who, onBack }) {
  const [now] = useState(() => X.weekNo(nowMs()));
  const [all, setAll] = useState(() => store.get("cross") || {});
  const [id, setId] = useState(null);   // [settimana, livello]
  useBack(!!id, () => setId(null));
  const weeks = Array.from({ length: WEEKS }, (_, k) => now - k);
  const save = (s, move) => setAll(a => { const old = a[s.id]; if (!old && !move) return a; const n = { ...a, [s.id]: { ...s, at: move ? Date.now() : old.at } };   // at: ultima mossa, decide tra due telefoni
    Object.keys(n).forEach(k => { if (!weeks.includes(Number(k.split(":")[0]))) delete n[k]; }); return n; });
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } store.set("cross", all); }, [all]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (id) { const p = X.puzzle(id[0], id[1]); return <Play key={p.id} p={p} saved={all[p.id]} store={store} onSave={save} onBack={() => setId(null)} />; }
  return <>
    <Top title="Cruciverba" onBack={onBack} />
    <div className="body scrollcol" data-cw-hub="">
      <p>Ogni lunedì un cruciverba nuovo. Restano aperti gli ultimi quattro. Il suggerimento dà un secondo indizio, mai le lettere: ne hai {X.HINTS} a partita. {whereSaved(who)}</p>
      {weeks.map(n => { const l = X.weekLabel(n); return (
        <div key={n} className="card" data-cw-week={l.week} style={{ paddingBottom: 4 }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>{l.year}, settimana {l.week}</div>
          <h2 style={{ marginBottom: 10 }}>{X.themeOf(n).title}</h2>
          {X.LEVELS.map(v => { const s = all[n + ":" + v.id]; return <button key={v.id} type="button" className="rowb" data-cw-open={n + ":" + v.id} onClick={() => setId([n, v.id])}><span>{v.name}</span><i>{!s ? "Gioca" : s.phase === "done" ? "Finito in " + X.clock(s.ms) : Object.keys(s.fill).length ? "Riprendi" : "Gioca"}</i></button>; })}
        </div>
      ); })}
    </div>
  </>;
}
