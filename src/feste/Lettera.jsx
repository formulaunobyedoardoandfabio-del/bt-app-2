// Lettera a Babbo Natale (5/12, Natale 2026): dal tasto sulla carta "NATALE" in cima alla Home.
// Stessa divisione della pagina del design "B&T: Lettera a Babbo Natale" (in alto l'intestazione, poi il titolo, la
// busta al centro, il tasto in basso; neve leggera), testi e suggerimenti nostri.
// Apri: la patta si gira e il foglio sale, col fondo che resta nella busta. Spedisci: la lettera si salva su Firebase
// (src/services/lettera.js), poi il foglio rientra, la patta si chiude, arriva il sigillo BT e la busta vola via.
// Animazioni solo transform e opacity; con "Rimuovi animazioni" i passaggi sono immediati e la neve è ferma.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fx } from "../services/fx";
import { local } from "../services/firebase";
import { prefersReduced, useBack } from "../App";

const DRAFT = "bt-lettera-bozza", SIGN = "bt-lettera-firma", COUNT = "bt-lettera-spedite";
// Desideri da toccare (nostri): si aggiungono al testo dove c'è il cursore.
const IDEE = ["Un posto in tribuna alla prima gara", "La tuta della mia scuderia", "Una stagione senza ritiri per il mio pilota", "Vedere un pit stop dal vivo", "Un giro sul simulatore"];

const CSS = `
.lt{--l-top:#141B46;--l-bottom:#060918;--l-frame:#2A3570;--l-strong:#F4F7FF;--l-muted:#B4BBD8;--l-faint:#7880A6;
 --l-env-back:#7A0B20;--l-env-side:#A8132E;--l-env-side-dark:#8E0E25;--l-env-front:#BF1838;--l-flap-out:#D9304F;--l-flap-in:#8E0E25;
 --l-paper:#FCF8EF;--l-paper-line:#E2D5BA;--l-paper-ink:#2E2440;--l-paper-margin:#E9A8A8;--l-paper-accent:#A8132E;--l-paper-edge:#EADFC8;
 --l-seal:#E3B44C;--l-seal-light:#F1CD72;--l-seal-dark:#B5862A;--l-seal-ink:#7A0B20;--l-action:#E3B44C;--l-action-text:#1C1405;--l-ok:#4CC38A;
 --l-font:"Titillium Web",system-ui,sans-serif;--l-hand:"Caveat","Dancing Script","Segoe Print","Bradley Hand",cursive;
 position:relative;height:100%;overflow:hidden;background:linear-gradient(180deg,var(--l-top),var(--l-bottom) 75%);color:var(--l-strong);font-family:var(--l-font);isolation:isolate}
.lt button,.lt input,.lt textarea{font:inherit;color:inherit}
.lt button{cursor:pointer;-webkit-tap-highlight-color:transparent}
.lt :focus-visible{outline:2px solid var(--l-strong);outline-offset:3px}
.lt .snow{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.lt .hdr{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;gap:10px;padding:14px 20px 0;z-index:6}
.lt .back{width:40px;height:40px;border-radius:50%;border:1px solid var(--l-frame);background:rgba(6,9,24,.5);display:grid;place-items:center;flex:none}
.lt .logo{width:30px;height:30px;border-radius:8px;background:#BF1838;display:grid;place-items:center;font:italic 900 14px/1 var(--l-font)}
.lt .hdr span{font-size:14px;font-weight:600;color:var(--l-muted)}
.lt .intro{position:absolute;left:24px;right:24px;top:76px;z-index:1}
.lt .intro h1{margin:0 0 10px;font:italic 900 34px/1.04 var(--l-font)}
.lt .intro p{margin:0;font-size:16px;line-height:1.45;color:var(--l-muted);max-width:30ch}
.lt .envwrap{position:absolute;left:50%;bottom:var(--env-bottom,112px);width:340px;height:220px;margin-left:-170px;z-index:2;transform-origin:50% 100%}
.lt .env{position:absolute;inset:0;perspective:1000px;will-change:transform}
.lt .env-back{position:absolute;inset:0;border-radius:12px;background:var(--l-env-back);box-shadow:0 24px 50px -18px rgba(0,0,0,.7)}
.lt .clip{position:absolute;left:14px;right:14px;bottom:0;top:calc(-1 * var(--env-top,500px));overflow:hidden;z-index:2;pointer-events:none}
.lt .letter{position:absolute;left:0;right:0;top:calc(var(--env-top,500px) + 14px);height:var(--lh,600px);background:var(--l-paper);border-radius:8px;box-shadow:0 -10px 30px -12px rgba(0,0,0,.45),inset 0 0 0 1px var(--l-paper-edge);color:var(--l-paper-ink);padding:18px 18px 0 30px;display:flex;flex-direction:column;pointer-events:auto}
.lt .letter::before{content:"";position:absolute;left:22px;top:0;bottom:0;width:1.5px;background:var(--l-paper-margin)}
.lt .ldate{align-self:flex-end;font:500 17px/1 var(--l-hand);color:var(--l-faint)}
.lt .lhi{font:700 30px/1.1 var(--l-hand);color:var(--l-paper-accent);margin-top:2px}
.lt .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.lt textarea{flex:1;min-height:110px;resize:none;border:0;outline:0;margin-top:8px;padding:2px 0 0;font:500 24px/30px var(--l-hand);color:var(--l-paper-ink);background:transparent;background-image:linear-gradient(transparent 29px,var(--l-paper-line) 29px,var(--l-paper-line) 30px);background-size:100% 30px;background-attachment:local}
.lt textarea::placeholder{color:rgba(46,36,64,.38)}
.lt .letter textarea:focus-visible{outline:1.5px dashed rgba(168,19,46,.45);outline-offset:4px;border-radius:6px}
.lt .chips{display:flex;gap:6px;overflow-x:auto;padding:8px 18px 6px 0;margin-right:-18px;scrollbar-width:none}
.lt .chips::-webkit-scrollbar{display:none}
.lt .chip{flex:none;border:1px solid rgba(168,19,46,.35);background:rgba(168,19,46,.1);color:var(--l-paper-accent);border-radius:999px;padding:6px 11px;font-size:13px;font-weight:600;min-height:32px}
.lt .chip:active{transform:scale(.96)}
.lt .count{font:600 11px/1 var(--l-font);color:var(--l-faint);text-align:right;padding-bottom:6px}
.lt .count.max{color:var(--l-paper-accent)}
.lt .sign{display:flex;align-items:center;gap:8px;padding:2px 0 8px;font:500 22px/1 var(--l-hand);color:var(--l-faint)}
.lt .sign input{flex:1;min-width:0;border:0;border-bottom:1.5px solid var(--l-paper-line);background:transparent;font:700 24px/1.2 var(--l-hand);color:var(--l-paper-ink);padding:2px 2px 4px;outline:0}
.lt .sign input:focus{border-bottom-color:var(--l-paper-accent)}
.lt .pocket{position:absolute;inset:0;z-index:3;pointer-events:none}
.lt .pocket svg{width:100%;height:100%;display:block;overflow:visible}
.lt .addr{font-family:var(--l-hand);fill:var(--l-paper)}
.lt .flap{position:absolute;left:0;top:0;width:340px;height:134px;transform-origin:50% 1px;transform-style:preserve-3d;z-index:4;pointer-events:none}
.lt .flap svg{position:absolute;inset:0;width:100%;height:100%;backface-visibility:hidden;overflow:visible}
.lt .flap .in{transform:rotateX(180deg)}
.lt .seal{position:absolute;left:50%;top:122px;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;z-index:5;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,var(--l-seal-light),var(--l-seal) 55%,var(--l-seal-dark));box-shadow:0 4px 10px rgba(0,0,0,.35),inset 0 0 0 3px rgba(181,134,42,.6);font:italic 900 17px/1 var(--l-font);color:var(--l-seal-ink);opacity:0;transform:scale(0)}
.lt .spark{position:absolute;width:10px;height:10px;margin:-5px;background:var(--l-seal-light);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);z-index:3;pointer-events:none}
.lt .cta{position:absolute;left:24px;right:24px;bottom:22px;z-index:6}
.lt .btn{width:100%;height:54px;border:0;border-radius:14px;background:var(--l-action);color:var(--l-action-text);font-size:17px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 10px 24px -10px rgba(227,180,76,.7);transition:transform .15s,opacity .2s}
.lt .btn:active{transform:scale(.98)}
.lt .btn:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}
.lt .btn.ghost{background:transparent;color:var(--l-strong);box-shadow:inset 0 0 0 1px var(--l-frame)}
.lt .hint{margin:8px 0 0;text-align:center;font-size:12px;color:var(--l-faint);min-height:16px}
.lt .hint.err{color:#FF8A8A}
.lt .done{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;justify-content:center;padding:0 24px 120px;text-align:center}
.lt .done svg{margin:0 auto 18px}
.lt .done h2{margin:0 0 8px;font:italic 900 34px/1.05 var(--l-font)}
.lt .done p{margin:0 auto;max-width:28ch;font-size:16px;line-height:1.45;color:var(--l-muted)}
.lt .done .stat{margin-top:16px;font-size:13px;color:var(--l-faint)}
.lt .done .stat b{color:var(--l-ok)}
.lt [hidden]{display:none!important}
@media (prefers-reduced-motion:reduce){.lt .btn{transition:none}}
`;

const ICON = {
  open: <svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 6.5L10 1.5l8.5 5V14.5h-17z" /><path d="M1.5 6.5L10 11l8.5-4.5" /></svg>,
  send: <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M16.5 1.5L1.5 8l6 2.5 2.5 6z" /><path d="M16.5 1.5L7.5 10.5" /></svg>,
  again: <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M9 3v12M3 9h12" /></svg>,
};

// Neve (canvas): ferma con "Rimuovi animazioni".
function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, x = c && c.getContext && c.getContext("2d"); if (!x) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0, raf = 0, alive = true;
    const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); window.addEventListener("resize", size);
    const F = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: .6 + Math.random() * 2.1, v: .25 + Math.random() * .7, d: Math.random() * 6.28 }));
    const draw = () => { x.clearRect(0, 0, W, H); F.forEach(f => { x.globalAlpha = .35 + f.r / 4; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fillStyle = "#F4F7FF"; x.fill(); }); };
    if (prefersReduced()) { draw(); return () => window.removeEventListener("resize", size); }
    const tick = () => { if (!alive) return; F.forEach(f => { f.y += f.v; f.d += .01; f.x += Math.sin(f.d) * .3; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } }); draw(); raf = requestAnimationFrame(tick); };
    tick();
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}

// Font scritto a mano (Caveat) da Google Fonts, una volta; senza rete resta il corsivo del telefono.
let fontAsked = false;
const askFont = () => {
  if (fontAsked || typeof document === "undefined") return; fontAsked = true;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap"; document.head.appendChild(l);
};

export default function LetteraScreen({ onBack, onSend }) {
  const rootRef = useRef(null), envRef = useRef(null), letterRef = useRef(null), flapRef = useRef(null), sealRef = useRef(null), introRef = useRef(null), ctaRef = useRef(null), doneRef = useRef(null), msgRef = useRef(null);
  const [state, setState] = useState("closed");   // closed | busy | open | sent
  const [msg, setMsg] = useState(() => String(local.get(DRAFT) || ""));
  const [who, setWho] = useState(() => String(local.get(SIGN) || ""));
  const [err, setErr] = useState("");
  const [phase, setPhase] = useState("open");   // cosa fa il tasto in basso: open | send | again
  const [sent, setSent] = useState(() => Number(local.get(COUNT)) || 0);
  const [geo, setGeo] = useState(null);   // misure della busta per questo schermo
  const geoRef = useRef(null), stRef = useRef("closed"), alive = useRef(true), idle = useRef(null), pendingId = useRef(null);
  const RM = prefersReduced();
  useEffect(() => { askFont(); return () => { alive.current = false; }; }, []);
  useEffect(() => { stRef.current = state; }, [state]);
  useEffect(() => { local.set(DRAFT, msg); }, [msg]);
  useEffect(() => { local.set(SIGN, who); }, [who]);
  useBack(true, () => { if (stRef.current !== "busy") onBack(); });

  // Misure: il foglio sale fino sotto l'intestazione ma il fondo resta nella busta.
  useLayoutEffect(() => {
    const el = rootRef.current; if (!el) return undefined;
    const layout = () => {
      const H = el.clientHeight, W = el.clientWidth;
      const envBottom = Math.max(92, Math.min(118, H * .13)), envTop = H - envBottom - 220, top = 64, lh = Math.max(360, envTop - top + 150);
      const g = { envBottom, envTop, lh, rise: envTop + 14 - top, pad: lh - (envTop - top) + 14, scale: Math.min(1, (W - 20) / 340) };
      geoRef.current = g; setGeo(g);
      if (stRef.current === "open" && letterRef.current) letterRef.current.style.transform = `translateY(${-g.rise}px)`;
    };
    layout();
    let ro = null;
    if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(layout); ro.observe(el); } else window.addEventListener("resize", layout);
    return () => { if (ro) ro.disconnect(); else window.removeEventListener("resize", layout); };
  }, []);
  // La busta chiusa ondeggia piano.
  const startIdle = () => { if (RM || !envRef.current || !envRef.current.animate) return; idle.current = envRef.current.animate([{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(-6px) rotate(-.6deg)" }, { transform: "translateY(0) rotate(0)" }], { duration: 3200, iterations: Infinity, easing: "ease-in-out" }); };
  const stopIdle = () => { if (idle.current) { idle.current.cancel(); idle.current = null; } };
  useEffect(() => { startIdle(); return stopIdle; }, []);

  // Animazione con stato finale tenuto (Web Animations); con "Rimuovi animazioni" è immediata.
  const run = (el, kf, o) => {
    if (!el || !el.animate) return Promise.resolve();
    const a = el.animate(kf, { fill: "forwards", ...o, ...(RM ? { duration: 1, delay: 0 } : {}) });
    return a.finished.then(() => { try { a.commitStyles(); } catch (e) { /* elemento tolto */ } a.cancel(); }, () => {});
  };
  const wait = ms => new Promise(r => setTimeout(r, RM ? 0 : ms));

  const openEnv = async () => {
    const g = geoRef.current; if (!g) return;
    setState("busy"); setErr(""); stopIdle(); fx.play("tick");
    run(introRef.current, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-10px)" }], { duration: 250, easing: "ease-in" });
    await run(envRef.current, [{ transform: "none" }, { transform: "translateY(4px) scale(.985)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    await run(flapRef.current, [{ transform: "rotateX(0deg)" }, { transform: "rotateX(180deg)" }], { duration: 560, easing: "cubic-bezier(.45,.05,.3,1)" });
    if (flapRef.current) flapRef.current.style.zIndex = 1;
    fx.play("swoosh");
    await run(letterRef.current, [{ transform: "translateY(0)" }, { transform: `translateY(${-g.rise * 1.02}px)`, offset: .82 }, { transform: `translateY(${-g.rise}px)` }], { duration: 950, easing: "cubic-bezier(.2,.75,.25,1)" });
    if (!alive.current) return;
    setState("open"); setPhase("send");
    if (window.matchMedia && window.matchMedia("(hover:hover)").matches && msgRef.current) msgRef.current.focus({ preventScroll: true });
  };
  const spark = () => {
    const env = envRef.current, root = rootRef.current; if (!env || !root || !env.animate) return;
    const r = env.getBoundingClientRect(), p = root.getBoundingClientRect(), s = document.createElement("i"); s.className = "spark";
    s.style.left = (r.left - p.left + r.width * (.3 + Math.random() * .4)) + "px"; s.style.top = (r.top - p.top + r.height * (.45 + Math.random() * .35)) + "px"; root.appendChild(s);
    const sc = .5 + Math.random() * .9;
    s.animate([{ opacity: 1, transform: `scale(${sc}) rotate(0)` }, { opacity: 0, transform: `translate(${-20 + Math.random() * 16}px,${14 + Math.random() * 24}px) scale(0) rotate(90deg)` }], { duration: 700 + Math.random() * 300, easing: "ease-out" }).finished.then(() => s.remove(), () => s.remove());
  };
  const sendLetter = async () => {
    const g = geoRef.current; if (!g) return;
    if (!msg.trim()) { if (msgRef.current) msgRef.current.focus(); return; }
    setState("busy"); setErr("");
    // stesso id per i nuovi tentativi della stessa lettera (niente doppioni se quella di prima arriva dopo)
    if (!pendingId.current) pendingId.current = "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try { await onSend(msg, who, pendingId.current); pendingId.current = null; }
    catch (e) { if (!alive.current) return; setErr((e && e.message) || "Lettera non spedita: riprova."); setState("open"); fx.buzz("light"); return; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    run(ctaRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
    await run(letterRef.current, [{ transform: `translateY(${-g.rise}px)` }, { transform: `translateY(${-g.rise - 10}px)`, offset: .15 }, { transform: "translateY(0)" }], { duration: 760, easing: "cubic-bezier(.55,0,.6,1)" });
    if (flapRef.current) flapRef.current.style.zIndex = 4;
    await run(flapRef.current, [{ transform: "rotateX(180deg)" }, { transform: "rotateX(0deg)" }], { duration: 480, easing: "cubic-bezier(.5,0,.3,1)" });
    run(envRef.current, [{ transform: "none" }, { transform: "scale(.97,.95)" }, { transform: "none" }], { duration: 300, easing: "ease-out" });
    fx.play("clack"); fx.buzz("medium");
    await run(sealRef.current, [{ opacity: 0, transform: "scale(0) rotate(-30deg)" }, { opacity: 1, transform: "scale(1.25) rotate(6deg)", offset: .65 }, { opacity: 1, transform: "scale(1) rotate(0)" }], { duration: 380, easing: "ease-out" });
    await wait(260);
    // volo: rincorsa, poi via in alto a destra con la scia
    const sp = RM ? null : setInterval(spark, 45);
    fx.play("swoosh");
    await run(envRef.current, [{ transform: "none", offset: 0 }, { transform: "translate(-14px,14px) rotate(-7deg) scale(.94)", offset: .22, easing: "cubic-bezier(.3,0,.2,1)" }, { transform: "translate(60px,-210px) rotate(10deg) scale(.7)", offset: .55 }, { transform: "translate(330px,-760px) rotate(28deg) scale(.32)", offset: 1 }], { duration: 1250, easing: "cubic-bezier(.5,0,.75,.4)" });
    if (sp) clearInterval(sp);
    if (!alive.current) return;
    const n = sent + 1; setSent(n); local.set(COUNT, n); setMsg("");
    fx.play("bell"); fx.buzz("success");
    setState("sent"); setPhase("again");
    requestAnimationFrame(() => { run(doneRef.current, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); run(ctaRef.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); });
  };
  const again = async () => {
    setState("busy");
    await run(doneRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
    if (sealRef.current) { sealRef.current.style.opacity = 0; sealRef.current.style.transform = "scale(0)"; }
    if (letterRef.current) letterRef.current.style.transform = "translateY(0)";
    if (flapRef.current) { flapRef.current.style.transform = "rotateX(0deg)"; flapRef.current.style.zIndex = 4; }
    setState("closed"); setPhase("open");
    requestAnimationFrame(async () => {
      run(introRef.current, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 200 });
      await run(envRef.current, [{ transform: "translateY(-620px) rotate(-8deg)" }, { transform: "translateY(14px) rotate(1.5deg)", offset: .72 }, { transform: "translateY(-4px)", offset: .88 }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.3,.7,.4,1)" });
      if (alive.current) startIdle();
    });
  };
  const addIdea = t => {
    const el = msgRef.current, v = msg, s = el && el.selectionStart != null ? el.selectionStart : v.length, pre = v.slice(0, s);
    const sep = pre && !/\s$/.test(pre) ? (/[.!?]$/.test(pre.trim()) ? " " : ", ") : "";
    const ins = sep + (pre.trim() ? t.charAt(0).toLowerCase() + t.slice(1) : t);
    if ((v + ins).length > 600) return;
    setMsg(pre + ins + v.slice(s)); fx.play("tick");
    requestAnimationFrame(() => { if (el) { el.focus({ preventScroll: true }); el.selectionStart = el.selectionEnd = s + ins.length; } });
  };
  const go = () => { if (state === "busy") return; if (state === "closed") openEnv(); else if (state === "open") sendLetter(); else if (state === "sent") again(); };
  const date = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long" });
  const g = geo || { envBottom: 112, envTop: 500, lh: 600, pad: 0, scale: 1 };
  const btn = { open: ["open", "Apri la busta"], send: ["send", "Spedisci la lettera"], again: ["again", "Scrivi un'altra lettera"] }[phase];
  const noText = state === "open" && !msg.trim();

  return (
    <div ref={rootRef} className="lt" data-lettera={state} style={{ "--env-bottom": g.envBottom + "px", "--env-top": g.envTop + "px", "--lh": g.lh + "px" }}>
      <style>{CSS}</style>
      <Snow />
      <header className="hdr">
        <button type="button" className="back" aria-label="Indietro" onClick={() => state !== "busy" && onBack()}><svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L2 8l6 6" /></svg></button>
        <div className="logo" aria-hidden="true">BT</div><span>Natale 2026</span>
      </header>
      <section ref={introRef} className="intro" hidden={state === "open" || state === "sent"}>
        <h1>La letterina<br />per il Polo Nord</h1>
        <p>Tira fuori il foglio, scrivi cosa vuoi trovare sotto l'albero e affidalo alla posta di Babbo Natale.</p>
      </section>

      <div className="envwrap" style={{ transform: g.scale < 1 ? `scale(${g.scale})` : undefined, visibility: state === "sent" ? "hidden" : undefined }}>
        <div ref={envRef} className="env">
          <div className="env-back" />
          <div className="clip">
            <form ref={letterRef} className="letter" aria-label="Lettera" inert={state !== "open" ? "" : undefined} onSubmit={e => e.preventDefault()} style={{ paddingBottom: g.pad }}>
              <small className="ldate">{date}</small><b className="lhi">Caro Babbo Natale,</b>
              <label className="sr" htmlFor="letteraMsg">Il testo della lettera</label>
              <textarea id="letteraMsg" ref={msgRef} maxLength={600} value={msg} placeholder="quest'anno ho tifato fino all'ultimo giro e vorrei…" onChange={e => setMsg(e.target.value)}
                onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") sendLetter(); }} />
              <div className="chips" aria-label="Idee da aggiungere">{IDEE.map(t => <button key={t} type="button" className="chip" data-lettera-chip="" onClick={() => addIdea(t)}>+ {t}</button>)}</div>
              <div className={"count" + (msg.length >= 600 ? " max" : "")}>{msg.length}/600</div>
              <div className="sign"><label htmlFor="letteraWho">Firmato</label><input id="letteraWho" maxLength={40} autoComplete="given-name" placeholder="il tuo nome" value={who} onChange={e => setWho(e.target.value)} /></div>
            </form>
          </div>
          <div className="pocket">
            <svg viewBox="0 0 340 220" aria-hidden="true"><defs><clipPath id="ltRound"><rect width="340" height="220" rx="12" /></clipPath></defs>
              <g clipPath="url(#ltRound)"><path d="M0 0L170 132L0 220Z" fill="var(--l-env-side)" /><path d="M340 0L170 132L340 220Z" fill="var(--l-env-side-dark)" /><path d="M0 220L170 112L340 220Z" fill="var(--l-env-front)" /><path d="M0 220L170 112L340 220" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="1.5" /></g>
              <text className="addr" x="26" y="182" fontSize="19" fontWeight="700">Per: Babbo Natale</text><text className="addr" x="26" y="203" fontSize="17" opacity=".85">Laboratorio dei regali, Polo Nord</text>
              <g transform="translate(268 150) rotate(7)"><rect x="-1" y="-1" width="46" height="54" rx="2" fill="var(--l-paper)" stroke="var(--l-paper-edge)" strokeDasharray="3 2.2" strokeWidth="2" /><rect x="5" y="5" width="34" height="42" rx="1.5" fill="none" stroke="var(--l-paper-accent)" strokeWidth="1.2" /><path d="M22 12l3.5 8 8.5.6-6.5 5.5 2.1 8.3L22 30l-7.6 4.4 2.1-8.3L10 20.6l8.5-.6z" fill="var(--l-seal)" /><text x="22" y="44" fontSize="6.5" fontWeight="700" textAnchor="middle" fill="var(--l-paper-accent)" fontFamily="Titillium Web,sans-serif">B&amp;T · 2026</text></g>
              <g transform="translate(252 152)" opacity=".7" fill="none" stroke="var(--l-paper)"><circle r="17" strokeWidth="1.3" /><circle r="12" strokeWidth=".8" /><path d="M20 -6h26M20 0h26M20 6h26" strokeWidth="1.1" /><text y="2.5" fontSize="6" fontWeight="700" textAnchor="middle" fill="var(--l-paper)" stroke="none" fontFamily="Titillium Web,sans-serif">POLO N.</text></g>
            </svg>
          </div>
          <div ref={flapRef} className="flap">
            <svg className="out" viewBox="0 0 340 134" aria-hidden="true"><path d="M0 0H340L186 124Q170 136 154 124Z" fill="var(--l-flap-out)" /><path d="M0 0L154 124Q170 136 186 124L340 0" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="1.5" /></svg>
            <svg className="in" viewBox="0 0 340 134" aria-hidden="true"><path d="M0 0H340L186 124Q170 136 154 124Z" fill="var(--l-flap-in)" /><path d="M40 6H300L180 102Q170 110 160 102Z" fill="rgba(255,255,255,.05)" /></svg>
          </div>
          <div ref={sealRef} className="seal" aria-hidden="true">BT</div>
        </div>
      </div>

      <section ref={doneRef} className="done" hidden={state !== "sent"} aria-live="polite" data-lettera-done={state === "sent" ? "" : undefined}>
        <svg width="180" height="96" viewBox="0 0 180 96" aria-hidden="true"><path d="M8 88C40 86 62 60 88 52S140 40 166 10" fill="none" stroke="var(--l-seal-light)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" /><g transform="translate(150 6) rotate(-28)"><rect width="30" height="20" rx="3" fill="var(--l-env-front)" /><path d="M0 1L15 12L30 1" fill="none" stroke="var(--l-flap-out)" strokeWidth="2" /><circle cx="15" cy="12" r="4" fill="var(--l-seal)" /></g></svg>
        <h2>Lettera partita!</h2>
        <p>Sta volando verso il Polo Nord. Resta salvata nel B&T insieme alle lettere degli altri tifosi.</p>
        <div className="stat" data-lettera-count={sent}>Lettere spedite da questo telefono: <b>{sent}</b></div>
      </section>

      <div ref={ctaRef} className="cta">
        <button type="button" className={"btn" + (state === "sent" ? " ghost" : "")} data-lettera-go={btn[0]} disabled={state === "busy" || noText} onClick={go}>{ICON[btn[0]]}<span>{state === "busy" && btn[0] === "send" ? "Spedisco…" : btn[1]}</span></button>
        <p className={"hint" + (err ? " err" : "")} role={err ? "alert" : undefined}>{err || (noText ? "Scrivi almeno un desiderio per spedirla" : "")}</p>
      </div>
    </div>
  );
}
