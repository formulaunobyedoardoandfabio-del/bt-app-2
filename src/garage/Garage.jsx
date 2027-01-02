// Garage (strumenti: setup, strategia, degrado gomme, compagni, bluff, Silly Season): spostato da App.jsx il 30/11
// per alleggerire l'avvio. Si carica con React.lazy (pezzo "garage"), e App.jsx lo scarica da solo poco dopo l'avvio,
// così il tab si apre subito. Quello che usa da App.jsx arriva dagli export in fondo ad App.jsx.
import React, { useEffect, useRef, useState } from "react";
import { local } from "../services/firebase";
import { fx } from "../services/fx";
import BtLogic from "../logic/bt-logic";
import BtWk from "../logic/bt-weekend";
import * as PreGara from "../logic/pregara";
import LiveSim from "../logic/live-sim";
import { sillyNews } from "../data/silly-2027";
import CIRCUIT_INFO from "../data/circuit-info.json";
import Allenamento from "./Allenamento";
import GarageLente, { LENS_CSS, Swatch, useHold } from "./GarageLente";
import { AeroCalc, BtWeekend, C, CIRCUIT_IDS, ClashTool, DRIVERS, F_BODY, F_HEAD, GameHeader, GhostLap, GuideTool, Headshot, Icon, LED_RED, OF1_SRC, PitStopGame, SILLY_SEATS, TEAMS, TIMING, TracksideScreen, alpha, driverById, driverCode, fmtDMY, fmtLapMs, fmtRome, fmtSec, ghostForNow, ghostInfo, ghostSessions, isDemoLive, isOf1Live, isRaceType, nowMs, raceStartMs, shortCircuit, sillyName, teamById, useBack, withBtData } from "../App";

const SetupScanner = withBtData(SetupScannerNow);
const StrategyPredictor = withBtData(StrategyPredictorNow);
const TyreDegTool = withBtData(TyreDegToolNow);
const TeammatesTool = withBtData(TeammatesToolNow);
function SillySeason({ preds, onPredict, official, onBack }) {
  const [tab, setTab] = useState("sedili");
  const [openSeat, setOpenSeat] = useState(null);
  useBack(!!openSeat, () => setOpenSeat(null));
  const [draft, setDraft] = useState({});
  const current = Object.fromEntries(SILLY_SEATS.map(s => [s.id, s.id]));
  const mine = BtLogic.sillyMine({ official, current, mine: preds }), closed = SILLY_SEATS.every(s => s.confirmed || official[s.id]);
  const nameOf = o => o.name || sillyName(o.driver);
  const chip = (on, label, attrs, onClick) => <button key={label} className="press" {...attrs} aria-pressed={on ? "true" : "false"} onClick={onClick} style={{ padding: "6px 9px", borderRadius: 9, background: on ? alpha(C.accentInk, .2) : "rgba(255,255,255,.05)", border: `1px solid ${on ? C.accentInk : C.border}`, fontFamily: F_BODY, fontWeight: 700, fontSize: 11, color: on ? C.text : C.muted }}>{label}</button>;
  const seatRow = (s, i) => {
    const d = driverById(s.id) || {}, off = official[s.id], pred = preds[s.id], open = !s.confirmed && !off;
    const pts = off && pred ? BtLogic.sillyPoints({ pred, official: off, current: s.id }) : null;
    return (
      <div key={s.id} data-seat={s.id} data-seat-open={open ? "true" : "false"} style={{ padding: "10px 0", borderTop: `1px solid ${C.divider}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 4, height: 30, borderRadius: 2, background: d.color || C.dim }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 13.5, color: C.text }}>{d.full || s.id}</div>
            <div style={{ fontFamily: F_BODY, fontSize: 11, color: C.muted }}>{off ? "Sedile 2027 deciso" : s.contract}</div>
          </div>
          <span style={{ padding: "3px 7px", borderRadius: 6, background: open ? "rgba(231,179,76,.16)" : "rgba(62,214,107,.14)", fontFamily: F_HEAD, fontWeight: 900, fontSize: 9.5, letterSpacing: .4, color: open ? C.gold : "#3ED66B", whiteSpace: "nowrap" }}>{off ? "UFFICIALE" : s.confirmed ? "UFFICIALE 2027" : "MERCATO APERTO"}</span>
        </div>
        {off && <p style={{ margin: "6px 0 0 12px", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.4 }}>{off.note || `Comunicato del ${fmtDMY(off.at)}.`} Nel 2027 c'è <b style={{ color: C.text }}>{nameOf(off)}</b>.{pts ? <> La tua previsione: <b style={{ color: pts.points ? C.gold : C.text }}>+{pts.points} punti</b>{pts.right ? ` (pilota giusto +10${pts.bonus ? `, detto ${pts.days} giorni prima +${pts.bonus}` : ""}${pts.renewRight ? ", rinnovo giusto +5" : ""})` : pts.renewRight ? " (rinnovo giusto +5)" : ""}.</> : null}</p>}
        {!off && pred && <p style={{ margin: "6px 0 0 12px", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.4 }}>La tua previsione: <b style={{ color: C.text }}>{sillyName(pred.pick)}</b> · {pred.renew === "rinnova" ? "Rinnova" : "Cambia scuderia"} · pubblicata il {fmtDMY(pred.at)}.</p>}
        {open && !pred && openSeat !== s.id && <button className="press" data-silly-open="" onClick={() => { setOpenSeat(s.id); setDraft({}); }} style={{ margin: "8px 0 0 12px", padding: "7px 12px", borderRadius: 10, background: C.accent, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: "#fff" }}>PREVEDI IL 2027</button>}
        {open && !pred && openSeat === s.id && (
          <div data-silly-form="" style={{ margin: "8px 0 0 12px", padding: 10, borderRadius: 12, background: "rgba(255,255,255,.04)", border: `1px solid ${C.border}` }}>
            <div style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 11.5, color: C.text, marginBottom: 6 }}>Chi guiderà questo sedile nel 2027?</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>{[...SILLY_SEATS.map(x => x.id), "altro"].map(id => chip(draft.pick === id, id === "altro" ? "Un altro" : driverCode(driverById(id)), { "data-silly-pick": id }, () => setDraft(x => ({ ...x, pick: id }))))}</div>
            <div style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 11.5, color: C.text, marginBottom: 6 }}>{d.name || s.id}: rinnova o cambia scuderia?</div>
            <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>{[["rinnova", "Rinnova"], ["cambia", "Cambia scuderia"]].map(([k, l]) => chip(draft.renew === k, l, { "data-silly-renew": k }, () => setDraft(x => ({ ...x, renew: k }))))}</div>
            <button className="press" data-silly-publish="" disabled={!(draft.pick && draft.renew)} onClick={() => { if (!(draft.pick && draft.renew)) return; onPredict(s.id, { pick: draft.pick, renew: draft.renew, at: nowMs() }); setOpenSeat(null); }} style={{ width: "100%", padding: "10px 0", borderRadius: 11, background: draft.pick && draft.renew ? C.accent : alpha(C.accent, .3), fontFamily: F_HEAD, fontWeight: 800, fontSize: 12.5, color: "#fff" }}>PUBBLICA LA PREVISIONE</button>
          </div>
        )}
      </div>
    );
  };
  return (
    <div className="scrollcol" style={{ height: "100%" }}>
      <GameHeader title="SILLY SEASON PREDICTOR" sub="Mercato piloti 2027: indovina chi guiderà dove. Prima lo dici, più punti fai quando arriva il comunicato." onBack={onBack} />
      <div style={{ display: "flex", gap: 6, padding: "0 16px 10px" }}>{[["sedili", "Sedili"], ["punti", "I tuoi punti"]].map(([k, l]) => <button key={k} className="press" data-silly-tab={k} aria-pressed={tab === k ? "true" : "false"} onClick={() => setTab(k)} style={{ flex: 1, padding: "9px 0", borderRadius: 11, background: tab === k ? C.accent : C.card, border: `1px solid ${tab === k ? C.accent : C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: tab === k ? "#fff" : C.muted }}>{l}</button>)}</div>
      {tab === "sedili" ? (
        <div style={{ padding: "0 16px 18px" }}>
          <p style={{ margin: "0 0 6px", fontFamily: F_BODY, fontSize: 11, color: C.dim, lineHeight: 1.4 }}>{closed ? "Mercato 2027 chiuso il 26/11/2026: tutti i 22 sedili sono decisi, non si fanno più previsioni. Fonti: RACER, RacingNews365, Grande Prêmio." : "Contratti aggiornati al 29/09/2026 (RacingNews365, Crash.net, The Race). I comunicati ufficiali li registra il Pannello Admin."}</p>
          {TEAMS.map(t => { const seats = SILLY_SEATS.map((s, i) => [s, i]).filter(([s]) => (driverById(s.id) || {}).teamId === t.id); return seats.length ? (
            <div key={t.id} style={{ marginTop: 8 }}>
              <div style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 10.5, letterSpacing: 1, color: t.color || C.gold }}>{t.name.toUpperCase()}</div>
              {seats.map(([s, i]) => seatRow(s, i))}
            </div>
          ) : null; })}
        </div>
      ) : (
        <div style={{ padding: "0 16px 18px" }}>
          <div data-silly-total={mine.total} style={{ padding: "14px 12px", borderRadius: 14, marginBottom: 8, background: C.card, border: `1px solid ${C.border}` }}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 26, color: C.text }}>{mine.total} {mine.total === 1 ? "punto" : "punti"}</div>
            <div style={{ fontFamily: F_BODY, fontSize: 12.5, color: C.muted }}>{mine.rows.length ? `${mine.rows.length} ${mine.rows.length === 1 ? "previsione pubblicata" : "previsioni pubblicate"}` : closed ? "Nessuna previsione pubblicata: il mercato 2027 è chiuso." : "Ancora nessuna previsione: pubblicane una dai Sedili."}</div>
          </div>
          {mine.rows.map(r => (
            <div key={r.id} data-silly-row={r.id} data-points={r.points} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 11, marginBottom: 5, background: C.card, border: `1px solid ${C.border}` }}>
              <span style={{ flex: 1, minWidth: 0, fontFamily: F_BODY, fontSize: 12.5, lineHeight: 1.4, color: C.muted }}>Sedile di {sillyName(r.id)}<br /><b style={{ color: C.text }}>{sillyName(preds[r.id].pick)}</b>, {preds[r.id].renew === "rinnova" ? "rinnova" : "cambia scuderia"}</span>
              <span style={{ flexShrink: 0, whiteSpace: "nowrap", fontFamily: F_HEAD, fontWeight: 900, fontSize: 14, color: r.points ? C.gold : C.muted }}>{official[r.id] ? `${r.points} pt` : "In attesa"}</span>
            </div>
          ))}
          <p style={{ margin: "8px 2px 0", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.45 }}>Come si fanno punti: 10 per il pilota giusto, più un bonus per quanto prima l'avevi detto (60 giorni o più +20, 30 +15, 14 +10, 7 +5); +5 se indovini se il pilota rinnova o cambia.</p>
        </div>
      )}
    </div>
  );
}

/* ── WEEKEND DI GARA: strumenti del Garage con i dati veri 2026 ─────── */
// Logica: app-preview/bt-weekend.js (BtWk, testata in rtest/weekend.test.js). Dati: app-preview/real-weekend.js
// (BtWeekend: prove libere di Sepang e Baku, qualifiche e gare 2026, da TracingInsights/FastF1).
const COMP_UI = { S: [LED_RED, "Morbide", "#fff"], M: ["#F2C230", "Medie", "#15120A"], H: ["#F4F2EF", "Dure", "#15120A"], I: ["#3ED66B", "Intermedie", "#0A0A0C"], W: ["#4C8DFF", "Da bagnato", "#fff"], "?": ["#86858C", "Sconosciute", "#fff"] };
const compUi = c => COMP_UI[c] || COMP_UI["?"];
const TEAM_SHORT = { mclaren: "MCL", redbull: "RBR", mercedes: "MER", ferrari: "FER", williams: "WIL", racingbulls: "RB", astonmartin: "AST", haas: "HAA", audi: "AUD", alpine: "ALP", cadillac: "CAD" };
const roundOfCircuit = cid => CIRCUIT_IDS.indexOf(cid) + 1;
const fmtDec = (v, d = 2) => Math.abs(v).toFixed(d).replace(".", ",");
const sgn = (v, d = 2) => (v >= 0 ? "+" : "−") + fmtDec(v, d);
const surnameOf = code => ghostInfo(code).name.split(" ").slice(-1)[0];
const driverOfCode = code => DRIVERS.find(d => driverCode(d) === code) || null;
const circuitShort = (races, cid) => { const r = races.find(x => x.circuitId === cid); return r ? shortCircuit(r) : cid; };
const raceNameOfCid = (races, cid) => { const r = races.find(x => x.circuitId === cid); return r ? r.name : cid; };
const WK_CARD = { margin: "0 16px 12px", padding: 12, borderRadius: 16, background: C.card, border: `1px solid ${C.border}` };
const WkLabel = ({ children, style }) => <div style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 10.5, letterSpacing: 1, color: C.gold, marginBottom: 6, ...style }}>{children}</div>;
const WkNote = ({ children }) => <p style={{ margin: "0 18px 18px", fontFamily: F_BODY, fontSize: 10.5, color: C.dim, lineHeight: 1.45 }}>{children}</p>;
const WkChip = ({ attrs, on, onClick, children, color }) => <button className="press" {...attrs} aria-pressed={on ? "true" : "false"} onClick={onClick} style={{ flex: "0 0 auto", display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 11px", borderRadius: 10, background: on ? (color || C.accent) : "rgba(255,255,255,.05)", border: `1px solid ${on ? (color || C.accent) : C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: "#fff", whiteSpace: "nowrap" }}>{children}</button>;
const CompDot = ({ c, size = 10 }) => <span aria-hidden="true" style={{ display: "inline-block", width: size, height: size, borderRadius: "50%", flexShrink: 0, background: compUi(c)[0], boxShadow: "0 0 0 1.5px rgba(0,0,0,.5)" }} />;

/* SCANNER DELL'ASSETTO: prove libere vere. Per ogni scuderia velocità di punta e velocità minima nelle curve medie e
   veloci (dal giro più veloce dei due piloti) contro la mediana del gruppo, e i programmi di lavoro (long run). */
const SETUP_LABEL = { scarico: ["ALA SCARICA", "#4C8DFF", "Ala più scarica della media: guadagna sui rettilinei e perde nelle curve medio-veloci."], carico: ["PIÙ CARICO", "#E7B34C", "Più carico aerodinamico: va forte in curva e paga qualcosa in rettilineo."], efficiente: ["EFFICIENTE", "#3ED66B", "Veloce sia in rettilineo sia in curva: una delle vetture più efficienti di questa sessione."], difficolta: ["IN DIFFICOLTÀ", "#FF5A5F", "Lenta sia in rettilineo sia in curva: sta ancora cercando l'assetto giusto."], medio: ["NELLA MEDIA", C.muted, "Assetto nella media del gruppo."] };
const runText = r => r.kind === "long" ? `Long run · ${r.laps} giri sulle ${compUi(r.c)[1]} · media ${fmtLapMs(r.avg)}` : `${r.n > 1 ? `Simulazioni di qualifica: ${r.n}, la migliore` : "Simulazione di qualifica"} · ${compUi(r.c)[1]} · ${fmtLapMs(r.best)}`;
function SetupScannerNow({ races, onBack }) {
  const P = BtWeekend.practice, weekends = Object.keys(P).sort((a, b) => roundOfCircuit(b) - roundOfCircuit(a));
  const [cid, setCid] = useState(weekends[0]);
  const sesList = Object.keys(P[cid]);
  const [ses0, setSes] = useState(sesList[sesList.length - 1]);
  const ses = P[cid][ses0] ? ses0 : sesList[sesList.length - 1], S = P[cid][ses];
  const prof = BtWk.profile(S);
  const [sel0, setSel] = useState(null);
  const sel = prof.teams.find(t => t.team === sel0) || prof.teams[0];
  const sesBest = Math.min(...prof.teams.map(t => t.best));
  const W = 340, H = 236, L = 34, R = 10, T = 12, B = 30;
  const xs = prof.teams.map(t => t.top), ys = prof.teams.map(t => t.corner);
  const x0 = Math.floor(Math.min(...xs) - 2), x1 = Math.ceil(Math.max(...xs) + 3), y0 = Math.floor(Math.min(...ys) - 1.5), y1 = Math.ceil(Math.max(...ys) + 1.5);
  const X = v => L + (v - x0) / (x1 - x0) * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = (a, b, n) => { const st = Math.max(1, Math.round((b - a) / n)), out = []; for (let v = Math.ceil(a / st) * st; v <= b; v += st) out.push(v); return out; };
  // Etichette delle scuderie accanto al punto, spostate se si sovrappongono.
  const boxes = prof.teams.map(t => [X(t.top) - 7, Y(t.corner) + 7, 14]), labels = prof.teams.map(t => {
    const px = X(t.top), py = Y(t.corner), wl = TEAM_SHORT[t.team].length * 6.2 + 2;
    const tries = [[px + 9, py + 3.5], [px + 9, py - 7], [px + 9, py + 14], [px - 9 - wl, py + 3.5], [px - 9 - wl, py - 7], [px - 9 - wl, py + 14]];
    const fits = ([x, y]) => x >= L && x + wl <= W - 2 && y - 9 >= T && y <= H - B && !boxes.some(b => x < b[0] + b[2] && x + wl > b[0] && y - 9 < b[1] && y > b[1] - (b[2] === 14 ? 14 : 9));
    const [x, y] = tries.find(fits) || tries[0]; boxes.push([x, y, wl]); return [x, y];
  });
  const lab = SETUP_LABEL[sel.label];
  const longs = prof.teams.filter(t => t.long).sort((a, b) => a.long.avg - b.long.avg);
  const row = (k, v) => <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0", borderTop: `1px solid ${C.divider}`, fontFamily: F_BODY, fontSize: 12.5, color: C.muted }}><span>{k}</span><b style={{ color: C.text, fontFamily: F_HEAD, whiteSpace: "nowrap" }}>{v}</b></div>;
  return (
    <div data-setup="" className="scrollcol" style={{ height: "100%" }}>
      <GameHeader title="SCANNER DELL'ASSETTO" sub="Prove libere vere: chi ha scaricato l'ala, chi cerca carico e chi ha già fatto la simulazione di gara." onBack={onBack} />
      <div style={WK_CARD}>
        <WkLabel>WEEKEND</WkLabel>
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>{weekends.map((w, i) => <WkChip key={w} attrs={{ "data-setup-weekend": w }} on={w === cid} onClick={() => { setCid(w); setSel(null); }}>{circuitShort(races, w)}{i === 0 ? " · ultimo" : ""}</WkChip>)}</div>
        <div style={{ display: "flex", gap: 6 }}>{sesList.map(k => <WkChip key={k} attrs={{ "data-setup-session": k }} on={k === ses} onClick={() => { setSes(k); setSel(null); }}>{k}</WkChip>)}</div>
      </div>
      <div style={{ ...WK_CARD, padding: "10px 8px 8px" }}>
        <div style={{ padding: "0 4px 4px", fontFamily: F_BODY, fontWeight: 700, fontSize: 10.5, letterSpacing: 1, color: C.dim }}>{raceNameOfCid(races, cid).toUpperCase()} · {(SES_NAME_IT[ses] || ses).toUpperCase()}</div>
        <div style={{ position: "relative" }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ display: "block", width: "100%" }} role="img" aria-label="Velocità di punta contro velocità in curva per scuderia">
            {ticks(x0, x1, 5).map(v => <g key={"x" + v}><line x1={X(v)} x2={X(v)} y1={T} y2={H - B} stroke="rgba(255,255,255,.06)" /><text x={X(v)} y={H - B + 12} textAnchor="middle" fill={C.dim} fontFamily={F_BODY} fontSize="8.5">{v}</text></g>)}
            {ticks(y0, y1, 4).map(v => <g key={"y" + v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="rgba(255,255,255,.06)" /><text x={L - 4} y={Y(v) + 3} textAnchor="end" fill={C.dim} fontFamily={F_BODY} fontSize="8.5">{v}</text></g>)}
            <line x1={X(prof.mTop)} x2={X(prof.mTop)} y1={T} y2={H - B} stroke="rgba(255,255,255,.28)" strokeDasharray="3 4" />
            <line x1={L} x2={W - R} y1={Y(prof.mCorner)} y2={Y(prof.mCorner)} stroke="rgba(255,255,255,.28)" strokeDasharray="3 4" />
            {[["PIÙ CARICO", L + 4, T + 9, "start"], ["EFFICIENTI", W - R - 4, T + 9, "end"], ["IN DIFFICOLTÀ", L + 4, H - B - 5, "start"], ["ALA SCARICA", W - R - 4, H - B - 5, "end"]].map(([t, x, y, a]) => <text key={t} x={x} y={y} textAnchor={a} fill="rgba(255,255,255,.32)" fontFamily={F_HEAD} fontWeight="800" fontSize="8.5" letterSpacing=".6">{t}</text>)}
            {prof.teams.map((t, i) => { const tm = teamById(t.team), on = t.team === sel.team; return <g key={t.team}><circle cx={X(t.top)} cy={Y(t.corner)} r={on ? 8 : 6} fill={tm ? tm.color : C.dim} stroke={on ? "#fff" : C.card} strokeWidth="2" /><text x={labels[i][0]} y={labels[i][1]} fill={on ? C.text : C.muted} fontFamily={F_HEAD} fontWeight="800" fontSize="9.5">{TEAM_SHORT[t.team]}</text></g>; })}
            <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fill={C.dim} fontFamily={F_BODY} fontSize="9">Velocità di punta (km/h) →</text>
          </svg>
          {prof.teams.map(t => { const tm = teamById(t.team); return <button key={t.team} className="press" data-setup-dot={t.team} aria-label={`${tm ? tm.name : t.team}: ${Math.round(t.top)} km/h in rettilineo, ${Math.round(t.corner)} km/h in curva`} onClick={() => setSel(t.team)} style={{ position: "absolute", left: X(t.top) / W * 100 + "%", top: Y(t.corner) / H * 100 + "%", width: 26, height: 26, transform: "translate(-50%, -50%)", borderRadius: "50%", background: "transparent" }} />; })}
        </div>
        <div style={{ padding: "2px 4px 0", fontFamily: F_BODY, fontSize: 10.5, color: C.dim, lineHeight: 1.4 }}>↑ Velocità minima nelle curve medie e veloci (km/h). Righe tratteggiate: la mediana del gruppo. Tocca una scuderia.</div>
      </div>
      {sel && (() => { const tm = teamById(sel.team); return (
        <div data-setup-team={sel.team} style={WK_CARD}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ width: 4, height: 22, borderRadius: 2, background: tm ? tm.color : C.dim }} />
            <b style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 16, color: C.text }}>{tm ? tm.name : sel.team}</b>
            <span data-setup-label={sel.label} style={{ padding: "2px 8px", borderRadius: 7, background: "rgba(255,255,255,.06)", border: `1px solid ${lab[1]}`, fontFamily: F_HEAD, fontWeight: 900, fontSize: 11, color: lab[1] }}>{lab[0]}</span>
          </div>
          <p style={{ margin: "6px 0 4px", fontFamily: F_BODY, fontSize: 12.5, color: C.text, lineHeight: 1.45 }}>{lab[2]} In rettilineo {sgn(sel.dTop, 1)} km/h e in curva {sgn(sel.dCorner, 1)} km/h rispetto alla mediana del gruppo.</p>
          {row("Velocità di punta", `${Math.round(sel.top)} km/h`)}
          {row("In curva (medie e veloci)", `${Math.round(sel.corner)} km/h`)}
          {sel.slow != null && row("Nelle curve lente", `${Math.round(sel.slow)} km/h`)}
          {sel.full != null && row("Gas a tavoletta", `${Math.round(sel.full)}% del giro`)}
          {sel.drivers.map(code => { const E = S[code], all = BtWk.runs(E), qs = all.filter(r => r.kind === "quali"), qb = qs.slice().sort((a, b) => a.best - b.best)[0];
            const rs = [...(qb ? [{ ...qb, n: qs.length }] : []), ...all.filter(r => r.kind === "long")]; return (
            <div key={code} style={{ padding: "8px 0 2px", borderTop: `1px solid ${C.divider}` }}>
              <div style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text }}>{ghostInfo(code).name} · {fmtLapMs(E.best && E.best.ms)} <span style={{ fontFamily: F_BODY, fontWeight: 600, fontSize: 11, color: C.dim }}>{E.best && E.best.ms === sesBest ? "il più veloce della sessione" : E.best ? `${sgn((E.best.ms - sesBest) / 1000, 3)} s dal migliore` : ""}</span></div>
              {rs.length ? rs.map((r, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, fontFamily: F_BODY, fontSize: 12, color: C.muted }}><CompDot c={r.c} />{runText(r)}</div>) : <div style={{ marginTop: 4, fontFamily: F_BODY, fontSize: 12, color: C.dim }}>Pochi giri: nessun programma riconoscibile.</div>}
            </div>
          ); })}
        </div>
      ); })()}
      <div style={WK_CARD}>
        <WkLabel>PASSO GARA DELLE LONG RUN · {ses}</WkLabel>
        {longs.length ? longs.map((t, i) => { const tm = teamById(t.team); return (
          <div key={t.team} data-setup-long={t.team} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderTop: i ? `1px solid ${C.divider}` : "none", fontFamily: F_BODY, fontSize: 12, color: C.muted }}>
            <b style={{ width: 16, fontFamily: F_HEAD, color: i < 3 ? C.gold : C.muted }}>{i + 1}</b><span style={{ width: 3, height: 14, borderRadius: 2, background: tm ? tm.color : C.dim }} />
            <span style={{ flex: 1, minWidth: 0 }}><b style={{ color: C.text }}>{tm ? tm.name : t.team}</b> · {t.long.code} · {t.long.laps} giri <CompDot c={t.long.c} size={8} /></span>
            <b style={{ fontFamily: F_HEAD, color: C.text }}>{fmtLapMs(t.long.avg)}</b>
          </div>
        ); }) : <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12, color: C.dim }}>In questa sessione nessuna squadra ha fatto una simulazione di gara.</p>}
        <p style={{ margin: "6px 0 0", fontFamily: F_BODY, fontSize: 10.5, color: C.dim, lineHeight: 1.4 }}>Media dei giri costanti di almeno 5 giri di fila. La benzina a bordo non si sa: è un indizio, non una classifica.</p>
      </div>
      <WkNote>Dati veri: TracingInsights (github.com/TracingInsights/2026), dati FastF1 dal live timing di Formula 1. Velocità dalla telemetria del giro più veloce di ogni pilota (circa 4 campioni al secondo). Nel 2026 la velocità di punta dipende anche da come si usa la batteria: l'assetto è una stima B&T. Solo per l'anteprima.</WkNote>
    </div>
  );
}
const SES_NAME_IT = { FP1: "Prove libere 1", FP2: "Prove libere 2", FP3: "Prove libere 3" };
const defaultStints = laps => [{ c: "M", to: Math.round(laps * 0.4) }, { c: "H", to: laps }];
const stintsText = (st, laps) => `${st.length - 1} ${st.length - 1 === 1 ? "sosta" : "soste"}: ` + st.map((s, i) => `${compUi(s.c)[1]} (${i ? st[i - 1].to + 1 : 1}-${s.to})`).join(" → ");
function StrategyBuilder({ laps, value, onChange, locked }) {
  const drag = useRef(null);
  const [pick, setPick] = useState(0);
  const set = v => !locked && onChange(v);
  const moveTo = (i, lap) => { const lo = (i ? value[i - 1].to : 0) + 3, hi = value[i + 1].to - 3; const to = Math.max(lo, Math.min(hi, lap)); if (to !== value[i].to) set(value.map((s, k) => k === i ? { ...s, to } : s)); };
  const onMove = e => { if (drag.current == null) return; const r = e.currentTarget.getBoundingClientRect(); moveTo(drag.current, Math.round((e.clientX - r.left) / r.width * laps)); };
  const cycle = i => set(value.map((s, k) => k === i ? { ...s, c: { S: "M", M: "H", H: "S" }[s.c] || "M" } : s));
  const add = () => { if (value.length >= 4) return; let bi = 0, bl = 0; value.forEach((s, i) => { const n = s.to - (i ? value[i - 1].to : 0); if (n > bl) { bl = n; bi = i; } }); const from = bi ? value[bi - 1].to : 0, mid = from + Math.round(bl / 2); const v = value.slice(); v.splice(bi, 1, { c: value[bi].c, to: mid }, { c: value[bi].c === "H" ? "M" : "H", to: value[bi].to }); set(v); setPick(bi); };
  const remove = () => { if (value.length <= 1) return; const v = value.slice(0, -1); v[v.length - 1] = { ...v[v.length - 1], to: laps }; set(v); setPick(0); };
  const warn = BtWk.validatePred(value, laps).warnings;
  const p = Math.min(pick, value.length - 2);
  return (
    <div data-strat-builder="">
      <div data-swipe-own="" onPointerMove={onMove} onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }} style={{ position: "relative", height: 48, margin: "6px 0 4px", borderRadius: 12, background: "rgba(255,255,255,.04)", touchAction: "none" }}>
        {value.map((s, i) => { const from = i ? value[i - 1].to + 1 : 1, n = s.to - from + 1, u = compUi(s.c); return (
          <button key={"s" + i} className="press" data-strat-stint={i} data-compound={s.c} aria-label={`Stint ${i + 1}: ${u[1]}, ${n} giri. Tocca per cambiare mescola`} disabled={locked} onClick={() => cycle(i)}
            style={{ position: "absolute", top: 0, bottom: 0, left: `calc(${(from - 1) / laps * 100}% + 1px)`, width: `calc(${n / laps * 100}% - 2px)`, borderRadius: 10, background: u[0], fontFamily: F_HEAD, fontWeight: 900, fontSize: 12, color: u[2], overflow: "hidden", whiteSpace: "nowrap" }}>{n >= 6 ? `${s.c} · ${n}` : s.c}</button>
        ); })}
        {!locked && value.slice(0, -1).map((s, i) => (
          <span key={"p" + i} data-strat-pit={i} data-lap={s.to} role="slider" aria-label={`Sosta ${i + 1} al giro ${s.to}`} aria-valuenow={s.to} onPointerDown={() => { drag.current = i; setPick(i); }}
            style={{ position: "absolute", top: -6, bottom: -6, left: `${s.to / laps * 100}%`, width: 22, transform: "translateX(-50%)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "ew-resize", touchAction: "none" }}>
            <span style={{ width: 6, height: 40, borderRadius: 3, background: "#0A0A0C", border: `2px solid ${i === p ? C.gold : "#fff"}` }} />
          </span>
        ))}
      </div>
      <div style={{ position: "relative", height: 14, marginBottom: 6 }}>{[1, ...Array.from({ length: Math.floor(laps / 10) }, (_, k) => (k + 1) * 10).filter(v => v < laps - 3), laps].map(v => <span key={v} style={{ position: "absolute", left: `${(v - 0.5) / laps * 100}%`, transform: "translateX(-50%)", fontFamily: F_BODY, fontSize: 9.5, color: C.dim }}>{v}</span>)}</div>
      {value.slice(0, -1).map((s, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderTop: `1px solid ${C.divider}`, fontFamily: F_BODY, fontSize: 12.5, color: C.muted }}>
          <span style={{ flex: 1 }}>Sosta {i + 1}: <b style={{ color: C.text }}>giro {s.to}</b> · da {compUi(s.c)[1]} a {compUi(value[i + 1].c)[1]}</span>
          {!locked && <>
            <button className="press" data-strat-minus={i} aria-label={`Sosta ${i + 1} un giro prima`} onClick={() => { setPick(i); moveTo(i, s.to - 1); }} style={{ width: 32, height: 30, borderRadius: 9, background: "rgba(255,255,255,.07)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 900, fontSize: 15, color: C.text }}>−</button>
            <button className="press" data-strat-plus={i} aria-label={`Sosta ${i + 1} un giro dopo`} onClick={() => { setPick(i); moveTo(i, s.to + 1); }} style={{ width: 32, height: 30, borderRadius: 9, background: "rgba(255,255,255,.07)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 900, fontSize: 15, color: C.text }}>+</button>
          </>}
        </div>
      ))}
      {!locked && <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button className="press" data-strat-add="" disabled={value.length >= 4} onClick={add} style={{ flex: 1, padding: "9px 0", borderRadius: 10, background: "rgba(255,255,255,.07)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: value.length >= 4 ? C.dim : C.text }}>+ Sosta</button>
        <button className="press" data-strat-remove="" disabled={value.length <= 1} onClick={remove} style={{ flex: 1, padding: "9px 0", borderRadius: 10, background: "rgba(255,255,255,.07)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12, color: value.length <= 1 ? C.dim : C.text }}>− Sosta</button>
      </div>}
      {!locked && <p style={{ margin: "6px 0 0", fontFamily: F_BODY, fontSize: 11, color: C.dim, lineHeight: 1.4 }}>Tocca uno stint per cambiare mescola, trascina le righe bianche (o usa − e +) per spostare le soste.</p>}
      {warn.map(x => <p key={x} data-strat-warn="" style={{ margin: "8px 0 0", padding: "7px 10px", borderRadius: 10, background: "rgba(242,194,48,.12)", border: "1px solid rgba(242,194,48,.4)", fontFamily: F_BODY, fontWeight: 600, fontSize: 12, color: TIMING.yellow }}>{x}</p>)}
    </div>
  );
}
// Strategie vere (una riga per pilota, gli stint colorati sulla linea dei giri).
function StrategyBars({ rows, laps }) {
  return (
    <div>
      {rows.map(r => (
        <div key={r.key} data-strat-real={r.key} style={{ display: "flex", alignItems: "center", gap: 6, margin: "3px 0" }}>
          <span style={{ width: 46, flexShrink: 0, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, color: r.me ? C.gold : C.text, whiteSpace: "nowrap" }}>{r.label}</span>
          <span style={{ position: "relative", flex: 1, height: 16 }}>{r.st.map((s, i) => { const from = s.from, n = s.to - from + 1, u = compUi(s.c); return <span key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `calc(${(from - 1) / laps * 100}% + 1px)`, width: `calc(${n / laps * 100}% - 2px)`, borderRadius: 4, background: u[0], fontFamily: F_HEAD, fontWeight: 900, fontSize: 9, lineHeight: "16px", color: u[2], textAlign: "center", overflow: "hidden" }}>{n / laps > 0.06 ? s.c : ""}</span>; })}</span>
        </div>
      ))}
      <div style={{ display: "flex", gap: 10, marginTop: 6, paddingLeft: 52, fontFamily: F_BODY, fontSize: 10.5, color: C.dim }}>{["S", "M", "H"].map(c => <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><CompDot c={c} size={8} />{c} = {compUi(c)[1]}</span>)}</div>
    </div>
  );
}
function StrategyResult({ R, pred, races }) {
  const res = BtWk.strategyPoints(pred, R); if (!res) return null;
  const win = BtWk.strategy(R.drivers[res.winner]);
  const order = Object.entries(R.drivers).filter(([, D]) => D.pos).sort((a, b) => a[1].pos - b[1].pos).slice(0, 10);
  const parts = [["Soste", res.parts.stops, `il vincitore ne ha fatte ${win.length - 1}`], ["Mescole", res.parts.compounds, "4 punti per ogni stint con la sua mescola"], ["Pit stop", res.parts.laps, "6 entro 2 giri dalla sua sosta, 3 entro 5"], ["Podio", res.parts.podium, "5 se le mescole sono come quelle di un pilota sul podio"]];
  return (
    <div data-strat-result="" style={{ marginTop: 12 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 28, color: C.gold }}>{res.total}</b><span style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text }}>punti</span></div>
      <p style={{ margin: "2px 0 8px", fontFamily: F_BODY, fontSize: 12.5, color: C.text, lineHeight: 1.45 }}>Ha vinto <b>{ghostInfo(res.winner).name}</b> con {stintsText(win.map(s => ({ c: s.c, to: s.to })), R.laps)}.</p>
      {parts.map(([k, v, why]) => <div key={k} style={{ display: "flex", gap: 8, padding: "5px 0", borderTop: `1px solid ${C.divider}`, fontFamily: F_BODY, fontSize: 12, color: C.muted }}><span style={{ width: 70, color: C.text, fontWeight: 600 }}>{k}</span><span style={{ flex: 1 }}>{why}</span><b style={{ fontFamily: F_HEAD, color: v ? "#3ED66B" : C.dim }}>+{v}</b></div>)}
      <WkLabel style={{ marginTop: 12 }}>LE STRATEGIE VERE · {raceNameOfCid(races, R.circuitId).toUpperCase()}</WkLabel>
      <StrategyBars laps={R.laps} rows={[{ key: "me", label: "TU", me: true, st: pred.map((s, i) => ({ c: s.c, from: i ? pred[i - 1].to + 1 : 1, to: s.to })) }, ...order.map(([code, D]) => ({ key: code, label: `P${D.pos} ${code}`, st: BtWk.strategy(D) }))]} />
    </div>
  );
}
function StrategyPredictorNow({ races, preds = {}, onSave, onBack, league = null }) {
  const now = nowMs();
  const target = races.find(r => raceStartMs(r) + 3 * 3600e3 > now);
  const [tab, setTab] = useState("next");
  const past = BtWeekend.races.slice().sort((a, b) => b.round - a.round);
  const [pc, setPc] = useState(past[0].circuitId);
  const [trial, setTrial] = useState({});
  const [shown, setShown] = useState({});
  const info = target ? CIRCUIT_INFO[target.circuitId] : null, laps = info ? info.laps : 56;
  const start = target ? raceStartMs(target) : 0, lockAt = start - 15 * 60e3, locked = now >= lockAt;
  const mine = target && preds[target.id];
  const [draft, setDraft] = useState(null);
  const cur = draft || (mine ? mine.stints : defaultStints(laps));
  const realNext = target ? BtWeekend.races.find(r => r.round === target.round) : null;
  const lp = target && league ? PreGara.leaguePicks(league.members, target.id) : null;
  const myKey = (mine ? mine.stints : cur).map(s => s.c).join("");
  const PR = past.find(r => r.circuitId === pc), ptrial = trial[pc] || defaultStints(PR.laps);
  return (
    <div data-strat="" className="scrollcol" style={{ height: "100%" }}>
      <GameHeader title="TIRE STRATEGY PREDICTOR" sub="Disegna la strategia della gara: mescole e giri delle soste. Si chiude 15 minuti prima del via." onBack={onBack} />
      <div style={{ display: "flex", gap: 6, margin: "0 16px 12px" }}>
        <WkChip attrs={{ "data-strat-tab": "next" }} on={tab === "next"} onClick={() => setTab("next")}>Prossima gara</WkChip>
        <WkChip attrs={{ "data-strat-tab": "past" }} on={tab === "past"} onClick={() => setTab("past")}>Allenati sulle gare vere</WkChip>
      </div>
      {tab === "next" && (target ? (
        <>
          <div style={WK_CARD}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 16, color: C.text }}>{target.name}</div>
            <div style={{ fontFamily: F_BODY, fontSize: 12, color: C.muted, marginBottom: 6 }}>{laps} giri · via {fmtRome(start)} (ora italiana)</div>
            {locked ? <p data-strat-locked="" style={{ margin: "0 0 8px", padding: "8px 10px", borderRadius: 10, background: "rgba(255,255,255,.05)", fontFamily: F_BODY, fontWeight: 600, fontSize: 12.5, color: C.text }}><Icon name="lock" size={12} color={C.gold} /> Previsione chiusa: {now >= start ? "la gara è partita" : "manca meno di un quarto d'ora al via"}.</p>
              : <p style={{ margin: "0 0 8px", fontFamily: F_BODY, fontSize: 12.5, color: C.text }}>Si chiude {fmtRome(lockAt)} (ora italiana), 15 minuti prima del via.</p>}
            {(!locked || mine) && <StrategyBuilder laps={laps} value={cur} onChange={setDraft} locked={locked} />}
            {!locked && <button className="press" data-strat-publish="" onClick={() => { onSave(target.id, cur); setDraft(null); }} style={{ width: "100%", marginTop: 12, padding: "12px 0", borderRadius: 12, background: C.accent, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: "#fff" }}>{mine ? "AGGIORNA LA STRATEGIA" : "PUBBLICA LA STRATEGIA"}</button>}
            {mine && <p data-strat-saved="" style={{ margin: "10px 0 0", fontFamily: F_BODY, fontSize: 12, color: C.muted, lineHeight: 1.4 }}><b style={{ color: "#3ED66B" }}>Pubblicata:</b> {stintsText(mine.stints, laps)}.</p>}
            {locked && !mine && <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12, color: C.dim }}>Non hai pubblicato una strategia per questa gara.</p>}
            {locked && mine && (realNext ? <StrategyResult R={realNext} pred={mine.stints} races={races} /> : <p style={{ margin: "8px 0 0", fontFamily: F_BODY, fontSize: 12, color: C.muted }}>Il punteggio arriva con i dati veri della gara (di solito poche ore dopo la bandiera a scacchi).</p>)}
          </div>
          {lp && (
            <div data-strat-community="" style={WK_CARD}>
              <WkLabel>{("COSA HA SCELTO LA LEGA " + (league.name || "")).trim().toUpperCase()}</WkLabel>
              {lp.total >= 3 ? lp.rows.slice(0, 4).map(x => (
                <div key={x.key} style={{ padding: "6px 0", borderTop: `1px solid ${C.divider}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: F_BODY, fontSize: 12, color: C.text }}>{x.key.split("").map((c, i) => <CompDot key={i} c={c} size={9} />)}<span style={{ flex: 1 }}>{x.key.length - 1 === 1 ? "Una sosta" : "Due soste"}{x.key === myKey && mine ? <span style={{ color: C.gold, fontWeight: 700 }}> · la tua</span> : null}</span><b data-pct={x.pct} style={{ fontFamily: F_HEAD, fontSize: 13 }}>{x.pct}%</b></div>
                  <div style={{ height: 6, marginTop: 4, borderRadius: 3, background: "rgba(255,255,255,.06)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: x.pct + "%", background: C.gold, borderRadius: 3 }} /></div>
                </div>
              )) : <p style={{ margin: "6px 0 0", fontFamily: F_BODY, fontSize: 12, color: C.muted }}>Le percentuali arrivano con almeno 3 scelte nella lega</p>}
            </div>
          )}
        </>
      ) : <p style={{ margin: "0 18px", fontFamily: F_BODY, fontSize: 12.5, color: C.muted }}>La stagione è finita: allenati sulle gare vere.</p>)}
      {tab === "past" && (
        <div style={WK_CARD}>
          <label htmlFor="stratRace" style={{ display: "block", fontFamily: F_BODY, fontWeight: 700, fontSize: 10.5, letterSpacing: 1, color: C.gold, marginBottom: 6 }}>GARA VERA 2026</label>
          <select id="stratRace" value={pc} onChange={e => setPc(e.target.value)} style={{ width: "100%", padding: "10px 12px", marginBottom: 8, borderRadius: 12, background: C.bg, border: `1px solid ${C.border}`, color: C.text, fontFamily: F_BODY, fontSize: 13 }}>{past.map(r => <option key={r.circuitId} value={r.circuitId}>{raceNameOfCid(races, r.circuitId)} · {r.laps} giri</option>)}</select>
          <p style={{ margin: "0 0 4px", fontFamily: F_BODY, fontSize: 12, color: C.muted, lineHeight: 1.4 }}>Fai la tua strategia senza guardare il risultato, poi scopri quanti punti avresti fatto.</p>
          <StrategyBuilder key={pc} laps={PR.laps} value={ptrial} onChange={v => { setTrial(x => ({ ...x, [pc]: v })); setShown(x => ({ ...x, [pc]: false })); }} locked={false} />
          {!shown[pc] ? <button className="press" data-strat-reveal="" onClick={() => setShown(x => ({ ...x, [pc]: true }))} style={{ width: "100%", marginTop: 12, padding: "12px 0", borderRadius: 12, background: C.accent, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: "#fff" }}>SCOPRI COM'È ANDATA</button>
            : <StrategyResult R={PR} pred={ptrial} races={races} />}
        </div>
      )}
      <WkNote>Strategie vere: stint e mescole giro per giro delle gare 2026 (TracingInsights, dati FastF1 dal live timing; tempi e posizioni ufficiali Ergast/Jolpica). Il cambio gomme con la bandiera rossa conta come stint.</WkNote>
    </div>
  );
}

/* DEGRADO GOMME: per ogni stint quanto perde a giro (corretto per la benzina) e se c'è un crollo. Gare vere 2026 e,
   durante la diretta (simulata), anche la gara in corso. */
const degLine = s => { const n = s.to - s.from + 1; return `${surnameOf(s.code)} (${compUi(s.c)[1]} · ${n} giri): ${s.slope > 0.005 ? `degrado di +${fmtDec(s.slope)} s al giro` : "nessun degrado"}`; };
// Nome della sessione che si vede nel Garage (D27): quella vera di OpenF1 o la prova DEMO dell'admin.
const liveSrcLabel = live => (isOf1Live(live) ? OF1_SRC : "Prova DEMO (simulata)");
const raceFromLive = live => { const st = live.sim.state(); return { circuitId: null, laps: live.sim.totalLaps, lap: st.lap, ...BtWk.fromSim({ totalLaps: live.sim.totalLaps, cars: st.cars.map(c => ({ code: c.code, team: (driverById(c.id) || {}).teamId || null, pos: c.dnf ? null : c.pos, laps: live.sim.laps(c.id) })) }) }; };
function DegChart({ s }) {
  const W = 340, H = 170, L = 40, R = 10, T = 10, B = 26, P = s.pts;
  const ax = P.map(p => p.age), ay = P.map(p => p.tc);
  const x0 = Math.min(...ax), x1 = Math.max(...ax, x0 + 1), y0 = Math.min(...ay) - 0.15, y1 = Math.max(...ay) + 0.15;
  const X = v => L + (v - x0) / (x1 - x0) * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const fitTo = s.cliff ? s.cliff.age - 1 : x1;
  const yt = []; const step = (y1 - y0) > 2 ? 1 : 0.5; for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) yt.push(v);
  return (
    <svg data-deg-chart="" viewBox={`0 0 ${W} ${H}`} style={{ display: "block", width: "100%" }} role="img" aria-label={`Tempi corretti per la benzina di ${s.code} sulle ${compUi(s.c)[1]}, con la retta del degrado`}>
      {yt.map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="rgba(255,255,255,.06)" /><text x={L - 4} y={Y(v) + 3} textAnchor="end" fill={C.dim} fontFamily={F_BODY} fontSize="8.5">{LiveSim.fmtLap(v).slice(0, -2)}</text></g>)}
      <line x1={X(x0)} y1={Y(s.base + s.slope * x0)} x2={X(fitTo)} y2={Y(s.base + s.slope * fitTo)} stroke={C.gold} strokeWidth="2" />
      {P.map(p => { const c = s.cliff && p.lap >= s.cliff.lap; return <circle key={p.lap} cx={X(p.age).toFixed(1)} cy={Y(p.tc).toFixed(1)} r="3.6" fill={c ? "#FF5A5F" : compUi(s.c)[0]} stroke={C.card} strokeWidth="1.5" />; })}
      <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fill={C.dim} fontFamily={F_BODY} fontSize="9">Giri delle gomme →</text>
    </svg>
  );
}
// La gomma che si rovina (G28): scorrendo i giri dello stint la gomma disegnata passa da lucida a graining e poi a
// blistering secondo il degrado vero calcolato: tempo perso dalla retta del degrado (s.slope a giro) da 0,3 s graining,
// da 0,8 s blistering; dopo il crollo rilevato, blistering. Gli strati cambiano solo opacità (R4).
const WEAR_GRAIN_S = 0.3, WEAR_BLISTER_S = 0.8;
const WEAR_UI = { lucida: "Gomma lucida", graining: "Graining", blistering: "Blistering" };
function wearOf(s, age) {
  const a0 = Math.min(...s.pts.map(p => p.age)), cliff = !!(s.cliff && age >= s.cliff.age);
  const loss = Math.max(0, (s.slope || 0) * (age - a0)) + (cliff ? Math.max(0, s.cliff.loss || 0) : 0);   // dopo il crollo, in più quello che perde
  const wear = cliff || loss >= WEAR_BLISTER_S ? "blistering" : loss >= WEAR_GRAIN_S ? "graining" : "lucida";
  return { loss, wear };
}
function WearTyre({ s }) {
  const ages = s.pts.map(p => p.age), min = Math.min(...ages), max = Math.max(...ages);
  const [age, setAge] = useState(min);
  const { loss, wear } = wearOf(s, age);
  const col = compUi(s.c)[0];
  const op = { gloss: wear === "lucida" ? 1 - Math.min(1, loss / WEAR_GRAIN_S) * .35 : wear === "graining" ? .3 : .08, graining: wear === "graining" ? .9 : wear === "blistering" ? .55 : 0, blistering: wear === "blistering" ? 1 : 0 };
  const R = 44, ring = n => Array.from({ length: n }, (_, k) => k * 2 * Math.PI / n);
  return (
    <div data-wear="" style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.divider}` }}>
      <svg data-wear-tyre="" data-wear={wear} data-loss={loss.toFixed(2)} data-cliff-age={s.cliff ? s.cliff.age : undefined} viewBox="0 0 100 100" width="92" height="92" role="img" aria-label={`${WEAR_UI[wear]} al giro ${age} dello stint`} style={{ flexShrink: 0 }}>
        <circle cx="50" cy="50" r={R} fill="#151517" stroke="#000" strokeWidth="1" />
        <circle cx="50" cy="50" r="33" fill="none" stroke={col} strokeWidth="3" />
        <circle cx="50" cy="50" r="27" fill="#2A2A2F" />
        <circle cx="50" cy="50" r="9" fill="#3A3A40" />
        <g data-wear-layer="gloss" style={{ opacity: op.gloss, transition: "opacity .25s" }}><path d="M18 38 A34 34 0 0 1 46 12" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="3.4" strokeLinecap="round" /></g>
        <g data-wear-layer="graining" style={{ opacity: op.graining, transition: "opacity .25s" }}>{ring(36).map((a, k) => <line key={k} x1={(50 + 37 * Math.cos(a)).toFixed(1)} y1={(50 + 37 * Math.sin(a)).toFixed(1)} x2={(50 + 42 * Math.cos(a + .05)).toFixed(1)} y2={(50 + 42 * Math.sin(a + .05)).toFixed(1)} stroke="#6E6E76" strokeWidth="1.3" strokeLinecap="round" />)}</g>
        <g data-wear-layer="blistering" style={{ opacity: op.blistering, transition: "opacity .25s" }}>{ring(9).map((a, k) => <circle key={k} cx={(50 + 39.5 * Math.cos(a + .3)).toFixed(1)} cy={(50 + 39.5 * Math.sin(a + .3)).toFixed(1)} r={k % 3 ? 2.2 : 3} fill="#4A4A52" stroke="#8A8A92" strokeWidth=".8" />)}</g>
      </svg>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div data-wear-label="" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 13.5, color: wear === "blistering" ? "#FF5A5F" : wear === "graining" ? C.gold : C.text }}>Giro {age} dello stint · {WEAR_UI[wear]}</div>
        <div style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.muted, margin: "2px 0 8px" }}>{loss > 0.005 ? `+${fmtDec(loss)} s al giro rispetto all'inizio dello stint` : "Nessun tempo perso rispetto all'inizio dello stint"}</div>
        <input type="range" data-wear-slider="" data-swipe-own="" aria-label="Giro dello stint" min={min} max={max} step={1} value={age} onChange={e => setAge(+e.target.value)} style={{ width: "100%", accentColor: C.accent }} />
      </div>
    </div>
  );
}
// Prove libere più recenti tra quelle scaricate (public/data/f1/weekend.json): il circuito con la data di gara più vicina
// a oggi tra quelli già iniziati, e le sue sessioni (FP1, FP2, FP3).
const PRACTICE_KEYS = ["FP1", "FP2", "FP3"];
function latestPractice(races) {
  const P = BtWeekend.practice || {}, now = nowMs();
  const dateOf = cid => { const r = (races || []).find(x => x.circuitId === cid); return r ? Date.parse(String(r.date).slice(0, 10) + "T12:00:00Z") : 0; };
  const cids = Object.keys(P).filter(c => PRACTICE_KEYS.some(k => P[c] && P[c][k]) && dateOf(c) && dateOf(c) - 4 * 86400000 <= now);
  if (!cids.length) return null;
  const cid = cids.sort((a, b) => dateOf(b) - dateOf(a))[0];
  return { cid, sessions: PRACTICE_KEYS.filter(k => P[cid][k]) };
}
function TyreDegToolNow({ races, live, onBack }) {
  const RS = BtWeekend.races.slice().sort((a, b) => b.round - a.round), liveRace = !!(live && live.type === "RACE");
  // Prove libere solo se sono di un weekend dopo l'ultima gara con i dati (quello in corso o appena finito).
  const PL = (() => { const x = latestPractice(races); return x && !RS.some(r => r.circuitId === x.cid) ? x : null; })();
  const [src0, setSrc] = useState(liveRace ? "live" : PL ? "practice" : "real");
  const src = src0 === "live" && liveRace ? "live" : src0 === "practice" && PL ? "practice" : "real";
  const [fp0, setFp] = useState(null);
  const fp = PL ? (PL.sessions.includes(fp0) ? fp0 : PL.sessions[PL.sessions.length - 1]) : null;
  const [cid, setCid] = useState(RS[0].circuitId), [comp, setComp] = useState("all"), [sel, setSel] = useState(null), [, setTick] = useState(0);
  const R = src === "live" ? raceFromLive(live) : src === "practice" ? BtWk.practiceRace(BtWeekend.practice[PL.cid][fp]) : RS.find(r => r.circuitId === cid);
  const list = BtWk.raceDeg(R, comp === "all" ? {} : { compound: comp }).sort((a, b) => (b.cliff ? 1 : 0) - (a.cliff ? 1 : 0) || b.slope - a.slope);
  const cur = list.find(s => s.code + ":" + s.si === sel) || null;
  const comps = [...new Set(Object.values(R.drivers).flatMap(D => D.st.map(s => s[0])))].filter(c => c !== "?");
  return (
    <div data-deg="" className="scrollcol" style={{ height: "100%" }}>
      <GameHeader title="DEGRADO GOMME" sub="Per ogni stint quanto perde la gomma a ogni giro e se arriva il crollo: il tracker del calo di prestazione." onBack={onBack} />
      <div style={WK_CARD}>
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <WkChip attrs={{ "data-deg-src": "real" }} on={src === "real"} onClick={() => { setSrc("real"); setSel(null); }}>Gare vere 2026</WkChip>
          {PL && <WkChip attrs={{ "data-deg-src": "practice" }} on={src === "practice"} onClick={() => { setSrc("practice"); setSel(null); }}>Prove libere</WkChip>}
          {liveRace && <WkChip attrs={{ "data-deg-src": "live" }} on={src === "live"} onClick={() => { setSrc("live"); setSel(null); }}>{liveSrcLabel(live)}</WkChip>}
        </div>
        {src === "practice" ? (
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontFamily: F_BODY, fontSize: 12.5, color: C.text, marginBottom: 8 }}>{raceNameOfCid(races, PL.cid)}: i long run delle prove libere (si aggiorna da solo dopo ogni sessione)</div>
            <div style={{ display: "flex", gap: 6 }}>{PL.sessions.map(k => <WkChip key={k} attrs={{ "data-deg-fp": k }} on={fp === k} onClick={() => { setFp(k); setSel(null); }}>{k}</WkChip>)}</div>
          </div>
        ) : src === "real" ? <select id="degRace" value={cid} onChange={e => { setCid(e.target.value); setSel(null); }} style={{ width: "100%", padding: "10px 12px", marginBottom: 10, borderRadius: 12, background: C.bg, border: `1px solid ${C.border}`, color: C.text, fontFamily: F_BODY, fontSize: 13 }}>{RS.map(r => <option key={r.circuitId} value={r.circuitId}>{raceNameOfCid(races, r.circuitId)} · {r.laps} giri</option>)}</select>
          : <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, fontFamily: F_BODY, fontSize: 12.5, color: C.text }}><span style={{ flex: 1 }}>{liveSrcLabel(live)}: giro {R.lap} di {R.laps}</span><button className="press" data-deg-refresh="" onClick={() => setTick(n => n + 1)} style={{ padding: "6px 10px", borderRadius: 9, background: "rgba(255,255,255,.07)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: C.text }}>Aggiorna</button></div>}
        <div className="scrollrow" style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "none" }}>
          {["all", ...comps].map(c => <WkChip key={c} attrs={{ "data-deg-comp": c }} on={comp === c} onClick={() => { setComp(c); setSel(null); }}>{c === "all" ? "Tutte" : <><CompDot c={c} />{compUi(c)[1]}</>}</WkChip>)}
        </div>
      </div>
      {cur && (
        <div style={WK_CARD}>
          <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 13.5, color: C.text, marginBottom: 2 }}>{ghostInfo(cur.code).name} · {compUi(cur.c)[1]} dal giro {cur.from} al {cur.to}</div>
          <div style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.muted, marginBottom: 4 }}>Tempi corretti per la benzina (puntini) e retta del degrado (oro){cur.cliff ? "; in rosso i giri del crollo" : ""}.</div>
          <DegChart s={cur} />
          <WearTyre key={cur.code + ":" + cur.si} s={cur} />
        </div>
      )}
      <div style={WK_CARD}>
        <WkLabel>{list.length} STINT · {src === "live" ? liveSrcLabel(live).toUpperCase() : raceNameOfCid(races, cid).toUpperCase()}</WkLabel>
        {list.map(s => { const on = cur && cur === s; return (
          <button key={s.code + s.si} className="press" data-deg-row={s.code + ":" + s.si} data-cliff={s.cliff ? "1" : "0"} onClick={() => setSel(on ? null : s.code + ":" + s.si)} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 6px", borderRadius: 0, background: on ? "rgba(231,179,76,.1)" : "transparent", border: "none", borderTop: `1px solid ${C.divider}` }}>
            <span style={{ display: "flex", alignItems: "center", gap: 7 }}><CompDot c={s.c} /><span style={{ flex: 1, fontFamily: F_BODY, fontSize: 12.5, color: C.text, lineHeight: 1.35 }}>{degLine(s)}</span></span>
            {s.slope < -0.005 && <span style={{ display: "block", marginLeft: 17, fontFamily: F_BODY, fontSize: 11, color: C.dim }}>il passo migliora di {fmtDec(s.slope)} s al giro (benzina che cala, pista più gommata)</span>}
            {s.cliff && <span style={{ display: "inline-block", margin: "4px 0 0 17px", padding: "2px 7px", borderRadius: 6, background: "rgba(255,90,95,.14)", border: "1px solid rgba(255,90,95,.5)", fontFamily: F_HEAD, fontWeight: 900, fontSize: 11, color: "#FF5A5F" }}>Crollo rilevato al giro {s.cliff.lap}: +{fmtDec(s.cliff.loss, 1)} s al giro</span>}
          </button>
        ); })}
        {!list.length && <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12, color: C.dim }}>Ancora pochi giri buoni per calcolare il degrado.</p>}
      </div>
      <WkNote>Tempi corretti per la benzina che si consuma (stima B&T: {String(BtWk.FUEL).replace(".", ",")} s a giro). Non contano i primi 3 giri, l'ultimo, i giri ai box, con Safety Car, VSC o bandiere. Crollo: almeno 3 giri di fila più lenti di oltre 0,4 s. {src === "live" ? (isOf1Live(live) ? "Sessione: dati veri di OpenF1." : "Prova DEMO: gara simulata, la vedi solo tu.") : "Dati veri: TracingInsights (github.com/TracingInsights/2026), FastF1 e tempi ufficiali Ergast/Jolpica."}</WkNote>
    </div>
  );
}

/* COMPAGNI A CONFRONTO: indice Over-Driving (quanto estrae un pilota dalla stessa macchina del compagno) e testa a testa
   in qualifica, passo gara e al traguardo, gara per gara del 2026. */
function TeammatesToolNow({ races, onBack }) {
  const [team, setTeam] = useState("ferrari");
  const s = BtWk.teammates(BtWeekend, team), [A, B] = s.pair, tm = teamById(team);
  const lead = (s.index[A] || 0) >= (s.index[B] || 0) ? A : B, other = lead === A ? B : A;
  const evs = s.events.filter(e => e.quali);
  const side = (code, k) => <div style={{ flex: 1, minWidth: 0, textAlign: k ? "right" : "left" }}>
    <div style={{ display: "flex", justifyContent: k ? "flex-end" : "flex-start" }}><Headshot driver={driverOfCode(code)} size={46} /></div>
    <div style={{ marginTop: 4, fontFamily: F_HEAD, fontWeight: 900, fontSize: 14, color: C.text }}>{ghostInfo(code).name}</div>
    <div data-mate-index={code} style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 22, color: code === lead ? C.gold : C.muted }}>{fmtDec(s.index[code] || 100)}%</div>
  </div>;
  const h2hRow = (label, [a, b]) => <div style={{ display: "grid", gridTemplateColumns: "34px 1fr 34px", alignItems: "center", gap: 6, padding: "5px 0", borderTop: `1px solid ${C.divider}` }}><b style={{ fontFamily: F_HEAD, fontSize: 15, color: a > b ? C.gold : C.text }}>{a}</b><span style={{ textAlign: "center", fontFamily: F_BODY, fontSize: 12, color: C.muted }}>{label}</span><b style={{ textAlign: "right", fontFamily: F_HEAD, fontSize: 15, color: b > a ? C.gold : C.text }}>{b}</b></div>;
  return (
    <div data-mates="" className="scrollcol" style={{ height: "100%" }}>
      <GameHeader title="COMPAGNI A CONFRONTO" sub="Stessa macchina, chi va più forte? L'indice Over-Driving dalle qualifiche e i testa a testa di tutto il 2026." onBack={onBack} />
      <div className="scrollrow" style={{ display: "flex", gap: 6, overflowX: "auto", scrollbarWidth: "none", padding: "0 16px", marginBottom: 12 }}>
        {TEAMS.map(t => <WkChip key={t.id} attrs={{ "data-mate-team": t.id }} on={t.id === team} color={t.color} onClick={() => setTeam(t.id)}><span style={{ width: 8, height: 8, borderRadius: "50%", background: t.color, boxShadow: "0 0 0 1.5px rgba(0,0,0,.4)" }} />{t.name}</WkChip>)}
      </div>
      <div style={WK_CARD}>
        <div style={{ display: "flex", gap: 10 }}>{side(A, 0)}{side(B, 1)}</div>
        <p data-mate-headline="" style={{ margin: "8px 0 0", fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 14, color: C.text, lineHeight: 1.35 }}>{surnameOf(lead)} estrae il {fmtDec(s.index[lead] || 100)}% dal telaio rispetto a {surnameOf(other)}</p>
        <p style={{ margin: "4px 0 0", fontFamily: F_BODY, fontSize: 11, color: C.dim, lineHeight: 1.4 }}>Indice Over-Driving: tempo del compagno diviso il proprio tempo, nell'ultima fase di qualifica fatta da tutti e due (mediana del 2026). Sopra 100% = più veloce con la stessa {tm ? tm.name : "macchina"}.</p>
      </div>
      <div data-mate-h2h="" style={WK_CARD}>
        <WkLabel>TESTA A TESTA 2026</WkLabel>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: C.muted, marginBottom: 2 }}><span>{A}</span><span>{B}</span></div>
        {h2hRow("Qualifiche", s.h2h.quali)}{h2hRow("Passo gara", s.h2h.race)}{h2hRow("Al traguardo", s.h2h.finish)}
      </div>
      <div style={WK_CARD}>
        <WkLabel>QUALIFICA PER QUALIFICA · DISTACCO TRA I DUE</WkLabel>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: F_HEAD, fontWeight: 800, fontSize: 11, marginBottom: 4 }}><span style={{ color: C.gold }}>← più veloce {A}</span><span style={{ color: tm ? tm.color : C.text }}>più veloce {B} →</span></div>
        {evs.map(e => { const g = e.quali.pct - 100, w = Math.min(50, Math.abs(g) / 1.5 * 50); return (
          <div key={e.round} data-mate-event={e.circuitId} style={{ padding: "4px 0", borderTop: `1px solid ${C.divider}` }}>
            <div style={{ display: "grid", gridTemplateColumns: "74px 1fr 68px", alignItems: "center", gap: 6 }}>
              <span style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{circuitShort(races, e.circuitId)}</span>
              <span style={{ position: "relative", height: 10 }}><span style={{ position: "absolute", left: "50%", top: -2, bottom: -2, width: 1, background: "rgba(255,255,255,.3)" }} /><span style={{ position: "absolute", top: 0, bottom: 0, borderRadius: 3, background: g >= 0 ? C.gold : (tm ? tm.color : C.text), left: g >= 0 ? `${50 - w}%` : "50%", width: `${w}%` }} /></span>
              <b style={{ textAlign: "right", fontFamily: F_HEAD, fontSize: 11.5, color: C.text, whiteSpace: "nowrap" }}>{Math.abs(g) < 0.005 ? "pari" : `${g >= 0 ? A : B} ${fmtDec(g)}%`}</b>
            </div>
            <div style={{ fontFamily: F_BODY, fontSize: 10.5, color: C.dim, marginTop: 1 }}>{e.quali.seg}: {fmtLapMs(e.quali.a)} contro {fmtLapMs(e.quali.b)}{e.race && e.race.posA && e.race.posB ? ` · gara: P${e.race.posA} e P${e.race.posB}` : e.race ? " · gara: un ritiro" : ""}</div>
          </div>
        ); })}
      </div>
      <WkNote>Dati veri: tutte le qualifiche e le gare 2026 (TracingInsights su GitHub, dati FastF1 dal live timing; tempi e posizioni di gara ufficiali Ergast/Jolpica). Passo gara: mediana dei giri puliti, corretti per la benzina.</WkNote>
    </div>
  );
}

/* RILEVATORE DI BLUFF: radio "le gomme sono finite" contro i tempi dei giri dopo, confrontati col resto del gruppo.
   Le radio sono quelle vere di OpenF1, con l'audio: durante la gara l'admin segna quelle in cui un pilota parla di gomme
   (shared/bt-bluff-<sessione>, col testo che scrive lui ascoltandole). La demo con le radio simulate resta solo nella
   prova DEMO dell'admin (D24). */
const BLUFF_UI = { bluff: ["BLUFF PROBABILE", C.gold], vero: ["RADIO VERA", "#FF5A5F"], dubbio: ["DA CAPIRE", C.muted] };
const BLUFF_EXPLAIN = "Durante la gara l'admin segna le radio in cui un pilota parla di gomme: qui vedrai se era vero o un bluff.";
function BluffTool({ races, live, tags = [], onRefresh, onBack }) {
  const [, setTick] = useState(0);
  useEffect(() => { if (onRefresh) onRefresh(); }, []);
  const of1 = isOf1Live(live) && isRaceType(live.type), demo = isDemoLive(live) && live.type === "RACE";
  const R = of1 || demo ? raceFromLive(live) : null;
  const codes = R ? Object.keys(R.drivers) : [];
  const verdictOf = (code, lap) => BtWk.bluffVerdict(BtWk.lapsOf(R, code), lap, codes.filter(k => k !== code).map(k => BtWk.lapsOf(R, k)));
  const ready = c => !!R && (c.lap + 3 < R.lap || R.lap >= R.laps);   // servono 3 giri dopo la radio
  let items = [];
  if (of1) {
    const radios = live.sim.radios();
    const seen = new Set();   // la stessa radio segnata due volte (da due telefoni) si conta una volta
    items = tags.filter(c => c && c.code && c.lap && !seen.has(c.code + "|" + c.date) && seen.add(c.code + "|" + c.date))
      .map(c => ({ ...c, url: (radios.find(r => r.code === c.code && r.date === c.date) || {}).url || null }));
  } else if (demo) items = BtWk.demoClaims(R).map(c => ({ ...c, sim: true }));
  const waiting = items.filter(c => !ready(c)).length;
  items = items.filter(ready).map(c => ({ ...c, v: verdictOf(c.code, c.lap) })).sort((a, b) => b.lap - a.lap);   // le più recenti in alto
  const n = k => items.filter(x => x.v.kind === k).length;
  const why = v => v.pitLap ? `È rientrato ai box al giro ${v.pitLap}: le gomme erano davvero finite.`
    : v.delta == null ? "Troppi giri lenti (box o bandiere) per giudicare."
    : `Nei 3 giri dopo ${v.rel > 0 ? `ha perso ${fmtDec(v.rel)} s al giro più del gruppo` : `è andato come il gruppo (${sgn(v.rel)} s)`}: ${LiveSim.fmtLap(v.before)} → ${LiveSim.fmtLap(v.after)}.${v.kind === "bluff" ? " Non sembra in crisi." : v.kind === "vero" ? " Calo vero." : " Difficile dirlo."}`;
  return (
    <div data-bluff="" className="scrollcol" style={{ height: "100%" }}>
      <GameHeader title="RILEVATORE DI BLUFF" sub="Quando un pilota dice alla radio che le gomme sono finite guardiamo i tempi: è vero o vuole ingannare gli avversari?" onBack={onBack} />
      {R && (
        <div style={WK_CARD}>
          <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 14.5, color: C.text }}>{`${liveSrcLabel(live)} · giro ${R.lap} di ${R.laps}`}</div>
          {demo
            ? <p style={{ margin: "4px 0 8px", padding: "8px 10px", borderRadius: 10, background: "rgba(242,194,48,.1)", border: "1px solid rgba(242,194,48,.35)", fontFamily: F_BODY, fontSize: 11.5, color: C.text, lineHeight: 1.45 }}>Radio simulate della prova DEMO: le frasi le inventa il simulatore e i tempi sono quelli della gara simulata. La vedi solo tu.</p>
            : <p style={{ margin: "4px 0 8px", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.45 }}>Radio vere di OpenF1 con l'audio, segnate dall'admin: il testo è quello che ha scritto lui ascoltandole.</p>}
          <div style={{ display: "flex", gap: 8 }}>{[["bluff", "Bluff scoperti"], ["vero", "Radio vere"], ["dubbio", "Da capire"]].map(([k, l]) => <div key={k} style={{ flex: 1, padding: "8px 6px", borderRadius: 11, background: "rgba(255,255,255,.04)", textAlign: "center" }}><b style={{ display: "block", fontFamily: F_HEAD, fontSize: 20, color: BLUFF_UI[k][1] }}>{n(k)}</b><span style={{ fontFamily: F_BODY, fontSize: 10.5, color: C.muted }}>{l}</span></div>)}</div>
          <button className="press" onClick={() => { setTick(x => x + 1); if (onRefresh) onRefresh(); }} style={{ marginTop: 8, padding: "6px 10px", borderRadius: 9, background: "rgba(255,255,255,.07)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 11.5, color: C.text }}>Aggiorna</button>
        </div>
      )}
      <div style={WK_CARD}>
        {items.map((x, i) => { const u = BLUFF_UI[x.v.kind], I = ghostInfo(x.code); return (
          <div key={x.code + x.lap + (x.date || "")} data-bluff-item={x.v.kind} style={{ padding: "9px 0", borderTop: i ? `1px solid ${C.divider}` : "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 3, height: 26, borderRadius: 2, background: I.color }} />
              <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.text }}>{I.name}</b><span style={{ fontFamily: F_BODY, fontSize: 11, color: C.dim }}>Giro {x.lap} · {x.sim ? "radio simulata" : "radio vera (OpenF1)"}</span></span>
              <span style={{ padding: "3px 8px", borderRadius: 7, background: "rgba(255,255,255,.05)", border: `1px solid ${u[1]}`, fontFamily: F_HEAD, fontWeight: 900, fontSize: 10.5, color: u[1], whiteSpace: "nowrap" }}>{u[0]}</span>
            </div>
            <p style={{ margin: "5px 0 2px 11px", fontFamily: F_BODY, fontStyle: "italic", fontSize: 13, color: x.text ? C.text : C.muted }}>{x.text ? `“${x.text}”` : "Parla di gomme (l'admin non ha scritto la frase)."}</p>
            {x.url && <audio controls preload="none" src={x.url} aria-label={`Team radio di ${I.name}, giro ${x.lap}`} style={{ display: "block", width: "calc(100% - 11px)", height: 32, margin: "4px 0 4px 11px" }} />}
            <p style={{ margin: "0 0 0 11px", fontFamily: F_BODY, fontSize: 11.5, color: C.muted, lineHeight: 1.4 }}>{why(x.v)}</p>
          </div>
        ); })}
        {!items.length && <p data-bluff-empty="" style={{ margin: 0, fontFamily: F_BODY, fontSize: 12, color: C.dim, lineHeight: 1.5 }}>{waiting ? `Radio segnate: ${waiting}. Il verdetto arriva 3 giri dopo la radio.` : demo ? "Ancora nessuna radio da giudicare: servono almeno 3 giri dopo ogni radio." : BLUFF_EXPLAIN}</p>}
      </div>
      <WkNote>Come giudica: confronta i 3 giri dopo la radio con i 3 prima, al netto di quanto è cambiato il passo di tutto il gruppo (benzina, pista, bandiere). Radio vera: rientra ai box entro 3 giri o perde oltre mezzo secondo al giro; bluff: va come prima (meno di 0,25 s).</WkNote>
    </div>
  );
}

// 2/1/2027 (Edoardo): minigiochi nel Garage; il codice si scarica solo aprendone uno.
const Games = React.lazy(() => import("../games/Games"));
const MINI = ["circuit", "cross", "lights"];

// Giochi e strumenti annunciati nel Garage ("In arrivo"): non si aprono ancora.
const GARAGE_SOON = [
  ["reaction", "Reaction Test 1v1", "Il duello dei semafori: sfida un amico sui millisecondi della partenza."],
  ["cutoff", "Quiz Cut-Off", "Stessa domanda per due: chi risponde giusto per primo ruba un decimo all'altro."],
  ["delta", "Delta Time Trial", "Il tuo tempo su F1 24 o GT7 contro quello di un amico, settore per settore."],
  ["crew", "Pit Stop Crew Challenge", "Il pit stop in due, in tempo reale: l'ordine sbagliato costa 1,5 secondi."],
  ["telemetry", "Guess the Telemetry", "Un grafico di telemetria vero: indovina pilota e pista in 15 secondi."],
  ["engineer", "Pilota & Ingegnere", "In due: uno guida, l'altro dal muretto decide gomme e soste."],
  ["stewards", "Tribunale dei Commissari", "Un incidente, due difese: decide la community."],
  ["radar", "Setup Radar", "Distribuisci i punti dell'assetto e avvicinati al setup ideale della pista."],
  ["telecronaca", "Telecronaca AI", "La gara raccontata in diretta da una voce B&T, giro dopo giro."],   // 1/11 sera (Edoardo)
  ["attack", "B&T Time Attack", "La sfida della settimana su F1 24 o GT7, con la classifica stile tabellone F1."],
  ["stint", "Stint Analyzer & Fuel Calculator", "Durata della gara e consumi: calo delle gomme e benzina da imbarcare."],
];

// Sezioni del Garage (5/12, design "Garage a lente"): giochi arancio, weekend rosso, tracciati verde, analisi viola.
const GARAGE_SECTIONS = [
  { id: "giochi", label: "Giochi" },
  { id: "weekend", label: "Weekend di gara" },
  { id: "tracciati", label: "Tracciati" },
  { id: "analisi", label: "Analisi" },
  { id: "soon", label: "In arrivo" },
];
// Nome corto sulla piastrella (il nome intero è nel foglio, nell'elenco e per il lettore dello schermo).
const LENS_SHORT = { ghost: "Ghost Lap", pitstop: "Pit Stop Challenge", strategy: "Tire Strategy Predictor", guide: "Guida 2D", silly: "Silly Season Predictor", setup: "Scanner dell'assetto", mates: "Compagni a confronto", clash: "Circuit Spec Clash", aero: "Drag vs Downforce", deg: "Degrado gomme", bluff: "Rilevatore di bluff", trackside: "Trackside", reaction: "Reaction Test 1v1", cutoff: "Quiz Cut-Off", crew: "Pit Stop Crew Challenge", telemetry: "Guess the Telemetry", delta: "Delta Time Trial", engineer: "Pilota & Ingegnere", stewards: "Tribunale dei Commissari", radar: "Setup Radar", attack: "B&T Time Attack", stint: "Stint Analyzer", telecronaca: "Telecronaca AI" };
// Ordine nella lente, dal centro verso fuori: prima i giochi pronti, poi quelli in arrivo.
const LENS_ORDER = ["ghost", "pitstop", "circuit", "lights", "cross", "train", "strategy", "guide", "silly", "setup", "mates", "clash", "aero", "deg", "bluff", "trackside", "reaction", "cutoff", "crew", "telemetry", "delta", "engineer", "stewards", "radar", "attack", "stint", "telecronaca"];

function GarageScreen({ who = null, games = null, gamesReady = false, onGames = null, level = 1, onTrain = null, onLevel = null, openGame = null, onGameOpened = null, races, pitBest, onPitResult, sillyPreds, onPredict, sillyOfficial, live, stratPreds = {}, onStrat, league = null, bluffTags = [], onBluffRefresh }) {
  const [game, setGame] = useState(null);
  // 8/11 (Edoardo): la lista di prima a scelta (interruttore in alto a destra, scelta salvata su questo telefono).
  const [view, setView] = useState(() => (local.get("bt-garage-view") === "lista" ? "lista" : "griglia"));
  const [pick, setPick] = useState(null);   // 5/12: piastrella toccata, il foglio con la descrizione
  const goRef = useRef(null), lastPick = useRef(null);
  const rowHold = useHold();   // 6/12: righe dell'elenco, tocco e pressione lunga
  useEffect(() => { if (openGame) { setGame(openGame); if (onGameOpened) onGameOpened(); } }, [openGame]);   // 1/11: sfida al Pit Stop dalla Home
  useEffect(() => { if (pick && goRef.current) { const t = setTimeout(() => goRef.current && goRef.current.focus({ preventScroll: true }), 260); return () => clearTimeout(t); } return undefined; }, [pick]);
  const back = () => setGame(null);
  const closeSheet = () => setPick(null);
  const sillyOff = { ...sillyNews(nowMs()), ...sillyOfficial };   // quello che registra l'admin vale di più
  useBack(!!game, back);   // tasto indietro: dallo strumento si torna al Garage
  useBack(!game && !!pick, closeSheet);
  if (game === "pitstop") return <PitStopGame best={pitBest} onResult={onPitResult} onBack={back} />;
  if (MINI.includes(game)) return <React.Suspense fallback={null}><Games game={game} who={who} cloud={games} ready={gamesReady} onCloud={onGames} onBack={back} /></React.Suspense>;
  if (game === "train") return <Allenamento level={level} onDone={onTrain} onLevel={onLevel} onBack={back} />;   // 2/1/2027
  if (game === "silly") return <SillySeason preds={sillyPreds} onPredict={onPredict} official={sillyOff} onBack={back} />;
  if (game === "aero") return <AeroCalc races={races} onBack={back} />;
  if (game === "ghost") return <GhostLap sessionId={(ghostForNow(races, nowMs()) || ghostSessions()[0] || [])[0]} onBack={back} />;   // 26/12: la sessione scritta sulla piastrella
  if (game === "guide") return <GuideTool races={races} onBack={back} />;
  if (game === "clash") return <ClashTool races={races} onBack={back} />;
  if (game === "setup") return <SetupScanner races={races} onBack={back} />;
  if (game === "strategy") return <StrategyPredictor races={races} preds={stratPreds} onSave={onStrat} onBack={back} league={league} />;
  if (game === "deg") return <TyreDegTool races={races} live={live} onBack={back} />;
  if (game === "mates") return <TeammatesTool races={races} onBack={back} />;
  if (game === "trackside") return <TracksideScreen onBack={back} />;   // 21/11: Trackside di I Built Things
  if (game === "bluff") return <BluffTool races={races} live={live} tags={bluffTags} onRefresh={onBluffRefresh} onBack={back} />;
  const open = Object.keys(sillyPreds || {}).length;
  const sillyOpen = SILLY_SEATS.filter(s => !s.confirmed && !sillyOff[s.id]).length;
  const sNow = nowMs(), sRace = races.find(r => raceStartMs(r) + 3 * 3600e3 > sNow), sLock = sRace ? raceStartMs(sRace) - 15 * 60e3 : 0;
  const stratTag = !sRace ? null : stratPreds[sRace.id] ? "Strategia pubblicata" : sNow < sLock ? `Aperta fino a ${fmtRome(sLock)}` : "Chiusa · gara in corso";
  const tiles = [
    { id: "pitstop", sec: "giochi", title: "Pit Stop Challenge", sub: "Cambia le 4 gomme a tempo di record: obiettivo sotto i 2,0 secondi.", tag: pitBest != null ? `Il tuo record: ${fmtSec(pitBest)} s` : null },
    { id: "silly", sec: "giochi", title: "Silly Season Predictor", sub: "Mercato piloti 2027: indovina chi guiderà dove e fai punti quando arriva il comunicato.", tag: open ? `${open} ${open === 1 ? "previsione pubblicata" : "previsioni pubblicate"}` : sillyOpen ? `${sillyOpen} ${sillyOpen === 1 ? "sedile ancora aperto" : "sedili ancora aperti"}` : "Mercato 2027 chiuso" },
    { id: "aero", sec: "giochi", title: "Drag vs Downforce", sub: "Prepara la vettura per la pista del weekend: ala posteriore e altezza da terra.", tag: null },
    { id: "circuit", sec: "giochi", title: "Circuit Challenge", sub: "Riconosci il circuito da un pezzo di pista, in 6 tentativi.", tag: null },
    { id: "lights", sec: "giochi", title: "Lights Out", sub: "Cinque luci rosse: tocca appena si spengono. Da solo o in due.", tag: null },
    { id: "cross", sec: "giochi", title: "Cruciverba", sub: "Ogni lunedì uno schema nuovo sulle gare, in tre difficoltà.", tag: null },
    { id: "train", sec: "giochi", title: "Allenamento", sub: "Leggi la spiegazione e trova la parola giusta: 8 domande, al tuo livello.", tag: null },
    { id: "setup", sec: "weekend", title: "Scanner dell'assetto", sub: "Prove libere vere: chi ha scaricato l'ala, chi cerca carico e chi ha già fatto la simulazione di gara.", tag: "Prove libere · dati veri" },
    { id: "strategy", sec: "weekend", title: "Tire Strategy Predictor", sub: "Disegna mescole e soste della prossima gara: punti contro la strategia del vincitore.", tag: stratTag },
    { id: "deg", sec: "weekend", title: "Degrado gomme", sub: "Quanto perde ogni gomma a ogni giro e quando arriva il crollo.", tag: live && live.type === "RACE" ? liveSrcLabel(live) : "Gare vere 2026" },
    { id: "mates", sec: "weekend", title: "Compagni a confronto", sub: "Stessa macchina, chi va più forte? L'indice Over-Driving e i testa a testa del 2026.", tag: "Dati veri 2026" },
    { id: "bluff", sec: "weekend", title: "Rilevatore di bluff", sub: "Radio contro tempi: le gomme sono davvero finite o è un bluff per ingannare gli altri?", tag: isOf1Live(live) ? "Radio vere · " + OF1_SRC : isDemoLive(live) ? "Prova DEMO (simulata)" : "Durante la gara" },
    { id: "guide", sec: "tracciati", title: "Guida 2D dei tracciati", sub: "Tocca le curve: marcia, velocità, punto di staccata, rischio di bloccaggio e il momento storico B&T.", tag: "Dati veri" },
    { id: "clash", sec: "tracciati", title: "Circuit Spec Clash", sub: "Due piste a confronto: Safety Car, sorpassi, frenate, gas a tavoletta e carico aerodinamico.", tag: null },
    { id: "trackside", sec: "tracciati", title: "Trackside · Singapore", sub: "La vista in 3D da ogni posto del GP di Singapore: tribuna, fila e sedile. Di I Built Things, col suo permesso.", tag: null },
    { id: "ghost", sec: "analisi", title: `Ghost Lap · qualifiche di ${(ghostForNow(races, nowMs()) || ghostSessions()[0] || [null, "Baku"])[1]}`, sub: "Due giri veri a confronto: velocità, frenate e replay 2D di ogni curva.", tag: "Dati veri" },
    // Idee di Edoardo del 3-6/10 (documento "Idee nuove"): per ora solo annunciate (18/10: "creale ma mettile come in arrivo").
    ...GARAGE_SOON.map(([id, title, sub]) => ({ id, sec: "soon", title, sub, soon: true })),
  ].map(t => ({ ...t, short: LENS_SHORT[t.id] || t.title }));
  const lens = LENS_ORDER.map(id => tiles.find(t => t.id === id)).filter(Boolean).concat(tiles.filter(t => !LENS_ORDER.includes(t.id)));
  const pickView = v => { setView(v); local.set("bt-garage-view", v); fx.play("tick"); };
  const choose = t => { lastPick.current = t; fx.play("tick"); fx.buzz("select"); setPick(t); };
  const play = () => { const t = pick; setPick(null); if (t && !t.soon) { fx.play("go"); setGame(t.id); } };
  // 6/12 (Edoardo): un tocco apre subito il gioco (quelli in arrivo aprono il pannello); tenuto premuto, il pannello.
  const openTile = t => { if (!t) return; if (t.soon) { choose(t); return; } lastPick.current = t; fx.play("go"); fx.buzz("select"); setGame(t.id); };
  const shown = pick || lastPick.current;   // il foglio scende col contenuto di prima
  const secOf = id => GARAGE_SECTIONS.find(x => x.id === id) || GARAGE_SECTIONS[0];
  return (
    <div className="glens" data-garage-screen="" data-garage-mode={view} style={{ position: "relative", height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <style>{LENS_CSS}</style>
      <div className="head">
        <div style={{ minWidth: 0 }}>
          <h1>GARAGE</h1>
          <p>Giochi e strumenti B&T per sfidare i tuoi riflessi e capire la F1 da vicino.</p>
        </div>
        <div className="views" role="group" aria-label="Come vedere il Garage">
          <button type="button" data-garage-view="griglia" aria-pressed={view === "griglia"} aria-label="Vista a griglia" onClick={() => pickView("griglia")}><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="2" width="6" height="6" rx="2" /><rect x="10" y="2" width="6" height="6" rx="2" /><rect x="2" y="10" width="6" height="6" rx="2" /><rect x="10" y="10" width="6" height="6" rx="2" /></svg></button>
          <button type="button" data-garage-view="lista" aria-pressed={view === "lista"} aria-label="Vista a elenco" onClick={() => pickView("lista")}><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 4h10M6 9h10M6 14h10M2 4h.5M2 9h.5M2 14h.5" /></svg></button>
        </div>
      </div>
      {view === "lista" ? (
        <div className="list scrollcol" data-garage-list="" data-scroll-key="garage-lista">
          {GARAGE_SECTIONS.map(sec => {
            const items = tiles.filter(t => t.sec === sec.id);
            return items.length ? <React.Fragment key={sec.id}>
              <h2>{sec.label}</h2>
              {items.map(t => (
                <button key={t.id} type="button" className="li" {...(t.soon ? { "data-soon": t.id } : { "data-game": t.id, "data-garage-row": t.sec })} {...rowHold.bind(() => openTile(t), () => choose(t))}>
                  <Swatch t={t} />
                  <div style={{ minWidth: 0 }}><b>{t.title}</b><span>{t.soon ? "In arrivo" : secOf(t.sec).label}</span>{t.tag && !t.soon && <span className="tg" style={{ display: "block" }}>{t.tag}</span>}</div>
                </button>
              ))}
            </React.Fragment> : null;
          })}
        </div>
      ) : <>
        <div className="legend" aria-hidden="true">
          {GARAGE_SECTIONS.map(sec => <span key={sec.id}><i style={sec.id === "soon" ? { border: "1px dashed var(--g-faint)" } : { background: `var(--cat-${sec.id})` }} />{sec.label}</span>)}
        </div>
        <GarageLente items={lens} onPick={openTile} onPeek={choose} />
      </>}
      <div className={"scrim" + (pick ? " on" : "")} onClick={closeSheet} />
      <section className={"sheet" + (pick ? " on" : "")} data-garage-sheet={pick ? pick.id : undefined} role="dialog" aria-modal="true" aria-hidden={pick ? "false" : "true"} aria-labelledby="garageSheetT">
        <div className="grab" />
        {shown && <>
          <div className="sh"><Swatch t={shown} /><div style={{ minWidth: 0 }}><small>{shown.soon ? "In arrivo" : secOf(shown.sec).label}</small><h3 id="garageSheetT">{shown.title}</h3></div></div>
          <p>{shown.sub}</p>
          {shown.soon ? <p className="tg">Lo trovi qui quando arriva con un aggiornamento dell'app.</p> : shown.tag && <p className="tg">{shown.tag}</p>}
          {pick && (shown.soon
            ? <button ref={goRef} type="button" className="go soon" onClick={closeSheet}>Chiudi</button>
            : <button ref={goRef} type="button" className="go" data-garage-go={shown.id} onClick={play}>Gioca</button>)}
        </>}
      </section>
    </div>
  );
}

export default GarageScreen;
