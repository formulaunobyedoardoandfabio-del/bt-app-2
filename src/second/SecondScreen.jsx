// Second Screen (tutto schermo, in orizzontale): spostato da App.jsx il 30/11 per alleggerire l'avvio.
// Si carica con React.lazy solo quando lo apri (pezzo "second-screen"); quello che usa da App.jsx arriva dagli export
// in fondo ad App.jsx (quando questo file parte, App.jsx è già pronto).
import React, { useEffect, useRef, useState } from "react";
import { local } from "../services/firebase";
import { fx } from "../services/fx";
import LiveSim from "../logic/live-sim";
import Oled from "../logic/oled";
import { byId as glossaryById } from "../logic/glossary";
import { Gloss, GlossarySheet, ObDataCard, WatchPanel, ssObCar } from "../App";
import { C, DnfRow, DnfTile, DotdVote, FLAG_UI, F_BODY, F_HEAD, Icon, InsightBanner, InsightPopup, LiveMap, LiveNotice, RADIO_EMPTY, RaceControlList, RadioList, SS_DRIVERS, SS_WIDGETS, SectorCells, SkyIcon, SsLapCharts, SsWidget, TEAMS, TIMING, TYRES_EMPTY, WX_EMPTY, Watermark, alpha, driverById, fmtGap, insightTypesOf, isBlockedMsg, isDemoLive, isOf1Live, isRaceType, liveCounter, radioFeed, sessionName, sessionWeather, ssChosen, trackOf, tyreUi, useBack, useKeepAwake, weekendWeather } from "../App";

// Due colonne ai lati della mappa, ognuna alta 2 posti (4 mezzi posti): una grafica è alta ½ posto (h 1),
// 1 posto (h 2), 1 posto e mezzo (h 3) o 2 posti (h 4). L'altezza si cambia con la maniglietta in basso a destra.
const SS_COL_UNITS = 4;
const SS_SIZE_TEXT = { 1: "½ posto", 2: "1 posto", 3: "1 posto e mezzo", 4: "2 posti" };
const ssUsed = col => col.reduce((a, w) => a + w.h, 0);
const ssWhere = (layout, id) => { for (const side of ["left", "right"]) { const i = layout[side].findIndex(w => w.id === id); if (i >= 0) return { side, i }; } return null; };
const ssFit = h => Math.max(1, Math.min(SS_COL_UNITS, Math.floor(h)));   // la misura più grande che sta in h mezzi posti
// Nuova altezza di una grafica (h in mezzi posti, da 1 a 4). Se nella colonna non c'è posto, le altre grafiche
// della colonna si stringono (prima quella sotto, poi quella sopra) fino a ½ posto; se non basta, la grafica
// si ferma all'altezza più grande possibile (capped).
function ssResize(layout, id, h) {
  const at = ssWhere(layout, id); if (!at) return { layout, capped: false, others: 0 };
  const col = layout[at.side].map(w => ({ ...w })), others = col.length - 1;
  const want = ssFit(h), target = Math.min(want, SS_COL_UNITS - others);
  col[at.i].h = target;
  let over = ssUsed(col) - SS_COL_UNITS;
  const order = col.map((w, i) => i).filter(i => i > at.i).concat(col.map((w, i) => i).filter(i => i < at.i).reverse());
  for (const i of order) { if (over <= 0) break; const cut = Math.min(over, col[i].h - 1); col[i].h -= cut; over -= cut; }
  return { layout: { ...layout, [at.side]: col }, capped: want > target, others };
}
const ssCapText = others => others === 1
  ? "Alta 2 posti solo se è da sola nella colonna: sposta o togli l'altra grafica (tasto Modifica)."
  : `Con altre ${others} grafiche nella colonna arriva al massimo a ${SS_SIZE_TEXT[SS_COL_UNITS - others]}: per farla più alta sposta o togli un'altra grafica (tasto Modifica).`;

// Scheda di una grafica, a tutto schermo dentro il Second Screen (sempre in orizzontale). Indietro torna alla diretta.
function SsSheet({ id, st, live, race, standings, prefs, setPrefs, vote, onVote, onOpenPicker, onBack, chat, blocked = [], onChatSend }) {
  const [hover, setHover] = useState(null);
  const [draft, setDraft] = useState("");
  const title = (SS_WIDGETS.find(w => w[0] === id) || [id, id])[1];
  const th = { fontFamily: F_BODY, fontWeight: 700, fontSize: 9.5, letterSpacing: .8, color: C.dim, textAlign: "left", padding: "4px 6px", whiteSpace: "nowrap" };
  const td = { fontFamily: F_BODY, fontSize: 11.5, color: C.text, padding: "5px 6px", borderTop: `1px solid ${C.divider}`, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
  const noLive = <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12.5, color: C.dim }}>Questa scheda si riempie durante le sessioni in diretta.</p>;
  let body = null, attrs = {};
  if (id === "classifica") body = !st ? <SsWidget id="classifica" h={4} st={null} standings={standings} prefs={prefs} /> : (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead><tr>{["POS", "PILOTA", isRaceType(st.type) ? "DISTACCO" : "MIGLIOR GIRO", isRaceType(st.type) ? "INTERVALLO" : "", "ULTIMO GIRO", "GOMME", "SOSTE", ""].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
      <tbody>{st.cars.map(c => { const d = driverById(c.id); return (
        <tr key={c.id} data-ss-sheet-row={c.id} style={{ opacity: c.dnf ? .85 : 1 }}>
          <td style={{ ...td, fontFamily: F_HEAD, fontWeight: 800 }}>{c.pos}</td>
          <td style={td}><span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><span style={{ width: 3, height: 13, borderRadius: 2, background: c.color }} /><b style={{ fontFamily: F_HEAD }}>{c.code}</b><span style={{ color: C.muted }}>{d ? d.full : ""}</span></span></td>
          <td style={{ ...td, color: c.dnf ? "#FF5A5F" : C.muted }}>{c.dnf ? "RITIRATO" : isRaceType(st.type) ? (c.pos === 1 ? "LEADER" : c.lapsDown > 0 ? `+${c.lapsDown} giri` : fmtGap(c.gap)) : (c.best ? LiveSim.fmtLap(c.best.time) : "–")}</td>
          <td style={{ ...td, color: C.muted }}>{c.dnf || !isRaceType(st.type) || c.pos === 1 ? "" : fmtGap(c.interval)}</td>
          <td style={td}>{c.last ? LiveSim.fmtLap(c.last.time) : "–"}</td>
          <td style={td}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: "50%", border: `2.5px solid ${tyreUi(c.tyre)[0]}` }} />{c.tyreAge != null ? c.tyreAge + "g" : "–"}</span></td>
          <td style={td}>{c.stops}</td>
          <td style={td}>{c.dnf ? <DnfTile cause={c.dnf.cause} width={46} style={{ padding: 1, borderRadius: 6 }} /> : c.pit ? <span style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 10, color: TIMING.pit }}>BOX</span> : null}</td>
        </tr>
      ); })}</tbody>
    </table>
  );
  else if (id === "settori") body = !st ? noLive : (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "6px 14px" }}>
      {st.cars.map(c => (
        <div key={c.id} data-ss-sheet-row={c.id} style={{ display: "flex", alignItems: "center", gap: 7, padding: "4px 0", borderTop: `1px solid ${C.divider}` }}>
          <span style={{ width: 18, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: C.text }}>{c.pos}</span>
          <span style={{ width: 3, alignSelf: "stretch", borderRadius: 2, background: c.color }} />
          <span style={{ width: 30, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: C.text }}>{c.code}</span>
          {c.dnf ? <DnfRow c={c} width={60} /> : <SectorCells c={c} compact style={{ flex: 1, minWidth: 0 }} />}
        </div>
      ))}
    </div>
  );
  else if (id === "telemetria") {
    const ids = st ? st.cars.map(c => c.id) : [], cur = ids.includes(prefs.tel) ? prefs.tel : ids[0];
    attrs = { "data-ss-tel-driver": cur || "" };
    body = !st || !live ? noLive : (
      <div style={{ display: "grid", gridTemplateColumns: "150px minmax(0, 1fr)", gap: 14 }}>
        <div className="scrollcol" style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: "100%" }}>
          <span style={{ ...th, padding: "0 2px 4px" }}>SCEGLI IL PILOTA</span>
          {st.cars.map(c => <button key={c.id} className="press" data-pick-driver={c.id} aria-pressed={cur === c.id ? "true" : "false"} onClick={() => { setPrefs(p => ({ ...p, tel: c.id })); setHover(null); }} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 7px", borderRadius: 8, background: cur === c.id ? alpha(C.accentInk, .18) : "rgba(255,255,255,.04)", border: `1px solid ${cur === c.id ? C.accentInk : "transparent"}`, textAlign: "left" }}><span style={{ width: 3, height: 13, borderRadius: 2, background: c.color }} /><b style={{ fontFamily: F_HEAD, fontSize: 11.5, color: C.text }}>{c.code}</b><span style={{ marginLeft: "auto", fontFamily: F_BODY, fontSize: 10, color: C.dim }}>P{c.pos}</span></button>)}
        </div>
        <div style={{ minWidth: 0 }}><SsLapCharts live={live} st={st} carId={cur} charts={["speed", "throttle", "brake", "gear"]} hover={hover} onHover={setHover} grid /></div>
      </div>
    );
  }
  else if (id === "gomme") body = !st ? <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12.5, color: C.dim }}>{TYRES_EMPTY}</p> : (() => {
    const wear = st.cars.some(c => c.wear != null);   // l'usura c'è solo nella prova DEMO (simulata)
    return (
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>{["POS", "PILOTA", "MESCOLA", "GIRI", ...(wear ? ["USURA"] : []), "SOSTE"].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
        <tbody>{st.cars.map(c => (
          <tr key={c.id} data-ss-sheet-row={c.id}>
            <td style={{ ...td, fontFamily: F_HEAD, fontWeight: 800 }}>{c.pos}</td>
            <td style={td}><b style={{ fontFamily: F_HEAD }}>{c.code}</b></td>
            <td style={td}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: "50%", border: `2.5px solid ${tyreUi(c.tyre)[0]}` }} />{tyreUi(c.tyre)[1]}</span></td>
            <td style={td}>{c.dnf ? "RIT" : c.pit ? "BOX" : c.tyreAge != null ? c.tyreAge : "–"}</td>
            {wear && <td style={{ ...td, width: "40%" }}><span style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(255,255,255,.08)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: (c.wear || 0) + "%", background: c.wear > 75 ? C.red : c.wear > 50 ? TIMING.yellow : TIMING.green }} /></span>{c.dnf ? "RIT" : c.pit ? "BOX" : (c.wear || 0) + "%"}</span></td>}
            <td style={td}>{c.stops}</td>
          </tr>
        ))}</tbody>
      </table>
    );
  })();
  else if (id === "voto") body = !st || st.type !== "RACE" ? <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12.5, color: C.dim }}>Il voto si apre durante il GP, da metà gara.</p> : <DotdVote st={st} race={race} vote={vote} onVote={onVote} onOpenPicker={k => onOpenPicker("vote-" + k)} demo={!!(live && live.source === "demo")} />;
  else if (id === "insights") body = !st || !live || !isRaceType(st.type) ? <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12.5, color: C.dim }}>Le grafiche B&amp;T Insights arrivano durante la gara.</p> : (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
      {insightTypesOf(live, st).map(([t]) => <InsightBanner key={t} type={t} live={live} st={st} race={race} />)}
    </div>
  );
  else if (id === "meteo") {
    const now = sessionWeather(live, st, race);
    body = !now ? <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12.5, color: C.dim }}>{WX_EMPTY}</p> : (
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.4fr)", gap: 14 }}>
        <SsWidget id="meteo" h={4} st={st} live={live} race={race} prefs={prefs} />
        <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.5 }}>{isDemoLive(live) ? "Meteo simulato della prova DEMO." : "Meteo vero della sessione, dai dati di OpenF1 (aria, pista, umidità, vento e pioggia)."}</p>
      </div>
    );
  }
  else if (id === "chat") body = (
    <div data-ss-chat="" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {(chat ? chat.messages : []).filter(m => !isBlockedMsg(blocked, m)).slice(-40).map(m => <div key={m.id} data-ss-chat-msg="" style={{ padding: "4px 0", borderTop: `1px solid ${C.divider}`, fontFamily: F_BODY, fontSize: 12.5, color: C.muted, lineHeight: 1.4 }}><b style={{ color: m.mine ? C.gold : C.text, fontFamily: F_HEAD }}>{m.from}</b> {m.text}</div>)}
      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
        <label htmlFor="ssChatInput" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>Scrivi in chat</label>
        <input id="ssChatInput" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Scrivi alla community…" style={{ flex: 1, minWidth: 0, padding: "9px 12px", borderRadius: 11, background: C.bg, border: `1px solid ${C.border}`, color: C.text, fontFamily: F_BODY, fontSize: 13 }} />
        <button className="press" data-ss-chat-send="" onClick={() => { const t = draft.trim(); if (!t || !onChatSend) return; onChatSend(t); setDraft(""); }} style={{ padding: "0 14px", borderRadius: 11, background: C.accent, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: "#fff" }}>INVIA</button>
      </div>
    </div>
  );
  else if (id === "radio") body = isOf1Live(live) ? <RadioList live={live} st={st} />
    : !st ? <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12.5, color: C.dim }}>{RADIO_EMPTY}</p>
    : radioFeed(st, 8).map((r, i) => <div key={i} style={{ padding: "7px 0", borderTop: i ? `1px solid ${C.divider}` : "none", fontFamily: F_BODY, fontSize: 12.5, color: C.muted, lineHeight: 1.4 }}><b style={{ color: C.text, fontFamily: F_HEAD }}>{r.who}</b> <span style={{ color: C.dim }}>{r.when}</span> · {r.text}</div>);
  else if (/^onboard[1-4]$/.test(id)) {
    // 2/1/2027: Onboard coi dati a tutto schermo; a sinistra si sceglie il pilota (lo stesso della grafica).
    const cur = st ? ssObCar(st, prefs, id, Number(id.slice(-1)) - 1) : null;
    attrs = { "data-ss-ob-driver": cur || "" };
    body = !st ? noLive : (
      <div style={{ display: "grid", gridTemplateColumns: "150px minmax(0, 1fr)", gap: 14 }}>
        <div className="scrollcol" style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: "100%" }}>
          <span style={{ ...th, padding: "0 2px 4px" }}>SCEGLI IL PILOTA</span>
          {st.cars.map(c => <button key={c.id} className="press" data-pick-driver={c.id} aria-pressed={cur === c.id ? "true" : "false"} onClick={() => setPrefs(p => ({ ...p, ob: { ...(p.ob || {}), [id]: c.id } }))} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 7px", borderRadius: 8, background: cur === c.id ? alpha(C.accentInk, .18) : "rgba(255,255,255,.04)", border: `1px solid ${cur === c.id ? C.accentInk : "transparent"}`, textAlign: "left" }}><span style={{ width: 3, height: 13, borderRadius: 2, background: c.color }} /><b style={{ fontFamily: F_HEAD, fontSize: 11.5, color: C.text }}>{c.code}</b><span style={{ marginLeft: "auto", fontFamily: F_BODY, fontSize: 10, color: C.dim }}>P{c.pos}</span></button>)}
        </div>
        <div style={{ minWidth: 0 }}><ObDataCard live={live} st={st} carId={cur} size="l" /></div>
      </div>
    );
  }
  else body = st ? <RaceControlList messages={st.messages} /> : noLive;
  return (
    <div data-ss-sheet={id} {...attrs} role="dialog" aria-label={title} onClick={e => { if (e && e.stopPropagation) e.stopPropagation(); }} style={{ position: "absolute", inset: 0, zIndex: 20, display: "flex", flexDirection: "column", background: "#09090B", padding: "8px 12px 10px", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <button className="press" aria-label="Indietro" onClick={onBack} style={{ height: 30, padding: "0 12px 0 8px", borderRadius: 9, background: "rgba(255,255,255,.08)", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 6, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: "#fff" }}><span style={{ display: "inline-flex", transform: "rotate(180deg)" }}><Icon name="chevron" size={12} color="#fff" sw={2.6} /></span>Indietro</button>
        <span style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 15, color: C.text }}>{title.toUpperCase()}</span>
        <span style={{ fontFamily: F_BODY, fontSize: 11, color: C.muted }}>{st ? `${sessionName(st.type)} · ${liveCounter(st)}` : race ? race.name : ""}</span>
      </div>
      <div className="scrollcol" style={{ flex: 1, minHeight: 0, borderRadius: 12, background: "rgba(24,24,28,.6)", border: `1px solid ${C.border}`, padding: "8px 10px" }}>{body}</div>
    </div>
  );
}

// Radar meteo sopra la mappa del Second Screen, solo se l'utente lo accende: le zone di pioggia (demo)
// si spostano col vento. Il canvas non blocca i tocchi.
function RadarOverlay({ cells, windDeg }) {
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = now => {
      const cv = document.getElementById("ssRadar");
      if (cv && cv.getContext && cv.parentNode) {
        const box = cv.parentNode.getBoundingClientRect();
        const W = Math.max(1, Math.round(box.width)), H = Math.max(1, Math.round(box.height));
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        const ctx = cv.getContext("2d"), k = (now - t0) / 1000;
        ctx.clearRect(0, 0, W, H);
        cells.forEach(c => {
          const x = (((c.x + c.vx * k) % 1.8 + 1.8) % 1.8 - 0.4) * W, y = (((c.y + c.vy * k) % 1.4 + 1.4) % 1.4 - 0.2) * H, rad = c.r * W;
          const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
          const col = c.i > .75 ? "255,24,1" : c.i > .5 ? "242,194,48" : c.i > .3 ? "62,214,107" : "76,141,255";
          g.addColorStop(0, `rgba(${col},.5)`); g.addColorStop(.6, `rgba(${col},.2)`); g.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
        });
      }
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [cells.length, windDeg]);
  return <canvas id="ssRadar" data-ss-radar="" role="img" aria-label="Radar meteo (demo)" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", borderRadius: 14, zIndex: 2 }} />;
}
function usePixelShift(on) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!on) return undefined; const iv = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(iv); }, [on]);
  return Oled.pixelShift(now);
}

// 22/11: la pagina che spiega "Schermo sempre attivo" prima di accenderlo (stile della finestra di HeroUI mandata da
// Edoardo: icona in un cerchio, titolo, testo, tasto largo, X in alto). Sta dentro lo stage del Second Screen, quindi è
// in orizzontale come il telefono: icona a sinistra, testo a destra. Entrata solo con opacity e transform.
function AwakeInfo({ onOk, onClose }) {
  return (
    <div data-awake-info="" role="dialog" aria-modal="true" aria-labelledby="awakeTitle" onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "absolute", inset: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(0,0,0,.66)" }}>
      <style>{`@keyframes awkin{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}@media (prefers-reduced-motion: reduce){[data-awake-box]{animation:none!important}}`}</style>
      <div data-awake-box="" style={{ position: "relative", display: "flex", alignItems: "flex-start", gap: 18, width: "100%", maxWidth: 560, maxHeight: "100%", overflowY: "auto", boxSizing: "border-box", padding: "22px 22px 20px", borderRadius: 22, background: "#18181B", border: "1px solid #27272A", boxShadow: "0 20px 60px rgba(0,0,0,.5)", animation: "awkin .22s ease-out both" }}>
        <button className="press" aria-label="Chiudi" onClick={onClose} style={{ position: "absolute", top: 8, right: 8, width: 36, height: 36, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent" }}><Icon name="close" size={18} color="#A1A1AA" sw={2.2} /></button>
        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 52, height: 52, borderRadius: 26, background: "#27272A", flexShrink: 0 }}><Icon name="sun" size={24} color="#F4F4F5" /></span>
        <div style={{ flex: 1, minWidth: 0, paddingRight: 24 }}>
          <h2 id="awakeTitle" style={{ margin: "4px 0 0", fontFamily: F_HEAD, fontSize: 18, fontWeight: 800, color: "#F4F4F5" }}>Schermo sempre attivo</h2>
          <p style={{ margin: "8px 0 0", fontFamily: F_BODY, fontSize: 13.5, lineHeight: "19px", color: "#D4D4D8" }}>Finché il Second Screen è aperto il telefono non si spegne da solo: mappa, tempi e chat restano accesi accanto alla TV per tutta la gara.</p>
          <p style={{ margin: "8px 0 0", fontFamily: F_BODY, fontSize: 11.5, lineHeight: "16px", color: "#A1A1AA" }}>Nessun rischio per il telefono: chiudendo il Second Screen o toccando di nuovo l'icona torna tutto come prima. Consuma solo un po' più di batteria.</p>
          <button className="press" data-awake-ok="" onClick={onOk} style={{ marginTop: 16, width: "100%", height: 44, borderRadius: 14, background: "#F4F4F5", fontFamily: F_HEAD, fontSize: 14.5, fontWeight: 800, color: "#000" }}>Attiva</button>
        </div>
      </div>
    </div>
  );
}

function SecondScreen({ race, live, st, standings, layout, setLayout, prefs, setPrefs, vote, onVote, notice, onCloseNotice, onClose, chat, blocked = [], onChatSend }) {
  // 22/11 (Edoardo: "mettere davvero la funzione Schermo sempre attivo come bottoncino senza scritta solo icona"):
  // prima era sempre acceso; ora si accende con l'icona del sole. La prima volta una pagina spiega cos'è (AwakeInfo).
  const [awake, setAwake] = useState(() => local.get("bt-ss-awake") === true);
  const [awakeInfo, setAwakeInfo] = useState(false);
  useKeepAwake(awake);
  useBack(awakeInfo, () => setAwakeInfo(false));
  const awakeSet = v => { setAwake(v); local.set("bt-ss-awake", v); fx.buzz(v ? "select" : "light"); };
  const awakeTap = () => { if (awake) awakeSet(false); else if (local.get("bt-ss-awake-seen")) awakeSet(true); else setAwakeInfo(true); };
  const shift = usePixelShift(true);
  const [edit, setEdit] = useState(false);
  const [flip, setFlip] = useState(false);
  const [pick, setPick] = useState(null);         // grafica scelta per spostarla (modalità Modifica)
  const [msg, setMsg] = useState(null);
  const [picker, setPicker] = useState(null);     // elenco aperto: "gomme", "settori", "telemetria", "vote-driver", "vote-team"
  const [pickMsg, setPickMsg] = useState(null);
  const [sheet, setSheet] = useState(null);       // scheda aperta di una grafica
  // 2/1/2027: le parole del glossario si aprono dentro il Second Screen, girate come lui.
  const gloss = React.useContext(Gloss), [term, setTerm] = useState(null);
  useBack(!!term, () => setTerm(null));
  const [watch, setWatch] = useState(false);      // 2/1/2027: Diretta accanto (F1 TV, Sky Go o NOW nell'altra metà)
  useBack(edit, () => setEdit(false));
  useBack(!!pick, () => setPick(null));
  useBack(!!picker, () => setPicker(null));
  useBack(!!sheet, () => setSheet(null));
  const [drag, setDrag] = useState(null);         // grafica di cui si sta trascinando la maniglietta
  const [hint, setHint] = useState(null);         // avviso breve (per esempio: non entra alta 2 posti)
  const layoutRef = useRef(layout); layoutRef.current = layout;   // l'ultima disposizione, anche tra due tasti premuti in fretta
  const dragEnd = useRef(0);                      // quando è finito l'ultimo trascinamento (il clic che segue non apre la scheda)
  const hintTimer = useRef(null);
  useEffect(() => () => clearTimeout(hintTimer.current), []);
  const track = live ? live.track : race ? trackOf(race.circuitId) : null;
  // In mezzo: la mappa o l'Onboard coi dati (pilota in prefs.ob.center, di norma il primo in gara).
  const center = prefs.center === "onboard" ? "onboard" : "map";
  const obC = st ? ssObCar(st, prefs, "center", 0) : null;
  const obStep = dir => { if (!st) return; const ids = st.cars.map(c => c.id); setPrefs(p => ({ ...p, ob: { ...(p.ob || {}), center: ids[(ids.indexOf(obC) + dir + ids.length) % ids.length] } })); };
  const all = [...layout.left, ...layout.right];
  const used = ssUsed(layout.left) + ssUsed(layout.right);
  const FULL = "Non c'è più posto: ci sono 4 posti in tutto (al massimo 4 grafiche da un posto). Rimpicciolisci o togli una grafica.";
  const toggle = id => {
    const at = ssWhere(layout, id);
    if (at) { setLayout(l => ({ ...l, [at.side]: l[at.side].filter(w => w.id !== id) })); setMsg(null); if (pick === id) setPick(null); return; }
    const freeL = SS_COL_UNITS - ssUsed(layout.left), freeR = SS_COL_UNITS - ssUsed(layout.right);
    if (!freeL && !freeR) { setMsg(FULL); return; }
    const side = freeR > freeL ? "right" : "left", free = Math.max(freeL, freeR);
    setLayout(l => ({ ...l, [side]: [...l[side], { id, h: ssFit(Math.min(2, free)) }] })); setMsg(null);
  };
  const showHint = text => { clearTimeout(hintTimer.current); setHint(text); hintTimer.current = setTimeout(() => setHint(null), 3500); };
  // Nuova altezza a partire dalla disposizione "base" (quella di inizio trascinamento, o l'attuale coi tasti).
  const applySize = (base, id, h) => {
    const r = ssResize(base, id, h);
    layoutRef.current = r.layout; setLayout(r.layout);
    if (r.capped) showHint(ssCapText(r.others)); else { clearTimeout(hintTimer.current); setHint(null); }
    setMsg(null);
  };
  const hOfLayout = (l, id) => { const at = ssWhere(l, id); return at ? l[at.side][at.i].h : 2; };
  // Maniglietta: si trascina su e giù. Con lo schermo girato (telefono in verticale) lo spostamento del dito
  // si riporta nel verso della schermata con la sua rotazione vera.
  const startDrag = (id, e) => {
    if (e.button != null && e.button !== 0) return;
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    const el = e.currentTarget || e.target, stage = el.closest("[data-ss-stage]"), col = el.closest("[data-ss-col]");
    if (!stage || !col) return;
    const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(stage).transform), v = m ? m[1].split(",").map(Number) : [1, 0, 0, 1];
    const [a, b, c, d] = v, det = (a * d - b * c) || 1;
    const unit = (col.offsetHeight + 8) / SS_COL_UNITS;   // mezzo posto più lo spazio tra le grafiche
    const x0 = e.clientX, y0 = e.clientY, base = layoutRef.current, h0 = hOfLayout(base, id);
    let last = h0, moved = false;
    const move = ev => {
      const dX = ev.clientX - x0, dY = ev.clientY - y0, ly = (-b * dX + a * dY) / det;
      if (Math.abs(ly) > 4) moved = true;
      const want = ssFit(h0 + Math.round(ly / unit));
      if (want === last) return;
      last = want; applySize(base, id, want);
    };
    const up = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      if (moved) dragEnd.current = Date.now();
      setDrag(null);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    setDrag(id);
  };
  // Coi tasti: freccia giù = più alta, freccia su = più bassa (come trascinare la maniglietta); Inizio e Fine.
  const gripKey = (id, e) => {
    const cur = hOfLayout(layoutRef.current, id);
    const h = { ArrowDown: cur + 1, ArrowRight: cur + 1, ArrowUp: cur - 1, ArrowLeft: cur - 1, Home: 1, End: SS_COL_UNITS, PageDown: SS_COL_UNITS, PageUp: 1 }[e.key];
    if (h == null) return;
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    applySize(layoutRef.current, id, h);
  };
  // Sposta: tocca una grafica e poi un'altra (si scambiano) o un posto libero di una colonna.
  const swap = (a, b) => setLayout(l => {
    const A = ssWhere(l, a), B = ssWhere(l, b); if (!A || !B) return l;
    const n = { left: l.left.slice(), right: l.right.slice() }, wa = n[A.side][A.i], wb = n[B.side][B.i];
    n[A.side][A.i] = wb; n[B.side][B.i] = wa;
    ["left", "right"].forEach(side => { const over = ssUsed(n[side]) - SS_COL_UNITS; if (over > 0) { const k = n[side].findIndex(x => x.id === (side === A.side ? wb.id : wa.id)); if (k >= 0) n[side][k] = { ...n[side][k], h: ssFit(Math.max(1, n[side][k].h - over)) }; } });
    return n;
  });
  const moveTo = (id, side) => setLayout(l => {
    const A = ssWhere(l, id); if (!A) return l;
    const w = l[A.side][A.i], n = { ...l, [A.side]: l[A.side].filter(x => x.id !== id) };
    const free = SS_COL_UNITS - ssUsed(n[side]); if (free < 1) return l;
    n[side] = [...n[side], { ...w, h: ssFit(Math.min(w.h, free)) }];
    return n;
  });
  const tapWidget = (id, e) => {
    if (e && e.target && e.target.closest && e.target.closest("[data-ss-grip]")) return;
    if (Date.now() - dragEnd.current < 450) return;   // il clic alla fine di un trascinamento della maniglietta
    if (!edit) { if (e && e.target && e.target.closest && e.target.closest("button, select, input")) return; setSheet(id); return; }
    if (!pick) { setPick(id); setMsg(null); return; }
    if (pick !== id) swap(pick, id);
    setPick(null);
  };
  const tapFree = side => { if (edit && pick) { moveTo(pick, side); setPick(null); } };
  // Radar della pioggia: simulato, quindi solo nella prova DEMO dell'admin (con i dati veri non c'è, D10).
  const wx = race && isDemoLive(live) ? weekendWeather(race, st ? st.t : 0, live.raceId === race.id ? live.type : null) : null;
  const rainChance = wx ? (wx.current.rain ? 95 : Math.max(...wx.sessions.map(x => x.rainPct))) : 0;
  const cells = prefs.radar && wx ? LiveSim.radarCells({ seed: (race && race.round) || 1, rainChance, windDeg: wx.current.windDir }) : [];
  const bg = st && (st.bg === "yellow" || st.bg === "red") ? (st.bg === "yellow" ? "radial-gradient(120% 90% at 50% 0%, rgba(255,210,31,.5), rgba(255,210,31,.14)), #050506" : "radial-gradient(120% 90% at 50% 0%, rgba(255,24,1,.55), rgba(255,24,1,.16)), #050506") : "#050506";
  const iconBtn = (label, icon, onClick, on) => <button className="press" aria-label={label} onClick={onClick} style={{ height: 28, padding: "0 10px", borderRadius: 9, background: on ? C.accent : "rgba(255,255,255,.08)", border: `1px solid ${on ? C.accent : C.border}`, display: "flex", alignItems: "center", gap: 5, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: "#fff" }}>{icon}{label === "Modifica grafiche" ? (edit ? "Fatto" : "Modifica") : null}</button>;
  const openPicker = k => { setPicker(k); setPickMsg(null); };
  // Maniglietta nell'angolo in basso a destra di ogni grafica: si trascina su e giù (½, 1, 1½ o 2 posti).
  const grip = w => {
    const name = (SS_WIDGETS.find(x => x[0] === w.id) || [w.id, w.id])[1], on = drag === w.id;
    return (
      <div id={"ss-grip-" + w.id} data-ss-grip={w.id} data-swipe-own="" role="slider" tabIndex={0} aria-orientation="vertical" aria-label={`Altezza di ${name}: trascina su o giù`}
        aria-valuemin={1} aria-valuemax={SS_COL_UNITS} aria-valuenow={w.h} aria-valuetext={SS_SIZE_TEXT[w.h]}
        onPointerDown={e => startDrag(w.id, e)} onKeyDown={e => gripKey(w.id, e)} onClick={e => { if (e && e.stopPropagation) e.stopPropagation(); }}
        style={{ position: "absolute", right: 0, bottom: 0, zIndex: 5, width: 30, height: 30, display: "flex", alignItems: "flex-end", justifyContent: "flex-end", padding: 3, borderRadius: "10px 0 13px 0", cursor: "ns-resize", touchAction: "none", userSelect: "none", WebkitUserSelect: "none", outlineOffset: -2 }}>
        <span aria-hidden="true" style={{ width: 17, height: 17, borderRadius: "6px 3px 9px 3px", display: "flex", alignItems: "center", justifyContent: "center", background: on ? C.gold : "rgba(10,10,12,.82)", border: `1px solid ${on ? C.gold : "rgba(255,255,255,.22)"}`, boxShadow: "0 2px 6px rgba(0,0,0,.45)" }}>
          <svg width="9" height="9" viewBox="0 0 9 9"><path d="M8 1.5L1.5 8M8 4.5L4.5 8M8 7.2L7.2 8" stroke={on ? "#15120A" : "#D8D6D2"} strokeWidth="1.4" strokeLinecap="round" fill="none" /></svg>
        </span>
        {on && <span data-ss-grip-size="" style={{ position: "absolute", right: 2, bottom: 32, padding: "3px 7px", borderRadius: 7, background: C.gold, fontFamily: F_HEAD, fontWeight: 900, fontSize: 10.5, color: "#15120A", whiteSpace: "nowrap", pointerEvents: "none", boxShadow: "0 4px 10px rgba(0,0,0,.5)" }}>{SS_SIZE_TEXT[w.h].toUpperCase()}</span>}
      </div>
    );
  };
  const column = side => {
    const col = layout[side], free = SS_COL_UNITS - ssUsed(col);
    return (
      <div data-ss-col={side} style={{ gridArea: side, minHeight: 0, minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: `repeat(${SS_COL_UNITS}, minmax(0, 1fr))`, gap: 8 }}>
        {col.map(w => (
          <div key={w.id} data-ss-slot={w.id} data-ss-h={w.h} onClick={e => tapWidget(w.id, e)} style={{ gridRow: `span ${w.h}`, minHeight: 0, minWidth: 0, borderRadius: 13, position: "relative", outline: edit || drag === w.id ? `2px ${pick === w.id || drag === w.id ? "solid" : "dashed"} ${pick === w.id || drag === w.id ? C.gold : "rgba(255,255,255,.25)"}` : "none", outlineOffset: 2, cursor: "pointer" }}>
            <SsWidget id={w.id} h={w.h} st={st} live={live} race={race} standings={standings} prefs={prefs} setPrefs={setPrefs} onPicker={openPicker} vote={vote} onVote={onVote} chat={chat} blocked={blocked} />
            {edit && <div style={{ position: "absolute", inset: 0, zIndex: 2, borderRadius: 12, background: pick === w.id ? "rgba(231,179,76,.14)" : "rgba(0,0,0,.08)" }} />}
            {grip(w)}
          </div>
        ))}
        {free > 0 && (
          // Posto libero: in Modifica ci si sposta una grafica; fuori da Modifica toccandolo si apre Modifica per aggiungerne una.
          <div data-ss-free={side} onClick={() => { if (edit) tapFree(side); else { setEdit(true); setPick(null); setMsg(null); } }} style={{ gridRow: `span ${free}`, minHeight: 0, minWidth: 0, overflow: "hidden", borderRadius: 12, border: `1.5px dashed ${edit ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.11)"}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, textAlign: "center", padding: 6, fontFamily: F_BODY, fontSize: 10.5, color: C.dim, cursor: edit && !pick ? "default" : "pointer" }}>
            {edit ? (pick ? "Tocca qui per spostarla" : `Posto libero (${free === 1 ? "½" : free === 2 ? "1" : free === 3 ? "1 e ½" : "2"})`)
              : <><b style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 10, letterSpacing: .7, color: C.muted }}>POSTO LIBERO</b><span>Tocca per aggiungere una grafica</span></>}
          </div>
        )}
      </div>
    );
  };
  const pickerView = () => {
    const multi = picker === "gomme" || picker === "settori", isTeam = picker === "vote-team", isVote = picker === "vote-driver" || isTeam;
    const obKey = picker.startsWith("ob:") ? picker.slice(3) : null;   // Onboard coi dati: onboard1..4 o center
    const obCur = obKey && st ? ssObCar(st, prefs, obKey, obKey === "center" ? 0 : Number(obKey.slice(-1)) - 1) : null;
    const cars = st ? st.cars : [];
    const list = isTeam ? TEAMS.map(t => ({ id: t.id, label: t.name, sub: "", color: t.color })) : cars.map(c => ({ id: c.id, label: c.code, sub: c.dnf ? "RIT" : "P" + c.pos, color: c.color }));
    const key = picker === "gomme" ? "tyre" : "sec";
    // Quanti piloti: dipende da quanto è alta la grafica (½ → 2, 1 → 4, 1½ → 6, 2 → 10).
    const wh = multi ? hOfLayout(layout, picker) : 2, limit = SS_DRIVERS[wh] || SS_DRIVERS[2];
    const sel = !multi ? [] : prefs[key] == null ? ssChosen(st, null, limit).map(c => c.id) : prefs[key].length > limit ? ssChosen(st, prefs[key], limit).map(c => c.id) : prefs[key];
    const heading = obKey ? "Onboard coi dati: scegli il pilota" : { gomme: `Usura gomme: scegli fino a ${limit} piloti`, settori: `Settori e minisettori: scegli fino a ${limit} piloti`, telemetria: "Telemetria: scegli il pilota", "vote-driver": "Vota il pilota del giorno", "vote-team": "Vota la scuderia del giorno" }[picker];
    const choose = id => {
      if (multi) {
        const on = sel.includes(id);
        if (!on && sel.length >= limit) { setPickMsg(`Puoi scegliere al massimo ${limit} piloti: togline uno per aggiungere questo.${wh < SS_COL_UNITS ? " Per sceglierne di più, fai la grafica più alta con la maniglietta in basso a destra." : ""}`); return; }
        setPrefs(p => ({ ...p, [key]: on ? sel.filter(x => x !== id) : [...sel, id] })); setPickMsg(null); return;
      }
      if (picker === "telemetria") setPrefs(p => ({ ...p, tel: id }));
      else if (obKey) setPrefs(p => ({ ...p, ob: { ...(p.ob || {}), [obKey]: id } }));
      else onVote(isTeam ? "team" : "driver", id);
      setPicker(null); setPickMsg(null);
    };
    return (
      <div data-ss-picker={picker} role="dialog" aria-label={heading} onClick={e => { if (e && e.stopPropagation) e.stopPropagation(); }} style={{ position: "absolute", left: 10, right: 10, top: 44, bottom: 10, zIndex: 30, display: "flex", flexDirection: "column", gap: 8, padding: "10px 12px", borderRadius: 14, background: "rgba(16,16,20,.97)", border: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <span style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 13, color: C.text }}>{heading}</span>
          {multi && <span data-pick-count="" style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 11, color: C.muted }}>{sel.length}/{limit}</span>}
          {multi && <span style={{ fontFamily: F_BODY, fontSize: 10.5, color: C.dim }}>grafica alta {SS_SIZE_TEXT[wh]}</span>}
          <div style={{ flex: 1 }} />
          <button className="press" onClick={() => { setPicker(null); setPickMsg(null); }} style={{ height: 28, padding: "0 12px", borderRadius: 9, background: multi ? C.accent : "rgba(255,255,255,.08)", border: `1px solid ${multi ? C.accent : C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: "#fff" }}>{multi ? "Fatto" : "Chiudi"}</button>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${isTeam ? 120 : 76}px, 1fr))`, gap: 6, alignContent: "start" }}>
          {list.map(o => {
            const on = multi ? sel.includes(o.id) : obKey ? obCur === o.id : picker === "telemetria" && prefs.tel === o.id;
            return (
              <button key={o.id} className="press" data-pick-driver={isTeam ? undefined : o.id} data-vote-option={isVote ? o.id : undefined} aria-pressed={on ? "true" : "false"} onClick={() => choose(o.id)}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 8px", borderRadius: 10, background: on ? alpha(C.accentInk, .18) : "rgba(255,255,255,.05)", border: `1px solid ${on ? C.accentInk : C.border}`, textAlign: "left" }}>
                <span style={{ width: 4, height: 16, borderRadius: 2, background: o.color, flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{o.label}</span>
                {o.sub && <span style={{ fontFamily: F_BODY, fontSize: 10, color: C.dim }}>{o.sub}</span>}
              </button>
            );
          })}
        </div>
        {pickMsg && <p role="status" style={{ margin: 0, flexShrink: 0, fontFamily: F_BODY, fontSize: 11, color: TIMING.yellow }}>{pickMsg}</p>}
      </div>
    );
  };
  return (
    <Gloss.Provider value={{ ...gloss, open: id => { gloss.tap(); setTerm(id); } }}>
    <div className="ss-root" data-ss="" role="dialog" aria-label="Second Screen" style={{ background: bg }}>
      <div className={"ss-stage ss-shift" + (flip ? " ss-flip" : "")} data-ss-stage="" data-ss-shift={shift.x + "," + shift.y} style={{ background: bg, padding: "8px 10px 10px", gap: 8, translate: `${shift.x}px ${shift.y}px` }}>
        {awakeInfo && <AwakeInfo onOk={() => { local.set("bt-ss-awake-seen", true); setAwakeInfo(false); awakeSet(true); }} onClose={() => setAwakeInfo(false)} />}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: st ? C.accentInk : C.dim }} />
          <span style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 13, color: C.text, whiteSpace: "nowrap" }}>SECOND SCREEN</span>
          <span style={{ fontFamily: F_BODY, fontSize: 11, color: C.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{race ? race.name : ""} · {st ? `${sessionName(st.type)} · ${liveCounter(st)}` : "Nessuna sessione in corso"}</span>
          {st && FLAG_UI[st.flag] && <span style={{ padding: "3px 8px", borderRadius: 7, background: FLAG_UI[st.flag].color, fontFamily: F_HEAD, fontWeight: 900, fontSize: 10, color: FLAG_UI[st.flag].ink, whiteSpace: "nowrap" }}>{st.flag === "yellow" ? "GIALLA" : st.flag === "red" ? "ROSSA" : st.flag.toUpperCase()}</span>}
          <div style={{ flex: 1 }} />
          <button className="press" data-ss-watch="" aria-label="Diretta accanto: apri F1 TV, Sky Go o NOW nell'altra metà dello schermo" onClick={() => setWatch(true)} style={{ height: 28, padding: "0 10px", borderRadius: 9, background: "rgba(255,255,255,.08)", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 5, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: "#fff", flexShrink: 0 }}><Icon name="tv" size={13} color="#fff" />Diretta</button>
          {wx && <button className="press" aria-label="Radar meteo sulla mappa" aria-pressed={prefs.radar ? "true" : "false"} onClick={() => setPrefs(p => ({ ...p, radar: !p.radar }))} style={{ height: 28, padding: "0 10px", borderRadius: 9, background: prefs.radar ? "rgba(76,141,255,.22)" : "rgba(255,255,255,.08)", border: `1px solid ${prefs.radar ? "#4C8DFF" : C.border}`, display: "flex", alignItems: "center", gap: 5, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: "#fff" }}><SkyIcon kind="rain" size={14} bg="transparent" />Radar</button>}
          <button className="press" aria-label="Schermo sempre attivo" aria-pressed={awake ? "true" : "false"} data-ss-awake={awake ? "on" : "off"} onClick={awakeTap} style={{ width: 32, height: 28, borderRadius: 9, background: awake ? C.accent : "rgba(255,255,255,.08)", border: `1px solid ${awake ? C.accent : C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name="sun" size={14} color="#fff" /></button>
          {iconBtn("Modifica grafiche", <Icon name="grid" size={12} color="#fff" />, () => { setEdit(e => !e); setPick(null); setMsg(null); setSheet(null); }, edit)}
          {iconBtn("Ruota lo schermo", <Icon name="rotate" size={12} color="#fff" />, () => setFlip(f => !f))}
          {iconBtn("Chiudi Second Screen", <Icon name="close" size={12} color="#fff" sw={2.4} />, onClose)}
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "minmax(150px, 25%) 1fr minmax(150px, 25%)", gridTemplateRows: "minmax(0, 1fr)", gridTemplateAreas: '"left map right"', gap: 8 }}>
          {column("left")}
          <div data-ss-map="" data-ss-center={center} style={{ gridArea: "map", position: "relative", minWidth: 0, minHeight: 0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 14, background: "rgba(13,13,16,.7)" }}>
            {center === "onboard" ? (
              // 2/1/2027: in mezzo, al posto della mappa, l'Onboard coi dati del pilota scelto.
              <div data-ss-center-ob={obC || ""} className="scrollcol" style={{ position: "absolute", inset: 0, padding: "44px 12px 10px", boxSizing: "border-box" }}>
                {st ? <ObDataCard live={live} st={st} carId={obC} size="l" onStep={obStep} /> : <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12, color: C.dim, textAlign: "center" }}>L'onboard coi dati del pilota si vede durante le sessioni in diretta.</p>}
              </div>
            ) : (
              <>
                {track ? <LiveMap track={track} st={st} big svgStyle={{ width: "100%", height: "100%" }} /> : <span style={{ fontFamily: F_BODY, fontSize: 12, color: C.dim }}>Mappa non disponibile</span>}
                {prefs.radar && wx && <RadarOverlay cells={cells} windDeg={wx.current.windDir} />}
                {prefs.radar && wx && <span style={{ position: "absolute", left: 10, top: 8, zIndex: 3, padding: "3px 8px", borderRadius: 7, background: "rgba(10,10,12,.72)", fontFamily: F_BODY, fontWeight: 700, fontSize: 9.5, letterSpacing: .6, color: C.muted, pointerEvents: "none" }}>RADAR METEO · DEMO · {wx.current.rain ? "PIOGGIA IN CORSO" : `PIOGGIA ${rainChance}%`}</span>}
                <InsightPopup live={live} st={st} race={race} hidden={edit} />
              </>
            )}
            <div style={{ position: "absolute", right: 8, top: 8, zIndex: 4, display: "flex", gap: 6 }}>
              {center === "onboard" && st && <button className="press" data-ss-center-pick="" aria-label="Scegli il pilota dell'onboard in mezzo" onClick={() => openPicker("ob:center")} style={{ height: 30, padding: "0 10px", borderRadius: 9, background: "rgba(24,24,28,.92)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: "#fff" }}>Scegli</button>}
              <div role="group" aria-label="In mezzo" style={{ display: "flex", borderRadius: 9, background: "rgba(24,24,28,.92)", border: `1px solid ${C.border}`, overflow: "hidden" }}>
                {[["map", "Mappa"], ["onboard", "Onboard"]].map(([k, l]) => { const on = center === k; return (
                  <button key={k} className="press" data-ss-center-view={k} aria-pressed={on ? "true" : "false"} onClick={() => { if (!on) { setPrefs(p => ({ ...p, center: k })); fx.buzz("select"); } }} style={{ height: 30, padding: "0 10px", background: on ? C.accent : "transparent", border: "none", fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: on ? "#fff" : C.muted }}>{l}</button>
                ); })}
              </div>
            </div>
            <Watermark />
          </div>
          {column("right")}
        </div>
        {edit && (
          <div style={{ flexShrink: 0, padding: "8px 10px", borderRadius: 12, background: "rgba(24,24,28,.96)", border: `1px solid ${C.border}` }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              <span style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 10.5, color: C.muted, marginRight: 4 }}>Grafiche ({all.length} · {used / 2 === Math.floor(used / 2) ? used / 2 : (used / 2).toFixed(1).replace(".", ",")} posti su 4):</span>
              {SS_WIDGETS.map(([id, label]) => { const on = all.some(w => w.id === id); return (
                <button key={id} data-ss-chip={id} className="press" aria-pressed={on ? "true" : "false"} onClick={() => toggle(id)} style={{ padding: "5px 9px", borderRadius: 999, background: on ? alpha(C.accentInk, .18) : "rgba(255,255,255,.05)", border: `1px solid ${on ? C.accentInk : C.border}`, fontFamily: F_BODY, fontWeight: 700, fontSize: 10.5, color: on ? C.text : C.muted }}>{on ? "✓ " : ""}{label}</button>
              ); })}
            </div>
            <p role="status" style={{ margin: "5px 0 0", fontFamily: F_BODY, fontSize: 10.5, color: msg ? TIMING.yellow : C.dim }}>{msg || (pick ? "Ora tocca un'altra grafica per scambiarle, o un posto libero." : "Per spostare una grafica toccala e poi tocca dove metterla. Per l'altezza trascina su o giù la maniglietta in basso a destra: ½, 1, 1½ o 2 posti.")}</p>
          </div>
        )}
        {sheet && <SsSheet id={sheet} st={st} live={live} race={race} standings={standings} prefs={prefs} setPrefs={setPrefs} vote={vote} onVote={onVote} onOpenPicker={openPicker} onBack={() => setSheet(null)} chat={chat} blocked={blocked} onChatSend={onChatSend} />}
        {picker && pickerView()}
        {watch && <WatchPanel inStage onClose={() => setWatch(false)} />}
        {hint && !sheet && !picker && (
          <div data-ss-hint="" role="status" style={{ position: "absolute", top: 44, left: "50%", transform: "translateX(-50%)", width: "min(440px, 62%)", zIndex: 40, display: "flex", alignItems: "center", gap: 8, padding: "8px 11px", borderRadius: 12, background: "rgba(16,16,20,.96)", border: `1px solid ${C.gold}`, boxShadow: "0 12px 28px -12px rgba(0,0,0,.8)", pointerEvents: "none" }}>
            <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: "50%", background: C.gold, color: "#15120A", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_HEAD, fontWeight: 900, fontSize: 12, flexShrink: 0 }}>!</span>
            <span style={{ fontFamily: F_BODY, fontSize: 11.5, lineHeight: 1.35, color: C.text }}>{hint}</span>
          </div>
        )}
        {term && <GlossarySheet term={glossaryById(term)} onClose={() => setTerm(null)} z={80} />}
        <LiveNotice n={notice} onClose={onCloseNotice} inStage />
      </div>
    </div>
    </Gloss.Provider>
  );
}

export default SecondScreen;
