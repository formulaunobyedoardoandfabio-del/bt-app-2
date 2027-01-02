// 5/12: Garage col design "Sector 4: Garage a lente": griglia libera da trascinare, effetto lente ai bordi (le
// piastrelle si schiacciano e svaniscono verso il bordo), inerzia, ritorno elastico, tasto per tornare al centro,
// frecce e Invio da tastiera. Al tocco la piastrella scivola al centro e sale il foglio con la descrizione e "Gioca".
// Le piastrelle si muovono solo con transform e opacity (scritti a mano a ogni fotogramma, niente stato di React).
// Dove l'avevi lasciata resta finché l'app è aperta (si apre un gioco e si torna: stesso punto).
import React, { useEffect, useLayoutEffect, useRef } from "react";
import { prefersReduced } from "../App";

export const LENS_CSS = `
.glens{--g-bg:#000;--g-card:#0F0F12;--g-inner:#141418;--g-chip:#1C1D24;--g-border:#232329;--g-dashed:#3A3A44;--g-strong:#fff;--g-muted:#A1A1AA;--g-faint:#6B6B75;--g-brand:#D9142F;--g-accent:#F5B83D;
 --cat-giochi:#D9682A;--cat-weekend:#D23A34;--cat-tracciati:#2E9A5A;--cat-analisi:#8A4FD6;--g-font:"Titillium Web",system-ui,sans-serif;font-family:var(--g-font)}
.glens button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.glens .tile,.glens .li{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.glens :focus-visible{outline:2px solid #fff;outline-offset:3px}
.glens .head{display:flex;align-items:flex-start;gap:10px;padding:4px 16px 6px}
.glens .head h1{margin:0;font:italic 900 28px/1 var(--g-font);color:var(--g-strong)}
.glens .head p{margin:8px 0 0;font-size:14px;line-height:1.4;color:var(--g-muted)}
.glens .views{margin-left:auto;display:flex;gap:6px;flex:none}
.glens .views button{width:42px;height:42px;border-radius:12px;border:1px solid var(--g-border);background:var(--g-card);display:grid;place-items:center;color:#fff}
.glens .views button[aria-pressed=true]{background:var(--g-brand);border-color:var(--g-brand)}
.glens .legend{display:flex;gap:12px;padding:0 16px 4px;font-size:11px;color:var(--g-faint);flex-wrap:wrap}
.glens .legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.glens .lens{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;cursor:grab;outline:none}
.glens .lens.drag{cursor:grabbing}
.glens .tile{position:absolute;left:0;top:0;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:26px;border:0;padding:0;background:radial-gradient(120% 90% at 50% 0%,color-mix(in srgb,var(--a) 16%,transparent),transparent 70%),var(--g-card);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--a) 38%,var(--g-border)),0 8px 20px -14px var(--a);will-change:transform,opacity;transform-origin:50% 50%;display:grid;place-items:center;opacity:0}
.glens .tile .in{width:66px;height:66px;margin-top:-12px;display:grid;place-items:center}
.glens .tile .in svg{width:58px;height:58px;filter:drop-shadow(0 2px 6px rgba(0,0,0,.5))}
.glens .tile .nm{position:absolute;left:6px;right:6px;bottom:8px;font:italic 700 10.5px/1.1 var(--g-font);color:var(--g-muted);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px rgba(0,0,0,.35)}
.glens .tile.lock{background:var(--g-bg);box-shadow:none;border:1.5px dashed var(--g-dashed)}
.glens .tile.lock .in svg{opacity:.55}
.glens .tile.lock .nm{color:var(--g-faint)}
.glens .clock{position:absolute;right:12px;top:12px;width:20px;height:20px;border-radius:50%;background:var(--g-accent);display:grid;place-items:center;box-shadow:0 0 0 3px var(--g-bg)}
.glens .fadeT,.glens .fadeB{position:absolute;left:0;right:0;height:26px;pointer-events:none;z-index:20}
.glens .fadeT{top:0;background:linear-gradient(var(--g-bg),transparent)}.glens .fadeB{bottom:0;background:linear-gradient(transparent,var(--g-bg))}
.glens .recenter{position:absolute;right:14px;bottom:14px;z-index:21;width:40px;height:40px;border-radius:50%;border:1px solid var(--g-border);background:rgba(15,15,18,.85);display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .2s;color:#fff}
.glens .recenter.on{opacity:1;pointer-events:auto}
.glens .list{flex:1;min-height:0;overflow-y:auto;padding:4px 16px 16px;scrollbar-width:none}.glens .list::-webkit-scrollbar{display:none}
.glens .list h2{margin:16px 0 8px;font:italic 900 13px/1 var(--g-font);color:var(--g-faint);text-transform:uppercase}
.glens .li{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--g-border);background:var(--g-card);border-radius:16px;padding:10px;margin-bottom:8px}
.glens .sw{width:48px;height:48px;border-radius:14px;flex:none;display:grid;place-items:center;background:var(--g-inner);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--a) 40%,var(--g-border))}
.glens .sw.lock{box-shadow:none;border:1.5px dashed var(--g-dashed)}
.glens .sw svg{width:34px;height:34px}
.glens .li b{display:block;font-size:15px;color:var(--g-strong)}.glens .li span{font-size:12px;color:var(--g-muted)}
.glens .li .tg{display:inline-block;margin-top:3px;font-size:11px;font-weight:700;color:var(--g-accent)}
.glens .scrim{position:absolute;inset:0;background:rgba(0,0,0,.66);z-index:40;opacity:0;pointer-events:none;transition:opacity .25s}.glens .scrim.on{opacity:1;pointer-events:auto}
.glens .sheet{position:absolute;left:0;right:0;bottom:0;z-index:41;background:var(--g-card);border-top:1px solid var(--g-border);border-radius:24px 24px 0 0;padding:10px 20px 22px;transform:translateY(105%);transition:transform .42s cubic-bezier(.2,.85,.25,1)}
.glens .sheet.on{transform:none}
.glens .grab{width:42px;height:5px;border-radius:3px;background:var(--g-border);margin:0 auto 16px}
.glens .sh{display:flex;gap:14px;align-items:center}
.glens .sh .sw{width:64px;height:64px;border-radius:18px}
.glens .sh .sw svg{width:46px;height:46px}
.glens .sh small{font:italic 700 11px/1 var(--g-font);text-transform:uppercase;color:var(--g-faint)}
.glens .sh h3{margin:4px 0 0;font:italic 900 24px/1.05 var(--g-font);color:var(--g-strong)}
.glens .sheet p{margin:14px 0 0;font-size:15px;line-height:1.5;color:var(--g-muted)}
.glens .sheet .tg{margin:10px 0 0;font-size:13px;font-weight:700;color:var(--g-accent)}
.glens .go{margin-top:18px;width:100%;height:52px;border:0;border-radius:14px;background:var(--g-brand);color:var(--g-strong);font-size:16px;font-weight:700}
.glens .go.soon{background:var(--g-chip);color:var(--g-muted)}
@media (prefers-reduced-motion:reduce){.glens *{transition:none!important}}
`;

// Icone della lente (design "Garage a lente"): bianco, rosso, giallo; grigio per quelle in arrivo.
const W = "#fff", R = "#FF3B30", Y = "#F5B83D", G = "#8E8D94";
const IC = {
  circuit: <><path d="M12 34V18q0-7 7-7h12q6 0 6 6t-6 6h-4q-4 0-4 4t4 4h9" fill="none" stroke={W} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="35" r="4" fill={R} /></>,
  lights: <><rect x="5" y="15" width="38" height="18" rx="9" fill="none" stroke={W} strokeWidth="3" /><circle cx="14" cy="24" r="4" fill={R} /><circle cx="24" cy="24" r="4" fill={R} /><circle cx="34" cy="24" r="4" fill={R} /></>,
  cross: <><path d="M9 19h30v10H9zM19 9h10v30H19z" fill="none" stroke={W} strokeWidth="3" strokeLinejoin="round" /><rect x="20.5" y="20.5" width="7" height="7" fill={Y} /></>,
  train: <><path d="M10 12h28v20H24l-8 7v-7h-6z" fill="none" stroke={W} strokeWidth="3" strokeLinejoin="round" /><path d="M17 20h14" stroke={Y} strokeWidth="3" strokeLinecap="round" /><path d="M17 26h8" stroke={R} strokeWidth="3" strokeLinecap="round" /></>,
  pitstop: <><circle cx="24" cy="24" r="15" fill="none" stroke={W} strokeWidth="3" /><circle cx="24" cy="24" r="5" fill="none" stroke={Y} strokeWidth="3" />{[0, 90, 180, 270].map(a => <circle key={a} cx="24" cy="13" r="1.8" fill={W} transform={`rotate(${a} 24 24)`} />)}<path d="M38 10l-6 6" stroke={R} strokeWidth="3" strokeLinecap="round" /></>,
  silly: <><path d="M13 30c0-7 5-12 12-12 6 0 10 4 10 10v4H13z" fill="none" stroke={W} strokeWidth="3" strokeLinejoin="round" /><path d="M27 23h8v5h-8z" fill={R} /><path d="M10 16a14 14 0 0 1 24-6l2-3M38 34a14 14 0 0 1-24 6l-2 3" fill="none" stroke={Y} strokeWidth="2.6" strokeLinecap="round" /></>,
  aero: <><path d="M10 14h28M12 14v14M36 14v14M18 14v8M30 14v8" stroke={W} strokeWidth="3" strokeLinecap="round" /><path d="M14 10c6-3 14-3 20 0" stroke={Y} strokeWidth="2.4" strokeDasharray="3 3" fill="none" /><path d="M24 22v14M19 31l5 5 5-5" stroke={R} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
  setup: <><path d="M14 10v28M24 10v28M34 10v28" stroke={W} strokeWidth="3" strokeLinecap="round" /><circle cx="14" cy="28" r="4" fill={R} /><circle cx="24" cy="18" r="4" fill={Y} /><circle cx="34" cy="31" r="4" fill={W} /></>,
  strategy: <><circle cx="14" cy="24" r="5" fill={R} /><circle cx="24" cy="24" r="5" fill={Y} /><circle cx="34" cy="24" r="5" fill={W} /><path d="M8 34h32M14 16l-2-4h4zM24 16l-2-4h4z" stroke={W} strokeWidth="2.4" fill={W} strokeLinejoin="round" /></>,
  deg: <><circle cx="16" cy="30" r="7" fill="none" stroke={W} strokeWidth="3" /><circle cx="16" cy="30" r="2" fill={W} /><path d="M24 34c8 0 12-6 14-22" stroke={R} strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="31" cy="27" r="2.6" fill={Y} /></>,
  mates: <><path d="M6 30c0-6 4-10 9-10s9 4 9 9v3H6z" fill="none" stroke={W} strokeWidth="2.8" strokeLinejoin="round" /><path d="M15 24h8" stroke={Y} strokeWidth="3" /><path d="M24 30c0-6 4-10 9-10s9 4 9 9v3H24z" fill="none" stroke={R} strokeWidth="2.8" strokeLinejoin="round" /><path d="M8 36h12M26 36h14" stroke={W} strokeWidth="2.6" strokeLinecap="round" /></>,
  bluff: <><path d="M8 12h32v20H20l-8 6v-6H8z" fill="none" stroke={W} strokeWidth="3" strokeLinejoin="round" /><path d="M12 22h6l3-5 4 10 3-5h8" stroke={R} strokeWidth="2.6" fill="none" strokeLinejoin="round" strokeLinecap="round" /></>,
  guide: <><path d="M10 30c0-10 8-16 16-12s8 10 4 14-12 4-12-2 10-8 16-4" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" /><circle cx="34" cy="26" r="3.4" fill={Y} /><circle cx="10" cy="30" r="3" fill={R} /></>,
  clash: <><circle cx="14" cy="26" r="7" fill="none" stroke={W} strokeWidth="3" /><path d="M28 18l10 2-4 10-8 0z" fill="none" stroke={R} strokeWidth="3" strokeLinejoin="round" /><path d="M25 10l-4 12h6l-4 14" stroke={Y} strokeWidth="3" fill="none" strokeLinejoin="round" /></>,
  ghost: <><path d="M8 38c8-2 6-14 14-16s10-10 18-14" fill="none" stroke={W} strokeWidth="2.6" strokeDasharray="3 4" strokeLinecap="round" /><path d="M8 34c10 0 10-10 16-12s8-6 14-10" fill="none" stroke={R} strokeWidth="3.2" strokeLinecap="round" /><circle cx="38" cy="12" r="3.6" fill={R} stroke={W} strokeWidth="1.6" /></>,
  // tribuna vista dal posto (Trackside, 3D): file di sedili e la pista davanti
  trackside: <><path d="M8 34h32M10 28h28M13 22h22M16 16h16" stroke={W} strokeWidth="2.8" strokeLinecap="round" /><path d="M6 40c10-4 26-4 36 0" stroke={R} strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="24" cy="10" r="3" fill={Y} /></>,
  reaction: <><path d="M10 12h28" stroke={G} strokeWidth="3" strokeLinecap="round" /><circle cx="14" cy="22" r="5" fill={G} /><circle cx="25" cy="22" r="5" fill={G} /><circle cx="36" cy="22" r="5" fill="none" stroke={G} strokeWidth="2.6" /><path d="M22 28l-4 8h6l-4 8" stroke={G} strokeWidth="2.6" fill="none" /></>,
  cutoff: <><rect x="12" y="8" width="24" height="32" rx="5" fill="none" stroke={G} strokeWidth="3" /><path d="M20 19a4 4 0 1 1 6 3.5c-1.4.8-2 1.6-2 3.5M24 31v.5" stroke={G} strokeWidth="3" fill="none" strokeLinecap="round" /></>,
  delta: <><path d="M24 9l15 26H9z" fill="none" stroke={G} strokeWidth="3" strokeLinejoin="round" /><path d="M14 40h8M26 40h8" stroke={G} strokeWidth="3" strokeLinecap="round" /></>,
  crew: <><circle cx="30" cy="24" r="11" fill="none" stroke={G} strokeWidth="3" /><circle cx="30" cy="24" r="3" fill={G} /><path d="M6 24h14M15 19l5 5-5 5" stroke={G} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
  telemetry: <><rect x="8" y="10" width="32" height="26" rx="5" fill="none" stroke={G} strokeWidth="3" /><path d="M12 28l6-10 5 8 5-12 4 9 4-4" stroke={G} strokeWidth="2.6" fill="none" strokeLinejoin="round" /></>,
  engineer: <><path d="M12 26v-4a12 12 0 0 1 24 0v4" fill="none" stroke={G} strokeWidth="3" /><rect x="9" y="24" width="7" height="11" rx="3" fill={G} /><rect x="32" y="24" width="7" height="11" rx="3" fill={G} /><path d="M36 35c0 4-4 6-10 6" stroke={G} strokeWidth="2.6" fill="none" /></>,
  stewards: <><path d="M24 12l10 10M20 16l10 10M22 14l8 8" stroke={G} strokeWidth="5" strokeLinecap="round" /><path d="M28 24L14 38" stroke={G} strokeWidth="3.4" strokeLinecap="round" /><path d="M10 42h16" stroke={G} strokeWidth="3" strokeLinecap="round" /></>,
  radar: <><path d="M24 8l14 8v16l-14 8-14-8V16z" fill="none" stroke={G} strokeWidth="3" strokeLinejoin="round" /><path d="M24 15l8 6-2 10-9 2-5-9z" fill={G} opacity=".45" /></>,
  attack: <><circle cx="24" cy="27" r="13" fill="none" stroke={G} strokeWidth="3" /><path d="M24 27v-7M20 9h8M24 9v5" stroke={G} strokeWidth="3" strokeLinecap="round" /></>,
  stint: <><path d="M16 10c-5 7-7 11-7 14a7 7 0 0 0 14 0c0-3-2-7-7-14z" fill="none" stroke={G} strokeWidth="3" /><path d="M26 38V28M32 38V22M38 38V16" stroke={G} strokeWidth="3" strokeLinecap="round" /></>,
  telecronaca: <><rect x="19" y="8" width="10" height="18" rx="5" fill="none" stroke={G} strokeWidth="3" /><path d="M14 22a10 10 0 0 0 20 0M24 32v6M19 38h10" fill="none" stroke={G} strokeWidth="2.8" strokeLinecap="round" /></>,
};
export const LensIcon = ({ id }) => <svg viewBox="0 0 48 48" aria-hidden="true">{IC[id] || IC.radar}</svg>;
// Riquadro con l'icona (elenco e foglio): colore della sezione, tratteggiato se in arrivo.
export const Swatch = ({ t }) => <div className={"sw" + (t.soon ? " lock" : "")} style={t.soon ? undefined : { "--a": `var(--cat-${t.sec})` }}><LensIcon id={t.id} /></div>;

const CELL = 114;
// Caselle della griglia dal centro verso fuori (prima i giochi pronti, poi quelli in arrivo).
function slots(n) {
  const out = [];
  for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) out.push([c, r]);
  out.sort((a, b) => (Math.hypot(...a) - Math.hypot(...b)) || (a[1] - b[1]) || (a[0] - b[0]));
  return out.slice(0, n);
}
// Lente: fino a a (frazione del mezzo schermo) la piastrella resta piena, poi si schiaccia (tanh) verso il bordo.
const lensOf = (t, a = .62) => { const s = Math.sign(t), u = Math.abs(t); if (u <= a) return { p: t, d: 1 }; const k = (u - a) / (1 - a), th = Math.tanh(k); return { p: s * (a + (1 - a) * th), d: 1 - th * th }; };
const rubber = (v, l) => Math.abs(v) <= l ? v : Math.sign(v) * (l + (Math.abs(v) - l) * .35);
// 6/12 (Edoardo): un tocco apre subito il gioco; tenendo premuto (dito fermo) esce il pannello con la descrizione.
// useHold: bind(onTap, onHold) dà i gestori per un elemento; cancel() ferma l'attesa (la lente la chiama quando si
// trascina, perché col dito catturato dalla lente la piastrella non riceve più i movimenti).
const HOLD_MS = 450;
export function useHold() {
  const H = useRef({ t: 0, x: 0, y: 0, fired: -1e9 });
  const cancel = () => { clearTimeout(H.current.t); H.current.t = 0; };
  const recent = () => performance.now() - H.current.fired < 900;
  const bind = (onTap, onHold) => ({
    onPointerDown: e => {
      if (e.button > 0) return;
      const h = H.current; cancel(); h.x = e.clientX; h.y = e.clientY;
      h.t = setTimeout(() => { h.t = 0; h.fired = performance.now(); onHold(); }, HOLD_MS);
    },
    onPointerMove: e => { const h = H.current; if (h.t && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8) cancel(); },
    onPointerUp: cancel, onPointerCancel: cancel, onPointerLeave: cancel,
    // tasto destro sul sito e pressione lunga di Android: niente menu del browser, esce il pannello
    onContextMenu: e => { e.preventDefault(); if (recent()) return; cancel(); H.current.fired = performance.now(); onHold(); },
    onClick: () => { if (recent()) return; onTap(); },
  });
  return { bind, cancel };
}

let LENS_POS = null, BREATHED = false;   // punto della lente e "respiro" iniziale: una volta per apertura dell'app

export default function GarageLente({ items, onPick, onPeek }) {
  const lensRef = useRef(null), tileRefs = useRef([]), recRef = useRef(null);
  const hold = useHold();
  const S = useRef(null);
  if (!S.current) {
    const pos = slots(items.length);
    S.current = { ox: LENS_POS ? LENS_POS.x : 0, oy: LENS_POS ? LENS_POS.y : 0, vx: 0, vy: 0, drag: null, anim: 0, tw: 0, W: 0, H: 0, focus: 0,
      lim: CELL * Math.max(1, ...pos.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))), cells: pos.map(([x, y]) => ({ gx: x * CELL, gy: y * CELL })) };
  }
  const RM = prefersReduced();

  const draw = () => {
    const s = S.current, el = lensRef.current; if (!el) return;
    const cx = s.W / 2, cy = s.H / 2, hw = s.W / 2 - 2, hh = s.H / 2 - 2;
    if (hw <= 0 || hh <= 0) return;
    s.cells.forEach((c, i) => {
      const b = tileRefs.current[i]; if (!b) return;
      const wx = c.gx + s.ox, wy = c.gy + s.oy, X = lensOf(wx / hw), Yl = lensOf(wy / hh, .5), sx = Math.max(.06, X.d), sy = Math.max(.06, Yl.d), sc = Math.min(sx, sy);
      const px = cx + X.p * hw, py = cy + Yl.p * hh, op = Math.min(1, Math.min(X.d, Yl.d) * 1.6);
      b.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
      b.style.opacity = op.toFixed(2); b.style.zIndex = String(Math.round(sc * 10));
      b.style.pointerEvents = sc < .3 ? "none" : "auto";
      const nm = b.querySelector(".nm"); if (nm) nm.style.opacity = Math.max(0, (sc - .86) / .14).toFixed(2);
    });
    if (recRef.current) recRef.current.classList.toggle("on", Math.hypot(s.ox, s.oy) > CELL * 1.2);
    el.dataset.lensX = String(Math.round(s.ox)); el.dataset.lensY = String(Math.round(s.oy));
    LENS_POS = { x: s.ox, y: s.oy };
  };
  const loop = () => {
    const s = S.current; s.anim = 0; if (s.drag) return;
    let moving = false;
    if (Math.abs(s.vx) > .05 || Math.abs(s.vy) > .05) { s.ox += s.vx; s.oy += s.vy; s.vx *= .94; s.vy *= .94; moving = true; }
    // fuori dai limiti: molla di ritorno
    if (Math.abs(s.ox) > s.lim) { s.ox += (Math.sign(s.ox) * s.lim - s.ox) * .18; s.vx *= .6; moving = true; }
    if (Math.abs(s.oy) > s.lim) { s.oy += (Math.sign(s.oy) * s.lim - s.oy) * .18; s.vy *= .6; moving = true; }
    draw();
    if (moving) s.anim = requestAnimationFrame(loop);
  };
  const kick = () => { const s = S.current; if (!s.anim) s.anim = requestAnimationFrame(loop); };
  const glideTo = (tx, ty, done) => {
    const s = S.current; s.vx = s.vy = 0; cancelAnimationFrame(s.anim); s.anim = 0;
    const fx0 = s.ox, fy0 = s.oy, t0 = performance.now(), D = RM ? 1 : 420, token = ++s.tw;
    const st = n => {
      if (s.tw !== token) return;
      const u = Math.min(1, (n - t0) / D), e = 1 - Math.pow(1 - u, 3);
      s.ox = fx0 + (tx - fx0) * e; s.oy = fy0 + (ty - fy0) * e; draw();
      if (u < 1) requestAnimationFrame(st); else { s.tw++; if (done) done(); }
    };
    requestAnimationFrame(st);
  };
  const flash = i => {
    const ic = tileRefs.current[i] && tileRefs.current[i].querySelector(".in");
    if (ic && ic.animate && !RM) ic.animate([{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 260 });
  };
  // Tocco: si apre subito (la lente resta dov'è, ci si ritrova lì tornando). Tenuto premuto: la piastrella scivola al
  // centro ed esce il pannello (onPeek).
  const openAt = i => {
    const s = S.current, c = s.cells[i]; if (!c) return;
    s.focus = i; s.user = true; flash(i); onPick(items[i]);
  };
  const peekAt = i => {
    const s = S.current, c = s.cells[i]; if (!c || !onPeek) return;
    s.focus = i; s.user = true; flash(i);
    if (Math.hypot(c.gx + s.ox, c.gy + s.oy) > 30) glideTo(-c.gx, -c.gy, () => onPeek(items[i])); else onPeek(items[i]);
  };

  useLayoutEffect(() => {
    const el = lensRef.current; if (!el) return undefined;
    const layout = () => { const s = S.current; s.W = el.clientWidth; s.H = el.clientHeight; draw(); };
    layout();
    let ro = null;
    if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(layout); ro.observe(el); } else window.addEventListener("resize", layout);
    return () => { if (ro) ro.disconnect(); else window.removeEventListener("resize", layout); const s = S.current; cancelAnimationFrame(s.anim); s.tw++; };
  }, []);
  // "Respiro" iniziale per far capire che si muove (una volta, e solo se la lente è al centro).
  useEffect(() => {
    if (BREATHED || RM || LENS_POS && (LENS_POS.x || LENS_POS.y)) { BREATHED = true; return undefined; }
    BREATHED = true;
    // Se chi usa l'app tocca o trascina prima (S.current.user), il respiro non parte o si ferma: non deve rubargli il gesto.
    const t = setTimeout(() => { if (!S.current.user) glideTo(-40, -26, () => setTimeout(() => { if (!S.current.user) glideTo(0, 0); }, 120)); }, 500);
    return () => clearTimeout(t);
  }, []);
  // Rotella del mouse (sul sito): sposta la lente, poi la molla la riporta dentro i limiti.
  useEffect(() => {
    const el = lensRef.current; if (!el) return undefined;
    let t = 0;
    const wheel = e => { e.preventDefault(); const s = S.current; s.tw++; s.user = true; s.ox = rubber(s.ox - e.deltaX, s.lim); s.oy = rubber(s.oy - e.deltaY, s.lim); s.vx = s.vy = 0; draw(); clearTimeout(t); t = setTimeout(kick, 120); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("wheel", wheel); clearTimeout(t); };
  }, []);

  const down = e => {
    if (e.button > 0 || (e.target.closest && e.target.closest(".recenter"))) return;
    const s = S.current; cancelAnimationFrame(s.anim); s.anim = 0; s.tw++; s.user = true;
    s.drag = { x: e.clientX, y: e.clientY, ox: s.ox, oy: s.oy, id: e.pointerId, moved: false, last: [[e.clientX, e.clientY, performance.now()]] };
  };
  const move = e => {
    const s = S.current, d = s.drag; if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) <= 6) return;
      d.moved = true; lensRef.current.classList.add("drag"); hold.cancel();
      try { lensRef.current.setPointerCapture(e.pointerId); } catch (er) { /* già rilasciato */ }
    }
    s.ox = rubber(d.ox + dx, s.lim); s.oy = rubber(d.oy + dy, s.lim);
    d.last.push([e.clientX, e.clientY, performance.now()]); if (d.last.length > 5) d.last.shift();
    draw();
  };
  const up = e => {
    const s = S.current, d = s.drag; if (!d || d.id !== e.pointerId) return;
    s.drag = null; lensRef.current.classList.remove("drag"); hold.cancel();
    if (!d.moved) return;   // tocco: lo gestisce il click della piastrella
    const a = d.last[0], b = d.last[d.last.length - 1], dt = Math.max(16, b[2] - a[2]);
    s.vx = RM ? 0 : (b[0] - a[0]) / dt * 16; s.vy = RM ? 0 : (b[1] - a[1]) / dt * 16;
    kick();
  };
  const key = e => {
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const s = S.current;
    if (dirs[e.key]) {
      e.preventDefault(); s.user = true;
      const [dx, dy] = dirs[e.key], cur = s.cells[s.focus];
      let best = -1, bd = 1e9;
      s.cells.forEach((t, i) => {
        const ddx = (t.gx - cur.gx) / CELL, ddy = (t.gy - cur.gy) / CELL;
        if ((dx && Math.sign(ddx) !== dx) || (dy && Math.sign(ddy) !== dy) || (!ddx && !ddy)) return;
        const dd = Math.abs(dx ? ddx : ddy) * 2 + Math.abs(dx ? ddy : ddx) * 3;
        if (dd < bd) { bd = dd; best = i; }
      });
      if (best >= 0) { s.focus = best; glideTo(-s.cells[best].gx, -s.cells[best].gy); }
    }
    // Invio o spazio: apre; Maiusc+Invio o il tasto Menu: il pannello
    if (e.key === "ContextMenu" || (e.key === "Enter" && e.shiftKey)) { if (e.target === lensRef.current) { e.preventDefault(); peekAt(s.focus); } return; }
    if (e.key === "Enter" || e.key === " ") { if (e.target === lensRef.current) { e.preventDefault(); openAt(s.focus); } }
  };

  return (
    <div ref={lensRef} className="lens" data-garage-canvas="" data-garage-lens="" data-swipe-own="" tabIndex={0}
      aria-label="Garage: trascina per esplorare, frecce per spostarti, Invio per aprire, tieni premuto per la descrizione"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      <div className="fadeT" /><div className="fadeB" />
      <button ref={recRef} type="button" className="recenter" aria-label="Torna al centro" onClick={() => glideTo(0, 0)}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="8" cy="8" r="3" /><path d="M8 1v3M8 12v3M1 8h3M12 8h3" /></svg>
      </button>
      {items.map((t, i) => (
        <button key={t.id} ref={el => { tileRefs.current[i] = el; }} type="button" tabIndex={-1}
          className={"tile" + (t.soon ? " lock" : "")} style={t.soon ? undefined : { "--a": `var(--cat-${t.sec})` }}
          {...(t.soon ? { "data-soon": t.id } : { "data-game": t.id })} data-garage-tile={t.sec}
          aria-label={t.title + (t.soon ? ", in arrivo" : t.tag ? ". " + t.tag : "")} {...hold.bind(() => openAt(i), () => peekAt(i))}>
          <div className="in" data-garage-icon={t.id}><LensIcon id={t.id} /></div>
          {t.soon && <span className="clock" data-soon-clock=""><svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="#1C1405" strokeWidth="2" aria-hidden="true"><circle cx="7" cy="7" r="5.2" /><path d="M7 4.2V7l2 1.4" strokeLinecap="round" /></svg></span>}
          <span className="nm" aria-hidden="true">{t.short}</span>
        </button>
      ))}
    </div>
  );
}
