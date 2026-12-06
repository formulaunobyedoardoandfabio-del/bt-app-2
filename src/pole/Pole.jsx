// 5/12, design "Sector 4: Pole position" di Edoardo. Dopo la qualifica: il poleman in grande (numero, casco col
// colore della scuderia, nome, tempo, distacco del secondo, settori) e la griglia di partenza a due colonne sfalsate,
// nell'ordine della qualifica e, quando la FIA la pubblica, con le penalità. Le due griglie hanno la stessa divisione
// in tre parti (Edoardo): i primi 10, poi gli usciti in Q2, poi gli usciti in Q1.
// Intro (all'apertura dell'app dopo la qualifica e toccando la notifica): il cronometro dell'ultimo giro corre, i
// settori si accendono (viola solo se sono i più veloci di tutti), il tempo si blocca e "POLE" sbatte sullo schermo.
// Solo dati veri (src/logic/pole.js, da OpenF1). Animazioni solo transform e opacity; con "Rimuovi animazioni" niente
// intro e niente entrata.
import React, { useEffect, useRef, useState } from "react";
import { fx } from "../services/fx";
import { prefersReduced } from "../App";
import { fmtLap, gridParts } from "../logic/pole";

const clockText = v => { const m = Math.floor(v / 60), s = v - m * 60; return `${m}:${s.toFixed(3).padStart(6, "0")}`; };
const ad = s => (/^[aeiouAEIOU]/.test(String(s || "")) ? "ad " : "a ");

const PP_CSS = `
.pp{--pp-bg:#000;--pp-surface:#0F0F12;--pp-surface2:#15151A;--pp-raised:#1C1D24;--pp-line:#26272F;--pp-strong:#fff;--pp-text:#ECECEF;
 --pp-muted:#A1A1AA;--pp-faint:#6B6B75;--pp-fast:#8B2BE2;--pp-fast-soft:#C08BFF;--pp-q2:#F5B83D;--pp-q1:#FF6B5E;--pp-up:#22C55E;--pp-down:#FF6B5E;
 --pp-tyre:#26272F;--pp-font:"Titillium Web",system-ui,sans-serif;--pp-num:ui-monospace,"Roboto Mono",Menlo,monospace;
 position:relative;height:100%;overflow:hidden;background:var(--pp-bg);color:var(--pp-text);font-family:var(--pp-font);isolation:isolate}
.pp button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.pp :focus-visible{outline:2px solid var(--pp-strong);outline-offset:3px}
.pp.pp-in{height:auto;overflow:hidden;margin:0 0 14px}
.pp.pp-in .hero{margin-top:0;height:372px}
.pp .replay{position:absolute;top:8px;right:8px;z-index:3;background:rgba(0,0,0,.45)}
.pp .scroll{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:none}.pp .scroll::-webkit-scrollbar{display:none}
.pp .num{font-family:var(--pp-num);font-variant-numeric:tabular-nums}
.pp .top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:6px;padding:10px 12px;background:linear-gradient(var(--pp-bg) 60%,transparent)}
.pp .ib{width:44px;height:44px;border-radius:12px;border:0;background:transparent;display:grid;place-items:center;color:var(--pp-text);flex:none}
.pp .ib:active{transform:scale(.94)}
.pp .ttl{flex:1;min-width:0}.pp .ttl b{display:block;font:italic 900 18px/1.1 var(--pp-font);color:var(--pp-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pp .ttl span{font-size:12px;color:var(--pp-muted)}
.pp .hero{position:relative;height:404px;margin-top:-64px;overflow:hidden}
.pp .slab{position:absolute;right:0;top:0;bottom:84px;width:74%;clip-path:polygon(24% 0,100% 0,100% 100%,0 100%);
 background:repeating-linear-gradient(45deg,rgba(0,0,0,.16) 0 2px,transparent 2px 5px),repeating-linear-gradient(-45deg,rgba(0,0,0,.16) 0 2px,transparent 2px 5px),linear-gradient(160deg,var(--team),var(--team-dark))}
.pp .ln{position:absolute;inset:0;overflow:hidden;-webkit-mask:linear-gradient(90deg,transparent,#000 40%);mask:linear-gradient(90deg,transparent,#000 40%)}
.pp .ln i{position:absolute;left:0;right:0;top:-46px;bottom:0;background:repeating-linear-gradient(180deg,transparent 0 22px,rgba(255,255,255,.07) 22px 23px);animation:pp-lines 1.2s linear infinite}
@keyframes pp-lines{to{transform:translateY(46px)}}
.pp .bignum{position:absolute;left:-6px;top:50px;font:italic 900 250px/1 var(--pp-font);color:transparent;-webkit-text-stroke:2px rgba(255,255,255,.2);letter-spacing:-12px;pointer-events:none;white-space:nowrap}
.pp .helmet{position:absolute;right:-4px;top:54px;width:206px;filter:drop-shadow(0 18px 24px rgba(0,0,0,.55))}
.pp .shade{position:absolute;inset:auto 0 0 0;height:190px;background:linear-gradient(transparent,rgba(0,0,0,.7) 40%,var(--pp-bg))}
.pp .who{position:absolute;left:18px;right:18px;bottom:16px}
.pp .tag{display:inline-flex;align-items:center;gap:8px;height:26px;padding:0 12px 0 10px;background:var(--pp-strong);color:var(--pp-bg);font:italic 900 14px/1 var(--pp-font);transform:skewX(-12deg);margin-left:4px;transform-origin:left}
.pp .tag>*{transform:skewX(12deg)}.pp .tag i{width:8px;height:8px;background:var(--pp-fast);border-radius:2px}
.pp .first{margin:10px 0 0;font:700 20px/1 var(--pp-font);color:var(--pp-text)}
.pp .sur{margin:0;font:italic 900 56px/.95 var(--pp-font);color:var(--pp-strong);letter-spacing:-1px;text-shadow:0 4px 24px rgba(0,0,0,.5);white-space:nowrap}
.pp .sur span{display:inline-block}
.pp .team{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:14px;color:var(--pp-muted)}.pp .team i{width:14px;height:4px;background:var(--team);border-radius:2px}
.pp .lap{display:flex;align-items:center;gap:12px;margin-top:14px}
.pp .chip{display:inline-flex;align-items:center;height:44px;padding:0 14px;border-radius:10px;background:var(--pp-strong);color:var(--pp-bg);font:800 26px/1 var(--pp-num)}
.pp .chip.fast{background:var(--pp-fast);color:var(--pp-strong);box-shadow:0 10px 30px -10px var(--pp-fast)}
.pp .gap b{display:block;font:800 18px/1.1 var(--pp-num);color:var(--pp-strong)}.pp .gap span{font-size:12px;color:var(--pp-muted)}
.pp .secs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:12px}
.pp .sec i{display:block;height:6px;border-radius:2px;background:rgba(255,255,255,.55);transform-origin:left}
.pp .sec.best i{background:var(--pp-fast)}
.pp .sec span{display:flex;gap:6px;margin-top:4px;font-size:11px;color:var(--pp-faint)}.pp .sec span b{font:700 11px var(--pp-num);color:var(--pp-text)}.pp .sec.best span b{color:var(--pp-fast-soft)}
.pp .sect{padding:22px 16px 0}
.pp .h2{margin:0 0 10px;font:italic 900 18px/1 var(--pp-font);color:var(--pp-strong)}
.pp .card{border-radius:24px;background:var(--pp-surface);border:1px solid var(--pp-line);padding:16px 12px 14px}
.pp .seg{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;border-radius:14px;background:var(--pp-bg);border:1px solid var(--pp-line)}
.pp .seg button{height:38px;border:0;border-radius:11px;background:transparent;font-weight:700;font-size:13px;color:var(--pp-muted)}
.pp .seg button[aria-selected=true]{background:var(--pp-raised);color:var(--pp-strong)}
.pp .legend{display:flex;flex-wrap:wrap;gap:6px 12px;margin:12px 2px 4px;font-size:12px;color:var(--pp-muted)}
.pp .legend span{display:inline-flex;align-items:center;gap:6px}.pp .legend i{width:10px;height:10px;border-radius:3px}
.pp .cut{display:flex;align-items:center;gap:10px;margin:18px 2px 4px;font:italic 900 13px/1 var(--pp-font);color:var(--c)}
.pp .cut::before,.pp .cut::after{content:"";height:2px;flex:1;background:repeating-linear-gradient(90deg,var(--c) 0 8px,transparent 8px 14px);opacity:.7}
.pp .gr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:10px;margin-top:16px}
.pp .col{display:flex;flex-direction:column;gap:10px;min-width:0}.pp .col.r{padding-top:40px}
.pp .slot{position:relative;display:grid;grid-template-columns:28px 22px minmax(0,1fr);align-items:center;gap:7px;height:74px;padding:8px 8px 6px 6px;border-radius:12px;background:var(--pp-bg);border:1px solid var(--pp-line)}
.pp .slot::before{content:"";position:absolute;left:8px;right:34%;top:-1px;height:16px;border:3px solid #fff;border-bottom:0;border-radius:2px 2px 0 0;opacity:.85}
.pp .slot .p{font:italic 900 24px/1 var(--pp-font);color:var(--pp-strong);text-align:right}
.pp .slot svg{width:22px;height:40px}
.pp .slot .c{min-width:0}.pp .slot .c b{display:flex;align-items:center;gap:6px;font:italic 900 18px/1 var(--pp-font);color:var(--pp-strong)}
.pp .slot .c small{display:block;margin-top:5px;font:700 11px var(--pp-num);color:var(--pp-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pp .d{font:800 11px var(--pp-num)}.pp .d.up{color:var(--pp-up)}.pp .d.down{color:var(--pp-down)}
.pp .badge{position:absolute;right:8px;top:0;transform:translateY(-50%);height:18px;padding:0 7px;border-radius:5px;font:italic 900 10px/18px var(--pp-font);color:var(--pp-bg);background:var(--bc)}
.pp .slot.out2{--bc:var(--pp-q2)}.pp .slot.out1{--bc:var(--pp-q1)}
.pp .slot.out2::before,.pp .slot.out1::before{border-color:var(--bc);opacity:.55}
.pp .slot.out1{background:var(--pp-surface2)}.pp .slot.out1 .p,.pp .slot.out1 .c b{color:var(--pp-muted)}
.pp .slot.pole{border-color:var(--pp-fast);box-shadow:0 0 0 1px var(--pp-fast),0 10px 30px -12px var(--pp-fast);--bc:var(--pp-fast)}
.pp .slot.pole::before{border-color:var(--pp-fast-soft);opacity:1}.pp .slot.pole .badge{color:var(--pp-strong)}.pp .slot.pole small{color:var(--pp-fast-soft)}
.pp .note{margin:14px 2px 0;font-size:12px;line-height:1.45;color:var(--pp-faint)}
.pp .foot{height:28px}
.pp .intro{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:radial-gradient(90% 60% at 50% 45%,var(--pp-surface2),var(--pp-bg));overflow:hidden}
.pp .ic{width:100%;padding:0 22px;text-align:center}
.pp .ic .lbl{font:700 12px/1 var(--pp-font);letter-spacing:.06em;color:var(--pp-muted)}
.pp .drv{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:14px;font:italic 900 24px/1 var(--pp-font);color:var(--pp-strong)}
.pp .drv i{width:5px;height:26px;background:var(--team);border-radius:2px}.pp .drv .num{font:800 16px var(--pp-num);color:var(--pp-muted)}
.pp .clock{margin-top:16px;font:800 54px/1 var(--pp-num);color:var(--pp-strong);transition:color .15s}
.pp .clock.lock{color:var(--pp-strong);text-shadow:0 0 30px rgba(255,255,255,.35)}
.pp .clock.lock.fast{color:var(--pp-fast-soft);text-shadow:0 0 30px var(--pp-fast)}
.pp .boxes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:18px}
.pp .box{height:56px;border-radius:10px;background:var(--pp-raised);display:flex;flex-direction:column;justify-content:center;gap:4px;transition:background .12s}
.pp .box span{font-size:11px;font-weight:700;color:var(--pp-faint)}.pp .box b{font:700 14px var(--pp-num);color:var(--pp-faint)}
.pp .box.on{background:#3A3B45}.pp .box.on.best{background:var(--pp-fast)}.pp .box.on span{color:rgba(255,255,255,.8)}.pp .box.on b{color:var(--pp-strong)}
.pp .p1chip{display:inline-block;margin-top:18px;padding:6px 14px;border-radius:8px;background:var(--pp-strong);color:var(--pp-bg);font:italic 900 20px/1 var(--pp-font);opacity:0}
.pp .slam{position:absolute;left:50%;top:50%;font:italic 900 124px/1 var(--pp-font);color:var(--pp-strong);letter-spacing:-6px;white-space:nowrap;transform:translate(-50%,-50%);opacity:0;pointer-events:none;text-shadow:8px 8px 0 var(--team)}
.pp .flash{position:absolute;inset:0;background:var(--pp-strong);opacity:0;pointer-events:none}
.pp .skip{position:absolute;right:14px;bottom:18px;height:40px;padding:0 14px;border-radius:99px;border:1px solid var(--pp-line);background:rgba(0,0,0,.4);font-size:13px;font-weight:700;color:var(--pp-muted)}
.pp .go .slab{animation:pp-slab .45s cubic-bezier(.2,.9,.2,1) both}@keyframes pp-slab{from{transform:translateX(105%)}}
.pp .go .bignum{animation:pp-num .7s .1s cubic-bezier(.2,.8,.2,1) both}@keyframes pp-num{from{transform:translateX(-60px);opacity:0}}
.pp .go .helmet{animation:pp-hel .6s .18s cubic-bezier(.2,.9,.25,1.15) both}@keyframes pp-hel{from{transform:translateX(90px) rotate(6deg);opacity:0}}
.pp .go .tag{animation:pp-tag .35s .3s ease-out both}@keyframes pp-tag{from{transform:skewX(-12deg) scaleX(0);opacity:0}to{transform:skewX(-12deg) scaleX(1);opacity:1}}
.pp .go .first{animation:pp-up .4s .38s ease-out both}
.pp .go .sur span{animation:pp-letter .42s calc(.42s + var(--i) * 45ms) cubic-bezier(.2,.9,.2,1.1) both}
@keyframes pp-letter{from{transform:translateY(55%) skewX(-16deg);opacity:0}}
.pp .go .team{animation:pp-up .4s .8s ease-out both}
.pp .go .chip{animation:pp-pop .45s .85s cubic-bezier(.2,.9,.3,1.4) both}@keyframes pp-pop{from{transform:scale(.5);opacity:0}}
.pp .go .gap{animation:pp-up .4s .95s ease-out both}
.pp .go .sec i{animation:pp-fill .35s calc(1s + var(--i) * 90ms) ease-out both}@keyframes pp-fill{from{transform:scaleX(0)}}
.pp .go .sec span{animation:pp-up .3s calc(1.05s + var(--i) * 90ms) ease-out both}
.pp .go .sect{animation:pp-up .5s 1.25s cubic-bezier(.2,.8,.2,1) both}
@keyframes pp-up{from{transform:translateY(14px);opacity:0}}
@media (prefers-reduced-motion:reduce){.pp *,.pp *::before,.pp *::after{animation:none!important;transition:none!important}}
`;

const Car = ({ c }) => (
  <svg viewBox="0 0 22 40" aria-hidden="true">
    <rect x="2" y="1" width="18" height="3" rx="1" fill={c} /><rect x="0" y="7" width="4" height="8" rx="1.5" fill="var(--pp-tyre)" /><rect x="18" y="7" width="4" height="8" rx="1.5" fill="var(--pp-tyre)" />
    <rect x="0" y="25" width="5" height="10" rx="1.5" fill="var(--pp-tyre)" /><rect x="17" y="25" width="5" height="10" rx="1.5" fill="var(--pp-tyre)" />
    <path d="M9.5 3h3l1 9 3.5 3v14l-2 4h-8l-2-4V15L8.5 12z" fill={c} /><circle cx="11" cy="20" r="2.2" fill="#000" /><rect x="3" y="35" width="16" height="4" rx="1" fill={c} />
  </svg>
);

// Casco generico col colore della scuderia e il numero (nessun logo).
const Helmet = ({ number }) => (
  <svg className="helmet" viewBox="0 0 200 160" aria-hidden="true">
    <defs>
      <linearGradient id="ppShell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient>
      <linearGradient id="ppVisor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a2140" /><stop offset=".45" stopColor="#6d3bd1" /><stop offset=".7" stopColor="#ff7a3c" /><stop offset="1" stopColor="#141018" /></linearGradient>
      <clipPath id="ppHc"><path d="M30 108C26 60 68 18 124 18c46 0 72 34 69 76l-2 26c-1 12-10 18-22 18H72c-22 0-40-12-42-30z" /></clipPath>
    </defs>
    <g clipPath="url(#ppHc)">
      <rect width="200" height="160" fill="var(--team)" />
      <path d="M20 40C70 18 150 14 210 34v14C150 30 70 34 20 56z" fill="#fff" />
      <path d="M20 124h190v20H20z" fill="#111" />
      <path d="M120 96l90-8v10l-90 10z" fill="#111" opacity=".85" />
      <rect width="200" height="160" fill="url(#ppShell)" />
    </g>
    <path d="M38 80c8-20 40-28 84-26l30 4c6 1 8 8 4 14l-8 18c-2 5-7 8-13 8H52c-9 0-16-9-14-18z" fill="url(#ppVisor)" />
    <path d="M52 66c18-6 44-8 70-6" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" fill="none" />
    <text x="160" y="76" fill="#fff" fontFamily="Titillium Web,sans-serif" fontStyle="italic" fontWeight="900" fontSize="26" textAnchor="middle">{number}</text>
    <path d="M30 108C26 60 68 18 124 18c46 0 72 34 69 76l-2 26c-1 12-10 18-22 18H72c-22 0-40-12-42-30z" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="1.5" />
  </svg>
);

// Il poleman in grande: numero, casco, nome, tempo, distacco del secondo, settori. onIntro: tasto per rivedere l'intro.
function PoleHero({ data, onIntro, inline }) {
  const P = data.pole, S = P.sectors;
  const sur = String(P.last || P.code).toUpperCase();
  return (
    <section className="hero" aria-label="Pole position">
      <div className="slab"><div className="ln"><i /></div></div>
      <div className="bignum" aria-hidden="true">{P.number}</div>
      <Helmet number={P.number} />
      <div className="shade" />
      {inline && onIntro && <button type="button" className="ib replay" data-pole-replay="" aria-label="Rivedi l'animazione della pole" onClick={onIntro}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 10a6.5 6.5 0 1 0 2-4.7" /><path d="M3 3v4h4" /></svg></button>}
      <div className="who">
        <div className="tag"><i /><span>POLE POSITION</span></div>
        {P.first && <p className="first">{P.first}</p>}
        <h1 className="sur" aria-label={P.last || P.code} data-pole-driver={P.code}>{[...sur].map((ch, i) => <span key={i} style={{ "--i": i }} aria-hidden="true">{ch}</span>)}</h1>
        {P.team && <div className="team"><i /><span>{P.team}</span></div>}
        {P.lap != null && <div className="lap">
          <span className={"chip num" + (P.fastest ? " fast" : "")} data-pole-lap={P.lap} aria-label={"Tempo del giro " + fmtLap(P.lap)}>{fmtLap(P.lap)}</span>
          {data.second && <div className="gap"><b className="num">{data.second.gap.toFixed(3)} s</b><span>davanti {ad(data.second.last)}{data.second.last}</span></div>}
        </div>}
        {S && <div className="secs" data-pole-sectors={S.map(s => (s.best ? "v" : "-")).join("")}>{S.map((s, i) => (
          <div key={i} className={"sec" + (s.best ? " best" : "")} style={{ "--i": i }}><i /><span>S{i + 1}<b>{s.t.toFixed(3)}</b></span></div>
        ))}</div>}
      </div>
    </section>
  );
}

// Griglia di partenza a due colonne sfalsate: ordine della qualifica e, quando la FIA la pubblica, con le penalità.
// Le due con la stessa divisione in tre parti (i primi 10, gli usciti in Q2, gli usciti in Q1).
function PoleGrid({ data, grid }) {
  const P = data.pole;
  const [view, setView] = useState(grid && grid.official ? "pen" : "quali");
  useEffect(() => { if (grid && grid.official) setView("pen"); }, [grid && grid.official]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pen = view === "pen" && grid && grid.official;
  const list = pen ? grid.rows : data.rows;
  const parts = gridParts(list, data);
  const slot = (x, pos) => {
    const cls = x.pos === 1 ? " pole" : x.stage === 2 ? " out2" : x.stage === 1 ? " out1" : "";
    // 6/12 (Edoardo): niente bollino su chi è uscito in Q1 e in Q2 (resta il colore del bordo e la linea della parte).
    const badge = x.pos === 1 ? "POLE" : "";
    const stageTxt = x.pos === 1 ? "pole" : x.stage === 2 ? "fuori in Q2" : x.stage === 1 ? "fuori in Q1" : "";
    const time = x.pos === 1 ? fmtLap(P.lap) : x.stage === 3 ? (x.gap != null ? "+" + x.gap.toFixed(3) : "Nessun tempo") : x.time != null ? (x.stage === 2 ? "Q2 " : "Q1 ") + fmtLap(x.time) : "Nessun tempo";
    const dl = pen ? x.delta : null;
    const name = [x.first, x.last].filter(Boolean).join(" ");
    return (
      <div key={x.number} className={"slot" + cls} data-pole-slot={x.code} data-pole-pos={pos} data-pole-stage={x.stage} data-pole-delta={dl == null ? "" : String(dl)}
        aria-label={`${pos}°, ${name}${x.team ? ", " + x.team : ""}${stageTxt ? ", " + stageTxt : ""}${dl ? (dl > 0 ? ", guadagna " : ", perde ") + Math.abs(dl) + (Math.abs(dl) > 1 ? " posti" : " posto") : ""}`}>
        {badge && <span className="badge" aria-hidden="true">{badge}</span>}
        <span className="p" aria-hidden="true">{pos}</span>
        <Car c={x.color} />
        <span className="c" aria-hidden="true"><b>{x.code}{dl ? <span className={"d " + (dl > 0 ? "up" : "down")}>{dl > 0 ? "▲" : "▼"}{Math.abs(dl)}</span> : null}</b><small>{time}</small></span>
      </div>
    );
  };
  const pairs = (rows, start) => {
    const L = [], R = [];
    rows.forEach((x, k) => ((start + k) % 2 ? R : L).push(slot(x, pen ? x.grid : x.pos)));
    return <div className="gr"><div className="col">{L}</div><div className="col r">{R}</div></div>;
  };
  const cuts = pen ? [null, `ZONA Q2 · DAL ${data.n3 + 1}°`, `ZONA Q1 · DAL ${data.n2 + 1}°`] : [null, "FUORI IN Q2", "FUORI IN Q1"];
  const cutColor = ["", "var(--pp-q2)", "var(--pp-q1)"];
  const note = pen ? (grid.changed ? "Griglia ufficiale della FIA con le penalità. ▲▼ posti rispetto alla qualifica." : "Griglia ufficiale della FIA: uguale all'ordine della qualifica.")
    : "Q3: distacco dalla pole. Fuori in Q2 e in Q1: miglior tempo di quella parte." + (grid && grid.official ? "" : " La griglia con le penalità arriva quando la pubblica la FIA.");
  return (
    <section className="sect" aria-labelledby={"ppGridT" + data.sessionKey}><div className="card" data-pole-grid={pen ? "penalita" : "qualifica"}>
      <h2 className="h2" id={"ppGridT" + data.sessionKey}>Griglia di partenza</h2>
      {grid && grid.official && <div className="seg" role="tablist" aria-label="Ordine della griglia">
        <button type="button" role="tab" data-pole-view="pen" aria-selected={view === "pen"} onClick={() => setView("pen")}>Con le penalità</button>
        <button type="button" role="tab" data-pole-view="quali" aria-selected={view === "quali"} onClick={() => setView("quali")}>Ordine della qualifica</button>
      </div>}
      <div className="legend">
        <span><i style={{ background: "var(--pp-fast)" }} />Pole</span><span><i style={{ background: "var(--pp-q2)" }} />Fuori in Q2</span><span><i style={{ background: "var(--pp-q1)" }} />Fuori in Q1</span>
        {pen && grid.changed && <span><b className="d up">▲</b><b className="d down">▼</b> posti rispetto alla qualifica</span>}
      </div>
      {parts.map((rows, i) => rows.length ? (
        <React.Fragment key={i}>
          {i > 0 && <div className="cut" data-pole-cut={i} style={{ "--c": cutColor[i] }}>{cuts[i]}</div>}
          {pairs(rows, i === 0 ? 0 : i === 1 ? data.n3 : data.n2)}
        </React.Fragment>
      ) : null)}
      <p className="note" data-pole-note="">{note} Dati di OpenF1.</p>
    </div></section>
  );
}

// 6/12 (Edoardo): nella pagina RACE, finita la qualifica, la Pole prende il posto della vecchia "Griglia di partenza"
// (non più un bottone). Il tasto in alto a destra fa rivedere l'intro a tutto schermo.
export function PoleSection({ data, grid, onIntro }) {
  const RM = prefersReduced();
  return (
    <div className="pp pp-in" data-pole-section={data.sessionKey} style={{ "--team": data.pole.color, "--team-dark": data.pole.color + "73" }}>
      <style>{PP_CSS}</style>
      <div className={RM ? "" : "go"}>
        <PoleHero data={data} inline onIntro={!RM && data.pole.lap != null ? onIntro : null} />
        <PoleGrid data={data} grid={grid} />
      </div>
    </div>
  );
}

// data: src/logic/pole.js poleFromSession; grid: gridWithPenalties; intro: l'intro parte all'apertura della pagina.
export default function PoleScreen({ data, grid, title = "", intro = false, onBack, onShare, onIntroEnd }) {
  const RM = prefersReduced();
  const P = data.pole, S = P.sectors;
  const canIntro = !RM && P.lap != null;
  const [introN, setIntroN] = useState(intro && canIntro ? 1 : 0);   // >0: intro in corso (il numero la fa ripartire)
  const [goN, setGoN] = useState(1);                                   // cambia: l'entrata del pilota riparte
  const run = useRef(0);
  const refs = useRef({});
  const r = k => el => { refs.current[k] = el; };

  const finish = () => { run.current++; setIntroN(0); setGoN(n => n + 1); if (onIntroEnd) onIntroEnd(); };
  useEffect(() => {
    if (!introN) return undefined;
    const id = ++run.current, timers = [];
    let raf = 0;
    const alive = () => run.current === id;
    const wait = ms => new Promise(res => timers.push(setTimeout(res, ms)));
    const $ = k => refs.current[k];
    const anim = (el, kf, o) => (el && el.animate ? el.animate(kf, o) : null);
    (async () => {
      const clock = $("clock"); if (!clock) return;
      clock.textContent = clockText(0); clock.classList.remove("lock");
      ["slam", "flash", "p1"].forEach(k => { if ($(k)) $(k).style.opacity = 0; });
      await wait(250); if (!alive()) return;
      fx.play("rev");
      // il cronometro corre veloce e rallenta alla fine: suspense
      const LAP = P.lap, D = 2100, t0 = performance.now();
      const cum = S ? [S[0].t, S[0].t + S[1].t, LAP] : [];
      let lit = 0;
      await new Promise(res => {
        const f = now => {
          if (!alive()) return res();
          const p = Math.min(1, (now - t0) / D), v = LAP * (1 - Math.pow(1 - p, 2.4));
          clock.textContent = clockText(v);
          while (S && lit < 3 && v >= cum[lit] - 1e-6) {
            const b = $("b" + lit);
            if (b) { b.classList.add("on"); const t = b.querySelector("b"); if (t) t.textContent = S[lit].t.toFixed(3); anim(b, [{ transform: "scale(1.12)" }, { transform: "none" }], { duration: 260, easing: "ease-out" }); }
            fx.play("tick"); lit++;
          }
          if (p < 1) raf = requestAnimationFrame(f); else res();
        };
        raf = requestAnimationFrame(f);
      });
      if (!alive()) return;
      clock.textContent = fmtLap(LAP); clock.classList.add("lock");
      fx.play("done"); fx.buzz("success");
      anim(clock, [{ transform: "scale(1.18)" }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.9,.3,1.3)" });
      anim($("p1"), [{ opacity: 0, transform: "scale(2) skewX(-12deg)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1.2)", fill: "forwards" });
      await wait(650); if (!alive()) return;
      // POLE sbatte sullo schermo
      fx.play("go"); fx.buzz("heavy");
      anim($("ic"), [{ opacity: 1 }, { opacity: .15 }], { duration: 200, fill: "forwards" });
      anim($("slam"), [{ opacity: 0, transform: "translate(-50%,-50%) scale(2.6) skewX(-14deg)" }, { opacity: 1, transform: "translate(-50%,-50%) scale(.94) skewX(-8deg)", offset: .55 }, { opacity: 1, transform: "translate(-50%,-50%) scale(1) skewX(-8deg)" }], { duration: 420, easing: "cubic-bezier(.3,.8,.3,1)", fill: "forwards" });
      anim($("flash"), [{ opacity: 0 }, { opacity: .85, offset: .2 }, { opacity: 0 }], { duration: 420, delay: 180 });
      anim($("intro"), [{ transform: "none" }, { transform: "translate(-6px,4px)" }, { transform: "translate(5px,-3px)" }, { transform: "none" }], { duration: 220, delay: 230 });
      await wait(900); if (!alive()) return;
      anim($("intro"), [{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: "forwards" });
      await wait(260); if (!alive()) return;
      finish();
    })();
    return () => { run.current++; cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
  }, [introN]);   // eslint-disable-line react-hooks/exhaustive-deps

  const sur = String(P.last || P.code).toUpperCase();
  const share = () => { if (onShare) onShare(`Pole position${data.place ? " a " + data.place : ""}: ${[P.first, P.last].filter(Boolean).join(" ")}, ${fmtLap(P.lap)}. Su Sector 4`); };

  return (
    <div className="pp" data-pole={data.sessionKey} style={{ "--team": P.color, "--team-dark": P.color + "73" }}>
      <style>{PP_CSS}</style>
      <div className="scroll">
        <header className="top">
          <button type="button" className="ib" aria-label="Indietro" onClick={onBack}><svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2L2 8l6 6" /></svg></button>
          <div className="ttl"><b>{title || "Pole position"}</b><span>{data.sprint ? "Qualifiche Sprint" : "Qualifiche"}{data.place ? " · " + data.place : ""}</span></div>
          {canIntro && <button type="button" className="ib" data-pole-replay="" aria-label="Rivedi l'animazione" onClick={() => setIntroN(n => n + 1)}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 10a6.5 6.5 0 1 0 2-4.7" /><path d="M3 3v4h4" /></svg></button>}
          {onShare && <button type="button" className="ib" data-pole-share="" aria-label="Condividi la pole" onClick={share}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13V3M6 6.5L10 3l4 3.5" /><path d="M4 11v4.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V11" /></svg></button>}
        </header>
        <div key={goN} className={RM ? "" : "go"}>
          <PoleHero data={data} />
          <PoleGrid data={data} grid={grid} />
          <div className="foot" />
        </div>
      </div>

      {introN > 0 && (
        <div ref={r("intro")} className="intro" role="status" aria-live="polite" data-pole-intro="">
          <div ref={r("ic")} className="ic">
            <div className="lbl">{data.sprint ? "QUALIFICHE SPRINT" : "Q3"} · ULTIMO TENTATIVO</div>
            <div className="drv"><i /><span className="num">{P.number}</span>{sur}</div>
            <div ref={r("clock")} className={"clock num" + (P.fastest ? " fast" : "")} data-pole-clock="">0:00.000</div>
            {S && <div className="boxes">{S.map((s, i) => <div key={i} ref={r("b" + i)} className={"box" + (s.best ? " best" : "")}><span>S{i + 1}</span><b className="num">--.---</b></div>)}</div>}
            <div ref={r("p1")} className="p1chip">P1</div>
          </div>
          <div ref={r("slam")} className="slam" aria-hidden="true">POLE</div>
          <div ref={r("flash")} className="flash" />
          <button type="button" className="skip" data-pole-skip="" onClick={() => { const el = refs.current.intro; if (el && el.getAnimations) el.getAnimations({ subtree: true }).forEach(a => a.cancel()); finish(); }}>Salta</button>
        </div>
      )}
    </div>
  );
}
