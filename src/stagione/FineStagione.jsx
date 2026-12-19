// 6/12 (Edoardo, design "Fine stagione"): quattro pagine a schermo intero, coi dati veri che passa l'app (App.jsx,
// fineStagioneData): il campione del mondo (si apre una volta sola), le classifiche finali (piloti e squadre), la tua
// stagione (Fanta, pronostici, ELO, trofei: solo quello che c'è) e la pausa invernale (date "da confermare" finché non
// esce il calendario). Niente dati di esempio: un riquadro senza dati non si mostra.
import React, { useState } from "react";

const CSS = `
.fs4{position:fixed;inset:0;z-index:60;background:#000;color:#ECECEF;font-family:"Titillium Web",system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden}
.fs4 *{box-sizing:border-box}
.fs4 .in{flex:1;overflow-y:auto;padding:12px 16px calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column}
.fs4 .top{display:flex;align-items:center;gap:6px;height:44px;flex:none}
.fs4 .ib{width:44px;height:44px;border:0;border-radius:12px;background:transparent;color:#ECECEF;display:grid;place-items:center;cursor:pointer}
.fs4 .ib:focus-visible,.fs4 button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.fs4 .brand{font-style:italic;font-weight:900;font-size:18px;color:#fff;flex:1}
.fs4 .crumb{font-weight:700;font-size:13px;color:#A1A1AA;flex:1}
.fs4 h1{margin:6px 4px 0;font-style:italic;font-weight:900;font-size:34px;line-height:1.05;color:#fff}
.fs4 .lead{margin:2px 4px 0;font-size:13px;color:#A1A1AA}
.fs4 .num{font-family:"JetBrains Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}
.fs4 .hero{position:relative;height:230px;margin:0 -16px;flex:none}
.fs4 .hero .one{position:absolute;left:6px;top:-34px;font-style:italic;font-weight:900;font-size:300px;line-height:1;opacity:.22}
.fs4 .hero .oneo{position:absolute;left:22px;top:-30px;font-style:italic;font-weight:900;font-size:300px;line-height:1;color:transparent;-webkit-text-stroke:3px #F5B83D}
.fs4 .hero .chk{position:absolute;left:-40px;right:-40px;top:150px;height:34px;transform:rotate(-7deg);background:repeating-conic-gradient(#fff 0 25%,#000 0 50%) 0 0/34px 34px;opacity:.16}
.fs4 .hero svg{position:absolute;right:14px;top:40px;width:220px;height:176px}
.fs4 .kick{margin:10px 0 0;display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:#F5B83D}
.fs4 .name{margin:2px 0 0;font-style:italic;font-weight:900;font-size:44px;line-height:1;color:#fff;letter-spacing:-.5px}
.fs4 .team{margin:4px 0 0;display:flex;align-items:center;gap:8px;font-size:15px;color:#A1A1AA}
.fs4 .team i{width:16px;height:4px;border-radius:2px}
.fs4 .say{margin:10px 0 0;font-size:15px;line-height:1.4}
.fs4 .stats{margin-top:14px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.fs4 .stat{padding:10px 8px;border-radius:14px;background:#111114;border:1px solid #2A2B33}
.fs4 .stat span{display:block;font-size:12px;color:#A1A1AA}.fs4 .stat b{display:block;margin-top:2px;font-weight:800;font-size:22px;color:#fff}
.fs4 .stat.g b{color:#F5B83D}
.fs4 .acts{margin-top:auto;padding-top:16px;display:flex;flex-direction:column;gap:10px}
.fs4 .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.fs4 .btn{height:52px;border-radius:99px;border:2px solid #fff;background:transparent;color:#fff;font:inherit;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}
.fs4 .btn.gold{background:#F5B83D;border-color:#F5B83D;color:#000}.fs4 .btn.red{background:#FF1801;border-color:#FF1801}
.fs4 .note{margin:0;text-align:center;font-size:12px;color:#8A8A94}
.fs4 .seg{margin-top:10px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;padding:3px;border-radius:14px;background:#0E0E11;border:1px solid #2A2B33}
.fs4 .seg button{height:38px;border:0;border-radius:11px;background:transparent;color:#A1A1AA;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.fs4 .seg button[aria-pressed="true"]{background:#272830;color:#fff}
.fs4 .pod{margin-top:12px;height:176px;display:grid;grid-template-columns:1fr 1.12fr 1fr;align-items:end;gap:6px;flex:none}
.fs4 .pod>div{display:flex;flex-direction:column;align-items:center;min-width:0}
.fs4 .pod b{font-style:italic;font-weight:900;font-size:17px;line-height:1.05;text-align:center;color:#fff;overflow:hidden;text-overflow:ellipsis;max-width:100%;white-space:nowrap}
.fs4 .pod small{margin:2px 0 6px;font-weight:800;font-size:12px;color:#A1A1AA}
.fs4 .blk{position:relative;width:100%;border-radius:10px 10px 0 0;box-shadow:inset 0 3px 0 rgba(255,255,255,.35);transform-origin:bottom;animation:fs4rise .6s cubic-bezier(.2,.9,.25,1.1) both}
.fs4 .blk span{position:absolute;left:0;right:0;top:6px;text-align:center;font-style:italic;font-weight:900;font-size:34px;line-height:1}
.fs4 .blk i{position:absolute;left:50%;bottom:8px;width:26px;height:4px;margin-left:-13px;border-radius:2px}
@keyframes fs4rise{from{transform:scaleY(0)}}
.fs4 .rows{margin-top:10px;display:flex;flex-direction:column;gap:4px}
.fs4 .row{display:grid;grid-template-columns:24px 4px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:42px;padding:0 12px;border-radius:12px;background:#111114;border:1px solid #2A2B33}
.fs4 .row .p{font-style:italic;font-weight:900;font-size:15px;color:#fff;text-align:right}
.fs4 .row i{height:22px;border-radius:2px}
.fs4 .row .n{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fs4 .row .n b{font-weight:700;font-size:14px;color:#fff}.fs4 .row .n span{margin-left:6px;font-size:12px;color:#8A8A94}
.fs4 .row .pt{font-weight:800;font-size:13px}
.fs4 .card{margin-top:10px;padding:14px 16px;border-radius:18px;background:#111114;border:1px solid #2A2B33}
.fs4 .card.gold{background:#15130C;border-color:#6B5320}
.fs4 .card b.t{display:block;font-size:15px;color:#fff}.fs4 .card span.s{display:block;margin-top:2px;font-size:13px;color:#A1A1AA}
.fs4 .grid2{margin-top:10px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.fs4 .tile{padding:12px 14px;border-radius:16px;background:#111114;border:1px solid #2A2B33}
.fs4 .tile span{display:block;font-size:12px;color:#A1A1AA}.fs4 .tile b{display:block;margin-top:4px;font-style:italic;font-weight:900;font-size:22px;color:#fff}.fs4 .tile em{display:block;font-style:normal;font-size:12px;color:#8A8A94}
.fs4 .lights{display:flex;gap:8px;padding:10px;border-radius:14px;background:#141418;border:1px solid #222228}
.fs4 .lights div{display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:9px;background:#000}
.fs4 .lights span{width:22px;height:22px;border-radius:50%;background:#2A0805;transition:background .3s,box-shadow .3s}
.fs4 .lights.on span{background:#FF1801;box-shadow:0 0 12px #FF1801}
.fs4 .wait{margin-top:12px;padding:16px;border-radius:20px;background:#0E0E11;border:1px solid #2A2B33;display:flex;flex-direction:column;align-items:center;gap:12px}
.fs4 .bell{height:44px;padding:0 18px;border-radius:99px;border:2px solid #fff;background:transparent;color:#fff;font:inherit;font-weight:900;font-size:14px;display:flex;align-items:center;gap:8px;cursor:pointer}
.fs4 .bell[aria-pressed="true"]{background:#FF1801;border-color:#FF1801}
.fs4 h2{margin:16px 4px 8px;font-style:italic;font-weight:900;font-size:16px;color:#fff}
.fs4 .line{display:flex;align-items:center;gap:12px;min-height:50px;padding:0 14px;border-radius:14px;background:#111114;border:1px solid #2A2B33;margin-bottom:6px;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer}
.fs4 .line b{flex:1;font-weight:700;font-size:14px;color:#fff}.fs4 .line em{font-style:normal;font-size:13px;color:#A1A1AA}
@media (prefers-reduced-motion:reduce){.fs4 *{animation:none!important;transition:none!important}}
`;
const BACK = <svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L2 8l6 6" /></svg>;
const CLOSE = <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>;
const CUP = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8" /></svg>;
const CHEV = <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="#8A8A94" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 1.5L6.5 7l-5 5.5" /></svg>;
const MEDAL = ["#F5B83D", "#C9CDD3", "#D08A4E"];
// testo nero sui colori chiari, bianco sugli scuri
const onColor = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); if (!m) return "#fff"; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#000" : "#fff"; };
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function Campione({ d, onClose, onPage, onShare }) {
  const c = d.champ;
  const stats = [["Vittorie", c.wins, "g"], ["Podi", c.podiums], ["Pole", c.poles], ["Punti", c.points]].filter(s => s[1] != null);
  return <div className="in">
    <div className="top"><span className="brand">SECTOR 4</span><button className="ib" aria-label="Chiudi" data-fs-close="" onClick={onClose}>{CLOSE}</button></div>
    <div className="hero" aria-hidden="true">
      <div className="chk" /><div className="one" style={{ color: c.color }}>1</div><div className="oneo">1</div>
      <svg viewBox="0 0 200 160"><defs><clipPath id="fs4hc"><path d="M30 108C26 60 68 18 124 18c46 0 72 34 69 76l-2 26c-1 12-10 18-22 18H72c-22 0-40-12-42-30z" /></clipPath></defs>
        <g clipPath="url(#fs4hc)"><rect width="200" height="160" fill={c.color} /><path d="M20 40C70 18 150 14 210 34v14C150 30 70 34 20 56z" fill="#F5B83D" /><path d="M20 124h190v20H20z" fill="#111" /></g>
        <path d="M38 80c8-20 40-28 84-26l30 4c6 1 8 8 4 14l-8 18c-2 5-7 8-13 8H52c-9 0-16-9-14-18z" fill="#1D1630" />
        {c.num != null && <text x="160" y="78" fill={onColor(c.color)} fontFamily="Titillium Web, sans-serif" fontStyle="italic" fontWeight="900" fontSize="26" textAnchor="middle">{c.num}</text>}
      </svg>
    </div>
    <p className="kick">{CUP}Campione del mondo {d.year}</p>
    <h1 className="name" data-fs-champion={c.name}>{c.name}</h1>
    <p className="team"><i style={{ background: c.color }} />{c.team}{c.num != null ? ` · numero ${c.num}` : ""}</p>
    {c.margin > 0 && c.secondName && <p className="say"><b style={{ color: "#fff" }}>{fmt(c.margin)} {c.margin === 1 ? "punto" : "punti"}</b> davanti a {c.secondName}.</p>}
    {stats.length > 0 && <div className="stats">{stats.map(([l, v, k]) => <div key={l} className={"stat" + (k ? " " + k : "")}><span>{l}</span><b className="num">{fmt(v)}</b></div>)}</div>}
    <div className="acts">
      <div className={onShare ? "two" : ""}>
        {onShare && <button className="btn gold" data-fs-share="" onClick={onShare}>Condividi</button>}
        <button className="btn" data-fs-go="classifiche" style={onShare ? null : { width: "100%" }} onClick={() => onPage("classifiche")}>Classifiche</button>
      </div>
      <p className="note">Dalla classifica finale della stagione {d.year}.</p>
    </div>
  </div>;
}

function Classifiche({ d, onBack, onPage }) {
  const [tab, setTab] = useState("piloti");
  const L = tab === "piloti" ? d.drivers : d.teams, H = [72, 100, 56];
  const pod = [1, 0, 2].map((i, k) => L[i] ? { ...L[i], h: H[k], m: MEDAL[i] } : null).filter(Boolean);
  return <div className="in">
    <div className="top"><button className="ib" aria-label="Indietro" onClick={onBack}>{BACK}</button><span className="crumb">Stagione {d.year} · finita</span></div>
    <h1>Classifiche finali</h1>
    <p className="lead">Dopo l'ultima gara della stagione.</p>
    <div className="seg" role="group" aria-label="Classifica da vedere">
      <button aria-pressed={tab === "piloti"} data-fs-tab="piloti" onClick={() => setTab("piloti")}>Piloti</button>
      <button aria-pressed={tab === "squadre"} data-fs-tab="squadre" onClick={() => setTab("squadre")}>Squadre</button>
    </div>
    <div className="pod" key={tab}>{pod.map(p => <div key={p.pos}><b>{tab === "piloti" ? p.short : p.name}</b><small className="num">{fmt(p.points)} pt</small>
      <div className="blk" style={{ height: p.h, background: p.color }}><span style={{ color: onColor(p.color) }}>{p.pos}</span><i style={{ background: p.m }} /></div></div>)}</div>
    <div className="rows" data-fs-rows={tab}>{L.slice(3).map(r => <div className="row" key={r.id}><span className="p">{r.pos}</span><i style={{ background: r.color }} /><span className="n"><b>{r.name}</b><span>{r.sub}</span></span><span className="pt num">{fmt(r.points)}</span></div>)}</div>
    {onPage && <div className="acts"><button className="btn" data-fs-go="stagione" onClick={() => onPage("stagione")}>La tua stagione</button></div>}
  </div>;
}

function Stagione({ d, onBack, onPage, onWrapped }) {
  const m = d.mine || {};
  const tiles = [
    m.fanta && ["FantaF1", `${m.fanta.pos}ª su ${m.fanta.of}`, m.fanta.league],
    m.preds && m.preds.made > 0 && ["Pronostici azzeccati", `${m.preds.hit}/${m.preds.made}`, `${Math.round(m.preds.hit / m.preds.made * 100)}% di precisione`],
    m.elo && ["ELO finale", fmt(m.elo.now), `${m.elo.delta >= 0 ? "+" : ""}${m.elo.delta} da inizio anno`],
    m.trophies && ["Trofei", `${m.trophies.n}/${m.trophies.tot}`, null],
  ].filter(Boolean);
  return <div className="in">
    <div className="top"><button className="ib" aria-label="Indietro" onClick={onBack}>{BACK}</button><span className="crumb">Solo per te</span></div>
    <h1>La tua stagione {d.year}</h1>
    <p className="lead">Com'è andata, da tifoso.</p>
    {m.fav && <div className={"card" + (m.fav.champ ? " gold" : "")} data-fs-fav="">
      <b className="t">{m.fav.champ ? `Il tuo pilota del cuore, ${m.fav.name}, è campione del mondo` : `Il tuo pilota del cuore: ${m.fav.name}`}</b>
      {m.fav.pos != null && <span className="s">{m.fav.pos}° nel Mondiale con {fmt(m.fav.points)} punti</span>}
    </div>}
    {tiles.length > 0 ? <div className="grid2">{tiles.map(([l, v, s]) => <div key={l} className="tile"><span>{l}</span><b className="num">{v}</b>{s && <em>{s}</em>}</div>)}</div>
      : <div className="card"><span className="s">Quest'anno niente Fanta, pronostici o trofei: dalla prossima stagione li trovi qui.</span></div>}
    <div className="acts">
      {onWrapped && <button className="btn red" onClick={onWrapped}>Guarda il tuo Wrapped {d.year}</button>}
      <button className="btn" data-fs-go="pausa" onClick={() => onPage("pausa")}>E adesso? La pausa invernale</button>
    </div>
  </div>;
}

function Pausa({ d, onBack, notifyOn, onNotify, onWrapped, onGarage }) {
  const n = d.next || {};
  return <div className="in">
    <div className="top"><button className="ib" aria-label="Indietro" onClick={onBack}>{BACK}</button><span className="crumb">Fino alla prossima stagione</span></div>
    <h1>Pausa invernale</h1>
    <p className="lead">Le date restano da confermare finché non esce il calendario.</p>
    <div className="wait">
      <div className={"lights" + (notifyOn ? " on" : "")} aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <div key={i}><span /><span /></div>)}</div>
      <p style={{ margin: 0, textAlign: "center", fontSize: 15 }}>{n.days != null ? <>Il semaforo si riaccende tra <b className="num" style={{ color: "#fff" }}>{n.days}</b> giorni</> : "Il semaforo si riaccende con i test della prossima stagione"}</p>
      {onNotify && <button className="bell" aria-pressed={!!notifyOn} data-fs-notify="" onClick={onNotify}>{notifyOn ? "Ti avvisiamo al primo semaforo" : "Avvisami quando si riparte"}</button>}
    </div>
    <h2>Prossimi appuntamenti</h2>
    <div className="line" style={{ cursor: "default" }}><b>Test invernali</b><em className="num">{n.tests || "da confermare"}</em></div>
    <div className="line" style={{ cursor: "default" }}><b>Si apre il FantaF1 {d.year + 1}</b><em className="num">{n.fanta || "da confermare"}</em></div>
    <h2>Intanto, in Sector 4</h2>
    {onWrapped && <button className="line" onClick={onWrapped}><b>Il tuo Wrapped {d.year}</b>{CHEV}</button>}
    {onGarage && <button className="line" onClick={onGarage}><b>Pit Stop Challenge e giochi del Garage</b>{CHEV}</button>}
  </div>;
}

// page: "campione" | "classifiche" | "stagione" | "pausa"
export default function FineStagione({ data, page: page0 = "campione", onClose, onShare, onWrapped, onGarage, notifyOn, onNotify }) {
  const [page, setPage] = useState(page0);
  const back = { campione: null, classifiche: page0 === "classifiche" ? null : "campione", stagione: "classifiche", pausa: "stagione" }[page];
  const goBack = () => (back ? setPage(back) : onClose && onClose());
  if (!data) return null;
  return <div className="fs4" data-fine-stagione={page} role="dialog" aria-modal="true" aria-label="Fine stagione">
    <style>{CSS}</style>
    {page === "campione" && data.champ && <Campione d={data} onClose={onClose} onPage={setPage} onShare={onShare} />}
    {(page === "classifiche" || (page === "campione" && !data.champ)) && <Classifiche d={data} onBack={goBack} onPage={setPage} />}
    {page === "stagione" && <Stagione d={data} onBack={goBack} onPage={setPage} onWrapped={onWrapped} />}
    {page === "pausa" && <Pausa d={data} onBack={goBack} notifyOn={notifyOn} onNotify={onNotify} onWrapped={onWrapped} onGarage={onGarage} />}
  </div>;
}
