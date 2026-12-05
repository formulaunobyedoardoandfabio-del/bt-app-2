// Griglia dell'Avvento (1/12): la sorpresa del tema di Natale, dalla carta "NATALE" in cima alla Home.
// 5/12: design "B&T: Griglia dell'Avvento" (griglia di partenza vera: asfalto, piazzole dipinte di bianco, semaforo,
// regali, neve leggera). Firma: "lights out" prima di aprire la casella di oggi, poi il coperchio del regalo vola via.
// Dentro: i fatti veri della stagione 2026 (vincitore e pole di ogni GP, record) presi dai dati dell'app
// (src/logic/advent.js). Una casella al giorno di dicembre (giorno di Roma); quelle passate si possono aprire anche dopo.
// Tutte e 24 aperte: trofeo segreto "Pole di Natale". Caricata con React.lazy (pezzo "avvento") e withBtData.
import React, { useEffect, useMemo, useRef, useState } from "react";
import BtAdvent from "../logic/advent";
import BtHolidays from "../logic/holidays";
import { fx } from "../services/fx";
import { local } from "../services/firebase";
import { DRIVERS, driverCode, nowMs, prefersReduced, useBack } from "../App";

const KEY = "bt-advent-2026";

/* Direzione: griglia di partenza vera (asfalto, piazzole dipinte, semaforo) + Natale (regali, neve leggera).
   Animazioni solo transform e opacity; con "Rimuovi animazioni" niente semaforo, coperchio e neve. */
const CSS = `
.adv{--a-bg:#000;--a-asphalt:#0B0C0F;--a-raised:#131419;--a-surface:#1C1E25;--a-border:#232329;--a-strong:#fff;--a-default:#ECECEF;--a-muted:#A1A1AA;--a-faint:#6B6B75;
 --a-paint:rgba(255,255,255,.9);--a-paint-faint:rgba(255,255,255,.22);--a-brand:#FF1801;--a-gift:#D9142F;--a-gift-dark:#7A0B18;--a-ribbon:#F5B83D;--a-ribbon-light:#FFD27A;--a-ribbon-dark:#9A6A12;
 --a-opened:#34D399;--a-opened-bg:#0E2A1F;--a-today:#F5B83D;--a-light-on:#FF1801;--a-light-off:#2A0A0A;--a-scrim:rgba(0,0,0,.66);--a-font:"Titillium Web",system-ui,sans-serif;
 position:relative;height:100%;overflow:hidden;background:var(--a-bg);color:var(--a-default);font-family:var(--a-font);isolation:isolate}
.adv button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.adv :focus-visible{outline:2px solid #fff;outline-offset:3px}
.adv .scroll{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.adv .scroll::-webkit-scrollbar{display:none}
.adv .hdr{display:flex;align-items:center;gap:14px;padding:18px 24px 0}
.adv .back{width:44px;height:44px;border-radius:50%;border:1px solid var(--a-border);background:var(--a-raised);display:grid;place-items:center;flex:none}
.adv .hdr h1{margin:0;font:italic 900 24px/1 var(--a-font);color:var(--a-strong);text-transform:uppercase}
.adv .sub{margin:14px 24px 0;font-size:15px;line-height:1.45;color:var(--a-muted)}
.adv .prog{margin:16px 24px 0;padding:12px 14px;border-radius:14px;background:var(--a-raised);border:1px solid var(--a-border)}
.adv .prog .row{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.adv .prog b{font:italic 900 22px/1 var(--a-font);color:var(--a-strong)}.adv .prog b span{color:var(--a-faint);font-size:15px}
.adv .prog small{font-size:13px;color:var(--a-today);font-weight:700}
.adv .segs{display:grid;grid-template-columns:repeat(24,1fr);gap:3px;margin-top:10px}
.adv .segs i{height:6px;border-radius:2px;background:var(--a-border)}
.adv .segs i.o{background:var(--a-opened)}.adv .segs i.t{background:var(--a-today);box-shadow:0 0 8px var(--a-today)}.adv .segs i.m{background:transparent;box-shadow:inset 0 0 0 1px var(--a-today)}
.adv .track{position:relative;margin:18px 0 0;padding:0 24px 120px;background:radial-gradient(rgba(255,255,255,.035) 1px,transparent 1.2px) 0 0/7px 7px,radial-gradient(rgba(255,255,255,.025) 1px,transparent 1.2px) 3px 4px/11px 11px,linear-gradient(180deg,var(--a-asphalt),#08090B)}
.adv .gantry{position:sticky;top:0;z-index:4;margin:0 -24px;padding:12px 24px 10px;background:linear-gradient(180deg,var(--a-bg) 60%,transparent)}
.adv .lights{display:flex;justify-content:center;gap:10px;padding:8px 14px;margin:0 auto;width:max-content;border-radius:12px;background:#111216;border:1px solid var(--a-border);box-shadow:0 10px 24px -12px rgba(0,0,0,.8)}
.adv .pod{width:34px;height:34px;border-radius:9px;background:#08080A;display:grid;place-items:center}
.adv .pod i{width:22px;height:22px;border-radius:50%;background:var(--a-light-off);box-shadow:inset 0 2px 4px rgba(0,0,0,.6);position:relative}
.adv .pod i::after{content:"";position:absolute;inset:0;border-radius:50%;background:var(--a-light-on);box-shadow:0 0 14px 3px rgba(255,24,1,.7);opacity:0;transition:opacity .08s}
.adv .pod.on i::after{opacity:1}
.adv .lcap{text-align:center;font-size:11px;color:var(--a-faint);margin-top:6px;min-height:14px;font-weight:600}
.adv .lcap.go{color:var(--a-today)}
.adv .start{height:14px;margin:6px 0 22px;background:repeating-conic-gradient(var(--a-paint) 0 25%,#0A0A0A 0 50%) 0 0/14px 14px;opacity:.9;border-radius:2px}
.adv .cols{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}
.adv .col{display:flex;flex-direction:column;gap:26px}.adv .col.r{padding-top:62px}
.adv .slot{position:relative;height:112px;border:0;background:transparent;text-align:left;padding:14px 10px 10px 12px;border-radius:4px;display:flex;flex-direction:column;justify-content:space-between;transition:transform .12s}
.adv .slot::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:var(--a-paint);border-radius:1px}
.adv .slot::after{content:"";position:absolute;inset:0 0 auto 0;height:46px;border-left:4px solid var(--a-paint);border-right:4px solid var(--a-paint);border-radius:1px;pointer-events:none}
.adv .slot .n{font:italic 900 34px/1 var(--a-font);color:var(--a-strong);position:relative;z-index:1}
.adv .slot .st{display:flex;align-items:center;gap:6px;font:italic 700 13px/1 var(--a-font);text-transform:uppercase;position:relative;z-index:1}
.adv .slot .gift{position:absolute;right:10px;bottom:12px;width:54px;height:54px;z-index:1}
.adv .slot.locked::before{background:var(--a-paint-faint)}.adv .slot.locked::after{border-color:var(--a-paint-faint)}
.adv .slot.locked .n{color:rgba(255,255,255,.28)}.adv .slot.locked .st{color:var(--a-faint)}
.adv .slot.opened{background:linear-gradient(180deg,rgba(14,42,31,.85),transparent 92%)}
.adv .slot.opened .st{color:var(--a-opened)}
.adv .slot.missed .st{color:var(--a-today)}
.adv .slot.today{background:radial-gradient(90% 80% at 70% 70%,rgba(245,184,61,.22),transparent 70%)}
.adv .slot.today .st{color:var(--a-today)}
.adv .slot.today::before,.adv .slot.today::after{box-shadow:0 0 12px rgba(245,184,61,.55)}
.adv .slot.today .gift{width:64px;height:64px;right:6px;bottom:8px}
.adv .slot:active{transform:scale(.98)}
.adv .slot.shake{animation:adv-shake .38s}
@keyframes adv-shake{20%,60%{transform:translateX(-4px)}40%,80%{transform:translateX(4px)}}
.adv .bob{animation:adv-bob 2.6s ease-in-out infinite;transform-origin:50% 100%}
@keyframes adv-bob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(-3deg)}}
.adv .halo{position:absolute;right:4px;bottom:2px;width:76px;height:22px;border-radius:50%;background:radial-gradient(closest-side,rgba(245,184,61,.5),transparent);animation:adv-halo 2.6s ease-in-out infinite;z-index:0}
@keyframes adv-halo{0%,100%{opacity:.9;transform:scaleX(1)}50%{opacity:.5;transform:scaleX(.8)}}
.adv .finish{margin-top:30px;text-align:center;font:italic 900 14px/1 var(--a-font);color:var(--a-faint);text-transform:uppercase}
.adv .finish .start{margin:10px 0 8px}
.adv .trophy{margin:14px 0 0;text-align:center;font-size:12px;color:var(--a-faint)}
.adv .toast{position:absolute;left:50%;bottom:28px;transform:translateX(-50%) translateY(20px);background:var(--a-surface);border:1px solid var(--a-border);border-radius:99px;padding:10px 16px;font-size:14px;font-weight:600;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;z-index:8;white-space:nowrap}
.adv .toast.on{opacity:1;transform:translateX(-50%) translateY(0)}
.adv .scrim{position:absolute;inset:0;background:var(--a-scrim);z-index:9;opacity:0;pointer-events:none;transition:opacity .25s}
.adv .scrim.on{opacity:1;pointer-events:auto}
.adv .sheet{position:absolute;left:0;right:0;bottom:0;z-index:10;background:var(--a-raised);border-top:1px solid var(--a-border);border-radius:22px 22px 0 0;padding:10px 24px 26px;transform:translateY(105%);transition:transform .45s cubic-bezier(.2,.85,.25,1);max-height:82%;overflow:auto}
.adv .sheet.on{transform:none}
.adv .grab{width:42px;height:5px;border-radius:3px;background:var(--a-border);margin:0 auto 14px}
.adv .sheet .tag{font:italic 700 13px/1 var(--a-font);color:var(--a-today);text-transform:uppercase}
.adv .sheet h2{margin:10px 0 12px;font:italic 900 28px/1.05 var(--a-font);color:var(--a-strong)}
.adv .sheet p{margin:0 0 10px;font-size:16px;line-height:1.5;color:var(--a-default)}
.adv .sheet .src{font-size:12px;color:var(--a-faint)}
.adv .sheet .btn{margin-top:16px;width:100%;height:50px;border:0;border-radius:14px;background:var(--a-brand);color:var(--a-strong);font-size:16px;font-weight:700}
.adv .spark{position:absolute;width:9px;height:9px;margin:-4.5px;background:var(--a-ribbon-light);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);pointer-events:none;z-index:6}
.adv .snow{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
@media (prefers-reduced-motion:reduce){.adv *{animation:none!important;transition:none!important}}
`;

const LOCK = <svg width="11" height="13" viewBox="0 0 11 13" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="1" y="5.5" width="9" height="6.5" rx="1.5" /><path d="M3 5.5V4a2.5 2.5 0 0 1 5 0v1.5" /></svg>;
function Gift({ big }) {
  return (
    <svg className={"gift" + (big ? " bob" : "")} viewBox="0 0 64 64" aria-hidden="true">
      <g className="gbody"><rect x="10" y="28" width="44" height="30" rx="4" fill="var(--a-gift)" /><rect x="10" y="28" width="44" height="7" fill="var(--a-gift-dark)" opacity=".45" /><rect x="28" y="28" width="8" height="30" fill="var(--a-ribbon)" /></g>
      <g className="glid"><rect x="6" y="19" width="52" height="11" rx="3" fill="var(--a-gift)" /><rect x="28" y="19" width="8" height="11" fill="var(--a-ribbon)" /><path d="M32 19c-5-10-16-10-14-3 1.5 4 9 4 14 3zM32 19c5-10 16-10 14-3-1.5 4-9 4-14 3z" fill="var(--a-ribbon)" stroke="var(--a-ribbon-dark)" strokeWidth="1.2" /><circle cx="32" cy="19" r="3.2" fill="var(--a-ribbon-light)" /></g>
    </svg>
  );
}
const OPEN_ICON = <svg className="gift" viewBox="0 0 64 64" aria-hidden="true" style={{ width: 40, height: 40, right: 12, bottom: 14 }}><circle cx="32" cy="32" r="22" fill="rgba(52,211,153,.16)" stroke="var(--a-opened)" strokeWidth="2.5" /><path d="M22 33l7 7 13-15" fill="none" stroke="var(--a-opened)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// Neve leggera (canvas): ferma con "Rimuovi animazioni", si ferma da sola quando la schermata si chiude.
function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c || prefersReduced()) return undefined;
    const x = c.getContext && c.getContext("2d"); if (!x) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0, raf = 0, alive = true;
    const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); window.addEventListener("resize", size);
    const F = Array.from({ length: 36 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: .5 + Math.random() * 1.6, v: .2 + Math.random() * .5, d: Math.random() * 6 }));
    const t = () => {
      if (!alive) return;
      x.clearRect(0, 0, W, H);
      F.forEach(f => { f.y += f.v; f.d += .01; f.x += Math.sin(f.d) * .25; if (f.y > H) { f.y = -3; f.x = Math.random() * W; } x.globalAlpha = .25 + f.r / 5; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fillStyle = "#fff"; x.fill(); });
      raf = requestAnimationFrame(t);
    };
    t();
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}

export default function AvventoScreen({ weekend, races = [], onBack, onAllOpen }) {
  const facts = useMemo(() => {
    const nameOf = code => { const d = DRIVERS.find(x => driverCode(x) === code); return d ? d.full : code; };
    const gpOf = cid => { const r = races.find(x => x && x.circuitId === cid); return r ? r.name : cid; };
    return BtAdvent.adventFacts({ races: (weekend && weekend.races) || [], quali: (weekend && weekend.quali) || [], nameOf, gpOf });
  }, [weekend, races]);
  const now = nowMs();
  const upTo = BtAdvent.openableUpTo(now);
  const [, month, day] = BtHolidays.romeParts(now);
  const [opened, setOpened] = useState(() => { const v = local.get(KEY); return Array.isArray(v) ? v.filter(n => Number.isInteger(n)) : []; });
  const [shown, setShown] = useState(null);
  const [busy, setBusy] = useState(false);
  const [lights, setLights] = useState(0);        // luci rosse accese (0-5)
  const [cap, setCap] = useState(null);           // scritta sotto il semaforo durante la partenza
  const [toast, setToast] = useState("");
  const [shake, setShake] = useState(0);
  const rootRef = useRef(null), scrollRef = useRef(null), lastRef = useRef(0), alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(""), 1800); return () => clearTimeout(t); }, [toast]);
  useBack(shown != null, () => close());
  const reduced = prefersReduced();
  const wait = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms));

  const stateOf = n => opened.includes(n) ? "opened" : n === upTo ? "today" : n < upTo ? "missed" : "locked";
  const left = month === 12 && day < 25 ? 25 - day : null;
  const xmas = month === 12 ? (left ? `Mancano ${left} ${left === 1 ? "giorno" : "giorni"} a Natale` : day === 25 ? "Buon Natale!" : "Buone feste") : "";
  const caption = cap ? cap.text : !upTo ? "Si apre il 1° dicembre" : opened.includes(upTo) ? (upTo < 24 ? `Torna domani per la casella ${upTo + 1}` : "Hai aperto la griglia fino in fondo") : "Tocca la casella di oggi per partire";

  const markOpen = n => {
    if (opened.includes(n)) return;
    const next = [...opened, n].sort((a, b) => a - b);
    setOpened(next); local.set(KEY, next);
    if (BtAdvent.allOpen(next) && onAllOpen) onAllOpen();
  };
  function close() {
    setShown(null);
    const b = rootRef.current && rootRef.current.querySelector(`[data-advent-box="${lastRef.current}"]`);
    if (b) b.focus({ preventScroll: true });
  }
  // Scintille dal regalo aperto (solo transform e opacity).
  const burst = el => {
    const root = rootRef.current; if (!root || !el || !el.animate) return;
    const r = el.getBoundingClientRect(), P = root.getBoundingClientRect(), cx = r.left - P.left + r.width / 2, cy = r.top - P.top + r.height * .4;
    for (let i = 0; i < 16; i++) {
      const s = document.createElement("i"); s.className = "spark"; s.style.left = cx + "px"; s.style.top = cy + "px"; root.appendChild(s);
      const a = Math.random() * Math.PI * 2, dd = 30 + Math.random() * 50;
      s.animate([{ transform: "scale(.4)", opacity: 1 }, { transform: `translate(${Math.cos(a) * dd}px,${Math.sin(a) * dd - 20}px) scale(${.6 + Math.random()}) rotate(120deg)`, opacity: 0 }], { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.2,.8,.3,1)" }).finished.then(() => s.remove(), () => s.remove());
    }
  };
  // Lights out: 5 rosse una alla volta, pausa, tutte spente.
  const lightsOut = async () => {
    if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    await wait(250); setCap({ text: "Semaforo…" });
    for (let k = 1; k <= 5; k++) { if (!alive.current) return; setLights(k); fx.play("light"); fx.buzz("lights"); await wait(380); }
    await wait(450 + Math.random() * 500);
    setLights(0); setCap({ text: "Lights out! Via!", go: true }); fx.play("go"); fx.buzz("go");
  };
  const openDay = async (btn, n) => {
    setBusy(true); lastRef.current = n;
    try {
      if (n === upTo && !reduced) { await lightsOut(); btn.scrollIntoView({ block: "center", behavior: "smooth" }); await wait(350); }
      const lid = btn.querySelector(".glid"), body = btn.querySelector(".gbody"), gift = btn.querySelector(".gift");
      if (lid && lid.animate && !reduced) {
        if (gift) gift.classList.remove("bob");
        await lid.animate([{ transform: "none" }, { transform: "translateY(-6px) rotate(-6deg)", offset: .3 }, { transform: "translate(18px,-46px) rotate(38deg)", opacity: 0 }], { duration: 600, easing: "cubic-bezier(.3,.6,.4,1)", fill: "forwards" }).finished;
        burst(btn);
        if (body) await body.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(4px) scale(.9)", opacity: 0 }], { duration: 280, fill: "forwards" }).finished;
      }
      if (!alive.current) return;
      fx.play("done"); fx.buzz("success");
      markOpen(n);
      await wait(250);
      setShown(n);
    } finally { if (alive.current) { setBusy(false); setCap(null); } }
  };
  const tap = (e, n) => {
    if (busy) return;
    const s = stateOf(n);
    if (s === "locked") { fx.play("abort"); setShake(n * 1000 + (Date.now() % 1000)); setToast(`La casella ${n} si apre il ${n} dicembre`); return; }
    if (s === "opened") { fx.play("tick"); lastRef.current = n; setShown(n); return; }
    openDay(e.currentTarget, n);
  };

  const label = (n, s) => s === "opened" ? "Aperta" : s === "today" ? "Oggi · Apri" : s === "missed" ? "Da aprire" : <>{LOCK} {n} dic</>;
  const aria = (n, s) => s === "opened" ? `Casella ${n}, aperta: rileggi` : s === "today" ? `Casella ${n}, di oggi: aprila` : s === "missed" ? `Casella ${n}, non ancora aperta: aprila` : `Casella ${n}, si apre il ${n} dicembre`;
  const slot = n => {
    const s = stateOf(n), shaking = Math.floor(shake / 1000) === n;
    return (
      <button key={n + (shaking ? "-" + shake : "")} type="button" className={"slot " + s + (shaking ? " shake" : "")} data-advent-box={n}
        data-state={s === "opened" ? "open" : s === "locked" ? "locked" : "ready"} data-kind={s} aria-label={aria(n, s)} onClick={e => tap(e, n)}>
        <span className="n">P{n}</span>
        <span className="st">{label(n, s)}</span>
        {s === "today" && <span className="halo" aria-hidden="true" />}
        {(s === "today" || s === "missed") && <Gift big={s === "today"} />}
        {s === "opened" && OPEN_ICON}
      </button>
    );
  };
  const segClass = n => ({ opened: "o", today: "t", missed: "m", locked: "" })[stateOf(n)];

  return (
    <div ref={rootRef} className="adv" data-advent="">
      <style>{CSS}</style>
      <div ref={scrollRef} className="scroll">
        <header className="hdr">
          <button type="button" className="back" aria-label="Indietro" onClick={onBack}><svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L2 8l6 6" /></svg></button>
          <h1>Griglia dell'Avvento</h1>
        </header>
        <p className="sub">24 caselle come la griglia di partenza: una al giorno. Dentro, i fatti veri della stagione 2026.</p>
        <div className="prog" aria-live="polite">
          <div className="row"><b data-advent-count="">{opened.length}<span> / 24 aperte</span></b>{xmas && <small>{xmas}</small>}</div>
          <div className="segs" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} className={segClass(i + 1)} />)}</div>
        </div>
        <section className="track">
          <div className="gantry">
            <div className="lights" aria-hidden="true">{[1, 2, 3, 4, 5].map(k => <div key={k} className={"pod" + (lights >= k ? " on" : "")}><i /></div>)}</div>
            <div className={"lcap" + (cap && cap.go ? " go" : "")} data-advent-today={upTo || 0}>{caption}</div>
          </div>
          <div className="start" aria-hidden="true" />
          <div className="cols">
            <div className="col">{Array.from({ length: 12 }, (_, i) => slot(i * 2 + 1))}</div>
            <div className="col r">{Array.from({ length: 12 }, (_, i) => slot(i * 2 + 2))}</div>
          </div>
          <div className="finish"><div className="start" aria-hidden="true" />Traguardo: 24 dicembre</div>
          <p className="trophy">Apri tutte le 24 caselle per il trofeo segreto.</p>
        </section>
      </div>
      <Snow />
      <div className={"toast" + (toast ? " on" : "")} role="status">{toast}</div>
      <div className={"scrim" + (shown != null ? " on" : "")} onClick={close} />
      <section className={"sheet" + (shown != null ? " on" : "")} role="dialog" aria-modal="true" aria-hidden={shown == null ? "true" : "false"} aria-label={shown != null ? `Casella ${shown}` : undefined} data-advent-open={shown != null ? shown : undefined}>
        <div className="grab" />
        {shown != null && <>
          <div className="tag">Casella {shown} · {shown} dicembre</div>
          <h2>Il fatto del {shown === 1 ? "1°" : shown} dicembre</h2>
          <p data-advent-fact="">{facts[shown - 1]}</p>
          <div className="src">Dai dati della stagione 2026 dell'app.</div>
          <button type="button" className="btn" onClick={close} autoFocus>Torna alla griglia</button>
        </>}
      </section>
    </div>
  );
}
