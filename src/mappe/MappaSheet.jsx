// Mappa a tutto schermo nell'app (5/12, Mapbox al tocco): si scarica solo quando si tocca "Mappa".
// - stagione: i GP della stagione sul globo, sotto i round da scorrere (toccandone uno la mappa ci va vicino);
// - circuito: il satellite sul circuito, con città e coordinate.
// Coordinate vere: src/data/circuit-geo.json (Jolpica).
import React, { useEffect, useMemo, useRef, useState } from "react";
import MappaGP from "./MappaGP";
import GEO from "../data/circuit-geo.json";

const BG = "#07080B", LINE = "#262B36", MUTED = "#A1A7B3", FAINT = "#7C8392";
const FH = "'Titillium Web', sans-serif", FB = "'Work Sans', sans-serif";
const fmtDay = iso => { try { return new Date(String(iso).slice(0, 10) + "T12:00:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "short" }); } catch (e) { return ""; } };
const deg = (v, pos, neg) => `${Math.abs(v).toFixed(2).replace(".", ",")}° ${v >= 0 ? pos : neg}`;

export default function MappaSheet({ races = [], mode = "stagione", circuitId = null, title = "", onClose = () => {} }) {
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
  return (
    <div role="dialog" aria-modal="true" aria-label={mode === "circuito" ? `Mappa di ${title}` : "Mappa della stagione"} data-map-sheet={mode}
      style={{ position: "fixed", inset: 0, zIndex: 120, background: BG, color: "#E9ECF1", display: "flex", flexDirection: "column", paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 56, padding: "0 8px 0 16px", borderBottom: `1px solid ${LINE}`, flex: "none" }}>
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
        <MappaGP points={pts} sel={sel} onPick={setSel} mode={mode} radius={0} />
      </div>
      {mode === "stagione" && (
        <div style={{ flex: "none", borderTop: `1px solid ${LINE}`, padding: "10px 0 12px" }}>
          {p && <div data-map-info={p.id} style={{ padding: "0 16px 8px", fontFamily: FB, fontSize: 12.5, color: MUTED }}>
            <b style={{ fontFamily: FH, fontSize: 15, color: "#fff" }}>{p.name}</b> · Round {p.round} · {p.place} · {fmtDay(p.race && p.race.date)}
            <span style={{ marginLeft: 6, color: p.status === "done" ? "#34D399" : p.status === "next" ? "#60A5FA" : FAINT, fontWeight: 700 }}>{p.status === "done" ? "Concluso" : p.status === "next" ? "Prossimo" : "In programma"}</span>
          </div>}
          <div ref={stripRef} role="list" aria-label="Gran Premi della stagione" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 16px", scrollbarWidth: "none" }}>
            {pts.map(q => (
              <button key={q.id} type="button" role="listitem" className="press" data-map-round={q.id} aria-pressed={q.id === sel ? "true" : "false"} onClick={() => setSel(q.id)}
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
