// Pezzi comuni dei minigiochi del Garage: stile (nero con accento ambra), intestazione, finestre, stato del salvataggio.
import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon, useBack } from "../App";

export const GAMES_CSS = `
.gm{--a:#E5B82A;--ink:#17130A;--card:#121318;--card2:#1B1C22;--line:#2A2B33;--text:#F4F4F5;--muted:#A9A9B2;--red:#FF3B30;--ok:#1F8A4C;--f:"Titillium Web",system-ui,sans-serif;position:relative;height:100%;display:flex;flex-direction:column;overflow:hidden;background:#000;color:var(--text);font-family:var(--f)}
.gm *{box-sizing:border-box}
.gm button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.gm button:disabled{cursor:default}
.gm :focus-visible{outline:2px solid #fff;outline-offset:2px}
.gm .top{display:flex;align-items:center;gap:10px;flex:none;padding:4px 12px 8px}
.gm .top h1{flex:1;min-width:0;margin:0;font:italic 900 20px/1.15 var(--f)}
.gm .ib{width:44px;height:44px;display:grid;place-items:center;flex:none;border:0;border-radius:12px;background:var(--card2)}
.gm .lk{min-height:44px;padding:0 10px;border:0;background:none;color:var(--a);font-weight:700;font-size:15px}
.gm .lk:disabled{color:var(--muted);opacity:.6}
.gm .body{flex:1;min-height:0;overflow-y:auto;padding:0 16px 24px;display:flex;flex-direction:column;gap:12px}
.gm .card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px}
.gm h2{margin:0;font:800 19px/1.25 var(--f)}
.gm p{margin:0;font-size:15px;line-height:1.5;color:var(--muted)}
.gm .b1,.gm .b2,.gm .bd{display:block;width:100%;min-height:50px;padding:10px 16px;border-radius:14px;font-weight:800;font-size:16px;border:1px solid transparent}
.gm .b1{background:var(--a);color:var(--ink)}.gm .b1:disabled{background:var(--card2);color:var(--muted)}
.gm .b2{background:transparent;border-color:#45464F}
.gm .bd{background:#C9281F;color:#fff}
.gm .stack{display:flex;flex-direction:column;gap:10px}
.gm .kv{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:5px 0;font-size:15px;color:var(--muted)}
.gm .kv b{font-size:20px;color:var(--text);font-variant-numeric:tabular-nums}
.gm .rowb{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:54px;padding:8px 0;border:0;border-top:1px solid var(--line);background:none;text-align:left;font-size:16px;font-weight:700}
.gm .rowb small{display:block;margin-top:2px;font-weight:500;font-size:13px;color:var(--muted)}
.gm .rowb i{font-style:normal;font-size:14px;color:var(--a);white-space:nowrap}
.gm .rowb:disabled{opacity:.5}
.gm .grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gm .kpi{padding:14px}.gm .kpi b{display:block;font-size:22px;font-variant-numeric:tabular-nums}.gm .kpi span{font-size:13px;color:var(--muted)}
.gm .save{min-height:20px;text-align:center;font-size:13px;color:var(--muted)}
.gm .scr{position:absolute;inset:0;z-index:30;display:flex;align-items:flex-end;background:rgba(0,0,0,.72)}
.gm .scr.mid{align-items:center;padding:20px}
.gm .sh{width:100%;max-height:88%;display:flex;flex-direction:column;gap:12px;padding:18px 16px 20px;overflow-y:auto;border-radius:22px 22px 0 0;background:#16171D;border:1px solid var(--line)}
.gm .mid .sh{border-radius:20px}
.gm .scr.tall .sh{height:100%;max-height:none;padding-top:10px;overflow:hidden;border:0;border-radius:0}
.gm .pair{display:flex;gap:10px}.gm .pair .b2{flex:1 1 0;min-width:0;padding:10px 8px}
.gm .pill{flex:none;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #45464F;background:transparent;font-weight:700;font-size:14px;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.gm .zm{transition:none!important}}
.gm .in{width:100%;height:50px;padding:0 14px;border-radius:12px;border:1px solid #45464F;background:#08080B;color:var(--text);font:600 16px var(--f)}
.gm .bar{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-top:10px}.gm .bar i{height:5px;border-radius:3px;background:#33343D}.gm .bar i.on{background:var(--a)}
.gm .lv{color:var(--a);font-weight:700;font-size:14px}
.gm .lights{display:flex;justify-content:center;gap:10px;margin-bottom:16px}.gm .lights i{width:42px;height:42px;border-radius:50%;background:#0A0A0D;border:2px solid #3A3B44}.gm .lights i.on{background:#E5261C;border-color:#FF8A80}
.gm .pad{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:100%;min-height:170px;border-radius:18px;border:2px solid var(--a);background:#1A160A;font-weight:900;font-size:20px;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.gm .pad.wait{border-color:var(--red);background:#220B0A;color:#FF6A60}
.gm .pad.go{border-color:#3DD56D;background:#0B2214;color:#6BE795}
.gm .keys{flex:none;padding:8px 6px 10px;background:#0C0D11;border-top:1px solid var(--line);touch-action:manipulation}
.gm .keys div{display:flex;justify-content:center;gap:5px;margin-bottom:6px}
.gm .keys button{flex:1 1 0;max-width:42px;height:46px;padding:0;border:0;border-radius:8px;background:#2A2B33;font-weight:700;font-size:18px}
.gm .keys button.w{max-width:64px;flex-grow:1.6}
/* telefoni bassi: tasti un po' più corti e niente riga "Salvato" (resta se qualcosa non va), così la griglia ha più spazio */
@media (max-height:700px){.gm .keys{padding:6px 6px 4px}.gm .keys div{margin-bottom:4px}.gm .keys button{height:40px}.gm .cw .save:not([data-gm-save=error]){display:none}}
@media (max-height:600px){.gm .keys div{margin-bottom:3px}.gm .keys button{height:36px}}
`;

export function Top({ title, onBack, right }) {
  return <div className="top"><button type="button" className="ib" aria-label="Indietro" onClick={onBack}><Icon name="back" size={20} /></button><h1>{title}</h1>{right}</div>;
}

// Quanti pixel del riquadro copre la tastiera del telefono (0 se è chiusa o se la pagina si è già ristretta da sola).
function useKeyboard(ref) {
  const [h, setH] = useState(0);
  useEffect(() => {
    const v = window.visualViewport; if (!v) return undefined;
    const f = () => { if (!ref.current) return; const c = Math.round(ref.current.getBoundingClientRect().bottom - v.offsetTop - v.height); setH(c < 80 || v.scale > 1.01 ? 0 : c); };
    f(); v.addEventListener("resize", f); v.addEventListener("scroll", f);
    return () => { v.removeEventListener("resize", f); v.removeEventListener("scroll", f); };
  }, [ref]);
  return h;
}

// mid: al centro; tall: a tutta altezza, col tasto per chiudere (per le finestre dove si scrive).
export function Sheet({ title, onClose, children, mid = false, tall = false, attr = {} }) {
  const box = useRef(null), scr = useRef(null), kb = useKeyboard(scr);
  useBack(true, onClose);
  useEffect(() => { const was = document.activeElement; if (box.current) box.current.focus({ preventScroll: true }); return () => { if (was && was.isConnected && was.focus) was.focus({ preventScroll: true }); }; }, []);
  return (
    <div ref={scr} data-gm-kb={kb || undefined} className={"scr" + (mid ? " mid" : tall ? " tall" : "")} style={kb ? { paddingBottom: kb } : undefined} onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <div ref={box} tabIndex={-1} className="sh" role="dialog" aria-modal="true" aria-label={title} {...attr} style={{ outline: "none" }}>
        {tall ? <div style={{ display: "flex", alignItems: "center", gap: 10 }}><h2 style={{ flex: 1 }}>{title}</h2><button type="button" className="ib" aria-label="Chiudi" onClick={onClose}><Icon name="close" size={16} /></button></div> : <h2>{title}</h2>}
        {children}
      </div>
    </div>
  );
}

export const whereSaved = who => (who ? "Partite e statistiche si salvano nel tuo account: le ritrovi su ogni telefono. Senza rete restano qui e partono la prossima volta." : "Da ospite le partite restano solo su questo telefono. Con un account le ritrovi ovunque.");

export function Confirm({ title, text, yes, onYes, onClose }) {
  return <Sheet mid title={title} onClose={onClose} attr={{ "data-gm-confirm": "" }}><p>{text}</p><button type="button" className="b2" onClick={onClose}>Annulla</button><button type="button" className="bd" data-gm-yes="" onClick={onYes}>{yes}</button></Sheet>;
}

const SAVE = { saved: "Salvato", saving: "Salvataggio...", error: "Non salvato: la memoria del telefono non risponde" };
export function SaveState({ store }) {
  const s = useSyncExternalStore(store.subscribe, store.status, store.status);
  return <div className="save" role="status" data-gm-save={s}>{SAVE[s]}</div>;
}
