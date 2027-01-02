// Archivio delle gare con i replay (giri e mappa): spostato da App.jsx il 30/11 per alleggerire l'avvio.
// Si carica con React.lazy solo quando apri l'Archivio (pezzo "archivio"), e passa da withBtData perché legge i dati
// delle gare nel primo useState. Quello che usa da App.jsx arriva dagli export in fondo ad App.jsx.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { findReplay } from "../services/archive";
import { fx } from "../services/fx";
import BtReplay from "../logic/replay";
import TrackReplay from "../logic/track-replay";
import PitDial from "../logic/pit-dial";
import RaceTrace from "../logic/race-trace";
import { C, DRIVERS, F_BODY, F_HEAD, Icon, PitDialView, SubHeader, alpha, dialPlace, driverCode, prefersReduced, teamById, useBack } from "../App";


// 14/11 (Edoardo: "nell'archivio storico GP prendi dati da FastF1 e rendi possibile riguardare la gara dalla sezione
// race se l'utente vuole"). Anni passati da FastF1 (src/services/archive.js), il 2026 dai dati già nell'app
// (BtWeekend.races); ogni gara: classifica e "Riguarda la gara" giro per giro (src/logic/replay.js).
const replayName = (code, d) => (d && d.name) || ((DRIVERS.find(x => driverCode(x) === code) || {}).full) || code;
const replayColor = team => (teamById(team) || {}).color || "#8E8E96";
const REPLAY_FLAG = { sc: "SAFETY CAR", vsc: "VIRTUAL SAFETY CAR", red: "BANDIERA ROSSA" };
function RaceReplay({ race, title, onBack, autoPlay = false }) {
  const frames = useMemo(() => BtReplay.frames(race), [race]);
  const L = frames.length;
  const [lap, setLap] = useState(1), [playing, setPlaying] = useState(!!autoPlay), [speed, setSpeed] = useState(1);   // 30/12: da "Rivedi" parte da solo
  useEffect(() => {
    if (!playing) return undefined;
    if (lap >= L) { setPlaying(false); return undefined; }
    const id = setTimeout(() => setLap(l => Math.min(L, l + 1)), 1000 / speed);
    return () => clearTimeout(id);
  }, [playing, lap, speed, L]);
  if (!L) return <div data-race-replay="" style={{ height: "100%" }}><SubHeader title={title} onBack={onBack} /><p style={{ margin: "0 16px", fontFamily: F_BODY, fontSize: 13, color: C.muted }}>Per questa gara non ci sono i giri.</p></div>;
  const f = frames[Math.min(lap, L) - 1], flag = BtReplay.flagAt(race, lap), ROW = 36;
  const byCode = {}; f.rows.forEach(r => { byCode[r.code] = r; });
  const codes = Object.keys(byCode).sort();
  const move = prefersReduced() ? "none" : "transform .45s cubic-bezier(.2,.8,.2,1)";
  const gapText = r => (r.gap === 0 ? "Leader" : r.gap != null ? "+" + (r.gap / 1000).toFixed(1).replace(".", ",") : r.out ? "RIT" : r.down ? `+${r.down} ${r.down === 1 ? "giro" : "giri"}` : "");
  const btn = { minHeight: 44, padding: "0 14px", borderRadius: 12, background: C.card, border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text };
  return (
    <div data-race-replay="" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <SubHeader title={title} onBack={onBack} />
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 16px 10px", flexShrink: 0 }}>
        <span data-replay-lap="" style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 16, color: C.text }}>GIRO {lap}/{L}</span>
        {flag && <span data-replay-flag="" style={{ padding: "4px 9px", borderRadius: 8, background: flag === "red" ? "#E10600" : "#E7B34C", fontFamily: F_HEAD, fontWeight: 800, fontSize: 10.5, letterSpacing: .6, color: flag === "red" ? "#fff" : "#111" }}>{REPLAY_FLAG[flag]}</span>}
      </div>
      <div className="scrollcol" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 16px" }}>
        <div style={{ position: "relative", height: codes.length * ROW }}>
          {codes.map(code => { const r = byCode[code], d = race.drivers[code] || {}; return (
            <div key={code} data-replay-row={code} data-pos={r.pos} style={{ position: "absolute", left: 0, right: 0, top: 0, height: ROW - 4, transform: `translateY(${(r.pos - 1) * ROW}px)`, transition: move, display: "flex", alignItems: "center", gap: 10, padding: "0 10px", borderRadius: 10, background: C.card, opacity: r.out ? .5 : 1 }}>
              <span style={{ width: 22, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: r.pos <= 3 ? C.gold : C.text }}>{r.pos}</span>
              <span aria-hidden="true" style={{ width: 4, height: 18, borderRadius: 2, background: replayColor(d.team) }} />
              <span style={{ width: 38, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text }}>{code}</span>
              <span style={{ flex: 1, minWidth: 0, fontFamily: F_BODY, fontSize: 12, color: C.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{replayName(code, d)}</span>
              <span style={{ fontFamily: F_HEAD, fontWeight: 700, fontSize: 12, color: r.out ? "#FF5A5F" : C.muted }}>{gapText(r)}</span>
            </div>
          ); })}
        </div>
      </div>
      <div style={{ padding: "10px 16px 14px", flexShrink: 0 }}>
        <input type="range" data-replay-slider="" aria-label="Giro" min={1} max={L} value={lap} onChange={e => { setLap(Math.max(1, Math.min(L, +e.target.value || 1))); setPlaying(false); }} style={{ width: "100%", accentColor: C.accent }} />
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button type="button" className="press" data-replay-play="" aria-pressed={playing} onClick={() => { if (lap >= L) setLap(1); setPlaying(v => !v); fx.play("tick"); }} style={{ ...btn, flex: 1, background: C.accent, border: "none", color: "#fff" }}>{playing ? "Pausa" : lap >= L ? "Da capo" : "Play"}</button>
          <button type="button" className="press" data-replay-speed="" aria-label={`Velocità ×${speed}: tocca per cambiarla`} onClick={() => setSpeed(v => (v === 1 ? 4 : v === 4 ? 10 : 1))} style={btn}>×{speed}</button>
          <button type="button" className="press" data-replay-end="" onClick={() => { setPlaying(false); setLap(L); }} style={btn}>Fine</button>
        </div>
      </div>
    </div>
  );
}

// 15/11 (Edoardo: copiare il sito di imcarto, ma solo per le gare finite, nel bottone "Riguarda la gara"). Replay sulla
// mappa: tracciato vero (da OpenF1), le auto che scorrono secondo per secondo, classifica con gomme e distacchi, barra
// del tempo con Safety Car, VSC e rossa. Dati: tools/openf1_replay.py → public/data/replay; calcoli in
// src/logic/track-replay.js. Le auto si muovono a ogni fotogramma (solo transform); la classifica si aggiorna 4 volte
// al secondo.
const TYRE = { S: ["#FF3B3B", "#111"], M: ["#FFD43B", "#111"], H: ["#F2F2F2", "#111"], I: ["#3DD56D", "#111"], W: ["#3D8BFF", "#fff"] };
const MAP_SPEEDS = [1, 10, 30, 60];
const MAP_FLAG = { sc: ["SAFETY CAR", "#FFD43B", "#111"], vsc: ["VIRTUAL SAFETY CAR", "#FFD43B", "#111"], red: ["BANDIERA ROSSA", "#E10600", "#fff"] };
const raceClock = x => { const v = Math.max(0, Math.floor(x)), h = Math.floor(v / 3600), m = Math.floor((v % 3600) / 60), q = v % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(q).padStart(2, "0"); };

// Race Trace (21/11, src/logic/race-trace.js): distacco dal primo a ogni giro, una linea per pilota, fino all'istante
// del replay; pallino ai giri del pit. Scala fino al distacco del 10° (o del pilota scelto, se è più indietro), tra 20
// e 150 s: oltre, la linea resta sul bordo (doppiati e ritirati).
function RaceTraceView({ tr, sel, top }) {
  const X0 = 34, X1 = 330, Y0 = 16, Y1 = 214, N = Math.max(2, tr.N);
  const lastG = tr.lines.filter(l => l.pts.length && l.pts[l.pts.length - 1][0] === tr.K).map(l => ({ code: l.code, g: l.pts[l.pts.length - 1][1] })).sort((a, b) => a.g - b.g);
  const p10 = lastG.length ? lastG[Math.min(9, lastG.length - 1)].g : 0, selG = (lastG.find(x => x.code === sel) || { g: 0 }).g;
  const ymax = Math.max(20, Math.min(150, Math.ceil((Math.max(p10, selG) * 1.1) / 10) * 10)), step = ymax <= 20 ? 5 : ymax <= 60 ? 10 : 20;
  // oltre la scala le linee escono dal grafico in basso (tagliate), invece di schiacciarsi sul bordo
  const xs = k => X0 + ((k - 1) / (N - 1)) * (X1 - X0), ys = g => Y0 + (Math.min(g, ymax * 3) / ymax) * (Y1 - Y0);
  const lines = tr.lines.filter(l => l.pts.length).sort((a, b) => (a.code === sel) - (b.code === sel));
  const label = new Set([...top, sel].filter(Boolean));
  const lapTicks = []; for (let k = 10; k <= N; k += 10) lapTicks.push(k);
  const gTicks = []; for (let g = 0; g <= ymax; g += step) gTicks.push(g);
  return (
    <svg data-trace="" data-trace-k={tr.K} viewBox="0 0 340 236" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", display: "block" }} role="img" aria-label={`Distacchi dal primo giro per giro, fino al giro ${tr.K}`}>
      <defs><clipPath id="bt-trace-clip"><rect x={X0 - 4} y={Y0 - 6} width={X1 - X0 + 30} height={Y1 - Y0 + 8} /></clipPath></defs>
      {gTicks.map(g => <g key={g}><line x1={X0} x2={X1} y1={ys(g)} y2={ys(g)} stroke="#1E1E23" strokeWidth="1" /><text x={X0 - 5} y={ys(g) + 3} textAnchor="end" fontSize="8.5" fontFamily={F_BODY} fill={C.dim}>{g ? "+" + g : "0"}</text></g>)}
      {lapTicks.map(k => <text key={k} x={xs(k)} y={Y1 + 13} textAnchor="middle" fontSize="8.5" fontFamily={F_BODY} fill={C.dim}>{k}</text>)}
      <text x={X0} y={Y1 + 13} textAnchor="middle" fontSize="8.5" fontFamily={F_BODY} fill={C.dim}>1</text>
      <text x={X1} y={Y1 + 25} textAnchor="end" fontSize="8" fontFamily={F_HEAD} fontWeight="800" letterSpacing=".4" fill={C.dim}>GIRO</text>
      {lines.map(l => {
        const on = l.code === sel, dim = sel && !on, last = l.pts[l.pts.length - 1];
        return (
          <g key={l.code} data-trace-line={l.code} data-trace-n={l.pts.length} opacity={dim ? .22 : 1} clipPath="url(#bt-trace-clip)">
            <polyline points={l.pts.map(([k, g]) => xs(k).toFixed(1) + "," + ys(g).toFixed(1)).join(" ")} fill="none" stroke={l.color} strokeWidth={on ? 2.8 : 1.5} strokeLinejoin="round" strokeLinecap="round" />
            {l.pits.map(pk => { const p = l.pts.find(([k]) => k === pk + 1) || l.pts.find(([k]) => k === pk); return p ? <circle key={pk} cx={xs(p[0])} cy={ys(p[1])} r={on ? 3.4 : 2.4} fill="#0B0B0D" stroke={l.color} strokeWidth="1.6" /> : null; })}
            {label.has(l.code) && last && <text x={Math.min(xs(last[0]) + 4, X1 - 2)} y={ys(last[1]) + 3} fontSize="9.5" fontFamily={F_HEAD} fontWeight="800" fill="#fff" stroke="#0B0B0D" strokeWidth="3" paintOrder="stroke" textAnchor={xs(last[0]) > X1 - 24 ? "end" : "start"}>{l.code}</text>}
          </g>
        );
      })}
      {!tr.K && <text x={(X0 + X1) / 2} y={(Y0 + Y1) / 2} textAnchor="middle" fontSize="11" fontFamily={F_BODY} fill={C.muted}>Le linee partono dal primo giro finito</text>}
    </svg>
  );
}

function MapReplay({ file, title, onBack, autoPlay = false }) {
  const rep = useMemo(() => TrackReplay.decode(file), [file]);
  const tMin = rep ? rep.start : 0, tMax = rep ? rep.start + rep.drivers[0].prog.length - 1 : 0;
  const [t, setT] = useState(tMin), [playing, setPlaying] = useState(!!autoPlay), [speed, setSpeed] = useState(10);   // 30/12: da "Rivedi" parte da solo
  const [sel, setSel] = useState(null), [mode, setMode] = useState("gap"), [view, setView] = useState("map");
  const tRef = useRef(tMin), cars = useRef({}), lastUi = useRef(0);
  // quadrante dei box: le sue auto si muovono nello stesso ciclo della mappa; vista e pilota scelto letti dai ref
  // perché il ciclo del play resta quello partito col play
  const dialEls = useRef({}), viewRef = useRef(view), selRef = useRef(sel);
  viewRef.current = view; selRef.current = sel;
  const geo = useMemo(() => {
    if (!rep) return null;
    const minX = Math.min(...rep.xs), maxX = Math.max(...rep.xs), minY = Math.min(...rep.ys), maxY = Math.max(...rep.ys);
    const pad = Math.max(maxX - minX, maxY - minY) * 0.06, W = maxX - minX + 2 * pad, H = maxY - minY + 2 * pad;
    const tx = x => x - minX + pad, ty = y => maxY - y + pad;
    const d = "M" + rep.line.map(([x, y]) => tx(x).toFixed(1) + " " + ty(y).toFixed(1)).join(" L") + " Z";
    const a = rep.line[0], b = rep.line[1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, k = W / 340;
    return { W, H, d, tx, ty, k, sf: [tx(a[0] + nx * 9 * k), ty(a[1] + ny * 9 * k), tx(a[0] - nx * 9 * k), ty(a[1] - ny * 9 * k)] };
  }, [rep]);
  const place = tt => {
    if (!rep || !geo) return;
    rep.drivers.forEach((d, i) => {
      const el = cars.current[d.code];
      if (!el) return;
      let pr = TrackReplay.progAt(rep, i, tt);
      if (rep.tf != null && tt >= rep.tf) pr = Math.min(pr, d.cap);
      const [x, y] = TrackReplay.pointAt(rep, pr);
      el.setAttribute("transform", `translate(${geo.tx(x).toFixed(1)} ${geo.ty(y).toFixed(1)})`);
    });
    if (viewRef.current === "box") {
      const si = selRef.current ? rep.drivers.findIndex(d => d.code === selRef.current) : -1;
      dialPlace(dialEls.current, PitDial.dial(rep, tt, { sel: si >= 0 ? si : null }));
    }
  };
  useLayoutEffect(() => { place(tRef.current); });
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0, prev = performance.now();
    const step = now => {
      const dt = Math.min(0.25, (now - prev) / 1000);
      prev = now;
      const nt = Math.min(tMax, tRef.current + dt * speed);
      tRef.current = nt;
      place(nt);
      if (now - lastUi.current > 250 || nt >= tMax) { lastUi.current = now; setT(nt); }
      if (nt >= tMax) { setPlaying(false); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, geo]);
  const seek = v => { const nt = Math.max(tMin, Math.min(tMax, v)); tRef.current = nt; setT(nt); place(nt); };
  if (!rep || !geo) return <div data-map-replay="" style={{ height: "100%" }}><SubHeader title={title} onBack={onBack} /><p style={{ margin: "0 16px", fontFamily: F_BODY, fontSize: 13, color: C.muted }}>Questo replay non si riesce a leggere.</p></div>;
  const st = TrackReplay.stateAt(rep, t), k = geo.k;
  const flag = st.done ? null : MAP_FLAG[st.flag];
  const trackCol = st.flag === "red" ? "#E10600" : st.flag === "sc" || st.flag === "vsc" ? "#FFD43B" : "#5A5A63";
  const byCode = {}; st.rows.forEach(r => { byCode[r.code] = r; });
  const label = new Set([...st.rows.slice(0, 3).map(r => r.code), sel].filter(Boolean));
  const selIdx = sel ? rep.drivers.findIndex(d => d.code === sel) : -1;
  const span = tMax - tMin || 1;
  const bands = (rep.status || []).map((x, i, a) => x[1] === "green" ? null : { from: x[0], to: i + 1 < a.length ? a[i + 1][0] : tMax, s: x[1] }).filter(Boolean);
  const gapText = r => (r.out ? "RIT" : r.box ? "BOX" : r.pos === 1 ? (st.done ? "Vince" : "Leader") : r.down >= 1 ? `+${r.down} ${r.down === 1 ? "giro" : "giri"}` : (mode === "int" ? r.int : r.gap) == null ? "" : "+" + (mode === "int" ? r.int : r.gap).toFixed(1).replace(".", ","));
  const ROW = 34, btn = { minHeight: 44, padding: "0 12px", borderRadius: 12, background: C.card, border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text };
  return (
    <div data-map-replay="" style={{ height: "100%", display: "flex", flexDirection: "column", background: "#0B0B0D" }}>
      <SubHeader title={title} onBack={onBack} />
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 10, rowGap: 4, padding: "0 16px 6px", flexShrink: 0 }}>
        <span data-map-lap="" style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 17, color: C.text, fontVariantNumeric: "tabular-nums" }}>{st.done ? "BANDIERA A SCACCHI" : t < 0 ? "GRIGLIA" : `GIRO ${st.lap}/${rep.N}`}</span>
        <span style={{ fontFamily: F_HEAD, fontWeight: 700, fontSize: 12, color: C.dim, fontVariantNumeric: "tabular-nums" }}>{t < 0 ? "via tra " + Math.ceil(-t) + " s" : raceClock(t)}</span>
        <div role="group" aria-label="Vista" style={{ marginLeft: "auto", display: "flex", borderRadius: 12, background: "#141418", border: `1px solid ${C.border}`, overflow: "hidden" }}>
          {[["map", "Mappa"], ["box", "Box"], ["trace", "Distacchi"]].map(([k, l]) => { const on = view === k; return (
            <button key={k} type="button" className="press" data-map-view={k} aria-pressed={on ? "true" : "false"} aria-label={k === "box" ? "Box: quadrante dei box, dove rientra chi si ferma adesso" : k === "trace" ? "Distacchi: il distacco dal primo giro per giro" : undefined}
              onClick={() => { if (!on) { setView(k); fx.play("tick"); } }}
              style={{ minHeight: 44, minWidth: 56, padding: "0 12px", background: on ? C.accent : "transparent", border: "none", fontFamily: F_HEAD, fontWeight: 800, fontSize: 12.5, color: on ? "#fff" : C.muted }}>{l}</button>
          ); })}
        </div>
      </div>
      <div style={{ position: "relative", flexShrink: 0, padding: "0 12px", height: "38vh", minHeight: 210 }}>
        {flag && <span data-map-flag="" style={{ position: "absolute", top: 0, left: 14, zIndex: 1, pointerEvents: "none", padding: "4px 9px", borderRadius: 8, background: flag[1], fontFamily: F_HEAD, fontWeight: 800, fontSize: 10.5, letterSpacing: .5, color: flag[2] }}>{flag[0]}</span>}
        {view === "box" ? <PitDialView dd={PitDial.dial(rep, t, { sel: selIdx >= 0 ? selIdx : null })} done={st.done} sel={sel} onSel={setSel} els={dialEls} ringCol={trackCol} /> :
        view === "trace" ? <RaceTraceView tr={RaceTrace.trace(rep, t)} sel={sel} top={st.rows.filter(r => !r.out).slice(0, 3).map(r => r.code)} /> :
        <svg data-map-svg="" viewBox={`0 0 ${geo.W.toFixed(1)} ${geo.H.toFixed(1)}`} preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", display: "block" }} role="img" aria-label={"Tracciato di " + title + " con le auto"}>
          <path d={geo.d} fill="none" stroke="#1E1E23" strokeWidth={13 * k} strokeLinejoin="round" />
          <path data-map-track="" d={geo.d} fill="none" stroke={trackCol} strokeWidth={6 * k} strokeLinejoin="round" />
          <line x1={geo.sf[0]} y1={geo.sf[1]} x2={geo.sf[2]} y2={geo.sf[3]} stroke="#fff" strokeWidth={2.5 * k} />
          {rep.drivers.slice().sort((a, b) => (a.code === sel) - (b.code === sel)).map(d => { const r = byCode[d.code] || {}, on = d.code === sel; return (
            <g key={d.code} data-car={d.code} data-selected={on ? "" : undefined} ref={el => { cars.current[d.code] = el; }} opacity={r.out ? .25 : 1} onClick={() => setSel(on ? null : d.code)}>
              <circle r={(on ? 8 : 5.6) * k} fill={d.color} stroke={on ? "#fff" : "#0B0B0D"} strokeWidth={(on ? 2.2 : 1.6) * k} />
              {label.has(d.code) && <text x={9 * k} y={4 * k} fontSize={11 * k} fontFamily={F_HEAD} fontWeight="800" fill="#fff" stroke="#0B0B0D" strokeWidth={3 * k} paintOrder="stroke">{d.code}</text>}
            </g>
          ); })}
        </svg>}
      </div>
      <div style={{ padding: "6px 16px 8px", flexShrink: 0 }}>
        {bands.length > 0 && <div data-map-bands="" style={{ position: "relative", height: 5, borderRadius: 3, background: "#1E1E23", overflow: "hidden" }} title="Safety Car, VSC e bandiera rossa lungo la gara">
          {bands.map((x, i) => <span key={i} style={{ position: "absolute", top: 0, bottom: 0, left: ((x.from - tMin) / span * 100) + "%", width: (Math.max(0.4, (x.to - x.from) / span * 100)) + "%", background: x.s === "red" ? "#E10600" : "#FFD43B" }} />)}
        </div>}
        <input type="range" data-map-slider="" aria-label="Momento della gara" min={tMin} max={tMax} step={1} value={Math.round(t)} onChange={e => { setPlaying(false); seek(+e.target.value); }} style={{ width: "100%", marginTop: 4, accentColor: C.accent }} />
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="press" data-map-play="" aria-pressed={playing} onClick={() => { if (tRef.current >= tMax) seek(tMin); setPlaying(v => !v); fx.play("tick"); }} style={{ ...btn, flex: 1, background: C.accent, border: "none", color: "#fff" }}>{playing ? "Pausa" : t >= tMax ? "Da capo" : "Play"}</button>
          <button type="button" className="press" data-map-speed="" aria-label={`Velocità ×${speed}: tocca per cambiarla`} onClick={() => setSpeed(v => MAP_SPEEDS[(MAP_SPEEDS.indexOf(v) + 1) % MAP_SPEEDS.length])} style={btn}>×{speed}</button>
          <button type="button" className="press" data-map-mode="" aria-label={mode === "gap" ? "Distacco dal primo: tocca per quello da chi sta davanti" : "Distacco da chi sta davanti: tocca per quello dal primo"} onClick={() => setMode(m => (m === "gap" ? "int" : "gap"))} style={btn}>{mode === "gap" ? "Dal 1°" : "Davanti"}</button>
        </div>
      </div>
      <div className="scrollcol" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 16px 16px" }}>
        <div style={{ position: "relative", height: st.rows.length * ROW }}>
          {rep.drivers.map(d => { const r = byCode[d.code], on = d.code === sel, ty = TYRE[r.tyre]; return (
            <button key={d.code} type="button" data-tower-row={d.code} data-pos={r.pos} aria-pressed={on ? "true" : "false"} onClick={() => setSel(on ? null : d.code)}
              style={{ position: "absolute", left: 0, right: 0, top: 0, height: ROW - 4, transform: `translateY(${(r.pos - 1) * ROW}px)`, transition: prefersReduced() ? "none" : "transform .4s cubic-bezier(.2,.8,.2,1)", display: "flex", alignItems: "center", gap: 9, padding: "0 10px", borderRadius: 10, background: on ? alpha(d.color, .22) : "#141418", border: `1px solid ${on ? d.color : "transparent"}`, opacity: r.out ? .5 : 1, textAlign: "left" }}>
              <span style={{ width: 20, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: r.pos <= 3 ? C.gold : C.text, fontVariantNumeric: "tabular-nums" }}>{r.pos}</span>
              <span aria-hidden="true" style={{ width: 4, height: 18, borderRadius: 2, background: d.color }} />
              <span style={{ width: 38, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text }}>{d.code}</span>
              {ty ? <span data-tyre="" aria-label={"Gomma " + r.tyre} style={{ width: 20, height: 20, borderRadius: 10, background: "#0B0B0D", border: `2.5px solid ${ty[0]}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_HEAD, fontWeight: 900, fontSize: 9.5, color: ty[0] }}>{r.tyre}</span> : <span style={{ width: 20 }} />}
              <span style={{ flex: 1 }} />
              <span style={{ fontFamily: F_HEAD, fontWeight: 700, fontSize: 12.5, color: r.out ? "#FF5A5F" : r.box ? C.gold : C.muted, fontVariantNumeric: "tabular-nums" }}>{gapText(r)}</span>
            </button>
          ); })}
        </div>
        <p style={{ margin: "10px 2px 0", fontFamily: F_BODY, fontSize: 10.5, color: C.dim }}>Posizioni vere a ogni secondo: OpenF1, dal live timing di Formula 1.</p>
      </div>
    </div>
  );
}

function ArchiveScreenNow({ archive, weekend, calendar = [], initRound = null, onBack }) {
  const now26 = (weekend && Array.isArray(weekend.races) ? weekend.races : []).filter(r => r && r.drivers);
  const [years, setYears] = useState(null);           // null = si carica; [] = niente dal sito
  const [year, setYear] = useState(now26.length ? 2026 : null);
  const [season, setSeason] = useState({ year: null, races: null, status: "idle" });
  // 22/11: dalla notifica della gara si apre quella gara (se i suoi dati sono già arrivati) e subito il suo replay
  const initPick = initRound ? now26.find(r => Number(r.round) === Number(initRound)) || null : null;
  const autoOpen = useRef(!!initPick);
  // 30/12 (Edoardo): aperto da "Rivedi" della scheda pilota (o dalla notifica) il replay parte già; tornando indietro e
  // riaprendolo a mano parte fermo come sempre.
  const [autoPlay, setAutoPlay] = useState(!!initPick);
  const [pick, setPick] = useState(initPick), [replay, setReplay] = useState(false);   // false | "laps" | "map"
  const [rlist, setRlist] = useState(null), [mapFile, setMapFile] = useState({ status: "idle", file: null });
  useEffect(() => { let on = true; archive.index().then(list => { if (on) setYears((list || []).filter(y => y.year < 2026)); }); return () => { on = false; }; }, []);
  useEffect(() => { let on = true; if (archive.replays) archive.replays().then(list => { if (on) setRlist(list || []); }); return () => { on = false; }; }, []);
  useEffect(() => {
    if (year == null && years && years.length) setYear(years[0].year);
    if (year == null || year === 2026) return undefined;
    let on = true;
    setSeason({ year, races: null, status: "loading" });
    archive.season(year).then(j => { if (on) setSeason({ year, races: j ? j.races : null, status: j ? "ok" : "error" }); });
    return () => { on = false; };
  }, [year, years]);
  useBack(replay, () => setReplay(false));
  useBack(!!pick && !replay, () => setPick(null));
  const nameOf = r => r.name || ((calendar.find(c => c.round === r.round) || {}).name) || "Round " + r.round;
  const label = r => `${nameOf(r)} ${year}`;
  const dateOf = r => r.date || ((calendar.find(c => c.round === r.round) || {}).date) || "";
  const rinfo = pick ? findReplay(rlist, dateOf(pick)) : null;
  const openMap = () => {
    setReplay("map"); setMapFile({ status: "loading", file: null });
    archive.replay(rinfo.key).then(f => setMapFile(f ? { status: "ok", file: f } : { status: "error", file: null }));
  };
  useEffect(() => {
    if (!autoOpen.current || !pick || rlist === null) return;
    autoOpen.current = false;
    if (rinfo) openMap(); else setReplay("laps");
  }, [rlist, pick]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (pick && replay === "laps") return <RaceReplay race={pick} title={label(pick)} autoPlay={autoPlay} onBack={() => { setAutoPlay(false); setReplay(false); }} />;
  if (pick && replay === "map") {
    if (mapFile.status === "ok") return <MapReplay file={mapFile.file} title={label(pick)} autoPlay={autoPlay} onBack={() => { setAutoPlay(false); setReplay(false); }} />;
    return (
      <div data-map-loading="" style={{ height: "100%" }}>
        <SubHeader title={label(pick)} onBack={() => setReplay(false)} />
        <div style={{ padding: "0 16px" }}>
          {mapFile.status === "error" ? <>
            <p role="status" style={{ margin: "0 0 12px", fontFamily: F_BODY, fontSize: 13, color: C.muted }}>Il replay sulla mappa non è arrivato. Controlla la connessione e riprova.</p>
            <button type="button" className="press" data-replay-fallback="" onClick={() => setReplay("laps")} style={{ width: "100%", minHeight: 48, borderRadius: 14, background: C.card, border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13.5, color: C.text }}>Guarda il giro per giro</button>
          </> : <p role="status" style={{ margin: 0, fontFamily: F_BODY, fontSize: 13, color: C.muted }}>Carico la gara…</p>}
        </div>
      </div>
    );
  }
  const allYears = [...(now26.length ? [2026] : []), ...((years || []).map(y => y.year))];
  const list = year === 2026 ? now26.slice().sort((a, b) => b.round - a.round) : season.year === year && season.races ? season.races.slice().sort((a, b) => b.round - a.round) : [];
  const chip = on => ({ minHeight: 40, padding: "0 14px", borderRadius: 20, background: on ? C.accent : C.card, border: `1px solid ${on ? C.accent : C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: "#fff", flexShrink: 0 });
  if (pick) {
    const ds = pick.drivers || {}, rows = Object.keys(ds).sort((a, b) => (ds[a].pos == null) - (ds[b].pos == null) || (ds[a].pos || 0) - (ds[b].pos || 0) || (ds[b].n || 0) - (ds[a].n || 0));
    return (
      <div data-archive="" data-archive-detail="" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SubHeader title={label(pick)} onBack={() => setPick(null)} />
        <div className="scrollcol" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 16px 20px" }}>
          <button type="button" className="press" data-replay-open="" onClick={() => { if (rinfo) openMap(); else setReplay("laps"); fx.play("tick"); }} style={{ width: "100%", minHeight: 50, marginBottom: rinfo ? 8 : 14, borderRadius: 14, background: C.accent, border: "none", fontFamily: F_HEAD, fontWeight: 800, fontSize: 14, color: "#fff" }}>{rinfo ? "Riguarda la gara sulla mappa" : `Riguarda la gara · ${pick.laps || "?"} giri`}</button>
          {rinfo && <button type="button" className="press" data-replay-laps="" onClick={() => { setReplay("laps"); fx.play("tick"); }} style={{ width: "100%", minHeight: 44, marginBottom: 14, borderRadius: 14, background: "transparent", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 700, fontSize: 13, color: C.text }}>Solo la classifica giro per giro</button>}
          <div style={{ borderRadius: 16, background: C.card, border: `1px solid ${C.border}`, padding: "2px 14px" }}>
            {rows.map((code, i) => { const d = ds[code]; return (
              <div key={code} data-archive-row={code} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i ? `1px solid ${C.divider}` : "none" }}>
                <span style={{ width: 28, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: d.pos && d.pos <= 3 ? C.gold : C.text }}>{d.pos || "RIT"}</span>
                <span aria-hidden="true" style={{ width: 4, height: 18, borderRadius: 2, background: replayColor(d.team) }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: F_BODY, fontWeight: 600, fontSize: 12.5, color: C.text }}>{code} · {replayName(code, d)}</span>
                  <span style={{ display: "block", fontFamily: F_BODY, fontSize: 11, color: C.dim }}>{d.tn || (teamById(d.team) || {}).name || ""}{d.pos == null ? " · Ritirato" : ""}</span>
                </span>
                <span style={{ fontFamily: F_BODY, fontSize: 11, color: C.dim }}>{d.n || 0} giri</span>
              </div>
            ); })}
          </div>
          <p style={{ margin: "10px 2px 0", fontFamily: F_BODY, fontSize: 10.5, color: C.dim }}>Dati: {year === 2026 ? "live timing di Formula 1 (FastF1, TracingInsights)" : "FastF1, dal live timing di Formula 1"}.</p>
        </div>
      </div>
    );
  }
  return (
    <div data-archive="" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <SubHeader title="ARCHIVIO STORICO GP" onBack={onBack} />
      <div className="scrollcol" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 16px 12px", flexShrink: 0, scrollbarWidth: "none" }}>
        {allYears.map(y => <button key={y} type="button" className="press" data-archive-year={y} aria-pressed={y === year ? "true" : "false"} onClick={() => { setYear(y); fx.play("tick"); }} style={chip(y === year)}>{y}</button>)}
      </div>
      <div className="scrollcol" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 16px 20px" }}>
        {years && !years.length && <p data-archive-none="" style={{ margin: "0 2px 12px", fontFamily: F_BODY, fontSize: 12, color: C.dim, lineHeight: 1.5 }}>Gli anni prima del 2026 non sono ancora nell'archivio: arrivano da FastF1 appena sono pronti.</p>}
        {year !== 2026 && season.status === "loading" && <p style={{ margin: "0 2px", fontFamily: F_BODY, fontSize: 12.5, color: C.muted }}>Carico le gare del {year}…</p>}
        {year !== 2026 && season.status === "error" && <p style={{ margin: "0 2px", fontFamily: F_BODY, fontSize: 12.5, color: C.muted }}>Le gare del {year} non sono arrivate. Riprova tra poco.</p>}
        {list.map(r => { const pod = BtReplay.podium(r); return (
          <button key={r.round} type="button" className="press" data-archive-race={year + "-" + r.round} onClick={() => { setPick(r); fx.play("tick"); }} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, marginBottom: 8, padding: "10px 14px", borderRadius: 14, background: C.card, border: `1px solid ${C.border}`, textAlign: "left" }}>
            <span style={{ width: 30, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: C.dim }}>R{r.round}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: F_HEAD, fontWeight: 800, fontSize: 13.5, color: C.text }}>{nameOf(r)}</span>
              <span style={{ display: "block", marginTop: 2, fontFamily: F_BODY, fontSize: 11.5, color: C.muted }}>{pod.length ? "Podio: " + pod.join(" · ") : ""}{r.place ? (pod.length ? " · " : "") + r.place : ""}</span>
            </span>
            <Icon name="chevron" size={14} color={C.dim} />
          </button>
        ); })}
      </div>
    </div>
  );
}

export default ArchiveScreenNow;
