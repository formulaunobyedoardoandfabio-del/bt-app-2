// Schermata Profilo (casco, trofei, impostazioni dell'account): spostata da App.jsx il 30/11 per alleggerire l'avvio.
// Si carica con React.lazy (pezzo "profilo"), e App.jsx la scarica da sola poco dopo l'avvio, così il tab si apre subito.
// Quello che usa da App.jsx arriva dagli export in fondo ad App.jsx.
import { SECRET_HOW, SECRET_NAME, TROPHIES, medalOf } from "../logic/trophies";
import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MESSAGES as ACCOUNT_MSG, MIN_AGE, messageOf } from "../services/account";
import { cleanHelmet } from "../logic/helmet";
import TrofeiPage from "./TrofeiPage";
import Colors from "../logic/colors";
import Lang from "../logic/lang";
import { fx } from "../services/fx";
import { ChangelogCard } from "../ui/effetti";
import { PaperBall, PaperCrumple, BinGlyph, UndoGlyph, reducedMotion } from "../ui/cestino";
import { ABOUT_INIT, BIRTH_YEARS, C, CHANGELOG, F1_DISCLAIMER, FOLLOW_STEPS, F_BODY, F_HEAD, FanTypePicker, Headshot, HelmetArt, Icon, MEDAL_INFO, Medal, OdometerYears, PRIVACY_URL, PW_SHOWN, PwEye, SOCIAL_NAME, TeamBadge, Toggle, alpha, driverById, fanLabel, fmtBirth, fmtK, fmtSec, followOf, madeTag, memoFmt, nowMs, openUrl, teamById, trialDaysLeft, useBack, yearsLabel } from "../App";

const fmtDay = ms => memoFmt("it-IT", { day: "numeric", month: "long", year: "numeric" }).format(new Date(ms));
const yearsOf = a => (a && Number.isInteger(a.years) ? a.years : a && a.follow != null ? [0, 2, 5, 8, 12][a.follow] ?? 1 : ABOUT_INIT.years);
const DEFAULT_BIRTH = 2000;

// Anno di nascita (G17): un manettino rotante, come quelli del volante. Ogni anno è uno scatto (tic e vibrazione); si
// gira trascinando (in su o a destra = anno dopo, 14 px a scatto), con le frecce della tastiera o con i tasti accanto.
// role="slider"; senza anno: "Non indicato" (il primo scatto porta al DEFAULT_BIRTH).
const KNOB_DEG = 15;
function BirthKnob({ id, value, onChange, min = 1935, max }) {
  const set = y => { const v = y == null ? null : Math.max(min, Math.min(max, y)); if (v !== value) { onChange(v); if (v != null) { fx.play("tick"); fx.buzz("select"); } } };
  const step = k => set(value == null ? Math.min(max, DEFAULT_BIRTH) : value + k);
  const drag = useRef(null);
  const down = e => { drag.current = { x: e.clientX, y: e.clientY, v: value == null ? Math.min(max, DEFAULT_BIRTH) : value, moved: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} };
  const move = e => {
    const d = drag.current; if (!d) return;
    const n = Math.round(((e.clientX - d.x) - (e.clientY - d.y)) / 14);
    if (n !== 0 || d.moved) { d.moved = true; set(d.v + n); }
  };
  const up = () => { drag.current = null; };
  const key = e => {
    const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (k) { e.preventDefault(); step(k); }
    else if (e.key === "Home") { e.preventDefault(); set(min); } else if (e.key === "End") { e.preventDefault(); set(max); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); set(null); }
  };
  const rot = value == null ? -30 : (value - min) * KNOB_DEG;
  const small = { width: 30, height: 30, borderRadius: 9, background: "rgba(255,255,255,.07)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 900, fontSize: 15, color: C.text, flexShrink: 0 };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div id={id} data-knob="" data-swipe-own="" role="slider" tabIndex={0} aria-label="Anno di nascita" aria-valuemin={min} aria-valuemax={max} aria-valuenow={value == null ? undefined : value} aria-valuetext={value == null ? "Non indicato" : String(value)}
        onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{ position: "relative", width: 70, height: 70, flexShrink: 0, borderRadius: "50%", touchAction: "none", cursor: "grab", userSelect: "none", outlineOffset: 3 }}>
        <svg viewBox="0 0 70 70" width="70" height="70" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 24 }, (_, i) => <line key={i} x1="35" y1="2" x2="35" y2={i % 6 ? 6 : 8} stroke={i % 6 ? "rgba(255,255,255,.25)" : "rgba(255,255,255,.55)"} strokeWidth="1.4" transform={`rotate(${i * 15} 35 35)`} />)}
        </svg>
        <span data-knob-dial="" className="knob-dial" style={{ position: "absolute", inset: 10, borderRadius: "50%", background: "radial-gradient(circle at 40% 35%, #3A3A44, #15151A 70%)", boxShadow: "0 4px 10px rgba(0,0,0,.7), inset 0 0 0 2px #2C2C34", transform: `rotate(${rot}deg)` }}>
          {Array.from({ length: 12 }, (_, i) => <span key={i} style={{ position: "absolute", left: "50%", top: 1, width: 2, height: 6, marginLeft: -1, borderRadius: 1, background: "rgba(255,255,255,.12)", transformOrigin: "1px 24px", transform: `rotate(${i * 30}deg)` }} />)}
          <span style={{ position: "absolute", left: "50%", top: 5, width: 4, height: 14, marginLeft: -2, borderRadius: 2, background: C.accentInk }} />
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: value == null ? 15 : 24, color: value == null ? C.muted : C.text }}>{value == null ? "Non indicato" : value}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
          <button type="button" className="press" aria-label="Anno prima" onClick={() => step(-1)} style={small}>−</button>
          <button type="button" className="press" aria-label="Anno dopo" onClick={() => step(1)} style={small}>+</button>
          {value != null && <button type="button" className="press" onClick={() => set(null)} style={{ fontFamily: F_BODY, fontWeight: 600, fontSize: 11.5, color: C.dim, textDecoration: "underline", marginLeft: 4 }}>Non indicare</button>}
        </div>
      </div>
    </div>
  );
}

// Scheda "Su di te" del profilo: anno di nascita (manettino), da quanti anni segui la F1 (contachilometri), tipo di tifoso.
function AboutCard({ about, onSave, startEdit = false, onDone = null }) {
  const a = about || ABOUT_INIT;
  const [edit, setEditRaw] = useState(startEdit);
  const setEdit = v => { setEditRaw(v); if (!v && onDone) onDone(); };
  useBack(edit, () => setEdit(false));
  const [draft, setDraft] = useState(() => (startEdit ? { ...a, years: yearsOf(a) } : a));
  const row = (key, label, value, first) => (
    <div key={key} data-about-row={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 16px", borderTop: first ? "none" : `1px solid ${C.divider}` }}>
      <span style={{ fontFamily: F_BODY, fontSize: 13.5, color: C.dim, whiteSpace: "nowrap" }}>{label}</span>
      <span style={{ fontFamily: F_BODY, fontWeight: 600, fontSize: 14.5, color: C.text, textAlign: "right" }}>{value}</span>
    </div>
  );
  const small = { fontFamily: F_BODY, fontWeight: 600, fontSize: 12, color: C.muted };
  return (
    <div data-about="" style={{ margin: "0 20px 22px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, padding: "0 2px" }}>
        <span style={{ fontFamily: F_BODY, fontWeight: 600, fontSize: 15, color: C.muted }}>Su di te</span>
        <div style={{ flex: 1 }} />
        {!edit && <button className="press" aria-label="Modifica Su di te" onClick={() => { setDraft({ ...a, years: yearsOf(a) }); setEdit(true); }} style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: F_HEAD, fontWeight: 800, fontSize: 14, color: C.gold }}><Icon name="edit" size={14} color={C.gold} sw={2.2} />Modifica</button>}
      </div>
      <div style={{ borderRadius: 18, background: C.card, border: `1px solid ${C.border}`, overflow: "hidden" }}>
        {edit ? (
          <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <div style={{ ...small, marginBottom: 8 }}>Anno di nascita</div>
              <BirthKnob id="aboutBirth" value={draft.birth || null} min={BIRTH_YEARS[BIRTH_YEARS.length - 1]} max={new Date(nowMs()).getFullYear() - MIN_AGE} onChange={v => setDraft(d => ({ ...d, birth: v }))} />
            </div>
            <OdometerYears id="aboutFollow" value={draft.years} onChange={v => setDraft(d => ({ ...d, years: v }))} />
            <div>
              <div style={{ ...small, marginBottom: 8 }}>Che tifoso sei?</div>
              <FanTypePicker value={draft.fan} onChange={v => setDraft(d => ({ ...d, fan: v }))} />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="press" onClick={() => setEdit(false)} style={{ flex: 1, padding: "12px 0", borderRadius: 12, background: "rgba(255,255,255,.06)", border: `1px solid ${C.border}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: C.muted }}>Annulla</button>
              <button className="press" onClick={() => { onSave && onSave({ birth: draft.birth || null, ...(a.birthDate ? { birthDate: Number(String(a.birthDate).slice(0, 4)) === draft.birth ? a.birthDate : null } : {}), follow: followOf(draft.years), fan: draft.fan, years: draft.years }); setEdit(false); }} style={{ flex: 1, padding: "12px 0", borderRadius: 12, background: C.accent, fontFamily: F_HEAD, fontWeight: 800, fontSize: 13, color: "#fff" }}>Salva</button>
            </div>
          </div>
        ) : (
          <>
            {row("birth", a.birthDate ? "Data di nascita" : "Anno di nascita", a.birthDate ? fmtBirth(a.birthDate) : a.birth || "Non indicato", true)}
            {row("follow", "Segue F1", Number.isInteger(a.years) ? yearsLabel(a.years) : FOLLOW_STEPS[a.follow] || "Non indicato")}
            {row("fan", "Tipo fan", fanLabel(a.fan))}
          </>
        )}
      </div>
    </div>
  );
}
// Bacheca nel Profilo: il casco, la medaglia, "N di 15 trofei" e la prossima medaglia; aperta, i trofei vinti con la
// data (i più recenti prima) e quelli da vincere con cosa serve e, dove si conta, quanto manca.
// 7/11 sera: i trofei per la pagina "I miei trofei" (src/profilo/TrofeiPage.jsx): nome (o "Trofeo segreto"), come si
// vince, data in cui si è vinto e, dove si conta, quanto manca (testo e barra).
function trophyItems(defs, trophies = {}, progress = {}) {
  return defs.map(t => {
    const won = !!trophies[t.id], hidden = !!t.secret && !won, p = progress[t.id] || {};
    let extra = null, ratio = null;
    if (!won && !hidden && p.value != null) {
      if (t.id === "pitcrew" || t.id === "pitperfetto") { extra = `Record ${fmtSec(p.value)} s`; ratio = p.value > 0 ? Math.min(1, t.goal / p.value) : null; }
      else if (t.goal > 1) { extra = `${Math.min(p.value, t.goal)} di ${t.goal}`; ratio = Math.min(p.value, t.goal) / t.goal; }
    }
    return { id: t.id, name: hidden ? SECRET_NAME : t.name, how: hidden ? SECRET_HOW : t.how, won, at: trophies[t.id] || null, hidden, extra, ratio };
  });
}
function TrophyCase({ trophies = {}, helmet = null, defs = TROPHIES, onOpen }) {
  const won = defs.filter(t => trophies[t.id]);
  const n = won.length, medal = medalOf(n);
  const nextAt = n < 1 ? 1 : n < 5 ? 5 : n < 10 ? 10 : null;
  return (
    <>
      <div style={{ padding: "0 24px 10px" }}><span style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 11, color: C.dim, letterSpacing: 1 }}>I MIEI TROFEI</span></div>
      <div data-trophies="" style={{ margin: "0 20px 22px", borderRadius: 18, background: C.card, border: `1px solid ${C.border}`, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: 14 }}>
          <div style={{ position: "relative", width: 58, height: 58, borderRadius: "50%", background: "#111114", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <HelmetArt spec={helmet} size={46} />
            {medal && <span style={{ position: "absolute", right: -5, bottom: -5, display: "flex" }}><Medal medal={medal} size={26} /></span>}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 16, color: C.text }}>{n} di {defs.length} trofei</div>
            <div style={{ fontFamily: F_BODY, fontWeight: 600, fontSize: 12, color: medal ? C.gold : C.muted, marginTop: 2 }}>{medal ? MEDAL_INFO[medal].label : "Nessuna medaglia per ora"}</div>
            <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,.07)", marginTop: 8, overflow: "hidden" }}>
              <div style={{ width: `${(n / defs.length) * 100}%`, height: "100%", borderRadius: 2, background: C.gold }} />
            </div>
            <div style={{ fontFamily: F_BODY, fontSize: 11, color: C.dim, marginTop: 5 }}>{nextAt ? `${MEDAL_INFO[medalOf(nextAt)].label} a ${nextAt} ${nextAt === 1 ? "trofeo" : "trofei"}` : "Hai la medaglia più alta"}</div>
          </div>
        </div>
        {/* 7/11: il bottone apre la pagina "I miei trofei" (prima la bacheca si apriva qui sotto). */}
        <button className="press" data-trophies-open="" onClick={onOpen} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", minHeight: 44, borderTop: `1px solid ${C.divider}`, fontFamily: F_HEAD, fontWeight: 800, fontSize: 12.5, color: C.text }}>
          Apri la bacheca
          <Icon name="chevron" size={13} color={C.muted} />
        </button>
      </div>
    </>
  );
}

// 22/11 (Edoardo: "scroll fade" di animate-ui nel Profilo): i bordi sopra e sotto sfumano solo quando da quella parte
// c'è altro da vedere, e le righe [data-sf] vicino al bordo si rimpiccioliscono un poco e sbiadiscono. Solo transform e
// opacity (il blur della versione originale no: regola delle animazioni); con "Rimuovi animazioni" resta la sfumatura.
function ScrollFadeCol({ size = 40, shrink = 0.03, children, style = null, ...rest }) {
  const ref = useRef(null);
  const kick = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    let raf = 0;
    const run = () => {
      raf = 0;
      const top = el.scrollTop, max = Math.max(0, el.scrollHeight - el.clientHeight);
      const a = Math.min(1, top / size), b = Math.min(1, (max - top) / size);
      const m = `linear-gradient(to bottom, rgba(0,0,0,${(1 - a).toFixed(3)}) 0px, #000 ${size}px, #000 calc(100% - ${size}px), rgba(0,0,0,${(1 - b).toFixed(3)}) 100%)`;
      el.style.webkitMaskImage = m;
      el.style.maskImage = m;
      if (still) return;
      const r = el.getBoundingClientRect();
      el.querySelectorAll("[data-sf]").forEach(it => {
        const q = it.getBoundingClientRect();
        const up = q.top - r.top < size ? Math.min(1, 1 - (q.top - r.top) / size) * a : 0;
        const down = r.bottom - q.bottom < size ? Math.min(1, 1 - (r.bottom - q.bottom) / size) * b : 0;
        const t = Math.max(0, Math.min(1, Math.max(up, down)));
        it.style.transform = t > 0.01 ? `scale(${(1 - shrink * t).toFixed(4)})` : "";
        it.style.opacity = t > 0.01 ? (1 - 0.45 * t).toFixed(3) : "";
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    kick.current = on;
    run();
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { kick.current = null; el.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, [size, shrink]);
  useEffect(() => { if (kick.current) kick.current(); });   // righe che si aprono o cambiano: si ricalcola
  return <div ref={ref} className="scrollcol" data-scroll-fade="" style={{ height: "100%", ...(style || {}) }} {...rest}>{children}</div>;
}

// 29/11 (Edoardo: "usa questo design nel profilo: B&T: Nuovo Profilo"): fondo nero, schede #0F0F12, casco grande sul
// piedistallo con la luce dall'alto, trofei con le tacche e le tre medaglie, voci in gruppi (Il tuo account, Collega e
// sblocca, Aiuto e community, Informazioni). Animazione del casco da "Modifica casco: animazione": cade sul piedistallo,
// rimbalza, la visiera si chiude, due anelli e un lampo; poi galleggia. Solo transform e opacity; ferma con "Rimuovi
// animazioni".
const PF = { bg: "#000000", card: "#0F0F12", line: "#232329", line2: "#2E2E35", key: "#16161A", text: "#F4F4F5", muted: "#A1A1AA", gold: "#F5B83D", green: "#34D399" };
const PF_CSS = `
@keyframes pfDrop{0%{transform:translateY(-170px) rotate(-5deg);opacity:0}12%{opacity:1}62%{transform:translateY(-6px) rotate(0deg);opacity:1}74%{transform:translateY(3px)}100%{transform:translateY(0);opacity:1}}
.pf-drop{animation:pfDrop 1.1s cubic-bezier(.2,.9,.3,1) both}
@keyframes pfVisor{0%,55%{transform:rotate(-26deg)}70%{transform:rotate(3deg)}82%,100%{transform:rotate(0deg)}}
.pf-drop .helmet-visor{animation:pfVisor 1.5s cubic-bezier(.3,.7,.2,1) both}
@keyframes pfRing{0%{transform:scale(.4);opacity:0}10%{opacity:.65}100%{transform:scale(2.4);opacity:0}}
.pf-ring{opacity:0;animation:pfRing 1.6s ease-out .75s 2 both}
.pf-ring2{animation-delay:1.25s}
@keyframes pfBurst{0%{transform:scale(.3);opacity:0}15%{opacity:.8}100%{transform:scale(2.6);opacity:0}}
.pf-burst{opacity:0;animation:pfBurst .9s ease-out .7s both}
@keyframes pfFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.pf-float{animation:pfFloat 4s ease-in-out 1.2s infinite}
@media (prefers-reduced-motion:reduce){.pf-drop,.pf-drop .helmet-visor,.pf-ring,.pf-burst,.pf-float{animation:none}}
`;
// Una voce del Profilo nel nuovo design: icona in un quadrato, nome, sotto la scritta grigia, freccia (o interruttore).
function PfRow({ r, first }) {
  const sep = first ? "none" : `1px solid ${PF.line}`;
  const tile = (
    <span aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: r.sub ? 34 : 40, height: r.sub ? 34 : 40, borderRadius: 12, flexShrink: 0, background: r.ig ? "linear-gradient(135deg,#F58529,#DD2A7B 55%,#8134AF)" : PF.key }}>
      <Icon name={r.icon} size={r.sub ? 17 : 20} color={r.ig ? "#fff" : PF.text} />
    </span>
  );
  const pad = r.sub ? "0 16px 0 26px" : "0 16px";
  if (r.toggle) return (
    <div data-profile-row={r.label} data-sf="" data-settings-sub={r.sub ? "" : undefined} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: r.sub ? 56 : 64, padding: pad, borderTop: sep, background: r.sub ? "rgba(255,255,255,.02)" : undefined }}>
      {tile}
      <span style={{ flex: 1, minWidth: 0, textWrap: "balance", fontFamily: F_BODY, fontWeight: 700, fontSize: r.sub ? 14 : 15, color: PF.text }}>{r.label}</span>
      <Toggle on={!!r.toggle.on} onChange={v => r.toggle.onChange && r.toggle.onChange(v)} label={r.label} />
    </div>
  );
  return (
    <div data-profile-row={r.label} data-sf="" style={{ borderTop: sep }}>
      <button className="press" data-settings-group={r.group ? "" : undefined} data-settings-sub={r.sub ? "" : undefined} data-ig-big={r.ig ? "" : undefined} aria-expanded={r.group ? !!r.open : undefined} onClick={r.onClick || undefined} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: r.sub ? 56 : 64, padding: pad, textAlign: "left", background: r.sub ? "rgba(255,255,255,.02)" : undefined }}>
        {tile}
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", textWrap: "balance", fontFamily: F_BODY, fontWeight: 700, fontSize: r.sub ? 14 : 15, color: PF.text }}>{r.label}</span>
          {r.value && <span style={{ display: "block", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: F_BODY, fontWeight: 500, fontSize: 12, color: PF.muted }}>{r.value}</span>}
        </span>
        {r.badge && <span style={{ flexShrink: 0, whiteSpace: "nowrap", padding: "3px 8px", borderRadius: 6, background: "rgba(245,184,61,.16)", fontFamily: F_BODY, fontWeight: 800, fontSize: 10, color: PF.gold, letterSpacing: .4 }}>{r.badge}</span>}
        {r.chevron && <span style={{ display: "inline-flex", transform: r.group && r.open ? "rotate(90deg)" : undefined, transition: "transform .2s ease" }}><Icon name="chevron" size={20} color={PF.muted} sw={2.2} /></span>}
      </button>
    </div>
  );
}
// 19/12 (Edoardo, animazione "Account Deletion Button" allegata): l'eliminazione richiede qualche secondo e il bottone
// che diventava grigio sembrava bloccato. Stessa sequenza della Lottie, fatta qui (niente libreria da 168 KB): rosso,
// poi grigio col cestino che si apre e il foglio che ci cade dentro e una luce che scorre (sta lavorando), poi verde con
// la spunta. Solo transform e opacità; con "Rimuovi animazioni" icone ferme e testo che dice cosa succede.
// 27/12 (design "Pagina che finisce nel cestino"): la finestra di eliminazione, il cestino e Annulla. Tempi e curve
// del design (accartoccia 0,7 s, pallina 0,6 s, caduta 0,55 s col coperchio che si apre, Annulla; indietro: risale
// 0,5 s e si riapre 0,6 s). Con "Rimuovi animazioni" niente movimento: si passa subito ad Annulla e al conto.
const CREASES = "linear-gradient(115deg, transparent 20%, rgba(255,255,255,.14) 22%, transparent 26%), linear-gradient(62deg, transparent 38%, rgba(0,0,0,.45) 41%, transparent 45%), linear-gradient(160deg, transparent 52%, rgba(255,255,255,.12) 55%, transparent 58%), linear-gradient(20deg, transparent 64%, rgba(0,0,0,.4) 67%, transparent 70%), linear-gradient(95deg, transparent 30%, rgba(0,0,0,.3) 32%, transparent 34%)";
const SR_ONLY = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" };
function DelTrashStage({ trash, left, onUndo, undoRef, children }) {
  const box = useRef(null);
  const [dy, setDy] = useState(300);
  useEffect(() => { const el = box.current; if (el && trash === "crumple") setDy(Math.round(el.clientHeight / 2 - 66)); }, [trash]);
  const t = trash, RM = reducedMotion();
  const fw = (name, d, ease) => (t === "crumple" ? `${name} ${d}s ${ease} forwards` : t === "open" ? `${name} .6s ${ease} reverse both` : "none");
  const EASE = "cubic-bezier(.55,0,.45,1)";
  const page = t === "idle" || t === "crumple" || t === "open";
  const ball = t === "ball" || t === "drop" || t === "rise";
  const gone = t === "gone" || t === "deleting";
  const bin = !gone && t !== "idle";
  const ballAnim = t === "ball" ? "dt-wobble .6s cubic-bezier(.34,1.56,.64,1) forwards" : t === "drop" ? "dt-drop .55s cubic-bezier(.5,0,.75,0) forwards" : "dt-rise .5s cubic-bezier(.22,1,.36,1) forwards";
  const circle = { width: 60, height: 60, borderRadius: "50%", border: `1px solid ${C.border}`, background: C.card, color: C.text, display: "grid", placeItems: "center", boxShadow: "0 10px 30px rgba(0,0,0,.5)" };
  return (
    <div ref={box} data-del-stage={t} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.85)", zIndex: 650, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, overflow: "hidden" }}>
      {page && (
        <div className="cst-anim" data-del-page="" style={{ position: "relative", width: "100%", maxWidth: 330, transformOrigin: "50% 45%", animation: fw("dt-crumple", .7, EASE), pointerEvents: t === "idle" ? undefined : "none" }}>
          <div className="cst-anim" style={{ position: "relative", animation: fw("dt-sheet", .7, "linear") }}>
            {children}
            <div aria-hidden="true" className="cst-anim" style={{ position: "absolute", inset: 0, borderRadius: 20, pointerEvents: "none", opacity: 0, background: CREASES, animation: fw("dt-creases", .7, "linear") }} />
            <div aria-hidden="true" className="cst-anim" style={{ position: "absolute", inset: 0, borderRadius: 20, pointerEvents: "none", opacity: 0, background: "#000", animation: fw("dt-dim", .7, "linear") }} />
          </div>
          <PaperCrumple fill={C.card} className="cst-anim" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, pointerEvents: "none", animation: fw("dt-paper", .7, "linear") }} />
        </div>
      )}
      {ball && !RM && <PaperBall size={120} className="cst-anim" style={{ position: "absolute", left: "50%", top: "50%", margin: "-60px 0 0 -60px", "--dy": dy + "px", animation: ballAnim }} />}
      {gone && (
        <div data-del-countdown={t === "gone" ? left : "deleting"} className="cst-soft" style={{ position: "absolute", left: 24, right: 24, top: "38%", textAlign: "center", animation: "cst-fade .4s .1s both" }}>
          <div aria-hidden="true" style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 22, color: C.text, lineHeight: 1.2 }}>{t === "gone" ? `L'account verrà eliminato tra ${left} s` : "Sto eliminando l'account"}</div>
          <div aria-hidden="true" style={{ marginTop: 8, fontFamily: F_BODY, fontSize: 13.5, color: C.muted, lineHeight: 1.5 }}>{t === "gone" ? "Tocca Annulla per tenerlo." : "Ci vuole qualche secondo. Non chiudere l'app."}</div>
          <span aria-live="polite" style={SR_ONLY}>{t === "gone" ? `L'account verrà eliminato tra ${DEL_SECS} secondi. Tocca Annulla per tenerlo.` : "Sto eliminando l'account, ci vuole qualche secondo. Non chiudere l'app."}</span>
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 36, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
        {(bin || t === "deleting") && (
          <div data-del-bin="" aria-hidden="true" className="cst-anim" style={{ ...circle, animation: t === "drop" ? "cst-thud .35s .45s both" : t === "crumple" ? "cst-binin .35s cubic-bezier(.23,1,.32,1) both" : "none" }}>
            <BinGlyph lid={t === "drop" && !RM ? "cst-lid .8s both" : "none"} />
          </div>
        )}
        {t === "gone" && (
          <button ref={undoRef} className="press cst-soft" data-del-undo="" onClick={onUndo} aria-label="Annulla, tieni l'account" style={{ pointerEvents: "auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, background: "none", border: 0, padding: 0, animation: "cst-fade .3s both" }}>
            <span style={circle}><UndoGlyph /></span>
            <span style={{ fontFamily: F_BODY, fontWeight: 700, fontSize: 14, color: C.text }}>Annulla</span>
          </button>
        )}
      </div>
    </div>
  );
}

// 27/12: busy ora è il controllo della conferma (password o Google/GitHub), prima del cestino.
const DEL_SECS = 5, DEL_WINDOW = DEL_SECS * 1000;
function DeleteButton({ busy, done, onClick, red }) {
  const bg = done ? "#1E9E57" : busy ? "#4A4A52" : red;
  const label = done ? "ACCOUNT ELIMINATO" : busy ? "CONTROLLO LA CONFERMA" : "ELIMINA DEFINITIVAMENTE";
  return (
    <button className="press" data-delete-btn={done ? "done" : busy ? "busy" : "idle"} onClick={onClick} disabled={busy || done} aria-busy={busy && !done}
      style={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, width: "100%", minHeight: 48, padding: "12px 14px", borderRadius: 14, background: bg, fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 13.5, color: "#fff", marginBottom: 6, cursor: busy || done ? "default" : "pointer" }}>
      {busy && !done && <span className="del-sweep" aria-hidden="true" />}
      {done ? (
        <svg className="del-pop" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: "visible" }}>
          {busy && <rect className="del-paper" x="9.5" y="-3" width="5" height="6" rx="1" fill="#fff" stroke="none" />}
          <g className={busy ? "del-lid" : undefined}><path d="M4 7h16" /><path d="M9.5 7V4.5h5V7" /></g>
          <path d="M6.5 7l1 13h9l1-13" /><path d="M10.5 11v5M13.5 11v5" />
        </svg>
      )}
      <span style={{ position: "relative" }}>{label}</span>
      <span aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{done ? "Account eliminato." : busy ? "Controllo la conferma, un attimo." : ""}</span>
    </button>
  );
}

function ProfiloScreen({ levelName = null, onLevel = null, onExport = null, delVia = "password", pubHide = {}, onPubHide = null, onGoNotifiche = null, onPcLink = null, pcLinked = false,onPromo = null, promoUntil = 0,tv = false, onTv = null, onChangelog = null, onHack = null, onCoffee = null, coffeePrice = null, onWrapped = null, wrappedLabel = null, fanLevel = null, reminders = true, onReminders = null, halfway = true, onHalfway = null, news = true, onNews = null, trophiesOn = true, onTrophiesOn = null, holidays = true, onHolidays = null, miniPit = true, onMiniPit = null, ig, onOpenIg, trial = null, trialUsed = false, onBack, onNotifiche, onPremium, onAdmin, onLogout, isPremium, onAbout, onHelp, onFeedback, aboutMe, onSaveAboutMe, favTeam, favDriver, onPickTeam, onPickDriver, guest, onLogin, onTerms, blocked = [], onUnblock, onDeleteAccount, onConfirmDelete = null, savedCount = 0, onOpenSaved, account = null, onSaveName, isAdmin = false, onTheme, sounds = true, haptics = true, onSounds, onHaptics, helmet = null, onHelmet, trophies = {}, trophyProg = {}, trophyList = TROPHIES, onAdPrivacy = null }) {
  const ft = favTeam ? teamById(favTeam) : null;
  const fd = favDriver ? driverById(favDriver) : null;
  const favRows = [
    { key: "team", icon: "flag", label: "Scuderia del cuore", value: ft ? ft.name : "Scegli", color: ft && ft.color, tag: ft && ft.tag, onClick: onPickTeam },
    { key: "driver", icon: "heart", label: "Pilota del cuore", value: fd ? fd.full : "Scegli", color: fd && fd.color, tag: fd && fd.tag, onClick: onPickDriver },
    { key: "saved", icon: "bookmark", label: "Articoli salvati", value: savedCount ? `${savedCount} ${savedCount === 1 ? "articolo" : "articoli"}` : "Nessuno", color: savedCount ? C.gold : null, onClick: onOpenSaved },
  ];
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  useBack(editing, () => setEditing(false));
  useBack(confirmDel, () => { if (pendingDel) { pwRef.current = ""; resetDel(); } else if (!delBusy && trash === "idle") { setConfirmDel(false); setDelPw(""); setDelErr(""); } });   // 27/12: Indietro durante il conto annulla
  // Nome ed email dell'account (Firebase): il nome si modifica, l'email no.
  const email = account ? account.email : "";
  const [name, setName] = useState(account ? account.name : "");
  const [nameErr, setNameErr] = useState("");
  const saveName = () => {
    if (!name.trim()) { setNameErr("Scrivi il tuo nome"); return; }
    setNameErr("");
    Promise.resolve(onSaveName && onSaveName(name)).then(() => setEditing(false), () => setNameErr("Non salvato: controlla la connessione e riprova."));
  };
  // Eliminazione: si chiede la password, così Firebase la riconosce prima di cancellare qualsiasi cosa.
  const [delPw, setDelPw] = useState("");
  const [showDelPw, setShowDelPw] = useState(false);
  const [delErr, setDelErr] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delDone, setDelDone] = useState(false);   // 19/12: spunta verde per un attimo, poi si chiude
  // 30/11: chi entra con Google o GitHub non ha una password: conferma con lo stesso servizio (delVia).
  const delSocial = delVia === "google.com" || delVia === "github.com";
  // 27/12 (design "Pagina che finisce nel cestino", Edoardo: "la schermata di eliminazione dell'account"): toccato
  // ELIMINA DEFINITIVAMENTE si controlla subito la conferma (onConfirmDelete: password o Google/GitHub, non cancella
  // niente); poi la finestra si accartoccia, diventa una pallina che rimbalza e cade nel cestino, e il cestino diventa
  // Annulla con il conto alla rovescia. L'eliminazione vera (onDeleteAccount) parte solo finiti i DEL_WINDOW ms da
  // quando c'è Annulla. Annulla, Indietro, l'app in secondo piano o chiusa, o uscire dalla pagina: non si cancella niente.
  // trash: idle | crumple | ball | drop | gone (Annulla e conto alla rovescia) | deleting | rise | open
  const [trash, setTrash] = useState("idle");
  const [left, setLeft] = useState(DEL_SECS);
  const tt = useRef([]), pwRef = useRef(""), alive = useRef(true);
  const clearT = () => { tt.current.forEach(clearTimeout); tt.current = []; };
  const at = (ms, fn) => { tt.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => { alive.current = false; clearT(); }, []);   // uscendo dalla pagina il conto si ferma
  const pendingDel = trash === "crumple" || trash === "ball" || trash === "drop" || trash === "gone";
  const resetDel = () => { clearT(); setTrash("idle"); setConfirmDel(false); setDelPw(""); setDelErr(""); setDelBusy(false); };
  const runDelete = () => {
    clearT(); setTrash("deleting");
    Promise.resolve(onDeleteAccount && onDeleteAccount(pwRef.current)).then(() => { pwRef.current = ""; if (alive.current) resetDel(); }, e => {
      pwRef.current = "";
      if (!alive.current) return;
      setDelErr(messageOf(e)); setDelPw("");
      if (reducedMotion()) { setTrash("idle"); return; }
      setTrash("rise"); at(480, () => setTrash("open")); at(1100, () => setTrash("idle"));
    });
  };
  const toTrash = () => {
    clearT();
    const gone = () => { setTrash("gone"); setLeft(DEL_SECS); for (let s = 1; s < DEL_SECS; s++) at(s * 1000, () => setLeft(DEL_SECS - s)); at(DEL_WINDOW, runDelete); };
    if (reducedMotion()) { gone(); return; }
    setTrash("crumple"); at(680, () => setTrash("ball")); at(1280, () => setTrash("drop")); at(1900, gone);
  };
  const undoDel = () => {
    if (trash !== "gone") return;
    clearT(); pwRef.current = ""; setDelPw(""); fx.buzz("light");
    if (reducedMotion()) { setTrash("idle"); return; }
    setTrash("rise"); at(480, () => setTrash("open")); at(1100, () => setTrash("idle"));
  };
  // App in secondo piano (o chiusa) durante il conto: annullato, e la prossima volta si riparte da capo.
  useEffect(() => {
    if (!pendingDel) return undefined;
    const hide = () => { if (document.visibilityState === "hidden") { pwRef.current = ""; resetDel(); } };
    const gone = () => { pwRef.current = ""; resetDel(); };
    document.addEventListener("visibilitychange", hide); window.addEventListener("pagehide", gone);
    return () => { document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", gone); };
  }, [pendingDel]);
  const undoRef = useRef(null);
  useEffect(() => { if (trash === "gone" && undoRef.current) undoRef.current.focus(); }, [trash]);
  const doDelete = () => {
    if (delBusy || trash !== "idle") return;
    if (!delSocial && !delPw) { setDelErr(ACCOUNT_MSG["need-password"]); return; }
    setDelErr(""); setDelBusy(true);
    Promise.resolve(onConfirmDelete ? onConfirmDelete(delPw) : null).then(() => { if (!alive.current) return; pwRef.current = delPw; setDelBusy(false); toTrash(); }, e => { if (!alive.current) return; setDelBusy(false); setDelErr(messageOf(e)); });
  };
  // Profilo non ancora letto da Firebase (avvio senza rete): niente nome né "Su di te" da mostrare o modificare.
  const waiting = !!account && account.loaded === false;
  const noAbout = !waiting && !!aboutMe && aboutMe.fan == null && aboutMe.follow == null;   // account di oggi senza "Su di te"
  const [persOpen, setPersOpen] = useState(false);   // 8/11: la voce "Personalizza l'app" aperta
  // 29/11: il casco cade sul piedistallo all'apertura del Profilo; "Modifica profilo" lo fa ricadere (dropKey).
  const [dropKey, setDropKey] = useState(0);
  const replayDrop = () => setDropKey(k => k + 1);
  const dropColor = cleanHelmet(helmet).base || C.accent;
  const nameLen = account && account.name ? account.name.length : 0;
  const nameSize = nameLen <= 12 ? 30 : nameLen <= 18 ? 26 : 22;
  const [trophyPage, setTrophyPage] = useState(false);   // 7/11: pagina "I miei trofei"
  useBack(trophyPage, () => setTrophyPage(false));
  // 8/11 (Edoardo): nel tuo profilo niente "Su di te" e "I miei preferiti" (li vedono gli altri quando aprono il tuo
  // profilo); si cambiano dalla pagina "Profilo pubblico".
  const [pubPage, setPubPage] = useState(false);
  const lang = useSyncExternalStore(Lang.subscribe, Lang.get, Lang.get);   // 27/12: lingua dell'app, si cambia da qui
  const [pubEdit, setPubEdit] = useState(false);
  const [pubDraft, setPubDraft] = useState(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  useBack(pubPage && !pubEdit, () => setPubPage(false));
  useBack(pubEdit && !aboutOpen, () => setPubEdit(false));
  const rows = [
    { icon: "person", label: "Profilo", value: guest ? "Preferiti e lingua" : "Su di te, preferiti e lingua", onClick: () => setPubPage(true), chevron: true },
    ...(onLevel ? [{ icon: "help", label: "Quanto ti spiego", value: "Livello " + levelName, onClick: onLevel, chevron: true }] : []),   // 2/1/2027
    { icon: "bell", label: "Notifiche", onClick: onNotifiche, chevron: true },
    // 22/11 (Edoardo): NFC, un tocco tra due telefoni per entrare nella lega dell'amico (e il QR per chi non l'ha).
    // 8/11 (Edoardo): colori, suoni, vibrazioni, temi delle feste, Pit Board e promemoria in una sola voce che si apre.
    { icon: "palette", label: "Personalizza l'app", onClick: () => setPersOpen(o => !o), chevron: true, group: true, open: persOpen },
    ...(persOpen ? [
      { icon: "palette", label: "Colori, icona e avvio", onClick: onTheme, chevron: true, sub: true },
      { icon: "sound", label: "Suoni", toggle: { on: sounds, onChange: onSounds }, sub: true },
      { icon: "vibrate", label: "Vibrazioni", toggle: { on: haptics, onChange: onHaptics }, sub: true },
      // 15/11 (Edoardo: "la funzione TV: mantieni schermo attivo"): lo schermo non si spegne finché l'app è aperta
      ...(onTv ? [{ icon: "tv", label: "Modalità TV: schermo sempre acceso", toggle: { on: !!tv, onChange: onTv }, sub: true }] : []),
      ...(onHolidays ? [{ icon: "sparkle", label: "Temi delle feste", toggle: { on: holidays !== false, onChange: onHolidays }, sub: true }] : []),
      ...(onMiniPit ? [{ icon: "stopwatch", label: "Pit Board in tutta l'app", toggle: { on: miniPit !== false, onChange: onMiniPit }, sub: true }] : []),
      // 22/11 (Edoardo): promemoria, novità da B&T e avviso a metà gara sono passati nella pagina Notifiche
      ...(onTrophiesOn ? [{ icon: "trophy", label: "B&T Trophies dopo la sessione", toggle: { on: trophiesOn !== false, onChange: onTrophiesOn }, sub: true }] : []),
    ] : []),
    // 14/11 (Edoardo: "ci sono 2 bottoni admin"): niente più riga per gli admin, si entra solo dal bottone ADMIN qui sotto.
    // 6/12: il Wrapped coi dati veri (fine stagione o pausa estiva), solo quando c'è (nel gruppo "Il tuo account").
    ...(onWrapped ? [{ icon: "sparkle", label: wrappedLabel || "Il tuo Wrapped", onClick: onWrapped, chevron: true, wrapped: true }] : []),
    { icon: "help", label: "Assistenza", onClick: onHelp, chevron: true },
    { icon: "chat", label: "Invia feedback", onClick: onFeedback, chevron: true },   // come oggi, ma dal Profilo (niente pulsante fluttuante)
    // "Offrici un caffè" (1/11): Google Play nell'APK, Stripe sul sito; "in arrivo" solo nell'APK senza Google Play.
    { icon: "star", label: "Offrici un caffè", onClick: onCoffee || undefined, ...(onCoffee ? { chevron: true, value: coffeePrice || undefined } : { badge: "IN ARRIVO" }) },
    // 21/11 (Edoardo): codici promo da 6 cifre (PromoSheet), subito sotto "Offrici un caffè"; con i giorni attivi dice
    // fino a quando.
    // 21/11 (Edoardo): il Second Screen grande sul PC, collegato col QR; il telefono fa da telecomando. 22/11: subito
    // sopra "Codice promo".
    ...(onPcLink ? [{ icon: "tv", label: "Collega PC", value: pcLinked ? "Collegato" : null, onClick: onPcLink, chevron: true }] : []),
    ...(onPromo ? [{ icon: "ticket", label: "Codice promo", value: promoUntil > nowMs() ? "Pro fino al " + new Date(promoUntil).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : null, onClick: onPromo, chevron: true }] : []),
    { icon: "info", label: "Info su B&T", onClick: onAbout, chevron: true },
    { icon: "lock", label: "Privacy Policy", onClick: () => openUrl(PRIVACY_URL), chevron: true },
    // Scelte sul consenso degli annunci (UE): Google chiede che si possano cambiare quando servono (Termini, punto 7).
    ...(onAdPrivacy ? [{ icon: "lock", label: "Preferenze privacy annunci", onClick: onAdPrivacy, chevron: true }] : []),
    { icon: "doc", label: "Termini e Condizioni", onClick: onTerms, chevron: true },
  ];
  // 29/11: le stesse voci nei gruppi del nuovo design; Instagram diventa una voce di "Aiuto e community".
  const pick = (...ls) => ls.map(l => rows.find(r => r.label === l)).filter(Boolean);
  const igRow = ig && onOpenIg ? [{ icon: "instagram", label: "Seguici su Instagram", value: `@${ig.handle}${ig.followers != null && ig.followers !== "" ? ` · ${fmtK(ig.followers)} follower` : ""}`, onClick: onOpenIg, ig: true, chevron: true }] : [];
  const pfGroups = [
    { title: "Il tuo account", rows: [...pick("Profilo"), ...rows.filter(r => r.wrapped), ...pick("Quanto ti spiego", "Notifiche", "Personalizza l'app"), ...rows.filter(r => r.sub)] },   // 6/12: il Wrapped subito sotto Profilo (27/12: prima "Profilo pubblico")
    { title: "Collega e sblocca", rows: pick("Collega PC", "Codice promo") },
    { title: "Aiuto e community", rows: [...pick("Assistenza", "Invia feedback"), ...igRow, ...pick("Offrici un caffè")] },
    { title: "Informazioni", rows: pick("Info su B&T", "Privacy Policy", "Preferenze privacy annunci", "Termini e Condizioni") },
  ];
  if (trophyPage && !guest) return <TrofeiPage items={trophyItems(trophyList, trophies, trophyProg)} onBack={() => setTrophyPage(false)} now={nowMs()} />;
  // 22/11 (Edoardo: "fai diventare questa la sezione profilo (anche quella visibile agli altri): B&T: Profilo pubblico").
  // Pagina 1: come ti vedono gli altri (casco nel cerchio coi colori della scuderia, nome, #scuderia #pilota, Segue F1 e
  // Tipo fan, i preferiti grandi, salvati e anno di nascita che restano tuoi). Pagina 2 "Modifica profilo": cosa possono
  // vedere gli altri (pubHide, nei dati dell'account; i campi nascosti non partono col profilo della chat).
  if (pubPage) {
    const PX = { bg: "#000000", card: "#111113", line: "#1E1E22", key: "#1C1C1F", text: "#F4F4F5", muted: "#A1A1AA", red: "#FF1801" };
    const ring = ft ? ft.color : PX.red;
    const followTxt = aboutMe && Number.isInteger(aboutMe.years) ? yearsLabel(aboutMe.years) : aboutMe && FOLLOW_STEPS[aboutMe.follow] ? FOLLOW_STEPS[aboutMe.follow] : "Non indicato";
    const fanTxt = aboutMe && aboutMe.fan ? fanLabel(aboutMe.fan) : "Non indicato";
    const tag = (txt, color) => <span style={{ padding: "4px 10px", borderRadius: 10, background: alpha(color, .16), border: `1px solid ${alpha(color, .45)}`, fontFamily: F_BODY, fontSize: 13, fontWeight: 800, color: Colors.contrast(color, "#000000") >= 3 ? color : PX.text }}>{txt}</span>;
    const hidden = k => !!(pubHide && pubHide[k]);
    const backBtn = (onClick, label = "Indietro") => <button className="press" aria-label={label} onClick={onClick} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 20, background: PX.key, flexShrink: 0 }}><Icon name="back" size={20} color={PX.text} sw={2.2} /></button>;
    const page = { height: "100%", background: PX.bg, color: PX.text, padding: "8px 20px 28px", boxSizing: "border-box" };
    // "Su di te" (anni di F1, tipo di tifoso, nascita) si cambia toccando le schede o le righe: si apre già in modifica
    const aboutSheet = aboutOpen && !guest ? (
      <div role="dialog" aria-modal="true" aria-label="Su di te" onClick={e => { if (e.target === e.currentTarget) setAboutOpen(false); }} style={{ position: "absolute", inset: 0, zIndex: 650, background: "rgba(0,0,0,.72)", display: "flex", alignItems: "flex-end" }}>
        <div className="scrollcol" style={{ width: "100%", maxHeight: "88%", overflowY: "auto", padding: "16px 0 10px", borderRadius: "24px 24px 0 0", background: C.bg }}>
          <AboutCard about={aboutMe} onSave={onSaveAboutMe} startEdit onDone={() => setAboutOpen(false)} />
        </div>
      </div>
    ) : null;
    if (pubEdit && !guest) {
      const draft = pubDraft || {};
      const rowsE = [
        { k: "follow", label: "Segue F1", value: followTxt, onClick: () => setAboutOpen(true) },
        { k: "fan", label: "Tipo fan", value: fanTxt, onClick: () => setAboutOpen(true) },
        { k: "team", label: "Scuderia del cuore", value: ft ? ft.name : "Scegli", onClick: onPickTeam },
        { k: "driver", label: "Pilota del cuore", value: fd ? fd.full : "Scegli", onClick: onPickDriver },
      ];
      return (
        <div className="scrollcol" data-profile-public-edit="" style={{ ...page, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 52 }}>
            {backBtn(() => setPubEdit(false))}
            <h1 style={{ margin: 0, fontFamily: F_HEAD, fontSize: 20, fontWeight: 800 }}>Modifica profilo</h1>
          </div>
          <p style={{ margin: "4px 0 14px", fontFamily: F_BODY, fontSize: 13, fontWeight: 600, color: PX.muted }}>Scegli cosa possono vedere gli altri tifosi.</p>
          <div style={{ borderRadius: 18, background: PX.card, border: `1px solid ${PX.line}`, padding: "0 14px" }}>
            {rowsE.map((r, i) => {
              const vis = !draft[r.k];
              return (
                <div key={r.k} data-pub-row={r.k} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 64, padding: "8px 0", borderTop: i ? `1px solid ${PX.line}` : "none" }}>
                  <button className="press" onClick={r.onClick} style={{ flex: 1, minWidth: 0, textAlign: "left", padding: "4px 0" }}>
                    <span style={{ display: "block", fontFamily: F_BODY, fontSize: 12, fontWeight: 700, color: PX.muted }}>{r.label}</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 2, fontFamily: F_BODY, fontSize: 15, fontWeight: 800, color: PX.text }}><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.value}</span><Icon name="chevron" size={14} color={PX.muted} /></span>
                  </button>
                  <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                    <span style={{ fontFamily: F_BODY, fontSize: 11, fontWeight: 700, color: PX.muted }}>{vis ? "Visibile" : "Nascosto"}</span>
                    <Toggle on={vis} onChange={v => setPubDraft(d => ({ ...(d || {}), [r.k]: !v }))} label={r.label + ": visibile agli altri"} />
                  </span>
                </div>
              );
            })}
            <div data-pub-row="birth" style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 64, padding: "8px 0", borderTop: `1px solid ${PX.line}` }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontFamily: F_BODY, fontSize: 12, fontWeight: 700, color: PX.muted }}>Anno di nascita</span>
                <span style={{ display: "block", marginTop: 2, fontFamily: F_BODY, fontSize: 15, fontWeight: 800 }}>{aboutMe && aboutMe.birth ? aboutMe.birth : "Non indicato"}</span>
              </span>
              <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                <span style={{ fontFamily: F_BODY, fontSize: 11, fontWeight: 700, color: PX.muted }}>Nascosto</span>
                <Toggle on={false} disabled onChange={() => {}} label="Anno di nascita: sempre nascosto" />
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 12, padding: "12px 14px", borderRadius: 16, background: PX.card, border: `1px solid ${PX.line}` }}>
            <Icon name="lock" size={15} color={PX.muted} />
            <span style={{ fontFamily: F_BODY, fontSize: 12.5, fontWeight: 600, lineHeight: "17px", color: PX.muted }}>L'anno di nascita non è mai pubblico: serve solo all'app.</span>
          </div>
          <div style={{ flex: 1, minHeight: 20 }} />
          <button className="press" data-pub-save="" onClick={() => { onPubHide && onPubHide({ ...draft }); fx.play("tick"); setPubEdit(false); }} style={{ width: "100%", height: 52, borderRadius: 16, background: PX.text, fontFamily: F_HEAD, fontSize: 16, fontWeight: 800, color: "#000" }}>Salva</button>
          {aboutSheet}
        </div>
      );
    }
    return (
      <div className="scrollcol" data-profile-public="" style={page}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 52 }}>
          {backBtn(() => setPubPage(false))}
          <h1 style={{ flex: 1, margin: 0, fontFamily: F_HEAD, fontSize: 20, fontWeight: 800 }}>{Lang.t("prof.title", "Profilo")}</h1>
          {!guest && !waiting && <button className="press" data-pub-edit="" onClick={() => { setPubDraft({ ...(pubHide || {}) }); setPubEdit(true); }} style={{ display: "flex", alignItems: "center", gap: 6, height: 38, padding: "0 14px", borderRadius: 19, background: PX.key, fontFamily: F_BODY, fontSize: 14, fontWeight: 800, color: "#FACC15" }}><Icon name="edit" size={14} color="#FACC15" sw={2.2} />Modifica</button>}
        </div>
        {!guest && <p style={{ margin: "2px 0 0", fontFamily: F_BODY, fontSize: 13, fontWeight: 600, lineHeight: "18px", color: PX.muted }}>Così ti vedono gli altri quando aprono il tuo profilo dalla chat.</p>}
        {!guest && waiting && <p data-profile-waiting="" role="status" style={{ margin: "14px 0", padding: "10px 14px", borderRadius: 12, background: PX.card, border: `1px solid ${PX.line}`, fontFamily: F_BODY, fontSize: 12.5, color: PX.muted, lineHeight: 1.45 }}>{ACCOUNT_MSG["not-loaded"]}</p>}
        {!guest && !waiting && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 18 }}>
            <button className="press" aria-label="Modifica il casco" onClick={onHelmet} style={{ width: 96, height: 96, borderRadius: "50%", border: `3px solid ${ring}`, background: "#151518", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 24px ${alpha(ring, .35)}` }}>
              <HelmetArt spec={helmet} size={66} />
            </button>
            <h2 data-pub-name="" style={{ margin: "14px 0 0", fontFamily: F_HEAD, fontSize: 26, fontWeight: 800 }}>{account ? account.name : ""}</h2>
            {/* 22/11 (Edoardo): nel proprio profilo niente #scuderia #pilota scritti: ci sono gli avatar qui sotto */}
          </div>
        )}
        {!guest && !waiting && (
          <button className="press" aria-label="Modifica Su di te" data-pub-about="" onClick={() => setAboutOpen(true)} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, width: "100%", marginTop: 18, textAlign: "left" }}>
            {[["follow", "Segue F1", followTxt], ["fan", "Tipo fan", fanTxt]].map(([k, l, v]) => (
              <span key={k} data-pub-info={k} data-about-row={k} style={{ display: "block", padding: "12px 12px", borderRadius: 16, background: PX.card, border: `1px solid ${PX.line}` }}>
                <span style={{ display: "flex", justifyContent: "space-between", gap: 6, fontFamily: F_BODY, fontSize: 12, fontWeight: 700, color: PX.muted }}><span>{l}</span>{hidden(k) && <span>Nascosto</span>}</span>
                <span style={{ display: "block", marginTop: 4, fontFamily: F_BODY, fontSize: 15, fontWeight: 800, lineHeight: "19px", color: PX.text, opacity: hidden(k) ? .5 : 1 }}>{v}</span>
              </span>
            ))}
          </button>
        )}
        <div style={{ margin: "20px 0 10px", fontFamily: F_BODY, fontSize: 15, fontWeight: 800 }}>I miei preferiti</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button className="press" data-pub-fav="team" onClick={onPickTeam} style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", minHeight: 150, padding: 12, borderRadius: 18, textAlign: "left", background: ft ? alpha(ft.color, .12) : PX.card, border: `1px solid ${ft ? alpha(ft.color, .55) : PX.line}`, opacity: hidden("team") ? .55 : 1 }}>
            <span data-pub-avatar="team" data-pub-avatar-on={ft ? ft.id : ""} style={{ flex: 1, minHeight: 72, marginBottom: 10, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", background: ft ? `radial-gradient(circle at 50% 40%, ${alpha(ft.color, .35)}, ${alpha(ft.color, .08)} 70%)` : PX.key }}>{ft ? <TeamBadge team={ft} size={64} /> : <Icon name="garage" size={26} color={PX.muted} />}</span>
            <span style={{ fontFamily: F_BODY, fontSize: 12, fontWeight: 700, color: PX.muted }}>Scuderia del cuore</span>
            <span style={{ marginTop: 2, fontFamily: F_BODY, fontSize: 17, fontWeight: 800, color: ft ? PX.text : PX.muted }}>{ft ? ft.name : "Scegli"}</span>
          </button>
          <button className="press" data-pub-fav="driver" onClick={onPickDriver} style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", minHeight: 150, padding: 12, borderRadius: 18, textAlign: "left", background: fd ? alpha(fd.color, .12) : PX.card, border: `1px solid ${fd ? alpha(fd.color, .55) : PX.line}`, opacity: hidden("driver") ? .55 : 1 }}>
            <span data-pub-avatar="driver" data-pub-avatar-on={fd ? fd.id : ""} style={{ flex: 1, minHeight: 72, marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>{fd ? <Headshot driver={fd} size={76} /> : <Icon name="helmet" size={26} color={PX.muted} />}</span>
            <span style={{ fontFamily: F_BODY, fontSize: 12, fontWeight: 700, color: PX.muted }}>Pilota del cuore</span>
            <span style={{ marginTop: 2, fontFamily: F_BODY, fontSize: 17, fontWeight: 800, color: fd ? PX.text : PX.muted }}>{fd ? fd.full : "Scegli"}</span>
          </button>
        </div>
        <div style={{ marginTop: 10, borderRadius: 18, background: PX.card, border: `1px solid ${PX.line}`, padding: "0 12px" }}>
          <button className="press" data-pub-saved="" onClick={onOpenSaved} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 58, textAlign: "left" }}>
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 10, background: alpha("#FACC15", .14) }}><Icon name="bookmark" size={16} color="#FACC15" /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: F_BODY, fontSize: 14.5, fontWeight: 800 }}>Articoli salvati</span>
              <span style={{ display: "block", fontFamily: F_BODY, fontSize: 12, fontWeight: 600, color: PX.muted }}>{savedCount ? `${savedCount} ${savedCount === 1 ? "articolo" : "articoli"}` : "Nessuno"}</span>
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 8px", borderRadius: 9, background: PX.key, fontFamily: F_BODY, fontSize: 11, fontWeight: 700, color: PX.muted }}><Icon name="lock" size={11} color={PX.muted} />Solo tu</span>
            <Icon name="chevron" size={15} color={PX.muted} />
          </button>
          {!guest && <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 58, borderTop: `1px solid ${PX.line}` }}>
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 10, background: PX.key }}><Icon name="lock" size={15} color={PX.muted} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: F_BODY, fontSize: 14.5, fontWeight: 800 }}>{aboutMe && aboutMe.birthDate ? "Data di nascita" : "Anno di nascita"}</span>
              <span data-about-row="birth" style={{ display: "block", fontFamily: F_BODY, fontSize: 12, fontWeight: 600, color: PX.muted }}>{aboutMe && aboutMe.birthDate ? fmtBirth(aboutMe.birthDate) + " · " : aboutMe && aboutMe.birth ? aboutMe.birth + " · " : ""}Non lo vede nessuno</span>
            </span>
          </div>}
        </div>
        {/* 27/12 (Edoardo): la lingua dell'app si cambia qui (vale per l'account; nel Login c'è il tasto IT/EN) */}
        <div data-pub-lang={lang} style={{ marginTop: 10, borderRadius: 18, background: PX.card, border: `1px solid ${PX.line}`, padding: "12px" }}>
          <div id="profLang" style={{ fontFamily: F_BODY, fontSize: 14.5, fontWeight: 800 }}>{Lang.t("prof.lang", "Lingua dell'app")}</div>
          <div role="radiogroup" aria-labelledby="profLang" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
            {[["it", "Italiano"], ["en", "English"]].map(([l, name]) => (
              <button key={l} type="button" className="press" role="radio" aria-checked={lang === l} lang={l} data-lang-pick={l} onClick={() => { Lang.set(l); fx.play("tick"); fx.buzz("select"); }}
                style={{ minHeight: 44, borderRadius: 12, background: lang === l ? PX.text : PX.key, color: lang === l ? "#0B0B0C" : PX.text, fontFamily: F_BODY, fontSize: 14, fontWeight: 800 }}>{name}</button>
            ))}
          </div>
          <p style={{ margin: "10px 0 0", fontFamily: F_BODY, fontSize: 12, fontWeight: 600, lineHeight: "17px", color: PX.muted }}>{Lang.t("prof.langNote", "In inglese per ora si vedono solo le parti già tradotte; il resto resta in italiano.")}</p>
        </div>
        {aboutSheet}
        {onGoNotifiche && <button className="press" onClick={onGoNotifiche} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginTop: 14, textAlign: "left", fontFamily: F_BODY, fontSize: 12.5, fontWeight: 600, lineHeight: "17px", color: PX.muted }}><Icon name="bell" size={14} color={PX.muted} />Gli avvisi su scuderia e pilota si gestiscono in Notifiche.</button>}
      </div>
    );
  }
  return (
    <>
    <ScrollFadeCol data-profile-v2="" style={{ background: PF.bg, color: PF.text }}>
      <style>{PF_CSS}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 12, height: 48, padding: "16px 20px 0" }}>
        <button className="press" aria-label="Indietro" onClick={onBack} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: "50%", background: PF.key, border: `1px solid ${PF.line}`, flexShrink: 0 }}><Icon name="back" size={22} color={PF.text} sw={2.2} /></button>
        <h1 style={{ margin: 0, fontFamily: F_HEAD, fontStyle: "italic", fontWeight: 700, fontSize: 22, textTransform: "uppercase", color: PF.text }}>Profilo</h1>
      </div>
      <div style={{ padding: "0 20px 32px" }}>
      {guest ? (
        <div style={{ marginTop: 18, padding: "22px 18px", borderRadius: 24, background: PF.card, border: `1px solid ${PF.line}`, textAlign: "center" }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: PF.key, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><Icon name="person" size={26} color={PF.muted} /></div>
          <h2 style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 18, color: PF.text, margin: "0 0 4px" }}>Stai navigando come ospite</h2>
          <p style={{ fontFamily: F_BODY, fontSize: 13, color: PF.muted, lineHeight: 1.5, margin: "0 0 16px" }}>Crea un account per scrivere in chat, giocare a FantaF1 e ricevere le notizie sulla tua scuderia e sul tuo pilota del cuore.</p>
          <button className="press" onClick={onLogin} style={{ display: "block", width: "100%", height: 48, borderRadius: 16, background: C.accent, fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 14, color: "#fff" }}>ACCEDI O REGISTRATI</button>
        </div>
      ) : (
        // 29/11 (Edoardo: "usa questo design: B&T: Nuovo Profilo", e l'animazione di "Modifica casco: animazione" sul casco
        // della prima scheda quando si apre il Profilo o si tocca Modifica profilo): il casco cade dall'alto sul
        // piedistallo, rimbalza, due anelli col suo colore e un lampo; poi galleggia. Il casco si cambia come prima.
        <div data-profile-hero="" style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", marginTop: 10 }}>
          <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: 0, marginLeft: -120, width: 240, height: 256, clipPath: "polygon(34% 0,66% 0,100% 100%,0 100%)", background: "linear-gradient(rgba(255,255,255,.09),rgba(255,255,255,0))", pointerEvents: "none" }} />
          <div key={dropKey} data-helmet-drop={dropKey} style={{ position: "relative", width: 200, height: 164, display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 2 }}>
            <span aria-hidden="true" className="pf-ring" style={{ position: "absolute", left: "50%", top: "52%", width: 136, height: 136, margin: "-68px 0 0 -68px", borderRadius: "50%", border: `2px solid ${alpha(dropColor, .9)}` }} />
            <span aria-hidden="true" className="pf-ring pf-ring2" style={{ position: "absolute", left: "50%", top: "52%", width: 136, height: 136, margin: "-68px 0 0 -68px", borderRadius: "50%", border: `2px solid ${alpha(dropColor, .9)}` }} />
            <span aria-hidden="true" className="pf-burst" style={{ position: "absolute", left: "50%", top: "70%", width: 100, height: 100, margin: "-50px 0 0 -50px", borderRadius: "50%", background: "radial-gradient(circle,rgba(255,255,255,.75),rgba(255,255,255,0) 70%)" }} />
            <div className="pf-drop">
              <div className="pf-float">
                <div data-profile-avatar="" style={{ display: "flex" }}>
                  <button className="press" aria-label="Modifica il casco" onClick={onHelmet} style={{ display: "block", background: "none", padding: 0 }}>
                    <HelmetArt spec={helmet} size={187} />
                  </button>
                </div>
              </div>
            </div>
          </div>
          <svg width="230" height="55" viewBox="0 0 270 64" aria-hidden="true" style={{ display: "block", marginTop: -26, flexShrink: 0, position: "relative", zIndex: 1 }}>
            <path d="M20 22 V40 C20 54 70 62 135 62 C200 62 250 54 250 40 V22" fill="#101013" stroke="#26262C" strokeWidth="2" />
            <ellipse cx="135" cy="22" rx="115" ry="19" fill="#17171B" stroke="#2C2C33" strokeWidth="2" />
            <ellipse cx="135" cy="22" rx="88" ry="13" fill="none" stroke={dropColor} strokeWidth="2" opacity=".5" />
            <ellipse cx="135" cy="20" rx="46" ry="6" fill="#000" opacity=".65" />
          </svg>
          {editing ? (
            <div style={{ width: "100%", marginTop: 18 }}>
              <label style={{ display: "block", fontFamily: F_BODY, fontWeight: 700, fontSize: 12, color: PF.muted, marginBottom: 6 }} htmlFor="pfName">Nome</label>
              <input id="pfName" value={name} onChange={e => setName(e.target.value)} style={{ width: "100%", boxSizing: "border-box", height: 48, padding: "0 14px", borderRadius: 14, background: PF.card, border: `1px solid ${PF.line}`, fontFamily: F_BODY, fontSize: 15, color: PF.text, marginBottom: 12 }} />
              <span style={{ display: "block", fontFamily: F_BODY, fontWeight: 700, fontSize: 12, color: PF.muted, marginBottom: 6 }}>Email</span>
              <div style={{ display: "flex", alignItems: "center", height: 48, padding: "0 14px", borderRadius: 14, background: "rgba(255,255,255,.03)", border: `1px solid ${PF.line}`, fontFamily: F_BODY, fontSize: 15, color: PF.muted, marginBottom: 6 }}>{email}</div>
              <p style={{ margin: "0 0 12px", fontFamily: F_BODY, fontSize: 12, color: PF.muted }}>L'email è quella con cui accedi e non si può cambiare.</p>
              {nameErr && <p role="alert" style={{ margin: "0 0 10px", fontFamily: F_BODY, fontSize: 13, color: "#FF6B5C" }}>{nameErr}</p>}
              <div style={{ display: "flex", gap: 10 }}>
                <button className="press" onClick={() => { setEditing(false); setNameErr(""); }} style={{ flex: 1, height: 48, borderRadius: 16, border: `1px solid ${PF.line2}`, fontFamily: F_BODY, fontWeight: 800, fontSize: 14, color: PF.text }}>Annulla</button>
                <button className="press" aria-label="Salva profilo" onClick={saveName} style={{ flex: 2, height: 48, borderRadius: 16, background: PF.text, fontFamily: F_BODY, fontWeight: 800, fontSize: 14, color: "#000" }}>Salva</button>
              </div>
            </div>
          ) : (
            <>
              {/* 29/11 (Edoardo): sotto il nome niente riga di medaglie; resta solo la matita per cambiare il nome */}
              <div style={{ position: "relative", maxWidth: "100%", margin: "18px 0 0", padding: waiting ? 0 : "0 46px" }}>
                <h2 data-profile-name={waiting ? "waiting" : ""} style={{ margin: 0, fontFamily: F_HEAD, fontStyle: "italic", fontWeight: 700, fontSize: nameSize, lineHeight: 1.1, color: waiting ? PF.muted : PF.text, textAlign: "center", overflowWrap: "anywhere" }}>{waiting ? "Profilo in caricamento…" : account ? account.name : ""}</h2>
                {!waiting && <button className="press" aria-label="Modifica profilo" onClick={() => { setName(account ? account.name : ""); setEditing(true); replayDrop(); }} style={{ position: "absolute", right: 0, top: "50%", marginTop: -20, display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 20, background: PF.key, border: `1px solid ${PF.line}` }}><Icon name="edit" size={17} color={PF.muted} sw={2.2} /></button>}
              </div>
              <div style={{ marginTop: 10, fontFamily: F_BODY, fontSize: 13, fontWeight: 500, color: PF.muted }}>{email}</div>
              {!waiting && <button className="press" data-helmet-edit="" onClick={onHelmet} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", height: 48, marginTop: 18, borderRadius: 16, border: `1px solid ${PF.line2}`, fontFamily: F_BODY, fontWeight: 800, fontSize: 14, color: PF.text }}><Icon name="edit" size={18} color={PF.text} sw={2.2} />Modifica casco</button>}
            </>
          )}
        </div>
      )}
      {!guest && noAbout && <button type="button" className="press" data-about-missing="" onClick={() => setPubPage(true)} style={{ display: "block", width: "100%", textAlign: "left", marginTop: 16, padding: "12px 14px", borderRadius: 16, background: "rgba(245,184,61,.08)", border: "1px solid rgba(245,184,61,.35)", fontFamily: F_BODY, fontSize: 13, color: PF.text, lineHeight: 1.45 }}>Completa il tuo profilo: che tifoso sei e da quanti anni segui la F1</button>}
      {!guest && waiting && <p data-profile-waiting="" role="status" style={{ margin: "16px 0 0", padding: "12px 14px", borderRadius: 16, background: PF.card, border: `1px solid ${PF.line}`, fontFamily: F_BODY, fontSize: 13, color: PF.muted, lineHeight: 1.45 }}>{ACCOUNT_MSG["not-loaded"]}</p>}
      {/* 29/11 (Edoardo): trofei e Premium restano con la grafica di prima */}
      {!guest && !waiting && <div style={{ margin: "22px -20px 0" }}><TrophyCase trophies={trophies} helmet={helmet} defs={trophyList} onOpen={() => setTrophyPage(true)} /></div>}

      <div style={{ margin: "0 -20px" }}>
      <button className="press cta-shine" onClick={onPremium} style={{ position: "relative", overflow: "hidden", display: "block", textAlign: "left", width: "calc(100% - 40px)", margin: "0 20px 22px", padding: 16, borderRadius: 18, background: "rgba(231,179,76,.1)", border: "1px solid rgba(231,179,76,.3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6 }}>
          <Icon name="star" size={16} color={C.gold} />
          <span style={{ fontFamily: F_HEAD, fontWeight: 800, fontSize: 14, color: C.gold }}>{isPremium && trial ? "Prova gratuita Premium" : isPremium ? "Sei B&T Premium" : "Passa a Premium"}</span>
          <div style={{ flexGrow: 1 }} />
          <Icon name="chevron" size={16} color={C.gold} />
        </div>
        <p style={{ margin: 0, fontFamily: F_BODY, fontSize: 12, color: "#D8C8A8", lineHeight: 1.5 }}>{isPremium && trial
          ? `${trialDaysLeft(trial)} giorni rimasti · fino al ${fmtDay(trial.end)}. Poi la prova finisce da sola, senza addebiti.`
          : isPremium ? "Grazie per il supporto: tutti i contenuti esclusivi sono sbloccati."
          : trialUsed ? "Rimuovi la pubblicità e sblocca tutti i contenuti esclusivi B&T." : "Prova gratis per 2 settimane: niente pubblicità e tutti i contenuti esclusivi B&T."}</p>
      </button>
      </div>

      {pfGroups.filter(g => g.rows.length > 0).map((g, gi) => (
        <React.Fragment key={g.title}>
          <div style={{ margin: `${gi ? 26 : 4}px 0 10px 4px`, fontFamily: F_BODY, fontSize: 12, fontWeight: 800, letterSpacing: 1, color: PF.muted, textTransform: "uppercase" }}>{g.title}</div>
          <div data-profile-group={g.title} style={{ borderRadius: 22, background: PF.card, border: `1px solid ${PF.line}`, overflow: "hidden" }}>
            {g.rows.map((r, i) => <PfRow key={r.label} r={r} first={i === 0} />)}
          </div>
        </React.Fragment>
      ))}

      {blocked.length > 0 && <>
        <div style={{ margin: "26px 0 10px 4px", fontFamily: F_BODY, fontSize: 12, fontWeight: 800, letterSpacing: 1, color: PF.muted, textTransform: "uppercase" }}>Utenti bloccati</div>
        <div style={{ borderRadius: 22, background: PF.card, border: `1px solid ${PF.line}`, overflow: "hidden" }}>
          {blocked.map((b, i) => (
            <div key={(b.aid || "") + ":" + b.name} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 64, padding: "0 16px", borderTop: i ? `1px solid ${PF.line}` : "none" }}>
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 12, background: PF.key, flexShrink: 0 }}><Icon name="no" size={18} color={PF.text} /></span>
              <span style={{ flex: 1, minWidth: 0, fontFamily: F_BODY, fontWeight: 700, fontSize: 15, color: PF.text }}>{b.name}</span>
              <button className="press" onClick={() => onUnblock && onUnblock(b)} style={{ height: 40, padding: "0 14px", borderRadius: 12, border: `1px solid ${PF.line2}`, fontFamily: F_BODY, fontWeight: 700, fontSize: 13, color: PF.text }}>Sblocca</button>
            </div>
          ))}
        </div>
      </>}

      <div style={{ marginTop: 26 }}><ChangelogCard releases={CHANGELOG} onOpen={onChangelog} fontHead={F_HEAD} fontBody={F_BODY} colors={{ card: PF.card, border: PF.line, text: PF.text, muted: PF.muted, accent: C.accent }} /></div>

      {onHack && (
        <button className="press" data-hack-open="" onClick={onHack} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 64, marginTop: 26, padding: "0 16px", borderRadius: 20, background: "rgba(52,211,153,.06)", border: "1px solid rgba(52,211,153,.4)", textAlign: "left" }}>
          <span aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 12, background: "rgba(52,211,153,.12)", flexShrink: 0, fontFamily: 'ui-monospace, "Roboto Mono", monospace', fontWeight: 700, fontSize: 14, color: PF.green }}>&gt;_</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontFamily: 'ui-monospace, "Roboto Mono", monospace', fontWeight: 700, fontSize: 14, color: PF.green, letterSpacing: 2 }}>ADMIN</span>
            <span style={{ display: "block", marginTop: 2, fontFamily: F_BODY, fontSize: 12, fontWeight: 500, color: "#D4D4D8" }}>Terminale del box. Hai un codice?</span>
          </span>
          <Icon name="chevron" size={20} color={PF.green} sw={2.2} />
        </button>
      )}
      <div style={{ marginTop: 14, borderRadius: 22, background: PF.card, border: `1px solid ${PF.line}`, overflow: "hidden" }}>
        <button className="press" onClick={guest ? onLogin : onLogout} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 64, padding: "0 16px", textAlign: "left" }}>
          <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 12, background: PF.key, flexShrink: 0 }}><Icon name="logout" size={20} color={PF.text} /></span>
          <span style={{ flex: 1, fontFamily: F_BODY, fontWeight: 700, fontSize: 15, color: PF.text }}>{guest ? "Accedi" : "Esci"}</span>
          <Icon name="chevron" size={20} color={PF.muted} sw={2.2} />
        </button>
      </div>
      {!guest && onExport && (
        <button className="press" data-export-data="" onClick={onExport} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 56, marginTop: 14, padding: "0 16px", borderRadius: 18, background: PF.card, border: `1px solid ${PF.line}`, textAlign: "left" }}>
          <Icon name="download" size={20} color={PF.text} />
          <span style={{ flex: 1, fontFamily: F_BODY, fontWeight: 700, fontSize: 15, color: PF.text }}>Scarica i miei dati</span>
          <Icon name="chevron" size={20} color={PF.muted} sw={2.2} />
        </button>
      )}
      {!guest && (
        <button className="press" data-delete-account="" onClick={() => setConfirmDel(true)} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 56, marginTop: 14, padding: "0 16px", borderRadius: 20, border: "1px solid rgba(255,24,1,.4)", textAlign: "left" }}>
          <Icon name="trash" size={20} color="#FF6B5C" />
          <span style={{ flex: 1, fontFamily: F_BODY, fontWeight: 700, fontSize: 15, color: "#FF6B5C" }}>Elimina account</span>
        </button>
      )}
      <p style={{ textAlign: "center", fontFamily: F_BODY, fontSize: 12, fontWeight: 500, color: PF.muted, lineHeight: "18px", margin: "22px 0 0" }}>{F1_DISCLAIMER}{madeTag()}</p>
      </div>
    </ScrollFadeCol>
      {confirmDel && (
        <DelTrashStage trash={trash} left={left} onUndo={undoDel} undoRef={undoRef}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: "26px 22px 18px", maxWidth: 330, width: "100%", textAlign: "center" }}>
            <Icon name="trash" size={30} color={C.accentInk} />
            <h2 style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 19, color: C.text, margin: "12px 0 8px" }}>Eliminare l'account?</h2>
            <p style={{ fontFamily: F_BODY, fontSize: 13, color: C.muted, lineHeight: 1.6, margin: "0 0 14px" }}>Cancelleremo il tuo profilo, i messaggi che hai scritto in chat, le segnalazioni e i feedback che hai inviato. L'operazione non si può annullare.</p>
            {delSocial ? (
              <p data-del-social={delVia} style={{ margin: "0 0 12px", padding: "10px 12px", borderRadius: 12, background: C.bg, border: `1px solid ${C.border}`, fontFamily: F_BODY, fontSize: 12.5, color: C.text, lineHeight: 1.5, textAlign: "left" }}>Entri con {SOCIAL_NAME[delVia]}: toccando Elimina ti chiederà di confermare con il tuo account {SOCIAL_NAME[delVia]}.</p>
            ) : <>
            <label htmlFor="delPw" style={{ display: "block", textAlign: "left", fontFamily: F_BODY, fontWeight: 600, fontSize: 12, color: C.muted, marginBottom: 6 }}>Per confermare scrivi la tua password</label>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}><input id="delPw" type={showDelPw ? "text" : "password"} value={delPw} onChange={e => { setDelPw(e.target.value); setDelErr(""); }} placeholder="••••••••" style={{ flex: 1, minWidth: 0, padding: "11px 13px", borderRadius: 12, background: C.bg, border: `1px solid ${C.border}`, fontFamily: F_BODY, fontSize: 14, color: C.text, ...(showDelPw ? PW_SHOWN : {}) }} /><PwEye on={showDelPw} onToggle={setShowDelPw} /></div>
            </>}
            {delErr && <p role="alert" style={{ margin: "0 0 10px", fontFamily: F_BODY, fontSize: 12, color: "#ff6b6b", lineHeight: 1.45 }}>{delErr}</p>}
            <DeleteButton busy={delBusy} done={delDone} onClick={doDelete} red={C.accent} />
            <button className="press" disabled={delBusy} onClick={() => { setConfirmDel(false); setDelPw(""); setDelErr(""); }} style={{ display: "block", width: "100%", minHeight: 44, padding: "12px 0", fontFamily: F_BODY, fontWeight: 600, fontSize: 13, color: C.muted }}>Annulla</button>
          </div>
        </DelTrashStage>
      )}
    </>
  );
}

export default ProfiloScreen;
