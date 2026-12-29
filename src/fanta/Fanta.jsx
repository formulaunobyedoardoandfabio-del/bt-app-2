// FantaF1 (squadra, mercato, pronostici, leghe): spostato da App.jsx il 30/11 per alleggerire l'avvio.
// Si carica con React.lazy (pezzo "fanta"), e App.jsx lo scarica da solo poco dopo l'avvio, così il tab si apre subito.
// Quello che usa da App.jsx arriva dagli export in fondo ad App.jsx.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ClassificaLega from "./ClassificaLega";
import DeltaPoints from "./DeltaPoints";
import { qZones, zoneOf } from "../logic/qzones";
import BtLogic from "../logic/bt-logic";
import { fx } from "../services/fx";
import BtElo from "../logic/elo";
import FO from "../logic/fantaoscar";
import CIRCUITS from "../data/circuits.json";
import { TypeText } from "../ui/effetti";
import DriverLines from "../data/driver-lines";
import { C, CarSilhouette, DRIVERS, DriverFace, EntityPicker, F_BODY, F_HEAD, Headshot, Icon, MEDAL, NumPad, Podium, PremiumLockCard, RollNumber, SESSION_DEL, TEAMS, TIMING, TREND_DOWN, TREND_UP, alpha, camAvail, copyText, driverById, fmtRome, madeTag, nativeShareKind, nfcPlug, nowMs, predLabel, sessionLabelIt, shareNative, teamById, trendStyle, useBack, useCommonsPhoto } from "../App";
   // 15/11: frasi dei piloti nella scelta stile chess.com
const { driverLine } = DriverLines;
const FANTASY_SOURCE = "Prezzi e punti del gioco ufficiale F1 Fantasy dopo il GP dell'Azerbaigian (30/09/2026)";

const fmtPts = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " pt";
const initialsOf = u => String(u.me ? "Tu" : (u.nick || u.name || "?")).replace("@", "").split(/[ ._]+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
function UserFigure({ user, place }) {
  const s = place === 1 ? 60 : 50;
  return <span aria-hidden="true" style={{ width: s, height: s, borderRadius: "50%", background: user.color, border: `3px solid ${MEDAL[place]}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_HEAD, fontWeight: 900, fontSize: Math.round(s * .34), color: "#fff", boxSizing: "border-box" }}>{initialsOf(user)}</span>;
}

/* ── FANTAF1 COME F1 FANTASY ───────────────────────────────────────── */
const fmtM = (v, dec = false) => { const r = Math.round((Number(v) || 0) * 10) / 10; return "$" + (dec || r % 1 ? r.toFixed(1) : String(r)) + "M"; };
function PriceChange({ v, size = 11 }) {
  if (v == null || v === "" || !isFinite(Number(v))) return null;
  const n = Number(v);
  if (!n) return <span data-price-change="same" className="trend-same" aria-label="prezzo uguale dopo l'ultima gara" style={trendStyle(size, C.dim)}>–</span>;
  const up = n > 0;
  return <span data-price-change={up ? "up" : "down"} className={up ? "trend-up" : "trend-down"} aria-label={(up ? "prezzo salito di " : "prezzo sceso di ") + fmtM(Math.abs(n), true)} style={trendStyle(size, up ? TREND_UP : TREND_DOWN)}>{up ? "▲" : "▼"}{fmtM(Math.abs(n), true)}</span>;
}
const cardName = d => d.name.replace(/ (.+)$/, (m, sur) => " " + sur.toUpperCase());   // "K. ANTONELLI", come sulle carte di F1 Fantasy
// Contorno del tracciato, per l'intestazione della squadra.
function MiniTrack({ circuitId, width = 96 }) {
  const c = CIRCUITS[circuitId];
  if (!c) return null;
  return <svg viewBox="0 0 1600 900" width={width} height={Math.round(width * 900 / 1600)} aria-hidden="true"><polygon points={c.pts} fill="none" stroke="#fff" strokeWidth="38" strokeLinejoin="round" /></svg>;
}

// Parc fermé (G21): quando si chiudono la squadra del FantaF1 o un pronostico, un telo in carbonio scende sopra con
// "PARC FERMÉ" e l'ora della chiusura (transform, R4; con "Rimuovi animazioni" è già giù, R5). liftable: la squadra si
// può guardare alzando il telo; resta giù una striscia per riabbassarlo.
const CARBON_BG = "repeating-linear-gradient(45deg, rgba(255,255,255,.055) 0 2px, rgba(255,255,255,0) 2px 6px), repeating-linear-gradient(-45deg, rgba(0,0,0,.5) 0 2px, rgba(0,0,0,0) 2px 6px), linear-gradient(180deg, #2A2A31 0%, #111116 100%)";
const PARC_STRIP = 34;   // px del telo che restano giù quando lo si alza
function ParcFerme({ kind, at, liftable = false, compact = false }) {
  const [up, setUp] = useState(false);
  const when = at ? `Chiusa ${fmtRome(at)}, ora italiana` : "Chiusa";
  return (
    <div data-parc-ferme={kind} data-state={up ? "up" : "down"} className="parc-ferme" role="status" aria-label={`Parc fermé. ${when}`}
      style={{ position: "absolute", inset: 0, zIndex: 4, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: compact ? 2 : 6, padding: compact ? "6px 10px" : "12px 14px", background: CARBON_BG, borderRadius: compact ? 10 : 0, boxShadow: "inset 0 -10px 18px rgba(0,0,0,.45)", textAlign: "center", transform: up ? `translateY(calc(-100% + ${PARC_STRIP}px))` : "translateY(0px)" }}>
      <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, background: "repeating-linear-gradient(-45deg, #F2C230 0 7px, #111 7px 14px)" }} />
      <span style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: compact ? 15 : 26, letterSpacing: compact ? 1.5 : 3, color: "#fff", textShadow: "0 2px 6px rgba(0,0,0,.6)" }}>PARC FERMÉ</span>
      <span style={{ fontFamily: F_BODY, fontWeight: 600, fontSize: compact ? 11 : 12.5, color: "#D6D5DA" }}>{when}</span>
      {liftable && (up
        ? <button className="press" aria-label="Copri la squadra con il telo" onClick={() => setUp(false)}
            style={{ position: "absolute", left: 0, right: 0, bottom: 4, height: PARC_STRIP - 4, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: "#fff", letterSpacing: .4 }}>PARC FERMÉ · copri la squadra</button>
        : <button className="press" aria-label="Alza il telo e guarda la squadra" onClick={() => setUp(true)}
            style={{ marginTop: 10, padding: "9px 16px", borderRadius: 999, background: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.28)", fontFamily: F_HEAD, fontWeight: 800, fontSize: 12.5, color: "#fff" }}>Guarda la squadra</button>)}
    </div>
  );
}

// Carta del FantaF1 che si gira in 3D (G23): davanti il pilota (o la scuderia) e il prezzo; toccandola si gira e dietro
// ci sono i numeri veri che l'app ha già: punti FantaF1 della stagione, quotazione con la variazione, posizione e punti
// nel mondiale. Dal retro "Cambia" apre la scelta (con la squadra chiusa è spento).
function FantaSlot({ kind, index, id, stats, boost, locked, standings, onOpen, onRemove, onBoost }) {
  const [flip, setFlip] = useState(false);
  const ph = useCommonsPhoto(kind === "drivers" ? "drivers" : "cars", id);   // G30: pilota o monoposto veri
  useEffect(() => { setFlip(false); }, [id]);
  const isD = kind === "drivers";
  const d = isD && id ? driverById(id) : null;
  const t = isD ? (d && teamById(d.teamId)) : (id && teamById(id));
  const row = id ? stats[kind][id] : null;
  if (!id || !t) return (
    <button data-fanta-add={kind + ":" + index} className="press" onClick={onOpen} disabled={locked} aria-label={isD ? "Aggiungi un pilota" : "Aggiungi una scuderia"}
      style={{ minHeight: isD ? 122 : 112, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, border: "1px dashed rgba(255,255,255,.18)", background: "rgba(255,255,255,.02)", opacity: locked ? .5 : 1 }}>
      <span style={{ width: 38, height: 38, borderRadius: "50%", background: "#050507", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="plus" size={18} color="#fff" sw={2.2} /></span>
      <span style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 12.5, color: C.text }}>{isD ? "Aggiungi pilota" : "Aggiungi scuderia"}</span>
    </button>
  );
  const label = isD ? d.full : t.name;
  const champ = ((standings && (isD ? standings.drivers : standings.teams)) || []).find(r => r.id === id) || null;
  const face = { borderRadius: 14, overflow: "hidden", border: `1px solid ${C.border}`, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };
  // Sul retro: etichetta sopra e valore sotto (le carte dei piloti sono strette).
  const stat = (k, v, extra) => (
    <div style={{ padding: "1px 0 0", borderTop: "1px solid rgba(255,255,255,.09)", minWidth: 0 }}>
      <div style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 7.5, letterSpacing: .5, lineHeight: 1.1, color: C.dim }}>{k}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 3, fontFamily: F_HEAD, fontWeight: 900, fontSize: 10.5, lineHeight: 1.2, color: C.text, whiteSpace: "nowrap", overflow: "hidden" }}>{v}{extra}</div>
    </div>
  );
  return (
    <div data-fanta-card={id} data-flip={flip ? "back" : "front"} style={{ position: "relative", perspective: 700, opacity: locked ? .85 : 1 }}>
      <div data-flip-inner="" className="flip-inner" style={{ position: "relative", transformStyle: "preserve-3d", transform: `rotateY(${flip ? 180 : 0}deg)` }}>
        <div data-card-front="" style={{ ...face, position: "relative", background: "#0B0B0E", pointerEvents: flip ? "none" : "auto" }}>
          <button className="press" onClick={() => setFlip(true)} aria-label={`Gira la carta di ${label}`} style={{ display: "block", width: "100%", textAlign: "left" }}>
            {isD
              ? <div data-card-photo={ph ? "commons" : false ? "foto" : "disegno"} style={{ height: 70, overflow: "hidden", display: "flex", alignItems: "flex-end", justifyContent: "center", background: false ? `${t.color} url(${false}) 50% 0 / 100% auto no-repeat` : ph ? `${t.color} url("${ph.thumb}") 50% 20% / cover no-repeat` : `radial-gradient(circle at 50% 35%, ${alpha("#FFFFFF", .28)}, ${t.color} 70%)` }}>{!false && !ph && <DriverFace d={d} size={78} />}</div>
              : ph ? <div data-card-photo="commons" style={{ height: 62, background: `${t.color} url("${ph.thumb}") center / cover no-repeat` }} />
              : <div style={{ height: 62, background: t.color, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 2 }}><CarSilhouette color="#F4F2EF" width={118} /></div>}
            <div style={{ padding: "6px 8px 8px" }}>
              <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: isD ? (cardName(d).length > 12 ? 10.5 : 11.5) : 13, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{isD ? cardName(d) : t.name.toUpperCase()}</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4, marginTop: 4, paddingTop: 4, borderTop: "1px solid rgba(255,255,255,.12)" }}>
                <span style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 12.5, color: C.text }}>{fmtM(row.price)}</span>
                <PriceChange v={row.change} size={10.5} />
              </div>
            </div>
          </button>
          {!locked && <button className="press" aria-label={`Togli ${label}`} onClick={onRemove} style={{ position: "absolute", top: 6, right: 6, width: 26, height: 26, borderRadius: "50%", background: "rgba(0,0,0,.72)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="close" size={11} color="#fff" sw={2.6} /></button>}
          {isD && <button className="press" data-boost={boost ? "on" : "off"} aria-pressed={boost ? "true" : "false"} aria-label={boost ? `${d.full} ha il 2X` : `Metti il 2X su ${d.full}`} onClick={onBoost} disabled={locked}
            style={{ position: "absolute", top: 6, left: 6, height: 24, minWidth: 32, padding: "0 6px", borderRadius: 12, background: boost ? "#fff" : "rgba(0,0,0,.55)", border: boost ? "none" : "1px dashed rgba(255,255,255,.55)", fontFamily: F_HEAD, fontWeight: 900, fontSize: 11, color: boost ? "#111" : "rgba(255,255,255,.8)" }}>2X</button>}
        </div>
        <div data-card-back="" style={{ ...face, position: "absolute", inset: 0, transform: "rotateY(180deg)", background: `linear-gradient(160deg, ${alpha(t.color, .34)} 0%, #0B0B0E 58%)`, display: "flex", flexDirection: "column", pointerEvents: flip ? "auto" : "none" }}>
          <button className="press" onClick={() => setFlip(false)} aria-label={`Torna davanti: ${label}`} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", padding: "5px 7px 1px", textAlign: "left" }}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 10, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginBottom: 1 }}>{isD ? cardName(d) : t.name.toUpperCase()}</div>
            {stat("PUNTI FANTAF1", row.pts == null ? "–" : String(row.pts))}
            {stat("QUOTAZIONE", fmtM(row.price), <PriceChange v={row.change} size={9} />)}
            {stat("MONDIALE", champ && champ.position != null ? `${champ.position}° · ${champ.points == null ? "–" : champ.points} pt` : "–")}
          </button>
          <button className="press" aria-label={`Cambia ${label}`} onClick={onOpen} disabled={locked}
            style={{ margin: "0 7px 6px", padding: "4px 0", borderRadius: 8, background: locked ? "rgba(255,255,255,.08)" : C.accent, fontFamily: F_HEAD, fontWeight: 800, fontSize: 10.5, color: locked ? C.dim : "#fff" }}>{locked ? "Squadra chiusa" : "Cambia"}</button>
        </div>
      </div>
    </div>
  );
}

// Scelta di un pilota o di una scuderia: tutti, con prezzo, variazione e punti; chi non entra nel budget è spento.
function FantaPicker({ kind, slot, squad, stats, budget, listing = null, onPick, onClose }) {
  const isD = kind === "drivers";
  const [sort, setSort] = useState("price");
  const current = squad[kind][slot];
  // 13/11: soldi liberi come in F1 Fantasy (conta quanto hai pagato; chi cambi si vende al prezzo di oggi).
  const left = BtLogic.bank(squad, stats, budget, listing) + (current && stats[kind][current] ? Number(stats[kind][current].price) : 0);
  const rows = Object.entries(stats[kind]).map(([id, v]) => ({ id, ...v })).sort((a, b) => sort === "price" ? b.price - a.price || b.pts - a.pts : b.pts - a.pts);
  const chip = (id, l) => <button key={id} className="press" aria-pressed={sort === id ? "true" : "false"} onClick={() => setSort(id)} style={{ padding: "6px 12px", borderRadius: 999, background: sort === id ? alpha(C.accentInk, .16) : "rgba(255,255,255,.05)", border: `1px solid ${sort === id ? C.accentInk : C.border}`, fontFamily: F_BODY, fontWeight: 700, fontSize: 11.5, color: sort === id ? C.text : C.muted }}>{l}</button>;
  return (
    <div role="dialog" aria-modal="true" aria-label={isD ? "Scegli un pilota" : "Scegli una scuderia"} style={{ position: "absolute", inset: 0, zIndex: 640, background: "rgba(0,0,0,.72)", display: "flex", alignItems: "flex-end" }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "100%", maxHeight: "86%", display: "flex", flexDirection: "column", background: C.card, borderRadius: "24px 24px 0 0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 18px 10px" }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ margin: 0, fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 17, color: C.text }}>{isD ? "SCEGLI IL PILOTA" : "SCEGLI LA SCUDERIA"}</h2>
            <div style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.muted, marginTop: 2 }}>Puoi spendere fino a <b data-picker-left="" style={{ color: C.text }}>{fmtM(Math.max(0, left), true)}</b></div>
          </div>
          <button className="press" aria-label="Chiudi" onClick={onClose} style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="close" size={13} sw={2.2} /></button>
        </div>
        <div style={{ display: "flex", gap: 6, padding: "0 18px 10px" }}>{chip("price", "Per prezzo")}{chip("pts", "Per punti")}</div>
        {rows.some(r => r.id !== current && !squad[kind].includes(r.id) && !BtLogic.canAfford(squad, stats, budget, kind, slot, r.id, listing)) && <p data-picker-hint="" style={{ margin: "0 18px 8px", padding: "8px 10px", borderRadius: 10, background: "rgba(255,255,255,.05)", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.4 }}>In grigio chi non entra nel budget. Per liberare soldi togli o cambia chi costa di più: chi vendi vale il prezzo di oggi.</p>}
        <div className="scrollcol" style={{ flex: 1, minHeight: 0, paddingBottom: 12 }}>
          {rows.map(r => {
            const d = isD ? driverById(r.id) : null, t = isD ? (d && teamById(d.teamId)) : teamById(r.id);
            if (!t) return null;
            const inSquad = squad[kind].includes(r.id) && r.id !== current;
            const afford = BtLogic.canAfford(squad, stats, budget, kind, slot, r.id, listing);
            const why = r.id === current ? "In squadra" : inSquad ? "Già in squadra" : !afford ? `Budget insufficiente: ti mancano ${fmtM(Math.round((Number(r.price) - left) * 10) / 10, true)}` : null;
            const off = inSquad || (!afford && r.id !== current);
            return (
              <button key={r.id} data-pick={r.id} className="press" disabled={off} onClick={() => { onPick(r.id); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "9px 18px", textAlign: "left", opacity: off ? .42 : 1, background: r.id === current ? alpha(C.accentInk, .08) : "transparent" }}>
                {d ? <Headshot driver={d} size={36} /> : <span style={{ width: 36, height: 36, borderRadius: 10, background: t.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><CarSilhouette color="#F4F2EF" width={30} /></span>}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 13.5, color: C.text }}>{d ? d.full : t.name}</div>
                  <div style={{ fontFamily: F_BODY, fontSize: 10.5, color: C.dim }}>{d ? t.name + " · " : ""}{r.pts} pt in stagione{why ? " · " + why : ""}</div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 13.5, color: C.text }}>{fmtM(r.price)}</div>
                  <PriceChange v={r.change} size={10} />
                </div>
              </button>
            );
          })}
          <p style={{ margin: "8px 18px 0", fontFamily: F_BODY, fontSize: 10.5, color: C.dim, lineHeight: 1.45 }}>{FANTASY_SOURCE}.{madeTag()}</p>
        </div>
      </div>
    </div>
  );
}

// 15/11 (Edoardo): scelta del pilota "come su chess.com" (la scelta dell'avversario): in alto il pilota scelto in grande
// con la sua frase nel fumetto (src/data/driver-lines.js, testo di Edoardo; toccandolo di nuovo dice l'altra), sotto
// tutti i piloti a gruppi per scuderia, in fondo il bottone per prenderlo. Chi non entra nel budget o è già in squadra
// si può guardare (e sentire) ma non prendere. Le scuderie si scelgono ancora con FantaPicker.
function ChessDriverPicker({ slot, squad, stats, budget, listing = null, onPick, onClose }) {
  const current = squad.drivers[slot];
  const left = BtLogic.bank(squad, stats, budget, listing) + (current && stats.drivers[current] ? Number(stats.drivers[current].price) : 0);
  const price = id => Number((stats.drivers[id] || {}).price) || 0;
  const info = id => {
    const r = stats.drivers[id] || {}, d = driverById(id);
    const inSquad = squad.drivers.includes(id) && id !== current;
    const afford = BtLogic.canAfford(squad, stats, budget, "drivers", slot, id, listing);
    const short = id === current ? "In squadra" : inSquad ? "Già in squadra" : !afford ? "Fuori budget" : null;
    const why = id === current ? "È già nel tuo posto" : inSquad ? "Già in squadra" : !afford ? `Budget insufficiente: ti mancano ${fmtM(Math.round((price(id) - left) * 10) / 10, true)}` : null;
    return { d, r, t: d && teamById(d.teamId), off: inSquad || (!afford && id !== current), short, why, isCur: id === current };
  };
  const ids = Object.keys(stats.drivers).filter(id => driverById(id));
  const groups = Object.values(ids.reduce((g, id) => { const t = driverById(id).teamId; (g[t] = g[t] || { team: teamById(t), ids: [] }).ids.push(id); return g; }, {}))
    .map(g => ({ ...g, ids: g.ids.sort((a, b) => price(b) - price(a)), top: Math.max(...g.ids.map(price)) }))
    .sort((a, b) => b.top - a.top);
  const [sel, setSel] = useState(() => current || ids.filter(id => !info(id).off).sort((a, b) => price(b) - price(a))[0] || ids[0]);
  const [turn, setTurn] = useState({});   // quante volte hai toccato ogni pilota: decide quale frase dice
  const tap = id => { if (id === sel) setTurn(t => ({ ...t, [id]: (t[id] || 0) + 1 })); else setSel(id); fx.play("tick"); };
  const s = info(sel);
  if (!s.d) return null;
  const line = driverLine(sel, turn[sel] || 0);
  const take = () => { if (s.off) return; if (!s.isCur) { onPick(sel); fx.buzz("success"); } onClose(); };
  return (
    <div role="dialog" aria-modal="true" aria-label="Scegli un pilota" data-chess-picker="" style={{ position: "absolute", inset: 0, zIndex: 640, background: "rgba(0,0,0,.72)", display: "flex", alignItems: "flex-end" }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "100%", height: "92%", display: "flex", flexDirection: "column", background: C.card, borderRadius: "24px 24px 0 0", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 16px 8px" }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ margin: 0, fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 17, color: C.text }}>SCEGLI IL PILOTA</h2>
            <div style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.muted, marginTop: 2 }}>Puoi spendere fino a <b data-picker-left="" style={{ color: C.text }}>{fmtM(Math.max(0, left), true)}</b></div>
          </div>
          <button className="press" aria-label="Chiudi" onClick={onClose} style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="close" size={13} sw={2.2} /></button>
        </div>
        <div data-chess-hero={sel} style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "6px 16px 10px" }}>
          <button type="button" className="press" data-chess-face="" aria-label={s.d.full + ": un'altra frase"} onClick={() => tap(sel)} style={{ flexShrink: 0, padding: 0, background: "none", border: "none", borderRadius: "50%" }}><Headshot driver={s.d} size={88} /></button>
          <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
            <span aria-hidden="true" style={{ position: "absolute", left: -5, top: 22, width: 12, height: 12, background: "#F4F4F5", transform: "rotate(45deg)", borderRadius: 2 }} />
            <div data-chess-line="" aria-live="polite" onClick={() => tap(sel)} style={{ position: "relative", minHeight: 82, boxSizing: "border-box", padding: "10px 12px", borderRadius: 14, background: "#F4F4F5", color: "#0B0B0C", fontFamily: F_BODY, fontWeight: 600, fontSize: 13.5, lineHeight: 1.42 }}>
              {line ? <TypeText key={sel + ":" + (turn[sel] || 0)} text={line} cps={45} cursorColor="#0B0B0C" /> : s.d.full}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 16px 12px", borderBottom: `1px solid ${C.border}` }}>
          <span aria-hidden="true" style={{ width: 4, height: 30, borderRadius: 2, background: s.t ? s.t.color : C.dim }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div data-chess-name="" style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 18, color: C.text, lineHeight: 1.15 }}>{s.d.full}</div>
            <div style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.muted }}>{s.t ? s.t.name : ""} · {Number(s.r.pts) || 0} pt in stagione</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 17, color: C.text }}>{fmtM(price(sel))}</div>
            <PriceChange v={s.r.change} size={10} />
          </div>
        </div>
        <div className="scrollcol" data-chess-grid="" style={{ flex: 1, minHeight: 0, padding: "10px 12px 12px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 8 }}>
            {groups.map(g => (
              <div key={g.team ? g.team.id : g.ids[0]} data-chess-team={g.team ? g.team.id : ""} style={{ padding: "8px 6px 6px", borderRadius: 14, background: "rgba(255,255,255,.04)", border: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "0 4px 6px" }}>
                  <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: g.team ? g.team.color : C.dim }} />
                  <span style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 11, color: C.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.team ? g.team.name : ""}</span>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  {g.ids.map(id => {
                    const x = info(id), on = id === sel;
                    return (
                      <button key={id} type="button" className="press" data-pick={id} data-pick-off={x.off ? "" : undefined} aria-pressed={on ? "true" : "false"} aria-label={x.d.full + (x.why ? ": " + x.why : "")} onClick={() => tap(id)}
                        style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "6px 2px", borderRadius: 12, background: on ? "rgba(255,255,255,.1)" : "transparent", border: `2px solid ${on ? C.text : "transparent"}`, opacity: x.off && !on ? .45 : 1 }}>
                        <span style={{ position: "relative", display: "inline-flex" }}>
                          <Headshot driver={x.d} size={46} />
                          {x.short && <span aria-hidden="true" title={x.short} style={{ position: "absolute", right: -3, bottom: -2, width: 18, height: 18, borderRadius: "50%", background: x.off && !squad.drivers.includes(id) ? "#3A3A42" : TIMING.green, border: `2px solid ${C.card}`, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name={squad.drivers.includes(id) ? "check" : "lock"} size={9} sw={2.6} color="#fff" /></span>}
                        </span>
                        <span style={{ maxWidth: "100%", fontFamily: F_BODY, fontWeight: 700, fontSize: 11.5, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.d.name}</span>
                        <span style={{ display: "flex", alignItems: "center", gap: 3, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: C.muted }}>{fmtM(price(id))}<PriceChange v={x.r.change} size={9} /></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p style={{ margin: "10px 6px 0", fontFamily: F_BODY, fontSize: 10.5, color: C.dim, lineHeight: 1.45 }}>{FANTASY_SOURCE}.{madeTag()}</p>
        </div>
        <div style={{ padding: "10px 16px 16px", borderTop: `1px solid ${C.border}`, background: C.card }}>
          {s.why && !s.isCur && <div data-chess-why="" role="status" style={{ fontFamily: F_BODY, fontSize: 12, color: s.off ? "#FF5A5F" : C.muted, textAlign: "center", marginBottom: 8 }}>{s.why}</div>}
          <button type="button" className="press" data-chess-confirm="" disabled={s.off} onClick={take} style={{ width: "100%", minHeight: 52, borderRadius: 16, background: s.off ? "rgba(255,255,255,.12)" : "#F4F4F5", fontFamily: F_HEAD, fontWeight: 900, fontSize: 16, color: s.off ? C.dim : "#0B0B0C" }}>
            {s.isCur ? `Tieni ${s.d.name}` : `Prendi ${s.d.name} · ${fmtM(price(sel))}`}
          </button>
        </div>
      </div>
    </div>
  );
}

// La tua squadra come in F1 Fantasy: chiusura con conto alla rovescia, nome, cambi gratis, budget, 5 piloti e 2 scuderie.
// 12/12: frozen = anno della stagione finita: la squadra resta da guardare (PARC FERMÉ), niente cambi.
function FantaSquadCard({ squad, setSquad, base, freeTransfers, budget, stats, listing = null, race, lock, onToast, needAccount, standings, banner = true, frozen = null }) {
  const [picking, setPicking] = useState(null);   // { kind, slot }
  const [naming, setNaming] = useState(false);
  useBack(!!picking, () => setPicking(null));
  useBack(naming, () => setNaming(false));
  const [nameDraft, setNameDraft] = useState(squad.name);
  const value = BtLogic.squadValue(squad, stats);
  const left = BtLogic.bank(squad, stats, budget, listing);   // 13/11: budget − quanto hai pagato (+ guadagni), non i prezzi di oggi
  const tr = BtLogic.transfers(base, squad, freeTransfers);
  const locked = lock.locked || !!frozen;
  const guard = fn => (...a) => { if (needAccount()) return; if (locked) { onToast(frozen ? `Stagione ${frozen} finita: la squadra resta in parc fermé` : `Squadra bloccata fino alla fine della gara`); return; } fn(...a); };
  const setSlot = (kind, slot, id) => setSquad(s => BtLogic.fixBoost(BtLogic.place(s, stats, kind, slot, id, listing)));   // 14/11: 2X sempre su un pilota
  const complete = squad.drivers.every(Boolean) && squad.teams.every(Boolean);
  const cd = lock.lockAt ? BtLogic.countdown(lock.lockAt - nowMs()) : null;
  const pad = n => String(n).padStart(2, "0");
  const slot = (kind, i) => (
    <FantaSlot key={kind + i} kind={kind} index={i} id={squad[kind][i]} stats={stats} standings={standings} boost={kind === "drivers" && squad.drivers[i] && squad.boost === squad.drivers[i]} locked={locked}
      onOpen={guard(() => setPicking({ kind, slot: i }))}
      onRemove={guard(() => setSlot(kind, i, null))}
      onBoost={guard(() => { setSquad(s => ({ ...s, boost: s.drivers[i] })); onToast(`2X su ${driverById(squad.drivers[i]).name}: i suoi punti del weekend valgono doppio`); })} />
  );
  return (
    <div style={{ margin: "4px 16px 16px", borderRadius: 18, background: C.card, border: `1px solid ${C.border}`, overflow: "hidden" }}>
      <div style={{ padding: "14px 14px 12px", background: "#050507", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 10.5, color: C.dim, letterSpacing: 1 }}>{race ? `ROUND ${race.round} · ${race.country.toUpperCase()}` : "FANTAF1"}</div>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 16, color: C.text, lineHeight: 1.2, marginTop: 2 }}>{race ? race.name : "Stagione conclusa"}</div>
          </div>
          {race && <MiniTrack circuitId={race.circuitId} width={92} />}
        </div>
        {!banner ? null : locked ? (
          <div role="status" data-team-lock="locked" style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, padding: "11px 14px", borderRadius: 14, background: alpha(C.accentInk, .14), border: `1px solid ${alpha(C.accentInk, .4)}` }}>
            <Icon name="lock" size={15} color={C.accentInk} />
            <span style={{ fontFamily: F_BODY, fontSize: 12.5, color: C.text, lineHeight: 1.4 }}><b>Squadra bloccata</b> · si riapre a fine gara{lock.demo ? " (diretta demo)" : lock.unlockAt ? ` (${fmtRome(lock.unlockAt)})` : ""}.</span>
          </div>
        ) : (
          <div data-team-lock="open" style={{ display: "flex", alignItems: "center", marginTop: 12, padding: "10px 14px", borderRadius: 14, background: "#F2F1EE", color: "#101014" }}>
            <span style={{ flex: 1, fontFamily: F_HEAD, fontWeight: 800, fontSize: 14 }}>Chiusura squadra</span>
            {cd ? <span data-countdown="" aria-label={`Mancano ${cd.d} giorni, ${cd.h} ore e ${cd.m} minuti`} style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 19, letterSpacing: .3 }}><RollNumber value={pad(cd.d)} /><small style={{ fontSize: 11 }}>G</small> : <RollNumber value={pad(cd.h)} /><small style={{ fontSize: 11 }}>H</small> : <RollNumber value={pad(cd.m)} /><small style={{ fontSize: 11 }}>M</small></span>
              : <span style={{ fontFamily: F_BODY, fontSize: 12 }}>all'inizio delle qualifiche</span>}
          </div>
        )}
        {!locked && lock.lockAt && <p style={{ margin: "7px 2px 0", fontFamily: F_BODY, fontSize: 11, color: C.dim }}>Si blocca all'inizio {SESSION_DEL[lock.lockKey] || "delle qualifiche"} ({fmtRome(lock.lockAt)}, ora italiana) e si riapre a fine gara.</p>}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px 4px" }}>
        {naming ? (
          <div style={{ flex: 1, display: "flex", gap: 6 }}>
            <label htmlFor="fantaName" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>Nome della squadra</label>
            <input id="fantaName" value={nameDraft} maxLength={24} onChange={e => setNameDraft(e.target.value)} style={{ flex: 1, minWidth: 0, padding: "9px 11px", borderRadius: 10, background: "rgba(255,255,255,.05)", border: `1px solid ${C.border}`, fontFamily: F_BODY, fontSize: 13, color: C.text, outline: "none" }} />
            <button className="press" disabled={!nameDraft.trim()} onClick={() => { setSquad(s => ({ ...s, name: nameDraft.trim() })); setNaming(false); onToast("Nome della squadra salvato"); }} style={{ padding: "9px 12px", borderRadius: 10, background: C.accent, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: "#fff", opacity: nameDraft.trim() ? 1 : .45 }}>Salva</button>
          </div>
        ) : (
          <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 12, background: "rgba(255,255,255,.05)" }}>
            <span style={{ padding: "5px 8px", borderRadius: 8, background: "#6A2FC9", fontFamily: F_HEAD, fontWeight: 900, fontSize: 12, color: "#fff" }}>T1</span>
            <span data-fanta-name="" style={{ flex: 1, minWidth: 0, fontFamily: F_HEAD, fontWeight: 800, fontSize: 14, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{squad.name}</span>
            {!frozen && <button className="press" aria-label="Cambia il nome della squadra" onClick={() => { if (needAccount()) return; setNameDraft(squad.name); setNaming(true); }} style={{ width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="edit" size={15} /></button>}
          </div>
        )}
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontFamily: F_BODY, fontSize: 10.5, color: C.dim }}>Cambi gratis</div>
          <div data-transfers="" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 15, color: tr.extra ? "#FF5A5F" : C.text }}>{tr.unlimited ? "Illimitati" : `${Math.max(0, tr.free - tr.used)} di ${tr.free}`}</div>
        </div>
      </div>
      {tr.extra > 0 && <p role="status" style={{ margin: "4px 14px 0", fontFamily: F_BODY, fontSize: 11.5, color: "#FF5A5F" }}>{tr.extra === 1 ? "1 cambio in più" : `${tr.extra} cambi in più`} dei gratis: −{tr.penalty} punti a fine weekend.</p>}

      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 14px 4px" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: F_BODY, fontSize: 12, color: C.muted }}>Budget: <b data-budget-left="" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 16, color: left < 0 ? "#FF5A5F" : C.text }}>{fmtM(left, true)}</b></div>
          <div style={{ height: 4, width: 150, marginTop: 5, borderRadius: 2, background: "rgba(255,255,255,.1)", overflow: "hidden" }}><div style={{ height: "100%", width: Math.max(0, Math.min(100, left / budget * 100)) + "%", background: left < 0 ? C.red : TIMING.green }} /></div>
        </div>
        <button className="press" disabled={locked} onClick={guard(() => { setSquad(s => BtLogic.clearSquad(s, stats, listing)); onToast("Squadra svuotata: scegli piloti e scuderie"); })} style={{ padding: "8px 10px", fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.muted, textDecoration: "underline", opacity: locked ? .45 : 1 }}>Reset</button>
        <button className="press" disabled={locked || complete} onClick={guard(() => { setSquad(s => BtLogic.fixBoost(BtLogic.autoFill(s, stats, budget, listing))); onToast("Squadra completata: la combinazione con più punti in stagione che entra nel budget"); })} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 999, background: locked || complete ? "rgba(255,255,255,.12)" : "#fff", fontFamily: F_HEAD, fontWeight: 900, fontSize: 13, color: locked || complete ? C.dim : "#111" }}><Icon name="sparkle" size={14} color={locked || complete ? C.dim : "#111"} />Riempi</button>
      </div>
      <p style={{ margin: "2px 14px 0", fontFamily: F_BODY, fontSize: 10.5, color: C.dim }}>Budget totale {fmtM(budget, true)} · squadra {fmtM(value, true)} · tocca "2X" per raddoppiare i punti di un pilota.</p>

      {frozen && (
        <div data-parc-ferme="season" role="status" style={{ position: "relative", margin: "12px 14px 0", padding: "10px 12px 12px", borderRadius: 12, background: CARBON_BG, display: "flex", alignItems: "center", gap: 10, overflow: "hidden" }}>
          <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "repeating-linear-gradient(-45deg, #F2C230 0 7px, #111 7px 14px)" }} />
          <span style={{ flex: "none", fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 15, letterSpacing: 1.5, color: "#fff" }}>PARC FERMÉ</span>
          <span style={{ fontFamily: F_BODY, fontSize: 11.5, lineHeight: 1.35, color: "#D6D5DA" }}>Stagione {frozen} finita: la squadra resta così, solo da guardare.</span>
        </div>
      )}
      <div data-squad-area="" style={{ position: "relative", overflow: "hidden" }}>
        <div data-fanta-drivers="" style={{ padding: "12px 14px 0" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
            <div style={{ gridColumn: "2 / span 2" }}>{slot("drivers", 0)}</div>
            <div style={{ gridColumn: "4 / span 2" }}>{slot("drivers", 1)}</div>
            <div style={{ gridColumn: "1 / span 2" }}>{slot("drivers", 2)}</div>
            <div style={{ gridColumn: "3 / span 2" }}>{slot("drivers", 3)}</div>
            <div style={{ gridColumn: "5 / span 2" }}>{slot("drivers", 4)}</div>
          </div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,.22)", margin: "14px 14px 0" }} />
        <div data-fanta-teams="" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, padding: "14px 14px 16px" }}>
          {slot("teams", 0)}{slot("teams", 1)}
        </div>
        {locked && !frozen && <ParcFerme kind="squad" at={lock.lockAt} liftable />}
      </div>
      {!complete && <p role="status" style={{ margin: "-4px 14px 14px", fontFamily: F_BODY, fontSize: 11.5, color: C.gold }}>Mancano {squad.drivers.filter(x => !x).length + squad.teams.filter(x => !x).length} posti: completa la squadra prima della chiusura, altrimenti non prende punti.</p>}
      {picking && (() => {   // 15/11: i piloti con la scelta stile chess.com, le scuderie con la lista di prima
        const P = picking.kind === "drivers" ? ChessDriverPicker : FantaPicker;
        return <P kind={picking.kind} slot={picking.slot} squad={squad} stats={stats} budget={budget} listing={listing} onClose={() => setPicking(null)}
          onPick={id => { setSlot(picking.kind, picking.slot, id); const d = driverById(id), t = teamById(id); onToast(`${d ? d.full : t ? t.name : id} entra nella tua squadra`); }} />;
      })()}
    </div>
  );
}

// 5/12: il foglio per scegliere pilota o scuderia va sopra tutta la pagina del Fanta (data-fanta-root), non dentro la
// carta: nel carosello dei pronostici la carta lo taglierebbe.
const pickerHost = el => { const host = typeof document !== "undefined" && document.querySelector("[data-fanta-root]"); return host ? createPortal(el, host) : el; };
// Previsioni avanzate, tutte a risposta chiusa: sondaggi, piloti (tra tutti), scuderie (tra tutte), numeri
// (col tastierino numerico) e domande di storia. +1 punto per ogni risposta giusta.
const PRED_BADGE = { poll: ["SONDAGGIO", "#4C8DFF"], driver: ["PILOTA", "#27D8C8"], team: ["SCUDERIA", "#FF8A1F"], number: ["NUMERO", "#B35CFF"], open: ["DOMANDA", "#27D8C8"], history: ["STORIA", C.gold] };

// 13/11 (Edoardo): la risposta a una domanda di storia ha la sua animazione (App.css, .quiz-*): giusta = cinque luci
// verdi, bandiera a scacchi, coriandoli e "+1"; sbagliata = cinque luci rosse che lampeggiano, scossa e la giusta che
// pulsa. Parte solo se la risposta l'hai appena toccata tu (non quando arriva dall'account). Coriandoli: direzioni fisse.
const QUIZ_BURST_MS = 1900;
const QUIZ_BITS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 + (i % 2 ? .22 : -.12), r = 56 + (i % 3) * 24;
  return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * .8) - 12, rot: (i % 2 ? 1 : -1) * (160 + i * 23), tone: i % 3, delay: (i % 4) * 30 };
});
function PredictionCard({ q, answer, lock, onAnswer }) {
  const [burst, setBurst] = useState(null);   // "right" | "wrong" finché gira l'animazione della risposta appena data
  const tapAt = useRef(0), prevAnswer = useRef(answer);
  // 15/11: di storia anche una domanda dell'admin con la risposta già nota (lock.hist, BtLogic.predKnown)
  const history = q.kind === "history" || !!(lock && lock.hist);
  useEffect(() => {
    const was = prevAnswer.current; prevAnswer.current = answer;
    if (!history || was != null || answer == null || Date.now() - tapAt.current > 1500) return undefined;
    const ok = BtLogic.predictionCorrect(q, answer) === true;
    setBurst(ok ? "right" : "wrong");
    fx.play(ok ? "flag" : "abort"); fx.buzz(ok ? "success" : "error");
    const t = setTimeout(() => setBurst(null), QUIZ_BURST_MS);
    return () => clearTimeout(t);
  }, [answer]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [picking, setPicking] = useState(false);
  const [pad, setPad] = useState(null);   // numero che si sta scrivendo (null = tastierino chiuso)
  useBack(picking, () => setPicking(false));
  useBack(pad != null, () => setPad(null));
  const res = BtLogic.predictionCorrect(q, answer);
  const choice = q.kind === "poll" || q.kind === "history";
  const done = history ? answer != null : lock.locked;
  const parcFerme = !history && lock.locked && q.answer == null;   // G21: chiusa e risultato non ancora segnato
  const right = q.answer == null ? null : predLabel(q, q.answer);
  const badge = history ? PRED_BADGE.history : PRED_BADGE[q.kind] || ["DOMANDA", C.dim];
  const mine = predLabel(q, answer);
  const d = q.kind === "driver" && answer ? driverById(answer) : null, t = q.kind === "team" && answer ? teamById(answer) : null;
  const openBtn = { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 11px", borderRadius: 12, textAlign: "left", background: "rgba(255,255,255,.05)", border: `1px solid ${answer != null ? C.accentInk : C.border}`, opacity: done ? .6 : 1 };
  return (
    <div data-prediction={q.id} data-quiz-burst={burst || undefined} className={burst === "wrong" ? "quiz-shake" : undefined} style={{ position: "relative", padding: "13px 14px", borderRadius: 16, background: C.card, border: `1px solid ${res === true ? "rgba(62,214,107,.5)" : burst === "wrong" ? "rgba(255,24,1,.55)" : C.border}`, marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ display: "inline-block", padding: "2px 7px", borderRadius: 6, background: badge[1] + "22", fontFamily: F_HEAD, fontWeight: 800, fontSize: 9.5, letterSpacing: .6, color: badge[1] }}>{q.badge || badge[0]}</span>
        {burst && <span aria-hidden="true" className={burst === "right" ? "quiz-leds-right" : "quiz-leds-wrong"} style={{ display: "flex", gap: 4 }}>{[0, 1, 2, 3, 4].map(i => <span key={i} className="quiz-led" style={{ background: burst === "right" ? TIMING.green : "#FF1801", animationDelay: burst === "right" ? i * 90 + "ms" : undefined }} />)}</span>}
      </div>
      <div style={{ margin: "7px 0 10px", fontFamily: F_HEAD, fontWeight: 800, fontSize: 14, color: C.text, lineHeight: 1.3 }}>{q.q}</div>
      <div style={{ position: "relative", overflow: "hidden", borderRadius: 10, minHeight: parcFerme ? 54 : 0 }}>
      {parcFerme && <ParcFerme kind="prediction" at={lock.lockAt != null && lock.lockAt <= nowMs() ? lock.lockAt : null} compact />}
      {choice ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {q.options.map(([id, l]) => {
            const isMine = answer === id, isRight = q.answer === id && (history ? answer != null : true);
            const show = done && q.answer != null;
            return <button key={id} data-option={id} data-pred-right={show && isRight ? "" : undefined} className={"press" + (burst && isMine ? (burst === "right" ? " quiz-pop" : " quiz-shake") : burst === "wrong" && isRight ? " quiz-reveal" : "")} disabled={done} aria-pressed={isMine ? "true" : "false"} onClick={() => { if (history) tapAt.current = Date.now(); onAnswer(id); }}
              style={{ padding: "9px 8px", borderRadius: 10, textAlign: "center", fontFamily: F_BODY, fontWeight: 700, fontSize: 12, color: C.text, background: show && isRight ? "rgba(62,214,107,.18)" : isMine ? alpha(C.accentInk, .16) : "rgba(255,255,255,.05)", border: `1px solid ${show && isRight ? "rgba(62,214,107,.6)" : isMine ? C.accentInk : C.border}` }}>{l}</button>;
          })}
        </div>
      ) : q.kind === "number" ? (
        pad == null ? (
          <button className="press" data-pred-open="" disabled={done} onClick={() => setPad(answer != null ? String(answer) : "")} style={openBtn}>
            <span style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(179,92,255,.16)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_HEAD, fontWeight: 900, fontSize: 16, color: "#C98BFF", flexShrink: 0 }}>{answer != null ? String(answer) : "#"}</span>
            <span style={{ flex: 1, fontFamily: F_BODY, fontWeight: 700, fontSize: 13, color: C.text }}>{answer != null ? "Cambia il numero" : "Scrivi il numero"}</span>
            {!done && <Icon name="chevron" size={13} color={C.dim} />}
          </button>
        ) : <NumPad value={pad} onChange={setPad} onOk={v => { if (history) tapAt.current = Date.now(); onAnswer(v); setPad(null); }} onCancel={() => setPad(null)} />
      ) : (
        <button className="press" data-pred-open="" disabled={done} onClick={() => setPicking(true)} style={openBtn}>
          {d ? <Headshot driver={d} size={34} /> : t ? <span style={{ width: 34, height: 34, borderRadius: 10, background: t.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><CarSilhouette color="#F4F2EF" width={28} /></span>
            : <span style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(255,255,255,.07)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name={q.kind === "team" ? "flag" : "person"} size={15} color={C.muted} /></span>}
          <span data-pred-choice="" style={{ flex: 1, minWidth: 0, fontFamily: F_BODY, fontWeight: 700, fontSize: 13, color: answer != null ? C.text : C.muted }}>{answer != null ? mine : q.kind === "team" ? "Scegli la scuderia" : "Scegli il pilota"}</span>
          {!done && <span style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 11, color: C.dim }}>{answer != null ? "Cambia" : "Tutti i " + (q.kind === "team" ? TEAMS.length : DRIVERS.length)}</span>}
        </button>
      )}
      </div>
      {picking && pickerHost(<EntityPicker id={q.id} kind={q.kind === "team" ? "team" : "driver"} title={q.q} selected={answer} onPick={v => { if (history) tapAt.current = Date.now(); onAnswer(v); setPicking(false); }} onClose={() => setPicking(false)} />)}
      {burst && (
        <div className="quiz-fx" aria-hidden="true">
          {burst === "right" ? (
            <>
              <span className="quiz-flag" />
              {QUIZ_BITS.map((b, i) => <span key={i} className="quiz-bit" style={{ "--dx": b.dx + "px", "--dy": b.dy + "px", "--rot": b.rot + "deg", background: b.tone === 0 ? TIMING.green : b.tone === 1 ? "#F4F2EF" : C.accent, animationDelay: b.delay + "ms" }} />)}
              <span className="quiz-plus" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 26, color: TIMING.green }}>+1</span>
            </>
          ) : <span className="quiz-red" />}
        </div>
      )}
      <p role="status" style={{ margin: "9px 0 0", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.45 }}>
        {res === true ? <b style={{ color: TIMING.green }}>Giusto! +1 punto FantaF1.</b>
          : res === false ? <span>Non era giusta: la risposta esatta è <b style={{ color: C.text }}>{right}</b>.</span>
          : history ? <span>Rispondi: se è giusta vale +1 punto. Hai un solo tentativo.</span>
          : lock.locked ? <span>Chiusa{answer != null ? <> · la tua risposta: <b style={{ color: C.text }}>{mine}</b></> : ""}. Il risultato lo segna l'admin a fine sessione.</span>
          : <span>{answer != null ? <>La tua risposta: <b style={{ color: C.text }}>{mine}</b> · </> : ""}+1 punto se indovini · si chiude {lock.text}.</span>}
        {history && answer != null && q.note ? <span> {q.note}</span> : null}
      </p>
    </div>
  );
}

// 7/11 (Edoardo): l'ELO del FantaF1, come negli scacchi (regole in src/logic/elo.js). Numero a tamburo, fascia,
// variazione dell'ultimo GP, andamento GP per GP e posto tra quelli delle mie leghe; "Come si calcola" spiega la regola.
function FantaEloCard({ elo, meAid, people = [] }) {
  const [open, setOpen] = useState(false);
  const me = elo && meAid ? elo.ratings[meAid] : null, on = !!(me && me.games > 0);
  const ranked = elo ? people.map(u => ({ u, r: elo.ratings[u.aid] })).filter(x => x.r && x.r.games > 0).sort((a, b) => b.r.rating - a.r.rating) : [];
  const pos = on ? ranked.findIndex(x => x.u.aid === meAid) + 1 : 0;
  const hist = on ? [{ rating: BtElo.START }, ...me.history] : [];
  const lo = Math.min(...hist.map(h => h.rating)), hi = Math.max(...hist.map(h => h.rating)), span = Math.max(1, hi - lo);
  const pts = hist.map((h, i) => `${(i / Math.max(1, hist.length - 1)) * 100},${26 - ((h.rating - lo) / span) * 22}`).join(" ");
  return (
    <div data-fanta-elo={on ? me.rating : "none"} style={{ margin: "0 16px 16px", padding: 16, borderRadius: 18, background: C.card, border: `1px solid ${C.border}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 11, color: C.dim, letterSpacing: 1 }}>IL TUO ELO</span>
        {on && <span data-elo-tier={me.tier} style={{ padding: "4px 10px", borderRadius: 8, background: alpha(C.accentInk, .14), fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: C.accentInk }}>{me.tier}</span>}
      </div>
      {on ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 30, color: C.text }}><RollNumber value={me.rating} /></span>
              {me.last !== 0 && <span data-elo-last={me.last} style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: me.last > 0 ? TIMING.green : "#FF5A5F" }}>{me.last > 0 ? "▲ +" + me.last : "▼ " + me.last}</span>}
            </div>
            <span style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.muted }}>dopo {me.games} GP{pos > 0 && ranked.length > 1 ? ` · ${pos}° di ${ranked.length} ${elo.bt ? "nella lega B&T" : "nelle tue leghe"}` : ""}</span>
          </div>
          {hist.length > 1 && <svg aria-hidden="true" width="96" height="30" viewBox="0 0 100 30" preserveAspectRatio="none" style={{ flexShrink: 0 }}><polyline points={pts} fill="none" stroke={C.accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>}
        </div>
      ) : (
        <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12.5, color: C.muted, lineHeight: 1.5 }}>Parti da {BtElo.START}. Il tuo ELO si muove dopo ogni GP giocato con la squadra completa, contro tutti i tifosi della lega B&T.</p>
      )}
      <button className="press" data-elo-how="" aria-expanded={open} onClick={() => setOpen(o => !o)} style={{ marginTop: 10, padding: 0, fontFamily: F_BODY, fontWeight: 700, fontSize: 12, color: C.accentInk }}>{open ? "Chiudi" : "Come si calcola"}</button>
      {open && <p data-elo-rule="" style={{ margin: "8px 0 0", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.55 }}>
        ELO B&T: un'unica classifica per tutti i tifosi della lega B&T, come negli scacchi. Tutti partono da {BtElo.START}. Dopo ogni GP conta il tuo punteggio FantaF1 contro quello di chi ha giocato: per l'85% la posizione (davanti a tutti vale 1, ultimo 0) e per il 15% quanto sei vicino al migliore. Il risultato atteso dipende dalla media degli ELO degli altri (la formula degli scacchi, con 400): contro un campo forte serve meno per salire. La variazione è K × (risultato − atteso): K vale 48 nei primi 3 GP, 32 fino al 10°, poi 20, e 16 da 1700 in su. Contano solo i punti dei GP veri, non i bonus dei pronostici.
      </p>}
    </div>
  );
}

// Regole e punti, come nel gioco ufficiale F1 Fantasy, più i bonus B&T.
function FantaRules() {
  const [open, setOpen] = useState(false);
  const R = BtLogic.RULES;
  const list = (items) => <ul style={{ margin: "4px 0 10px", paddingLeft: 18, fontFamily: F_BODY, fontSize: 12, color: C.muted, lineHeight: 1.55 }}>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;
  const h = t => <div style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text, marginTop: 6 }}>{t}</div>;
  return (
    <div style={{ margin: "0 16px 16px", borderRadius: 16, background: C.card, border: `1px solid ${C.border}`, overflow: "hidden" }}>
      <button className="press" aria-expanded={open ? "true" : "false"} onClick={() => setOpen(o => !o)} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "13px 14px", textAlign: "left" }}>
        <Icon name="help" size={15} color={C.gold} />
        <span style={{ flex: 1, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13.5, color: C.text }}>Regole e punti</span>
        <span style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform .15s" }}><Icon name="chevron" size={14} color={C.dim} /></span>
      </button>
      {open && (
        <div data-fanta-rules="" style={{ padding: "0 14px 12px" }}>
          <p style={{ margin: "0 0 6px", fontFamily: F_BODY, fontSize: 12, color: C.muted, lineHeight: 1.5 }}>Si gioca come nel gioco ufficiale F1 Fantasy, con in più i bonus B&amp;T.</p>
          {h("La squadra")}
          {list([`5 piloti e 2 scuderie. Il budget parte da ${R.startBudget} milioni e sale o scende col valore della tua squadra.`,
            "2X: scegli un pilota a cui raddoppiare i punti del weekend.",
            "La squadra si blocca all'inizio delle qualifiche (nei weekend Sprint, all'inizio delle Qualifiche Sprint) e si riapre a fine gara.",
            `Cambi: ${R.freeTransfers} gratis a weekend. Se non li usi, 1 si accumula (massimo ${R.maxTransfers}). Ogni cambio in più costa ${R.transferCost} punti. Conta la squadra finale: se rimetti chi avevi, non è un cambio.`,
            "I prezzi salgono o scendono dopo ogni gara, in base ai risultati delle ultime tre."])}
          {h("Punti dei piloti")}
          {list([`Qualifiche: dal 1° al 10° posto ${R.qualiPts.join(", ")}. Senza tempo o squalificato: ${R.qualiNoTime}.`,
            `Sprint: dal 1° all'8° posto ${R.sprintPts.join(", ")}; +1 per ogni posizione guadagnata e −1 per ogni persa; +1 per sorpasso; giro più veloce +${R.sprintFastest}; ritiro o squalifica ${R.sprintDnf}.`,
            `Gara: dal 1° al 10° posto ${R.racePts.join(", ")}; +1 per ogni posizione guadagnata e −1 per ogni persa; +1 per sorpasso; giro più veloce +${R.raceFastest}; pilota del giorno +${R.dotd}; ritiro o squalifica ${R.raceDnf}.`])}
          {h("Punti delle scuderie")}
          {list(["I punti dei suoi due piloti (senza il pilota del giorno).",
            `Qualifiche: entrambi in Q3 +${R.teamQuali.bothQ3}, entrambi in Q2 +${R.teamQuali.bothQ2}, uno in Q3 +${R.teamQuali.oneQ3}, uno in Q2 +${R.teamQuali.oneQ2}, entrambi fuori in Q1 ${R.teamQuali.bothQ1}.`,
            `Pit stop: ${R.pitStops.map(([t, p]) => `${t} +${p}`).join(", ")}; il più veloce della gara +${R.fastestStop}; nuovo record +${R.recordStop}.`])}
          {h("Bonus B&T")}
          {list([`Meteo indovinato (pioggia sì o no): +${R.wxBonus}.`, `Sondaggio indovinato: +${R.pollBonus}.`, `Previsione avanzata giusta: +${R.predictionBonus}.`])}
          <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 11, color: C.dim, lineHeight: 1.5 }}>Nella demo i punti del weekend si calcolano dalla diretta demo: posizioni, posizioni guadagnate e giro più veloce (sorpassi, pilota del giorno e pit stop non ci sono). I chip del gioco ufficiale (3X, Wildcard, Limitless…) non ci sono. {FANTASY_SOURCE}.{madeTag()}</p>
        </div>
      )}
    </div>
  );
}

// Zona eliminazione delle leghe (G22, src/logic/qzones.js): in fondo la Zona Q1 in rosso, sopra la Zona Q2 in giallo.
const LEAGUE_ZONES = {
  q1: { label: "ZONA Q1", bg: "rgba(255,24,1,.13)", line: "rgba(255,90,95,.45)", ink: "#FF5A5F" },
  q2: { label: "ZONA Q2", bg: "rgba(255,210,31,.11)", line: "rgba(255,210,31,.45)", ink: "#FFD23F" },
};
function FantaScreen({ tips = [], focusLeague = null, onInvite = null, onJoinTap = null, elo = null,squad, setSquad, base, freeTransfers, budget, stats, listing = null, race, lock, weekends = [], isPremium, onPremium, onToast, bonus = [], leagues = [], seasonPts = 0, realWeek = null, meAid = null, onCreateLeague, onJoinLeague, onLeaveLeague, onRenameLeague, needAccount, predictions = [], predAnswers = {}, predLockOf, onAnswerPrediction, standings, raceNameOf = null, oscar = null, onOscar = null, seasonSlot = "pre", delta = null }) {
  const [, setTick] = useState(0);
  useEffect(() => { const iv = setInterval(() => setTick(n => n + 1), 30000); return () => clearInterval(iv); }, []);
  const bonusPts = bonus.reduce((a, b) => a + b.pts, 0);
  const weekendPts = weekends.reduce((a, w) => a + w.total, 0);
  // 31/10: punti veri dei GP già corsi (risultati di Jolpica, regole di sempre, squadra al via di ogni weekend) + quelli
  // della sessione in corso non ancora nei risultati + i bonus dei pronostici.
  const total = seasonPts + weekendPts + bonusPts;
  const [activeLeague, setActiveLeague] = useState(focusLeague ? focusLeague.code : null);
  // 22/11 sera: dall'invito (NFC, QR, link) "Vai alla classifica della lega" apre quella lega, non la prima dell'elenco
  useEffect(() => { if (focusLeague && focusLeague.code) { setActiveLeague(focusLeague.code); setTab("leghe"); } }, [focusLeague && focusLeague.at]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [mode, setMode] = useState(null);   // "create" | "join" | "rename"
  const [draft, setDraft] = useState("");
  const [leaveArmed, setLeaveArmed] = useState(false);
  const [fullTable, setFullTable] = useState(false);   // 7/11: classifica completa della lega (pagina a parte)
  // 5/12 (design "Fanta più corta"): scheda aperta, gruppo dei pronostici, pallino del carosello, foglio, consiglio.
  const [tab, setTab] = useState(focusLeague ? "leghe" : "squadra");
  const [predGroup, setPredGroup] = useState("gp");
  const [predDot, setPredDot] = useState(0);
  const [sheet, setSheet] = useState(null);
  const [tipI, setTipI] = useState(0);
  const scRef = useRef(null), tabsRef = useRef(null);
  useBack(!!sheet, () => setSheet(null));
  // Dal registro delle novità (anello sul pezzo): se il pezzo è in un'altra scheda, si apre quella.
  useEffect(() => {
    const reveal = () => {
      const sel = window.__btRevealSel; if (!sel) return;
      const root = document.querySelector("[data-fanta-root]"), el = root && root.querySelector(sel), pan = el && el.closest("[data-fanta-panel]");
      if (pan) { window.__btRevealSel = null; setTab(pan.getAttribute("data-fanta-panel")); }
    };
    reveal(); window.addEventListener("bt-reveal", reveal);
    return () => window.removeEventListener("bt-reveal", reveal);
  }, []);
  useBack(!!mode, () => setMode(null));
  useBack(fullTable, () => setFullTable(false));
  const league = leagues.find(l => l.code === activeLeague) || leagues[0] || null;
  const rows = league ? league.members.map(m => ({ ...m, me: m.aid === meAid })) : [];
  const myPos = rows.findIndex(r => r.me) + 1;
  // I migliori di tutte le mie leghe (ognuno contato una volta sola).
  const everyone = [...new Map(leagues.flatMap(l => l.members).map(m => [m.aid, { ...m, me: m.aid === meAid }])).values()].sort((a, b) => b.pts - a.pts);
  // 19/12: i consigli arrivano da App (redazione dell'admin per prima, poi quelli calcolati dai risultati veri).
  const TIPS = Array.isArray(tips) ? tips : [];
  const tip = TIPS.length ? TIPS[tipI % TIPS.length] : null;
  // 5/12: i tasti delle leghe stanno nella scheda Leghe; se arrivano da fuori (invito, NFC) la scheda si apre da sola.
  const openMode = m => { if (m === "create" && !isPremium) { onPremium(); return; } setTab("leghe"); setDraft(m === "rename" && league ? league.name : ""); setMode(mode === m ? null : m); };
  const submit = () => {
    const v = draft.trim(); if (!v) return;
    const p = mode === "create" ? onCreateLeague(v) : mode === "join" ? onJoinLeague(v) : onRenameLeague(league.code, v);
    Promise.resolve(p).then(r => { if (!r) return; setMode(null); setDraft(""); if (typeof r === "string") setActiveLeague(r); });
  };
  const invite = () => {
    if (onInvite) { onInvite(league); return; }   // 22/11: schermata "Invita in lega" (QR, link, NFC)
    const txt = `Entra nella mia lega FantaF1 "${league.name}" su B&T: FANTA → Entra con un codice → ${league.code}`;
    if (nativeShareKind()) { shareNative({ title: "Lega FantaF1", text: txt }, "Invita nella lega"); return; }
    Promise.resolve(copyText(txt)).then(ok => onToast(ok ? "Invito copiato: mandalo ai tuoi amici" : "Codice della lega: " + league.code), () => onToast("Codice della lega: " + league.code));
  };
  const input = { flex: 1, minWidth: 0, padding: "10px 12px", borderRadius: 10, background: "rgba(255,255,255,.05)", border: `1px solid ${C.border}`, fontFamily: F_BODY, fontSize: 13, color: C.text, outline: "none" };
  const smallBtn = (label, onClick, opts = {}) => <button className="press" onClick={onClick} disabled={opts.disabled} aria-label={opts.aria} style={{ flexShrink: 0, padding: "9px 12px", borderRadius: 10, background: opts.primary ? C.accent : "rgba(255,255,255,.07)", border: `1px solid ${opts.primary ? C.accent : C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: "#fff", opacity: opts.disabled ? .45 : 1 }}>{label}</button>;
  const wkLive = race ? weekends.filter(w => w.raceId === race.id) : [];
  const wk = realWeek ? realWeek.lines.map(l => ({ id: realWeek.round + ":" + l.type, type: l.type, total: l.pts })) : wkLive;
  // 12/12 (design "Fanta Oscar 2026"): a stagione finita (oscar: { year, rounds, lockOf }) in cima la classifica finale
  // della lega e l'ingresso alla serata dei premi (src/oscar/FantaOscar.jsx), solo se la lega ha almeno un premio coi
  // dati veri; la squadra resta in parc fermé. Senza lega niente di nuovo.
  const frozen = oscar ? String(oscar.year || "") : null;
  // 30/12: nello slot del Fanta Oscar, prima e dopo le sue due settimane, la Classifica B&T (src/config/seasonalModules.js).
  const deltaOn = !!delta && (seasonSlot === "pre" || seasonSlot === "delta_return");
  const oscarKey = oscar && league ? [league.code, league.members.map(m => m.aid + ":" + m.log.length + ":" + m.pts).join(","), (oscar.rounds || []).length, meAid].join("|") : "";
  const oscarN = useMemo(() => (oscarKey ? FO.computeOscar({ members: league.members, rounds: oscar.rounds, lockOf: oscar.lockOf, meAid }).awards.length : 0), [oscarKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (fullTable && league) {
    const gpRound = league.members.length ? league.members[0].gpRound : null;
    return <ClassificaLega name={league.name} rows={rows} gpName={gpRound != null && raceNameOf ? raceNameOf(gpRound) : ""} onBack={() => setFullTable(false)} zoneOf={zoneOf} />;
  }
  // 5/12, design "Sector 4: Fanta più corta" (solo la divisione della pagina, i contenuti restano quelli veri):
  // riepilogo sempre in vista, tre schede (Squadra, Pronostici, Leghe), liste lunghe riassunte (il resto nel foglio o
  // nella classifica completa).
  const meElo = elo && meAid ? elo.ratings[meAid] : null, eloOn = !!(meElo && meElo.games > 0);
  const cd = lock && lock.lockAt ? BtLogic.countdown(lock.lockAt - nowMs()) : null;
  const pad2 = n => String(n).padStart(2, "0");
  const isHist = q => q.kind === "history" || !!((predLockOf(q) || {}).hist);
  const answered = q => predAnswers[q.id] != null;
  const openQ = predictions.filter(q => !answered(q) && (isHist(q) || !(predLockOf(q) || {}).locked));
  const groups = { gp: predictions.filter(q => !isHist(q)), quiz: predictions.filter(isHist) };
  const grp = groups[predGroup].length || !groups.gp.length && !groups.quiz.length ? predGroup : predGroup === "gp" ? "quiz" : "gp";
  const zq = qZones(rows.length);
  const top = rows.slice(0, 5), meRow = myPos > 5 ? rows[myPos - 1] : null;
  const TABS = [["squadra", "Squadra"], ["pron", "Pronostici"], ["leghe", "Leghe"]];
  const tabI = Math.max(0, TABS.findIndex(t => t[0] === tab));
  const pickTab = k => {
    if (k === tab) return;
    fx.play("tick"); setTab(k);
    const sc = scRef.current, tb = tabsRef.current;
    if (sc && tb && sc.scrollTop > tb.offsetTop) sc.scrollTo({ top: tb.offsetTop, behavior: "smooth" });
  };
  const tabKey = e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = (tabI + (e.key === "ArrowRight" ? 1 : 2)) % 3; pickTab(TABS[n][0]);
    const b = tabsRef.current && tabsRef.current.querySelector(`[data-fanta-tab="${TABS[n][0]}"]`); if (b) b.focus();
  };
  const leagueRow = (u, i) => {
    const zone = zoneOf(i + 1, rows.length);
    return (
      <div key={u.aid} className={"lr" + (u.me ? " me" : "") + (zone === "q1" ? " zq1" : zone === "q2" ? " zq2" : "")} data-zone={zone} data-league-row={u.aid} data-league-me={u.me ? u.pts : undefined}>
        <span className={"p" + (i < 3 ? " g" + (i + 1) : "")}>{i + 1}</span>
        <div style={{ minWidth: 0 }}>
          <b>{u.name}</b>{u.me && <span className="me-tag">TU</span>}
          <small>{u.team || "Squadra senza nome"}{elo && elo.ratings[u.aid] && elo.ratings[u.aid].games > 0 && <span data-elo={elo.ratings[u.aid].rating}> · ELO {elo.ratings[u.aid].rating}</span>}</small>
        </div>
        <span className="pt">{fmtPts(u.pts)}</span>
      </div>
    );
  };
  return (
    <div className="fanta-short" data-fanta-root="" data-fanta-tabset={tab} style={{ position: "relative", height: "100%", overflow: "hidden", "--f-accent": C.accent }}>
      <style>{FANTA_CSS}</style>
      <div ref={scRef} className="scrollcol" style={{ height: "100%" }}>
        {frozen && league && (
          <section className="card fin" data-final-league={league.code} aria-label={`Classifica finale ${frozen} di ${league.name}`}>
            <div className="ch"><h3>Classifica finale {frozen}</h3><span className="r">{rows.length} {rows.length === 1 ? "squadra" : "squadre"}</span></div>
            {leagues.length > 1 ? (
              <div className="fin-l" role="group" aria-label="Quale lega">{leagues.map(l => <button key={l.code} type="button" data-final-pick={l.code} aria-pressed={league.code === l.code} onClick={() => setActiveLeague(l.code)}>{l.name}</button>)}</div>
            ) : <p className="fin-n">{league.name}</p>}
            <div data-league-table="">
              {rows.slice(0, 3).map((u, i) => leagueRow(u, i))}
              {myPos > 3 && <><div className="gap" aria-hidden="true">…</div>{leagueRow(rows[myPos - 1], myPos - 1)}</>}
            </div>
            {seasonSlot === "oscar" && oscarN > 0 && onOscar && (
              <button type="button" className="oscar" data-oscar-entry={league.code} onClick={() => onOscar(league.code)} aria-label={`Fanta Oscar ${frozen} di ${league.name}: ${oscarN} premi`}>
                <span className="cup"><Icon name="trophy" size={19} color="#1C1405" /></span>
                <span className="t"><b>FANTA OSCAR {frozen}</b><small>La serata dei premi della lega · {oscarN} {oscarN === 1 ? "premio" : "premi"}</small></span>
                <Icon name="chevron" size={14} color="#F5B83D" />
              </button>
            )}
            {deltaOn && <DeltaPoints {...delta} />}
          </section>
        )}
        {!(frozen && league) && deltaOn && <DeltaPoints {...delta} />}
        <section className="hero" data-fanta-hero="" aria-label="Riepilogo del Fanta">
          <div className="row">
            <div className="kpi"><small>Punti stagione</small><b data-fanta-total=""><RollNumber value={total} /></b>{bonusPts ? <em>+{bonusPts} bonus</em> : null}</div>
            <div className="kpi"><small>In lega</small>{myPos > 0 ? <b data-fanta-pos={myPos}>{myPos}°<span className="u"> /{rows.length}</span></b> : <b className="off">–</b>}</div>
            <div className="kpi"><small>ELO</small>{eloOn ? <><b data-fanta-elo-kpi={meElo.rating}>{meElo.rating}</b>{meElo.last ? <em className={meElo.last < 0 ? "down" : ""}>{meElo.last > 0 ? "▲" + meElo.last : "▼" + Math.abs(meElo.last)}</em> : null}</> : <b className="off">–</b>}</div>
          </div>
          {frozen ? (
            <div className="dead" role="status" data-team-lock="season"><Icon name="lock" size={14} color={C.gold} /><span>Stagione {frozen} conclusa · parc fermé</span></div>
          ) : lock && lock.locked ? (
            <div className="dead locked" role="status" data-team-lock="locked"><Icon name="lock" size={14} color={C.accentInk} /><span>Squadra bloccata · si riapre a fine gara</span>{lock.unlockAt && !lock.demo ? <b>{fmtRome(lock.unlockAt)}</b> : null}</div>
          ) : race ? (
            <div className="dead" data-team-lock="open"><i aria-hidden="true" /><span>Chiusura squadra · {race.name}</span>{cd ? <b data-countdown="" aria-label={`Mancano ${cd.d} giorni, ${cd.h} ore e ${cd.m} minuti`}>{cd.d ? cd.d + "g " : ""}{pad2(cd.h)}:{pad2(cd.m)}</b> : <b style={{ fontSize: 12 }}>all'inizio delle qualifiche</b>}</div>
          ) : (
            <div className="dead"><span>Stagione conclusa</span></div>
          )}
        </section>

        <div className="tabs" ref={tabsRef}>
          <div className="seg" role="tablist" aria-label="Sezioni del Fanta" onKeyDown={tabKey}>
            <div className="pill" aria-hidden="true" style={{ transform: `translateX(calc(${tabI * 100}% + ${tabI * 3}px))` }} />
            {TABS.map(([k, label]) => (
              <button key={k} type="button" role="tab" id={"fanta-t-" + k} data-fanta-tab={k} aria-controls={"fanta-p-" + k} aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} onClick={() => pickTab(k)}>
                {label}{k === "pron" && openQ.length > 0 && <span className="dot" aria-label={`${openQ.length} da fare`}>{openQ.length}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* SQUADRA */}
        <section className="panel" id="fanta-p-squadra" role="tabpanel" aria-labelledby="fanta-t-squadra" data-fanta-panel="squadra" hidden={tab !== "squadra"}>
          <FantaSquadCard squad={squad} setSquad={setSquad} base={base} freeTransfers={freeTransfers} budget={budget} stats={stats} listing={listing} race={race} lock={lock} onToast={onToast} needAccount={needAccount} standings={standings} banner={false} frozen={frozen} />
          <div className="card">
            <div className="ch"><h3>Questo weekend</h3>{race && <span className="r">{race.name}</span>}</div>
            <div className="wk"><b data-weekend-pts="" style={{ color: wk.length ? C.text : C.dim }}>{wk.reduce((a, w) => a + w.total, 0)} pt</b>
              {wk.length ? <div style={{ flex: 1, minWidth: 0 }}>{wk.map(w => (
                <div key={w.id} data-weekend-row={w.type} className="wkrow"><span>{w.type === "PEN" ? "Cambi oltre i gratis" : sessionLabelIt(w.type)}</span><b style={{ color: w.total < 0 ? "#FF5A5F" : TIMING.green }}>{w.total > 0 ? "+" : ""}{w.total}</b></div>
              ))}</div> : <p>I punti arrivano con qualifiche e gara: si calcolano dai risultati veri con la squadra che avevi al via del weekend.</p>}
            </div>
          </div>
          {isPremium ? (
            <div className="card" data-fanta-tips="">
              <div className="ch"><h3>Consiglio pre-gara</h3>{tip && <span className="r">{TIPS.indexOf(tip) + 1} di {TIPS.length}</span>}</div>
              {tip ? <div className="tip" data-fanta-tip={tip.source}><b>{tip.driver}</b><span>{tip.note}</span><small style={{ display: "block", marginTop: 3, fontSize: 10.5, letterSpacing: .6, color: C.dim }}>{tip.source === "custom" ? "Redazione" : "Dai risultati veri"}</small></div>
                : <div className="tip" data-fanta-tip="none"><span>Consigli in arrivo per questo weekend.</span></div>}
              {TIPS.length > 1 && <button type="button" className="link" onClick={() => setTipI(i => (i + 1) % TIPS.length)}>Vedi l'altro consiglio ›</button>}
            </div>
          ) : (
            <PremiumLockCard icon="bulb" title="Consigli formazione pre-gara" desc="Suggerimenti della redazione su chi schierare prima di ogni weekend." onPremium={onPremium} />
          )}
          <div className="rules"><FantaRules /></div>
        </section>

        {/* PRONOSTICI */}
        <section className="panel" id="fanta-p-pron" role="tabpanel" aria-labelledby="fanta-t-pron" data-fanta-panel="pron" hidden={tab !== "pron"}>
          {predictions.length ? <>
            <div className="prog"><span>{predictions.filter(answered).length} di {predictions.length} risposti</span><div className="bar"><i style={{ width: (predictions.filter(answered).length / predictions.length * 100) + "%" }} /></div><span>+1 pt ciascuno</span></div>
            {groups.gp.length > 0 && groups.quiz.length > 0 && (
              <div className="sub" role="group" aria-label="Quali pronostici">
                <button type="button" data-pred-group="gp" aria-pressed={grp === "gp"} onClick={() => { setPredGroup("gp"); setPredDot(0); }}>{race ? race.name : "Gara"} · {groups.gp.length}</button>
                <button type="button" data-pred-group="quiz" aria-pressed={grp === "quiz"} onClick={() => { setPredGroup("quiz"); setPredDot(0); }}>Quiz · {groups.quiz.length}</button>
              </div>
            )}
            {["gp", "quiz"].map(g => groups[g].length ? (
              <div key={g} className="flush" hidden={g !== grp}>
                <div className="car" aria-label="Pronostici, scorri di lato" onScroll={e => { const c = e.currentTarget, w = (c.firstElementChild ? c.firstElementChild.offsetWidth : 1) + 10; setPredDot(Math.round(c.scrollLeft / w)); }}>
                  {groups[g].map(q => <div key={q.id} className="qwrap"><PredictionCard q={q} answer={predAnswers[q.id] != null ? predAnswers[q.id] : null} lock={predLockOf(q)} onAnswer={v => onAnswerPrediction(q, v)} /></div>)}
                </div>
                {groups[g].length > 1 && <div className="dots" aria-hidden="true">{groups[g].map((q, i) => <i key={q.id} className={i === Math.min(predDot, groups[g].length - 1) ? "on" : ""} />)}</div>}
              </div>
            ) : null)}
          </> : <p className="empty" data-pred-empty="">Adesso non ci sono pronostici aperti: i nuovi arrivano prima di ogni weekend.</p>}
          <div className="card bonus">
            <b data-bonus-total="" style={{ color: bonusPts ? TIMING.green : C.dim }}>+{bonusPts}</b>
            <p>punti bonus dai pronostici<br />delle gare passate</p>
            <button type="button" className="link" data-bonus-open="" onClick={() => setSheet("bonus")}>Dettaglio ›</button>
          </div>
        </section>

        {/* LEGHE */}
        <section className="panel" id="fanta-p-leghe" role="tabpanel" aria-labelledby="fanta-t-leghe" data-fanta-panel="leghe" hidden={tab !== "leghe"}>
          <div className="chips scrollrow">
            {leagues.map(l => (
              <button key={l.code} type="button" data-league={l.code} className={league && league.code === l.code ? "on" : ""} onClick={() => { setActiveLeague(l.code); setMode(null); setLeaveArmed(false); }}>{l.name}</button>
            ))}
            <button type="button" data-league-new="" className="gold" onClick={() => openMode("create")}>{!isPremium && <Icon name="lock" size={11} color={C.gold} />} + Nuova lega</button>
            <button type="button" data-league-join="" onClick={() => openMode("join")}>Entra con un codice</button>
          </div>
          {mode && (
            <div style={{ display: "flex", gap: 8 }}>
              <label htmlFor="leagueDraft" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>{mode === "join" ? "Codice della lega" : "Nome della lega"}</label>
              <input id="leagueDraft" value={draft} onChange={e => setDraft(mode === "join" ? e.target.value.toUpperCase() : e.target.value)} placeholder={mode === "join" ? "Codice, per esempio BT-7Q2K" : "Nome della lega"} maxLength={40} style={input} />
              {smallBtn(mode === "create" ? "Crea lega" : mode === "join" ? "Entra" : "Salva nome", submit, { primary: true, disabled: !draft.trim() })}
            </div>
          )}
          {mode === "join" && onJoinTap && (nfcPlug() || camAvail()) && (
            <div data-league-join-alt="" style={{ display: "flex", gap: 8, marginTop: -4, flexWrap: "wrap" }}>
              <span style={{ width: "100%", fontFamily: F_BODY, fontSize: 11, color: C.dim }}>Oppure, senza scrivere il codice:</span>
              {nfcPlug() && smallBtn("Avvicina i telefoni (NFC)", () => onJoinTap("leggi"))}
              {camAvail() && smallBtn("Inquadra il QR", () => onJoinTap("scan"))}
            </div>
          )}
          {!leagues.length && !mode && <p className="empty" data-league-empty="">Crea una lega o entra col codice di un amico. I punti si calcolano dai risultati veri di ogni GP, con le regole del FantaF1 e la squadra che ognuno aveva al via del weekend.</p>}
          {league && (
            <div className="card lg" data-league-card={league.code}>
              <div className="ch"><h3>{league.name}</h3><span className="r">{league.members.length} {league.members.length === 1 ? "partecipante" : "partecipanti"}</span></div>
              <p>{league.owner === meAid ? "Creata da te" : "Sei un membro"} · {league.members.length} {league.members.length === 1 ? "partecipante" : "partecipanti"} · codice <span style={{ color: C.muted }}>{league.code}</span></p>
              <div className="acts">
                {smallBtn("Invita amici", invite, { primary: true })}
                {league.owner === meAid && smallBtn("Rinomina", () => openMode("rename"))}
                {smallBtn(leaveArmed ? "Esci davvero?" : "Esci dalla lega", () => { if (leaveArmed) { setLeaveArmed(false); onLeaveLeague(league.code); } else setLeaveArmed(true); })}
              </div>
            </div>
          )}
          {league && (
            <div className="card">
              <button type="button" className="ch chbtn" data-league-open="" aria-label={`Classifica completa di ${league.name}`} onClick={() => setFullTable(true)}><h3>Classifica lega</h3><span className="r">{rows.length} {rows.length === 1 ? "squadra" : "squadre"}</span></button>
              <div data-league-table="">
                {top.map((u, i) => leagueRow(u, i))}
                {meRow && <><div className="gap" aria-hidden="true">…</div>{leagueRow(meRow, myPos - 1)}</>}
              </div>
              {zq.q1 > 0 && <div className="zones"><span><i style={{ background: LEAGUE_ZONES.q2.ink }} />Zona Q2 dal {rows.length - zq.q1 - zq.q2 + 1}°</span><span><i style={{ background: LEAGUE_ZONES.q1.ink }} />Zona Q1 dal {rows.length - zq.q1 + 1}°</span></div>}
              <button type="button" className="link" data-league-full-btn="" onClick={() => setFullTable(true)}>Classifica completa · {rows.length} ›</button>
            </div>
          )}
          {league && <p className="note" data-league-note="">Punti dei GP veri (gara, qualifiche, Sprint) con le regole del FantaF1 e la squadra di ognuno al via del weekend; i cambi oltre i gratis tolgono punti. Contano i weekend da quando si ha la squadra in app.{zq.q1 > 0 ? ` Come nelle qualifiche 2026: con ${rows.length} squadre le ultime ${zq.q1} sono in Zona Q1 e le ${zq.q2} prima in Zona Q2.` : ""}</p>}
          <div className="flush"><FantaEloCard elo={elo} meAid={meAid} people={everyone} /></div>
          {everyone.length >= 2 && (
            <div className="card" data-fanta-podium="" style={{ paddingBottom: 0, overflow: "hidden" }}>
              <div className="ch"><h3>I migliori di tutte le leghe</h3></div>
              <Podium label="Podio di tutte le mie leghe" items={everyone.slice(0, 3).map((u, i) => ({ title: u.me ? "Tu" : u.name, value: fmtPts(u.pts), figure: <UserFigure user={u} place={i + 1} /> }))} />
            </div>
          )}
        </section>
      </div>

      <div className={"scrim" + (sheet ? " on" : "")} onClick={() => setSheet(null)} />
      <section className={"sheet" + (sheet ? " on" : "")} role="dialog" aria-modal="true" aria-hidden={sheet ? "false" : "true"} aria-labelledby="fantaSheetT" data-fanta-sheet={sheet || undefined}>
        <div className="sh"><div className="grab" /><div><h3 id="fantaSheetT">Punti bonus · +{bonusPts}</h3><button type="button" className="x" aria-label="Chiudi" onClick={() => setSheet(null)}><Icon name="close" size={13} sw={2.2} /></button></div></div>
        <div className="sb">
          {bonus.length ? <>
            <p className="hint">I pronostici azzeccati</p>
            {bonus.map(x => <div key={x.id} className="br"><span>{x.label}</span><b>+{x.pts}</b></div>)}
          </> : <p className="hint">Meteo delle sessioni (pagina Race → Meteo) e sondaggi indovinati valgono +2 punti; ogni previsione avanzata giusta +1.</p>}
        </div>
      </section>
    </div>
  );
}

// Stile del design "Fanta più corta" (solo la divisione della pagina): riepilogo, schede, carte, foglio.
const FANTA_CSS = `
.fanta-short{--f-card:#0F0F12;--f-raised:#15161B;--f-chip:#1C1D24;--f-border:#232329;--f-strong:#fff;--f-muted:#A1A1AA;--f-faint:#6B6B75;--f-gold:#F5B83D;--f-ok:#34D399;--f-q2:#FFD23F;--f-q1:#FF5A5F;--f-font:"Titillium Web",system-ui,sans-serif}
.fanta-short button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fanta-short :focus-visible{outline:2px solid #fff;outline-offset:2px}
.fanta-short .fin{margin:4px 16px 12px}
.fanta-short .fin-n{margin:-6px 0 6px;font-family:var(--f-font);font-size:12px;color:var(--f-faint)}
.fanta-short .fin-l{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:-4px 0 6px}.fanta-short .fin-l::-webkit-scrollbar{display:none}
.fanta-short .fin-l button{flex:none;border:1px solid var(--f-border);background:transparent;border-radius:99px;padding:5px 11px;font-family:var(--f-font);font-size:12px;font-weight:700;color:var(--f-muted);min-height:32px}
.fanta-short .fin-l button[aria-pressed=true]{background:var(--f-chip);color:var(--f-strong);border-color:var(--f-faint)}
.fanta-short .oscar{display:flex;align-items:center;gap:12px;width:100%;margin-top:12px;padding:12px 14px;border-radius:14px;border:1px solid rgba(245,184,61,.45);background:linear-gradient(135deg,rgba(245,184,61,.2),rgba(245,184,61,.04));text-align:left}
.fanta-short .oscar .cup{width:38px;height:38px;border-radius:50%;background:var(--f-gold);display:grid;place-items:center;flex:none}
.fanta-short .oscar .t{flex:1;min-width:0}.fanta-short .oscar b{display:block;font:italic 900 16px/1.1 var(--f-font);color:var(--f-strong)}
.fanta-short .oscar small{display:block;margin-top:3px;font-family:var(--f-font);font-size:12px;color:var(--f-muted)}
.fanta-short .hero{margin:4px 16px 0;padding:14px;border-radius:16px;background:linear-gradient(135deg,color-mix(in srgb,var(--f-accent,#FF1801) 22%,var(--f-card)),var(--f-card) 60%);border:1px solid var(--f-border)}
.fanta-short .hero .row{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px}
.fanta-short .kpi small{display:block;font-family:var(--f-font);font-size:11px;color:var(--f-faint);margin-bottom:3px}
.fanta-short .kpi b{font:italic 900 28px/1 var(--f-font);color:var(--f-strong)}.fanta-short .kpi b .u{font-size:13px;color:var(--f-muted);font-style:normal;font-weight:600}
.fanta-short .kpi b.off{color:var(--f-faint)}
.fanta-short .kpi em{display:block;margin-top:3px;font-style:normal;font-family:var(--f-font);font-size:11px;font-weight:700;color:var(--f-ok)}.fanta-short .kpi em.down{color:var(--f-q1)}
.fanta-short .dead{margin-top:12px;display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:#000;border:1px solid var(--f-border);font-family:var(--f-font);font-size:13px;color:#ECECEF}
.fanta-short .dead span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fanta-short .dead i{width:8px;height:8px;border-radius:50%;flex:none;background:var(--f-accent,#FF1801);box-shadow:0 0 8px var(--f-accent,#FF1801);animation:fs-pulse 1.4s ease-in-out infinite}
@keyframes fs-pulse{50%{opacity:.35}}
.fanta-short .dead b{font-size:15px;color:var(--f-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fanta-short .dead.locked{border-color:color-mix(in srgb,var(--f-accent,#FF1801) 45%,transparent)}
.fanta-short .tabs{position:sticky;top:0;z-index:5;background:linear-gradient(180deg,#000 82%,transparent);padding:12px 16px 10px}
.fanta-short .seg{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:3px;border-radius:14px;background:var(--f-card);border:1px solid var(--f-border);position:relative}
.fanta-short .seg button{position:relative;z-index:1;border:0;background:transparent;height:38px;border-radius:11px;font-family:var(--f-font);font-size:14px;font-weight:700;color:var(--f-muted);display:flex;align-items:center;justify-content:center;gap:6px}
.fanta-short .seg button[aria-selected=true]{color:var(--f-strong)}
.fanta-short .seg .pill{position:absolute;z-index:0;top:3px;bottom:3px;left:3px;width:calc((100% - 12px)/3);border-radius:11px;background:var(--f-accent,#FF1801);transition:transform .3s cubic-bezier(.3,.8,.3,1)}
.fanta-short .dot{min-width:18px;height:18px;border-radius:9px;background:var(--f-gold);color:#1C1405;font-size:11px;font-weight:700;display:grid;place-items:center;padding:0 5px}
.fanta-short .panel{padding:4px 0 24px;display:flex;flex-direction:column;gap:12px}
.fanta-short .panel[hidden]{display:none}
.fanta-short .panel > *:not(.flush):not(.rules):not(.car){margin-left:16px;margin-right:16px}
.fanta-short .panel > .card{margin-bottom:0}
.fanta-short .flush > *, .fanta-short .rules > *{margin-bottom:0 !important}
.fanta-short .card{background:var(--f-card);border:1px solid var(--f-border);border-radius:16px;padding:14px}
.fanta-short .ch{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.fanta-short .chbtn{width:100%;border:0;background:none;padding:0;text-align:left}
.fanta-short .ch h3{margin:0;font:italic 900 15px/1 var(--f-font);color:var(--f-strong);text-transform:uppercase}
.fanta-short .ch .r{margin-left:auto;font-family:var(--f-font);font-size:12px;color:var(--f-faint)}
.fanta-short .link{border:0;background:transparent;color:var(--f-gold);font-family:var(--f-font);font-weight:700;font-size:13px;padding:6px 0;display:flex;align-items:center;gap:4px;min-height:36px}
.fanta-short .wk{display:flex;align-items:flex-start;gap:12px}
.fanta-short .wk > b{font:italic 900 26px/1 var(--f-font);white-space:nowrap}
.fanta-short .wk p{margin:0;font-family:var(--f-font);font-size:12px;color:var(--f-muted);line-height:1.35}
.fanta-short .wkrow{display:flex;align-items:center;gap:8px;padding:2px 0;font-family:var(--f-font);font-size:12.5px;color:var(--f-muted)}.fanta-short .wkrow span{flex:1}
.fanta-short .tip{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-family:var(--f-font);font-size:13px;line-height:1.4;color:var(--f-muted)}
.fanta-short .tip b{color:var(--f-gold)}
.fanta-short .prog{display:flex;align-items:center;gap:10px;font-family:var(--f-font);font-size:13px;color:var(--f-muted)}
.fanta-short .bar{flex:1;height:6px;border-radius:3px;background:var(--f-chip);overflow:hidden}.fanta-short .bar i{display:block;height:100%;background:var(--f-gold);border-radius:3px}
.fanta-short .sub{display:flex;gap:6px;flex-wrap:wrap}
.fanta-short .sub button{border:1px solid var(--f-border);background:transparent;border-radius:99px;padding:6px 12px;font-family:var(--f-font);font-size:13px;font-weight:700;color:var(--f-muted);min-height:34px}
.fanta-short .sub button[aria-pressed=true]{background:var(--f-chip);color:var(--f-strong);border-color:var(--f-faint)}
.fanta-short .car{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 16px 4px;scrollbar-width:none;align-items:flex-start}.fanta-short .car::-webkit-scrollbar{display:none}
.fanta-short .qwrap{flex:none;width:calc(100% - 26px);scroll-snap-align:center}
.fanta-short .qwrap > [data-prediction]{margin-bottom:0 !important;min-height:184px}
.fanta-short .dots{display:flex;justify-content:center;gap:6px;margin-top:10px}.fanta-short .dots i{width:6px;height:6px;border-radius:3px;background:var(--f-border);transition:transform .2s,background-color .2s}.fanta-short .dots i.on{background:var(--f-gold);transform:scaleX(2)}
.fanta-short .bonus{display:flex;align-items:center;gap:12px}
.fanta-short .bonus > b{font:italic 900 30px/1 var(--f-font)}.fanta-short .bonus p{margin:0;font-family:var(--f-font);font-size:13px;color:var(--f-muted);line-height:1.35}
.fanta-short .bonus .link{margin-left:auto}
.fanta-short .empty{margin:0;font-family:var(--f-font);font-size:13px;color:var(--f-faint);line-height:1.5}
.fanta-short .chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 !important;padding:0 16px}.fanta-short .chips::-webkit-scrollbar{display:none}
.fanta-short .chips button{flex:none;display:inline-flex;align-items:center;gap:5px;border:1px solid var(--f-border);background:transparent;border-radius:99px;padding:7px 12px;font-family:var(--f-font);font-size:13px;font-weight:700;color:var(--f-muted);min-height:36px}
.fanta-short .chips button.on{background:var(--f-accent,#FF1801);border-color:var(--f-accent,#FF1801);color:#fff}
.fanta-short .chips button.gold{color:var(--f-gold);border-color:rgba(245,184,61,.35)}
.fanta-short .lg p{margin:-4px 0 10px;font-family:var(--f-font);font-size:12px;color:var(--f-faint)}
.fanta-short .lg .acts{display:flex;gap:6px;flex-wrap:wrap}
.fanta-short .lr{display:grid;grid-template-columns:28px 1fr auto;gap:10px;align-items:center;padding:9px 4px;border-top:1px solid var(--f-border);font-family:var(--f-font);font-size:14px}
.fanta-short [data-league-table] .lr:first-child{border-top:0}
.fanta-short .lr .p{font:italic 900 16px/1 var(--f-font);text-align:center;color:var(--f-muted)}
.fanta-short .lr .p.g1{color:var(--f-gold)}.fanta-short .lr .p.g2{color:#C0C4CC}.fanta-short .lr .p.g3{color:#C98A4B}
.fanta-short .lr b{color:var(--f-strong);font-size:14px}.fanta-short .lr small{display:block;font-size:11px;color:var(--f-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fanta-short .lr .pt{font-size:13px;color:#ECECEF;font-variant-numeric:tabular-nums}
.fanta-short .lr.me{background:color-mix(in srgb,var(--f-accent,#FF1801) 14%,transparent);border-radius:10px;border-top-color:transparent}
.fanta-short .me-tag{font-size:10px;font-weight:700;background:var(--f-accent,#FF1801);color:#fff;border-radius:4px;padding:1px 5px;margin-left:6px}
.fanta-short .lr.zq2{box-shadow:inset 3px 0 0 var(--f-q2)}.fanta-short .lr.zq1{box-shadow:inset 3px 0 0 var(--f-q1)}
.fanta-short .gap{text-align:center;color:var(--f-faint);font-size:12px;padding:4px 0}
.fanta-short .zones{display:flex;gap:12px;font-family:var(--f-font);font-size:11px;color:var(--f-faint);margin-top:8px;flex-wrap:wrap}.fanta-short .zones i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.fanta-short .note{margin:-4px 20px 0 !important;font-family:var(--f-font);font-size:11px;color:var(--f-faint);line-height:1.45}
.fanta-short .scrim{position:absolute;inset:0;background:rgba(0,0,0,.66);z-index:640;opacity:0;pointer-events:none;transition:opacity .25s}.fanta-short .scrim.on{opacity:1;pointer-events:auto}
.fanta-short .sheet{position:absolute;left:0;right:0;bottom:0;z-index:641;max-height:84%;display:flex;flex-direction:column;background:var(--f-raised);border-top:1px solid var(--f-border);border-radius:22px 22px 0 0;transform:translateY(105%);transition:transform .4s cubic-bezier(.2,.85,.25,1)}
.fanta-short .sheet.on{transform:none}
.fanta-short .sheet .sh{padding:10px 16px 8px;border-bottom:1px solid var(--f-border)}
.fanta-short .grab{width:42px;height:5px;border-radius:3px;background:var(--f-border);margin:0 auto 10px}
.fanta-short .sheet .sh > div:last-child{display:flex;align-items:center}.fanta-short .sheet h3{margin:0;font:italic 900 18px/1 var(--f-font);color:var(--f-strong)}
.fanta-short .sheet .x{margin-left:auto;width:36px;height:36px;border-radius:50%;border:1px solid var(--f-border);background:transparent;display:grid;place-items:center}
.fanta-short .sheet .sb{overflow-y:auto;padding:6px 16px 20px}
.fanta-short .sheet .hint{font-family:var(--f-font);font-size:12px;color:var(--f-faint);margin:6px 0 4px;line-height:1.45}
.fanta-short .br{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--f-border);font-family:var(--f-font);font-size:13px;color:var(--f-muted)}.fanta-short .br b{margin-left:auto;color:var(--f-ok)}
@media (prefers-reduced-motion:reduce){.fanta-short *{transition:none!important;animation:none!important}}
`;

export default FantaScreen;
