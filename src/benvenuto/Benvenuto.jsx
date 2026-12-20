// 7/11 (Edoardo, design "Accesso e Registrazione" e "Icone F1 in orbita" di Claude Design):
// - GuestTour: il giro guidato in 5 passi sopra l'app vera, per chi entra come ospite dalla schermata di accesso;
// - OrbitLoader: le icone F1 in orbita, il caricamento quando la rete è lenta; SlowSwap lo mette al posto del
//   caricamento normale solo dopo un po'.
// 19/12: le schede di benvenuto e l'Entrata (la porta d'ingresso) sono state eliminate: la prima schermata è l'accesso.
// L'orbita è disegnata in ./disegni.jsx (generato da tools/disegni2jsx.py). Animazioni solo transform e opacity,
// ferme con "Rimuovi animazioni" (Benvenuto.css).
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import "./disegni.css";
import "./Benvenuto.css";
import { OrbitArt } from "./disegni";
import { LiveOrb } from "../ui/effetti";   // 15/11: il pallino guida del giro (variante Auto: nera sul riquadro chiaro)

export const WT = { bg: "#0B0B0C", ink: "#F4F4F5", muted: "#A1A1AA", line: "#2A2A2E", card: "#151517", edge: "#232327", out: "#3A3A40", red: "#FF1801", font: "'Manrope', 'Work Sans', system-ui, sans-serif" };
export const TOUR_KEY = "bt-guest-tour";    // giro guidato dell'ospite già fatto
const ART_W = 342;

const bigBtn = { display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: 56, boxSizing: "border-box", borderRadius: 16, fontFamily: WT.font, fontSize: 17, fontWeight: 800, cursor: "pointer" };
export const btnWhite = { ...bigBtn, border: "none", background: WT.ink, color: WT.bg };
export const btnOutline = { ...bigBtn, border: `1px solid ${WT.out}`, background: "transparent", color: WT.ink };

// Il giro guidato: i riquadri si accendono sulle parti vere dell'app (si misurano), il cartello si sposta sopra o sotto.
const TOUR_GUEST = [
  { sel: "[data-home]", inset: 8, maxH: 380, r: 22, title: "Qui trovi le notizie", text: "Scorri, cerca e salva quelle che ti interessano." },
  { sel: '[data-nav-tab="race"]', pad: 4, r: 18, title: "La gara in diretta", text: "Tempi, gomme, pit stop e Team Radio, con la chat dei tifosi mentre si corre." },
  { sel: '[data-nav-tab="fanta"]', pad: 4, r: 18, title: "Il tuo FantaF1", text: "Scegli i piloti entro il budget e sfida gli amici in classifica." },
  { sel: '[data-nav-tab="garage"]', pad: 4, r: 18, title: "Il Garage", text: "Giochi e strumenti da box, per sfidarti anche tra una gara e l'altra." },
  { sel: '[aria-label="Profilo"]', pad: 6, r: 999, title: "Crea il tuo account", text: "Salvi squadra, chat e casco, e ritrovi tutto su ogni telefono." },
];
export const TOUR_STEPS = TOUR_GUEST.length;
// 14/11: dal terminale (codice 02) il giro lo fa anche chi ha già l'account: l'ultimo passo parla del Profilo.
const TOUR_MEMBER = [...TOUR_GUEST.slice(0, -1), { sel: '[aria-label="Profilo"]', pad: 6, r: 999, title: "Il tuo Profilo", text: "Casco, preferiti e impostazioni. In fondo c'è il terminale ADMIN: prova i codici." }];

export function GuestTour({ onDone, onRegister, useBack, member = false }) {
  const TOUR = member ? TOUR_MEMBER : TOUR_GUEST;
  const [i, setI] = useState(0);
  const [boxes, setBoxes] = useState([]);
  const [size, setSize] = useState({ w: 390, h: 760 });
  const [tipH, setTipH] = useState(190);
  const rootRef = useRef(null), tipRef = useRef(null);
  if (useBack) useBack(true, onDone);
  useLayoutEffect(() => {
    const m = () => {
      const root = rootRef.current;
      if (!root) return;
      const o = root.getBoundingClientRect();
      setSize({ w: o.width, h: o.height });
      setBoxes(TOUR.map(s => {
        const el = document.querySelector(s.sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return null;
        if (s.inset != null) return { left: r.left - o.left + s.inset, top: r.top - o.top + s.inset, width: r.width - 2 * s.inset, height: Math.min(r.height - 2 * s.inset, s.maxH || 9999) };
        return { left: r.left - o.left - s.pad, top: r.top - o.top - s.pad, width: r.width + 2 * s.pad, height: r.height + 2 * s.pad };
      }));
    };
    m();
    const t = setTimeout(m, 350);
    window.addEventListener("resize", m);
    return () => { clearTimeout(t); window.removeEventListener("resize", m); };
  }, []);
  useLayoutEffect(() => { if (tipRef.current) setTipH(tipRef.current.offsetHeight || 190); }, [i]);
  const st = TOUR[i], box = boxes[i];
  let y = (size.h - tipH) / 2;
  if (box) y = box.top + box.height / 2 < size.h / 2 ? box.top + box.height + 14 : box.top - tipH - 14;
  y = Math.max(12, Math.min(size.h - tipH - 12, y));
  const last = i === TOUR.length - 1;
  return (
    <div ref={rootRef} className="wt-root" data-guest-tour={i + 1} style={{ position: "absolute", inset: 0, zIndex: 900, fontFamily: WT.font }}>
      {!box && <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.74)" }} />}
      {TOUR.map((s, k) => boxes[k] && (
        <div key={k} aria-hidden="true" data-tour-spot={k === i ? "on" : undefined} style={{ position: "absolute", left: boxes[k].left, top: boxes[k].top, width: boxes[k].width, height: boxes[k].height, borderRadius: s.r, boxShadow: "0 0 0 2000px rgba(0,0,0,.74)", opacity: k === i ? 1 : 0, transition: "opacity 240ms ease-out", pointerEvents: "none" }} />
      ))}
      <div ref={tipRef} role="dialog" aria-label="Giro guidato" style={{ position: "absolute", left: 24, right: 24, top: 0, boxSizing: "border-box", padding: 20, borderRadius: 22, background: WT.ink, color: WT.bg, transform: `translateY(${Math.round(y)}px)`, transition: "transform 260ms ease-out" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#52525B" }}>{i + 1} di {TOUR.length}</div>
          <LiveOrb size={38} on="light" data-tour-orb="" label="Pallino guida" />
        </div>
        <div style={{ marginTop: 6, fontSize: 22, lineHeight: "26px", fontWeight: 800, letterSpacing: -0.3 }}>{st.title}</div>
        <div style={{ marginTop: 6, fontSize: 15, lineHeight: "22px", fontWeight: 500, color: "#3F3F46" }}>{st.text}</div>
        {!last ? (
          <div style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <button type="button" data-tour-skip="" onClick={onDone} style={{ display: "flex", alignItems: "center", minHeight: 44, padding: 0, border: "none", background: "none", fontFamily: WT.font, fontSize: 15, fontWeight: 700, color: "#52525B", cursor: "pointer" }}>Salta</button>
            <button type="button" className="wt-btn" data-tour-next="" onClick={() => setI(i + 1)} style={{ height: 48, padding: "0 28px", border: 0, borderRadius: 14, background: WT.bg, color: WT.ink, fontFamily: WT.font, fontSize: 16, fontWeight: 800, cursor: "pointer" }}>Avanti</button>
          </div>
        ) : (
          <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 4 }}>
            {!member && <button type="button" className="wt-btn" data-tour-register="" onClick={onRegister} style={{ height: 48, border: 0, borderRadius: 14, background: WT.bg, color: WT.ink, fontFamily: WT.font, fontSize: 16, fontWeight: 800, cursor: "pointer" }}>Crea il tuo account</button>}
            <button type="button" data-tour-done="" onClick={onDone} style={{ height: 44, border: 0, background: "transparent", color: "#52525B", fontFamily: WT.font, fontSize: 15, fontWeight: 700, cursor: "pointer" }}>{member ? "Ho capito" : "Continua a guardare"}</button>
          </div>
        )}
      </div>
    </div>
  );
}

// Le icone F1 in orbita (casco, monoposto, volante, gomme) attorno al cerchio con l'arco rosso.
export function OrbitLoader({ text, scale = 1, style }) {
  return (
    <div data-orbit-loader="" role={text ? "status" : undefined} aria-hidden={text ? undefined : "true"} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, fontFamily: WT.font, color: WT.ink, ...style }}>
      <div style={{ position: "relative", width: ART_W * scale, height: 300 * scale, overflow: "hidden" }}>
        <div className="wto-root" style={{ width: ART_W, height: 300, transform: scale !== 1 ? `scale(${scale})` : undefined, transformOrigin: "top left" }}><OrbitArt /></div>
      </div>
      {text && <p style={{ margin: 0, maxWidth: 300, fontSize: 14, lineHeight: "20px", fontWeight: 600, color: WT.muted, textAlign: "center" }}>{text}</p>}
    </div>
  );
}

// Prima il caricamento normale (fast); se dopo `after` ms è ancora lì, la rete è lenta: l'orbita (slow).
export function SlowSwap({ after = 2500, fast, slow }) {
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), after); return () => clearTimeout(t); }, []);
  return late ? slow : fast;
}
