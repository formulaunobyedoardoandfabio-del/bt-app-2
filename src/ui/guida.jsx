// Giro guidato e Enzo (15/11, Edoardo): il pallino che mostra l'app muovendosi davvero tra le schede.
// - useSpot: trova il pezzo da mostrare (il primo selettore che c'è), lo porta sullo schermo e lo segue.
// - AppGuide: giro guidato a tappe in tutta l'app. Ogni tappa apre la sua scheda (onGo), evidenzia il pezzo, il testo
//   si scrive mentre lo leggi e il pallino (bianco sul fondo scuro) vola vicino al pezzo e lo guarda. Le tappe con un
//   pezzo che non c'è (es. ospite) si saltano da sole; finché il pezzo non è trovato il riquadro del testo non si vede.
// - EnzoChat: Enzo, l'assistente svogliato, nel foglio dal basso (13/12): risponde con i dati veri dell'app
//   (src/logic/enzo-brain.js) e con il copione (src/logic/enzo.js); quando ti porta in una scheda il pezzo si illumina.
// - EnzoBubble: il pallino di Enzo in Home che lo apre.
// - DuoGuide: le novità raccontate da Dot ed Enzo insieme (bottone Novità in Home).
// Solo transform/opacity; con "Rimuovi animazioni" niente voli e niente scrittura.
import React, { useEffect, useRef, useState } from "react";
import { LiveOrb, SpringInput, StreamReply, TypeText } from "./effetti";
import Suggest from "../logic/enzo-suggest";
import Enzo from "../logic/enzo";
import Brain from "../logic/enzo-brain";
import Subject from "../logic/enzo-subject";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FONT = "'Manrope', 'Work Sans', system-ui, sans-serif";
// 15/11: il pallino che galleggia mentre esplori (su e giù piano; fermo con "Rimuovi animazioni")
const BOB_CSS = "@keyframes btDotBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}.bt-dot-bob{animation:btDotBob 2.6s ease-in-out infinite}@media (prefers-reduced-motion: reduce){.bt-dot-bob{animation:none}}";

export function useSpot(sel, key, block = "center", pad = null) {
  const [st, setSt] = useState({ rect: null, missing: false });
  useEffect(() => {
    setSt({ rect: null, missing: false });
    if (!sel) return undefined;
    const list = Array.isArray(sel) ? sel : [sel];
    let el = null, tries = 0, alive = true, tm = 0;
    const measure = () => { if (!alive || !el) return; const r = el.getBoundingClientRect(); setSt(s => (s.rect && Math.abs(s.rect.top - r.top) < 1 && Math.abs(s.rect.left - r.left) < 1 && Math.abs(s.rect.width - r.width) < 1 ? s : { rect: { left: r.left, top: r.top, width: r.width, height: r.height }, missing: false })); };
    const find = () => {
      if (!alive) return;
      // il primo pezzo che c'è e si vede (non nascosto: larghezza > 0)
      el = list.map(q => document.querySelector(q)).find(e => e && e.getBoundingClientRect().width > 0) || null;
      if (el) {
        const old = el.style.scrollMarginTop, oldB = el.style.scrollMarginBottom;
        el.style.scrollMarginTop = block === "start" ? "96px" : old;   // sotto la barra in alto
        // pad(el) → { top, bottom }: spazio occupato da Enzo su un bordo; centrando il margine il pezzo va al centro del posto libero
        const pd = pad ? pad(el) : null;
        if (pd) { el.style.scrollMarginTop = (pd.top || 0) + "px"; el.style.scrollMarginBottom = (pd.bottom || 0) + "px"; }
        try { el.scrollIntoView({ block, behavior: reduced() ? "auto" : "smooth" }); } catch (e) { /* vecchi browser */ }
        el.style.scrollMarginTop = old; el.style.scrollMarginBottom = oldB;
        measure(); tm = setInterval(measure, 250); return;
      }
      if (++tries > 14) { setSt({ rect: null, missing: true }); return; }
      tm = setTimeout(find, 150);
    };
    tm = setTimeout(find, 120);
    window.addEventListener("resize", measure);
    return () => { alive = false; clearTimeout(tm); clearInterval(tm); window.removeEventListener("resize", measure); };
  }, [key]);
  return st;
}

const vw = () => (typeof window !== "undefined" ? window.innerWidth : 390);
const vh = () => (typeof window !== "undefined" ? window.innerHeight : 800);

// where: dove si trova l'app (vista e scheda). Tocchi il pezzo acceso → resta solo il pallino che galleggia e guarda
// i tuoi tocchi; quando torni dove eri (esci dalla scheda che hai aperto) torna il riquadro del testo.
export function AppGuide({ steps, onGo, onDone, onRegister = null, useBack = null, where = "" }) {
  const [explore, setExplore] = useState(null);   // { where0, left }
  const [i, setI] = useState(0);
  const step = steps[i] || {};
  const last = i >= steps.length - 1;
  const next = () => (last ? onDone() : setI(v => v + 1));
  if (useBack) useBack(!explore, onDone);   // 15/11: mentre esplori, il tasto indietro torna indietro nell'app
  useEffect(() => { if (onGo) onGo(step); }, [i]);
  const { rect, missing } = useSpot(explore ? null : step.sel, explore ? -1 - i : i);
  useEffect(() => { if (missing && step.sel && !explore) next(); }, [missing]);
  useEffect(() => {
    if (!explore) return;
    if (where !== explore.where0 && !explore.left) setExplore({ ...explore, left: true });
    else if (explore.left && where === explore.where0) setExplore(null);
  }, [where]);
  const pad = step.pad == null ? 8 : step.pad;
  const box = rect ? { x: rect.left - pad, y: rect.top - pad, w: rect.width + pad * 2, h: rect.height + pad * 2 } : null;
  const low = box ? box.y + box.h / 2 > vh() * 0.5 : false;
  const orbAt = box ? { x: Math.max(8, Math.min(vw() - 52, box.x + box.w - 26)), y: box.y > 70 ? box.y - 52 : Math.min(vh() - 52, box.y + box.h + 8) } : { x: vw() / 2 - 22, y: vh() * 0.22 };
  const look = box ? { x: box.x + box.w / 2, y: box.y + box.h / 2 } : null;
  const fly = reduced() ? "none" : "transform 420ms cubic-bezier(.2,.8,.2,1)";
  const holeRef = useRef(null);
  holeRef.current = !explore && box ? { box, where } : null;
  useEffect(() => {
    // 15/11: un tocco sul riquadro del giro (Avanti, Indietro, Salta) non è mai un tocco sul pezzo, anche se il
    // riquadro gli sta sopra (prima Avanti faceva partire l'esplorazione e spariva)
    const h = e => { const c = holeRef.current; if (!c) return; if (e.target && e.target.closest && e.target.closest("[data-app-guide]")) return; const b = c.box; if (e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h) setExplore({ where0: c.where, left: false }); };
    document.addEventListener("pointerdown", h, true);
    return () => document.removeEventListener("pointerdown", h, true);
  }, []);
  if (explore) return (
    <div data-app-guide="" data-tour-exploring="" style={{ position: "fixed", right: 14, bottom: 96, zIndex: 95, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <style>{BOB_CSS}</style>
      <div className="bt-dot-bob" data-tour-float=""><LiveOrb size={46} label="Pallino guida: ti guarda mentre esplori" /></div>
      <button type="button" data-tour-resume="" onClick={() => setExplore(null)} style={{ minHeight: 36, padding: "0 10px", borderRadius: 18, background: "#F4F4F5", border: "none", fontFamily: FONT, fontWeight: 700, fontSize: 12, color: "#0B0B0C", boxShadow: "0 6px 18px rgba(0,0,0,.4)" }}>Torna al giro</button>
    </div>
  );
  // fuori dal pezzo acceso i tocchi si fermano (4 bordi trasparenti); dentro passano all'app e si esplora
  const W = vw(), H = vh();
  const blockers = box ? [[0, 0, W, Math.max(0, box.y)], [0, box.y + box.h, W, Math.max(0, H - box.y - box.h)], [0, box.y, Math.max(0, box.x), box.h], [box.x + box.w, box.y, Math.max(0, W - box.x - box.w), box.h]] : [[0, 0, W, H]];
  return (
    <div data-app-guide="" data-guest-tour={i + 1} style={{ position: "fixed", inset: 0, zIndex: 95, pointerEvents: "none" }}>
      {blockers.map((b, k) => <div key={k} aria-hidden="true" style={{ position: "absolute", left: b[0], top: b[1], width: b[2], height: b[3], pointerEvents: "auto" }} />)}
      {box ? <div data-tour-spot="on" aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)`, borderRadius: step.r || 16, boxShadow: "0 0 0 3000px rgba(0,0,0,.74)", outline: "2px solid rgba(255,255,255,.9)", transition: fly }} />
        : <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.74)" }} />}
      <div data-tour-orb-wrap="" style={{ position: "absolute", left: 0, top: 0, transform: `translate(${orbAt.x}px, ${orbAt.y}px)`, transition: fly, pointerEvents: "none" }}>
        <LiveOrb size={44} data-tour-orb="" lookAt={look} interactive={!look} label="Pallino guida" />
      </div>
      {(rect || !step.sel) && <div role="dialog" aria-label="Giro guidato" style={{ position: "absolute", pointerEvents: "auto", left: 16, right: 16, ...(low ? { top: 24 } : { bottom: 24 }), boxSizing: "border-box", padding: 18, borderRadius: 22, background: "#F4F4F5", color: "#0B0B0C", fontFamily: FONT, boxShadow: "0 14px 40px rgba(0,0,0,.45)" }}>
        <div data-tour-count="" style={{ fontSize: 12.5, fontWeight: 700, color: "#52525B" }}>{i + 1} di {steps.length}{step.area ? " · " + step.area : ""}</div>
        <div style={{ marginTop: 4, fontSize: 20, lineHeight: "24px", fontWeight: 800 }}>{step.title}</div>
        <div data-tour-text="" style={{ marginTop: 6, minHeight: 44, fontSize: 14.5, lineHeight: "21px", fontWeight: 500, color: "#3F3F46" }}><TypeText key={i} text={step.text || ""} cps={45} cursorColor="#0B0B0C" /></div>
        <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" data-tour-skip="" onClick={onDone} style={{ minHeight: 44, padding: "0 10px", background: "none", border: "none", fontFamily: FONT, fontWeight: 700, fontSize: 14, color: "#52525B" }}>Salta</button>
          <span style={{ flex: 1 }} />
          {i > 0 && <button type="button" data-tour-prev="" onClick={() => setI(v => Math.max(0, v - 1))} style={{ minHeight: 44, padding: "0 14px", borderRadius: 12, background: "transparent", border: "1px solid #D4D4D8", fontFamily: FONT, fontWeight: 700, fontSize: 14, color: "#0B0B0C" }}>Indietro</button>}
          {last && onRegister ? <>
            <button type="button" data-tour-done="" onClick={onDone} style={{ minHeight: 44, padding: "0 12px", borderRadius: 12, background: "transparent", border: "1px solid #D4D4D8", fontFamily: FONT, fontWeight: 700, fontSize: 13.5, color: "#0B0B0C" }}>Continua a guardare</button>
            <button type="button" data-tour-register="" onClick={onRegister} style={{ minHeight: 44, padding: "0 16px", borderRadius: 12, background: "#0B0B0C", border: "none", fontFamily: FONT, fontWeight: 800, fontSize: 14, color: "#fff" }}>Registrati</button>
          </> : <button type="button" data-tour-next="" data-tour-done={last ? "" : undefined} onClick={next} style={{ minHeight: 44, padding: "0 18px", borderRadius: 12, background: "#0B0B0C", border: "none", fontFamily: FONT, fontWeight: 800, fontSize: 14, color: "#fff" }}>{last ? "Fine" : "Avanti"}</button>}
        </div>
      </div>}
    </div>
  );
}

// 15/11 (Edoardo): dal registro delle novità l'app va alla funzione e la indica per un attimo: un anello che si accende,
// resta e sparisce (solo opacity; il pezzo si porta sullo schermo). Pezzo che non c'è: niente anello.
const FLASH_CSS = "@keyframes btFlash{0%{opacity:0}12%{opacity:1}72%{opacity:1}100%{opacity:0}}.bt-flash{animation:btFlash 2.6s ease-out forwards}@media (prefers-reduced-motion: reduce){.bt-flash{animation:none}}";
export function FlashSpot({ sel, onDone, accent = "#E10600" }) {
  const { rect, missing } = useSpot(sel, sel, "center");
  // l'anello si accende quando il pezzo ha smesso di scorrere (sennò insegue lo scorrimento)
  const [steady, setSteady] = useState(false);
  useEffect(() => {   // useSpot cambia rect solo quando il pezzo si muove: fermo per 400 ms = arrivato
    if (!rect) return undefined;
    setSteady(false);
    const t = setTimeout(() => setSteady(true), 400);
    return () => clearTimeout(t);
  }, [rect]);
  useEffect(() => { if (missing) onDone(); }, [missing]);
  useEffect(() => { if (!steady) return undefined; const t = setTimeout(onDone, 2600); return () => clearTimeout(t); }, [steady]);
  if (!rect || !steady) return null;
  return (
    <div data-flash-spot="" aria-hidden="true" className="bt-flash" style={{ position: "fixed", left: 0, top: 0, zIndex: 94, width: rect.width + 12, height: rect.height + 12, transform: `translate(${rect.left - 6}px, ${rect.top - 6}px)`, borderRadius: 16, border: `3px solid ${accent}`, boxShadow: `0 0 0 6px ${accent}40, 0 0 28px ${accent}80`, pointerEvents: "none" }}>
      <style>{FLASH_CSS}</style>
    </div>
  );
}

// 15/11 (Edoardo): bottone Novità in Home. Dot (il pallino bianco del giro guidato) ed Enzo (rosso) raccontano insieme
// le novità, come un mini giro guidato a parte, con qualche battuta e qualche litigata tra loro. Ogni battuta può aprire
// una scheda (onGo, come il giro guidato) e illuminare un pezzo: chi parla è più grande e guarda il pezzo, l'altro
// guarda chi parla. steps: [{ who: "dot" | "enzo", text, tab | view, sel, r }]. Un pezzo che non c'è: si parla lo stesso.
export function DuoGuide({ steps, onGo, onDone, useBack = null, accent = "#E10600" }) {
  const [i, setI] = useState(0);
  const step = steps[i] || {};
  const last = i >= steps.length - 1;
  const next = () => (last ? onDone() : setI(v => v + 1));
  if (useBack) useBack(true, onDone);
  useEffect(() => { if (onGo) onGo(step); }, [i]);
  // stesso pezzo della battuta prima: non si cerca di nuovo (niente lampo)
  const spotKey = (step.view || step.tab || "") + "|" + [].concat(step.sel || []).join(",");
  const { rect, missing } = useSpot(step.sel || null, spotKey);
  const pad = 8;
  const box = rect ? { x: rect.left - pad, y: rect.top - pad, w: rect.width + pad * 2, h: rect.height + pad * 2 } : null;
  const low = box ? box.y + box.h / 2 > vh() * 0.5 : false;
  const dotRef = useRef(null), enzoRef = useRef(null);
  const [eyes, setEyes] = useState({ dot: null, enzo: null });
  useEffect(() => {
    const c = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const tm = setTimeout(() => setEyes({ dot: c(dotRef.current), enzo: c(enzoRef.current) }), 80);
    return () => clearTimeout(tm);
  }, [i, low, !!box]);
  const dot = step.who !== "enzo";
  const target = box ? { x: box.x + box.w / 2, y: box.y + box.h / 2 } : null;
  const lookDot = dot ? target || eyes.enzo : eyes.enzo;
  const lookEnzo = dot ? eyes.dot : target || eyes.dot;
  const ready = !step.sel || !!rect || missing;   // il testo parte quando il pezzo è sullo schermo
  const fly = reduced() ? "none" : "transform 420ms cubic-bezier(.2,.8,.2,1)";
  const grow = reduced() ? "none" : "transform 260ms ease-out, opacity 260ms ease-out";
  const who = (on, ref, attr, orb) => (
    <div ref={ref} {...{ [attr]: "" }} data-speaking={on ? "" : undefined} style={{ flexShrink: 0, transformOrigin: "50% 100%", transform: on ? "scale(1)" : "scale(.78)", opacity: on ? 1 : 0.6, transition: grow }}>
      <div className="bt-dot-bob" style={attr === "data-duo-enzo" ? { animationDelay: "-1.3s" } : null}>{orb}</div>
    </div>
  );
  return (
    <div data-duo-guide="" data-duo-step={i + 1} style={{ position: "fixed", inset: 0, zIndex: 95 }}>
      <style>{BOB_CSS}</style>
      {box ? <div data-duo-spot="" aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)`, borderRadius: step.r || 16, boxShadow: "0 0 0 3000px rgba(0,0,0,.74)", outline: `2px solid ${dot ? "rgba(255,255,255,.9)" : accent}`, transition: fly, pointerEvents: "none" }} />
        : <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.74)" }} />}
      <div role="dialog" aria-label="Novità con Dot ed Enzo" style={{ position: "absolute", left: 12, right: 12, ...(low ? { top: 16 } : { bottom: 16 }), boxSizing: "border-box", padding: "10px 12px 12px", borderRadius: 22, background: "#0F0F12", border: "1px solid #2A2A30", boxShadow: "0 18px 44px rgba(0,0,0,.6)", fontFamily: FONT }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <span data-duo-count="" style={{ flex: 1, fontSize: 12.5, fontWeight: 700, color: "#8E8E96" }}>{i + 1} di {steps.length} · Novità</span>
          <button type="button" data-duo-skip="" onClick={onDone} style={{ minHeight: 44, padding: "0 6px", background: "none", border: "none", fontFamily: FONT, fontWeight: 700, fontSize: 14, color: "#8E8E96" }}>Salta</button>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginTop: 2 }}>
          {who(dot, dotRef, "data-duo-dot", <LiveOrb size={46} label="Dot" lookAt={lookDot} interactive={false} />)}
          <div data-duo-text="" data-duo-who={dot ? "dot" : "enzo"} aria-live="polite" style={{ flex: 1, minWidth: 0, minHeight: 92, boxSizing: "border-box", padding: "9px 12px 10px", borderRadius: dot ? "16px 16px 16px 4px" : "16px 16px 4px 16px", background: dot ? "#F4F4F5" : "#1B1B20", border: dot ? "1px solid #F4F4F5" : `1px solid ${accent}77`, color: dot ? "#0B0B0C" : "#fff", fontSize: 14.5, lineHeight: "21px", fontWeight: 500 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: dot ? "#52525B" : accent, marginBottom: 2 }}>{dot ? "Dot" : "Enzo"}</div>
            {ready && <TypeText key={i} text={step.text || ""} cps={45} cursorColor={dot ? "#0B0B0C" : accent} />}
          </div>
          {who(!dot, enzoRef, "data-duo-enzo", <LiveOrb size={46} variant="red" label="Enzo" lookAt={lookEnzo} interactive={false} />)}
        </div>
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ flex: 1 }} />
          {i > 0 && <button type="button" data-duo-prev="" onClick={() => setI(v => Math.max(0, v - 1))} style={{ minHeight: 44, padding: "0 14px", borderRadius: 12, background: "transparent", border: "1px solid #3A3A42", fontFamily: FONT, fontWeight: 700, fontSize: 14, color: "#fff" }}>Indietro</button>}
          <button type="button" data-duo-next="" data-duo-done={last ? "" : undefined} onClick={next} style={{ minHeight: 44, padding: "0 18px", borderRadius: 12, background: dot ? "#F4F4F5" : accent, border: "none", fontFamily: FONT, fontWeight: 800, fontSize: 14, color: dot ? "#0B0B0C" : "#fff" }}>{last ? "Fine" : "Avanti"}</button>
        </div>
      </div>
    </div>
  );
}

// 13/12 (disegno nuovo di Edoardo): Enzo in un foglio dal basso. Risponde solo con i dati veri dell'app
// (src/logic/enzo-brain.js, niente AI): prima i passi veri che fa il codice ("Sto pensando…", uno ogni 250 ms, tutti
// insieme con "Rimuovi animazioni"; "Ferma" si ferma e tiene quello che c'è), poi la risposta e la fonte. Quando ti
// porta in una scheda il foglio si fa piccolo e si sposta, così il pezzo acceso si vede. La faccia è sempre la sua
// (LiveOrb rossa). Si chiude con la X (con la frase di congedo), con Esc, con il tasto indietro o toccando fuori.
const TITLE = "'Titillium Web', sans-serif";
const SHEET = "#141417", CARD = "#1c1c21", EDGE = "#26262c", MUTED = "#8e8e96", AMBER = "#F5B83D";
const STEP_MS = 250;
const ENZO_CSS = "[data-enzo-list]>*{flex-shrink:0}"   // i pezzi della chat non si schiacciano: scorre la lista
  + "@keyframes btEnzoIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}.bt-enzo-in{animation:btEnzoIn .22s ease-out both}"
  + "@keyframes btEnzoPulse{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.4);opacity:0}}.bt-enzo-pulse{animation:btEnzoPulse 2.2s ease-out infinite}"
  // la luce intorno alla pillola dei pensieri: un quadrato grande con la sfumatura, che gira dentro la forma ritagliata
  + "@keyframes btThinkSpin{to{transform:translate(-50%,-50%) rotate(1turn)}}.bt-think-spin{position:absolute;left:50%;top:50%;width:460px;height:460px;transform:translate(-50%,-50%);background:conic-gradient(from 0deg,transparent 0 48%,#2F6BFF 66%,#8FA8FF 82%,#E3D4FF 94%,#fff 98%,transparent 100%);animation:btThinkSpin 1.7s linear infinite}"
  + "@keyframes btThinkDot{0%,60%,100%{transform:scale(.7);opacity:.35}30%{transform:scale(1.15);opacity:1}}.bt-think-dot{animation:btThinkDot 1s ease-in-out infinite}"
  + "@keyframes btThinkWide{from{transform:scaleX(.45)}to{transform:none}}.bt-think-wide{transform-origin:0 50%;animation:btThinkWide .32s cubic-bezier(.2,.8,.2,1) both}"
  + "[data-enzo-pill]:focus-within{border-color:#4b4b56 !important}"
  + "@media (prefers-reduced-motion: reduce){.bt-think-spin,.bt-think-dot,.bt-think-wide{animation:none}.bt-enzo-in{animation:none}.bt-enzo-pulse{animation:none;opacity:0}}";
const ICONS = {
  pulse: "M3 12h4l3-8 4 16 3-8h4",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4",
  clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0z",
  news: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  chat: "M4 5h16v11H9l-5 4z",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",
  clip: "M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  send: "M12 19V5M5 12l7-7 7 7",
  close: "M6 6l12 12M18 6L6 18",
  chev: "M6 15l6-6 6 6",
  cal: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4",
  code: "M4 7l5 5-5 5M12 17h8",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
};
const Ico = ({ d, size = 16, color = "currentColor" }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[d]} /></svg>;
// Cose che so fare: q = la domanda che fa il riquadro (soon: arriva con gli allegati, job B)
const CHIPS = [
  { title: "Telemetria live", sub: "tempi, gomme, distacchi", icon: "pulse", color: "#6EA8FE", q: "Telemetria live" },
  { title: "Fanta F1", sub: "squadra, budget, leghe", icon: "trophy", color: AMBER, q: "Fanta F1" },
  { title: "Orari GP", sub: "in ora italiana", icon: "clock", color: "#FF6B6B", q: "Orari GP" },
  { title: "News", sub: "le ultime, con la fonte", icon: "news", color: "#C9C9D1", q: "News" },
  { title: "Community", sub: "la chat dei tifosi", icon: "chat", color: "#4ADE80", q: "Community" },
  { title: "Allega dall'app", sub: "squadra, classifiche, GP", icon: "image", color: "#C084FC", attach: true },
];
// 13/12 (Edoardo): solo per gli admin, se scrivono ESATTAMENTE un codice del terminale del Box Enzo lo esegue subito (stesse
// righe, stessi effetti: la logica è src/logic/terminal-run.js, la stessa di HackTerminal). Niente riquadro né modalità:
// ogni altra frase è un messaggio normale e non conta come codice sbagliato. App passa `terminal` solo agli admin.
const TERM_FG = "#3DFF7A", TERM_DIM = "rgba(61,255,122,.6)", TERM_RED = "#FF4D3D";
const termTone = t => (t === "red" ? TERM_RED : t === "ok" ? TERM_FG : t === "cmd" ? "#E8FFE9" : TERM_DIM);
const TERM_FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
function TermCard({ m }) {
  return (
    <div data-enzo-term="" className="bt-enzo-in" style={{ alignSelf: "stretch", background: "#030806", border: "1px solid rgba(61,255,122,.25)", borderRadius: 14, padding: "10px 12px" }}>
      {m.lines.map((l, i) => <div key={i} data-enzo-term-line="" data-tone={l[1]} style={{ fontFamily: TERM_FONT, fontSize: 12.5, lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-word", color: termTone(l[1]), fontWeight: l[1] === "ok" || l[1] === "red" ? 700 : 400 }}>{l[0]}</div>)}
      {m.video && <video data-enzo-term-video="" src="videos/presentazione.mp4" poster="videos/presentazione.jpg" controls playsInline style={{ display: "block", width: "100%", marginTop: 8, borderRadius: 8, background: "#000" }} />}
    </div>
  );
}
const NO_ATT = "Dall'app non ho niente da allegare per ora. Per una volta non è colpa mia.";
// 13/12 Enzo con l'AI (api/enzo-ai.js): solo per le domande che il cervello non sa. La pagina che l'AI può suggerire
// viene solo da questo elenco (le schede di enzo.js) e diventa un tasto.
const AI_STEPS = ["Cerco tra le cose che so fare", "Non la so: chiedo all'AI"];
const WIKI_STEP = "Cerco su Wikipedia";
const WIKI_SRC = "Fonte: Wikipedia (CC BY-SA)";
const AI_GO = { telemetry: "Apri la telemetria", fanta: "Apri il Fanta", news: "Apri le notizie", community: "Apri la Community" };
const AI_LIMIT = "Oggi all'AI ho già chiesto 60 cose per te: basta così, anche lei ha diritto al riposo. Senza AI ti dico solo orari, classifiche, notizie e il Fanta.";
const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

// La faccia di Enzo di adesso (la stessa del foglio), piccola: per chi apre Enzo da un altro punto dell'app
export function EnzoFace({ size = 28 }) {
  return <LiveOrb size={size} variant="red" label="Enzo" interactive={false} />;
}

function GpCard({ card, accent }) {
  return (
    <div data-enzo-card="gp" className="bt-enzo-in" style={{ alignSelf: "stretch", background: CARD, border: `1px solid ${EDGE}`, borderRadius: 18, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 14px 12px" }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: accent + "22", border: `1px solid ${accent}55` }}><Ico d="cal" size={18} color={accent} /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: TITLE, fontStyle: "italic", fontWeight: 900, fontSize: 17, color: "#fff" }}>{card.title}</div>
          <div style={{ fontSize: 12, color: MUTED }}>{card.sub ? card.sub + " · " : ""}ora italiana</div>
        </div>
        {card.sprint && <span style={{ flexShrink: 0, padding: "3px 7px", borderRadius: 6, background: AMBER, color: "#1A1400", fontSize: 11, fontWeight: 800 }}>SPRINT</span>}
      </div>
      {card.rows.map(r => (
        <div key={r.key} data-enzo-session={r.key} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 14px", borderTop: `1px solid ${EDGE}` }}>
          <div style={{ width: 34, textAlign: "center", flexShrink: 0 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: MUTED }}>{r.dow}</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: "#fff", lineHeight: 1.1 }}>{r.day}</div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: "#fff" }}>{r.name}</div>
            <div style={{ fontSize: 12.5, color: MUTED }}><b style={{ color: "#fff" }}>{r.time}</b> ora italiana{r.started ? " · già iniziata" : ""}</div>
          </div>
        </div>
      ))}
      <div style={{ padding: "10px 14px 12px", borderTop: `1px solid ${EDGE}`, fontSize: 11.5, color: MUTED }}>Orari ufficiali del weekend. Possono ancora cambiare.</div>
    </div>
  );
}

function NewsCard({ card, onOpen }) {
  return (
    <div data-enzo-card="news" className="bt-enzo-in" style={{ alignSelf: "stretch", display: "flex", flexDirection: "column", gap: 8 }}>
      {card.items.map(x => (
        <button key={x.id} type="button" data-enzo-news={x.id} disabled={!onOpen} onClick={() => onOpen && onOpen(x.id)} style={{ textAlign: "left", padding: "11px 13px", borderRadius: 14, background: CARD, border: `1px solid ${EDGE}`, color: "#fff", fontFamily: FONT }}>
          <div style={{ fontSize: 14, fontWeight: 800, lineHeight: "19px" }}>{x.title}</div>
          {x.author && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 2 }}>{x.author}</div>}
          {x.first && <div style={{ fontSize: 13, lineHeight: "18px", color: "#D4D4D8", marginTop: 4 }}>{x.first}</div>}
        </button>
      ))}
    </div>
  );
}

// "Enzo fa i conti": i numeri veri del Fanta in un blocco a spaziatura fissa, scritto veloce (fermo con Rimuovi animazioni)
function CalcCard({ card, accent }) {
  const [done, setDone] = useState(reduced());
  const text = card.lines.join("\n");
  return (
    <div data-enzo-card="calc" className="bt-enzo-in" style={{ alignSelf: "stretch", background: CARD, border: `1px solid ${EDGE}`, borderRadius: 16, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px" }}>
        <span style={{ width: 32, height: 32, borderRadius: 10, background: "#26262c", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico d="code" size={16} color="#C9C9D1" /></span>
        <span style={{ flex: 1, fontSize: 14, fontWeight: 800, color: "#fff" }}>Enzo fa i conti</span>
        <span data-enzo-calc-state={done ? "done" : "typing"} style={{ padding: "3px 9px", borderRadius: 10, background: done ? "#4ADE8022" : AMBER + "22", color: done ? "#4ADE80" : AMBER, fontSize: 11.5, fontWeight: 800 }}>{done ? "Fatto" : "Scrive"}</span>
      </div>
      <pre data-enzo-calc="" style={{ margin: 0, padding: "12px 14px", background: "#0e0e11", borderTop: `1px solid ${EDGE}`, color: "#D4D4D8", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 12.5, lineHeight: "19px", overflowX: "auto", whiteSpace: "pre" }}>
        <TypeText text={text} cps={240} cursorColor={accent} onDone={() => setDone(true)} />
      </pre>
    </div>
  );
}

// "Enzo chiede l'accesso": cosa succederà, e due tasti. Niente succede prima di Conferma. Gli ospiti vedono Accedi.
function ActionCard({ m, accent, onConfirm, onCancel, onLogin, onNav }) {
  const ac = m.a.action, st = m.st || "ask", used = m.used != null ? m.used : ac.used;
  const btn = (primary, extra) => ({ minHeight: 44, padding: "0 18px", borderRadius: 22, fontFamily: FONT, fontWeight: 800, fontSize: 14.5, background: primary ? accent : "transparent", border: primary ? "none" : `1.5px solid ${EDGE}`, color: "#fff", ...extra });
  return (
    <div data-enzo-action={ac.kind} data-enzo-action-state={ac.needsLogin ? "login" : ac.atLimit ? "limit" : st} className="bt-enzo-in" style={{ alignSelf: "stretch", background: CARD, border: `1px solid ${EDGE}`, borderRadius: 18, padding: "14px 14px 12px" }}>
      <div style={{ fontFamily: TITLE, fontStyle: "italic", fontWeight: 900, fontSize: 16, color: "#fff" }}>{ac.title}</div>
      {ac.lines.map((l, i) => <div key={i} style={{ fontSize: 13.5, lineHeight: "19px", color: "#D4D4D8", marginTop: i ? 2 : 6 }}>{l}</div>)}
      {ac.counts && !ac.needsLogin && !ac.atLimit && <div data-enzo-acts="" style={{ fontSize: 11.5, color: MUTED, marginTop: 8 }}>Azioni di oggi: {used} su {ac.limit}</div>}
      {ac.needsLogin && <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button type="button" data-enzo-login="" onClick={onLogin} style={btn(true)}>Accedi</button>
        <button type="button" data-enzo-cancel="" onClick={onCancel} style={btn(false)}>Annulla</button>
      </div>}
      {ac.atLimit && ac.manual && <div style={{ marginTop: 12 }}>
        <button type="button" data-enzo-manual="" onClick={() => onNav(ac.manual)} style={btn(true)}>{ac.manual.label}</button>
      </div>}
      {!ac.needsLogin && !ac.atLimit && (st === "ask" || st === "busy") && <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button type="button" data-enzo-confirm="" disabled={st === "busy"} onClick={onConfirm} style={btn(true, st === "busy" ? { opacity: .6 } : null)}>Conferma</button>
        <button type="button" data-enzo-cancel="" disabled={st === "busy"} onClick={onCancel} style={btn(false)}>Annulla</button>
      </div>}
      {st === "done" && <div data-enzo-action-done="" style={{ marginTop: 10, fontSize: 13, fontWeight: 800, color: "#4ADE80" }}>Fatto</div>}
      {st === "fail" && <div style={{ marginTop: 10, fontSize: 13, fontWeight: 800, color: "#FF6B74" }}>Non è andata</div>}
      {st === "no" && <div style={{ marginTop: 10, fontSize: 13, fontWeight: 800, color: MUTED }}>Annullato</div>}
    </div>
  );
}

// Una voce del menu del modello: radio (menuitemradio), con il lucchetto se serve il Premium.
function ModelItem({ x, on, accent, onPick }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={on ? "true" : "false"} aria-label={x.aria || x.label} data-enzo-model={x.id} onClick={onPick} style={{ minHeight: 44, display: "flex", alignItems: "center", gap: 10, padding: "0 14px", background: "none", border: "none", color: "#fff", fontFamily: FONT, fontSize: 14, fontWeight: 700, textAlign: "left" }}>
      <span aria-hidden="true" style={{ width: 16, height: 16, flexShrink: 0, borderRadius: "50%", border: `2px solid ${on ? accent : "#52525B"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>{on && <span style={{ width: 8, height: 8, borderRadius: "50%", background: accent }} />}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block" }}>{x.label}</span>
        {x.sub && <span style={{ display: "block", fontSize: 11.5, fontWeight: 400, color: MUTED }}>{x.sub}</span>}
      </span>
      {x.lock && <span data-enzo-model-lock="" style={{ display: "flex", color: AMBER }}><Ico d="lock" size={14} /></span>}
    </button>
  );
}

// 27/12 (Edoardo: "falla diventare simile a quella di Gemini", video della ricerca AI di Google): mentre pensa, una pillola
// con una luce che le gira intorno; prima tre puntini, poi il passo vero che sta facendo e i cerchietti di dove sta
// guardando (dati dell'app, Wikipedia, AI: solo quelli usati davvero). Finito resta una riga piccola che, toccata, apre
// tutti i passi. Solo transform e opacity; con "Rimuovi animazioni" pillola ferma.
const DOTS_MS = 420;
// Di chi è ogni passo; un passo senza nome (per esempio le righe del server per gli admin) è di chi lavorava prima.
const sourcesOf = steps => steps.reduce((list, s) => [...list, /Wikipedia|^Trovato: /.test(s) ? "wiki" : /\bAI\b|^Risposta di /.test(s) ? "ai" : list[list.length - 1] || "app"], []);
const SRC_LOOK = {
  app: { bg: "#E10600", el: <Ico d="pulse" size={12} color="#fff" /> },
  wiki: { bg: "#fff", el: <span style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 13, lineHeight: 1, color: "#111" }}>W</span> },
  ai: { bg: "#3B5BFF", el: <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="#fff"><path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" /></svg> },
};
function SourceDots({ steps, ring }) {
  const kinds = [...new Set(sourcesOf(steps))];
  return <span aria-hidden="true" style={{ display: "flex", flexShrink: 0, paddingLeft: 7 }}>{kinds.map(k => <span key={k} data-enzo-think-src={k} className="bt-enzo-in" style={{ width: 22, height: 22, marginLeft: -7, boxSizing: "content-box", borderRadius: "50%", border: `2px solid ${ring}`, background: SRC_LOOK[k].bg, display: "flex", alignItems: "center", justifyContent: "center" }}>{SRC_LOOK[k].el}</span>)}</span>;
}
function ThinkCard({ m, onToggle }) {
  const run = m.state === "run", steps = m.a.steps.slice(0, m.n), now = steps[steps.length - 1] || m.a.steps[0];
  const [dots, setDots] = useState(() => run && !reduced());
  useEffect(() => { if (!dots) return undefined; const t = setTimeout(() => setDots(false), DOTS_MS); return () => clearTimeout(t); }, [dots]);
  const shape = "4px 22px 22px 22px", fill = { position: "absolute", borderRadius: shape };
  return (
    <div data-enzo-think={m.state} style={{ alignSelf: "stretch" }}>
      {run ? <button type="button" data-enzo-think-toggle="" data-enzo-think-pill={dots ? "dots" : "step"} aria-expanded={m.open ? "true" : "false"} aria-label={"Enzo sta pensando: " + now} onClick={onToggle} style={{ position: "relative", isolation: "isolate", maxWidth: "100%", minHeight: 44, minWidth: 68, display: "flex", alignItems: "center", gap: 10, margin: "4px 0", padding: dots ? "6px 16px" : "6px 10px 6px 16px", background: "none", border: "none", color: "#fff", fontFamily: FONT }}>
        <span key={dots ? "a" : "b"} aria-hidden="true" className={dots ? undefined : "bt-think-wide"} style={{ position: "absolute", inset: 0, zIndex: -1 }}>
          <span className="bt-think-glow" style={{ ...fill, inset: -3, overflow: "hidden", filter: "blur(7px)", opacity: .6 }}><i className="bt-think-spin" /></span>
          <span style={{ ...fill, inset: 0, overflow: "hidden", background: "#34343c" }}><i className="bt-think-spin" /></span>
          <span style={{ ...fill, inset: 1.5, background: CARD }} />
        </span>
        {dots && <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>{[0, 1, 2].map(i => <i key={i} className="bt-think-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "#fff", animationDelay: i * 160 + "ms" }} />)}</span>}
        <span key={now} data-enzo-step="" className={dots ? undefined : "bt-enzo-in"} style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14.5, fontWeight: 600, ...(dots ? { position: "absolute", width: 1, height: 1, opacity: 0 } : null) }}>{now}…</span>
        {!dots && <SourceDots steps={steps.length ? steps : [now]} ring={CARD} />}
      </button>
        : <button type="button" data-enzo-think-toggle="" aria-expanded={m.open ? "true" : "false"} onClick={onToggle} className="bt-enzo-in" style={{ maxWidth: "100%", minHeight: 44, display: "flex", alignItems: "center", gap: 8, padding: "0 4px", background: "none", border: "none", color: MUTED, fontFamily: FONT }}>
          {steps.length > 0 && <SourceDots steps={steps} ring={SHEET} />}
          <span style={{ fontSize: 13, fontWeight: 700 }}>{m.state === "stopped" ? "Fermato" : "Ho controllato"}</span>
          <span style={{ display: "flex", transform: m.open ? "none" : "rotate(180deg)" }}><Ico d="chev" size={14} /></span>
        </button>}
      {m.open && steps.length > 0 && <ol style={{ listStyle: "none", margin: 0, padding: "2px 4px 6px" }}>
        {steps.map((s, i) => (
          <li key={i} data-enzo-step="" className="bt-enzo-in" style={{ display: "flex", gap: 10, padding: "5px 0" }}>
            <span style={{ width: 26, display: "flex", justifyContent: "center", paddingTop: 2 }}><Ico d="bulb" size={14} color={AMBER} /></span>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: MUTED }}>Passo {i + 1}</div>
              <div style={{ fontSize: 13.5, color: "#fff" }}>{s}</div>
            </div>
          </li>
        ))}
      </ol>}
    </div>
  );
}
// La prima frase di una risposta di Wikipedia o dell'AI, se dopo c'è altro testo: è quella che risponde alla domanda.
const keyPhrase = m => {
  if (!m.a || !m.provider || m.provider === "app") return "";
  const text = m.a.text || "", hit = /^[^\n]{20,170}?[.!?](?=\s+[A-ZÀ-Ý0-9«"(])/.exec(text);
  return hit && text.length > hit[0].length + 40 ? hit[0] : "";
};

// getAttachments(): solo cose dell'app che esistono per chi scrive [{ kind, id?, label }]; onAction(azione) la fa davvero
// (solo dopo Conferma) e risponde { ok, text }; onNav(dove) apre una pagina e chiude Enzo; onLogin() apre l'accesso.
// 13/12 (Edoardo): pollice su o giù sotto ogni risposta di Enzo, motivazione facoltativa. Un voto per risposta.
const THUMB = { up: "M7 11v9H4v-9zM7 11l4-8c1.5 0 2.5 1 2.2 2.7L12.7 9H19a2 2 0 0 1 2 2.3l-1.2 6.5A2 2 0 0 1 17.8 19H7", down: "M17 13V4h3v9zM17 13l-4 8c-1.5 0-2.5-1-2.2-2.7l.5-3.3H5a2 2 0 0 1-2-2.3l1.2-6.5A2 2 0 0 1 6.2 5H17" };
const RATE_THANKS = "Grazie, lo dico a chi mi ha programmato.";
function EnzoRate({ m, accent, onSend }) {
  const [rating, setRating] = useState(""), [stage, setStage] = useState("pick"), [reason, setReason] = useState("");
  const send = skip => {
    if (stage === "busy") return;
    setStage("busy");
    Promise.resolve(onSend({ rating, reason: skip ? "" : reason, provider: m.provider || "app", intent: m.intent || "", question: m.q || "", answer: (m.a && ((m.a.card && m.a.card.lead) || m.a.text)) || "" }))
      .then(() => setStage("sent"), () => setStage("err"));
  };
  const btn = r => <button key={r} type="button" data-enzo-rate={r} aria-label={r === "up" ? "Risposta utile" : "Risposta non utile"} aria-pressed={rating === r} disabled={stage === "busy" || stage === "sent"} onClick={() => { setRating(r); if (stage === "pick") setStage("ask"); }}
    style={{ width: 44, height: 44, borderRadius: "50%", background: rating === r ? accent + "33" : "none", border: `1px solid ${rating === r ? accent : "transparent"}`, color: rating === r ? "#fff" : MUTED, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={THUMB[r]} /></svg>
  </button>;
  if (stage === "sent") return <div data-enzo-rate-thanks="" role="status" style={{ alignSelf: "flex-start", fontSize: 12.5, color: MUTED, padding: "0 4px" }}>{RATE_THANKS}</div>;
  return (
    <div data-enzo-rating="" style={{ alignSelf: "stretch", display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "flex", gap: 2, marginTop: -4 }}>{btn("up")}{btn("down")}</div>
      {(stage === "ask" || stage === "busy" || stage === "err") && <form data-enzo-rate-form="" onSubmit={e => { e.preventDefault(); send(false); }} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "8px 10px", borderRadius: 14, background: CARD, border: `1px solid ${EDGE}` }}>
        <input data-enzo-rate-reason="" value={reason} maxLength={300} onChange={e => setReason(e.target.value)} placeholder="Perché? (facoltativo)" aria-label="Perché? (facoltativo)" style={{ height: 40, padding: "0 4px", background: "none", border: "none", borderBottom: `1px solid ${EDGE}`, color: "#fff", fontFamily: FONT, fontSize: 14, outline: "none" }} />
        <div style={{ fontSize: 11.5, color: MUTED }}>Insieme al voto mandiamo la domanda e la risposta.</div>
        {stage === "err" && <div role="alert" style={{ fontSize: 12, color: "#FF6B74" }}>Non sono riuscito a mandarlo: riprova.</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" data-enzo-rate-send="" disabled={stage === "busy"} style={{ minHeight: 40, padding: "0 16px", borderRadius: 20, background: accent, border: "none", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 13.5 }}>Invia</button>
          <button type="button" data-enzo-rate-skip="" disabled={stage === "busy"} onClick={() => send(true)} style={{ minHeight: 40, padding: "0 14px", borderRadius: 20, background: "none", border: `1px solid ${EDGE}`, color: "#fff", fontFamily: FONT, fontWeight: 700, fontSize: 13.5 }}>Salta</button>
        </div>
      </form>}
    </div>
  );
}
// Altezze del foglio: circa 40%, 65% e 92% dello schermo. Si cambia trascinando la maniglia, con un tocco (gira tra le tre)
// o con le frecce; l'ultima scelta resta sul telefono.
const SNAPS = [0.4, 0.65, 0.92], SIZE_KEY = "bt-enzo-size", BAR_H = 60;
const loadSize = () => { try { const v = parseInt(window.localStorage.getItem(SIZE_KEY), 10); return v >= 0 && v < SNAPS.length ? v : 2; } catch (e) { return 2; } };
const saveSize = i => { try { window.localStorage.setItem(SIZE_KEY, String(i)); } catch (e) { /* niente */ } };
const SPOT_MS = 7000;   // quanto resta acceso il pezzo, poi il foglio torna com'era

export function EnzoChat({ raceToday = false, offline = false, onDemo, onClose, accent = "#E10600", getData = null, now = Date.now, onOpenArticle = null, useBack = null, start = null, getAttachments = null, onAction = null, onNav = null, onLogin = null, terminal = null, askAi = null, listModels = null, premium = false, adult = false, onPremium = null, modelPref = "", onModelPref = null, onRate = null, askWiki = null, onOpenUrl = null }) {
  const [size, setSizeS] = useState(loadSize), [drag, setDrag] = useState(0), [dock, setDock] = useState("bottom");
  const mineRef = useRef([]);
  const dragRef = useRef(null);
  const setSize = i => { setSizeS(i); saveSize(i); };
  const [shown, setShown] = useState(reduced());   // entra salendo dal basso
  const [msgs, setMsgs] = useState([]), [input, setInput] = useState(""), [flyUp, setFlyUp] = useState(false), [spot, setSpot] = useState(null), [leaving, setLeaving] = useState(false), [busy, setBusy] = useState(0);
  const [att, setAtt] = useState(null), [attList, setAttList] = useState(null);
  // Scelta del modello dell'AI (solo Premium): "auto" = la catena del server; altrimenti l'id di un fornitore.
  const [models, setModels] = useState([]), [pick, setPick] = useState(typeof modelPref === "string" && modelPref ? modelPref : "auto"), [menu, setMenu] = useState(false);
  const menuRef = useRef(false), pillRef = useRef(null), menuEl = useRef(null);
  menuRef.current = menu;
  const shownModels = models.filter(m => adult || !m.adult);   // Gemini: nascosto ai minorenni e a chi non ha la data di nascita
  const cur = premium ? shownModels.find(m => m.id === pick) : undefined;   // senza Premium vale sempre Automatico
  const chosen = cur ? cur.id : "";   // quello che parte col messaggio: solo se Premium e ancora disponibile
  const opening = useRef(false), awaiting = useRef(null);   // sto aspettando il nome o il codice di una lega
  const id = useRef(0), spotN = useRef(0), list = useRef(null), sheet = useRef(null), timer = useRef(0), gone = useRef(false), closeRef = useRef(null);
  const add = m => { const k = ++id.current; setMsgs(v => [...v, { ...m, id: k }]); return k; };
  const patch = (k, f) => setMsgs(v => v.map(m => (m.id === k ? { ...m, ...f(m) } : m)));
  const close = () => {
    if (gone.current) return;
    gone.current = true; clearTimeout(timer.current);
    if (reduced()) { onClose(); return; }
    setShown(false); setTimeout(onClose, 260);
  };
  closeRef.current = close;
  if (useBack) useBack(true, close);
  const aiSeq = useRef(0);
  const stop = () => { clearTimeout(timer.current); aiSeq.current += 1; if (busy) patch(busy, () => ({ state: "stopped", open: true })); setBusy(0); };
  const leave = text => {
    if (leaving) return;
    setLeaving(true); stop(); setSpot(null);
    const t = text || Enzo.closing();
    add({ who: "enzo", text: t });
    setTimeout(close, reduced() ? 0 : Math.min(6500, 1500 + t.length * 22));   // tempo per leggere
  };
  const finish = a => {
    if (!a.go || !onDemo) return;
    onDemo(a.go);
    setTimeout(() => { if (!gone.current) setSpot({ sel: a.go.sel, k: ++spotN.current }); }, 450);
  };
  const openAttach = () => {
    if (attList) { setAttList(null); return; }
    const list = getAttachments ? getAttachments() : [];
    if (!list.length) { add({ who: "enzo", text: NO_ATT }); return; }
    setAttList(list);
  };
  const confirmAction = m => {
    const ac = m.a.action;
    if (m.st === "busy" || m.st === "done" || m.st === "no") return;
    if (ac.nav) { if (onNav) onNav(ac.nav); return; }   // solo una pagina da aprire
    patch(m.id, () => ({ st: "busy" }));
    Promise.resolve(onAction ? onAction(ac) : { ok: false }).then(r => {
      if (gone.current) return;
      const ok = !!(r && r.ok);
      patch(m.id, x => ({ st: ok ? "done" : "fail", used: (x.used != null ? x.used : ac.used) + (ok && ac.counts ? 1 : 0) }));
      if (r && r.text) add({ who: "enzo", text: r.text });
    }, () => { if (!gone.current) patch(m.id, () => ({ st: "fail" })); });
  };
  const cancelAction = m => { patch(m.id, () => ({ st: "no" })); add({ who: "enzo", text: Brain.CANCEL }); };
  // Codice del terminale scritto da un admin (`terminal` arriva solo da lì): la riga va a terminal.run, la stessa funzione
  // di HackTerminal; l'eco è coi pallini come nel terminale, quindi il codice non resta scritto nella chat.
  const runTerm = q => {
    if (leaving) return;
    setSpot(null);
    const k = add({ who: "enzo", kind: "term", lines: [] });
    const io = { say: lines => patch(k, m => ({ lines: [...m.lines, ...lines].slice(-40) })), setState: () => {}, shake: () => {}, setVideo: v => { if (v) patch(k, () => ({ video: true })); }, opening, guard: () => {} };
    if (terminal.run(q, io)) setInput(""); else setMsgs(v => v.filter(m => m.id !== k));
  };
  // Wikipedia (it): per "chi / che cos'è ..." prima dell'AI, per le altre domande come ultima possibilità. Il testo è quello di
  // Wikipedia, intero; sotto, se il soggetto è nei dati dell'app, la riga dei dati veri. Sempre la fonte col link (CC BY-SA).
  const wikiAnswer = (r, q, steps) => {
    let facts = null;
    try { facts = Brain.appFacts(Subject.subjectOf(q) || r.title, getData ? getData() : {}); } catch (e) { facts = null; }
    return { steps: [...steps, "Trovato: " + r.title], text: r.text + (facts ? "\n\n" + facts.text : ""), sources: [{ label: WIKI_SRC, url: r.url }, ...(facts ? [{ label: "Dati: app Sector 4" }] : [])] };
  };
  // from = { k, steps } per continuare nello stesso fumetto; onMiss(k, steps) se Wikipedia non ha niente.
  const wikiNow = (q, from, onMiss) => {
    const k = from ? from.k : add({ who: "enzo", kind: "answer", a: { steps: [WIKI_STEP], text: "", sources: [] }, n: reduced() ? 1 : 0, state: "run", open: false, q, intent: "who_what", provider: "wikipedia" });
    const steps = [...(from ? from.steps : []), WIKI_STEP];
    patch(k, () => ({ a: { steps, text: "", sources: [] }, n: steps.length, state: "run" }));
    setBusy(k);
    const seq = ++aiSeq.current;
    Promise.resolve().then(() => askWiki(q)).catch(() => null).then(r => {
      if (gone.current || seq !== aiSeq.current) return;
      if (r && r.text && r.url) { patch(k, () => ({ a: wikiAnswer(r, q, steps), n: steps.length + 1, state: "done", open: false, provider: "wikipedia" })); setBusy(0); return; }
      onMiss(k, steps);
    });
  };
  const failAnswer = (k, steps, text, open = false) => { const a = { steps: [...steps, "Su Wikipedia non c'è niente"], text, sources: [] }; patch(k, () => ({ a, n: a.steps.length, state: "done", open, provider: "app" })); setBusy(0); };
  // I passi sono veri: "chiedo all'AI" resta finché il server non risponde; poi chi ha risposto (o che non ha risposto).
  const askAiNow = (q, squad, from) => {
    const k = from ? from.k : add({ who: "enzo", kind: "answer", a: { steps: AI_STEPS, text: "", sources: [] }, n: reduced() ? 2 : 1, state: "run", open: false, q, intent: "unknown", provider: "app" });
    const steps0 = from ? from.steps : AI_STEPS;
    if (from) patch(k, () => ({ a: { steps: steps0, text: "", sources: [] }, n: steps0.length, state: "run" }));
    setBusy(k);
    if (!reduced() && !from) timer.current = setTimeout(() => patch(k, () => ({ n: 2 })), STEP_MS);
    const seq = ++aiSeq.current;
    Promise.resolve().then(() => askAi(q, { squad }, chosen)).catch(() => null).then(r => {
      if (gone.current || seq !== aiSeq.current) return;   // chiuso o fermato
      clearTimeout(timer.current);
      const go = r && r.ok && AI_GO[r.go] && Enzo.DEMO[r.go] ? r.go : null;
      const diag = r && Array.isArray(r.diag) ? r.diag.filter(x => typeof x === "string") : [];   // solo gli admin: le righe del server come passi in più
      if (!(r && r.ok) && askWiki) {   // l'AI non risponde (o è al limite): ultima possibilità, Wikipedia
        const why = r && r.reason === "limit" ? "Domande all'AI di oggi: finite" : "L'AI non risponde";
        wikiNow(q, { k, steps: [...steps0, why, ...diag] }, (kk, st) => failAnswer(kk, st, r && r.reason === "limit" ? AI_LIMIT : Brain.UNKNOWN, diag.length > 0));
        return;
      }
      const a = r && r.ok
        ? { steps: [...steps0, "Risposta di " + r.provider, ...diag], text: r.text, sources: [{ label: `Risposta AI (${r.provider})` }, { label: "Dati: app Sector 4" }], ...(go ? { offer: { label: AI_GO[go], go: Enzo.DEMO[go] } } : {}) }
        : { steps: [...steps0, r && r.reason === "limit" ? "Domande all'AI di oggi: finite" : "L'AI non risponde", ...diag], text: r && r.reason === "limit" ? AI_LIMIT : Brain.UNKNOWN, sources: [] };
      patch(k, () => ({ a, n: a.steps.length, state: "done", open: !(r && r.ok) && diag.length > 0, provider: r && r.ok ? String(r.provider || "AI") : "app" })); setBusy(0);
    });
  };
  const ask = (raw, useAtt = false, atX = null) => {
    const q = String(raw || "").trim(), at = atX || (useAtt ? att : null);
    if (terminal && !at && q && !awaiting.current && terminal.isCode(q)) { runTerm(q); return; }
    if ((!q && !at) || leaving || busy) return;
    add({ who: "me", text: q || at.label, att: at ? at.label : null }); setInput(""); setSpot(null); setAtt(null); setAttList(null);
    let u;
    if (at) {
      u = { intent: "attach", kind: at.kind, id: at.id };
      if (at.kind === "squad" && q) { const x = Brain.understand(q); if (x.intent === "fanta_budget" || x.intent === "fanta_sell") u = x; }
    } else if (awaiting.current) { u = Brain.followUp(awaiting.current, q); awaiting.current = null; }
    else u = Brain.understand(q);
    if (u.intent === "unknown" && (Enzo.reply(q) || {}).intent === "bye") { leave(); return; }
    // domanda che il cervello non sa (anche con la squadra allegata): la chiede all'AI (solo con l'account, App passa askAi)
    const sq = at && at.kind === "squad" && q && Brain.understand(q).intent === "unknown";
    // "chi era Senna?", "cos'è il DRS": prima Wikipedia (gratis, anche per gli ospiti); se non c'è, l'AI come sempre
    if (u.intent === "who_what" && askWiki && q) {
      wikiNow(q, null, (k, st) => { if (askAi) askAiNow(q, false, { k, steps: [...st, "Su Wikipedia non c'è niente", "Non la so: chiedo all'AI"] }); else failAnswer(k, st, Brain.UNKNOWN); });
      return;
    }
    if (askAi && q && (u.intent === "unknown" || u.intent === "who_what" || sq)) { askAiNow(q, !!sq); return; }
    // ospite: niente AI, ma per una domanda libera Wikipedia è l'ultima possibilità
    if (!askAi && askWiki && q && u.intent === "unknown") {
      const k = add({ who: "enzo", kind: "answer", a: { steps: [], text: "", sources: [] }, n: 0, state: "run", open: false, q, intent: "unknown", provider: "app" });
      wikiNow(q, { k, steps: ["Cerco tra le cose che so fare"] }, (kk, st) => failAnswer(kk, st, Brain.UNKNOWN));
      return;
    }
    const a = Brain.answer(u, getData ? getData() : {}, now());
    if (a.toAi && askAi && q) { askAiNow(q, false); return; }   // un pilota che la classifica non ha: lo sa l'AI
    awaiting.current = a.ask || null;
    const k = add({ who: "enzo", kind: "answer", a, n: 0, state: "run", open: false, q: q || (at ? at.label : ""), intent: u.intent || "", provider: "app" });
    if (!a.steps.length || reduced()) { patch(k, () => ({ n: a.steps.length, state: "done", open: false })); finish(a); return; }
    setBusy(k);
    let n = 0;
    const tick = () => {
      n += 1;
      if (n <= a.steps.length) { patch(k, () => ({ n })); timer.current = setTimeout(tick, STEP_MS); return; }
      patch(k, () => ({ state: "done", open: false })); setBusy(0); finish(a);
    };
    tick();   // il primo passo subito
  };
  useEffect(() => {
    add({ who: "enzo", text: Enzo.greeting({ raceToday }) });
    if (askAi && listModels) Promise.resolve().then(listModels).then(l => { if (!gone.current && Array.isArray(l)) setModels(l); }, () => {});
    if (offline) add({ who: "enzo", text: Enzo.BUG });
    // aperto da una scheda o dal campo di ricerca: parte già con la domanda (o con l'allegato) di quella pagina
    if (start && start.ask) ask(start.ask);
    else if (start && start.attach) { const f = (getAttachments ? getAttachments() : []).find(x => x.kind === start.attach); if (f) ask("", false, f); }
    const raf = requestAnimationFrame(() => setShown(true));
    // finestra: il fuoco resta dentro (Tab), Esc chiude; alla chiusura il fuoco torna dov'era
    const before = document.activeElement;
    try { if (sheet.current) sheet.current.focus({ preventScroll: true }); } catch (e) { /* vecchi browser */ }
    const onKey = e => {
      const el = sheet.current;
      if (e.key === "Escape" && menuRef.current) { e.preventDefault(); setMenu(false); try { if (pillRef.current) pillRef.current.focus(); } catch (x) { /* niente */ } return; }   // prima chiude il menu del modello
      if (e.key === "Escape") { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== "Tab" || !el) return;
      const f = [...el.querySelectorAll(FOCUSABLE)].filter(x => x.getClientRects().length);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (!el.contains(at) || (e.shiftKey && (at === first || at === el)) || (!e.shiftKey && at === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf); clearTimeout(timer.current); document.removeEventListener("keydown", onKey);
      try { if (before && before.focus && document.contains(before)) before.focus({ preventScroll: true }); } catch (e) { /* niente */ }
    };
  }, []);
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; });
  const choose = id => {
    setMenu(false);
    if (id !== "auto" && !premium) { if (onPremium) onPremium(); return; }   // senza Premium: la pagina Premium
    setPick(id); if (onModelPref) onModelPref(id === "auto" ? "" : id);
    try { if (pillRef.current) pillRef.current.focus(); } catch (e) { /* niente */ }
  };
  const menuKey = e => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const items = [...menuEl.current.querySelectorAll('[role="menuitemradio"]')];
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement), n = e.key === "ArrowDown" ? i + 1 : i - 1;
    items[(n + items.length) % items.length].focus();
  };
  // ti sta mostrando un pezzo dell'app: il foglio si ripiega in una barra (faccia, una riga, "Riapri") sul bordo più lontano
  // dal pezzo; la pagina porta il pezzo al centro del posto libero. Passati SPOT_MS, o toccando "Riapri", il foglio torna
  // com'era (stessa altezza).
  const pad = el => { const r = el.getBoundingClientRect(), low = r.top + r.height / 2 > vh() / 2; setDock(low ? "top" : "bottom"); return low ? { top: BAR_H + 20, bottom: 0 } : { top: 0, bottom: BAR_H + 20 }; };
  const { rect } = useSpot(spot && spot.sel, spot ? spot.k : 0, "center", pad);
  useEffect(() => { if (!spot) return undefined; const t = setTimeout(() => setSpot(null), SPOT_MS); return () => clearTimeout(t); }, [spot && spot.k]);
  const compact = !!spot, H = vh();
  const top = compact && dock === "top";
  const sheetH = Math.round(SNAPS[size] * H);
  const asked = msgs.some(m => m.who === "me");
  const status = busy ? "sta pensando, controvoglia" : compact ? "sta lavorando, si vede che soffre" : "di malavoglia • " + (offline ? "offline" : "online");
  const move = reduced() ? "none" : "transform 300ms cubic-bezier(.2,.8,.2,1), opacity 200ms ease";
  const place = compact ? { left: 8, right: 8, height: BAR_H, borderRadius: 22, ...(top ? { top: 8 } : { bottom: 8 }) } : { left: 0, right: 0, bottom: 0, height: sheetH, borderRadius: "24px 24px 0 0" };
  // maniglia: trascina (altezza applicata alla fine), tocco = cambia, frecce su/giù
  const hDown = e => { dragRef.current = { y: e.clientY, h: sheetH, moved: false, dy: 0 }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* niente */ } };
  const hMove = e => {
    const d = dragRef.current; if (!d) return;
    const dy = Math.max(-(Math.round(SNAPS[2] * H) - d.h), Math.min(d.h - Math.round(SNAPS[0] * H), e.clientY - d.y));
    if (Math.abs(e.clientY - d.y) > 6) d.moved = true;
    d.dy = dy; if (d.moved && !reduced()) setDrag(dy);
  };
  const hUp = () => {
    const d = dragRef.current; dragRef.current = null; if (!d) return;
    setDrag(0);
    if (!d.moved) { setSize((size + 1) % SNAPS.length); return; }
    const want = (d.h - d.dy) / H;
    setSize(SNAPS.reduce((best, v, i) => (Math.abs(v - want) < Math.abs(SNAPS[best] - want) ? i : best), 0));
  };
  const hKey = e => {
    if (e.key === "ArrowUp") { e.preventDefault(); setSize(Math.min(SNAPS.length - 1, size + 1)); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setSize(Math.max(0, size - 1)); }
  };
  const bubble = { alignSelf: "flex-start", maxWidth: "88%", padding: "11px 14px", borderRadius: 16, background: CARD, border: `1px solid ${EDGE}`, color: "#fff", fontSize: 14.5, lineHeight: "21px", whiteSpace: "pre-line" };
  const lastEnzo = [...msgs].reverse().find(m => m.who === "enzo");
  // 27/12: l'ultimo messaggio di Enzo arriva una parola alla volta (StreamReply, disegno "Streaming reply"); gli altri, e
  // tutti con "Rimuovi animazioni", sono testo normale come prima.
  mineRef.current = msgs.filter(x => x.who === "me" && x.text && x.text.length <= 80 && !x.att).map(x => x.text).reverse();   // per i suggerimenti: le domande di questa chat
  const say = (m, text) => <StreamReply key={m.id + (m.state || "")} live={!!lastEnzo && m.id === lastEnzo.id} text={text} mark={keyPhrase(m)} data-enzo-msg="enzo" className="bt-enzo-in" style={bubble} />;
  return (
    <>
      <style>{ENZO_CSS}</style>
      {rect && <div data-enzo-spot="" aria-hidden="true" style={{ position: "fixed", left: 0, top: 0, zIndex: 94, width: rect.width + 12, height: rect.height + 12, transform: `translate(${rect.left - 6}px, ${rect.top - 6}px)`, borderRadius: 14, border: `2px solid ${accent}`, boxShadow: `0 0 0 4px ${accent}30, 0 0 0 100vmax rgba(0,0,0,.5)`, pointerEvents: "none", transition: reduced() ? "none" : "transform 300ms ease-out" }} />}
      {!compact && <div data-enzo-backdrop="" aria-hidden="true" onClick={close} style={{ position: "fixed", left: 0, top: 0, right: 0, bottom: 0, zIndex: 95, background: "rgba(0,0,0,.62)", opacity: shown ? 1 : 0, transition: reduced() ? "none" : "opacity 220ms ease" }} />}
      <section ref={sheet} tabIndex={-1} data-enzo="" data-red-orb="" data-enzo-dock={compact ? (top ? "top" : "bottom") : "sheet"} role="dialog" aria-modal={compact ? undefined : "true"} aria-label="Enzo, l'assistente di Sector 4"
        style={{ position: "fixed", zIndex: 96, ...place, display: "flex", flexDirection: "column", boxSizing: "border-box", background: SHEET, border: `1px solid ${EDGE}`, borderBottom: compact ? undefined : "none", boxShadow: "0 -14px 40px rgba(0,0,0,.55)", fontFamily: FONT, outline: "none", transform: shown ? (drag ? `translateY(${drag}px)` : "none") : `translateY(${top ? "-115%" : "105%"})`, opacity: shown ? 1 : 0, transition: drag ? "none" : move }}>
        {compact && <div data-enzo-bar="" style={{ display: "flex", alignItems: "center", gap: 10, height: BAR_H, padding: "0 8px 0 12px" }}>
          <div data-enzo-ball="" style={{ position: "relative", width: 38, height: 38, flexShrink: 0, borderRadius: "50%", background: CARD, border: `1px solid ${EDGE}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LiveOrb size={28} variant="red" label="Enzo" interactive={false} lookAt={rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null} />
          </div>
          <div data-enzo-bar-text="" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14, fontWeight: 700, color: "#fff" }}>Guarda il pezzo illuminato</div>
          <button type="button" data-enzo-reopen="" onClick={() => setSpot(null)} style={{ minHeight: 44, flexShrink: 0, padding: "0 16px", borderRadius: 22, background: accent, border: "none", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 14 }}>Riapri</button>
        </div>}
        <div style={{ display: compact ? "none" : "contents" }}>
        <button type="button" data-enzo-handle="" aria-label="Cambia altezza di Enzo" onPointerDown={hDown} onPointerMove={hMove} onPointerUp={hUp} onPointerCancel={hUp} onKeyDown={hKey} onClick={e => { if (e.detail === 0) setSize((size + 1) % SNAPS.length); }} style={{ alignSelf: "center", flexShrink: 0, width: 120, height: 36, padding: 0, background: "none", border: "none", display: "flex", alignItems: "center", justifyContent: "center", touchAction: "none", cursor: "grab" }}><span aria-hidden="true" style={{ width: 38, height: 4, borderRadius: 2, background: "#3a3a42" }} /></button>
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: compact ? "8px 10px 6px 12px" : "10px 14px 12px 16px", borderBottom: `1px solid ${EDGE}` }}>
          <div data-enzo-ball="" style={{ position: "relative", width: 46, height: 46, flexShrink: 0, borderRadius: "50%", background: CARD, border: `1px solid ${EDGE}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LiveOrb size={34} variant="red" label="Enzo" interactive={false} lookAt={rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null} />
            <span aria-hidden="true" style={{ position: "absolute", right: -1, bottom: -1, width: 12, height: 12, borderRadius: "50%", background: offline ? MUTED : AMBER, border: `2px solid ${SHEET}` }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: TITLE, fontStyle: "italic", fontWeight: 900, fontSize: 21, lineHeight: "24px", color: "#fff" }}>Enzo</div>
            <div data-enzo-status="" aria-live="polite" style={{ fontSize: 12.5, color: MUTED }}>{status}</div>
          </div>
          <button type="button" data-enzo-close="" aria-label="Chiudi Enzo" onClick={close} style={{ width: 44, height: 44, flexShrink: 0, borderRadius: "50%", background: CARD, border: `1px solid ${EDGE}`, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico d="close" size={18} /></button>
        </div>
        <div ref={list} data-enzo-list="" aria-live="polite" style={{ flex: 1, minHeight: compact ? 56 : 90, overflowY: "auto", padding: "14px 16px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
          {asked ? <div aria-hidden="true" style={{ flex: "1 0 auto" }} /> : <div data-enzo-intro="" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "10px 0 6px" }}>
            <div style={{ width: 84, height: 84, borderRadius: "50%", background: CARD, border: `1px solid ${EDGE}`, display: "flex", alignItems: "center", justifyContent: "center" }}><LiveOrb size={60} variant="red" label="Enzo" interactive={false} /></div>
            <div style={{ fontFamily: TITLE, fontStyle: "italic", fontWeight: 900, fontSize: 20, color: "#fff" }}>Sono Enzo. Purtroppo.</div>
          </div>}
          {msgs.map(m => {
            if (m.who === "me") return <div key={m.id} data-enzo-msg="me" className="bt-enzo-in" style={{ alignSelf: "flex-end", maxWidth: "84%", padding: "10px 14px", borderRadius: 16, background: accent, color: "#fff", fontSize: 14.5, lineHeight: "21px" }}>
              {m.att && <div data-enzo-msg-att="" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: m.text !== m.att ? 4 : 0, padding: "2px 9px", borderRadius: 10, background: "rgba(0,0,0,.28)", fontSize: 12.5, fontWeight: 800 }}><Ico d="clip" size={12} />{m.att}</div>}
              {m.text !== m.att && <div>{m.text}</div>}
            </div>;
            if (m.kind === "term") return <TermCard key={m.id} m={m} />;
            if (m.kind !== "answer") return <React.Fragment key={m.id}>{say(m, m.text)}</React.Fragment>;
            const a = m.a;
            return (
              <React.Fragment key={m.id}>
                {a.steps.length > 0 && <ThinkCard m={m} onToggle={() => patch(m.id, x => ({ open: !x.open }))} />}
                {m.state === "done" && <>
                  {say(m, (a.card && a.card.lead) || a.text)}
                  {a.card && a.card.kind === "gp" && <GpCard card={a.card} accent={accent} />}
                  {a.card && a.card.kind === "news" && <NewsCard card={a.card} onOpen={onOpenArticle} />}
                  {a.card && a.card.kind === "calc" && <CalcCard card={a.card} accent={accent} />}
                  {a.action && <ActionCard m={m} accent={accent} onConfirm={() => confirmAction(m)} onCancel={() => cancelAction(m)} onLogin={() => onLogin && onLogin()} onNav={t => onNav && onNav(t)} />}
                  {a.offer && onDemo && <button type="button" data-enzo-offer="" onClick={() => { onDemo(a.offer.go); setTimeout(() => { if (!gone.current) setSpot({ sel: a.offer.go.sel, k: ++spotN.current }); }, 450); }} style={{ alignSelf: "flex-start", minHeight: 44, padding: "0 18px", borderRadius: 22, background: accent, border: "none", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 14.5 }}>{a.offer.label}</button>}
                  {a.sources.length > 0 && <div data-enzo-sources="" className="bt-enzo-in" style={{ alignSelf: "stretch", display: "flex", flexDirection: "column", gap: 2 }}>
                    {a.sources.map((s, i) => (s.url
                      ? <button key={i} type="button" data-enzo-source="wiki" data-enzo-url={s.url} onClick={() => { if (onOpenUrl) onOpenUrl(s.url); else window.open(s.url, "_blank", "noopener"); }} style={{ alignSelf: "flex-start", minHeight: 32, padding: 0, background: "none", border: "none", color: MUTED, fontFamily: FONT, fontSize: 12, textAlign: "left", textDecoration: "underline" }}>{s.label}</button>
                      : s.articleId && onOpenArticle
                      ? <button key={i} type="button" data-enzo-source={s.articleId} onClick={() => onOpenArticle(s.articleId)} style={{ alignSelf: "flex-start", minHeight: 32, padding: 0, background: "none", border: "none", color: MUTED, fontFamily: FONT, fontSize: 12, textAlign: "left", textDecoration: "underline" }}>{s.label}</button>
                      : <div key={i} data-enzo-source="" style={{ fontSize: 12, color: MUTED }}>{s.label}</div>))}
                  </div>}
                  {onRate && (a.text || (a.card && a.card.lead)) && <EnzoRate m={m} accent={accent} onSend={onRate} />}
                </>}
              </React.Fragment>
            );
          })}
          {!asked && <>
            <div style={{ fontSize: 12, fontWeight: 700, color: MUTED, marginTop: 4 }}>Cose che so fare</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
              {CHIPS.map(c => (
                <button key={c.title} type="button" data-enzo-chip={c.title} disabled={leaving} onClick={() => (c.attach ? openAttach() : ask(c.q))} style={{ minHeight: 64, display: "flex", alignItems: "center", gap: 10, padding: "10px 10px", borderRadius: 16, background: CARD, border: `1px solid ${EDGE}`, color: "#fff", fontFamily: FONT, textAlign: "left" }}>
                  <span style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 10, background: "#26262c", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico d={c.icon} size={16} color={c.color} /></span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 14, fontWeight: 800, lineHeight: "18px" }}>{c.title}</span>
                    <span style={{ display: "block", fontSize: 11.5, color: MUTED, lineHeight: "15px" }}>{c.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </>}
        </div>
        <form onSubmit={e => { e.preventDefault(); if (input.trim() && !busy && !reduced()) { setFlyUp(true); setTimeout(() => { if (!gone.current) setFlyUp(false); }, 900); } ask(input, true); }} style={{ padding: compact ? "8px 10px 10px" : "10px 12px calc(12px + env(safe-area-inset-bottom))", borderTop: `1px solid ${EDGE}` }}>
          {attList && <div data-enzo-att-list="" role="menu" aria-label="Allega dall'app" style={{ display: "flex", flexDirection: "column", marginBottom: 8, borderRadius: 16, background: CARD, border: `1px solid ${EDGE}`, overflow: "hidden" }}>
            {attList.map(x => <button key={x.kind} type="button" role="menuitem" data-enzo-att-item={x.kind} onClick={() => { setAtt(x); setAttList(null); }} style={{ minHeight: 44, display: "flex", alignItems: "center", gap: 10, padding: "0 14px", background: "none", border: "none", borderBottom: `1px solid ${EDGE}`, color: "#fff", fontFamily: FONT, fontSize: 14, fontWeight: 700, textAlign: "left" }}><Ico d="clip" size={15} color={MUTED} />{x.label}</button>)}
          </div>}
          {menu && shownModels.length > 0 && <div ref={menuEl} data-enzo-models="" role="menu" aria-label="Modello dell'AI" onKeyDown={menuKey} style={{ display: "flex", flexDirection: "column", marginBottom: 8, borderRadius: 16, background: CARD, border: `1px solid ${EDGE}`, overflow: "hidden" }}>
            {[{ id: "auto", label: "Automatico", sub: "sceglie Enzo, di solito il più veloce" }].map(x => <ModelItem key={x.id} x={x} on={!cur} accent={accent} onPick={() => choose("auto")} />)}
            {shownModels.map(m => <div key={m.id} role="group" aria-label={m.name}>
              <div role="separator" style={{ height: 1, background: EDGE }} />
              <div data-enzo-model-group="" style={{ padding: "8px 14px 0", fontSize: 11.5, fontWeight: 700, color: MUTED }}>{m.name}</div>
              <ModelItem x={{ id: m.id, label: m.model || m.name, aria: m.name + " · " + (m.model || ""), lock: !premium }} on={!!cur && cur.id === m.id} accent={accent} onPick={() => choose(m.id)} />
            </div>)}
          </div>}
          {att && <div data-enzo-att-chip={att.kind} style={{ display: "inline-flex", alignItems: "center", gap: 6, margin: "0 0 8px 4px", padding: "0 4px 0 11px", minHeight: 36, borderRadius: 18, background: accent + "22", border: `1px solid ${accent}66`, color: "#fff", fontSize: 13, fontWeight: 800 }}>
            <Ico d="clip" size={13} />{att.label}
            <button type="button" data-enzo-att-remove="" aria-label={"Togli " + att.label} onClick={() => setAtt(null)} style={{ width: 32, height: 32, borderRadius: "50%", background: "none", border: "none", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico d="close" size={13} /></button>
          </div>}
          {/* 27/12: quando si scrive il campo sta su tutta la riga e i tasti vanno sotto (il suggerimento ha bisogno di spazio) */}
          <div data-enzo-pill={input || flyUp ? "wide" : "row"} style={{ display: "flex", flexWrap: input || flyUp ? "wrap" : "nowrap", alignItems: "center", gap: 4, minHeight: 52, padding: input || flyUp ? "4px 5px 4px 4px" : "0 5px 0 4px", borderRadius: 26, background: CARD, border: `1px solid ${EDGE}` }}>
            <button type="button" data-enzo-attach="" aria-label="Allega dall'app" disabled={leaving} onClick={openAttach} style={{ width: 44, height: 44, flexShrink: 0, borderRadius: "50%", background: "none", border: "none", color: MUTED, display: "flex", alignItems: "center", justifyContent: "center" }}><Ico d="clip" size={18} /></button>
            <SpringInput value={input} onChange={setInput} label="Chiedi a Enzo…" canSend={!!att} flying={flyUp} disabled={leaving} font={FONT} muted={MUTED} back={CARD}
              suggest={t => (busy || awaiting.current || (terminal && terminal.isCode(t.trim())) ? "" : Suggest.suggest(t, mineRef.current))}
              inputProps={{ "data-enzo-input": "", "aria-label": "Scrivi a Enzo", enterKeyHint: "send", autoComplete: "off" }}
              style={input || flyUp ? { order: -1, flex: "0 0 calc(100% - 26px)", margin: "0 13px" } : { flex: "1 1 0" }} />
            {(input || flyUp) && <span aria-hidden="true" style={{ flex: 1 }} />}
            {askAi && shownModels.length > 0 && <button type="button" ref={pillRef} data-enzo-model-btn="" aria-haspopup="menu" aria-expanded={menu} aria-label={"Modello dell'AI: " + (cur && premium ? cur.name : "Automatico")} disabled={leaving} onClick={() => { setMenu(v => !v); setAttList(null); }} style={{ height: 36, maxWidth: 104, flexShrink: 0, display: "flex", alignItems: "center", gap: 4, padding: "0 8px 0 11px", borderRadius: 18, background: "#26262c", border: `1px solid ${EDGE}`, color: "#fff", fontFamily: FONT, fontWeight: 700, fontSize: 12.5 }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{cur && premium ? cur.name : "Auto"}</span>
              <span style={{ display: "flex", flexShrink: 0, color: MUTED, transform: menu ? "rotate(180deg)" : "none" }}><Ico d="chev" size={14} /></span>
            </button>}
            {busy ? <button type="button" data-enzo-stop="" onClick={stop} style={{ height: 40, flexShrink: 0, display: "flex", alignItems: "center", gap: 8, padding: "0 14px", borderRadius: 20, background: accent + "14", border: `1.5px solid ${accent}`, color: "#FF6B74", fontFamily: FONT, fontWeight: 800, fontSize: 14 }}><span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 2, background: "#FF6B74" }} />Ferma</button>
              : <button type="submit" data-enzo-send="" aria-label="Invia" disabled={leaving || (!input.trim() && !att)} style={{ width: 40, height: 40, flexShrink: 0, borderRadius: "50%", background: input.trim() || att ? accent : "#2c2c33", border: "none", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico d="send" size={17} /></button>}
          </div>
        </form>
        </div>
      </section>
    </>
  );
}
