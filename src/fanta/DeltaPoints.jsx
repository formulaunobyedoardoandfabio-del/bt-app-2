// 30/12 (Edoardo): "Classifica B&T", i punti guadagnati o persi in gara rispetto alla griglia (Delta Points), coi
// risultati veri della stagione (Jolpica). Calcoli in src/logic/delta-points.js. Sta in RACE → Mondiale come terza
// scelta accanto a Piloti e Costruttori, solo a stagione finita. theme: i colori dell'app (C).
import React, { useEffect, useMemo, useState } from "react";
import D from "../logic/delta-points";
import RS from "../logic/race-stats";
import RaceStats from "../services/race-stats";

const TIER_LABEL = [["all", "Tutti"], ["front_runner", "Front Runner"], ["midfield", "Midfield"], ["backmarker", "Backmarker"]];
const ROW_H = 30;

const posIt = v => (v == null ? "n.d." : "P" + String(v).replace(".", ","));

const fmt1 = n => n.toFixed(1).replace(".", ",");
const rangeK = (list, v) => { const a = list.map(x => x.total), lo = Math.min(...a), hi = Math.max(...a); return hi > lo ? (v - lo) / (hi - lo) : 1; };

// 30/12 (Edoardo): ogni classifica alternativa è una scheda sua sotto la Classifica B&T: nome, cosa misura, i primi 3
// con la barra, e "Vedi tutti" apre la lista completa lì sotto (niente schermate nuove). Solo dati calcolati dalle gare.
function AltCard({ id, kind, title, desc, rows, rowAttr, open, onToggle, empty = null }) {
  const shown = open ? rows : rows.slice(0, 3);
  return (
    <section className={"dp dp-alt " + kind} data-dp-alt={id} aria-labelledby={"dpAlt-" + id}>
      <h3 id={"dpAlt-" + id}>{title}</h3>
      <p className="dp-sub">{desc}</p>
      {!rows.length && empty && <p className="dp-sub dp-empty" data-dp-empty={id}>{empty}</p>}
      <ol className="dp-al" id={"dpAltList-" + id}>
        {shown.map((r, i) => (
          <li key={r.key} {...{ [rowAttr]: r.key }}>
            <span className="dp-p">{i + 1}</span>
            <span className="dp-an"><b>{r.name}</b><em>{r.sub}</em></span>
            <span className="dp-ab" aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0.04, r.k)})` }} /></span>
            <b className="dp-av">{r.v}</b>
          </li>
        ))}
      </ol>
      {rows.length > 3 && <button type="button" className="dp-more" data-dp-more={id} aria-expanded={open} aria-controls={"dpAltList-" + id} onClick={onToggle}>{open ? "Mostra solo i primi 3" : `Vedi tutti (${rows.length})`}</button>}
    </section>
  );
}

export default function DeltaPoints({ rounds, season, teamOf, tiers, nameOf, shortOf = nameOf, teamName = t => t, theme }) {
  const [full, setFull] = useState(false), [openAlt, setOpenAlt] = useState(null), [tier, setTier] = useState("all"), [withDnf, setWithDnf] = useState(true), [sel, setSel] = useState(null);
  const entries = useMemo(() => D.entriesFromRounds(rounds, { season, teamOf, tiers }), [rounds, season, teamOf, tiers]);
  const rows = useMemo(() => D.summarize(entries, { includeDnf: withDnf, tier }), [entries, withDnf, tier]);
  const done = useMemo(() => (rounds || []).filter(r => r && r.race && r.race.order && r.race.order.length).map(r => r.round), [rounds]);
  const [rs, setRs] = useState({});
  useEffect(() => (done.length ? RaceStats.loadSeason(season, done, setRs) : undefined), [season, done.join()]);   // eslint-disable-line react-hooks/exhaustive-deps
  const over = useMemo(() => RS.overtakeMasters(rs), [rs]), lastLap = useMemo(() => RS.lastLapHeroes(rs), [rs]), rain = useMemo(() => RS.rainMasters(rs), [rs]), tyres = useMemo(() => RS.tireWhisperers(rs), [rs]);
  const rsN = Object.keys(rs).length;
  const quali = useMemo(() => D.qualifying(rounds), [rounds]), giants = useMemo(() => D.giantKillers(rounds, teamOf || {}), [rounds, teamOf]), under = useMemo(() => D.underdog(entries), [entries]), cons = useMemo(() => D.consistency(entries), [entries]), pairs = useMemo(() => D.sandwich(entries), [entries]);
  const gMax = Math.max(0, ...giants.map(r => r.total)), uMin = Math.min(0, ...under.map(r => r.total)), uMax = Math.max(0, ...under.map(r => r.total));
  const cMax = Math.max(0, ...cons.map(r => r.spread)), pMax = Math.max(0, ...pairs.map(r => r.points));
  if (!entries.length) return null;
  const hasTiers = Object.keys(tiers || {}).length > 0;
  const max = Math.max(1, ...rows.map(r => Math.abs(r.total_delta_pts)));
  const short = !full && rows.length > 7;
  const vis = short ? [...rows.slice(0, 3).map((r, i) => [r, i]), null, ...rows.slice(-3).map((r, i) => [r, rows.length - 3 + i])] : rows.map((r, i) => [r, i]);
  const selIdx = vis.findIndex(x => x && x[0].driver === sel), cur = selIdx >= 0 ? vis[selIdx][0] : null;
  const name = id => nameOf(id) || id;
  return (
    <div className="dp-wrap" style={{ "--dp-card": theme.card, "--dp-border": theme.border, "--dp-text": theme.text, "--dp-muted": theme.muted, "--dp-faint": theme.dim, "--dp-chip": "rgba(255,255,255,.08)", "--dp-gold": theme.gold, "--dp-font": "inherit" }}>
      <style>{DP_CSS}</style>
      <section className="dp" data-delta-points="" aria-labelledby="dpTitle">
      <div className="dp-h"><h3 id="dpTitle">Classifica B&amp;T</h3><span>{season}</span></div>
      <p className="dp-sub">Punti guadagnati o persi in gara rispetto alla griglia di partenza, su {new Set(entries.map(e => e.round)).size} gare.</p>
      <div className="dp-f">
        {hasTiers && <div className="dp-chips" role="group" aria-label="Fascia della squadra">
          {TIER_LABEL.map(([id, l]) => <button key={id} type="button" data-dp-tier={id} aria-pressed={tier === id} onClick={() => { setTier(id); setSel(null); }}>{l}</button>)}
        </div>}
        <label className="dp-dnf"><input type="checkbox" data-dp-dnf="" checked={withDnf} onChange={e => { setWithDnf(e.target.checked); setSel(null); }} /> Conta i ritiri</label>
      </div>
      <div className="dp-chart" role="list" aria-label="Punti guadagnati o persi per pilota" style={{ height: vis.length * ROW_H }}>
        <span className="dp-zero" aria-hidden="true" />
        {vis.map((x, j) => {
          if (!x) return <div key="gap" className="dp-gap" aria-hidden="true">…</div>;
          const [r, i] = x, v = r.total_delta_pts, k = Math.abs(v) / max;
          return (
            <button key={r.driver} type="button" role="listitem" className="dp-row" data-dp-row={r.driver} data-dp-value={v} aria-label={`${name(r.driver)}: ${D.signed(v)} punti`}
              onMouseEnter={() => setSel(r.driver)} onMouseLeave={() => setSel(null)} onFocus={() => setSel(r.driver)} onBlur={() => setSel(null)} onClick={() => setSel(s => (s === r.driver ? null : r.driver))}>
              <span className="dp-p" aria-hidden="true">{i + 1}</span><span className="dp-n">{shortOf(r.driver) || r.driver}</span>
              <span className="dp-bars" aria-hidden="true"><i className={v >= 0 ? "pos" : "neg"} style={{ transform: `scaleX(${k})` }} /></span>
              <b className={"dp-v" + (v > 0 ? " pos" : v < 0 ? " neg" : "")}>{D.signed(v)}</b>
            </button>
          );
        })}
        {cur && (
          <div className="dp-tip" role="status" data-dp-tip={cur.driver} style={{ top: Math.min((selIdx + 1) * ROW_H, Math.max(0, vis.length * ROW_H - 112)) }}>
            <b>{name(cur.driver)} · {D.signed(cur.total_delta_pts)} pt</b>
            <span>Griglia media {posIt(cur.avg_grid_pos)} · arrivo medio {posIt(cur.avg_finish_pos)}</span>
            <span>{cur.races_count} {cur.races_count === 1 ? "gara" : "gare"} · {cur.dnf_count} {cur.dnf_count === 1 ? "ritiro" : "ritiri"}</span>
            <em>{D.tagOf(cur)}</em>
          </div>
        )}
      </div>
      {!rows.length && <p className="dp-sub">Nessun pilota con questi filtri.</p>}
      {rows.length > 7 && <button type="button" className="dp-more" data-dp-full="" aria-expanded={full} onClick={() => { setFull(f => !f); setSel(null); }}>{full ? "Mostra solo i primi e gli ultimi 3" : `Vedi classifica completa (${rows.length})`}</button>}
      <div className="dp-leg" aria-hidden="true"><span className="pos">Rimonte e passo gara</span><span className="neg">Forte al sabato, sfortuna o errori</span></div>
      <details className="dp-info" data-dp-info="">
        <summary>Perché chi parte davanti va spesso sotto lo zero</summary>
        <p>La scala dei punti non è lineare: chi parte 1° vale già 25 punti, quindi può guadagnare al massimo 0 e perdere fino a 25 con un ritiro. Chi parte 11° o più indietro parte da 0: può solo guadagnare. I primi della griglia hanno poco margine in positivo e tanto rischio in negativo.</p>
      </details>
      </section>
      {quali.length > 0 && <AltCard id="quali" kind="red" open={openAlt === "quali"} onToggle={() => setOpenAlt(o => (o === "quali" ? null : "quali"))}
        title="Classifica delle qualifiche" desc="Chi parte più avanti al sabato: posizione media in qualifica (almeno 3), con le pole e le volte in Q3."
        rows={quali.map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: r.poles + " pole" + " · " + r.q3 + " volte in Q3 · " + r.sessions + " qualifiche", k: 1 - (r.avg - 1) / 21, v: posIt(r.avg) }))} rowAttr="data-dp-quali-row" />}
      {rsN < done.length && done.length > 0 && <p className="dp-sub" data-dp-rs-progress="">Dati giro per giro: {rsN} gare su {done.length}. Le classifiche qui sotto si completano mentre arrivano.</p>}
      {over.length > 0 && <AltCard id="over" kind="teal" open={openAlt === "over"} onToggle={() => setOpenAlt(o => (o === "over" ? null : "over"))}
        title="Overtake Masters" desc="Posizioni recuperate in pista, giro per giro dalla griglia: +2 per ogni posizione guadagnata, -1 per ogni persa. Non contano i cambi dovuti ai pit stop (propri e degli altri) né ai ritiri. Sono calcolate dalle posizioni a fine giro, non sono sorpassi verificati uno per uno."
        rows={over.map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: r.races + " gare · record " + D.signed(r.best), k: rangeK(over, r.total), v: D.signed(r.total) }))} rowAttr="data-dp-over-row" />}
      {lastLap.length > 0 && <AltCard id="last" kind="gold" open={openAlt === "last"} onToggle={() => setOpenAlt(o => (o === "last" ? null : "last"))}
        title="Last Lap Heroes" desc="L'ultimo giro: +5 per ogni posizione guadagnata, -2 per ogni posizione persa, tra la fine del penultimo giro e il traguardo. Le gare interrotte non contano, i pit stop e i ritiri degli altri nemmeno."
        rows={lastLap.map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: r.races + " gare finite", k: rangeK(lastLap, r.total), v: D.signed(r.total) }))} rowAttr="data-dp-last-row" />}
      {giants.length > 0 && <AltCard id="giants" kind="gold" open={openAlt === "giants"} onToggle={() => setOpenAlt(o => (o === "giants" ? null : "giants"))}
        title="Giant Killers" desc="Per ogni avversario battuto al traguardo che guida una macchina più in alto nel mondiale costruttori prima della gara: +2 per ogni posizione di differenza, al massimo +8. I compagni di squadra non contano, la 1ª gara si salta."
        rows={giants.map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: "record in una gara " + r.best + " pt · " + r.races + " gare", k: gMax > 0 ? r.total / gMax : 0, v: r.total + " pt" }))} rowAttr="data-dp-giant-row" />}
      {under.length > 0 && <AltCard id="under" kind="red" open={openAlt === "under"} onToggle={() => setOpenAlt(o => (o === "under" ? null : "under"))}
        title="Underdog" desc="Gara per gara: griglia media dei due piloti della scuderia meno la posizione d'arrivo. Positivo se arriva meglio di quanto prometteva la macchina. Chi si ritira non conta in quella gara, chi parte dalla pit lane è ultimo in griglia."
        rows={under.map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: r.races + " gare valide", k: uMax > uMin ? (r.total - uMin) / (uMax - uMin) : 0, v: (r.total > 0 ? "+" : "") + fmt1(r.total) }))} rowAttr="data-dp-under-row" />}
      {rsN > 0 && <AltCard id="rain" kind="blue" open={openAlt === "rain"} onToggle={() => setOpenAlt(o => (o === "rain" ? null : "rain"))}
        title="Rain Masters" desc="Solo le gare bagnate: più di metà dei piloti ha usato gomme intermedie o da bagnato per almeno un quarto dei giri. Punti 25-18-15-12-10-8-6-4-2-1 secondo l'ordine d'arrivo ufficiale."
        empty={rsN >= done.length ? "Nessuna gara bagnata in questa stagione: classifica non disponibile." : "Nessuna gara bagnata tra quelle arrivate finora."}
        rows={rain.rows.filter(r => r.total > 0).map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: r.races + (r.races === 1 ? " gara bagnata" : " gare bagnate"), k: rangeK(rain.rows, r.total), v: r.total + " pt" }))} rowAttr="data-dp-rain-row" />}
      {tyres.length > 0 && <AltCard id="tyre" kind="red" open={openAlt === "tyre"} onToggle={() => setOpenAlt(o => (o === "tyre" ? null : "tyre"))}
        title="Tire Whisperers" desc="Quanto calano i tempi negli stint su asciutto di almeno 8 giri: media degli ultimi 3 giri validi contro i primi 3. Esclusi giro di uscita e di rientro, Safety Car, VSC, bandiera rossa e giri oltre il 105% della mediana. Il calo della benzina non è corretto: sotto zero vuol dire più veloce a fine stint."
        rows={tyres.map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: r.stints + " stint", k: rangeK(tyres.map(x => ({ total: -x.deg })), -r.deg), v: (r.deg > 0 ? "+" : "") + fmt1(r.deg) + "%" }))} rowAttr="data-dp-tyre-row" />}
      {cons.length > 0 && <AltCard id="cons" kind="gold" open={openAlt === "cons"} onToggle={() => setOpenAlt(o => (o === "cons" ? null : "cons"))}
        title="Classifica della costanza" desc="Chi arriva sempre più o meno nello stesso posto. Scarto medio dei piazzamenti nelle gare finite (almeno 3): più è basso, più è costante."
        rows={cons.map(r => ({ key: r.driver, name: shortOf(r.driver) || r.driver, sub: "media " + posIt(r.avg) + " · " + r.races + " gare", k: cMax > 0 ? 1 - (r.spread / cMax) * 0.85 : 1, v: "±" + fmt1(r.spread) }))} rowAttr="data-dp-cons-row" />}
      {pairs.length > 0 && <AltCard id="pairs" kind="teal" open={openAlt === "pairs"} onToggle={() => setOpenAlt(o => (o === "pairs" ? null : "pairs"))}
        title="Classifica sandwich" desc="Il contrario delle coppie perfette: in ogni gara si sommano i punti dei piloti arrivati in mezzo ai due compagni di squadra. Un ritiro conta come arrivato ultimo. Più punti, più i due compagni sono lontani."
        rows={pairs.map(r => ({ key: r.team, name: teamName(r.team) || r.team, sub: "record in una gara " + r.best + " pt · " + r.races + " gare", k: pMax > 0 ? r.points / pMax : 0, v: r.points + " pt" }))} rowAttr="data-dp-sand-row" />}
    </div>
  );
}

const DP_CSS = `
.dp-list{margin:8px 0 0;padding-left:20px;display:grid;gap:4px;font-size:12.5px}
.dp-list li span{font-weight:700}
.dp-list li b{margin-left:8px;font-variant-numeric:tabular-nums}
.dp-list li em{margin-left:8px;color:var(--dp-muted);font-style:normal;font-size:11.5px}
.dp-wrap{display:grid;gap:12px}
.dp .dp-gap{height:${ROW_H}px;display:flex;align-items:center;padding-left:4px;font-weight:900;color:var(--dp-muted)}
.dp .dp-p{font-family:var(--dp-font);font-size:11px;font-weight:800;color:var(--dp-muted);font-variant-numeric:tabular-nums}
.dp-alt{position:relative;overflow:hidden}
.dp-alt::before{content:"";position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:0 3px 3px 0;background:var(--dp-acc)}
.dp-alt.gold{--dp-acc:var(--dp-gold)}
.dp-alt.teal{--dp-acc:#22D3B5}
.dp-alt.red{--dp-acc:#FF3B30}
.dp-alt.blue{--dp-acc:#4DA3FF}
.dp .dp-empty{margin:4px 0 0;color:var(--dp-text);font-weight:700}
.dp-alt h3{margin:0 0 8px;font-size:15px;font-weight:900;font-style:italic;text-transform:uppercase;color:var(--dp-text)}
.dp-al{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.dp-al li{display:grid;grid-template-columns:20px minmax(0,1fr) 30% 58px;align-items:center;gap:8px;min-height:36px}
.dp-an{display:flex;flex-direction:column;min-width:0}
.dp-an b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-family:var(--dp-font);font-size:12.5px;font-weight:700;color:var(--dp-text)}
.dp-an em{font-style:normal;font-family:var(--dp-font);font-size:11px;color:var(--dp-muted)}
.dp-ab{position:relative;height:8px;border-radius:99px;background:var(--dp-chip);overflow:hidden}
.dp-ab i{position:absolute;inset:0;border-radius:99px;background:var(--dp-acc);transform-origin:left center;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.dp-av{text-align:right;font-family:var(--dp-font);font-size:13px;font-weight:900;font-variant-numeric:tabular-nums;color:var(--dp-text)}
.dp-more{margin-top:10px;width:100%;min-height:40px;border:1px solid var(--dp-border);border-radius:12px;background:transparent;font-family:var(--dp-font);font-size:12.5px;font-weight:800;color:var(--dp-text);cursor:pointer}
.dp-more:focus-visible{outline:2px solid var(--dp-text);outline-offset:2px}
@media (prefers-reduced-motion: reduce){.dp-ab i,.dp .dp-bars i{transition:none}}
.dp{padding:14px;border-radius:18px;background:var(--dp-card);border:1px solid var(--dp-border)}
.dp .dp-h{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px}
.dp .dp-h h3{margin:0;font-size:16px;font-weight:900;font-style:italic;text-transform:uppercase;color:var(--dp-text)}
.dp .dp-h span{font-size:12px;font-weight:700;color:var(--dp-muted)}
.dp .dp-sub{margin:-4px 0 10px;font-family:var(--dp-font);font-size:12px;line-height:1.45;color:var(--dp-muted)}
.dp .dp-f{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.dp .dp-chips{display:flex;flex-wrap:wrap;gap:6px}
.dp .dp-chips button{border:1px solid var(--dp-border);background:transparent;border-radius:99px;padding:0 11px;min-height:32px;font-family:var(--dp-font);font-size:12px;font-weight:700;color:var(--dp-muted)}
.dp .dp-chips button[aria-pressed=true]{background:var(--dp-chip);color:var(--dp-text);border-color:var(--dp-faint)}
.dp .dp-dnf{display:flex;align-items:center;gap:6px;min-height:32px;font-family:var(--dp-font);font-size:12px;font-weight:700;color:var(--dp-muted)}
.dp .dp-dnf input{width:18px;height:18px;accent-color:#22D3B5}
.dp .dp-chart{position:relative}
.dp .dp-zero{position:absolute;top:0;bottom:0;left:calc(132px + (100% - 132px - 44px) / 2);width:1px;background:var(--dp-faint)}
.dp .dp-row{display:grid;grid-template-columns:20px 112px 1fr 44px;align-items:center;width:100%;height:${ROW_H}px;padding:0;border:0;background:transparent;text-align:left;cursor:pointer}
.dp .dp-row:focus-visible{outline:2px solid var(--dp-text);outline-offset:-2px;border-radius:6px}
.dp .dp-n{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-family:var(--dp-font);font-size:12px;font-weight:700;color:var(--dp-text);padding-right:6px}
.dp .dp-bars{position:relative;height:14px}
.dp .dp-bars i{position:absolute;top:0;bottom:0;width:50%;border-radius:3px;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.dp .dp-bars i.pos{left:50%;transform-origin:left center;background:#22D3B5}
.dp .dp-bars i.neg{right:50%;transform-origin:right center;background:#FF6B5E}
.dp .dp-v{text-align:right;font-family:var(--dp-font);font-size:13px;font-weight:900;font-variant-numeric:tabular-nums;color:var(--dp-text)}
.dp .dp-v.pos{color:#22D3B5}
.dp .dp-v.neg{color:#FF8A80}
.dp .dp-tip{position:absolute;left:132px;right:44px;z-index:2;display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:10px;background:var(--dp-chip);border:1px solid var(--dp-border);box-shadow:0 6px 18px rgba(0,0,0,.45);font-family:var(--dp-font);font-size:12px;color:var(--dp-muted);pointer-events:none}
.dp .dp-tip b{color:var(--dp-text);font-size:13px}
.dp .dp-tip em{font-style:normal;font-weight:700;color:var(--dp-gold)}
.dp .dp-leg{display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;font-family:var(--dp-font);font-size:11px;color:var(--dp-muted)}
.dp .dp-leg span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.dp .dp-leg .pos::before{background:#22D3B5}
.dp .dp-leg .neg::before{background:#FF6B5E}
.dp .dp-info{margin-top:10px;border-top:1px solid var(--dp-border);padding-top:8px;font-family:var(--dp-font);font-size:12px;color:var(--dp-muted)}
.dp .dp-info summary{cursor:pointer;min-height:32px;display:flex;align-items:center;font-weight:700;color:var(--dp-text)}
.dp .dp-info p{margin:4px 0 0;line-height:1.5}
@media (prefers-reduced-motion: reduce){.dp .dp-bars i{transition:none}}
`;
