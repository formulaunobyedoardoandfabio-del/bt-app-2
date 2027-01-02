// 12/12 (Edoardo, design "Sector 4: Fanta Oscar 2026"): a stagione finita, la serata dei premi di una lega FantaF1.
// Pagine del design: la serata (sipario), i candidati con la busta da aprire, il vincitore, il peggior scambio, tutti i
// premi; dalla serata la card per la chat (link "oscar" nella chat dell'app) e la storia Instagram (immagine 1080×1920).
// I premi li calcola src/logic/fantaoscar.js coi dati veri della lega: un premio senza dati non c'è. Niente voti: i
// vincitori escono dai numeri. Stile dell'app (nero, Titillium Web, numeri in JetBrains Mono); animazioni solo con
// transform e opacity, ferme con "Rimuovi animazioni".
import React, { useMemo, useState } from "react";
import FO from "../logic/fantaoscar";
import { driverById, teamById } from "../App";
import { shareImage } from "../ui/share-image";

const GOLD = "#F5B83D", RED = "#E8202F", OK = "#22C55E", BAD = "#EF4444";
const TONE = { ok: OK, bad: BAD, gold: GOLD };
const CSS = `
.fo4{position:fixed;inset:0;z-index:60;background:#000;color:#fff;font-family:"Titillium Web",system-ui,sans-serif;overflow:hidden}
.fo4 *{box-sizing:border-box}
.fo4 button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fo4 button:focus-visible{outline:3px solid ${GOLD};outline-offset:3px}
.fo4 .pg{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;display:flex;flex-direction:column;padding:calc(18px + env(safe-area-inset-top)) 20px calc(22px + env(safe-area-inset-bottom))}
.fo4 .num{font-family:"JetBrains Mono",ui-monospace,monospace;font-weight:800;font-variant-numeric:tabular-nums}
.fo4 .x{width:44px;height:44px;border-radius:50%;border:1px solid #2b2b31;background:#17171b;display:grid;place-items:center;flex:none;padding:0}
.fo4 .top{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;flex:none}
.fo4 .step{font-size:13px;font-weight:700;color:#c9c9cf}
.fo4 .bars{display:flex;gap:5px;margin-top:7px}.fo4 .bars i{width:14px;height:4px;border-radius:2px;background:#2b2b31}.fo4 .bars i.on{width:26px;background:${GOLD}}.fo4 .bars i.done{background:#8a6a2a}
.fo4 .av{position:relative;border-radius:50%;background:#0b0b0d;border:2px solid;display:grid;place-items:center;flex:none}
.fo4 .glow{position:absolute;pointer-events:none}
.fo4 .h1{position:relative;margin:0;font-style:italic;font-weight:900;line-height:1;letter-spacing:-.01em}
.fo4 .lead{position:relative;margin:10px 0 0;font-size:15px;line-height:1.45;color:#c9c9cf}
.fo4 .lbl{position:relative;font-size:13px;font-weight:700;color:#8e8e96}
.fo4 .cta{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:56px;border-radius:18px;border:0;background:#fff;color:#000;font-weight:900;font-size:17px;flex:none}
.fo4 .cta2{background:#17171b;border:1px solid #2b2b31;color:#fff}
.fo4 .acts{position:relative;margin-top:auto;padding-top:16px;display:flex;gap:10px;flex:none}
.fo4 .acts .cta{flex:1;font-size:16px}
.fo4 .note{font-size:12px;color:#8e8e96;text-align:center;line-height:1.4}
/* serata */
.fo4 .intro{padding-left:50px;padding-right:50px;text-align:center}
.fo4 .beam{position:absolute;top:-30px;width:230px;height:820px;transform-origin:50% 0;background:linear-gradient(to bottom,rgba(255,232,170,.5),rgba(255,232,170,0) 80%);clip-path:polygon(46% 0,54% 0,100% 100%,0 100%);mix-blend-mode:screen;pointer-events:none}
.fo4 .beam.l{left:10px;transform:rotate(6deg);animation:fo4-fade 1s 1.1s both,fo4-beamL 5s 1.1s ease-in-out infinite alternate}
.fo4 .beam.r{right:10px;transform:rotate(-6deg);animation:fo4-fade 1s 1.1s both,fo4-beamR 5s 1.1s ease-in-out infinite alternate}
.fo4 .spark{position:absolute;bottom:60px;border-radius:50%;background:#ffd27a;box-shadow:0 0 8px ${GOLD};opacity:0;animation:fo4-float linear infinite}
.fo4 .curtain{position:absolute;z-index:5;top:0;bottom:0;width:210px;pointer-events:none}
.fo4 .curtain.l{left:0;transform:translateX(-176px);background:repeating-linear-gradient(90deg,#2e0306 0 10px,#6a0b12 10px 22px,#48070c 22px 30px);box-shadow:inset -12px 0 18px rgba(0,0,0,.6);animation:fo4-cur 1.3s cubic-bezier(.7,0,.2,1) .35s both}
.fo4 .curtain.r{right:0;transform:translateX(176px);background:repeating-linear-gradient(90deg,#48070c 0 8px,#6a0b12 8px 20px,#2e0306 20px 30px);box-shadow:inset 12px 0 18px rgba(0,0,0,.6);animation:fo4-cur 1.3s cubic-bezier(.7,0,.2,1) .35s both}
.fo4 .valance{position:absolute;z-index:6;top:0;left:0;right:0;height:30px;background:radial-gradient(circle at 15px -4px,#6a0b12 16px,rgba(0,0,0,0) 17px) 0 0/30px 30px repeat-x;border-top:4px solid ${GOLD};pointer-events:none}
.fo4 .pill{display:inline-flex;align-items:center;gap:8px;max-width:100%;border:1px solid #3a2a12;background:rgba(23,23,27,.85);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600}
.fo4 .pill b{font-weight:600;color:#c9c9cf;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fo4 .live{width:8px;height:8px;border-radius:50%;background:${RED};flex:none;animation:fo4-blink 1.1s infinite}
.fo4 .trophy{position:relative;width:220px;height:214px;margin:10px auto 0;display:grid;place-items:center}
.fo4 .ring1{position:absolute;inset:6px;border-radius:50%;border:2px dashed rgba(245,184,61,.45);animation:fo4-fade 1s 1.6s both,fo4-spin 18s linear infinite}
.fo4 .ring2{position:absolute;inset:26px;border-radius:50%;background:conic-gradient(from 0deg,rgba(245,184,61,0),rgba(245,184,61,.35),rgba(245,184,61,0) 40%,rgba(245,184,61,.3) 70%,rgba(245,184,61,0));animation:fo4-fade 1s 1.6s both,fo4-spin 7s linear infinite reverse}
.fo4 .word{display:block;font-size:56px;line-height:.92}
.fo4 .word span{display:inline-block;animation:fo4-slam .55s cubic-bezier(.2,.9,.3,1.25) both}
.fo4 .year{font-size:34px;font-weight:900;margin-top:4px;background:linear-gradient(100deg,#b98128 20%,#fff3cf 45%,${GOLD} 55%,#b98128 80%);-webkit-background-clip:text;background-clip:text;color:transparent;animation:fo4-pop .6s 2.5s both}
.fo4 .chips{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:18px}
.fo4 .chip{border:1px solid #2b2b31;background:rgba(23,23,27,.9);border-radius:999px;padding:7px 14px;font-size:13px;font-weight:600}
.fo4 .chip .num{color:${GOLD}}
.fo4 .pulse{position:absolute;inset:0;border-radius:18px;border:2px solid ${GOLD};opacity:0;animation:fo4-ring 1.8s ease-out 4s infinite}
/* candidati */
.fo4 .noms{position:relative;display:flex;flex-direction:column;gap:10px;margin-top:10px}
.fo4 .nom{position:relative;display:flex;align-items:center;gap:12px;background:#17171b;border:1px solid #2b2b31;border-radius:18px;padding:12px 14px;transition:opacity .5s,border-color .5s}
.fo4 .nom.out{opacity:.38}.fo4 .nom.win{border-color:${GOLD};box-shadow:0 0 0 3px rgba(245,184,61,.18),0 10px 30px rgba(245,184,61,.22)}
.fo4 .nom .n{flex:1;min-width:0}
.fo4 .nom .n b{display:block;font-weight:700;font-size:17px;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fo4 .nom .n small{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:13px;color:#c9c9cf;white-space:nowrap;overflow:hidden}
.fo4 .nom .n small span{overflow:hidden;text-overflow:ellipsis}
.fo4 .dot{width:8px;height:8px;border-radius:50%;flex:none}
.fo4 .nom .s{text-align:right;flex:none}.fo4 .nom .s .num{display:block;font-size:17px}.fo4 .nom .s small{font-size:11px;color:#8e8e96}
.fo4 .tag{position:absolute;top:-9px;right:14px;background:${GOLD};color:#000;border-radius:8px;padding:1px 8px;font-size:11px;font-weight:800;animation:fo4-pop .5s 1.1s both}
.fo4 .me{font-size:10.5px;font-weight:800;color:#000;background:${GOLD};border-radius:6px;padding:1px 6px;margin-left:6px;vertical-align:2px}
.fo4 .stage{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding-top:12px;min-height:250px}
.fo4 .env{position:relative;border:0;background:none;padding:0;border-radius:16px}
.fo4 .env svg{display:block;animation:fo4-hover 2.6s ease-in-out 1.8s infinite}
.fo4 .halo{position:absolute;width:200px;height:200px;border-radius:50%;background:radial-gradient(closest-side,rgba(245,184,61,.55),rgba(245,184,61,0));opacity:0;animation:fo4-halo 2s ease-out 1.6s infinite}
.fo4 .tw{position:absolute;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);opacity:0;animation:fo4-twinkle 1.8s infinite}
.fo4 .tap{display:flex;align-items:center;gap:8px;font-weight:900;font-size:16px;color:${GOLD};animation:fo4-fade .6s 1.6s both}
.fo4 .tap i{width:5px;height:5px;border-radius:50%;background:${GOLD};animation:fo4-dots 1s infinite}
.fo4 .bit{position:absolute;opacity:0;animation:fo4-out 1.3s cubic-bezier(.1,.7,.3,1) .7s both}
.fo4 .burst{position:absolute;width:240px;height:240px;border-radius:50%;background:radial-gradient(closest-side,#fff3cf,rgba(245,184,61,.6) 40%,rgba(245,184,61,0));opacity:0;animation:fo4-burst .9s ease-out .65s both}
/* vincitore */
.fo4 .rays{position:absolute;left:50%;top:330px;width:980px;height:980px;margin:-490px 0 0 -490px;pointer-events:none;animation:fo4-fade .8s 1.9s both}
.fo4 .rays div{width:100%;height:100%;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(245,184,61,.16) 0 6deg,rgba(0,0,0,0) 6deg 16deg);-webkit-mask:radial-gradient(closest-side,#000 18%,transparent 68%);mask:radial-gradient(closest-side,#000 18%,transparent 68%);animation:fo4-spin 26s linear infinite}
.fo4 .rain{position:absolute;top:0;border-radius:2px;opacity:.9;transform:translateY(-60px);animation:fo4-rain linear infinite backwards}
.fo4 .flash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 38%,#fff 0,#fff3cf 30%,rgba(245,184,61,.85) 60%,rgba(245,184,61,.4));opacity:0;animation:fo4-flash .75s ease-out 1.9s both}
.fo4 .wave{position:absolute;inset:0;border-radius:50%;opacity:0}
.fo4 .badge{position:absolute;right:-6px;bottom:-2px;width:44px;height:44px;border-radius:50%;background:${GOLD};border:3px solid #000;display:grid;place-items:center;animation:fo4-badge .6s cubic-bezier(.2,.9,.3,1.2) 2.7s both}
.fo4 .who{margin:16px 0 0;padding:0 8px;font-style:italic;font-weight:900;line-height:1.02;text-align:center;overflow-wrap:anywhere;background:linear-gradient(100deg,${GOLD} 20%,#fff7de 42%,#fff 50%,${GOLD} 62%);-webkit-background-clip:text;background-clip:text;color:transparent;animation:fo4-up .7s cubic-bezier(.6,0,.2,1) 2.3s both}
.fo4 .card{position:relative;margin-top:18px;background:#17171b;border:1px solid #2b2b31;border-radius:22px;padding:16px;flex:none}
.fo4 .card .hd{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px;line-height:1.3}
.fo4 .card .hd em{margin-left:auto;font-style:normal;font-weight:600;font-size:13px;color:#c9c9cf;white-space:nowrap}
.fo4 .tiles{display:grid;gap:8px;margin-top:14px}
.fo4 .tile{background:#0b0b0d;border-radius:14px;padding:10px 8px;text-align:center;min-width:0}
.fo4 .tile .num{display:block;font-size:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fo4 .tile small{display:block;margin-top:3px;font-size:11px;color:#8e8e96;line-height:1.25}
.fo4 .cmp{font-size:13px;color:#c9c9cf;margin-top:12px;line-height:1.4}
/* peggior scambio */
.fo4 .melt{animation:fo4-melt 2.4s ease-in-out infinite}
.fo4 .swap{display:grid;grid-template-columns:minmax(0,1fr) 24px minmax(0,1fr);align-items:center;gap:6px;margin-top:10px}
.fo4 .swap>div{background:#0b0b0d;border-radius:14px;padding:12px 8px;min-width:0}
.fo4 .swap small{display:block;font-size:11px;font-weight:800}
.fo4 .swap b{display:flex;align-items:center;gap:6px;margin-top:6px;font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden}
.fo4 .swap b span{white-space:nowrap}.fo4 .swap b span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
.fo4 .swap em{display:block;margin-top:4px;font-style:normal;font-size:12px;color:#8e8e96}
.fo4 .bar{display:flex;align-items:center;gap:10px}.fo4 .bar>span{width:96px;font-size:13px;color:#c9c9cf;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fo4 .bar .tr{flex:1;height:10px;border-radius:5px;background:#0b0b0d;overflow:hidden}.fo4 .bar .tr i{display:block;height:100%;border-radius:5px;transform-origin:left;animation:fo4-grow .9s cubic-bezier(.2,.9,.2,1) .4s both}
.fo4 .bar .num{width:48px;text-align:right;font-size:14px}
/* tutti i premi */
.fo4 .rows{display:flex;flex-direction:column;gap:8px;margin-top:18px}
.fo4 .row{display:flex;align-items:center;gap:12px;width:100%;background:#17171b;border:1px solid #2b2b31;border-radius:16px;padding:10px 12px;text-align:left}
.fo4 .row.mine{border-color:${GOLD}}
.fo4 .row .n{flex:1;min-width:0}
.fo4 .row .n small{display:block;font-size:12px;font-weight:700;color:${GOLD}}
.fo4 .row .n b{display:block;font-weight:700;font-size:16px;line-height:1.15;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fo4 .row .n span{display:block;font-size:12.5px;color:#c9c9cf;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@keyframes fo4-fade{from{opacity:0}}
@keyframes fo4-up{from{opacity:0;transform:translateY(26px)}}
@keyframes fo4-in{from{opacity:0;transform:translateX(70px)}}
@keyframes fo4-line{from{transform:translateY(105%)}}
@keyframes fo4-rise{from{opacity:0;transform:translateY(80px) scale(.7)}}
@keyframes fo4-slam{from{opacity:0;transform:scale(3) translateY(-12px)}70%{opacity:1;transform:scale(.92)}}
@keyframes fo4-pop{from{opacity:0;transform:scale(.3)}65%{opacity:1;transform:scale(1.12)}}
@keyframes fo4-cur{from{transform:translateX(0)}}
@keyframes fo4-beamL{from{transform:rotate(-24deg)}to{transform:rotate(6deg)}}
@keyframes fo4-beamR{from{transform:rotate(24deg)}to{transform:rotate(-6deg)}}
@keyframes fo4-float{from{opacity:0;transform:translateY(0)}15%{opacity:1}to{opacity:0;transform:translateY(-560px)}}
@keyframes fo4-gleam{0%,55%{transform:translateX(-120px) skewX(-22deg)}100%{transform:translateX(260px) skewX(-22deg)}}
@keyframes fo4-spin{to{transform:rotate(360deg)}}
@keyframes fo4-ring{from{opacity:.75;transform:scale(1)}to{opacity:0;transform:scale(1.12,1.6)}}
@keyframes fo4-blink{50%{opacity:.2}}
@keyframes fo4-nudge{50%{transform:translateX(5px)}}
@keyframes fo4-hover{50%{transform:translateY(-10px) rotate(-1.5deg)}}
@keyframes fo4-halo{from{opacity:.7;transform:scale(.7)}to{opacity:0;transform:scale(1.35)}}
@keyframes fo4-twinkle{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1) rotate(90deg)}}
@keyframes fo4-shake{20%{transform:rotate(-6deg)}40%{transform:rotate(6deg)}60%{transform:rotate(-4deg)}80%{transform:rotate(3deg)}}
@keyframes fo4-flap{from{transform:scaleY(1)}}
@keyframes fo4-card{from{transform:translateY(80px)}}
@keyframes fo4-burst{from{opacity:1;transform:scale(.2)}to{opacity:0;transform:scale(2.2)}}
@keyframes fo4-out{from{opacity:1;transform:translate(0,0) rotate(0)}to{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}
@keyframes fo4-dots{0%,80%,100%{transform:translateY(0);opacity:.4}40%{transform:translateY(-5px);opacity:1}}
@keyframes fo4-avatar{from{opacity:0;transform:scale(3.2)}60%{opacity:1;transform:scale(.9)}80%{transform:scale(1.05)}}
@keyframes fo4-flash{0%{opacity:0}12%{opacity:.95}100%{opacity:0}}
@keyframes fo4-wave{from{opacity:.9;transform:scale(.6)}to{opacity:0;transform:scale(2.6)}}
@keyframes fo4-rain{from{transform:translateY(-60px) rotate(0)}to{transform:translateY(920px) rotate(540deg)}}
@keyframes fo4-badge{from{opacity:0;transform:scale(.2) rotate(-40deg)}65%{opacity:1;transform:scale(1.2) rotate(8deg)}}
@keyframes fo4-melt{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(3px) rotate(4deg)}}
@keyframes fo4-grow{from{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.fo4 *{animation:none!important;transition:none!important}}
`;
const HELMET = ["M6 30C6 16 16 7 27 7c11 0 17 8 17 19v9H31l-4 6H12c-4 0-6-4-6-11z", "M24 17h20v10H27c-2 0-4-2-4-4v-4c0-1 .5-2 1-2z", "M8 25c6-6 14-9 22-9"];
const CLOSE = <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>;
const ARROW = <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ animation: "fo4-nudge 1.2s ease-in-out 4s infinite" }}><path d="M4 9h10M10 5l4 4-4 4" /></svg>;
const CUP = (c, s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0V4z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8" /></svg>;
const SHARE = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5" /></svg>;
const CHAT = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>;
const IG = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></svg>;

const Helmet = ({ color, size }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true"><path d={HELMET[0]} fill={color} /><path d={HELMET[1]} fill="#0b0b0d" /><path d={HELMET[2]} stroke="#fff" strokeWidth="2.4" fill="none" opacity=".85" /></svg>
);
const Avatar = ({ m, size, border, width = 2, style }) => <span className="av" style={{ width: size, height: size, borderColor: border || m.color, borderWidth: width, ...style }}><Helmet color={m.color} size={Math.round(size * .64)} /></span>;
const teamColor = id => { const d = driverById(id), t = d && teamById(d.teamId); return (t && t.color) || (d && d.color) || "#6B6B75"; };
const upper = id => FO.shortName(id).toUpperCase();
const pt = v => (v < 0 ? "−" + Math.abs(v) : String(v));   // il meno tipografico, come nel design
const nameSize = (name, big, min) => Math.max(min, big - Math.max(0, String(name).length - 10) * 2.4);
// Il pilota del premio (pallino del colore della scuderia accanto ai candidati).
const dotOf = (id, detail) => (id === "acquisto" ? detail.driver : id === "scambio" ? detail.sold : null);
// I numeri del premio nei riquadri (pagina del vincitore e storia).
function tilesOf(a) {
  const d = a.detail;
  if (a.id === "acquisto") return [[`GP ${d.round}`, "acquisto"], [a.stat, "punti fatti", "ok"], [String(d.gps), d.gps === 1 ? "GP in squadra" : "GP in squadra"]];
  if (a.id === "scambio") return [[a.stat, "punti rimpianti", "bad"], [pt(d.soldPts), FO.lastName(d.sold) + " da allora"], [pt(d.boughtPts), FO.lastName(d.bought) + " da allora"]];
  if (a.id === "boost") return [[String(d.hits), "2X giusti", "gold"], [String(d.of), "weekend col 2X"], [Math.round(d.hits / d.of * 100) + "%", "centrati"]];
  if (a.id === "ultimo") return [[String(d.count), d.count === 1 ? "cambio a meno di 5 minuti dalla chiusura" : "cambi a meno di 5 minuti dalla chiusura", "gold"]];
  if (a.id === "fedelta") return [[String(d.changes), d.changes === 1 ? "cambio" : "cambi", "gold"], [String(d.gps), "GP giocati"], [`GP ${d.from}`, "prima squadra"]];
  return [[`${d.from}°`, `dopo il GP ${d.round}`], [`${d.to}°`, "a fine stagione", "ok"], [String(d.gps), "GP di rimonta"]];
}
const cmpText = a => (a.nominees.length > 1 ? "Davanti a " + a.nominees.slice(1).map(n => `${n.name} (${n.stat})`).join(" e ") + "." : "");

// ---- Storia Instagram 1080×1920 (come le immagini del Wrapped: canvas, poi menu di condivisione o download)
const FONT = '"Titillium Web", system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace';
function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function fit(x, text, font, size, maxW, min = 40) { let s = size; x.font = font(s); while (x.measureText(text).width > maxW && s > min) { s -= 4; x.font = font(s); } return s; }
async function storyBlob({ a, league, year, handle }) {
  try { if (document.fonts) await Promise.all([document.fonts.load(`italic 900 100px ${FONT}`), document.fonts.load(`700 40px ${FONT}`)]); } catch (e) { /* si disegna coi caratteri che ci sono */ }
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const cx = W / 2, cy = 880, R = 1100;
  const rays = x.createRadialGradient(cx, cy, 0, cx, cy, R);
  rays.addColorStop(0, "rgba(245,184,61,.14)"); rays.addColorStop(.15, "rgba(245,184,61,.14)"); rays.addColorStop(.65, "rgba(245,184,61,0)");
  x.fillStyle = rays;
  for (let d = 4; d < 364; d += 15) { const s = (d - 90) * Math.PI / 180, e = (d + 5 - 90) * Math.PI / 180; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, s, e); x.closePath(); x.fill(); }
  const glow = x.createRadialGradient(cx, 880, 0, cx, 880, 560); glow.addColorStop(0, "rgba(245,184,61,.28)"); glow.addColorStop(1, "rgba(245,184,61,0)");
  x.fillStyle = glow; x.fillRect(0, 300, W, 1160);
  x.fillStyle = RED; x.fillRect(0, H - 27, W, 27);
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  // SECTOR 4 · lega
  x.font = `italic 900 48px ${FONT}`; const brand = "SECTOR 4", lg = String(league || "").slice(0, 32);
  x.font = `600 35px ${FONT}`; const lw = x.measureText(lg).width; x.font = `italic 900 48px ${FONT}`; const bw = x.measureText(brand).width;
  const tot = bw + 40 + lw, x0 = cx - tot / 2;
  x.textAlign = "left"; x.fillStyle = "#fff"; x.fillText(brand, x0, 270);
  x.fillStyle = "#8e8e96"; x.beginPath(); x.arc(x0 + bw + 20, 256, 5, 0, Math.PI * 2); x.fill();
  x.font = `600 35px ${FONT}`; x.fillStyle = "#c9c9cf"; x.fillText(lg, x0 + bw + 40, 268);
  x.textAlign = "center";
  x.fillStyle = GOLD; x.font = `italic 900 54px ${FONT}`; x.fillText(`FANTA OSCAR ${year}`, cx, 360);
  x.fillStyle = "#fff"; a.lines.forEach((l, i) => { fit(x, l, s => `italic 900 ${s}px ${FONT}`, 108, 960); x.fillText(l, cx, 470 + i * 102); });
  // casco
  const ay = 820, ar = 150;
  x.fillStyle = "rgba(245,184,61,.16)"; x.beginPath(); x.arc(cx, ay, ar + 21, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#0b0b0d"; x.beginPath(); x.arc(cx, ay, ar, 0, Math.PI * 2); x.fill();
  x.lineWidth = 11; x.strokeStyle = GOLD; x.beginPath(); x.arc(cx, ay, ar - 5.5, 0, Math.PI * 2); x.stroke();
  if (typeof Path2D === "function") {
    x.save(); x.translate(cx - 96, ay - 96); x.scale(4, 4);
    x.fillStyle = a.winner.color; x.fill(new Path2D(HELMET[0])); x.fillStyle = "#0b0b0d"; x.fill(new Path2D(HELMET[1]));
    x.globalAlpha = .85; x.strokeStyle = "#fff"; x.lineWidth = 2.4; x.stroke(new Path2D(HELMET[2])); x.restore();
  }
  x.fillStyle = "#fff"; fit(x, a.winner.name, s => `italic 900 ${s}px ${FONT}`, 102, 960); x.fillText(a.winner.name, cx, 1090);
  // riquadri coi numeri
  const tiles = tilesOf(a), gap = 22, tw = tiles.length === 1 ? 640 : 300, tx0 = cx - (tiles.length * tw + (tiles.length - 1) * gap) / 2;
  tiles.forEach(([v, l, tone], i) => {
    const X = tx0 + i * (tw + gap), Y = 1150;
    rr(x, X, Y, tw, 170, 36); x.fillStyle = "#17171b"; x.fill(); x.lineWidth = 3; x.strokeStyle = "#2b2b31"; x.stroke();
    x.fillStyle = TONE[tone] || "#fff"; fit(x, v, s => `800 ${s}px ${MONO}`, 56, tw - 40, 28); x.fillText(v, X + tw / 2, Y + 82);
    x.fillStyle = "#a8a8b0"; fit(x, l, s => `600 ${s}px ${FONT}`, 30, tw - 30, 20); x.fillText(l, X + tw / 2, Y + 132);
  });
  x.fillStyle = "#c9c9cf"; fit(x, a.why, s => `600 ${s}px ${FONT}`, 36, 940, 24); x.fillText(a.why, cx, 1400);
  // in fondo
  x.font = `900 36px ${FONT}`; const pill = "Il Fanta su Sector 4", pw = x.measureText(pill).width + 86;
  rr(x, cx - pw / 2, 1590, pw, 92, 46); x.fillStyle = "#fff"; x.fill(); x.fillStyle = "#000"; x.fillText(pill, cx, 1649);
  x.fillStyle = "#c9c9cf"; x.font = `600 32px ${FONT}`; x.fillText(handle ? "@" + String(handle).replace(/^@/, "") : "Sector 4 · FantaF1", cx, 1740);
  return new Promise(r => c.toBlob(r, "image/png"));
}

// ---- pagine
function Top({ i, n, onClose }) {
  return (
    <div className="top" style={{ animation: "fo4-fade .5s both" }}>
      <div><div className="step">Premio {i + 1} di {n}</div><div className="bars" aria-hidden="true">{Array.from({ length: n }, (_, k) => <i key={k} className={k === i ? "on" : k < i ? "done" : ""} />)}</div></div>
      <button type="button" className="x" data-fo-close="" aria-label="Chiudi" onClick={onClose}>{CLOSE}</button>
    </div>
  );
}

function Serata({ o, league, year, onStart, onClose }) {
  const letters = (w, s) => w.split("").map((c, i) => <span key={i} style={{ animationDelay: (s + i * .07).toFixed(2) + "s" }}>{c}</span>);
  const sparks = Array.from({ length: 14 }, (_, i) => { const q = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1); return { l: (8 + ((i * 37) % 84)) + "%", s: 2 + Math.round(q * 4), t: (5 + q * 4).toFixed(1) + "s", d: (1.5 + (i * .43) % 5).toFixed(2) + "s" }; });
  return (
    <div className="pg intro" data-fanta-oscar="serata">
      <div className="glow" aria-hidden="true" style={{ left: -40, right: -40, bottom: -120, height: 420, background: "radial-gradient(closest-side, rgba(232,32,47,.35), rgba(0,0,0,0))", animation: "fo4-fade 1.5s 1s both" }} />
      <div className="glow" aria-hidden="true" style={{ left: 30, right: 30, top: 210, height: 300, background: "radial-gradient(closest-side, rgba(245,184,61,.36), rgba(0,0,0,0))", animation: "fo4-fade 1.2s 1.2s both" }} />
      <div className="beam l" aria-hidden="true" /><div className="beam r" aria-hidden="true" />
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>{sparks.map((p, i) => <span key={i} className="spark" style={{ left: p.l, width: p.s, height: p.s, animationDuration: p.t, animationDelay: p.d }} />)}</div>
      <div className="top" style={{ zIndex: 2, marginTop: 30, animation: "fo4-fade .6s 1.2s both" }}>
        <span style={{ fontStyle: "italic", fontWeight: 900, fontSize: 22 }}>SECTOR 4</span>
        <button type="button" className="x" data-fo-close="" aria-label="Chiudi" onClick={onClose}>{CLOSE}</button>
      </div>
      <div style={{ position: "relative", zIndex: 2, flex: 1, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 14 }}>
        <div className="pill" style={{ animation: "fo4-pop .5s 1.4s both" }}><span className="live" /><span>Stasera</span><span style={{ color: "#8e8e96" }}>·</span><b>{league.name}</b></div>
        <div className="trophy">
          <div className="ring1" aria-hidden="true" /><div className="ring2" aria-hidden="true" />
          <svg width="176" height="196" viewBox="0 0 200 222" role="img" aria-label="Trofeo" style={{ position: "relative", animation: "fo4-rise 1s cubic-bezier(.2,.9,.25,1.15) 1.3s both" }}>
            <defs>
              <linearGradient id="fo-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9b3" /><stop offset=".45" stopColor={GOLD} /><stop offset="1" stopColor="#8f5c12" /></linearGradient>
              <linearGradient id="fo-stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b98128" /><stop offset=".5" stopColor="#ffd27a" /><stop offset="1" stopColor="#9a6516" /></linearGradient>
              <linearGradient id="fo-glint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
              <clipPath id="fo-clip"><path d="M48 30 H152 V58 C152 100 128 128 100 130 C72 128 48 100 48 58 Z" /><rect x="42" y="22" width="116" height="14" rx="7" /><rect x="64" y="174" width="72" height="16" rx="3" /></clipPath>
            </defs>
            <path d="M50 44 C18 44 16 96 60 102" fill="none" stroke="#b98128" strokeWidth="10" strokeLinecap="round" />
            <path d="M150 44 C182 44 184 96 140 102" fill="none" stroke="#b98128" strokeWidth="10" strokeLinecap="round" />
            <rect x="50" y="190" width="100" height="28" rx="5" fill="#16161a" stroke="#2b2b31" />
            <rect x="72" y="198" width="56" height="12" rx="2" fill="url(#fo-gold)" />
            <rect x="64" y="174" width="72" height="16" rx="3" fill="#b98128" />
            <path d="M92 176 L108 176 L104 138 L96 138 Z" fill="url(#fo-stem)" />
            <ellipse cx="100" cy="138" rx="16" ry="6" fill="#d9a03a" />
            <path d="M48 30 H152 V58 C152 100 128 128 100 130 C72 128 48 100 48 58 Z" fill="url(#fo-gold)" />
            <path d="M60 38 V60 C60 88 72 108 86 118" fill="none" stroke="#fff5d6" strokeWidth="5" strokeLinecap="round" opacity=".6" />
            <rect x="42" y="22" width="116" height="14" rx="7" fill="#ffe9b3" />
            <path d="M100 56 L106 70 L121 71 L109 81 L113 96 L100 88 L87 96 L91 81 L79 71 L94 70 Z" fill="#b98128" />
            <g clipPath="url(#fo-clip)"><rect x="0" y="10" width="46" height="200" fill="url(#fo-glint)" style={{ animation: "fo4-gleam 3.6s ease-in-out 2.4s infinite", transform: "translateX(-120px)" }} /></g>
          </svg>
        </div>
        <h1 className="h1" aria-label="Fanta Oscar" style={{ marginTop: 6 }}>
          <span className="word" aria-hidden="true">{letters("FANTA", 1.85)}</span>
          <span className="word" aria-hidden="true">{letters("OSCAR", 2.2)}</span>
        </h1>
        <div className="year num">{year}</div>
        <p className="lead" style={{ animation: "fo4-up .6s 2.8s both" }}>Una sera sola. Busta dopo busta.</p>
        <div className="chips" data-fo-chips="">
          <div className="chip" style={{ animation: "fo4-pop .45s 3s both" }}><span className="num">{o.awards.length}</span> {o.awards.length === 1 ? "premio" : "premi"}</div>
          <div className="chip" style={{ animation: "fo4-pop .45s 3.1s both" }}><span className="num">{o.teams}</span> squadre</div>
          <div className="chip" style={{ animation: "fo4-pop .45s 3.2s both" }}><span className="num">{o.gps}</span> GP</div>
        </div>
      </div>
      <div style={{ position: "relative", zIndex: 2, display: "flex", flexDirection: "column", gap: 12, paddingTop: 16, animation: "fo4-up .7s 3.4s both" }}>
        <div style={{ position: "relative" }}>
          <div className="pulse" aria-hidden="true" />
          <button type="button" className="cta" data-fo-start="" onClick={onStart}>Apri la prima busta{ARROW}</button>
        </div>
        <div className="note">Premi calcolati dalle squadre e dai risultati veri della stagione</div>
      </div>
      <div className="curtain l" aria-hidden="true" /><div className="curtain r" aria-hidden="true" /><div className="valance" aria-hidden="true" />
    </div>
  );
}

function NomRow({ a, n, i, opened }) {
  const isWin = i === 0, dId = n.detail ? dotOf(a.id, n.detail) : null;
  return (
    <div style={{ animation: `fo4-in .55s cubic-bezier(.2,.9,.2,1.1) ${(0.65 + i * .15).toFixed(2)}s both` }}>
      <div className={"nom" + (opened ? (isWin ? " win" : " out") : "")} data-fo-nominee={n.aid}>
        <Avatar m={n} size={46} />
        <div className="n">
          <b>{n.name}{n.mine && <span className="me">TU</span>}</b>
          <small>{dId && <span className="dot" style={{ background: teamColor(dId) }} />}<span>{n.sub}</span></small>
        </div>
        <div className="s"><span className="num" style={{ color: TONE[n.tone] || "#fff" }}>{n.stat}</span>{a.unit && <small>{a.unit}</small>}</div>
        {opened && isWin && <div className="tag">VINCE · {n.stat}</div>}
      </div>
    </div>
  );
}

function Candidati({ a, i, n, onClose, onWin }) {
  const [opened, setOpened] = useState(false);
  const colors = [GOLD, "#fff", RED, "#ffd27a"];
  const bits = Array.from({ length: 14 }, (_, k) => { const ang = (k / 14) * Math.PI * 2, d = 120 + (k % 3) * 40; return { w: 6 + (k % 3) * 3, h: k % 2 ? 12 : 7, c: colors[k % 4], dx: Math.round(Math.cos(ang) * d) + "px", dy: Math.round(Math.sin(ang) * d * .8) + "px", r: (200 + k * 40) + "deg" }; });
  return (
    <div className="pg" data-fanta-oscar="candidati" data-fo-award={a.id}>
      <div className="glow" aria-hidden="true" style={{ left: -60, right: -60, bottom: -140, height: 460, background: "radial-gradient(closest-side, rgba(245,184,61,.22), rgba(0,0,0,0))", animation: "fo4-fade 1.2s .8s both" }} />
      <Top i={i} n={n} onClose={onClose} />
      <h1 className="h1" aria-label={a.title} style={{ margin: "22px 0 0", fontSize: 40 }}>
        {a.lines.map((l, k) => <span key={k} aria-hidden="true" style={{ display: "block", overflow: "hidden", paddingRight: 8 }}><span style={{ display: "block", color: k ? GOLD : "#fff", animation: `fo4-line .7s cubic-bezier(.2,.9,.2,1) ${.15 + k * .15}s both` }}>{l}</span></span>)}
      </h1>
      <p className="lead" style={{ animation: "fo4-up .6s .5s both" }}>{a.desc}</p>
      <div className="lbl" style={{ marginTop: 20, animation: "fo4-fade .5s .6s both" }}>{a.nominees.length === 1 ? "Il candidato" : "I candidati"}</div>
      <div className="noms">{a.nominees.map((nm, k) => <NomRow key={nm.aid} a={a} n={nm} i={k} opened={opened} />)}</div>
      <div className="stage">
        {!opened ? <>
          <div style={{ position: "relative", display: "grid", placeItems: "center", animation: "fo4-up .7s cubic-bezier(.2,.9,.2,1.1) 1.1s both" }}>
            <div className="halo" aria-hidden="true" />
            <div className="tw" aria-hidden="true" style={{ left: -14, top: 30, width: 16, height: 16, background: "#ffe3a0", animationDelay: "1.8s" }} />
            <div className="tw" aria-hidden="true" style={{ right: -10, top: 70, width: 12, height: 12, background: "#fff", animationDelay: "2.4s" }} />
            <div className="tw" aria-hidden="true" style={{ right: 10, top: 0, width: 14, height: 14, background: GOLD, animationDelay: "2.1s" }} />
            <button type="button" className="env" data-fo-envelope="" aria-label="Apri la busta e scopri il vincitore" onClick={() => setOpened(true)}>
              <svg width="180" height="172" viewBox="0 -70 240 230" aria-hidden="true">
                <defs><linearGradient id="fo-env" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe3a0" /><stop offset=".5" stopColor={GOLD} /><stop offset="1" stopColor="#a86f1c" /></linearGradient></defs>
                <rect x="6" y="10" width="228" height="144" rx="12" fill="url(#fo-env)" />
                <path d="M6 22 L120 98 L234 22" fill="none" stroke="#8a5a14" strokeWidth="3" strokeLinejoin="round" />
                <path d="M6 150 L92 82 M234 150 L148 82" stroke="#c9902f" strokeWidth="2" />
                <circle cx="120" cy="96" r="24" fill={RED} />
                <circle cx="120" cy="96" r="18" fill="none" stroke="#ff7a84" strokeWidth="2" opacity=".7" />
                <text x="120" y="103" textAnchor="middle" fontFamily="Titillium Web, sans-serif" fontStyle="italic" fontWeight="900" fontSize="19" fill="#fff">S4</text>
              </svg>
            </button>
          </div>
          <div className="tap" aria-hidden="true">Tocca la busta<span style={{ display: "inline-flex", gap: 3 }}><i /><i style={{ animationDelay: ".15s" }} /><i style={{ animationDelay: ".3s" }} /></span></div>
        </> : <>
          <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
            <div className="burst" aria-hidden="true" />
            {bits.map((b, k) => <div key={k} className="bit" aria-hidden="true" style={{ width: b.w, height: b.h, background: b.c, "--dx": b.dx, "--dy": b.dy, "--r": b.r }} />)}
            <svg width="180" height="172" viewBox="0 -70 240 230" role="img" aria-label={`Busta aperta: vince ${a.winner.name}`} data-fo-opened="" style={{ display: "block", position: "relative", animation: "fo4-shake .45s ease-in-out both" }}>
              <defs>
                <linearGradient id="fo-env2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe3a0" /><stop offset=".5" stopColor={GOLD} /><stop offset="1" stopColor="#a86f1c" /></linearGradient>
                <linearGradient id="fo-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b430c" /><stop offset="1" stopColor="#a86f1c" /></linearGradient>
              </defs>
              <path d="M6 10 L120 86 L234 10 Z" fill="#c9902f" style={{ transformOrigin: "50% 0", transformBox: "fill-box", transform: "scaleY(-1)", animation: "fo4-flap .45s cubic-bezier(.5,0,.3,1) .25s both" }} />
              <rect x="6" y="10" width="228" height="144" rx="12" fill="url(#fo-in)" />
              <g style={{ animation: "fo4-card .7s cubic-bezier(.2,.9,.2,1.15) .6s both" }}>
                <rect x="30" y="-58" width="180" height="150" rx="10" fill="#fffaf0" />
                <rect x="38" y="-50" width="164" height="134" rx="7" fill="none" stroke={GOLD} strokeWidth="2" />
                <text x="120" y="-24" textAnchor="middle" fontFamily="Titillium Web, sans-serif" fontWeight="700" fontSize="11" fill="#9a6516">{a.title.toUpperCase()}</text>
                <text x="120" y="6" textAnchor="middle" fontFamily="Titillium Web, sans-serif" fontStyle="italic" fontWeight="900" fontSize={a.winner.name.length > 12 ? 18 : 28} fill="#111">{a.winner.name.slice(0, 22)}</text>
              </g>
              <path d="M6 40 L120 104 L234 40 L234 142 Q234 154 222 154 L18 154 Q6 154 6 142 Z" fill="url(#fo-env2)" />
              <path d="M6 150 L92 92 M234 150 L148 92" stroke="#c9902f" strokeWidth="2" />
            </svg>
          </div>
          <button type="button" className="cta" data-fo-ceremony="" onClick={onWin} style={{ animation: "fo4-up .6s 1.3s both" }}>Vedi la premiazione<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9h10M10 5l4 4-4 4" /></svg></button>
        </>}
      </div>
    </div>
  );
}

function Tiles({ a }) {
  const t = tilesOf(a);
  return (
    <div className="tiles" style={{ gridTemplateColumns: `repeat(${t.length}, minmax(0, 1fr))` }}>
      {t.map(([v, l, tone], k) => <div key={k} className="tile"><span className="num" data-fo-stat={k === 0 ? "" : undefined} style={{ color: TONE[tone] || "#fff" }}>{v}</span><small>{l}</small></div>)}
    </div>
  );
}

function Vincitore({ a, i, n, last, onClose, onNext, onStory }) {
  const colors = [GOLD, "#ffffff", RED, "#ffd27a", "#2a7fff"];
  const burst = Array.from({ length: 24 }, (_, k) => { const ang = (k / 24) * Math.PI * 2 + (k % 2) * .13, d = 130 + (k % 4) * 38; return { w: 5 + (k % 3) * 3, h: k % 2 ? 13 : 7, c: colors[k % 5], dx: Math.round(Math.cos(ang) * d) + "px", dy: Math.round(Math.sin(ang) * d) + "px", r: (180 + k * 37) + "deg", d: (2 + (k % 4) * .03).toFixed(2) + "s" }; });
  const rain = Array.from({ length: 12 }, (_, k) => ({ l: ((k * 29 + 7) % 96) + "%", w: 5 + (k % 3) * 2, h: k % 2 ? 11 : 7, c: colors[(k + 1) % 5], t: (4 + (k % 4) * .9).toFixed(1) + "s", d: (2.3 + k * .35).toFixed(2) + "s" }));
  const d = a.detail;
  return (
    <div className="pg" data-fanta-oscar="vincitore" data-fo-award={a.id}>
      <div className="rays" aria-hidden="true"><div /></div>
      <div className="glow" aria-hidden="true" style={{ left: -40, right: -40, top: 150, height: 380, background: "radial-gradient(closest-side, rgba(245,184,61,.3), rgba(0,0,0,0))", animation: "fo4-fade .8s 1.9s both" }} />
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>{rain.map((c, k) => <span key={k} className="rain" style={{ left: c.l, width: c.w, height: c.h, background: c.c, animationDuration: c.t, animationDelay: c.d }} />)}</div>
      <Top i={i} n={n} onClose={onClose} />
      <div style={{ position: "relative", textAlign: "center", marginTop: 18 }}>
        <div style={{ fontSize: 14, color: "#c9c9cf", animation: "fo4-fade .5s .2s both" }}>E il Fanta Oscar per il</div>
        <div className="h1" style={{ fontSize: 26, lineHeight: 1.1, marginTop: 2, animation: "fo4-slam .6s cubic-bezier(.2,.9,.3,1.2) .6s both" }}>{a.title.toUpperCase()}</div>
        <div style={{ fontSize: 14, color: "#c9c9cf", marginTop: 2, animation: "fo4-fade .4s 1.1s both" }}>va a<span style={{ animation: "fo4-blink 1s 1.1s infinite" }}>.</span><span style={{ animation: "fo4-blink 1s 1.25s infinite" }}>.</span><span style={{ animation: "fo4-blink 1s 1.4s infinite" }}>.</span></div>
      </div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", marginTop: 20 }}>
        <div style={{ position: "relative", width: 136, height: 136 }}>
          <div className="wave" aria-hidden="true" style={{ border: `3px solid ${GOLD}`, animation: "fo4-wave 1s ease-out 2s both" }} />
          <div className="wave" aria-hidden="true" style={{ border: "2px solid #fff", animation: "fo4-wave 1.1s ease-out 2.2s both" }} />
          <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>{burst.map((b, k) => <div key={k} className="bit" style={{ left: -4, top: -4, width: b.w, height: b.h, background: b.c, "--dx": b.dx, "--dy": b.dy, "--r": b.r, animation: `fo4-out 1.5s cubic-bezier(.1,.75,.3,1) ${b.d} both` }} />)}</div>
          <Avatar m={a.winner} size={136} border={GOLD} width={4} style={{ boxShadow: "0 0 0 8px rgba(245,184,61,.16), 0 18px 60px rgba(245,184,61,.35)", animation: "fo4-avatar .8s cubic-bezier(.2,.9,.3,1) 1.95s both" }} />
          <div className="badge" aria-hidden="true">{CUP("#000")}</div>
        </div>
        <h2 className="who" data-fo-winner={a.winner.aid} style={{ fontSize: nameSize(a.winner.name, 50, 28) }}>{a.winner.name}</h2>
        {a.mine && <div style={{ marginTop: 4, fontSize: 13, fontWeight: 700, color: GOLD, animation: "fo4-fade .5s 2.6s both" }}>Sei tu!</div>}
      </div>
      <div className="card" data-fo-card="" style={{ animation: "fo4-up .7s cubic-bezier(.2,.9,.2,1.1) 2.9s both" }}>
        {a.id === "acquisto"
          ? <div className="hd"><span className="dot" style={{ width: 10, height: 10, background: teamColor(d.driver) }} /><span>{upper(d.driver)}</span><em>preso al GP {d.round}</em></div>
          : <div className="hd"><span>{a.why}</span></div>}
        <Tiles a={a} />
        {cmpText(a) && <div className="cmp" style={{ animation: "fo4-fade .6s 4.2s both" }}>{cmpText(a)}</div>}
      </div>
      <div className="acts" style={{ animation: "fo4-up .6s 3.9s both" }}>
        <button type="button" className="cta" data-fo-story="" onClick={onStory}>{SHARE}Condividi</button>
        <button type="button" className="cta cta2" data-fo-next="" onClick={onNext}>{last ? "Tutti i premi" : "Prossimo premio"}</button>
      </div>
    </div>
  );
}

function Scambio({ a, i, n, last, onClose, onNext, onChat }) {
  const d = a.detail, max = Math.max(1, d.soldPts, d.boughtPts);
  return (
    <div className="pg" data-fanta-oscar="scambio" data-fo-award={a.id}>
      <Top i={i} n={n} onClose={onClose} />
      <h1 className="h1" style={{ margin: "22px 0 0", fontSize: 38 }}>PEGGIOR<br />SCAMBIO</h1>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
        <svg className="melt" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect x="3" y="8" width="20" height="12" rx="3" fill="#ffd966" /><path d="M5 20c0 3 2 4 3 2M15 20c0 4 3 4 3 1" stroke="#ffd966" strokeWidth="2.6" strokeLinecap="round" fill="none" /><rect x="3" y="8" width="20" height="4" rx="2" fill="#fff3b0" /></svg>
        <div style={{ fontSize: 15, color: "#ffd966", fontWeight: 700 }}>{a.nick}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22 }}>
        <Avatar m={a.winner} size={74} border="#ffd966" width={3} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, color: "#c9c9cf" }}>va a</div>
          <div className="h1" data-fo-winner={a.winner.aid} style={{ fontSize: nameSize(a.winner.name, 34, 22), overflowWrap: "anywhere" }}>{a.winner.name}{a.mine && <span className="me" style={{ fontStyle: "normal" }}>TU</span>}</div>
        </div>
      </div>
      <div className="card" data-fo-card="" style={{ marginTop: 20 }}>
        <div style={{ fontSize: 13, color: "#8e8e96" }}>Lo scambio · GP {d.round}</div>
        <div className="swap">
          <div><small style={{ color: BAD }}>VENDUTO</small><b><span className="dot" style={{ background: teamColor(d.sold) }} /><span>{upper(d.sold)}</span></b></div>
          <svg width="24" height="20" viewBox="0 0 36 24" fill="none" stroke="#8e8e96" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h26M24 6l6 6-6 6" /></svg>
          <div><small style={{ color: OK }}>PRESO</small><b><span className="dot" style={{ background: teamColor(d.bought) }} /><span>{upper(d.bought)}</span></b></div>
        </div>
        <div style={{ fontSize: 13, color: "#8e8e96", marginTop: 16 }}>Da quel giorno</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
          {[[d.sold, d.soldPts], [d.bought, d.boughtPts]].map(([id, p]) => (
            <div key={id} className="bar"><span>{FO.lastName(id)}</span><div className="tr"><i style={{ width: Math.max(2, Math.round(p / max * 100)) + "%", background: teamColor(id) }} /></div><span className="num">{pt(p)}</span></div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 14, paddingTop: 12, borderTop: "1px solid #2b2b31" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Punti rimpianti</div>
          <div className="num" data-fo-stat="" style={{ fontSize: 28, color: BAD }}>{a.stat}</div>
        </div>
      </div>
      <p className="note" style={{ textAlign: "left", marginTop: 14 }}>Punti FantaF1 dei due piloti dal GP {d.round} all'ultimo GP della stagione (GP {d.last}).</p>
      <div className="acts">
        <button type="button" className="cta" data-fo-chat="" onClick={onChat}>{CHAT}In chat</button>
        <button type="button" className="cta cta2" data-fo-next="" onClick={onNext}>{last ? "Tutti i premi" : "Prossimo premio"}</button>
      </div>
    </div>
  );
}

function Tutti({ o, league, year, onClose, onOpen, onStory, onChat }) {
  return (
    <div className="pg" data-fanta-oscar="tutti">
      <div className="top">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{CUP(GOLD)}<span style={{ fontStyle: "italic", fontWeight: 900, fontSize: 17 }}>FANTA OSCAR <span className="num" style={{ fontStyle: "normal", color: GOLD }}>{year}</span></span></div>
        <button type="button" className="x" data-fo-close="" aria-label="Chiudi" onClick={onClose}>{CLOSE}</button>
      </div>
      <h1 className="h1" style={{ margin: "16px 0 0", fontSize: 36 }}>TUTTI I PREMI</h1>
      <div style={{ marginTop: 6, fontSize: 14, color: "#c9c9cf" }}>{league.name} · {o.teams} squadre · {o.gps} GP</div>
      {o.awards.length ? (
        <div className="rows">
          {o.awards.map((a, k) => (
            <button key={a.id} type="button" className={"row" + (a.mine ? " mine" : "")} data-fo-row={a.id} onClick={() => onOpen(k)} aria-label={`${a.title}: ${a.winner.name}. ${a.why}`}>
              <Avatar m={a.winner} size={40} />
              <div className="n"><small>{a.title}{a.mine && <span className="me">TU</span>}</small><b>{a.winner.name}</b><span>{a.why}</span></div>
            </button>
          ))}
        </div>
      ) : <p className="lead">Nella lega non ci sono ancora abbastanza dati per i premi.</p>}
      {o.awards.length > 0 && (
        <div className="acts" style={{ flexDirection: "column" }}>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" className="cta" data-fo-story="" onClick={onStory} style={{ flex: 1, fontSize: 15 }}>{IG}Storia</button>
            <button type="button" className="cta cta2" data-fo-chat="" onClick={onChat} style={{ flex: 1, fontSize: 15 }}>{CHAT}Chat della lega</button>
          </div>
          <div className="note">Premi calcolati dalle squadre e dai risultati veri della stagione</div>
        </div>
      )}
    </div>
  );
}

export default function FantaOscar({ year = 2026, league, rounds = [], lockOf, meAid = null, igHandle = "", onClose, onChat, onToast = () => {} }) {
  const members = league ? league.members : [];
  const key = [league && league.code, members.map(m => m.aid + ":" + (m.log || []).length + ":" + m.pts).join(","), rounds.length].join("|");
  const o = useMemo(() => FO.computeOscar({ members, rounds, lockOf, meAid }), [key, meAid]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [page, setPage] = useState({ k: "serata", i: 0 });
  const n = o.awards.length;
  const go = i => setPage(i >= n ? { k: "tutti", i: 0 } : { k: o.awards[i].id === "scambio" ? "scambio" : "nom", i });
  const story = async a => {
    if (!a) return;
    try {
      const b = await storyBlob({ a, league: league.name, year, handle: igHandle });
      if (!b) throw new Error("immagine");
      const r = await shareImage(b, `sector4-fanta-oscar-${year}-${a.id}.png`, `Fanta Oscar ${year}`);
      if (r === "saved") onToast("Storia salvata: 1080×1920, pronta per Instagram");
      else if (r === "fail") onToast("Non sono riuscito a condividere la storia");
    } catch (e) { onToast("Non sono riuscito a preparare la storia"); }
  };
  const chat = () => onChat(FO.chatLink(o, league.name, year));
  const a = o.awards[page.i];
  let body;
  if (page.k === "serata") body = <Serata o={o} league={league} year={year} onStart={() => go(0)} onClose={onClose} />;
  else if (page.k === "nom" && a) body = <Candidati a={a} i={page.i} n={n} onClose={onClose} onWin={() => setPage({ k: "win", i: page.i })} />;
  else if (page.k === "win" && a) body = <Vincitore a={a} i={page.i} n={n} last={page.i === n - 1} onClose={onClose} onNext={() => go(page.i + 1)} onStory={() => story(a)} />;
  else if (page.k === "scambio" && a) body = <Scambio a={a} i={page.i} n={n} last={page.i === n - 1} onClose={onClose} onNext={() => go(page.i + 1)} onChat={chat} />;
  else body = <Tutti o={o} league={league} year={year} onClose={onClose} onOpen={k => setPage({ k: o.awards[k].id === "scambio" ? "scambio" : "win", i: k })} onStory={() => story(o.awards.find(x => x.mine) || o.awards[0])} onChat={chat} />;
  return (
    <div className="fo4" role="dialog" aria-modal="true" aria-label={`Fanta Oscar ${year}`}>
      <style>{CSS}</style>
      <React.Fragment key={page.k + page.i}>{body}</React.Fragment>
    </div>
  );
}
