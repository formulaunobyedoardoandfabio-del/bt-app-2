// Effetti grafici del 15/11 (Edoardo), rifatti a mano senza librerie, solo transform/opacity/canvas:
// - LiveOrb: sfera con due occhi a capsula che seguono il dito e sbattono le palpebre (come "Live Orb", variante Auto
//   bianca; "red" per il pallino rosso). Giro guidato e tre tocchi sulla stessa scheda.
// - TypeText: testo che si scrive da solo con il cursore (terminale a blocco di codice). Il testo intero resta nella
//   pagina (la parte non ancora scritta è trasparente): niente salti e lettori di schermo contenti.
// - ChangelogCard: scheda compatta del registro delle novità, con i bordi che sfumano quando si scorre.
// - VanishCanvas: la password si sbriciola in particelle quando si preme Accedi (come "Devouring details sign in").
// - StreamReply (27/12): la risposta di Enzo arriva una parola alla volta e il fumetto cresce riga per riga.
// - ReadAlong (27/12): una pillola legge una frase parola per parola (il titolo dell'articolo, una volta all'apertura).
// Con "Rimuovi animazioni" (prefers-reduced-motion): niente palpebre, niente scrittura, niente particelle; testo fermo.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Motion from "../logic/motion";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// variant "auto": bianca su sfondo scuro (on="dark"), nera su sfondo chiaro (on="light"); "red": il pallino rosso.
// lookAt {x, y} (punto dello schermo): gli occhi guardano lì invece che il dito (giro guidato).
export function LiveOrb({ size = 120, variant = "auto", on = "dark", interactive = true, blink = true, lookAt = null, label = "Pallino B&T", style, ...rest }) {
  const ref = useRef(null), eyes = useRef(null);
  const [closed, setClosed] = useState(false);
  const lx = lookAt ? Math.round(lookAt.x) : null, ly = lookAt ? Math.round(lookAt.y) : null;
  useEffect(() => {
    if (lx == null) return undefined;
    const id = requestAnimationFrame(() => {
      const el = ref.current, ey = eyes.current;
      if (!el || !ey) return;
      const r = el.getBoundingClientRect(), dx = lx - (r.left + r.width / 2), dy = ly - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / (size * 2)) * size * 0.14;
      ey.style.transform = `translate(${((dx / d) * m).toFixed(1)}px, ${((dy / d) * m).toFixed(1)}px)`;
    });
    return () => cancelAnimationFrame(id);
  });
  useEffect(() => {
    if (!interactive || lx != null) return undefined;
    let raf = 0, px = 0, py = 0;
    const apply = () => {
      raf = 0;
      const el = ref.current, ey = eyes.current;
      if (!el || !ey) return;
      const r = el.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / (size * 2)) * size * 0.14;
      ey.style.transform = `translate(${((dx / d) * m).toFixed(1)}px, ${((dy / d) * m).toFixed(1)}px)`;
    };
    const move = e => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerdown", move); cancelAnimationFrame(raf); };
  }, [interactive, size, lx == null]);
  useEffect(() => {
    if (!blink || reduced()) return undefined;
    let t1 = 0, t2 = 0;
    const loop = () => { t1 = setTimeout(() => { setClosed(true); t2 = setTimeout(() => { setClosed(false); loop(); }, 130); }, 2400 + Math.random() * 2600); };
    loop();
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [blink]);
  const red = variant === "red", black = !red && on === "light";
  const bg = red ? "radial-gradient(circle at 34% 28%, #FF8A80 0%, #F2261B 36%, #C00700 72%, #7A0400 100%)"
    : black ? "radial-gradient(circle at 34% 28%, #5A5A63 0%, #2A2A30 38%, #121216 74%, #050506 100%)"
    : "radial-gradient(circle at 34% 28%, #FFFFFF 0%, #F4F4F6 42%, #D9D9DF 78%, #B4B4BE 100%)";
  const ew = Math.max(3, size * 0.085), eh = size * 0.25;
  return (
    <div ref={ref} data-live-orb={variant} role="img" aria-label={label} {...rest}
      style={{ width: size, height: size, borderRadius: "50%", background: bg, position: "relative", flexShrink: 0, boxShadow: red ? `0 ${size * 0.06}px ${size * 0.28}px rgba(225,6,0,.45)` : black ? `0 ${size * 0.05}px ${size * 0.2}px rgba(0,0,0,.28)` : `0 ${size * 0.06}px ${size * 0.28}px rgba(255,255,255,.16)`, ...style }}>
      <div ref={eyes} data-orb-eyes="" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: size * 0.13, transition: reduced() ? "none" : "transform 160ms ease-out" }}>
        {[0, 1].map(k => <span key={k} style={{ width: ew, height: eh, borderRadius: ew, background: red || black ? "#FFFFFF" : "#0B0B0D", transform: `scaleY(${closed ? 0.12 : 1})`, transition: "transform 110ms ease-in-out" }} />)}
      </div>
    </div>
  );
}

// 16/11 (Edoardo: "metti questo codice al posto del logo B&T con la scritta Sector 4", RevealText di 21st.dev): ogni
// lettera sale con una molla, una dopo l'altra (letterDelay); finito, ci passa sopra una copia nel colore overlay
// (overlayDelay tra le lettere, overlayDuration ciascuna) che poi sparisce. Col dito o il mouse sopra la copia ripassa.
// Solo transform/opacity; con "Rimuovi animazioni" la scritta è ferma e niente copia.
const REVEAL_CSS = "@keyframes rtIn{0%{transform:translateY(70%) scale(.6);opacity:0}60%{transform:translateY(-8%) scale(1.06);opacity:1}100%{transform:none;opacity:1}}"
  + "@keyframes rtFlash{0%{opacity:0}35%{opacity:1}100%{opacity:0}}.rt-l{display:inline-block;position:relative;animation:rtIn var(--rt-spring) cubic-bezier(.3,1.4,.5,1) both}"
  + ".rt-o{position:absolute;left:0;top:0;opacity:0;animation:rtFlash var(--rt-dur) ease-out both}@media (prefers-reduced-motion: reduce){.rt-l{animation:none}.rt-o{display:none}}";
export function RevealText({ text, color = "#fff", overlay = "#E10600", size = 20, font = "inherit", weight = 900, italic = true, letterDelay = 0.08, overlayDelay = 0.05, overlayDuration = 0.4, springDuration = 600, style, ...rest }) {
  const [pass, setPass] = useState(0);   // ogni ripassata della copia colorata
  const chars = Array.from(String(text || ""));
  const start = chars.length * letterDelay + springDuration / 1000 * 0.5;   // la prima copia parte quando le lettere sono salite
  return (
    <span data-reveal-text="" aria-label={text} onPointerEnter={() => setPass(n => n + 1)} onPointerDown={() => setPass(n => n + 1)}
      style={{ display: "inline-flex", whiteSpace: "pre", fontFamily: font, fontWeight: weight, fontStyle: italic ? "italic" : "normal", fontSize: size, lineHeight: 1, color, "--rt-spring": springDuration + "ms", "--rt-dur": overlayDuration + "s", ...style }} {...rest}>
      <style>{REVEAL_CSS}</style>
      {chars.map((ch, i) => (
        <span key={i} aria-hidden="true" className="rt-l" data-reveal-letter="" style={{ animationDelay: i * letterDelay + "s" }}>
          {ch === " " ? " " : ch}
          <span key={pass} className="rt-o" style={{ color: overlay, animationDelay: (pass ? 0 : start) + i * overlayDelay + "s" }}>{ch === " " ? " " : ch}</span>
        </span>
      ))}
    </span>
  );
}

// 16/11 (Edoardo: "usa questo codice per la parola sector 4", RollingText di animate-ui, rifatto senza librerie): quando
// la parola cambia, ogni lettera vecchia gira in su e sparisce mentre la nuova arriva da sotto, una dopo l'altra
// (stagger). Prima di fermarsi ogni lettera nuova mostra qualche carattere a caso nel colore accent (consiglio di Gemini).
// ghosts: le parole possibili, invisibili una sopra l'altra, così la scritta occupa sempre lo stesso spazio.
// Solo transform/opacity; con "Rimuovi animazioni" la parola nuova c'è subito, intera e ferma.
const ROLL_CSS = "@keyframes rlIn{0%{transform:rotateX(-90deg);opacity:0}55%{opacity:1}100%{transform:rotateX(0deg);opacity:1}}"
  + "@keyframes rlOut{0%{transform:rotateX(0deg);opacity:1}100%{transform:rotateX(90deg);opacity:0}}"
  + ".rl-c{display:inline-grid;perspective:240px}.rl-c>span{grid-area:1/1;transform-origin:50% 50% -.32em;backface-visibility:hidden}"
  + ".rl-in{animation:rlIn var(--rl-dur) cubic-bezier(.2,.85,.25,1.15) both}.rl-out{animation:rlOut var(--rl-dur) ease-in both}"
  + "@media (prefers-reduced-motion: reduce){.rl-in{animation:none}.rl-out{display:none}}";
const ROLL_GLYPHS = "ABCDEFGHJKLNPRSTUVXYZ0123456789#$%&";
const ROLL_TICK = 50;
export function RollingText({ text, accent = "#E10600", color = "#fff", size = 20, font = "inherit", weight = 900, italic = true, delay = 0, stagger = 0.06, duration = 0.5, scramble = true, ghosts = null, style, ...rest }) {
  const t = String(text == null ? "" : text);
  const [pair, setPair] = useState({ to: t, from: "", n: 0 });
  if (pair.to !== t) setPair({ to: t, from: pair.to, n: pair.n + 1 });   // parola nuova: la vecchia esce, la nuova entra
  const still = reduced() || !scramble;
  const chars = Array.from(pair.to), old = Array.from(pair.from), n = pair.n;
  const settleAt = i => (delay + i * stagger + duration * 0.55) * 1000;   // ms: da qui la lettera i resta quella vera
  const total = settleAt(Math.max(0, chars.length - 1));
  const [clock, setClock] = useState({ n: -1, ms: 0 });
  useEffect(() => {
    if (still) return undefined;
    const t0 = performance.now();
    const id = setInterval(() => { const ms = performance.now() - t0; setClock({ n, ms }); if (ms > total) clearInterval(id); }, ROLL_TICK);
    return () => clearInterval(id);
  }, [n, still]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {   // finito il giro, via le lettere vecchie (altrimenti tengono il loro spazio)
    if (!pair.from) return undefined;
    const id = setTimeout(() => setPair(p => (p.n === n ? { ...p, from: "" } : p)), (delay + Math.max(chars.length, old.length) * stagger + duration) * 1000 + 60);
    return () => clearTimeout(id);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  const ms = still ? Infinity : clock.n === n ? clock.ms : 0;
  const step = Math.floor(ms / ROLL_TICK), settled = ms > total;
  const line = (
    <span aria-hidden="true" style={{ display: "inline-flex", ...(ghosts && ghosts.length ? { position: "absolute", left: 0, top: 0 } : {}) }}>
      {Array.from({ length: Math.max(chars.length, old.length) }, (_, i) => {
        const ch = chars[i] || "", o = old[i] || "", d = delay + i * stagger + "s";
        const live = !!ch && ch !== " " && ms < settleAt(i);
        const shown = ch === " " ? " " : live ? ROLL_GLYPHS[(i * 7 + step * 5 + n * 3) % ROLL_GLYPHS.length] : ch;
        return (
          <span key={i} className="rl-c">
            {o && <span key={"o" + n} className="rl-out" style={{ animationDelay: d }}>{o === " " ? " " : o}</span>}
            {ch && <span key={"i" + n} className="rl-in" data-roll-in="" style={{ animationDelay: d, color: live ? "var(--rl-accent)" : undefined }}>{shown}</span>}
          </span>
        );
      })}
    </span>
  );
  return (
    <span data-rolling-text={pair.to} data-rolling-settled={settled ? "1" : "0"} aria-label={pair.to}
      style={{ position: "relative", display: "inline-grid", whiteSpace: "pre", fontFamily: font, fontWeight: weight, fontStyle: italic ? "italic" : "normal", fontSize: size, lineHeight: 1, color, "--rl-dur": duration + "s", "--rl-accent": accent, ...style }} {...rest}>
      <style>{ROLL_CSS}</style>
      {(ghosts || []).map(g => <span key={"g" + g} aria-hidden="true" style={{ gridArea: "1/1", visibility: "hidden" }}>{g}</span>)}
      {line}
    </span>
  );
}

export function TypeText({ text, cps = 70, cursorColor = "currentColor", onDone }) {
  const [n, setN] = useState(() => (reduced() ? text.length : 0));
  useEffect(() => {
    if (n >= text.length) { if (onDone) onDone(); return undefined; }
    const id = setTimeout(() => setN(v => Math.min(text.length, v + Math.max(1, Math.round(cps / 30)))), 1000 / 30);
    return () => clearTimeout(id);
  }, [n, text]);
  const done = n >= text.length;
  return (
    <>
      {text.slice(0, n)}
      {!done && <span aria-hidden="true" data-type-cursor="" style={{ display: "inline-block", width: "0.55em", height: "1.05em", verticalAlign: "text-bottom", background: cursorColor, opacity: .85 }} />}
      <span style={{ color: "transparent" }}>{text.slice(n)}</span>
    </>
  );
}

// Parole e spazi della frase così come sono (a capo compresi): il testo nella pagina resta identico all'originale.
const splitWords = s => String(s == null ? "" : s).split(/(\s+)/).filter(Boolean);
const isSpace = t => /^\s+$/.test(t);

// 27/12 (disegno "Streaming reply" di designbookmark.com/motion, molle di src/logic/motion.js): il fumetto entra salendo
// di 14 px (molla 300 22), poi ogni parola sale di 6 px e compare (molla 340 26), una ogni 0,07 s; con tante parole
// l'intervallo si accorcia così l'ultima parte entro STREAM_CAP (tutta la risposta in circa 2,5 s). Il fumetto ha già la
// sua misura finale (il testo intero c'è dall'inizio, trasparente: sotto niente salta e i lettori di schermo lo leggono
// una volta): cresce solo lo sfondo, uno strato che si allarga con scale (molle 260 26) dalla pillola della prima parola
// alle righe già scritte. Il testo non si deforma mai. Niente sfocatura dell'originale (solo transform e opacity).
// mark (27/12, come la ricerca AI di Google): il pezzo iniziale del testo che risponde alla domanda; finita la scrittura un
// evidenziatore blu lo passa da sinistra a destra (uno strato per parola, scaleX) e resta anche nei messaggi vecchi.
// live = false (o "Rimuovi animazioni"): il testo normale, come prima. Finita, la parola resta uno span senza stili.
const STREAM_GAP = 0.07, STREAM_CAP = 2.2, STREAM_START = 0.12, MARK_BG = "#27379B";
export function StreamReply({ text, live = true, mark = "", style = {}, className, ...rest }) {
  const on = live && !Motion.reduced();
  const was = useRef(false), root = useRef(null), bg = useRef(null);
  if (on) was.current = true;   // passata in streaming: niente seconda entrata quando diventa un messaggio vecchio
  const key = mark && String(text).startsWith(mark) ? mark : "";
  const words = useMemo(() => {
    let at = 0;
    return splitWords(text).map((t, i) => {
      const from = at;
      at += t.length;
      if (isSpace(t)) return t;
      return <span key={i} data-stream-word="" style={{ display: "inline-block", position: from < key.length ? "relative" : undefined }}>
        {from < key.length && <i aria-hidden="true" data-stream-mark="" style={{ position: "absolute", left: -2, right: at < key.length ? "-.34em" : -2, top: 0, bottom: 0, zIndex: -1, background: MARK_BG, transform: "scaleX(0)", transformOrigin: "0 50%" }} />}{t}</span>;
    });
  }, [text, key]);
  useLayoutEffect(() => {
    const el = root.current;
    if (!on || !el) return undefined;
    const ws = [...el.querySelectorAll("[data-stream-word]")], n = ws.length;
    const gap = n > 1 ? Math.min(STREAM_GAP, STREAM_CAP / (n - 1)) : STREAM_GAP;
    const cs = getComputedStyle(el), pb = parseFloat(cs.paddingBottom) || 0;
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + el.offsetWidth - el.clientWidth;
    // fin dove arriva lo sfondo per mostrare la riga della parola w (frazione dell'altezza finale)
    const lineEnd = w => (el.clientTop + w.offsetTop + w.offsetHeight + pb + el.offsetHeight - el.clientHeight - el.clientTop) / (el.offsetHeight || 1);
    const E = Motion.S(0, 300, 22), Wx = Motion.S(1, 260, 26), Hy = Motion.S(1, 260, 26), ss = ws.map(() => Motion.S(0, 340, 26));
    if (n) { Wx.x = Wx.t = Math.min(1, (ws[0].offsetWidth + padX) / (el.offsetWidth || 1)); Hy.x = Hy.t = Math.min(1, lineEnd(ws[0])); }
    E.t = 1;
    let clock = 0, next = 0, done = false;
    const f = v => v.toFixed(3), springs = [E, Wx, Hy, ...ss];
    ws.forEach(w => { w.style.opacity = "0"; w.style.transform = "translateY(6px)"; });
    el.setAttribute("data-stream", "run");
    const render = () => {
      if (done) return;
      if (next >= n && springs.every(Motion.settled)) {   // arrivato: via gli stili, resta il fumetto normale
        done = true;
        el.style.opacity = ""; el.style.transform = "";
        if (bg.current) bg.current.style.transform = "";
        ws.forEach(w => { w.style.opacity = ""; w.style.transform = ""; });
        el.setAttribute("data-stream", "done");
        const ms = [...el.querySelectorAll("[data-stream-mark]")], each = Math.min(70, 900 / (ms.length || 1));
        ms.forEach((m, i) => { m.style.transition = `transform ${each}ms linear ${Math.round(i * each)}ms`; m.style.transform = "scaleX(1)"; });
        return;
      }
      el.style.opacity = f(Motion.clamp(E.x, 0, 1));
      el.style.transform = `translateY(${((1 - E.x) * 14).toFixed(2)}px)`;
      if (bg.current) bg.current.style.transform = `scale(${f(Wx.x)}, ${f(Hy.x)})`;
      for (let i = 0; i < next; i++) { const s = ss[i]; ws[i].style.opacity = f(Motion.clamp(s.x, 0, 1)); ws[i].style.transform = `translateY(${((1 - s.x) * 6).toFixed(2)}px)`; }
    };
    const off = Motion.register({
      springs, render,
      frame(dt) {
        clock += dt;
        while (next < n && clock >= STREAM_START + next * gap) {
          Wx.t = 1; ss[next].t = 1; Hy.t = Math.max(Hy.t, Math.min(1, lineEnd(ws[next])));
          next += 1;
        }
        springs.forEach(s => Motion.step(s, dt));
      },
      busy: () => next < n || !springs.every(Motion.settled),
    });
    return () => {
      off();
      el.style.opacity = ""; el.style.transform = ""; el.removeAttribute("data-stream");
      ws.forEach(w => { w.style.opacity = ""; w.style.transform = ""; });
    };
  }, [on, text]);
  if (!on) return <div ref={root} {...rest} className={was.current ? undefined : className} style={style}>{key ? <><span data-stream-key="" style={{ background: MARK_BG, padding: "1px 2px", margin: "0 -2px", WebkitBoxDecorationBreak: "clone", boxDecorationBreak: "clone" }}>{key}</span>{text.slice(key.length)}</> : text}</div>;
  const bw = parseFloat(String(style.border || "0")) || 0;   // il bordo lo disegna lo strato dello sfondo
  return (
    <div ref={root} {...rest} style={{ ...style, position: "relative", isolation: "isolate", background: "none", border: `${bw}px solid transparent` }}>
      <span ref={bg} aria-hidden="true" data-stream-bg="" style={{ position: "absolute", left: -bw, top: -bw, right: -bw, bottom: -bw, zIndex: -1, boxSizing: "border-box", background: style.background, border: style.border, borderRadius: style.borderRadius, transformOrigin: "0 0", pointerEvents: "none" }} />
      {words}
    </div>
  );
}

// 27/12 (disegno "Read along" di designbookmark.com/motion, molle di src/logic/motion.js): una pillola passa dietro la
// parola che si sta leggendo, una volta sola: resta 0,2 s più 0,035 s per lettera su ogni parola; le parole lette prendono
// il colore normale, quella sotto la pillola il colore `now`, le altre `todo`. I due bordi della pillola sono molle
// diverse (520 40 quello davanti, 210 26 quello dietro: si allunga mentre viaggia), più l'altezza (600 48) e l'opacità
// (300 30); a capo si chiude e si riapre sulla riga nuova. Finita la frase la pillola sparisce e tutte le parole hanno il
// colore normale. Solo transform e opacity: la pillola è fatta di due tappi tondi e un centro allargato con
// scaleX (gli angoli restano tondi), spostata con translate. 27/12 (Edoardo: "un problema inerente all'animazione"): il centro era
// largo 1 px e con lo zoom o gli schermi a 1,25 il browser lo arrotondava: allargato con scaleX restava corto e prima del
// tappo destro si vedeva un taglio. Ora è largo 100 px e i pezzi si sovrappongono di 1 px. Con "Rimuovi animazioni" niente pillola: il testo normale.
const READ_MID = 100, READ_PAD = 0.12, READ_H = 1.3, READ_R = 0.34;   // em: margine della pillola oltre la parola, altezza, raggio
export function ReadAlong({ text, as: Tag = "span", pill = "#fff", now = "#000", todo = "#888", delay = 0.45, style = {}, ...rest }) {
  const still = Motion.reduced();
  const root = useRef(null), pillEl = useRef(null), played = useRef(false);
  const words = useMemo(() => splitWords(text).map((t, i) => (isSpace(t) ? t : <span key={i} data-read-word="" style={{ position: "relative" }}>{t}</span>)), [text]);
  useLayoutEffect(() => {
    const el = root.current, pe = pillEl.current;
    if (still || !el || !pe) return undefined;
    const ws = [...el.querySelectorAll("[data-read-word]")], n = ws.length, parts = [...pe.children];
    pe.style.opacity = "0";
    if (played.current || !n) { el.setAttribute("data-read", "done"); return undefined; }   // già letta: resta ferma
    const L = Motion.S(0, 520, 40), R = Motion.S(0, 520, 40), Y = Motion.S(0, 600, 48), O = Motion.S(0, 300, 30);
    const springs = [L, R, Y, O];
    let at = -1, wait = delay, lineTop = null, end = false, done = false, em = 16;
    const dwell = i => 0.2 + ws[i].textContent.length * 0.035;
    const paint = () => ws.forEach((w, k) => { w.style.color = k < at ? "" : k === at ? now : todo; });
    const show = () => {
      paint();
      em = parseFloat(getComputedStyle(el).fontSize) || 16;
      const w = ws[at], p = em * READ_PAD;
      const b = { l: w.offsetLeft - p, r: w.offsetLeft + w.offsetWidth + p, top: w.offsetTop + (w.offsetHeight - em * READ_H) / 2 };
      O.t = 1;
      const forward = b.l >= L.t;
      if (lineTop === null || Math.abs(b.top - lineTop) > 2 || O.x < 0.05) { L.x = L.t = b.l; R.x = b.l; Y.x = Y.t = b.top; }   // riga nuova: si apre dal bordo sinistro della parola
      lineTop = b.top;
      Motion.tune(forward ? R : L, 520, 40);   // il bordo davanti è svelto
      Motion.tune(forward ? L : R, 210, 26);   // quello dietro resta indietro: la pillola si allunga
      L.t = b.l; R.t = b.r; Y.t = b.top;
    };
    const render = () => {
      if (done) return;
      if (end && O.x < 0.5) ws.forEach(w => { w.style.color = ""; });   // la pillola se ne va: tutte col colore normale
      if (end && springs.every(Motion.settled)) { done = true; played.current = true; pe.style.opacity = "0"; el.setAttribute("data-read", "done"); return; }
      const w = Math.max(0, R.x - L.x), rad = READ_R * em, k = rad > 0 ? Math.min(1, w / (2 * rad)) : 1, cw = rad * k;
      pe.style.transform = `translate(${L.x.toFixed(2)}px, ${Y.x.toFixed(2)}px)`;
      pe.style.opacity = Motion.clamp(O.x, 0, 1).toFixed(3);
      parts[0].style.transform = `scaleX(${k.toFixed(4)})`;
      const over = Math.min(1, cw);   // i tappi coprono un pezzetto del centro: nessuna fessura
      parts[1].style.transform = `translateX(${(cw - over).toFixed(2)}px) scaleX(${(Math.max(0, w - 2 * (cw - over)) / READ_MID).toFixed(5)})`;
      parts[2].style.transform = `translateX(${(w - cw).toFixed(2)}px) scaleX(${k.toFixed(4)})`;
    };
    ws.forEach(w => { w.style.color = todo; });
    el.setAttribute("data-read", "run");
    const off = Motion.register({
      springs, render,
      frame(dt) {
        if (!end && (wait -= dt) <= 0) {
          if (at === n - 1) { end = true; O.t = 0; }
          else { at += 1; wait = dwell(at); show(); }
        }
        springs.forEach(s => Motion.step(s, dt));
      },
      busy: () => !end || !springs.every(Motion.settled),
    });
    return () => { off(); if (!played.current) ws.forEach(w => { w.style.color = ""; }); };
  }, [still, text]);
  if (still) return <Tag {...rest} style={style}>{text}</Tag>;
  const cap = { position: "absolute", left: 0, top: 0, width: READ_R + "em", height: "100%", background: pill, transformOrigin: "0 0" };
  return (
    <Tag ref={root} {...rest} style={{ ...style, position: "relative" }}>
      <span ref={pillEl} aria-hidden="true" data-read-pill="" style={{ position: "absolute", left: 0, top: 0, width: 0, height: READ_H + "em", pointerEvents: "none" }}>
        <span style={{ ...cap, borderRadius: `${READ_R}em 0 0 ${READ_R}em` }} />
        <span style={{ ...cap, width: READ_MID }} />
        <span style={{ ...cap, borderRadius: `0 ${READ_R}em ${READ_R}em 0` }} />
      </span>
      {words}
    </Tag>
  );
}

// 27/12 (disegni "Springy input" e "Ghost suggestion" di designbookmark.com/motion, molle di src/logic/motion.js): il
// campo dove si scrive a Enzo. Il campo vero resta (scrittura, selezione, incolla, tastiera, lettori di schermo) ma il suo
// testo è trasparente: sotto c'è uno specchio con uno span per lettera. Le lettere nuove atterrano con un rimbalzo (se
// incolli arrivano a onda), quelle cancellate volano via, all'invio salgono tutte; il cursore è una molla (700 32) che si
// allunga con la velocità; l'etichetta sale sopra il testo (420 26); Invio a vuoto fa tremare il campo (700 10).
// suggest(testo) = il pezzo che manca ("" = niente): dopo una pausa compare in grigio col tasto accanto (520 24); Tab o un
// tocco lo accettano e le lettere si accendono una alla volta con un saltino (520 16). Solo transform e opacity (niente
// sfocatura dell'originale); con "Rimuovi animazioni" le stesse cose ferme. flying = testo appena inviato.
const SPRING_CSS = ".bt-ch{display:inline-block;transform-origin:50% 80%;white-space:pre}"
  + ".bt-ch.in{animation:btChIn .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--d,0ms)}"
  + ".bt-ch.out{position:absolute;top:0;animation:btChOut .34s cubic-bezier(.5,0,.75,0) forwards}"
  + ".bt-ch.fly{position:absolute;top:0;animation:btChFly .42s cubic-bezier(.5,0,.75,0) forwards;animation-delay:var(--d,0ms)}"
  + "@keyframes btChIn{0%{transform:translateY(14px) rotate(-16deg) scale(.5);opacity:0}55%{transform:translateY(-3px) rotate(4deg) scale(1.1);opacity:1}80%{transform:translateY(1px) rotate(-1deg) scale(.98)}100%{transform:none}}"
  + "@keyframes btChOut{to{transform:translateY(-18px) rotate(20deg) scale(.5);opacity:0}}"
  + "@keyframes btChFly{to{transform:translateY(-28px) scale(.6);opacity:0}}"
  + ".bt-caret.blink{animation:btCaret 1s steps(1) infinite}@keyframes btCaret{50%{opacity:0}}"
  + "[data-spring-field]::selection{background:rgba(255,255,255,.24);color:transparent}"
  + "@media (prefers-reduced-motion: reduce){.bt-ch.in,.bt-caret.blink{animation:none}}";
let segmenter;
const graphemes = s => {   // una faccina è una "lettera" sola, anche se è fatta di più pezzi
  if (segmenter === undefined) segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("it", { granularity: "grapheme" }) : null;
  return segmenter ? [...segmenter.segment(s)].map(x => x.segment) : Array.from(s);
};
const LOTS = 160;   // testo lungo incollato: niente animazione lettera per lettera
export function SpringInput({ value, onChange, label, suggest = null, canSend = false, flying = false, disabled = false, font = "inherit", size = 15, color = "#fff", muted = "#8E8E96", ghost = "#77777f", back = "#1c1c21", style = {}, inputProps = {} }) {
  const [offer, setOffer] = useState("");
  const root = useRef(null), inp = useRef(null), layer = useRef(null), typed = useRef(null), dim = useRef(null), caret = useRef(null), lab = useRef(null), chip = useRef(null);
  const st = useRef(null), live = useRef({});
  live.current = { value, onChange, suggest, canSend, flying };
  const keys = useMemo(() => { try { return window.matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (e) { return false; } }, []);
  if (!st.current) st.current = { chars: [], spans: [], ghost: [], hops: [], clock: 0, scroll: 0, hold: 0, focused: false, offered: false, adopt: false, kick: () => {}, tm: 0, idle: 0 };
  const glyph = ch => (ch === " " ? "\u00a0" : ch);
  const atEnd = () => { const el = inp.current; return !!el && el.selectionStart === el.selectionEnd && el.selectionEnd === el.value.length; };
  const dropGhost = () => {
    const s = st.current;
    s.ghost.forEach(g => g.el.remove()); s.ghost = [];
    if (s.offered) { s.offered = false; setOffer(""); }
  };
  const accept = () => {
    const s = st.current;
    if (!s.offered || !s.ghost.length) return;
    s.adopt = true;
    live.current.onChange(live.current.value + s.ghost.map(g => g.ch).join(""));
  };
  const moved = () => {
    const s = st.current, c = caret.current;
    clearTimeout(s.idle);
    if (c) c.classList.remove("blink");
    s.idle = setTimeout(() => { if (caret.current && st.current.focused) caret.current.classList.add("blink"); }, 550);
    s.kick();
  };
  // Il giro delle molle: gira solo mentre qualcosa si muove (kick lo riaccende).
  useLayoutEffect(() => {
    const s = st.current, still = Motion.reduced();
    const C = Motion.S(0, 700, 32), L = Motion.make(live.current.value ? 1 : 0, 420, 26), K = Motion.make(0, 520, 24), H = Motion.make(0, 700, 10);
    s.shake = () => { if (!still) { H.v += 420; s.kick(); } };
    s.press = () => { if (!still) K.v = -9; };
    const target = () => {
      const el = inp.current, n = s.spans.length;
      if (!el || !n) return 0;
      let i = 0, len = 0;
      const pos = el.selectionEnd == null ? el.value.length : el.selectionEnd;
      while (i < n && len < pos) { len += s.chars[i].length; i += 1; }
      const last = s.spans[n - 1];
      return i < n ? s.spans[i].offsetLeft : last.offsetLeft + last.offsetWidth;
    };
    const boxW = () => (layer.current ? layer.current.parentElement.clientWidth : 0);
    let want = 0;
    const render = () => {
      if (!layer.current || !inp.current) return;
      const w = boxW();
      want = performance.now() < s.hold ? s.scroll : Math.max(0, C.t - w + 6);
      s.scroll = still || Math.abs(want - s.scroll) < 0.3 ? want : s.scroll + (want - s.scroll) * 0.25;
      layer.current.style.transform = `translateX(${(-s.scroll).toFixed(2)}px)`;
      if (Math.abs(inp.current.scrollLeft - s.scroll) > 0.5) inp.current.scrollLeft = s.scroll;
      const stretch = still ? 0 : Math.min(Math.abs(C.v) / 80, 7), sel = inp.current.selectionStart !== inp.current.selectionEnd;
      caret.current.style.transform = `translateX(${Math.max(-2, C.x - s.scroll - (C.v > 0 ? stretch : 0)).toFixed(2)}px) scaleX(${(1 + stretch / 2).toFixed(3)})`;
      caret.current.style.visibility = s.focused && !sel ? "visible" : "hidden";
      lab.current.style.transform = `translateY(${(-13 * L.x).toFixed(2)}px) scale(${(1 - 0.3 * L.x).toFixed(4)})`;
      root.current.style.transform = H.x || H.v ? `translateX(${H.x.toFixed(2)}px)` : "";
      s.ghost.forEach(g => { g.el.style.opacity = Motion.clamp(g.o.x, 0, 1).toFixed(3); });
      s.hops.forEach(h => { h.el.style.transform = `translateY(${h.y.x.toFixed(2)}px)`; });
      const k = Motion.clamp(K.x, -0.2, 1.2), b = chip.current;
      if (b) {
        const g = s.ghost[s.ghost.length - 1], end = g ? g.el.offsetLeft + g.el.offsetWidth - s.scroll : s.chipX || 0;
        s.chipX = Math.max(0, Math.min(end + 6, w - b.offsetWidth));
        b.style.transform = `translateX(${s.chipX.toFixed(1)}px)`;
        b.style.opacity = Motion.clamp(k, 0, 1).toFixed(3);
        b.style.visibility = s.offered || k > 0.02 ? "visible" : "hidden";
        b.firstChild.style.transform = `scale(${(0.6 + 0.4 * Motion.clamp(k, 0, 1.2)).toFixed(4)})`;
      }
    };
    const springs = [C, L, K, H];
    const waiting = () => s.ghost.some(g => !g.on || !Motion.settled(g.o)) || s.hops.some(h => !h.on || !Motion.settled(h.y));
    const off = Motion.register({
      render,
      frame(dt) {
        s.clock += dt;
        C.t = target(); L.t = s.focused || live.current.value ? 1 : 0; K.t = s.offered ? 1 : 0;
        if (still) [C, L, K].forEach(x => { x.x = x.t; x.v = 0; }); else springs.forEach(x => Motion.step(x, dt));
        s.ghost.forEach(g => {
          if (!g.on && (still || s.clock >= g.at)) { g.on = true; g.o.t = 1; if (still) g.o.x = 1; }
          Motion.step(g.o, dt);
        });
        s.hops.forEach(h => {
          if (!h.on && s.clock >= h.at) { h.on = true; h.el.style.color = color; h.y.v = -70; }
          Motion.step(h.y, dt);
        });
        if (s.hops.length && !s.hops.some(h => !h.on || !Motion.settled(h.y))) { s.hops.forEach(h => { h.el.style.transform = ""; }); s.hops = []; }
      },
      busy: () => {
        const on = !springs.every(Motion.settled) || waiting() || Math.abs(want - s.scroll) >= 0.3 || performance.now() < s.hold;
        if (!on) springs.forEach(x => { x.x = x.t; x.v = 0; });
        return on;
      },
    });
    s.kick = Motion.wake;
    const onSel = () => { if (document.activeElement === inp.current) { if (s.offered && !atEnd()) dropGhost(); moved(); } };
    document.addEventListener("selectionchange", onSel);
    return () => { off(); document.removeEventListener("selectionchange", onSel); clearTimeout(s.tm); clearTimeout(s.idle); };
  }, []);
  // Lo specchio segue il campo: si tocca solo il pezzo cambiato.
  useLayoutEffect(() => {
    const s = st.current, still = Motion.reduced(), next = graphemes(value), prev = s.chars;
    let a = 0; while (a < prev.length && a < next.length && prev[a] === next[a]) a += 1;
    let b = 0; while (b < prev.length - a && b < next.length - a && prev[prev.length - 1 - b] === next[next.length - 1 - b]) b += 1;
    if (a === prev.length && a === next.length) return;
    const gone = s.spans.splice(a, prev.length - a - b), ins = next.slice(a, next.length - b), ref = s.spans[a] || null;
    if (still || gone.length > LOTS) gone.forEach(el => el.remove());
    else if (gone.length) {
      const lefts = gone.map(el => el.offsetLeft), up = !next.length && live.current.flying;
      gone.forEach((el, i) => { el.style.left = lefts[i] + "px"; el.style.transform = ""; el.style.setProperty("--d", (up ? Math.min(i, 30) * 16 : 0) + "ms"); el.className = "bt-ch " + (up ? "fly" : "out"); });
      if (up) s.hold = performance.now() + 440 + Math.min(gone.length, 30) * 16;
      setTimeout(() => gone.forEach(el => el.remove()), up ? 460 + Math.min(gone.length, 30) * 16 : 360);
    }
    s.hops = s.hops.filter(h => !gone.includes(h.el));
    const same = (x, y) => x.toLocaleLowerCase() === y.toLocaleLowerCase();
    if (s.adopt && ins.length === s.ghost.length) {   // suggerimento accettato: le sue lettere diventano testo
      s.press();
      s.ghost.forEach((g, i) => {
        typed.current.appendChild(g.el); s.spans.push(g.el); g.el.style.opacity = "";
        if (still) g.el.style.color = color; else s.hops.push({ el: g.el, y: Motion.S(0, 520, 16), at: s.clock + i * 0.016, on: false });
      });
      s.ghost = []; s.offered = false; setOffer("");
      const el = inp.current;
      if (el) { el.focus({ preventScroll: true }); el.setSelectionRange(value.length, value.length); }
    } else {
      const through = s.offered && a === prev.length && ins.length > 0 && ins.length < s.ghost.length && ins.every((ch, i) => same(ch, s.ghost[i].ch));
      if (through) { s.ghost.splice(0, ins.length).forEach(g => g.el.remove()); setOffer(s.ghost.map(g => g.ch).join("")); }
      else dropGhost();
      const fresh = ins.map((ch, i) => {
        const el = document.createElement("span");
        el.className = still || ins.length > LOTS ? "bt-ch" : "bt-ch in";
        el.textContent = glyph(ch); el.style.color = color; el.style.setProperty("--d", Math.min(i, 30) * 18 + "ms");
        typed.current.insertBefore(el, ref);
        return el;
      });
      s.spans.splice(a, 0, ...fresh);
      clearTimeout(s.tm);
      if (!through && live.current.suggest && value) s.tm = setTimeout(() => {
        const rest = live.current.suggest ? live.current.suggest(live.current.value) : "";
        if (!rest || !s.focused || s.offered || !atEnd() || !dim.current) return;
        s.ghost = graphemes(rest).map((ch, i) => {
          const el = document.createElement("span");
          el.className = "bt-ch"; el.textContent = glyph(ch); el.style.color = ghost; el.style.opacity = "0"; el.style.transition = "color .18s ease";
          dim.current.appendChild(el);
          return { el, ch, o: Motion.make(0, 300, 30), at: s.clock + i * 0.008, on: false };
        });
        s.offered = true; setOffer(rest); s.kick();
      }, 320);
    }
    s.adopt = false;
    s.chars = next;
    moved();
  }, [value]);
  const text = { fontFamily: font, fontSize: size, fontWeight: 500, lineHeight: "24px", letterSpacing: 0, fontKerning: "none", fontVariantLigatures: "none" };
  return (
    <div ref={root} data-spring-input="" style={{ position: "relative", minWidth: 0, height: 44, ...style }}>
      <style>{SPRING_CSS}</style>
      <span ref={lab} aria-hidden="true" data-spring-label="" style={{ position: "absolute", left: 0, top: 10, fontFamily: font, fontSize: size, lineHeight: "24px", color: muted, transformOrigin: "left top", pointerEvents: "none", whiteSpace: "nowrap" }}>{label}</span>
      <div style={{ position: "absolute", left: 0, right: 0, top: 15, height: 24 }}>
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, clipPath: "inset(-44px 0 -8px 0)", pointerEvents: "none" }}>
          <div ref={layer} data-spring-text="" style={{ position: "absolute", left: 0, top: 0, height: 24, whiteSpace: "pre", ...text }}><span ref={typed} /><span ref={dim} data-spring-ghost="" /></div>
        </div>
        <input ref={inp} data-spring-field="" {...inputProps} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}
          onFocus={() => { st.current.focused = true; moved(); }} onBlur={() => { st.current.focused = false; dropGhost(); moved(); }}
          onKeyDown={e => {
            if (e.key === "Tab" && !e.shiftKey && st.current.offered && atEnd()) { e.preventDefault(); e.stopPropagation(); accept(); }
            else if (e.key === "Enter" && !value.trim() && !canSend) st.current.shake();
          }}
          style={{ position: "absolute", left: 0, top: -15, width: "100%", height: 44, boxSizing: "border-box", padding: "15px 0 5px", border: "none", outline: "none", background: "none", borderRadius: 0, color: "transparent", WebkitTextFillColor: "transparent", caretColor: "transparent", ...text }} />
        <span ref={caret} className="bt-caret" aria-hidden="true" style={{ position: "absolute", left: 0, top: 2, width: 2, height: 20, borderRadius: 2, background: color, visibility: "hidden", pointerEvents: "none", transformOrigin: "left center" }} />
        <button ref={chip} type="button" tabIndex={-1} disabled={!offer} data-spring-accept="" aria-hidden={offer ? undefined : "true"} aria-label={"Completa: " + value + offer} onMouseDown={e => e.preventDefault()} onClick={accept}
          style={{ position: "absolute", left: 0, top: -15, height: 44, padding: "15px 0 5px 10px", display: "flex", alignItems: "center", background: `linear-gradient(90deg, transparent, ${back} 10px)`, border: "none", visibility: "hidden", opacity: 0 }}>
          <span style={{ display: "block", padding: "0 8px", borderRadius: 6, background: "rgba(255,255,255,.14)", color: "rgba(255,255,255,.82)", fontFamily: font, fontSize: 11, lineHeight: "20px", fontWeight: 700 }}>{keys ? "Tab" : "Completa"}</span>
        </button>
      </div>
    </div>
  );
}

// 15/11 (Edoardo): toccando una novità che ha un posto nell'app (go) si va a quella funzione (onOpen).
export function ChangelogCard({ releases = [], title = "Novità", fontHead = "inherit", fontBody = "inherit", colors = {}, onOpen = null }) {
  const box = useRef(null);
  const [fade, setFade] = useState([0, 40]);
  const c = { card: "#141418", border: "rgba(255,255,255,.1)", text: "#F2F2F4", muted: "#8E8E96", accent: "#E10600", ...colors };
  const measure = () => {
    const el = box.current;
    if (!el) return;
    const top = Math.min(40, el.scrollTop), bottom = Math.min(40, el.scrollHeight - el.clientHeight - el.scrollTop);
    setFade(f => (f[0] === top && f[1] === bottom ? f : [top, bottom]));
  };
  useEffect(measure, [releases.length]);
  const mask = `linear-gradient(to bottom, transparent 0, #000 ${fade[0]}px, #000 calc(100% - ${Math.max(0, fade[1])}px), transparent 100%)`;
  return (
    <section data-changelog="" aria-label={title} style={{ borderRadius: 16, background: c.card, border: `1px solid ${c.border}`, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderBottom: `1px solid ${c.border}` }}>
        <h3 style={{ margin: 0, fontFamily: fontHead, fontWeight: 800, fontSize: 14, color: c.text }}>{title}</h3>
        <span style={{ fontFamily: fontBody, fontSize: 12, color: c.muted }}>{releases.length} aggiornamenti</span>
      </div>
      <div ref={box} data-changelog-list="" onScroll={measure} style={{ height: 256, overflowY: "auto", overscrollBehavior: "contain", WebkitMaskImage: mask, maskImage: mask, scrollbarWidth: "none" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 8, display: "flex", flexDirection: "column" }}>
          {releases.map((r, i) => (
            <li key={i} data-changelog-item="" style={{ display: "flex" }}>
              {(() => {
                const go = !!(r.go && onOpen);
                const inner = <>
                  <span style={{ width: 40, flexShrink: 0, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 11.5, color: c.muted }}>{r.date}</span>
                  <span style={{ flex: 1, minWidth: 0, fontFamily: fontBody, fontSize: 13, color: c.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textAlign: "left" }}>{r.title}</span>
                  {r.tag && <span style={{ padding: "0 7px", borderRadius: 999, background: c.accent, fontFamily: fontBody, fontWeight: 700, fontSize: 9.5, lineHeight: "16px", color: "#fff" }}>{r.tag}</span>}
                  {go && <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={c.muted} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M9 6l6 6-6 6" /></svg>}
                </>;
                const row = { flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, minHeight: go ? 44 : 34, padding: "4px 8px", borderRadius: 8 };
                return go ? <button type="button" className="press" data-changelog-go="" aria-label={r.title + ": vai alla funzione"} onClick={() => onOpen(r.go, r)} style={{ ...row, background: "none", border: "none", cursor: "pointer" }}>{inner}</button>
                  : <div style={row}>{inner}</div>;
              })()}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Disegna il testo del campo su un canvas sopra il campo e lo sbriciola da destra a sinistra in circa 0,8 s.
export function VanishCanvas({ input, text, onDone }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, el = input && input.current;
    if (!cv || !el || !text || reduced()) { if (onDone) onDone(); return undefined; }
    const host = cv.parentElement.getBoundingClientRect(), ir = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.ceil(host.width), H = Math.ceil(host.height);
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext("2d");
    if (!g) { if (onDone) onDone(); return undefined; }
    g.scale(dpr, dpr);
    const x0 = ir.left - host.left + (parseFloat(cs.paddingLeft) || 0), y0 = ir.top - host.top + ir.height / 2;
    g.font = cs.font; g.fillStyle = cs.color; g.textBaseline = "middle";
    g.fillText(text, x0, y0);
    const img = g.getImageData(0, 0, W * dpr, H * dpr).data, parts = [];
    for (let y = 0; y < H * dpr; y += 2) for (let x = 0; x < W * dpr; x += 2) {
      const k = (y * W * dpr + x) * 4;
      if (img[k + 3] > 120) parts.push({ x: x / dpr, y: y / dpr, a: 1, vx: 0.6 + Math.random() * 2.2, vy: (Math.random() - 0.5) * 1.6, r: 0.6 + Math.random() * 0.9, c: `rgba(${img[k]},${img[k + 1]},${img[k + 2]},` });
    }
    const right = parts.reduce((m, p) => Math.max(m, p.x), x0), span = Math.max(1, right - x0);
    let raf = 0, t0 = 0;
    const step = now => {
      if (!t0) t0 = now;
      const f = (now - t0) / 800, edge = right - f * span * 1.15;
      g.clearRect(0, 0, W, H);
      let alive = 0;
      parts.forEach(p => {
        if (p.x > edge) { p.x += p.vx; p.y += p.vy; p.a -= 0.035; }
        if (p.a > 0) { alive++; g.fillStyle = p.c + p.a.toFixed(2) + ")"; g.fillRect(p.x, p.y, p.r * 2, p.r * 2); }
      });
      if (alive && now - t0 < 1400) raf = requestAnimationFrame(step); else if (onDone) onDone();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} data-pw-vanish="" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
