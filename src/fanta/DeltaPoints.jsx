// 30/12 (Edoardo): "Classifica B&T", i punti guadagnati o persi in gara rispetto alla griglia (Delta Points), coi
// risultati veri della stagione (Jolpica). Calcoli in src/logic/delta-points.js. Sta in RACE → Mondiale come terza
// scelta accanto a Piloti e Costruttori, solo a stagione finita. theme: i colori dell'app (C).
import React, { useMemo, useState } from "react";
import D from "../logic/delta-points";

const TIER_LABEL = [["all", "Tutti"], ["front_runner", "Front Runner"], ["midfield", "Midfield"], ["backmarker", "Backmarker"]];
const ROW_H = 30;

const posIt = v => (v == null ? "n.d." : "P" + String(v).replace(".", ","));

const fmt1 = n => n.toFixed(1).replace(".", ",");

export default function DeltaPoints({ rounds, season, teamOf, tiers, nameOf, shortOf = nameOf, teamName = t => t, theme }) {
  const [tier, setTier] = useState("all"), [withDnf, setWithDnf] = useState(true), [sel, setSel] = useState(null);
  const entries = useMemo(() => D.entriesFromRounds(rounds, { season, teamOf, tiers }), [rounds, season, teamOf, tiers]);
  const rows = useMemo(() => D.summarize(entries, { includeDnf: withDnf, tier }), [entries, withDnf, tier]);
  const cons = useMemo(() => D.consistency(entries), [entries]), pairs = useMemo(() => D.partnership(entries), [entries]);
  if (!entries.length) return null;
  const hasTiers = Object.keys(tiers || {}).length > 0;
  const max = Math.max(1, ...rows.map(r => Math.abs(r.total_delta_pts)));
  const selIdx = rows.findIndex(r => r.driver === sel), cur = selIdx >= 0 ? rows[selIdx] : null;
  const name = id => nameOf(id) || id;
  return (
    <section className="dp" data-delta-points="" aria-labelledby="dpTitle" style={{ "--dp-card": theme.card, "--dp-border": theme.border, "--dp-text": theme.text, "--dp-muted": theme.muted, "--dp-faint": theme.dim, "--dp-chip": "rgba(255,255,255,.08)", "--dp-gold": theme.gold, "--dp-font": "inherit" }}>
      <style>{DP_CSS}</style>
      <div className="dp-h"><h3 id="dpTitle">Classifica B&amp;T</h3><span>{season}</span></div>
      <p className="dp-sub">Punti guadagnati o persi in gara rispetto alla griglia di partenza, su {new Set(entries.map(e => e.round)).size} gare.</p>
      <div className="dp-f">
        {hasTiers && <div className="dp-chips" role="group" aria-label="Fascia della squadra">
          {TIER_LABEL.map(([id, l]) => <button key={id} type="button" data-dp-tier={id} aria-pressed={tier === id} onClick={() => { setTier(id); setSel(null); }}>{l}</button>)}
        </div>}
        <label className="dp-dnf"><input type="checkbox" data-dp-dnf="" checked={withDnf} onChange={e => { setWithDnf(e.target.checked); setSel(null); }} /> Conta i ritiri</label>
      </div>
      <div className="dp-chart" role="list" aria-label="Punti guadagnati o persi per pilota" style={{ height: rows.length * ROW_H }}>
        <span className="dp-zero" aria-hidden="true" />
        {rows.map(r => {
          const v = r.total_delta_pts, k = Math.abs(v) / max;
          return (
            <button key={r.driver} type="button" role="listitem" className="dp-row" data-dp-row={r.driver} data-dp-value={v} aria-label={`${name(r.driver)}: ${D.signed(v)} punti`}
              onMouseEnter={() => setSel(r.driver)} onMouseLeave={() => setSel(null)} onFocus={() => setSel(r.driver)} onBlur={() => setSel(null)} onClick={() => setSel(s => (s === r.driver ? null : r.driver))}>
              <span className="dp-n">{shortOf(r.driver) || r.driver}</span>
              <span className="dp-bars" aria-hidden="true"><i className={v >= 0 ? "pos" : "neg"} style={{ transform: `scaleX(${k})` }} /></span>
              <b className={"dp-v" + (v > 0 ? " pos" : v < 0 ? " neg" : "")}>{D.signed(v)}</b>
            </button>
          );
        })}
        {cur && (
          <div className="dp-tip" role="status" data-dp-tip={cur.driver} style={{ top: Math.min((selIdx + 1) * ROW_H, Math.max(0, rows.length * ROW_H - 112)) }}>
            <b>{name(cur.driver)} · {D.signed(cur.total_delta_pts)} pt</b>
            <span>Griglia media {posIt(cur.avg_grid_pos)} · arrivo medio {posIt(cur.avg_finish_pos)}</span>
            <span>{cur.races_count} {cur.races_count === 1 ? "gara" : "gare"} · {cur.dnf_count} {cur.dnf_count === 1 ? "ritiro" : "ritiri"}</span>
            <em>{D.tagOf(cur)}</em>
          </div>
        )}
      </div>
      {!rows.length && <p className="dp-sub">Nessun pilota con questi filtri.</p>}
      <div className="dp-leg" aria-hidden="true"><span className="pos">Rimonte e passo gara</span><span className="neg">Forte al sabato, sfortuna o errori</span></div>
      {cons.length > 0 && <details className="dp-info" data-dp-cons="">
        <summary>Classifica della costanza</summary>
        <p>Chi arriva sempre più o meno nello stesso posto. Scarto medio dei piazzamenti nelle gare finite (almeno 3): più è basso, più è costante.</p>
        <ol className="dp-list">{cons.map(r => <li key={r.driver} data-dp-cons-row={r.driver}><span>{shortOf(r.driver) || r.driver}</span><b>±{fmt1(r.spread)}</b><em>media {posIt(r.avg)} · {r.races} gare</em></li>)}</ol>
      </details>}
      {pairs.length > 0 && <details className="dp-info" data-dp-pairs="">
        <summary>Coppie perfette</summary>
        <p>Le scuderie per punti veri dei due piloti sommati. Lo scarto dice quanto sono vicini i loro arrivi medi: più è basso, più la coppia è alla pari.</p>
        <ol className="dp-list">{pairs.map(r => <li key={r.team} data-dp-pair-row={r.team}><span>{teamName(r.team) || r.team}</span><b>{r.points} pt</b><em>{r.gap == null ? "un solo pilota con gare finite" : "scarto " + fmt1(r.gap) + " posizioni"}</em></li>)}</ol>
      </details>}
      <details className="dp-info" data-dp-info="">
        <summary>Perché chi parte davanti va spesso sotto lo zero</summary>
        <p>La scala dei punti non è lineare: chi parte 1° vale già 25 punti, quindi può guadagnare al massimo 0 e perdere fino a 25 con un ritiro. Chi parte 11° o più indietro parte da 0: può solo guadagnare. I primi della griglia hanno poco margine in positivo e tanto rischio in negativo.</p>
      </details>
    </section>
  );
}

const DP_CSS = `
.dp-list{margin:8px 0 0;padding-left:20px;display:grid;gap:4px;font-size:12.5px}
.dp-list li span{font-weight:700}
.dp-list li b{margin-left:8px;font-variant-numeric:tabular-nums}
.dp-list li em{margin-left:8px;color:var(--dp-muted);font-style:normal;font-size:11.5px}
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
.dp .dp-zero{position:absolute;top:0;bottom:0;left:calc(84px + (100% - 84px - 44px) / 2);width:1px;background:var(--dp-faint)}
.dp .dp-row{display:grid;grid-template-columns:84px 1fr 44px;align-items:center;width:100%;height:${ROW_H}px;padding:0;border:0;background:transparent;text-align:left;cursor:pointer}
.dp .dp-row:focus-visible{outline:2px solid var(--dp-text);outline-offset:-2px;border-radius:6px}
.dp .dp-n{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-family:var(--dp-font);font-size:12px;font-weight:700;color:var(--dp-text);padding-right:6px}
.dp .dp-bars{position:relative;height:14px}
.dp .dp-bars i{position:absolute;top:0;bottom:0;width:50%;border-radius:3px;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.dp .dp-bars i.pos{left:50%;transform-origin:left center;background:#22D3B5}
.dp .dp-bars i.neg{right:50%;transform-origin:right center;background:#FF6B5E}
.dp .dp-v{text-align:right;font-family:var(--dp-font);font-size:13px;font-weight:900;font-variant-numeric:tabular-nums;color:var(--dp-text)}
.dp .dp-v.pos{color:#22D3B5}
.dp .dp-v.neg{color:#FF8A80}
.dp .dp-tip{position:absolute;left:84px;right:44px;z-index:2;display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:10px;background:var(--dp-chip);border:1px solid var(--dp-border);box-shadow:0 6px 18px rgba(0,0,0,.45);font-family:var(--dp-font);font-size:12px;color:var(--dp-muted);pointer-events:none}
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
