// Allenamento (2/1/2027, Edoardo: "giochi o difficoltà dell'app per i nuovi tifosi"): 8 spiegazioni, si sceglie la parola
// giusta. La difficoltà segue il livello dell'account. Non dà punti e non entra in nessuna classifica, così chi ha
// domande più facili non passa davanti agli altri; serve a imparare e a far crescere il livello.
import React, { useEffect, useRef, useState } from "react";
import { fx } from "../services/fx";
import Level from "../logic/level";
import TermQuiz from "../logic/term-quiz";
import { byId, titleOf } from "../logic/glossary";
import { C, F_BODY, F_HEAD, GameHeader, TIMING, alpha } from "../App";

export default function Allenamento({ level = 1, onDone = null, onLevel = null, onBack }) {
  const [lv, setLv] = useState(level);          // il livello della partita in corso: se cambia, vale dalla prossima
  const [qs, setQs] = useState(() => TermQuiz.round(level));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);       // risposta data; "" = tempo finito
  const [wrong, setWrong] = useState([]);
  const [left, setLeft] = useState(qs[0].secs);
  const nextRef = useRef(null), sent = useRef(false);
  const q = qs[i], end = i >= qs.length, ok = qs.length - wrong.length;
  const answer = id => {
    if (pick != null) return;
    const right = id === q.answer;
    setPick(id);
    if (!right) setWrong(w => [...w, q.id]);
    fx.play(right ? "done" : "tick"); fx.buzz(right ? "success" : "error");
  };
  useEffect(() => {
    if (end || pick != null || !q.secs) return undefined;
    if (left <= 0) { answer(""); return undefined; }
    const t = setTimeout(() => setLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, pick, i, end]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pick != null && nextRef.current) nextRef.current.focus({ preventScroll: true }); }, [pick]);
  useEffect(() => { if (end && !sent.current) { sent.current = true; if (onDone) onDone({ ok, tot: qs.length }); } }, [end]);   // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => { const n = i + 1; setPick(null); setI(n); if (qs[n]) setLeft(qs[n].secs); };
  const again = () => { const r = TermQuiz.round(level); sent.current = false; setLv(level); setQs(r); setI(0); setPick(null); setWrong([]); setLeft(r[0].secs); };
  const big = { width: "100%", minHeight: 50, padding: "12px 16px", borderRadius: 14, background: C.accent, fontFamily: F_HEAD, fontWeight: 800, fontStyle: "italic", fontSize: 15, color: "#fff" };
  const term = q && byId(q.answer);
  return (
    <div className="scrollcol" data-train="" data-train-level={lv} style={{ height: "100%" }}>
      <GameHeader title="ALLENAMENTO" sub="Impara le parole delle gare. Non dà punti e non entra in nessuna classifica." onBack={onBack} />
      <div style={{ padding: "0 16px 28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0 14px" }}>
          <span style={{ flex: 1, fontFamily: F_BODY, fontSize: 13, color: C.muted }}>Livello: <b style={{ color: C.text }}>{Level.LEVELS[lv].name}</b></span>
          {onLevel && <button className="press" data-train-change="" onClick={onLevel} style={{ minHeight: 44, padding: "0 14px", borderRadius: 12, background: C.card, border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12.5, color: C.text }}>Cambia</button>}
        </div>
        {!end ? <>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontFamily: F_BODY, fontSize: 13, color: C.muted, fontVariantNumeric: "tabular-nums" }}>
            <span data-train-step="">{i + 1} di {qs.length}</span>
            {q.secs ? <span data-train-time="" style={{ color: left <= 3 && pick == null ? TIMING.yellow : C.muted }}>{left} s</span> : <span>Senza tempo</span>}
          </div>
          <div style={{ padding: 16, borderRadius: 18, background: C.card, border: `1px solid ${C.border}`, marginBottom: 12 }}>
            <div style={{ fontFamily: F_BODY, fontSize: 13, color: C.muted, marginBottom: 6 }}>Di cosa si parla?</div>
            <p data-train-text="" style={{ margin: 0, fontFamily: F_BODY, fontSize: 16, lineHeight: 1.5, color: C.text }}>{q.text}</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {q.options.map(o => {
              const right = pick != null && o.id === q.answer, bad = pick === o.id && !right;
              return (
                <button key={o.id} className="press" data-train-opt={o.id} disabled={pick != null} onClick={() => answer(o.id)}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 52, padding: "10px 16px", borderRadius: 14, textAlign: "left", background: right ? alpha("#3DD56D", .16) : bad ? alpha("#FF5A5F", .16) : C.card, border: `1.5px solid ${right ? "#3DD56D" : bad ? "#FF5A5F" : C.border}`, fontFamily: F_BODY, fontWeight: 700, fontSize: 15, color: C.text }}>
                  <span>{o.label}</span>{right ? <span style={{ fontSize: 13, color: "#3DD56D" }}>Giusta</span> : bad ? <span style={{ fontSize: 13, color: "#FF5A5F" }}>Sbagliata</span> : null}
                </button>
              );
            })}
          </div>
          {pick != null && <div style={{ marginTop: 14 }}>
            <p role="status" data-train-result="" style={{ margin: "0 0 10px", fontFamily: F_BODY, fontSize: 14, lineHeight: 1.5, color: C.text }}>{pick === q.answer ? "Giusto" : pick === "" ? "Tempo finito" : "Non è questa"}: <b>{titleOf(term)}</b>, cioè {term.simple}.</p>
            <button ref={nextRef} className="press" data-train-next="" onClick={next} style={big}>{i + 1 < qs.length ? "Avanti" : "Vedi il risultato"}</button>
          </div>}
        </> : (
          <div data-train-end="" style={{ textAlign: "center", paddingTop: 10 }}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 44, color: C.text }}>{ok} su {qs.length}</div>
            <p style={{ margin: "6px 0 18px", fontFamily: F_BODY, fontSize: 14, color: C.muted, lineHeight: 1.5 }}>{wrong.length ? "Da ripassare:" : "Tutte giuste."}</p>
            {wrong.map(id => { const g = byId(id); return (
              <div key={id} data-train-review={id} style={{ marginBottom: 8, padding: "12px 14px", borderRadius: 14, textAlign: "left", background: C.card, border: `1px solid ${C.border}` }}>
                <b style={{ fontFamily: F_HEAD, fontSize: 15, color: C.text }}>{titleOf(g)}</b>
                <div style={{ marginTop: 3, fontFamily: F_BODY, fontSize: 13.5, lineHeight: 1.45, color: C.muted }}>{g.text}</div>
              </div>
            ); })}
            <button className="press" data-train-again="" onClick={again} style={{ ...big, marginTop: 10 }}>Ancora</button>
          </div>
        )}
      </div>
    </div>
  );
}
