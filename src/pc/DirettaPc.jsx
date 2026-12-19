// Diretta su PC (5/12, Edoardo: "metti questo design nella diretta pc", design "Sector 4: Diretta su PC").
// Caricata a parte (React.lazy) solo sul PC collegato (pagina ?schermo).
// - Diretta: tre colonne con tre disposizioni (Classica, Mappa, Telemetria), riquadri da trascinare per la maniglia; i
//   riquadri accesi e il loro ordine sono quelli del telefono (pair/<codice>.panels) e cambiarli qui li cambia anche lì.
//   Classifica con le colonne che si spostano trascinando le intestazioni; replay con i marcatori della direzione gara,
//   le bandiere e le velocità, che comanda anche il replay del telefono (pcCmd).
// - Analisi: i risultati veri della stagione (Jolpica, gli stessi del FantaF1).
// - Calendario: la mappa Mapbox coi circuiti della stagione (coordinate vere, src/data/circuit-geo.json).
// Solo dati veri: niente energia della batteria (OpenF1 non la dà), le radio sono gli audio veri (senza testo).
import React, { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import PairLogic from "../logic/pair";
import LiveSim from "../logic/live-sim";
import { PC_CSS } from "./pcStyle";
import GEO from "../data/circuit-geo.json";
import { local } from "../services/firebase";
import { computeGpTrophies } from "../logic/gp-trophies";
import CIRCUIT_INFO from "../data/circuit-info.json";
import {
  LiveMap, SsWidget, isOf1Live, isRaceType, sessionName, trackOf, useKeepAwake, driverById, tyreUi,
  RadioBus, of1RadiosAt, FantaL, DRIVERS, TEAMS, prefersReduced,
} from "../App";

const MappaGP = lazy(() => import("../mappe/MappaGP"));

// ── riquadri ────────────────────────────────────────────────────────────────────────────────────────────────────────
const I16 = {
  classifica: "M2 3h12M2 8h12M2 13h8", mappa: "M3 12c0-6 4-9 7-9 2 0 3 1 3 3s-2 3-4 4-3 3-1 4", direzione: "M3 13V3l6 2.5L3 8M10 11h3M10 8.5h3",
  telemetria: "M2.5 11a5.5 5.5 0 1 1 11 0M8 11l3-4", pilota: "M5 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M2.5 14c1-3 3-4 5.5-4s4.5 1 5.5 4",
  gomme: "M2 3h12v3H2zM2 10h8v3H2z", radio: "M5 9a3 3 0 0 0 6 0V5a3 3 0 0 0-6 0zM3 9a5 5 0 0 0 10 0M8 14v-1",
  meteo: "M5 13a3.5 3.5 0 0 0 6 0c1-2-1-4-3-9-2 5-4 7-3 9z",
  chat: "M5 6h6M5 9h4M12 2.5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8l-3 2v-2H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z",
  trophies: "M5 14h6M8 11v3M4.5 2.5h7v3.5a3.5 3.5 0 0 1-7 0zM11.5 3.5h2v1a2 2 0 0 1-2 2M4.5 3.5h-2v1a2 2 0 0 0 2 2",
  settori: "M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z", insights: "M8 2l1.3 3.7L13 7l-3.7 1.3L8 12l-1.3-3.7L3 7l3.7-1.3z",
  voto: "M8 12l-3.9 2 .7-4.3L1.7 6.6 6 6 8 2l2 4 4.3.6-3.1 3.1.7 4.3z",
};
const TITLE = {
  classifica: "Classifica", mappa: "Mappa", direzione: "Direzione gara", telemetria: "Telemetria", pilota: "Pilota in primo piano",
  gomme: "Strategie gomme", radio: "Team radio", meteo: "Meteo", chat: "Chat", trophies: "B&T Trophies",
  settori: "Settori", insights: "Insights", voto: "Voto del giorno",
};
// [quanto cresce, altezza minima]: minime basse così di solito la colonna non scorre (i contenuti si adattano)
const FLEX = { classifica: [1, 570], mappa: [2, 220], direzione: [1, 140], telemetria: [1.15, 180], pilota: [1.2, 220], gomme: [.95, 150], radio: [.85, 140] };
const FLEX_ALTRI = [1, 150];
const LAYOUTS = [["classica", "Classica"], ["mappa", "Mappa"], ["telemetria", "Telemetria"]];
const FEATURE = { mappa: "mappa", telemetria: "telemetria" };
// Colonne di una disposizione: la classifica a sinistra (alta come lo schermo), il riquadro della disposizione in cima
// alla colonna centrale, gli altri nell'ordine del telefono.
// 5/12: gli altri riempiono la colonna centrale finché c'è posto sullo schermo (H = altezza delle colonne), poi quella di
// destra, poi (solo se non c'è altro posto) sotto la classifica; così di solito niente colonna che scorre e la classifica
// mostra tutti i piloti. Nelle disposizioni Mappa e Telemetria quel riquadro sta in cima al centro, più grande.
const GAP_PX = 8;
const minOf = id => (FLEX[id] || FLEX_ALTRI)[1] + GAP_PX;
function splitCols(panels, layout, H = 760) {
  const first = panels.includes("classifica") ? "classifica" : panels[0];
  const feat = FEATURE[layout] && panels.includes(FEATURE[layout]) && FEATURE[layout] !== first ? FEATURE[layout] : null;
  const cols = [first ? [first] : [], feat ? [feat] : [], []];
  const used = cols.map(c => c.reduce((a, id) => a + minOf(id), 0));
  panels.filter(id => id !== first && id !== feat).forEach(id => {
    const h = minOf(id);
    const free = used.map(u => H - u);
    const k = free[1] >= h ? 1 : free[2] >= h ? 2 : free[0] >= h ? 0 : free.indexOf(Math.max(...free));
    cols[k].push(id); used[k] += h;
  });
  return cols;
}
// altezza delle colonne: la finestra meno testata, replay, piede e margini
function useColH(compact, replay) {
  const calc = () => (typeof window === "undefined" ? 760 : window.innerHeight - (compact ? 48 : 56) - (replay ? (compact ? 52 : 66) : 0) - 22 - (compact ? 12 : 16));
  const [h, setH] = useState(calc);
  useEffect(() => {
    const on = () => setH(calc());
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [compact, replay]);   // eslint-disable-line react-hooks/exhaustive-deps
  return h;
}

const fmtLap = t => (t != null && isFinite(t) ? LiveSim.fmtLap(t) : "—");
const hms = s => { s = Math.max(0, Math.floor(s || 0)); return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(x => String(x).padStart(2, "0")).join(":"); };
const it = (n, d = 1) => (n == null || !isFinite(n) ? "–" : n.toFixed(d).replace(".", ","));
const lastT = c => (c && c.last && isFinite(c.last.time) ? c.last.time : null);
const stCls = s => (s === "purple" ? "k3" : s === "green" ? "k2" : s === "yellow" ? "k1" : "");
function flagOf(st) {
  if (!st) return ["none", "Nessuna sessione"];
  if (st.finished) return ["end", "Bandiera a scacchi"];
  return { yellow: ["yellow", st.flagSector ? `Gialla · settore ${st.flagSector}` : "Bandiera gialla"], sc: ["sc", "Safety Car"], vsc: ["vsc", "Virtual Safety Car"], red: ["red", "Bandiera rossa"] }[st.flag] || ["green", "Bandiera verde"];
}
const Ic = ({ id, cls = "ic" }) => <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I16[id] || I16.classifica} /></svg>;
const Empty = ({ title, children }) => <div className="empty">{title && <b>{title}</b>}{children}</div>;
// 5/12 (Edoardo: "ci sono grafiche tagliate a metà, tipo il quadrante dei box"): i riquadri presi dall'app del telefono
// hanno un'altezza loro; qui si rimpiccioliscono (transform) finché entrano interi. Se diventerebbero troppo piccoli da
// leggere (sotto il 55%) restano grandi e il riquadro scorre.
const FIT_MIN = 0.55;
function FitBox({ children, min = FIT_MIN }) {
  const out = useRef(null), inn = useRef(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const o = out.current, i = inn.current;
    if (!o || !i || typeof ResizeObserver === "undefined") return undefined;
    const fit = () => {
      const h = i.scrollHeight, H = o.clientHeight;
      const s = h > 0 && H > 0 ? Math.min(1, H / h) : 1;
      setK(v => (Math.abs(v - s) > 0.01 ? s : v));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(o); ro.observe(i); fit();
    return () => ro.disconnect();
  }, []);
  const scroll = k < min;
  return (
    <div ref={out} data-pc-fit={scroll ? "scorre" : k.toFixed(2)} style={{ position: "relative", flex: 1, minHeight: 0, overflow: scroll ? "auto" : "hidden" }}>
      <div ref={inn} style={{ position: scroll ? "relative" : "absolute", left: 0, right: 0, top: 0, transformOrigin: "top center", transform: !scroll && k < 1 ? `scale(${k.toFixed(3)})` : "none" }}>{children}</div>
    </div>
  );
}
const teamColor = id => { const d = driverById(id); return d ? d.color : null; };

// ── classifica con le colonne che si spostano ────────────────────────────────────────────────────────────────────────
const COLS = { pos: ["Pos", "26px", "24px"], tb: ["", "4px", "4px"], drv: ["Pilota", "minmax(64px,1fr)", "minmax(42px,1fr)"], gap: ["Distacco", "66px", "60px"], int: ["Interv.", "58px", "54px"], last: ["Ultimo", "66px", "62px"], s1: ["S1", "36px", "30px"], s2: ["S2", "36px", "30px"], s3: ["S3", "36px", "30px"], tyre: ["Gomma", "44px", "38px"], pits: ["Box", "26px", "22px"] };
const DEFC = Object.keys(COLS);
const colsOk = v => (Array.isArray(v) && v.length === DEFC.length && DEFC.every(c => v.includes(c)) ? v : DEFC.slice());
function Tower({ st, standings, sel, onSel, compact, big }) {
  const [order, setOrder] = useState(() => colsOk(local.get("bt-pc-cols")));
  const rowsRef = useRef(null), headRef = useRef(null);
  const [box, setBox] = useState({ w: 600, h: 500 });
  const hasRows = !!(st && st.cars && st.cars.length);
  useEffect(() => {
    const el = rowsRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasRows]);
  // intestazioni trascinabili (mouse subito, dito dopo una pressione lunga)
  const drag = useRef(null);
  const [moving, setMoving] = useState(null);
  const down = e => {
    const h = e.target.closest("span[data-c]");
    if (!h) return;
    const d = { key: h.getAttribute("data-c"), x0: e.clientX, id: e.pointerId, on: false, el: h, timer: 0 };
    if (e.pointerType === "touch") d.timer = setTimeout(() => { d.on = true; setMoving(d.key); headRef.current.setPointerCapture(d.id); }, 350);
    drag.current = d;
  };
  const move = e => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    if (!d.on) {
      if (e.pointerType !== "touch" && Math.abs(dx) > 4) { d.on = true; setMoving(d.key); headRef.current.setPointerCapture(d.id); } else { if (Math.abs(dx) > 8) clearTimeout(d.timer); return; }
    }
    d.el.style.transform = `translateX(${dx}px)`;
  };
  const up = e => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    clearTimeout(d.timer);
    if (!d.on) return;
    d.el.style.transform = "";
    setMoving(null);
    const hs = [...headRef.current.children], x = e.clientX;
    // va prima dell'intestazione su cui lo lasci (contando anche le colonne nascoste perché non c'è spazio)
    const at = hs.find(h => h !== d.el && x < h.getBoundingClientRect().left + h.getBoundingClientRect().width / 2);
    const before = at ? at.getAttribute("data-c") : null;
    const next = order.filter(k => k !== d.key), j = before ? next.indexOf(before) : -1;
    next.splice(j < 0 ? next.length : j, 0, d.key);
    setOrder(next); local.set("bt-pc-cols", next);
  };
  const reset = () => { setOrder(DEFC.slice()); local.del("bt-pc-cols"); };
  if (!st || !st.cars || !st.cars.length) {
    // senza sessione: il mondiale piloti (lo stesso dell'app)
    const rows = standings && Array.isArray(standings.drivers) ? standings.drivers.slice().sort((a, b) => a.position - b.position) : [];
    if (!rows.length) return <Empty title="Nessuna sessione in corso">La classifica arriva con la prossima sessione.</Empty>;
    const tplS = "26px 4px minmax(0,1fr) 64px";
    return (
      <div data-pc-tower="mondiale" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        <div className="thead" style={{ gridTemplateColumns: tplS, cursor: "default" }}><span className="c">Pos</span><span /><span>Mondiale piloti</span><span className="r">Punti</span></div>
        <div style={{ overflow: "auto", flex: 1, minHeight: 0 }}>
          {rows.map(r => { const d = driverById(r.id); return (
            <div key={r.id} data-pc-trow={r.id} className="row" style={{ position: "static", gridTemplateColumns: tplS, height: big ? 36 : 28 }}>
              <span className="c-pos num">{r.position}</span><span className="tb" style={{ background: d ? d.color : "var(--faint)" }} />
              <span className="c-drv"><b>{d ? d.name.split(" ").slice(-1)[0].slice(0, 3).toUpperCase() : r.id}</b><small>{d ? d.full : ""}</small></span>
              <span className="r num">{r.points}</span>
            </div>
          ); })}
        </div>
      </div>
    );
  }
  const race = isRaceType(st.type);
  const small = compact || box.w < 520;
  // 5/12: se la classifica è stretta (disposizione Mappa, finestra piccola) le colonne meno importanti si nascondono
  // invece di uscire dal riquadro: prima i settori, poi l'intervallo, i box e l'ultimo giro.
  const px = k => (k === "drv" ? (small ? 46 : 70) : parseInt(COLS[k][small ? 2 : 1], 10));
  let shown = order.slice();
  for (const k of ["s3", "s2", "s1", "int", "pits", "last"]) {
    if (shown.reduce((a, c) => a + px(c) + 5, 12) <= box.w) break;
    shown = shown.filter(c => c !== k);
  }
  const tpl = shown.map(k => COLS[k][small ? 2 : 1]).join(" ");
  const cars = st.cars, n = cars.length;
  const rh = Math.max(small ? 20 : 22, Math.min(big ? 44 : 34, Math.floor(box.h / n)));   // intero: niente barra per mezzo pixel
  const cell = (k, c, i) => {
    if (k === "pos") return <span key={k} className="c-pos num">{c.dnf ? "RIT" : c.pos}</span>;
    if (k === "tb") return <span key={k} className="tb" style={{ background: teamColor(c.id) || c.color }} />;
    if (k === "drv") {
      const d = driverById(c.id), ch = race && c.grid ? c.grid - c.pos : 0;
      return (
        <span key={k} className="c-drv"><b>{c.code}</b>{ch !== 0 && !c.dnf && <span className={"ch num " + (ch > 0 ? "up" : "dn")}>{ch > 0 ? `▲${ch}` : `▼${-ch}`}</span>}
          {!small && <small>{d ? d.full : ""}</small>}{c.pit && !c.dnf && <span className="pitb">PIT</span>}</span>
      );
    }
    if (k === "gap") {
      let t;
      if (c.dnf) t = "Ritirato";
      else if (race) t = i === 0 ? "Leader" : c.lapsDown > 0 ? `+${c.lapsDown} ${c.lapsDown === 1 ? "giro" : "giri"}` : c.gap != null ? "+" + c.gap.toFixed(3) : "–";
      else t = i === 0 ? fmtLap(c.best && c.best.time) : c.gap != null ? "+" + c.gap.toFixed(3) : "–";
      return <span key={k} className="r num">{t}</span>;
    }
    if (k === "int") return <span key={k} className="r num">{race && i > 0 && !c.dnf && c.interval != null && !c.lapsDown ? "+" + Math.min(c.interval, 99).toFixed(3) : ""}</span>;
    if (k === "last") return <span key={k} className={"r num " + stCls(c.last && c.last.st)}>{fmtLap(lastT(c))}</span>;
    if (k === "s1" || k === "s2" || k === "s3") {
      const s = c.sectors && c.sectors[+k[1] - 1];
      return <span key={k} className={"sec num " + (s && s.t != null ? stCls(s.st) : "")}>{s && s.t != null ? s.t.toFixed(1) : ""}</span>;
    }
    if (k === "tyre") {
      const [col] = tyreUi(c.tyre);
      return <span key={k} className="tyre"><i style={{ borderColor: col }}>{c.tyre || "?"}</i><span className="num">{c.tyreAge != null ? c.tyreAge : ""}</span></span>;
    }
    return <span key={k} className="c num">{c.stops != null ? c.stops : ""}</span>;
  };
  return (
    <div data-pc-tower="" className={small ? "small" : ""} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <div ref={headRef} className="thead" style={{ gridTemplateColumns: tpl }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {shown.map(k => <span key={k} data-c={k} className={(["gap", "int", "last"].includes(k) ? "r" : k === "drv" || k === "tb" ? "" : "c") + (moving === k ? " moving" : "")}>{COLS[k][0]}</span>)}
      </div>
      {/* se il riquadro è più basso di tutti i piloti la classifica scorre, non si taglia */}
      <div ref={rowsRef} className="rows" style={{ overflowY: "auto", overflowX: "hidden", scrollbarWidth: "thin", ...(big ? { minHeight: n * 30 } : {}) }}>
        <div style={{ position: "relative", height: n * rh }}>
        {cars.map((c, i) => (
          <button key={c.id} type="button" data-pc-trow={c.id} className={"row" + (c.id === sel ? " sel" : "") + (c.dnf ? " dnf" : "")}
            aria-label={`${c.pos}°, ${driverById(c.id) ? driverById(c.id).full : c.code}: mostra la telemetria`} aria-pressed={c.id === sel ? "true" : "false"}
            onClick={() => onSel(c.id)} style={{ gridTemplateColumns: tpl, height: rh, transform: `translateY(${(i * rh).toFixed(1)}px)` }}>
            {shown.map(k => cell(k, c, i))}
          </button>
        ))}
        </div>
      </div>
      <TowerReset onReset={reset} changed={order.join() !== DEFC.join()} />
    </div>
  );
}
const TowerReset = ({ onReset, changed }) => (changed ? <button type="button" className="btn" data-pc-cols-reset="" onClick={onReset} style={{ alignSelf: "flex-end", height: 24, fontSize: 11, marginTop: 6 }}>Colonne di serie</button> : null);

// ── telemetria vera del giro (car_data di OpenF1) ───────────────────────────────────────────────────────────────────
// Il giro in corso del pilota (nel replay c'è già tutto); in diretta, finché il giro non è chiuso, quello prima (detto).
function useLapTel(live, car) {
  const [tel, setTel] = useState(null);
  const id = car ? car.id : null, lapNo = car ? car.lap : null;
  const key = isOf1Live(live) ? live.sessionKey : null;
  useEffect(() => {
    if (!key || !id || !lapNo || !live.sim.telemetryAsync) { setTel(null); return undefined; }
    let off = false;
    (async () => {
      let d = await live.sim.telemetryAsync(id, lapNo), n = lapNo, prev = false;
      if (!d && lapNo > 1) { d = await live.sim.telemetryAsync(id, lapNo - 1); n = lapNo - 1; prev = true; }
      if (!off) setTel({ id, lapNo: n, want: lapNo, prev, d: d && d.dist && d.dist.length > 1 ? d : null });
    })().catch(() => { if (!off) setTel({ id, lapNo, want: lapNo, prev: false, d: null }); });
    return () => { off = true; };
  }, [key, id, lapNo]);   // eslint-disable-line react-hooks/exhaustive-deps
  return tel && tel.id === id && tel.want === lapNo ? tel : null;
}
// Dove è il pilota nel giro (0-1), dalla distanza percorsa e dalla lunghezza della pista.
const lapFrac = (car, track) => { const L = track && track.lenM; if (!car || !L || !isFinite(car.dist)) return 0; return (((car.dist % L) + L) % L) / L; };
function telAt(d, frac) {
  const end = d.dist[d.dist.length - 1] || 1, want = frac * end;
  let lo = 0, hi = d.dist.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (d.dist[m] <= want) lo = m; else hi = m; }
  return { i: lo, v: d.speed[lo] || 0, thr: d.throttle[lo] || 0, brk: d.brake[lo] ? 100 : 0, gear: d.gear[lo] || 0, rpm: d.rpm[lo] || 0 };
}
const arc = (cx, cy, r, a0, a1) => { const A = d => d * Math.PI / 180, x0 = cx + r * Math.cos(A(a0)), y0 = cy + r * Math.sin(A(a0)), x1 = cx + r * Math.cos(A(a1)), y1 = cy + r * Math.sin(A(a1)); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
const GA0 = 145, GSW = 250, GC = [120, 104];
function Gauge({ s, color }) {
  const v = s ? s.v : 0;
  return (
    <svg className="gauge" viewBox="0 0 240 190" role="img" aria-label={s ? `${Math.round(v)} chilometri orari, marcia ${s.gear || "N"}` : "Tachimetro"}>
      <defs><path id="s4gTh" d={arc(GC[0], GC[1], 63, 152, 250)} /><path id="s4gBr" d={arc(GC[0], GC[1], 63, 290, 388)} /></defs>
      <path d={arc(GC[0], GC[1], 84, GA0, GA0 + GSW)} fill="none" stroke="var(--hover)" strokeWidth="10" strokeLinecap="round" />
      {v > 1 && <path d={arc(GC[0], GC[1], 84, GA0, GA0 + GSW * Math.min(1, v / 360))} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />}
      {[0, 60, 120, 180, 240, 300, 360].map(t => { const a = (GA0 + GSW * t / 360) * Math.PI / 180; return <text key={t} className="tk" x={(GC[0] + 100 * Math.cos(a)).toFixed(1)} y={(GC[1] + 100 * Math.sin(a) + 3).toFixed(1)} textAnchor="middle">{t}</text>; })}
      <path d={arc(GC[0], GC[1], 63, 150, 252)} fill="none" stroke="var(--raised)" strokeWidth="16" strokeLinecap="round" />
      {s && s.thr > 1 && <path d={arc(GC[0], GC[1], 63, 150, 150 + 102 * s.thr / 100)} fill="none" stroke="var(--green)" strokeWidth="16" strokeLinecap="round" opacity=".85" />}
      <path d={arc(GC[0], GC[1], 63, 288, 390)} fill="none" stroke="var(--raised)" strokeWidth="16" strokeLinecap="round" />
      {s && s.brk > 1 && <path d={arc(GC[0], GC[1], 63, 288, 390)} fill="none" stroke="var(--red)" strokeWidth="16" strokeLinecap="round" opacity=".85" />}
      <text className="lbl" dy="3"><textPath href="#s4gTh" startOffset="50%" textAnchor="middle">ACCELERATORE</textPath></text>
      <text className="lbl" dy="3"><textPath href="#s4gBr" startOffset="50%" textAnchor="middle">FRENO</textPath></text>
      <text x="120" y="104" textAnchor="middle" className="num" fontWeight="700" fontSize="34" fill="#fff">{Math.round(v)}</text>
      <text x="120" y="117" textAnchor="middle" className="lbl">KM/H</text>
      <text x="120" y="140" textAnchor="middle" className="num" fontWeight="700" fontSize="16" fill="var(--tx)">{s ? Math.round(s.rpm).toLocaleString("it-IT") : 0}</text>
      <text x="120" y="151" textAnchor="middle" className="lbl">GIRI/MIN</text>
      <text x="112" y="178" textAnchor="end" className="lbl" fontSize="11">MARCIA</text>
      <text x="117" y="179" fontWeight="900" fontSize="18" fill="#fff">{s && s.gear ? s.gear : "N"}</text>
    </svg>
  );
}

// ── replay con i marcatori ───────────────────────────────────────────────────────────────────────────────────────────
const MK = { start: ["#fff", "Via"], sc: ["var(--yellow)", "Safety Car"], vsc: ["var(--vsc)", "Virtual Safety Car"], red: ["var(--red)", "Bandiera rossa"], end: ["#fff", "Bandiera a scacchi"] };
const FP = { yellow: "var(--yellow)", sc: "var(--yellow)", vsc: "var(--vsc)", red: "var(--red)" };
function markersOf(sim) {
  const all = sim && sim.messagesAll ? sim.messagesAll() : [];
  const out = [];
  let started = false;
  all.forEach(m => {
    const tx = String(m.text || "").toUpperCase(), fl = String(m.flag || "").toUpperCase();
    let k = null;
    if (!started && (fl === "GREEN" || /SESSION STARTED/.test(tx))) { k = "start"; started = true; }
    else if (/VIRTUAL SAFETY CAR DEPLOYED/.test(tx)) k = "vsc";
    else if (/SAFETY CAR DEPLOYED/.test(tx)) k = "sc";
    else if (fl === "RED") k = "red";
    else if (fl === "CHEQUERED") k = "end";
    if (k) out.push({ k, t: m.t, lap: m.lap, text: m.text });
  });
  return out;
}
function ReplayBar({ live, replay, onReplay }) {
  const sim = live.sim, dur = sim.duration || 1, t = sim.t;
  const [flags, setFlags] = useState(false);
  const marks = useMemo(() => markersOf(sim), [live.sessionKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  const periods = useMemo(() => (sim.flagPeriods ? sim.flagPeriods() : []), [live.sessionKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  const trackRef = useRef(null), dragging = useRef(false);
  const at = e => { const r = trackRef.current.getBoundingClientRect(); return Math.max(0, Math.min(dur, (e.clientX - r.left) / r.width * dur)); };
  const u = Math.max(0, Math.min(1, t / dur));
  const play = () => onReplay({ playing: !replay.playing, t: !replay.playing && t >= dur - 1 ? 0 : undefined });
  return (
    <div className="replay" data-pc-replay="" id="s4-replay">
      <button type="button" className="pp" data-pc-play={replay.playing ? "on" : "off"} aria-label={replay.playing ? "Pausa" : "Avvia"} onClick={play}>
        {replay.playing ? <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>
          : <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2l10 6-10 6z" /></svg>}
      </button>
      <div className="tl">
        <div className="tlh"><b>Replay della sessione</b>
          <span className="ctl"><span>Bandiere</span><button type="button" className="sw" role="switch" aria-checked={flags ? "true" : "false"} aria-label="Mostra i periodi di bandiera" data-pc-flags="" onClick={() => setFlags(f => !f)} /></span>
          <span className="num" data-pc-clock="">{hms(t)} / {hms(dur)}</span>
        </div>
        <div ref={trackRef} className="track" role="slider" tabIndex={0} aria-label="Posizione nel replay" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(t)} aria-valuetext={hms(t)} data-pc-track=""
          onPointerDown={e => { if (e.target.classList.contains("mk")) return; dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); onReplay({ t: at(e), local: true }); }}
          onPointerMove={e => { if (dragging.current) onReplay({ t: at(e), local: true }); }}
          onPointerUp={e => { if (!dragging.current) return; dragging.current = false; onReplay({ t: at(e) }); }}
          onKeyDown={e => { if (e.key === "ArrowRight") onReplay({ t: Math.min(dur, t + 30) }); if (e.key === "ArrowLeft") onReplay({ t: Math.max(0, t - 30) }); }}>
          <div className="bgl" />
          {flags && periods.map((p, i) => <div key={i} className="fp" style={{ left: (p.from / dur * 100) + "%", width: Math.max(0.3, (p.to - p.from) / dur * 100) + "%", background: FP[p.flag] || "var(--yellow)" }} />)}
          <div className="fg" style={{ transform: `scaleX(${u})` }} />
          {marks.map((m, i) => (
            <button key={i} type="button" className="mk" data-pc-mark={m.k} style={{ left: (m.t / dur * 100) + "%", background: MK[m.k][0] }}
              title={(m.lap ? `Giro ${m.lap}: ` : "") + MK[m.k][1]} aria-label={`Vai a: ${m.lap ? "giro " + m.lap + ", " : ""}${MK[m.k][1]}`}
              onClick={e => { e.stopPropagation(); onReplay({ t: Math.max(0, m.t - 3) }); }} />
          ))}
          <div className="knob" style={{ left: (u * 100) + "%" }} />
        </div>
      </div>
      <div className="vsep" />
      <div className="spd" role="group" aria-label="Velocità del replay">
        <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="var(--energy)" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 2l6 5-6 5zM9.5 2l6 5-6 5z" /></svg>
        {PairLogic.REPLAY_SPEEDS.map(s => <button key={s} type="button" data-pc-speed={s} aria-pressed={replay.speed === s ? "true" : "false"} onClick={() => onReplay({ speed: s })}>{s}x</button>)}
      </div>
      <button type="button" className="icb" data-pc-replay-end="" aria-label="Chiudi il replay e torna alla fine della sessione" title="Chiudi" onClick={() => onReplay({ t: dur, playing: false })}>
        <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
      </button>
    </div>
  );
}

// ── analisi: risultati veri della stagione ───────────────────────────────────────────────────────────────────────────
const PTS_RACE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], PTS_SPRINT = [8, 7, 6, 5, 4, 3, 2, 1];
function useSeason() {
  const [s, setS] = useState({ wait: true, rounds: [] });
  useEffect(() => {
    let off = false;
    FantaL.results().then(r => { if (!off) setS({ wait: false, rounds: Array.isArray(r) ? r : [] }); }, () => { if (!off) setS({ wait: false, rounds: [], err: true }); });
    return () => { off = true; };
  }, []);
  return s;
}
const quart = (v, x) => { const p = (v.length - 1) * x, lo = Math.floor(p); return v[lo] + (v[Math.ceil(p)] - v[lo]) * (p - lo); };
function BoxPlot({ rounds, kind }) {
  const rows = DRIVERS.map(d => {
    const v = rounds.map(r => r[kind] && r[kind].order.find(o => o.id === d.id)).filter(o => o && o.pos).map(o => o.pos).sort((a, b) => a - b);
    return v.length ? { d, n: v.length, min: v[0], max: v[v.length - 1], q1: quart(v, .25), med: quart(v, .5), q3: quart(v, .75) } : null;
  }).filter(Boolean).sort((a, b) => a.med - b.med || a.q1 - b.q1);
  if (!rows.length) return <Empty title="Ancora nessun risultato">Compare dopo la prima sessione corsa.</Empty>;
  const W0 = 1100, H0 = 380, L = 38, T = 12, B = 40, maxP = 22, N = rows.length;
  const y = p => T + (p - 1) / (maxP - 1) * (H0 - T - B), x = i => L + 12 + i * ((W0 - L - 24) / N), bw = (W0 - L - 24) / N * .55;
  const th = kind === "quali" ? [[10.5, "Soglia Q3"], [16.5, "Soglia Q2"]] : kind === "race" ? [[10.5, "A punti"]] : [[8.5, "A punti"]];
  return (
    <svg className="chart" viewBox={`0 0 ${W0} ${H0}`} role="img" aria-label="Distribuzione delle posizioni di ogni pilota" data-pc-boxplot={kind}>
      {Array.from({ length: maxP }, (_, k) => k + 1).map(p => <g key={p}><text x={L - 10} y={y(p) + 3} fontSize="10" textAnchor="end" fill="var(--faint)">{p}</text><line x1={L} x2={W0 - 8} y1={y(p)} y2={y(p)} stroke="var(--line)" strokeWidth=".6" /></g>)}
      {th.map(([p, l]) => <g key={l}><line x1={L} x2={W0 - 8} y1={y(p)} y2={y(p)} stroke="var(--mut)" strokeDasharray="4 4" /><text x={L + 8} y={y(p) - 5} fontSize="10" fontWeight="700" fill="var(--mut)">{l}</text></g>)}
      {rows.map((r, i) => { const cx = x(i) + bw / 2, c = r.d.color; return (
        <g key={r.d.id}>
          <title>{`${r.d.full}: mediana ${it(r.med)}, da ${r.min} a ${r.max} (${r.n} sessioni)`}</title>
          <line x1={cx} x2={cx} y1={y(r.min)} y2={y(r.max)} stroke={c} />
          <line x1={cx - bw / 4} x2={cx + bw / 4} y1={y(r.min)} y2={y(r.min)} stroke={c} /><line x1={cx - bw / 4} x2={cx + bw / 4} y1={y(r.max)} y2={y(r.max)} stroke={c} />
          <rect x={x(i)} y={y(r.q1)} width={bw} height={Math.max(2, y(r.q3) - y(r.q1))} rx="2" fill={c} />
          <line x1={x(i)} x2={x(i) + bw} y1={y(r.med)} y2={y(r.med)} stroke="var(--bg)" strokeWidth="2" opacity=".6" />
          <text transform={`translate(${cx + 3} ${H0 - B + 14}) rotate(-45)`} fontSize="10" textAnchor="end" fill="var(--mut)">{r.d.name.split(" ").slice(-1)[0].slice(0, 3).toUpperCase()}</text>
        </g>
      ); })}
    </svg>
  );
}
function seasonPoints(rounds) {
  // punti per squadra e GP (gara + Sprint), con la squadra di oggi di ogni pilota
  const teamOf = id => { const d = driverById(id); return d ? d.teamId : null; };
  const per = rounds.map(r => {
    const p = {};
    const add = (sess, table) => (sess ? sess.order : []).forEach(o => { const t = teamOf(o.id); if (t && o.pos && o.pos <= table.length && !o.dnf) p[t] = (p[t] || 0) + table[o.pos - 1]; });
    add(r.race, PTS_RACE); add(r.sprint, PTS_SPRINT);
    return { round: r.round, p };
  });
  const tot = {}, wins = {}, pods = {};
  per.forEach(r => Object.entries(r.p).forEach(([t, v]) => { tot[t] = (tot[t] || 0) + v; }));
  rounds.forEach(r => (r.race ? r.race.order : []).forEach(o => { const t = teamOf(o.id); if (!t || !o.pos) return; if (o.pos === 1) wins[t] = (wins[t] || 0) + 1; if (o.pos <= 3) pods[t] = (pods[t] || 0) + 1; }));
  return { per, tot, wins, pods };
}
function Donut({ items, label, unit }) {
  const sum = items.reduce((a, b) => a + b[1], 0);
  if (!sum) return <Empty>Ancora nessun dato.</Empty>;
  let a0 = -90;
  const P2 = (a, r) => [100 + r * Math.cos(a * Math.PI / 180), 100 + r * Math.sin(a * Math.PI / 180)];
  return (
    <div className="donut">
      <svg viewBox="0 0 200 200" width="180" height="180" role="img" aria-label={label}>
        {items.map(([n, v, c]) => {
          const a1 = a0 + v / sum * 360, big = a1 - a0 > 180 ? 1 : 0, [x0, y0] = P2(a0, 88), [x1, y1] = P2(a1 === a0 + 360 ? a1 - .01 : a1, 88), [x2, y2] = P2(a1 === a0 + 360 ? a1 - .01 : a1, 56), [x3, y3] = P2(a0, 56);
          const pc = v / sum * 100, [lx, ly] = P2((a0 + a1) / 2, 72);
          const el = <g key={n}><path d={`M${x0} ${y0}A88 88 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A56 56 0 ${big} 0 ${x3} ${y3}z`} fill={c} stroke="var(--panel)" strokeWidth="1.5"><title>{`${n}: ${v}`}</title></path>{pc >= 7 && <text x={lx} y={ly + 3} fontSize="10" fontWeight="700" textAnchor="middle" fill="var(--bg)">{it(pc, 0)}%</text>}</g>;
          a0 = a1;
          return el;
        })}
        <text x="100" y="100" textAnchor="middle" fontSize="26" fontWeight="700" fill="#fff">{sum}</text>
        <text x="100" y="117" textAnchor="middle" fontSize="11" fill="var(--faint)">{unit}</text>
      </svg>
      <div className="lg">{items.map(([n, v, c]) => <div key={n}><i style={{ background: c }} /><span>{n}</span><span className="num">{v}</span></div>)}</div>
    </div>
  );
}
function AnalisiPc() {
  const { wait, rounds, err } = useSeason();
  const [kind, setKind] = useState("race");
  const [wins, setWins] = useState(false);
  const card = (cls, title, body, extra, attr) => <article className={"w " + cls} data-pc-ana={attr}><div className="hd"><h2>{title}</h2><div className="meta">{extra}</div></div><div className="bd">{body}</div></article>;
  if (wait) return <div className="ana"><article className="w s6"><div className="bd"><Empty>Carico i risultati della stagione…</Empty></div></article></div>;
  if (!rounds.length) return <div className="ana"><article className="w s6"><div className="bd"><Empty title="Risultati non disponibili">{err ? "Jolpica non risponde: riprova tra poco." : "La stagione non ha ancora risultati."}</Empty></div></article></div>;
  const raced = rounds.filter(r => r.race).length;
  const { per, tot, wins: W, pods } = seasonPoints(rounds);
  const teams = TEAMS.filter(t => tot[t.id] || W[t.id] || pods[t.id]);
  const mx = Math.max(1, ...per.map(r => Object.values(r.p).reduce((a, b) => a + b, 0)));
  const tag = n => { const r = rounds.find(x => x.round === n); return "R" + (r ? r.round : n); };
  // barre impilate per GP
  const stacked = (
    <svg className="chart" viewBox={`0 0 520 ${per.length * 17 + 30}`} role="img" aria-label="Punti per squadra e Gran Premio">
      {per.map((r, g) => { let x0 = 44; const yy = 6 + g * 17, s = Object.values(r.p).reduce((a, b) => a + b, 0); return (
        <g key={r.round}><text x="0" y={yy + 10} fontSize="10" fontWeight="700" fill="var(--mut)">{tag(r.round)}</text>
          {TEAMS.map(t => { const v = r.p[t.id]; if (!v) return null; const w = v / mx * 430, el = <rect key={t.id} x={x0} y={yy} width={Math.max(0, w - 1)} height="13" rx="2" fill={t.color}><title>{`${tag(r.round)} · ${t.name}: ${v} punti`}</title></rect>; x0 += w; return el; })}
          <text x={x0 + 5} y={yy + 10} fontSize="10" fontWeight="700" fill="var(--tx)">{s}</text></g>
      ); })}
    </svg>
  );
  // bolle nel tempo
  const mv = Math.max(1, ...per.flatMap(r => Object.values(r.p)));
  const bubbles = (
    <svg className="chart" viewBox={`0 0 560 ${teams.length * 30 + 34}`} role="img" aria-label="Punti delle squadre gara per gara">
      {teams.map((t, k) => { const yy = 18 + k * 30; return (
        <g key={t.id}><text x="0" y={yy + 4} fontSize="10" fontWeight="700" fill={t.color}>{t.name}</text><line x1="96" x2="556" y1={yy} y2={yy} stroke="var(--line)" strokeWidth=".6" />
          {per.map((r, g) => { const v = r.p[t.id]; if (!v) return null; const cx = 106 + g * (440 / Math.max(1, per.length - 1 || 1)), rr = 2 + Math.sqrt(v / mv) * 11;
            const won = wins && rounds[g] && rounds[g].race && rounds[g].race.order[0] && driverById(rounds[g].race.order[0].id) && driverById(rounds[g].race.order[0].id).teamId === t.id;
            return <g key={g}><circle cx={cx} cy={yy} r={rr} fill={t.color} opacity=".85"><title>{`${t.name} · ${tag(r.round)}: ${v} punti`}</title></circle>{won && <circle cx={cx} cy={yy} r={rr + 3} fill="none" stroke={t.color} />}</g>; })}
        </g>
      ); })}
      {per.map((r, g) => <text key={g} x={106 + g * (440 / Math.max(1, per.length - 1 || 1))} y={teams.length * 30 + 26} fontSize="8" textAnchor="middle" fill="var(--faint)">{r.round}</text>)}
    </svg>
  );
  const order = teams.map(t => [t, tot[t.id] || 0]).sort((a, b) => b[1] - a[1]), mt = Math.max(1, order[0] ? order[0][1] : 1);
  const bars = (
    <svg className="chart" viewBox={`0 0 360 ${order.length * 22 + 4}`} role="img" aria-label="Punti per squadra">
      {order.map(([t, v], j) => { const yy = 2 + j * 22; return <g key={t.id}><text x="0" y={yy + 13} fontSize="10" fontWeight="700" fill="var(--mut)">{t.name.replace(" Racing", "")}</text><rect x="92" y={yy} width={Math.max(1, v / mt * 230)} height="17" rx="3" fill={t.color} /><text x="98" y={yy + 12.5} fontSize="10" fontWeight="700" fill="var(--bg)">{v}</text></g>; })}
    </svg>
  );
  const tabs = <div className="tabs">{[["quali", "Qualifica"], ["race", "Gara"], ["sprint", "Sprint"]].map(([k, l]) => <button key={k} type="button" data-pc-anatab={k} aria-pressed={kind === k ? "true" : "false"} onClick={() => setKind(k)}>{l}</button>)}</div>;
  const winItems = teams.filter(t => W[t.id]).map(t => [t.name, W[t.id], t.color]), podItems = teams.filter(t => pods[t.id]).map(t => [t.name, pods[t.id], t.color]);
  return (
    <div className="ana" data-pc-analisi={raced}>
      {card("s6", "Distribuzione delle posizioni", <><BoxPlot rounds={rounds} kind={kind} /><div className="note">{`Dati veri: risultati di Jolpica F1 (ex Ergast) delle ${raced} gare corse. Ogni barra va dal migliore al peggiore risultato del pilota; il rettangolo è la metà centrale dei suoi risultati.`}</div></>, tabs, "box")}
      {card("s3", "Punti per squadra e Gran Premio", stacked, null, "gp")}
      {card("s3", "Punti nel tempo", bubbles, <><span>Evidenzia le vittorie</span><button type="button" className="sw" role="switch" aria-checked={wins ? "true" : "false"} aria-label="Evidenzia le vittorie" onClick={() => setWins(v => !v)} /></>, "tempo")}
      {card("s2", "Punti per squadra", <>{bars}<div className="note">Gara 25-18-15-12-10-8-6-4-2-1, Sprint 8-1, con la squadra di oggi di ogni pilota.</div></>, null, "squadre")}
      {card("s2", "Vittorie per squadra", <Donut items={winItems} label="Vittorie per squadra" unit="vittorie" />, null, "vittorie")}
      {card("s2", "Podi per squadra", <Donut items={podItems} label="Podi per squadra" unit="podi" />, null, "podi")}
    </div>
  );
}

// ── calendario con la mappa Mapbox ──────────────────────────────────────────────────────────────────────────────────
const fmtDay = iso => { try { return new Date(iso + "T12:00:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return iso; } };
function calPoints(races) {
  const nextId = (races.find(r => r.status === "LIVE") || races.find(r => r.status === "IN ARRIVO") || {}).id;
  return races.filter(r => GEO[r.circuitId]).map(r => ({
    id: r.id, circuit: r.circuitId, round: r.round, name: r.name, place: GEO[r.circuitId].place, lat: GEO[r.circuitId].lat, lng: GEO[r.circuitId].lng,
    status: r.status === "CONCLUSA" ? "done" : r.id === nextId ? "next" : "todo", live: r.status === "LIVE", race: r,
  }));
}
function CalendarioPc({ races }) {
  const pts = useMemo(() => calPoints(races), [races]);
  const start = (pts.find(p => p.status === "next") || pts[pts.length - 1] || {}).id || null;
  const [sel, setSel] = useState(start);
  const stripRef = useRef(null);
  const p = pts.find(x => x.id === sel) || null;
  useEffect(() => {
    const el = stripRef.current && stripRef.current.querySelector(`[data-pc-round="${sel}"]`);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "center", behavior: prefersReduced() ? "auto" : "smooth" });
  }, [sel]);
  const chip = q => (q.live ? <span className="st live">Weekend in corso</span> : q.status === "done" ? <span className="st done">Concluso</span> : q.status === "next" ? <span className="st next">Prossimo</span> : <span className="st">In programma</span>);
  const sprint = q => !!(CIRCUIT_INFO[q.race.circuitId] && CIRCUIT_INFO[q.race.circuitId].sprint);
  return (
    <div className="cal" data-pc-cal="">
      <div className="globe"><Suspense fallback={<Empty>Carico la mappa…</Empty>}><MappaGP points={pts} sel={sel} onPick={setSel} mode="stagione" radius={0} /></Suspense></div>
      <article className="w ginfo"><div className="hd"><h2>Gran Premio</h2><div className="meta">Stagione {p ? p.race.date.slice(0, 4) : ""}</div></div>
        <div className="bd" data-pc-ginfo={sel || ""}>
          {p ? <>
            <small style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, color: "var(--faint)" }}>Round {p.round} {chip(p)} {sprint(p) && <span className="st sprint">Sprint</span>}</small>
            <div className="big">{p.name}</div>
            <div className="kv">
              <span>Circuito</span><b>{p.race.circuit}</b>
              <span>Gara</span><b>{fmtDay(p.race.date)}</b>
              <span>Weekend</span><b>{sprint(p) ? "Sprint" : "Normale"}</b>
              <span>Coordinate</span><b className="num">{`${it(Math.abs(p.lat), 2)}° ${p.lat >= 0 ? "N" : "S"} · ${it(Math.abs(p.lng), 2)}° ${p.lng >= 0 ? "E" : "O"}`}</b>
            </div>
            <p className="note" style={{ marginTop: 14 }}>Tocca un circuito sulla mappa o sotto: la mappa si avvicina e mostra il satellite.</p>
          </> : <Empty>Nessun Gran Premio.</Empty>}
        </div>
      </article>
      <div className="rounds" ref={stripRef} role="list" aria-label="Gran Premi della stagione">
        {pts.map(q => (
          <button key={q.id} type="button" role="listitem" className="rc" data-pc-round={q.id} aria-pressed={q.id === sel ? "true" : "false"} onClick={() => setSel(q.id)}>
            <small>R{q.round} {q.live || q.status !== "todo" ? chip(q) : null}{sprint(q) && <span className="st sprint">Sprint</span>}</small>
            <b>{q.name}</b><span>{q.place} · {fmtDay(q.race.date).replace(/ \d{4}$/, "")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── la pagina ────────────────────────────────────────────────────────────────────────────────────────────────────────
const TOUR = [
  ["#s4-replay", "Controlla il replay", "Avvia, metti in pausa, trascina la linea del tempo o cambia velocità. I pallini sono i momenti chiave della direzione gara; Bandiere mostra i periodi di gialla, VSC, Safety Car e rossa. Comanda anche il replay del telefono."],
  ["#s4-layouts", "Scegli la disposizione", "Classica, Mappa grande o Telemetria: scegli quella che sfrutta meglio lo schermo per la sessione."],
  ["[data-pc-panel] .hd", "Organizza i riquadri", "Passa sul titolo di un riquadro e trascina la maniglia per spostarlo. L'ordine arriva anche al telefono. Con Riquadri li accendi e li spegni."],
  ["[data-pc-tower] .thead", "Riordina le colonne della classifica", "Trascina le intestazioni per spostare le colonne (sullo schermo touch tieni premuto prima). L'ordine resta su questo PC."],
  ["#s4-density", "Prova la modalità compatta", "Con la densità compatta entrano più dati sullo schermo."],
];
export default function DirettaPc({ race, races = [], live, st, standings, panels, prefs, chat, name, replay = { playing: false, speed: 10 }, onPanels = () => {}, onTel = () => {}, onReplay = () => {} }) {
  useKeepAwake(true);
  const [page, setPage] = useState("live");
  const [layout, setLayout] = useState(() => (LAYOUTS.some(l => l[0] === local.get("bt-pc-layout")) ? local.get("bt-pc-layout") : "classica"));
  const [compact, setCompact] = useState(() => local.get("bt-pc-compact") === true);
  const [edit, setEdit] = useState(false);
  const [big, setBig] = useState(null);
  const [tour, setTour] = useState(null);
  const bigClose = useRef(null);
  useEffect(() => { if (big && bigClose.current) bigClose.current.focus(); }, [big]);
  useEffect(() => { if (big && !panels.includes(big)) setBig(null); }, [big, panels]);
  useEffect(() => {
    if (local.get("bt-pc-tour")) return undefined;
    const tm = setTimeout(() => setTour(0), 900);
    return () => clearTimeout(tm);
  }, []);
  const isReplay = isOf1Live(live) && !live.ongoing && !!live.sim && isFinite(live.sim.duration);
  const colH = useColH(compact, isReplay && page === "live");
  const track = live ? live.track : race ? trackOf(race.circuitId) : null;
  const cars = st ? st.cars : [];
  const selId = prefs && prefs.tel && cars.some(c => c.id === prefs.tel) ? prefs.tel : (cars.find(c => !c.dnf) || {}).id || null;
  const selCar = cars.find(c => c.id === selId) || null;
  const tel = useLapTel(live, selCar);
  const sample = tel && tel.d ? telAt(tel.d, lapFrac(selCar, track)) : null;
  // B&T Trophies come prima: provvisori in diretta, nel replay solo a sessione finita (prima svelerebbero il risultato)
  const sessionDone = !!st && !!live && !live.ongoing && !!live.sim && live.sim.t >= live.sim.duration - 1;
  const trophyKey = panels.includes("trophies") && live && live.raw && (live.ongoing || sessionDone) ? `${live.sessionKey}:${live.type}:${sessionDone ? "fine" : Math.floor(((st && st.t) || 0) / 60)}` : null;
  const trophies = useMemo(() => { try { return trophyKey ? computeGpTrophies(live.raw, { type: live.type }) : null; } catch (e) { return null; } }, [trophyKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nop = () => {};
  const pickLayout = l => { setLayout(l); local.set("bt-pc-layout", l); };
  const flipCompact = () => setCompact(v => { local.set("bt-pc-compact", !v); return !v; });
  const closeTour = () => { setTour(null); local.set("bt-pc-tour", true); };
  // Space = avvia/ferma il replay (non mentre si scrive o su un pulsante)
  useEffect(() => {
    if (!isReplay || page !== "live") return undefined;
    const k = e => { if (e.code === "Space" && !/^(BUTTON|INPUT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName)) { e.preventDefault(); onReplay({ playing: !replay.playing }); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [isReplay, page, replay.playing]);   // eslint-disable-line react-hooks/exhaustive-deps

  // contenuto di ogni riquadro
  const body = (id, large) => {
    if (id === "classifica") return <Tower st={st} standings={standings} sel={selId} onSel={onTel} compact={compact} big={large} />;
    if (id === "mappa") return track ? <div className="mapbox" data-ss-map=""><LiveMap track={track} st={st} big svgStyle={{ width: "100%", height: "100%" }} /></div> : <Empty>Mappa non disponibile</Empty>;
    if (id === "direzione") {
      const ms = st && st.messages ? st.messages.slice(-(large ? 20 : 8)).reverse() : [];
      if (!ms.length) return <Empty title="Nessun messaggio">In attesa dei messaggi della direzione gara…</Empty>;
      const tone = m => { const t = String(m.text).toUpperCase(), f = String(m.flag || "").toUpperCase(); return f === "RED" || /RED FLAG/.test(t) ? "p" : /VIRTUAL SAFETY CAR/.test(t) ? "v" : /SAFETY CAR|YELLOW/.test(t) || /YELLOW/.test(f) ? "y" : /GREEN|CLEAR/.test(f) || /GREEN|CLEAR/.test(t) ? "g" : "i"; };
      return <div className="feed" data-pc-feed="">{ms.map((m, j) => <div key={m.t + ":" + j} className={"msg " + tone(m) + (j === 0 ? " new" : "")}><span className="num">{m.lap ? "G" + m.lap : String(m.time || "").slice(0, 5)}</span><span>{m.text}</span></div>)}</div>;
    }
    if (id === "telemetria") {
      if (!selCar) return <Empty>Nessun pilota in pista.</Empty>;
      if (!tel) return <Empty>{isOf1Live(live) ? "Carico la telemetria del giro…" : "Telemetria non disponibile."}</Empty>;
      if (!tel.d) return <Empty title="Telemetria non disponibile">OpenF1 non ha i dati di questo giro.</Empty>;
      return <Gauge s={sample} color={teamColor(selCar.id) || selCar.color} />;
    }
    if (id === "pilota") {
      if (!selCar) return <Empty>Nessun pilota in pista.</Empty>;
      const d = driverById(selCar.id), col = teamColor(selCar.id) || selCar.color, raceT = st && isRaceType(st.type);
      const k = cars.indexOf(selCar), ahead = k > 0 ? cars[k - 1] : null, behind = cars.slice(k + 1).find(c => !c.dnf) || null;
      const neutral = st && ["sc", "vsc", "red"].includes(st.flag);
      const left = st && st.totalLaps ? st.totalLaps - (st.lap || 0) : 99;
      const duel = (o, isAhead) => {
        if (!o) return <><span>{isAhead ? "Davanti" : "Dietro"}</span><b>{isAhead ? "In testa" : "Nessuno"}</b></>;
        const g = isAhead ? selCar.interval : o.interval;
        const who = <span>{isAhead ? "Davanti" : "Dietro"} <b style={{ display: "inline", color: teamColor(o.id) || o.color }}>{o.code}</b></span>;
        if (g == null || !isFinite(g)) return <>{who}<b className="num">–</b></>;
        if (neutral) return <>{who}<b className="num">{it(Math.min(g, 99))} s</b><em>Neutralizzata</em></>;
        const a = lastT(o), me = lastT(selCar), dd = a != null && me != null ? (isAhead ? a - me : me - a) : null;
        const laps = dd != null && dd > 0.02 && g < 60 ? Math.ceil(g / dd) : 0;
        const txt = isAhead ? (laps && laps <= left ? <em className="gain">lo prendi in ~{laps} {laps === 1 ? "giro" : "giri"}</em> : <em className="loss">si allontana</em>)
          : (laps && laps <= left ? <em className="loss">ti prende in ~{laps} {laps === 1 ? "giro" : "giri"}</em> : <em className="gain">resti davanti</em>);
        return <>{who}<b className="num">{it(Math.min(g, 99))} s</b>{dd == null ? <em>passo in arrivo</em> : txt}</>;
      };
      // velocità nel giro fino a dove è adesso (car_data vero), acceleratore e freno sotto
      const D = tel && tel.d, n = D ? D.dist.length : 0, end = D ? D.dist[n - 1] || 1 : 1, upto = sample ? sample.i : 0;
      const X = j => (300 * D.dist[j] / end).toFixed(1);
      const path = f => (D && upto > 1 ? "M" + D.dist.slice(0, upto + 1).map((_, j) => X(j) + " " + f(j).toFixed(1)).join("L") : "");
      return (
        <div data-pc-focus={selCar.id} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div className="fh"><div className="bar" style={{ background: col }} /><div><b>{selCar.code}</b><small>{d ? `${d.full} · ${d.team}` : ""}</small></div><div className="p">{selCar.dnf ? "RIT" : "P" + selCar.pos}</div></div>
          {D ? <svg className="trace" viewBox="0 0 300 84" preserveAspectRatio="none" role="img" aria-label={`Velocità nel giro ${tel.lapNo}`}>
            <path d={path(j => 80 - (D.speed[j] || 0) / 360 * 70)} fill="none" stroke="#fff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
            <path d={path(j => 83 - (D.throttle[j] || 0) / 100 * 9)} fill="none" stroke="var(--green)" strokeWidth="1" opacity=".7" vectorEffect="non-scaling-stroke" />
            <path d={path(j => 83 - (D.brake[j] ? 9 : 0))} fill="none" stroke="var(--red)" strokeWidth="1" opacity=".8" vectorEffect="non-scaling-stroke" />
          </svg> : <div className="trace" style={{ display: "grid", placeItems: "center", fontSize: 12, color: "var(--faint)" }}>{tel ? "Telemetria del giro non disponibile" : "Carico la telemetria…"}</div>}
          {raceT ? <div className="duel"><div data-pc-duel="davanti">{duel(ahead, true)}</div><div data-pc-duel="dietro">{duel(behind, false)}</div></div>
            : <div className="duel"><div><span>Miglior giro</span><b className="num">{fmtLap(selCar.best && selCar.best.time)}</b></div><div><span>Ultimo giro</span><b className="num">{fmtLap(lastT(selCar))}</b></div></div>}
        </div>
      );
    }
    if (id === "gomme") {
      if (!st || !cars.length) return <Empty>Le strategie arrivano con la sessione.</Empty>;
      if (!isOf1Live(live) || !live.sim.stints) return <FitBox><SsWidget id="gomme" h={4} st={st} live={live} race={race} standings={standings} prefs={prefs} setPrefs={nop} onPicker={nop} vote={{}} onVote={nop} chat={chat} blocked={[]} /></FitBox>;
      const top = cars.filter(c => !c.dnf).slice(0, large ? 20 : 10), lapsN = Math.max(1, st.totalLaps || Math.max(...cars.map(c => c.lap || 1)));
      const x = l => 44 + Math.min(l, lapsN) / lapsN * 310, rowH = 144 / Math.max(top.length, 1);
      return (
        <svg className="stratsvg" viewBox={`0 0 360 150`} preserveAspectRatio="none" role="img" aria-label="Strategie gomme dei primi in classifica" data-pc-strat="">
          {top.map((c, r) => { const y = 4 + r * rowH, ss = live.sim.stints(c.id); return (
            <g key={c.id}><text x="0" y={y + rowH * .6} fontSize="9" fontWeight="700" fill={teamColor(c.id) || c.color}>{c.code}</text>
              <rect x={x(0)} y={y + rowH * .3} width={x(lapsN) - x(0)} height="2" fill="var(--faint)" opacity=".35" />
              {ss.map((s, j) => { const a = (s.from || 1) - 1, e = s.to != null ? s.to : c.lap || a + 1; return e > a ? <rect key={j} x={x(a)} y={y + 1} width={Math.max(1, x(e) - x(a) - 1.5)} height={Math.max(4, rowH - 4)} rx="2" fill={tyreUi(s.c)[0]} opacity={s.to == null ? 1 : .8}><title>{`${c.code}: ${tyreUi(s.c)[1]} dal giro ${s.from}${s.to ? " al " + s.to : ""}`}</title></rect> : null; })}
            </g>
          ); })}
          {st.lap && <line x1={x(st.lap)} y1="0" x2={x(st.lap)} y2="148" stroke="#fff" strokeWidth="1" opacity=".5" />}
        </svg>
      );
    }
    if (id === "radio") return <RadioPc live={live} st={st} large={large} />;
    if (id === "trophies") {
      const all = trophies && Array.isArray(trophies.all) ? trophies.all.slice(0, large ? 16 : 8) : [];
      if (!all.length) return <Empty>{live && live.ongoing ? "I trofei della sessione arrivano coi primi giri." : "I B&T Trophies compaiono durante la sessione in diretta o a fine replay."}</Empty>;
      return <div className="lst">{all.map(t => <div key={t.id} className="trow" data-pc-trophy={t.id} style={{ display: "flex" }}><b style={{ flex: "none" }}>{t.name}</b><span style={{ flex: 1, minWidth: 0, color: "var(--mut)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.stat}</span><b style={{ flex: "none", color: "#F2C766" }}>{t.who}</b></div>)}</div>;
    }
    if (id === "chat" && !(chat && Array.isArray(chat.messages) && chat.messages.length)) return <Empty title="Chat dei tifosi">Ancora nessun messaggio nella chat generale.</Empty>;
    return <FitBox><SsWidget id={id} h={large ? 4 : 3} st={st} live={live} race={race} standings={standings} prefs={prefs} setPrefs={nop} onPicker={nop} vote={{}} onVote={nop} chat={chat} blocked={[]} /></FitBox>;
  };
  const meta = id => {
    if (id === "classifica") return st ? <span>{isRaceType(st.type) ? "Trascina le intestazioni" : sessionName(st.type)}</span> : <span>Nessuna sessione: il mondiale</span>;
    if ((id === "telemetria" || id === "pilota") && selCar) return <><span className="chip" style={{ color: teamColor(selCar.id) || selCar.color }}>{selCar.code}</span>{tel && tel.d ? <span>{tel.prev ? `giro ${tel.lapNo} (precedente)` : `giro ${tel.lapNo}`}</span> : null}</>;
    if (id === "direzione") return <span>Ultimi messaggi</span>;
    if (id === "gomme") return <span>Primi 10</span>;
    if (id === "radio") return <span>Audio veri</span>;
    if (id === "mappa") return <span>{track && track.name ? track.name : "Tracciato"}</span>;
    return null;
  };

  // trascinamento dei riquadri dalla maniglia: lasciato su un altro riquadro va prima o dopo di lui, nell'ordine del telefono
  const dragId = useRef(null);
  const [hint, setHint] = useState(null);   // { id, after } oppure { col }
  const cols = splitCols(panels, layout, colH);
  const dropOn = (e, colIdx) => {
    e.preventDefault();
    const id = dragId.current;
    dragId.current = null; setHint(null);
    if (!id) return;
    const w = e.target.closest && e.target.closest("[data-pc-panel]");
    const flat = cols.flat();
    let before = null;
    if (w && w.getAttribute("data-pc-panel") !== id) {
      const tid = w.getAttribute("data-pc-panel"), r = w.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
      before = after ? (flat[flat.indexOf(tid) + 1] || null) : tid;
    } else if (!w) before = cols.slice(colIdx + 1).flat()[0] || null;   // spazio vuoto della colonna: in fondo a lei
    else return;
    const list = flat.slice(), res = PairLogic.placePanel(list, id, before === id ? null : before);
    if (res.join() !== panels.join()) onPanels(res);
  };
  const widget = (id, k) => {
    const [f, minH] = FLEX[id] || FLEX_ALTRI;
    const h = hint && hint.id === id ? (hint.after ? " ins-after" : " ins-before") : "";
    return (
      <article key={id} className={"w" + h} data-pc-panel={id} data-pc-order={panels.indexOf(id)} style={{ flex: `${f} 1 0`, minHeight: minH }}
        onDragOver={e => { if (!dragId.current) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); if (id !== dragId.current) setHint({ id, after: e.clientY > r.top + r.height / 2 }); }}>
        <div className="hd">
          <button type="button" className="grip" draggable="true" aria-label={`Sposta il riquadro ${TITLE[id]}`} title="Trascina per spostare"
            onDragStart={e => { dragId.current = id; try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); e.dataTransfer.setDragImage(e.currentTarget.closest("article"), 20, 20); } catch (x) { /* niente */ } }}
            onDragEnd={() => { dragId.current = null; setHint(null); }}>
            <svg width="8" height="12" viewBox="0 0 8 12" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.2" /><circle cx="6" cy="2" r="1.2" /><circle cx="2" cy="6" r="1.2" /><circle cx="6" cy="6" r="1.2" /><circle cx="2" cy="10" r="1.2" /><circle cx="6" cy="10" r="1.2" /></svg>
          </button>
          <Ic id={id} /><h2>{TITLE[id] || id}</h2><div className="meta">{meta(id)}</div>
          {!edit && <button type="button" className="open" data-pc-open="" aria-label={`Ingrandisci ${TITLE[id] || id}`} title="Ingrandisci" onClick={() => setBig(id)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M8.5 1.5h4v4M12.5 1.5l-4.5 4.5M5.5 12.5h-4v-4M1.5 12.5l4.5-4.5" /></svg>
          </button>}
        </div>
        <div className="bd">{body(id, false)}</div>
        {edit && (
          <div className="editw">
            <button type="button" className="btn" data-pc-shift="prima" aria-label={`${TITLE[id]}: prima`} disabled={k === 0} onClick={() => onPanels(PairLogic.movePanel(panels, id, -1))}>← Prima</button>
            <button type="button" className="btn" data-pc-shift="dopo" aria-label={`${TITLE[id]}: dopo`} disabled={k === panels.length - 1} onClick={() => onPanels(PairLogic.movePanel(panels, id, 1))}>Dopo →</button>
            <button type="button" className="btn" data-pc-remove="" aria-label={`Togli ${TITLE[id]}`} onClick={() => onPanels(PairLogic.togglePanel(panels, id))}>Togli</button>
          </div>
        )}
      </article>
    );
  };
  const [flagCls, flagTxt] = flagOf(st);
  const sess = race ? race.name + (st ? " · " + sessionName(st.type) : "") : "Nessuna sessione";
  const sub = [race ? race.circuit : null, !st ? "nessuna sessione in corso" : live && live.ongoing ? "in diretta" : isReplay ? "replay" : null].filter(Boolean).join(" · ");
  const steps = TOUR.filter(s => !(s[0] === "#s4-replay" && !isReplay) && !(s[0].includes("data-pc-tower") && !panels.includes("classifica")) && !(s[0].includes("data-pc-panel") && !panels.length));
  return (
    <div className={"s4" + (compact ? " cmp" : "") + (tour != null && steps[tour] && steps[tour][0].includes("data-pc-panel") ? " grips" : "")} data-pc-ui="" data-pc-dash="" data-pc-layout={layout} data-pc-page={page}>
      <style>{PC_CSS}</style>
      <header className="top" data-pc-head="">
        <div className="logo" aria-hidden="true">BT</div><span className="brand">Sector 4</span>
        <nav className="nav" aria-label="Finestre">{[["live", "Diretta"], ["ana", "Analisi"], ["cal", "Calendario"]].map(([k, l]) => <button key={k} type="button" data-pc-nav={k} aria-pressed={page === k ? "true" : "false"} onClick={() => setPage(k)}>{l}</button>)}</nav>
        <div className="sess"><b>{sess}</b><span>{sub}</span></div>
        {page === "live" && st && <div className="lap">{isRaceType(st.type) ? <>Giro <span className="num">{st.lap || 1}</span><span className="num">/{st.totalLaps || "–"}</span></> : <span className="num">{st.clockText || ""}</span>}</div>}
        {page === "live" && <div className={"flag " + flagCls} data-pc-flag={flagCls}><i /><span>{flagTxt}</span></div>}
        <div className="sp" />
        {page === "live" && <>
          <div className="seg" id="s4-layouts" role="group" aria-label="Disposizione">{LAYOUTS.map(([k, l]) => (
            <button key={k} type="button" data-pc-layout-btn={k} aria-pressed={layout === k ? "true" : "false"} title={l} onClick={() => pickLayout(k)}>
              <svg viewBox="0 0 16 12" aria-hidden="true">{k === "classica" ? <><rect x=".5" y=".5" width="6" height="11" rx="1" fill="none" stroke="currentColor" /><rect x="7.5" y=".5" width="4" height="11" rx="1" fill="none" stroke="currentColor" /><rect x="12.5" y=".5" width="3" height="11" rx="1" fill="none" stroke="currentColor" /></>
                : k === "mappa" ? <><rect x=".5" y=".5" width="4" height="11" rx="1" fill="none" stroke="currentColor" /><rect x="5.5" y=".5" width="7" height="11" rx="1" fill="currentColor" opacity=".35" stroke="currentColor" /><rect x="13.5" y=".5" width="2" height="11" rx="1" fill="none" stroke="currentColor" /></>
                : <><rect x=".5" y=".5" width="5" height="11" rx="1" fill="none" stroke="currentColor" /><rect x="6.5" y=".5" width="5" height="11" rx="1" fill="currentColor" opacity=".35" stroke="currentColor" /><rect x="12.5" y=".5" width="3" height="11" rx="1" fill="none" stroke="currentColor" /></>}</svg><span className="wsm">{l}</span>
            </button>))}</div>
          <button type="button" className="btn" data-pc-edit="" aria-pressed={edit ? "true" : "false"} onClick={() => setEdit(e => !e)}>{edit ? "Fatto" : "Riquadri"}</button>
          <div className="ctl" id="s4-density"><span className="wxh">Compatta</span><button type="button" className="sw" role="switch" aria-checked={compact ? "true" : "false"} aria-label="Modalità compatta" data-pc-compact="" onClick={flipCompact} /></div>
          <button type="button" className="icb" aria-label="Rivedi il giro guidato" title="Giro guidato" data-pc-help="" onClick={() => setTour(0)}><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="7" cy="7" r="6" /><path d="M5.3 5.2a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.1M7 10.2v.1" strokeLinecap="round" /></svg></button>
        </>}
        <div className="pair" data-pc-pair="" title={name ? `Telefono di ${name}` : undefined}><i />Telefono collegato<span className="wnm">{name ? ` (${name})` : ""}</span></div>
      </header>

      <main className="page">
        {page === "live" && (panels.length ? (
          <section className={"live l-" + layout} data-pc-live="" aria-label="Diretta">
            {cols.map((c, ci) => (
              <div key={ci} className={"col" + (hint && hint.col === ci ? " drop" : "")} data-pc-col={ci}
                onDragOver={e => { if (!dragId.current) return; e.preventDefault(); if (!e.target.closest("[data-pc-panel]")) setHint({ col: ci }); }}
                onDrop={e => dropOn(e, ci)}>
                {c.map(id => widget(id, panels.indexOf(id)))}
              </div>
            ))}
          </section>
        ) : <div className="empty" data-pc-empty="" style={{ height: "100%" }}><b>Nessun riquadro acceso</b>Sceglili dal telefono o con Riquadri qui sopra.</div>)}
        {page === "ana" && <AnalisiPc />}
        {page === "cal" && <CalendarioPc races={races} />}
        {edit && page === "live" && (
          <div className="editbar" data-pc-editbar="">
            <div className="row2"><span className="lbl">Riquadri ({panels.length}):</span>
              {PairLogic.PANELS.map(id => <button key={id} type="button" className="btn" data-pc-chip={id} aria-pressed={panels.includes(id) ? "true" : "false"} onClick={() => onPanels(PairLogic.togglePanel(panels, id))}>{TITLE[id] || id}</button>)}</div>
            {cars.length > 0 && <div className="row2"><span className="lbl">Pilota in primo piano:</span>
              {cars.map(c => <button key={c.id} type="button" className="btn" data-pc-tel={c.id} aria-pressed={selId === c.id ? "true" : "false"} onClick={() => onTel(c.id)}><span aria-hidden="true" style={{ width: 3, height: 12, borderRadius: 2, background: teamColor(c.id) || c.color }} />{c.code}</button>)}</div>}
            <p>Prima e Dopo sui riquadri li spostano. Quello che cambi qui lo vede anche il telefono, e viceversa.</p>
          </div>
        )}
      </main>

      {page === "live" && isReplay ? <ReplayBar live={live} replay={replay} onReplay={onReplay} /> : <div />}
      <footer><span>Dati: OpenF1, Jolpica F1, mappe Mapbox. Il telefono collegato comanda insieme al PC.</span><span>B&amp;T è un'app non ufficiale e non è associata alle società di Formula 1.</span></footer>

      {big && (
        <div className="bigv" data-pc-big={big} role="dialog" aria-modal="true" aria-label={TITLE[big] || big} onKeyDown={e => { if (e.key === "Escape") setBig(null); }} onClick={e => { if (e.target === e.currentTarget) setBig(null); }}>
          <button ref={bigClose} type="button" className="btn" data-pc-big-close="" style={{ alignSelf: "flex-end", background: "var(--panel)" }} onClick={() => setBig(null)}>Chiudi</button>
          <article className="w"><div className="hd"><Ic id={big} /><h2>{TITLE[big] || big}</h2><div className="meta">{meta(big)}</div></div><div className="bd">{body(big, true)}</div></article>
        </div>
      )}
      {tour != null && steps[tour] && <Tour steps={steps} i={tour} onGo={setTour} onClose={closeTour} />}
    </div>
  );
}

// Team radio veri (audio di OpenF1), dal più recente: un tocco ascolta, un altro ferma.
function RadioPc({ live, st, large }) {
  const [bus, setBus] = useState(RadioBus.state());
  useEffect(() => RadioBus.subscribe(setBus), []);
  const rs = of1RadiosAt(live, st).slice(0, large ? 14 : 5);
  if (!isOf1Live(live) || !live.sim.radios().length) return <Empty title="Nessuna radio">Questa sessione non ha team radio.</Empty>;
  if (!rs.length) return <Empty title="Nessuna radio">Ancora nessuna radio a questo punto della sessione.</Empty>;
  return (
    <div data-pc-radio="">
      {rs.map(r => {
        const d = driverById(r.id), on = bus.url === r.url ? bus.st : "idle", nm = d ? d.full : r.code;
        return (
          <div key={r.url} className="ra">
            <button type="button" className="play" data-radio-play={on} aria-label={(on === "playing" ? "Pausa: " : "Ascolta la radio di ") + nm + (r.lap ? ", giro " + r.lap : "")} onClick={() => RadioBus.toggle(r.url)}>
              {on === "playing" ? <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><rect x="1.5" y="1" width="2.5" height="8" fill="currentColor" /><rect x="6" y="1" width="2.5" height="8" fill="currentColor" /></svg>
                : <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z" fill="currentColor" /></svg>}
            </button>
            <div><b style={{ color: teamColor(r.id) || "#fff" }}>{r.code}</b> <span className="num" style={{ color: "var(--faint)", fontSize: 11 }}>{r.lap ? "G" + r.lap : ""}</span><span style={{ color: "var(--mut)" }}> · {on === "loading" ? "carico…" : on === "playing" ? "in ascolto" : nm}</span></div>
          </div>
        );
      })}
    </div>
  );
}

// Giro guidato (come nel design): riquadro evidenziato e spiegazione accanto.
function Tour({ steps, i, onGo, onClose }) {
  const [r, setR] = useState(null);
  const next = useRef(null);
  useEffect(() => {
    const place = () => { const el = document.querySelector(steps[i][0]); setR(el ? el.getBoundingClientRect() : null); };
    place();
    const a = setTimeout(place, 300), b = setTimeout(place, 900);
    window.addEventListener("resize", place);
    if (next.current) next.current.focus();
    return () => { clearTimeout(a); clearTimeout(b); window.removeEventListener("resize", place); };
  }, [i, steps]);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const [sel, h, p] = steps[i], pad = 6, tw = 340, th = 180, W = window.innerWidth, H = window.innerHeight;
  let top = r ? r.bottom + 14 : H / 2 - th / 2;
  if (r && top + th > H - 8) top = r.top - th - 14;
  const left = r ? Math.min(W - tw - 12, Math.max(12, r.left + r.width / 2 - tw / 2)) : W / 2 - tw / 2;
  return (
    <div className="tour" data-pc-tour={i}>
      {r && <div className="spot" style={{ left: 0, top: 0, width: r.width + pad * 2, height: r.height + pad * 2, transform: `translate(${r.left - pad}px, ${r.top - pad}px)` }} />}
      <div className="tip" role="dialog" aria-modal="true" aria-labelledby="s4-tip-h" style={{ top: Math.max(8, top), left }} data-pc-tour-step={sel}>
        <button type="button" className="x" aria-label="Chiudi il giro guidato" onClick={onClose}>✕</button>
        <h3 id="s4-tip-h">{h}</h3><p>{p}</p>
        <div className="nav2"><span className="cnt">{i + 1}/{steps.length}</span>
          <button type="button" className="btn" disabled={i === 0} onClick={() => onGo(i - 1)}>Indietro</button>
          <button ref={next} type="button" className="btn pri" data-pc-tour-next="" onClick={() => (i < steps.length - 1 ? onGo(i + 1) : onClose())}>{i === steps.length - 1 ? "Fine" : "Avanti"}</button>
        </div>
      </div>
    </div>
  );
}
