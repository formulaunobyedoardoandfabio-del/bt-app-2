// Mappa a tutto schermo nell'app (5/12, Mapbox al tocco): si scarica solo quando si tocca "Mappa".
// - stagione: i GP della stagione sul globo, sotto i round da scorrere (toccandone uno la mappa ci va vicino);
// - circuito: il satellite sul circuito, con città e coordinate.
// Coordinate vere: src/data/circuit-geo.json (Jolpica).
import React, { useEffect, useMemo, useRef, useState } from "react";
import MappaGP from "./MappaGP";
import GEO from "../data/circuit-geo.json";
import INFO from "../data/circuit-info.json";
import LINES from "../data/circuit-lines.json";
import { facts as tourFacts } from "../logic/flyover";

const BG = "#07080B", LINE = "#262B36", MUTED = "#A1A7B3", FAINT = "#7C8392";
const FH = "'Titillium Web', sans-serif", FB = "'Work Sans', sans-serif";
const fmtDay = iso => { try { return new Date(String(iso).slice(0, 10) + "T12:00:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "short" }); } catch (e) { return ""; } };
const deg = (v, pos, neg) => `${Math.abs(v).toFixed(2).replace(".", ",")}° ${v >= 0 ? pos : neg}`;

// 6/12: presentazione del circuito (sopra la mappa). Animazioni solo transform e opacity, ferme con "Rimuovi animazioni".
const TOUR_CSS = `
.tour-go{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;height:44px;padding:0 18px;border:0;border-radius:22px;background:#FF1801;color:#fff;font-family:"Titillium Web",system-ui,sans-serif;font-weight:800;font-size:14px;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.45)}
.tour-go:focus-visible,.tour-x:focus-visible,[data-tour] button:focus-visible,.tour-end button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.tour-top,.tour-bottom,.tour-end{position:absolute;left:12px;right:12px;padding:12px 14px;border-radius:16px;background:rgba(7,8,11,.82);border:1px solid rgba(255,255,255,.12);color:#E9ECF1;font-family:"Titillium Web",system-ui,sans-serif;animation:tourIn .32s cubic-bezier(.2,.8,.2,1) both}
.tour-top{top:12px;display:flex;align-items:center;gap:12px;overflow:hidden}
.tour-x{width:44px;height:44px;flex:none;border-radius:22px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;display:flex;align-items:center;justify-content:center}
.tour-line{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,.1)}.tour-line i{display:block;height:100%;background:#FF1801;transform-origin:left center}
.tour-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.tour-top small,.tour-bottom small,.tour-end small{display:block;font-size:11px;font-weight:700;letter-spacing:.4px;color:#9AA1AD}
.tour-top b{display:block;font-style:italic;font-weight:900;font-size:20px;line-height:1.1;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tour-top em{display:block;font-style:normal;font-size:12.5px;color:#9AA1AD}
.tour-flag{display:flex;flex-direction:column;width:8px;height:40px;border-radius:3px;overflow:hidden;flex:none}.tour-flag i{flex:1}
.tour-bottom{bottom:34px}
.tour-fact{animation:tourFact .26s cubic-bezier(.2,.8,.2,1) both}
.tour-fact b{display:block;margin-top:2px;font-style:italic;font-weight:900;font-size:24px;line-height:1.15;color:#fff}
.tour-bar{margin-top:10px;height:4px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}
.tour-bar i{display:block;height:100%;background:#FF1801;transform-origin:left center}
.tour-row{margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:#9AA1AD}
.tour-row button{min-width:88px;height:44px;padding:0 16px;border-radius:22px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;font-family:inherit;font-weight:800;font-size:14px}
.tour-end{bottom:34px}
.tour-end b{display:block;font-style:italic;font-weight:900;font-size:22px;color:#fff}
.tour-grid{margin-top:8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tour-grid em{display:block;font-style:normal;font-weight:800;font-size:14px;color:#fff}
.tour-end .tour-again{background:#FF1801;border-color:#FF1801}
@keyframes tourIn{from{opacity:0;transform:translateY(10px)}}
@keyframes tourFact{from{opacity:0;transform:translateY(8px)}}
@media (prefers-reduced-motion:reduce){.tour-top,.tour-bottom,.tour-end,.tour-fact{animation:none}}
.tv-x{position:absolute;top:12px;right:12px;background:rgba(7,8,11,.7)}
.tour-top{right:68px}
.tv-title{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 28px;background:linear-gradient(90deg,rgba(7,8,20,.92),rgba(7,8,20,.55) 70%,rgba(7,8,20,.2));color:#fff;font-family:"Titillium Web",system-ui,sans-serif}
.tv-title>*{animation:tvIn .5s cubic-bezier(.2,.8,.2,1) both}
.tv-title .tv-bar{display:block;width:56px;height:6px;border-radius:3px;margin-bottom:14px;animation-delay:0ms}
.tv-title small{font-size:13px;font-weight:700;letter-spacing:.6px;color:#C9CFDA;animation-delay:90ms}
.tv-title b{font-style:italic;font-weight:900;font-size:42px;line-height:1.02;text-transform:uppercase;animation-delay:180ms}
.tv-title em{font-style:normal;font-size:16px;color:#C9CFDA;margin-top:6px;animation-delay:270ms}
.tv-round{position:absolute;left:50%;top:58%;transform:translate(-50%,-50%);min-width:200px;padding:12px 18px;border-radius:14px;background:rgba(10,13,38,.82);border:1px solid rgba(255,255,255,.18);color:#fff;font-family:"Titillium Web",system-ui,sans-serif;text-align:left;animation:tvPop .45s cubic-bezier(.2,.9,.25,1.15) both}
.tv-round small{display:block;font-size:13px;font-weight:700;color:#C9CFDA}
.tv-round b{display:block;font-weight:900;font-size:30px;line-height:1.05;text-transform:uppercase;letter-spacing:.5px}
.tv-stats{position:absolute;left:12px;top:50%;transform:translateY(-38%);width:min(52%,230px);display:flex;flex-direction:column;gap:12px;padding:14px 16px;border-radius:16px;background:linear-gradient(160deg,rgba(40,10,60,.86),rgba(10,13,38,.86));border:1px solid rgba(255,255,255,.14);color:#fff;font-family:"Titillium Web",system-ui,sans-serif}
.tv-stat{animation:tvIn .45s cubic-bezier(.2,.8,.2,1) both}
.tv-stat small{display:block;font-size:11px;font-weight:800;letter-spacing:.6px;color:#FF5A47;text-transform:uppercase}
.tv-stat b{display:block;font-style:italic;font-weight:900;font-size:28px;line-height:1.05}
.tv-stat em{display:block;font-style:normal;font-size:12.5px;color:#C9CFDA}
@keyframes tvIn{from{opacity:0;transform:translateX(-14px)}}
@keyframes tvPop{from{opacity:0;transform:translate(-50%,-40%) scale(.9)}}
@media (prefers-reduced-motion:reduce){.tv-title>*,.tv-stat,.tv-round{animation:none}}
`;

export default function MappaSheet({ races = [], mode = "stagione", circuitId = null, title = "", autoTour = false, onClose = () => {} }) {
  const pts = useMemo(() => {
    const nextId = (races.find(r => r.status === "LIVE") || races.find(r => r.status === "IN ARRIVO") || {}).id;
    const list = mode === "circuito" ? races.filter(r => r.circuitId === circuitId) : races;
    const out = list.filter(r => GEO[r.circuitId]).map(r => ({ id: r.id, circuit: r.circuitId, round: r.round, name: r.name, place: GEO[r.circuitId].place, lat: GEO[r.circuitId].lat, lng: GEO[r.circuitId].lng, status: r.status === "CONCLUSA" ? "done" : r.id === nextId ? "next" : "todo", race: r }));
    if (mode === "circuito" && !out.length && GEO[circuitId]) out.push({ id: circuitId, circuit: circuitId, name: title, place: GEO[circuitId].place, lat: GEO[circuitId].lat, lng: GEO[circuitId].lng, status: "next", race: null });
    return out;
  }, [races, mode, circuitId, title]);
  const [sel, setSel] = useState(() => (mode === "circuito" ? (pts[0] || {}).id : (pts.find(p => p.status === "next") || pts[pts.length - 1] || {}).id) || null);
  const closeRef = useRef(null), stripRef = useRef(null);
  useEffect(() => { if (closeRef.current) closeRef.current.focus(); }, []);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => {
    const el = stripRef.current && stripRef.current.querySelector(`[data-map-round="${sel}"]`);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "center" });
  }, [sel]);
  const p = pts.find(x => x.id === sel) || null;
  // 6/12: presentazione del circuito (giro di pista sulla mappa coi numeri veri del circuito)
  const [tour, setTour] = useState(null), [tick, setTick] = useState({ phase: null, frac: 0 });
  const canTour = !!(p && p.circuit && Array.isArray(LINES[p.circuit]));
  const info = p && p.circuit ? INFO[p.circuit] : null, fl = tourFacts(info);
  const startTour = () => { if (!canTour) return; setTick({ phase: "intro", frac: 0 }); setTour({ id: p.id, circuit: p.circuit, run: Date.now() }); };
  const onTour = e => { setTick(e); if (e.phase === "end" || e.phase === "stop") setTour(null); };
  // 19/12 (Pre-gara, "Guarda la presentazione"): aperta dal tocco, la presentazione parte da sola (aspetta la mappa pronta)
  useEffect(() => { if (autoTour) startTour(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const pick = id => { setTour(null); setTick({ phase: null, frac: 0 }); setSel(id); };
  // numeri del circuito in due pagine, come nelle grafiche TV: prima lunghezza e curve, poi record, giri e primo GP
  const byId = Object.fromEntries(fl.map(f => [f.id, f]));
  const miles = info && Number.isFinite(info.lengthKm) ? String(Math.round(info.lengthKm * 0.621371 * 1000) / 1000).replace(".", ",") + " miglia" : null;
  const page = (tick.phase === "map" ? ["lunghezza", "curve"] : tick.phase === "stats2" ? ["record", "giri", "primo"] : [])
    .filter(id => byId[id]).map(id => {
      const f = byId[id];
      if (id === "lunghezza") return { ...f, sub: miles };
      if (id === "record") { const r = info.lapRecord; return { ...f, value: r.time, sub: [r.driver, r.year].filter(Boolean).join(", ") }; }
      if (id === "giri") return { ...f, value: String(info.laps), sub: Number.isFinite(info.distanceKm) ? String(info.distanceKm).replace(".", ",") + " km di gara" : null };
      return f;
    });
  const flagA = info && info.colors && info.colors[0] ? info.colors[0] : "#FF1801";
  const year = p && p.race && p.race.date ? String(p.race.date).slice(0, 4) : "";
  return (
    <div role="dialog" aria-modal="true" aria-label={mode === "circuito" ? `Mappa di ${title}` : "Mappa della stagione"} data-map-sheet={mode}
      style={{ position: "fixed", inset: 0, zIndex: 120, background: BG, color: "#E9ECF1", display: "flex", flexDirection: "column", paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div style={{ display: tour ? "none" : "flex", alignItems: "center", gap: 10, minHeight: 56, padding: "0 8px 0 16px", borderBottom: `1px solid ${LINE}`, flex: "none" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: FH, fontWeight: 900, fontStyle: "italic", fontSize: 18, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{mode === "circuito" ? title : "Mappa della stagione"}</div>
          <div style={{ fontFamily: FB, fontSize: 12, color: MUTED }}>{mode === "circuito" ? (p ? `${p.place} · ${deg(p.lat, "N", "S")} · ${deg(p.lng, "E", "O")}` : "") : `${pts.length} Gran Premi · tocca un circuito`}</div>
        </div>
        <button ref={closeRef} type="button" className="press" data-map-close="" aria-label="Chiudi la mappa" onClick={onClose}
          style={{ width: 44, height: 44, borderRadius: 22, border: "none", background: "transparent", color: "#E9ECF1", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6l-12 12M6 6l12 12" /></svg>
        </button>
      </div>
      <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
        <MappaGP points={pts} sel={sel} onPick={pick} mode={mode} radius={0} tour={tour} onTour={onTour} />
        <style>{TOUR_CSS}</style>
        {canTour && !tour && tick.phase !== "end" && (
          <button type="button" className="press tour-go" data-tour-start={p.circuit} onClick={startTour}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>Presentazione del circuito
          </button>
        )}
        {tour && (
          <div data-tour={tick.phase || "title"} aria-live="polite">
            {tick.phase === "title" && (
              <div className="tv-title" data-tour-title="">
                <i className="tv-bar" style={{ background: flagA }} />
                <small>{year ? `Stagione ${year}` : "Presentazione"}</small>
                <b>{p.name}</b>
                <em>{p.place}</em>
              </div>
            )}
            {tick.phase === "globe" && (
              <div className="tv-round" data-tour-round="">
                <small>{p.round ? `Round ${p.round}` : "Prossimo"}</small><b>{p.place}</b>
              </div>
            )}
            {(tick.phase === "aerial" || tick.phase === "map" || tick.phase === "stats2") && (
              <div className="tour-top">
                <span className="tour-flag" aria-hidden="true">{(info && info.colors ? info.colors : ["#FF1801"]).slice(0, 3).map((c, k) => <i key={k} style={{ background: c }} />)}</span>
                <span style={{ minWidth: 0, flex: 1 }}><small>{p.round ? `Presentazione · Round ${p.round}` : "Presentazione"}</small><b>{p.name}</b><em>{p.place}</em></span>
              </div>
            )}
            {(tick.phase === "map" || tick.phase === "stats2") && page.length > 0 && (
              <div className="tv-stats" key={tick.phase} data-tour-stats={tick.phase === "map" ? "1" : "2"}>
                {page.map((f, k) => <div key={f.id} className="tv-stat" style={{ animationDelay: `${k * 110}ms` }}><small>{f.label}</small><b>{f.value}</b>{f.sub && <em>{f.sub}</em>}</div>)}
              </div>
            )}
            <button type="button" className="press tour-x tv-x" data-tour-exit="" aria-label="Esci dalla presentazione" onClick={() => { setTour(null); setTick({ phase: null, frac: 0 }); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6l-12 12M6 6l12 12" /></svg>
            </button>
          </div>
        )}
        {!tour && tick.phase === "end" && p && (
          <div className="tour-end" data-tour-end="" role="group" aria-label={"Fine della presentazione di " + p.name}>
            <small>Fine del giro</small><b>{p.name}</b>
            {fl.length > 0 && <div className="tour-grid">{fl.map(f => <span key={f.id}><small>{f.label}</small><em>{f.value}</em></span>)}</div>}
            <div className="tour-row"><button type="button" className="press tour-again" data-tour-again="" onClick={startTour}>Rivedi</button><button type="button" className="press" data-tour-close="" onClick={() => setTick({ phase: null, frac: 0 })}>Chiudi</button></div>
          </div>
        )}
      </div>
      {mode === "stagione" && !tour && (
        <div style={{ flex: "none", borderTop: `1px solid ${LINE}`, padding: "10px 0 12px" }}>
          {p && <div data-map-info={p.id} style={{ padding: "0 16px 8px", fontFamily: FB, fontSize: 12.5, color: MUTED }}>
            <b style={{ fontFamily: FH, fontSize: 15, color: "#fff" }}>{p.name}</b> · Round {p.round} · {p.place} · {fmtDay(p.race && p.race.date)}
            <span style={{ marginLeft: 6, color: p.status === "done" ? "#34D399" : p.status === "next" ? "#60A5FA" : FAINT, fontWeight: 700 }}>{p.status === "done" ? "Concluso" : p.status === "next" ? "Prossimo" : "In programma"}</span>
          </div>}
          <div ref={stripRef} role="list" aria-label="Gran Premi della stagione" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 16px", scrollbarWidth: "none" }}>
            {pts.map(q => (
              <button key={q.id} type="button" role="listitem" className="press" data-map-round={q.id} aria-pressed={q.id === sel ? "true" : "false"} onClick={() => pick(q.id)}
                style={{ flex: "none", width: 132, minHeight: 56, textAlign: "left", padding: "8px 10px", borderRadius: 12, background: "#0D0F14", border: `1px solid ${q.id === sel ? "#fff" : LINE}`, color: "#E9ECF1" }}>
                <span style={{ display: "block", fontFamily: FB, fontSize: 10, fontWeight: 700, color: FAINT }}>R{q.round} · {fmtDay(q.race && q.race.date)}</span>
                <span style={{ display: "block", fontFamily: FH, fontWeight: 700, fontSize: 13.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{q.place}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
