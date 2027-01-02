// 20/12 (Edoardo: "nella sezione Pit Stop Challenge non devi scorrere fino in fondo e poi tornare su per iniziare e
// vedere il risultato"): il Pit Stop sta tutto in una schermata. Intestazione compatta, una riga con semafori,
// cronometro e tasto, la pista con la macchina che non si sposta mai; risultato sopra la macchina, regole in un foglio.
// Contratto: /home/claude/pge-workspace/sprint_1_contract_ratified.md (C1-C26, casi a-h).
// 26/12 (giro di correzioni 1): suggerimento mai sopra ruote o cartellini, cartellini dentro la ruota (casi a, b, g, i),
// telefono girato con la pista alta 180 px e il gioco che scorre (C27, caso j).
// Uso: node test/build-test.js && node test/e2e/run163-pit-senza-scorrere.js   (foto in $SHOTS, di serie /tmp/pge/pit)
const fs = require('fs');
const H = require('./helpers');
const { open, login, goTab, tapSel, w, assert, run } = H;

const SHOTS = process.env.SHOTS || '/tmp/pge/pit';
fs.mkdirSync(SHOTS, { recursive: true });
const shot = (p, name) => p.screenshot({ path: `${SHOTS}/${name}.png` });
const EN_PREF = () => { try { localStorage.setItem('bt-lang-pref', 'en'); } catch (e) {} };
const M7 = [[320, 568], [360, 480], [360, 540], [360, 640], [360, 740], [390, 844], [412, 915]];
const F20 = [320, 360, 390, 412].flatMap(x => [480, 540, 640, 740, 844].map(y => [x, y]));
// 26/12: misure dove la macchina è verticale e bassa (lì il suggerimento copriva i cartellini) e la più stretta (320x580).
const EXTRA = [[360, 620], [360, 680], [320, 600], [390, 700]];
const NARROW = [[320, 580], [320, 600], [360, 620], [360, 640]];
const PIT_MIN = 180;   // altezza minima della pista quando il gioco scorre (PIT_MIN_STAGE in App.jsx)
const WHEELS = ['fl', 'fr', 'rl', 'rr'];
// Stessa regola di BtLogic.pitRating.
const RATE_IT = t => (t < 2 ? 'DA RECORD!' : t < 2.5 ? 'OTTIMO PIT STOP' : t < 3.2 ? 'BUONO' : 'LENTO');
const RATE_EN = t => (t < 2 ? 'RECORD PACE!' : t < 2.5 ? 'GREAT PIT STOP' : t < 3.2 ? 'GOOD' : 'SLOW');
const DENY = /(^|[^\p{L}])(secondi|INIZIA|RIPROVA|Obiettivo|Tocca|svita|togli|monta|avvita|Ruota|anteriore|posteriore|Partenza anticipata|Errori|penalità|Il tuo record|Aspetta|Come si gioca|due dita|Indietro|Chiudi|FINITO|Pronto|OTTIMO|LENTO|BUONO|DA RECORD|sotto i|Finito|Via!|fatta)(?![\p{L}])/iu;
// Seme della prova senza rete (come run113).
const news = (n) => ({ id: 'n' + n, title: 'Notizia scaricata numero ' + n, summary: 'Riassunto ' + n, category: 'NEWS', author: 'Team B&T', image: '', content: 'Testo senza rete ' + n + '.', published: true, date: `2026-11-0${n}T10:00:00Z` });
const SEED_OFF = { addDocs: { 'shared/bt-news': { __arr: [news(1), news(2), news(3)] }, 'users/a@b.it': { name: 'Tester', nick: 'Tester', email: 'a@b.it', about: { birth: null, follow: 2, fan: 'vivo' }, app2: { saved: ['n2'] } } } };

async function loginEn(p) { await p.fill('#authEmail', 'a@b.it'); await p.fill('#authPw', 'x'); await tapSel(p, '[data-login-submit]'); await w(p, 1500); }
async function openPit(b, { width, height, en = false, reducedMotion } = {}) {
  const o = await open(b, { width, height, reducedMotion, init: en ? EN_PREF : undefined });
  if (en) await loginEn(o.p); else await login(o.p);
  await w(o.p, 800); await goTab(o.p, 'GARAGE'); await tapSel(o.p, '[data-game="pitstop"]'); await w(o.p, 500);
  return o;
}
async function openOffline(b, { width = 360, height = 480, en = false } = {}) {
  const o = await open(b, { width, height, seed: SEED_OFF, init: en ? EN_PREF : undefined });
  if (en) await loginEn(o.p); else await login(o.p);
  await w(o.p, 1200);
  await o.p.evaluate(() => { window.firebase.__fake.offline = true; }); await o.ctx.setOffline(true); await w(o.p, 700);
  await tapSel(o.p, '[data-offline-game="pitstop"]'); await w(o.p, 600);
  return o;
}
const phase = p => p.evaluate(() => { const e = document.querySelector('[data-pit-phase]'); return e && e.getAttribute('data-pit-phase'); });
async function waitGo(p) { for (let i = 0; i < 40 && (await phase(p)) !== 'go'; i++) await w(p, 100); }
async function tapsGo(p) { for (const k of WHEELS) { await tapSel(p, `[data-pit-wheel="${k}"]`); await w(p, 150); } }
async function finish(p) { for (let r = 0; r < 3; r++) for (const k of WHEELS) { await tapSel(p, `[data-pit-wheel="${k}"]`); await w(p, 120); } await w(p, 400); }
// Tocchi veri col dito (touchscreen) al centro dell'elemento: element.click() ignorerebbe le sovrapposizioni.
async function touch(p, sel) {
  const c = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  await p.touchscreen.tap(c[0], c[1]);
}
const step = (p, k) => p.evaluate(s => +document.querySelector(`[data-pit-wheel="${s}"]`).getAttribute('data-step'), k);
// Tentativo di scorrere con la rotellina sopra la pista e sopra la riga dei comandi.
async function wheelScroll(p) {
  for (const sel of ['[data-pit-stage]', '[data-pit-controls]']) {
    const c = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    await p.mouse.move(c[0], c[1]); await p.mouse.wheel(0, 600);
  }
  await w(p, 300);
}

// Tutte le misure della fase di adesso (stesse definizioni del contratto: A, Inside, Unoccluded, S).
const measure = p => p.evaluate(() => {
  const root = document.querySelector('[data-pit-phase]');
  if (!root) return { missing: true };
  const rr = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { top: r.top, left: r.left, bottom: r.bottom, right: r.right, width: r.width, height: r.height }; };
  const R = root.parentElement.getBoundingClientRect(), nav = document.querySelector('[data-nav-swipe]');
  const A = { top: Math.max(0, R.top), bottom: Math.min(innerHeight, R.bottom, nav ? nav.getBoundingClientRect().top : Infinity), left: Math.max(0, R.left), right: Math.min(innerWidth, R.right) };
  const inside = e => { const r = e && e.getBoundingClientRect(); return !!r && r.top >= A.top - 0.5 && r.bottom <= A.bottom + 0.5 && r.left >= A.left - 0.5 && r.right <= A.right + 0.5; };
  const hitOf = e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); };
  const unocc = e => { if (!e) return { ok: false, by: 'manca' }; const h = hitOf(e); if (h && (h === e || e.contains(h))) return { ok: true }; let t = h; while (t && t.parentElement && !(t.innerText || '').trim()) t = t.parentElement; return { ok: false, by: h ? (h.tagName + ' ' + (t && t.innerText || '').slice(0, 60)) : 'null', inRoot: !!(h && root.contains(h)) }; };
  const S = [window.scrollY, document.documentElement.scrollTop];
  const anc = [];
  for (let e = root; e && e !== document.documentElement; e = e.parentElement) {
    S.push(e.scrollTop);
    const oy = getComputedStyle(e).overflowY;
    if (e !== root && (oy === 'auto' || oy === 'scroll')) anc.push({ tag: e.tagName, over: e.scrollHeight - e.clientHeight });
  }
  const q = s => root.querySelector(s);
  const back = root.querySelector('[aria-label="Indietro"], [aria-label="Back"]');
  const els = { back, help: q('[data-pit-help]'), start: q('[data-pit-start]'), clock: q('[data-pit-clock]'), stage: q('[data-pit-stage]'), car: q('[data-pit-car]'), hint: q('[data-pit-hint]'), result: q('[data-pit-result]'), controls: q('[data-pit-controls]') };
  const lights = [...root.querySelectorAll('[data-pit-light]')], wheels = ['fl', 'fr', 'rl', 'rr'].map(k => q(`[data-pit-wheel="${k}"]`));
  const o = { phase: root.getAttribute('data-pit-phase'), S, A, anc, iw: innerWidth, sw: document.documentElement.scrollWidth,
    root: { sh: root.scrollHeight, ch: root.clientHeight, st: root.scrollTop, cls: root.className, oy: getComputedStyle(root).overflowY },
    rect: {}, inside: {}, unocc: {}, orient: els.stage && els.stage.getAttribute('data-pit-orient') };
  for (const [k, e] of Object.entries(els)) { o.rect[k] = rr(e); if (e) o.inside[k] = inside(e); }
  ['back', 'help', 'start', 'clock'].forEach(k => { o.unocc[k] = unocc(els[k]); });
  o.rect.lights = lights.map(rr); o.inside.lights = lights.map(inside); o.unocc.lights = lights.map(unocc);
  o.rect.wheels = wheels.map(rr); o.inside.wheels = wheels.map(inside); o.unocc.wheels = wheels.map(unocc);
  o.chips = wheels.map(e => rr(e && e.querySelector('[data-pit-chip]')));
  o.chipText = wheels.map(e => e && e.querySelector('[data-pit-chip]') ? e.querySelector('[data-pit-chip]').innerText : '');
  // 26/12: il testo del cartellino non esce dal suo riquadro (scrollWidth) e non è più piccolo di 10 px
  o.chipFit = wheels.map(e => { const c = e && e.querySelector('[data-pit-chip]'); return c ? { over: c.scrollWidth - c.clientWidth, font: parseFloat(getComputedStyle(c).fontSize) } : null; });
  // 26/12: righe del suggerimento come le disegna il browser (una Range per carattere, raggruppate per altezza)
  if (els.hint) {
    const lines = []; let cur = null, top = null;
    const tw = document.createTreeWalker(els.hint, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.data.length; i++) {
      const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const rc = rg.getClientRects()[0];
      if (rc && rc.width > 0 && (top === null || Math.abs(rc.top - top) > 3)) { if (cur !== null) lines.push(cur); cur = ''; top = rc.top; }
      if (cur !== null) cur += n.data[i];
    }
    if (cur !== null) lines.push(cur);
    o.hintInfo = { lines: lines.map(t => t.trim()), over: els.hint.scrollWidth - els.hint.clientWidth };
  }
  o.wheelAria = wheels.map(e => e && e.getAttribute('aria-label'));
  if (els.result) { o.result = { sh: els.result.scrollHeight, ch: els.result.clientHeight, text: els.result.innerText, pos: getComputedStyle(els.result).position, time: +els.result.querySelector('[data-pit-time]').getAttribute('data-pit-time') }; o.unocc.result = unocc(els.result); }
  let op = 1; for (let e = els.car; e && e !== els.stage; e = e.parentElement) op *= +getComputedStyle(e).opacity; o.carOpacity = op;
  const head = back && back.parentElement; o.headH = head ? head.getBoundingClientRect().height : null;
  const title = root.querySelector('[data-pit-title]'); o.titleOneLine = title ? title.getBoundingClientRect().height < 1.6 * parseFloat(getComputedStyle(title).lineHeight) : false;
  const cs = els.clock && getComputedStyle(els.clock); o.clockFont = cs ? parseFloat(cs.fontSize) : 0; o.clockTab = cs ? /tabular-nums/.test(cs.fontVariantNumeric) : false;
  o.startText = els.start ? els.start.innerText.trim() : ''; o.startDisabled = els.start ? els.start.disabled : null;
  o.startCut = els.start ? els.start.scrollWidth > els.start.clientWidth + 1 : true;
  o.helpDisabled = els.help ? els.help.disabled : null;
  const live = document.querySelector('[data-pit-live]'); o.live = live ? { text: live.textContent, aria: live.getAttribute('aria-live'), area: live.getBoundingClientRect().width * live.getBoundingClientRect().height } : null;
  o.rootText = root.innerText;
  return o;
});
const near = (a, b, tol = 1) => a && b && ['top', 'left', 'width', 'height'].every(k => Math.abs(a[k] - b[k]) <= tol);
const big = r => r && r.width >= 44 && r.height >= 44;
const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const within = (a, b, t = 0.5) => a.top >= b.top - t && a.left >= b.left - t && a.bottom <= b.bottom + t && a.right <= b.right + t;

// Controlli comuni di una fase (C1, C2, C4, C16 e le dimensioni di C25). Ritorna l'elenco dei problemi.
function frameChecks(m, tag, { known = [] } = {}) {
  const bad = [];
  if (m.missing) return [`${tag}: gioco non trovato`];
  if (!(m.root.sh - m.root.ch <= 1 && m.root.st === 0)) bad.push(`${tag} C1 radice scorre ${m.root.sh}/${m.root.ch}/${m.root.st}`);
  if (/\bscrollcol\b/.test(m.root.cls) || m.root.oy !== 'hidden') bad.push(`${tag} C1 classe/overflow ${m.root.cls}/${m.root.oy}`);
  if (m.S.some(v => v !== 0)) bad.push(`${tag} C1 scroll ${m.S.join(',')}`);
  m.anc.forEach(a => { if (a.over > 1) bad.push(`${tag} C1 antenato ${a.tag} scorre ${a.over}`); });
  if (m.sw > m.iw) bad.push(`${tag} C2 larghezza ${m.sw}>${m.iw}`);
  for (const k of ['back', 'help', 'start', 'clock', 'car']) if (!m.inside[k]) bad.push(`${tag} C4 fuori: ${k} ${JSON.stringify(m.rect[k])} A=${JSON.stringify(m.A)}`);
  m.inside.lights.forEach((v, i) => { if (!v) bad.push(`${tag} C4 fuori luce ${i}`); });
  m.inside.wheels.forEach((v, i) => { if (!v) bad.push(`${tag} C4 fuori ruota ${WHEELS[i]}`); });
  const occ = (name, u) => { if (u.ok) return; if (!u.inRoot && /Trofeo|Missione|Trophy|Mission/.test(u.by)) { known.push(`${tag} ${name}: ${u.by}`); return; } bad.push(`${tag} C4 coperto ${name} da ${u.by}`); };
  ['back', 'help', 'start', 'clock'].forEach(k => occ(k, m.unocc[k]));
  m.unocc.lights.forEach((u, i) => occ('luce ' + i, u));
  if (m.phase !== 'done') m.unocc.wheels.forEach((u, i) => occ('ruota ' + WHEELS[i], u));
  if (m.phase === 'done') { if (!m.rect.result || !m.inside.result) bad.push(`${tag} C4 risultato fuori`); else occ('risultato', m.unocc.result); }
  m.rect.wheels.forEach((r, i) => { if (!big(r)) bad.push(`${tag} C16 ruota ${WHEELS[i]} ${r && r.width}x${r && r.height}`); });
  for (const k of ['back', 'help', 'start']) if (!big(m.rect[k])) bad.push(`${tag} C16 ${k} ${m.rect[k] && m.rect[k].width}x${m.rect[k] && m.rect[k].height}`);
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (inter(m.rect.wheels[i], m.rect.wheels[j]) > 0) bad.push(`${tag} C16 ruote sovrapposte ${WHEELS[i]}/${WHEELS[j]}`);
  // C7: verso secondo la pista, proporzioni, macchina dentro la pista, cartellini dritti in orizzontale
  const st = m.rect.stage, car = m.rect.car;
  if (m.orient !== (st.width > st.height ? 'h' : 'v')) bad.push(`${tag} C7 verso ${m.orient} pista ${st.width}x${st.height}`);
  const ratio = Math.max(car.width, car.height) / Math.min(car.width, car.height);
  if (Math.abs(ratio - 1.65) > 1.65 * 0.03) bad.push(`${tag} C7 proporzioni ${ratio.toFixed(3)}`);
  if (!within(car, st)) bad.push(`${tag} C7 macchina fuori dalla pista`);
  if (m.orient === 'h') m.chips.forEach((c, i) => { if (c && !(c.width > c.height)) bad.push(`${tag} C7 cartellino ${WHEELS[i]} girato`); });
  return bad;
}
function sizeChecks(m, tag) {
  const bad = [];
  if (!(m.headH <= 48)) bad.push(`${tag} C25 intestazione ${m.headH}`);
  const hudMax = m.iw >= 360 ? 64 : 108;
  if (!(m.rect.controls.height <= hudMax)) bad.push(`${tag} C25 comandi ${m.rect.controls.height}`);
  if (!(m.clockFont >= 22 && m.clockTab)) bad.push(`${tag} C25 cronometro ${m.clockFont} ${m.clockTab}`);
  if (!(m.rect.start.width >= 112 && m.rect.start.height >= 44)) bad.push(`${tag} C25 tasto ${m.rect.start.width}x${m.rect.start.height}`);
  if (!m.titleOneLine) bad.push(`${tag} C25 titolo su due righe`);
  if (m.startCut) bad.push(`${tag} testo del tasto tagliato: ${m.startText}`);
  return bad;
}
function resultChecks(m, tag, rate = RATE_IT, word = /secondi/) {
  const bad = [];
  if (!m.result) return [`${tag} C6 nessun risultato`];
  if (!(m.result.sh <= m.result.ch + 1)) bad.push(`${tag} C6 risultato tagliato ${m.result.sh}/${m.result.ch}`);
  if (!within(m.rect.result, m.rect.stage)) bad.push(`${tag} C6 risultato fuori dalla pista ${JSON.stringify(m.rect.result)} ${JSON.stringify(m.rect.stage)}`);
  if (m.result.pos !== 'absolute') bad.push(`${tag} C6 position ${m.result.pos}`);
  if (!word.test(m.result.text) || !m.result.text.includes(rate(m.result.time))) bad.push(`${tag} C6 testo ${m.result.text}`);
  if (!(m.carOpacity >= 0.3 && m.carOpacity <= 0.4)) bad.push(`${tag} C6 opacità macchina ${m.carOpacity}`);
  const cx = r => r.left + r.width / 2;
  if (Math.abs(cx(m.rect.result) - cx(m.rect.car)) > 4) bad.push(`${tag} C6 non centrato`);
  return bad;
}
// 26/12 (giro di correzioni 1): il suggerimento di READY non tocca nessun cartellino e nessuna ruota (area 0), resta
// dentro la macchina, il testo non esce dal riquadro e nessuna riga comincia o finisce con "·". I cartellini stanno
// dentro la loro ruota (larghezza <= ruota + 0,5 px) e dentro la macchina, testo intero e >= 10 px. Vale in ogni fase.
function hintChipChecks(m, tag) {
  const bad = [];
  if (m.missing) return [`${tag}: gioco non trovato`];
  const car = m.rect.car;
  m.chips.forEach((c, i) => {
    const wr = m.rect.wheels[i], k = WHEELS[i], f = m.chipFit[i];
    if (!c || !wr) { bad.push(`${tag} cartellino ${k} mancante`); return; }
    if (c.width > wr.width + 0.5) bad.push(`${tag} cartellino ${k} più largo della ruota ${c.width.toFixed(1)}>${wr.width.toFixed(1)} "${m.chipText[i]}"`);
    if (!within(c, car)) bad.push(`${tag} cartellino ${k} esce dalla macchina ${JSON.stringify(c)}`);
    if (f && f.over > 0) bad.push(`${tag} testo del cartellino ${k} esce di ${f.over}px "${m.chipText[i]}"`);
    if (f && f.font < 10) bad.push(`${tag} cartellino ${k} a ${f.font}px`);
    const t = m.chipText[i], narrow = car.width * (m.orient === 'h' ? .24 : .27) < 76;
    if (t !== 'OK' && !(narrow ? /^\d\n[^·\n]+$/ : /^\d · [^·\n]+$/).test(t)) bad.push(`${tag} cartellino ${k} ${narrow ? 'stretto' : 'largo'} ${JSON.stringify(t)}`);
  });
  if (m.phase === 'ready') {
    const h = m.rect.hint;
    if (!h) bad.push(`${tag} C9 niente suggerimento`);
    else {
      m.chips.forEach((c, i) => { const a = c ? inter(h, c) : 0; if (a > 0) bad.push(`${tag} C9 suggerimento sopra il cartellino ${WHEELS[i]} (${a.toFixed(1)} px2)`); });
      m.rect.wheels.forEach((wr, i) => { const a = wr ? inter(h, wr) : 0; if (a > 0) bad.push(`${tag} C9 suggerimento sopra la ruota ${WHEELS[i]} (${a.toFixed(1)} px2)`); });
      if (!within(h, car)) bad.push(`${tag} C9 suggerimento fuori dalla macchina`);
      if (m.hintInfo && m.hintInfo.over > 1) bad.push(`${tag} C9 testo del suggerimento esce di ${m.hintInfo.over}px`);
      if (m.hintInfo) m.hintInfo.lines.forEach(t => { if (/^·/.test(t) || /·$/.test(t)) bad.push(`${tag} C21 riga del suggerimento con "·" al bordo: "${t}"`); });
    }
  }
  return bad;
}
const report = (bad, extra) => { if (bad.length) throw new Error(bad.slice(0, 8).join(' | ') + (extra ? ' || ' + JSON.stringify(extra).slice(0, 1500) : '')); };

// Una partita intera misurata fase per fase: READY, LIGHTS, GO, DONE (subito e dopo 4 s), dopo RIPROVA.
async function playMeasured(p, tag, bad, known, { shots = true } = {}) {
  const ready = await measure(p); if (shots) await shot(p, `pit-${tag}-ready`);
  await wheelScroll(p); const readyW = await measure(p);
  await tapSel(p, '[data-pit-start]'); await w(p, 200);
  const lights = await measure(p);
  await w(p, 1300); if (shots) await shot(p, `pit-${tag}-lights`);
  await waitGo(p); await tapsGo(p);
  const go = await measure(p); if (shots) await shot(p, `pit-${tag}-go`);
  await finish(p);
  const done0 = await measure(p); if (shots) await shot(p, `pit-${tag}-done-0s`);
  await w(p, 4000);
  const done = await measure(p); if (shots) await shot(p, `pit-${tag}-done`);
  await wheelScroll(p); const doneW = await measure(p);
  const all = { ready, lights, go, done };
  for (const [k, m] of Object.entries(all)) { bad.push(...frameChecks(m, `${tag}/${k}`, { known })); bad.push(...sizeChecks(m, `${tag}/${k}`)); bad.push(...hintChipChecks(m, `${tag}/${k}`)); }
  if (ready.phase !== 'ready' || lights.phase !== 'lights' || go.phase !== 'go' || done.phase !== 'done') bad.push(`${tag} fasi ${ready.phase}/${lights.phase}/${go.phase}/${done.phase}`);
  for (const m of [readyW, doneW]) if (m.S.some(v => v !== 0)) bad.push(`${tag} C1 la rotellina fa scorrere ${m.S.join(',')}`);
  bad.push(...resultChecks(done, `${tag}/done`));
  // C3, C5: niente scorre, la macchina e le ruote restano ferme; C25 intestazione e comandi stessa altezza
  for (const [k, m] of Object.entries({ lights, go, done, done0 })) {
    if (!near(m.rect.car, ready.rect.car)) bad.push(`${tag} C5 macchina si muove in ${k}: ${JSON.stringify(m.rect.car)} vs ${JSON.stringify(ready.rect.car)}`);
    m.rect.wheels.forEach((r, i) => { if (!near(r, ready.rect.wheels[i])) bad.push(`${tag} C5 ruota ${WHEELS[i]} si muove in ${k}`); });
    if (Math.abs(m.headH - ready.headH) > 1 || Math.abs(m.rect.controls.height - ready.rect.controls.height) > 1) bad.push(`${tag} C25 altezze cambiano in ${k}`);
  }
  // C14 / C21 etichette del tasto, C23 parte del tasto
  if (ready.startText !== 'INIZIA' || lights.startText !== 'ASPETTA IL VIA' || go.startText !== 'VIA!' || done.startText !== 'RIPROVA') bad.push(`${tag} C14 etichette ${ready.startText}/${lights.startText}/${go.startText}/${done.startText}`);
  if (!/Obiettivo: sotto i 2,0 s/.test(ready.rootText)) bad.push(`${tag} C14 obiettivo`);
  // 26/12: ruota sotto i 76 px = numero e parola su due righe, senza "·"
  const chip1 = ready.rect.car.width * (ready.orient === 'h' ? .24 : .27) < 76 ? '1\nSVITA' : '1 · SVITA';
  if (!ready.chipText.every(t => t === chip1)) bad.push(`${tag} C14 cartellini ${ready.chipText.join(',')}`);
  // RIPROVA
  await tapSel(p, '[data-pit-start]'); await w(p, 200);
  const again = await measure(p);
  if (again.phase !== 'lights' || again.rect.result || again.S.some(v => v !== 0) || !near(again.rect.car, ready.rect.car)) bad.push(`${tag} C3/C5 dopo RIPROVA ${again.phase} ${!!again.rect.result} ${again.S.join(',')}`);
  await waitGo(p);
  return all;
}

run({
  async '(a) matrice M7: niente scorre, tutto sullo schermo, la macchina non si muove; tocchi veri'(b) {
    const bad = [], known = [];
    for (const [width, height] of M7) {
      const { ctx, p, errs } = await openPit(b, { width, height });
      const all = await playMeasured(p, `${width}x${height}`, bad, known);
      if (width === 360 && height === 480) {
        const r = all.ready; const long = r.orient === 'v' ? r.rect.car.height : r.rect.car.width;
        if (!(long >= 180)) bad.push(`C7 macchina piccola a 360x480: ${long}`);
      }
      const want = { '360x480': 'h', '360x540': 'h', '360x740': 'v', '390x844': 'v' }[`${width}x${height}`];
      if (want && all.ready.orient !== want) bad.push(`C7 verso a ${width}x${height}: ${all.ready.orient}`);
      if (width === 360 && height === 640) {
        // C23: stato per il lettore dello schermo e nomi delle ruote
        const { ready, lights, go, done } = all;
        if (!lights.live || lights.live.aria !== 'polite' || lights.live.area > 1) bad.push('C23 regione live');
        if (lights.live.text !== 'Aspetta il via' || go.live.text !== 'Via!' || !/^Finito: \d+,\d\d secondi, /.test(done.live.text)) bad.push(`C23 testi live ${lights.live.text}/${go.live.text}/${done.live.text}`);
        if (ready.wheelAria[0] !== 'Ruota anteriore sinistra: Svita' || ready.wheelAria.some(a => !a)) bad.push('C23 aria delle ruote ' + ready.wheelAria.join(','));
      }
      if (errs.length) bad.push(`${width}x${height} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    // C26 tocchi veri col dito
    for (const [width, height] of [[360, 480], [320, 568]]) {
      const { ctx, p, errs } = await openPit(b, { width, height });
      const tag = `C26 ${width}x${height}`;
      await touch(p, '[data-pit-start]'); await w(p, 100);
      await waitGo(p);
      if ((await phase(p)) !== 'go') bad.push(`${tag}: il tocco su INIZIA non fa partire (${await phase(p)})`);
      for (let r = 0; r < 4; r++) for (const k of WHEELS) {
        await touch(p, `[data-pit-wheel="${k}"]`); await w(p, r === 0 ? 150 : 120);
        const n = await step(p, k);
        if (n !== r + 1) bad.push(`${tag}: ruota ${k} al passo ${n} invece di ${r + 1}`);
      }
      await w(p, 400);
      const m = await measure(p);
      if (m.phase !== 'done') bad.push(`${tag}: fase ${m.phase}`);
      else if (/Errori/.test(m.result.text)) bad.push(`${tag}: errori ${m.result.text}`);
      await shot(p, `pit-${width}x${height}-touch-done`);
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    if (known.length) console.log('      KNOWN-RISK R2: ' + known.slice(0, 6).join(' | '));
    report(bad);
  },

  async '(b) senza rete a 360x480 e 320x480, italiano e inglese: stesso gioco senza scorrere'(b) {
    const bad = [], known = [];
    for (const [width, height, en] of [[360, 480, false], [320, 480, false], [360, 480, true], [320, 480, true]]) {
      const name = `offline${en ? '-en' : ''}-${width}x${height}`;
      const { ctx, p, errs } = await openOffline(b, { width, height, en });
      const ms = {};
      ms.ready = await measure(p); await shot(p, `pit-${name}-ready`);
      await tapSel(p, '[data-pit-start]'); await w(p, 200); ms.lights = await measure(p); await w(p, 1300); await shot(p, `pit-${name}-lights`);
      await waitGo(p); await tapsGo(p); ms.go = await measure(p); await shot(p, `pit-${name}-go`);
      await finish(p); await w(p, 4000); ms.done = await measure(p); await shot(p, `pit-${name}-done`);
      if (!ms.ready.A || ms.ready.A.bottom !== height) bad.push(`${name}: l'area del gioco dovrebbe essere lo schermo: ` + JSON.stringify(ms.ready.A));
      for (const [k, m] of Object.entries(ms)) { bad.push(...frameChecks(m, `${name}/${k}`, { known })); bad.push(...hintChipChecks(m, `${name}/${k}`)); }
      bad.push(...(en ? resultChecks(ms.done, `${name}/done`, RATE_EN, /seconds/) : resultChecks(ms.done, `${name}/done`)));
      if (ms.done.phase !== 'done') bad.push(`${name}: fase ` + ms.done.phase);
      if (errs.length) bad.push(`${name} errori: ` + errs.join(' | '));
      await ctx.close();
    }
    if (known.length) console.log('      KNOWN-RISK R2: ' + known.join(' | '));
    report(bad);
  },

  async '(c) riprova e partenza anticipata: risultato sempre sopra la macchina'(b) {
    const bad = [];
    for (const [width, height] of [[360, 480], [390, 844]]) {
      const tag = `${width}x${height}`;
      const { ctx, p, errs } = await openPit(b, { width, height });
      const ready = await measure(p);
      await tapSel(p, '[data-pit-start]'); await waitGo(p); await tapsGo(p); await finish(p);
      const first = await measure(p);
      await tapSel(p, '[data-pit-start]'); await w(p, 200);
      const again = await measure(p);
      if (again.phase !== 'lights' || again.rect.result || again.S.some(v => v !== 0) || !near(again.rect.car, ready.rect.car)) bad.push(`${tag} C8 dopo RIPROVA: ${again.phase} risultato ${!!again.rect.result} scroll ${again.S.join(',')}`);
      await waitGo(p); await w(p, 250); await tapsGo(p); await finish(p);
      const second = await measure(p);
      if (second.phase !== 'done' || !second.result || second.result.time === first.result.time) bad.push(`${tag} C8 seconda partita ${second.phase} ${second.result && second.result.time} vs ${first.result && first.result.time}`);
      bad.push(...resultChecks(second, `${tag}/seconda`));
      if (second.startText !== 'RIPROVA') bad.push(`${tag} C14 ${second.startText}`);
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    const { ctx, p, errs } = await openPit(b, { width: 360, height: 480 });
    await tapSel(p, '[data-pit-start]'); await w(p, 100); await tapSel(p, '[data-pit-wheel="rr"]'); await w(p, 100);
    await waitGo(p); await tapsGo(p); await finish(p); await w(p, 4000);
    const m = await measure(p); await shot(p, 'pit-360x480-falsestart');
    bad.push(...resultChecks(m, 'partenza anticipata'));
    if (!m.result || !/partenza anticipata/i.test(m.result.text) || !/\+0,5/.test(m.result.text)) bad.push('C6 penalità: ' + (m.result && m.result.text));
    bad.push(...frameChecks(m, 'partenza anticipata', { known: [] }));
    if (errs.length) bad.push('errori: ' + errs.join(' | '));
    await ctx.close();
    report(bad);
  },

  async '(d) regole: suggerimento sulla macchina, foglio "Come si gioca" chiuso con Esc, X e tasto indietro'(b) {
    const bad = [];
    const src = fs.readFileSync(require('path').join(__dirname, '../../src/App.jsx'), 'utf8');
    const body = src.slice(src.indexOf('function PitStopGame('), src.indexOf('// SILLY SEASON PREDICTOR'));
    if (!/useBack\(rules,/.test(body)) bad.push('C9 il foglio non è nel tasto indietro (useBack)');
    for (const [width, height] of [[360, 480], [390, 844]]) {
      const tag = `${width}x${height}`;
      const { ctx, p, errs } = await openPit(b, { width, height });
      const ready = await measure(p);
      const hint = await p.evaluate(() => { const e = document.querySelector('[data-pit-hint]'); if (!e) return null; const cs = getComputedStyle(e); const a = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number); return { text: e.innerText, pe: cs.pointerEvents, alpha: a.length === 4 ? a[3] : 1, r: e.getBoundingClientRect().toJSON() }; });
      if (!hint) bad.push(`${tag} C9 niente suggerimento`);
      else {
        const A = ready.A; const r = hint.r;
        if (!(r.top >= A.top - 0.5 && r.bottom <= A.bottom + 0.5 && r.left >= A.left - 0.5 && r.right <= A.right + 0.5)) bad.push(`${tag} C9 suggerimento fuori`);
        if (!/Tocca ogni ruota 4 volte/.test(hint.text)) bad.push(`${tag} C9 testo ${hint.text}`);
        if (!(hint.pe === 'none' || ready.rect.wheels.every(wr => inter(wr, r) === 0))) bad.push(`${tag} C9 il suggerimento prende i tocchi`);
        if (!(hint.alpha >= 0.85)) bad.push(`${tag} C9 sfondo del suggerimento ${hint.alpha}`);
      }
      if (!ready.unocc.wheels.every(u => u.ok)) bad.push(`${tag} C9 ruote coperte in READY`);
      if (/usa due dita/.test(ready.rootText)) bad.push(`${tag} C9 il paragrafo vecchio c'è ancora`);
      // apertura del foglio
      await tapSel(p, '[data-pit-help]'); await w(p, 300);
      const sheet = await p.evaluate(() => {
        const d = document.querySelector('[data-pit-rules]'); if (!d) return null;
        const r = d.getBoundingClientRect(), close = d.querySelector('[data-pit-rules-close]'), cr = close.getBoundingClientRect();
        const lb = d.getAttribute('aria-labelledby'), name = lb ? (document.getElementById(lb) || {}).textContent : d.getAttribute('aria-label');
        const st = document.querySelector('[data-pit-start]').getBoundingClientRect();
        const hit = document.elementFromPoint(st.left + st.width / 2, st.top + st.height / 2);
        return { role: d.getAttribute('role'), modal: d.getAttribute('aria-modal'), name, text: d.innerText, sh: d.scrollHeight, ch: d.clientHeight,
          inView: r.top >= -0.5 && r.left >= -0.5 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5, close: [cr.width, cr.height],
          focusIn: d.contains(document.activeElement), startHit: hit && hit.closest('[data-pit-start]') ? 'start' : (hit ? hit.tagName : null), closeLabel: close.getAttribute('aria-label') };
      });
      await shot(p, `pit-rules-${tag}`);
      const inRules = await measure(p);
      if (!sheet) bad.push(`${tag} C9 il foglio non si apre`);
      else {
        if (sheet.role !== 'dialog' || sheet.modal !== 'true' || !/COME SI GIOCA/i.test(sheet.name || '')) bad.push(`${tag} C9 semantica ${sheet.role}/${sheet.modal}/${sheet.name}`);
        if (!sheet.inView) bad.push(`${tag} C9 foglio fuori dallo schermo`);
        if (!/due dita/.test(sheet.text) || !/\+0,2 s/.test(sheet.text)) bad.push(`${tag} C9 testo regole`);
        if (!(sheet.sh <= sheet.ch + 1) && inRules.S.some(v => v !== 0)) bad.push(`${tag} C9 foglio tagliato`);
        if (!(sheet.close[0] >= 44 && sheet.close[1] >= 44)) bad.push(`${tag} C16 chiudi ${sheet.close}`);
        if (!sheet.focusIn) bad.push(`${tag} C9 il fuoco non è nel foglio`);
        if (sheet.startHit === 'start') bad.push(`${tag} C9 INIZIA si tocca sotto il foglio`);
        if (sheet.closeLabel !== 'Chiudi') bad.push(`${tag} C21 chiudi ${sheet.closeLabel}`);
      }
      // tocco su INIZIA col foglio aperto: non parte
      const sc = ready.rect.start; await p.mouse.click(sc.left + sc.width / 2, sc.top + sc.height / 2); await w(p, 300);
      if ((await phase(p)) !== 'ready') bad.push(`${tag} C9 partito sotto il foglio`);
      // Esc
      if (!(await p.$('[data-pit-rules]'))) { await tapSel(p, '[data-pit-help]'); await w(p, 300); }
      await p.keyboard.press('Escape'); await w(p, 300);
      const afterEsc = await p.evaluate(() => ({ open: !!document.querySelector('[data-pit-rules]'), focus: document.activeElement && document.activeElement.hasAttribute('data-pit-help'), ph: document.querySelector('[data-pit-phase]').getAttribute('data-pit-phase') }));
      if (afterEsc.open || !afterEsc.focus || afterEsc.ph !== 'ready') bad.push(`${tag} C9 Esc ${JSON.stringify(afterEsc)}`);
      // X
      await tapSel(p, '[data-pit-help]'); await w(p, 300); await tapSel(p, '[data-pit-rules-close]'); await w(p, 300);
      const afterX = await p.evaluate(() => ({ open: !!document.querySelector('[data-pit-rules]'), focus: document.activeElement && document.activeElement.hasAttribute('data-pit-help'), ph: document.querySelector('[data-pit-phase]').getAttribute('data-pit-phase') }));
      if (afterX.open || !afterX.focus || afterX.ph !== 'ready') bad.push(`${tag} C9 X ${JSON.stringify(afterX)}`);
      // C10: durante la partita il tasto è spento e il suggerimento sparisce
      await tapSel(p, '[data-pit-start]'); await w(p, 200);
      const l = await measure(p);
      await tapSel(p, '[data-pit-help]'); await w(p, 200);
      const lOpen = !!(await p.$('[data-pit-rules]'));
      await waitGo(p); const g = await measure(p);
      for (const [k, m] of [['lights', l], ['go', g]]) {
        if (m.helpDisabled !== true || !big(m.rect.help) || !m.inside.help) bad.push(`${tag} C10 aiuto in ${k}: ${m.helpDisabled}`);
        if (m.rect.hint) bad.push(`${tag} C9 suggerimento ancora in ${k}`);
      }
      if (lOpen) bad.push(`${tag} C10 il foglio si apre durante il semaforo`);
      await tapsGo(p); await finish(p);
      const d = await measure(p);
      if (d.rect.hint) bad.push(`${tag} C9 suggerimento in DONE`);
      await tapSel(p, '[data-pit-help]'); await w(p, 300); await tapSel(p, '[data-pit-rules-close]'); await w(p, 300);
      const d2 = await measure(p);
      if (d2.phase !== 'done' || !d2.result || d2.result.time !== d.result.time || !near(d2.rect.car, ready.rect.car)) bad.push(`${tag} C10 regole in DONE cambiano il gioco`);
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    // 26/12: a foglio aperto INIZIA è spento, il resto è inerte, il gioco non scorre (640x360 è il caso in cui potrebbe);
    // nessuna riga delle regole o dei cartellini comincia o finisce con "·".
    const lines = p => p.evaluate(() => [...document.querySelectorAll('[data-pit-chip], [data-pit-rules] p, #pit-rules-title')].flatMap(el => {
      const out = []; let cur = '', top = null;
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.data.length; i++) {
        const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const rc = rg.getClientRects()[0];
        if (rc && rc.width > 0) { if (top !== null && Math.abs(rc.top - top) > 6) { out.push(cur); cur = ''; } top = rc.top; }
        cur += n.data[i];
      }
      out.push(cur);
      return out.map(t => t.trim()).filter(Boolean);
    }));
    const dots = async (p, tag) => (await lines(p)).forEach(t => { if (/^·|·$/.test(t)) bad.push(`${tag} riga con "·" al bordo: "${t}"`); });
    const state = p => p.evaluate(() => {
      const root = document.querySelector('[data-pit-phase]');
      return { st: root.scrollTop, sh: root.scrollHeight, ch: root.clientHeight, disabled: root.querySelector('[data-pit-start]').disabled,
        inert: ['head', 'controls', 'stage'].map(k => root.querySelector(`[data-pit-${k}]`).hasAttribute('inert')) };
    });
    for (const en of [false, true]) for (const [width, height] of [[360, 640], [320, 480], [640, 360]]) {
      const tag = `modale-${en ? 'en' : 'it'}-${width}x${height}`;
      const { ctx, p, errs } = await openPit(b, { width, height, en });
      await dots(p, tag + '/ready');
      const prev = await p.evaluate(() => { const e = document.querySelector('[data-pit-phase]'); e.scrollTop = 30; return e.scrollTop; });
      if (height === 360 && !prev) bad.push(`${tag} il gioco doveva scorrere`);
      await p.evaluate(() => document.querySelector('[data-pit-help]').click()); await w(p, 400);
      await dots(p, tag + '/regole');
      const open1 = await state(p);
      if (!open1.disabled || !open1.inert.every(Boolean) || open1.st !== 0) bad.push(`${tag} aperto ${JSON.stringify(open1)}`);
      await p.evaluate(() => { document.querySelector('[data-pit-phase]').scrollTop = 500; }); await w(p, 150);
      const bySet = (await state(p)).st;
      const c = await p.evaluate(() => { const r = document.querySelector('[data-pit-phase]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 20]; });
      await p.mouse.move(c[0], c[1]); await p.mouse.wheel(0, 400); await w(p, 250);
      const byWheel = (await state(p)).st;
      if (bySet !== 0 || byWheel !== 0) bad.push(`${tag} il gioco scorre col foglio aperto: ${bySet}/${byWheel}`);
      await p.evaluate(() => document.querySelector('[data-pit-rules-close]').click()); await w(p, 250);
      const closed = await state(p);
      if (closed.disabled || closed.inert.some(Boolean) || closed.st !== prev) bad.push(`${tag} chiuso ${JSON.stringify(closed)} prima ${prev}`);
      await p.evaluate(() => document.querySelector('[data-pit-start]').click()); await waitGo(p); await tapsGo(p);
      await dots(p, tag + '/passo2');
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    report(bad);
  },

  async '(e) inglese: START, RETRY, seconds, punto nei decimali, regole e nomi in inglese'(b) {
    const bad = [];
    const { ctx, p, errs } = await openPit(b, { width: 360, height: 640, en: true });
    // testi visibili e nascosti del gioco (anche il foglio delle regole, ovunque sia montato)
    const texts = () => p.evaluate(() => {
      const root = document.querySelector('[data-pit-phase]'), out = [];
      for (const s of ['[data-pit-phase]', '[data-pit-rules]', '[data-pit-hint]']) { const e = document.querySelector(s); if (e) out.push(e.innerText); }
      if (root) root.querySelectorAll('[aria-label], [title], [aria-labelledby]').forEach(e => { out.push(e.getAttribute('aria-label') || ''); out.push(e.getAttribute('title') || ''); const lb = e.getAttribute('aria-labelledby'); if (lb && document.getElementById(lb)) out.push(document.getElementById(lb).textContent); });
      const live = document.querySelector('[data-pit-live]'); if (live) out.push(live.textContent);
      return out.join('\n');
    });
    const deny = (t, k) => { const m = t.match(DENY); if (m) bad.push(`C13 italiano in ${k}: "${m[2]}"`); };
    const ready = await measure(p); deny(await texts(), 'READY'); await shot(p, 'pit-en-ready');
    if (ready.startText !== 'START') bad.push('C13 READY ' + ready.startText);
    const labels = await p.evaluate(() => ({ back: !!document.querySelector('[data-pit-phase] [aria-label="Back"]'), help: document.querySelector('[data-pit-help]').getAttribute('aria-label') }));
    if (!labels.back || labels.help !== 'How to play') bad.push('C13 aria ' + JSON.stringify(labels));
    if (!/Goal: under 2\.0 s/.test(ready.rootText)) bad.push('C13 obiettivo ' + ready.rootText.slice(0, 80));
    if (!ready.wheelAria.every(a => /wheel: Loosen$/.test(a))) bad.push('C23 aria ruote ' + ready.wheelAria.join(','));
    await tapSel(p, '[data-pit-help]'); await w(p, 300); deny(await texts(), 'regole'); await shot(p, 'pit-en-rules');
    const rules = await p.evaluate(() => { const d = document.querySelector('[data-pit-rules]'); return d ? d.innerText : ''; });
    if (!/HOW TO PLAY/.test(rules) || !/wait for GO/.test(rules) || !/two fingers/.test(rules) || !/\+0\.2 s/.test(rules)) bad.push('C13 regole ' + rules.slice(0, 120));
    await p.keyboard.press('Escape'); await w(p, 300);
    await tapSel(p, '[data-pit-start]'); await w(p, 200); const l = await measure(p); deny(await texts(), 'LIGHTS'); await w(p, 1300); await shot(p, 'pit-en-lights');
    await waitGo(p); await tapsGo(p); const g = await measure(p); deny(await texts(), 'GO'); await shot(p, 'pit-en-go');
    await finish(p); await w(p, 4000); const d = await measure(p); deny(await texts(), 'DONE'); await shot(p, 'pit-en-done');
    for (const [k, m] of Object.entries({ ready, l, g, d })) bad.push(...sizeChecks(m, 'en/' + k));
    if (l.startText !== 'WAIT FOR GO' || g.startText !== 'GO!' || d.startText !== 'RETRY') bad.push(`C13 tasto ${l.startText}/${g.startText}/${d.startText}`);
    if (l.live.text !== 'Wait for GO' || g.live.text !== 'Go!' || !/^Finished: \d+\.\d\d seconds, /.test(d.live.text)) bad.push(`C23 live ${l.live.text}/${g.live.text}/${d.live.text}`);
    bad.push(...resultChecks(d, 'en/done', RATE_EN, /seconds/));
    if (!/\d\.\d\d/.test(d.rootText) || /\d,\d/.test(d.rootText)) bad.push('C13 decimali ' + d.rootText.replace(/\n/g, ' ').slice(0, 160));
    await tapSel(p, '[data-pit-help]'); await w(p, 300); deny(await texts(), 'regole in DONE'); await tapSel(p, '[data-pit-rules-close]'); await w(p, 200);
    // partenza anticipata
    await tapSel(p, '[data-pit-start]'); await w(p, 100); await tapSel(p, '[data-pit-wheel="rr"]'); await w(p, 100);
    await waitGo(p); await tapsGo(p); await finish(p);
    const f = await measure(p); deny(await texts(), 'partenza anticipata'); await shot(p, 'pit-en-falsestart');
    if (!f.result || !/False start: \+0\.5 s/.test(f.result.text) || /\d,\d/.test(f.result.text)) bad.push('C13 penalità ' + (f.result && f.result.text));
    if (errs.length) bad.push('errori: ' + errs.join(' | '));
    await ctx.close();
    report(bad);
  },

  async '(f) animazioni ridotte: risultato, regole, suggerimento, macchina e luci fermi'(b) {
    const bad = [];
    const motion = (p, sels) => p.evaluate(list => list.map(s => [...document.querySelectorAll(s)].map(e => { const cs = getComputedStyle(e); return { s, d: cs.transitionDuration, prop: cs.transitionProperty, anim: cs.animationName }; })).flat(), sels);
    const still = (arr, tag) => arr.forEach(x => { if (!x.d.split(',').every(v => parseFloat(v) === 0) || x.anim !== 'none') bad.push(`${tag} ${x.s} si muove: ${x.d} ${x.anim}`); });
    {
      const { ctx, p, errs } = await openPit(b, { width: 360, height: 640, reducedMotion: 'reduce' });
      still(await motion(p, ['[data-pit-hint]', '[data-pit-car]', '[data-pit-light]']), 'C22 READY');
      if (!(await p.$('[data-pit-hint]'))) bad.push('C22 suggerimento assente');
      await tapSel(p, '[data-pit-start]'); await waitGo(p); await tapsGo(p); await finish(p);
      still(await motion(p, ['[data-pit-result]', '[data-pit-car]', '[data-pit-light]']), 'C22 DONE');
      await w(p, 3600); await shot(p, 'pit-rm-done');
      await tapSel(p, '[data-pit-help]'); await w(p, 200);
      still(await motion(p, ['[data-pit-rules]']), 'C22 regole');
      if (errs.length) bad.push('errori: ' + errs.join(' | '));
      await ctx.close();
    }
    {
      const { ctx, p } = await openPit(b, { width: 360, height: 640 });
      await tapSel(p, '[data-pit-start]'); await waitGo(p); await tapsGo(p); await finish(p);
      const [x] = await motion(p, ['[data-pit-result]']);
      const ds = x.d.split(',').map(v => parseFloat(v) * 1000);
      if (!ds.some(v => v >= 100 && v <= 300) || ds.some(v => v > 300)) bad.push('C22 dissolvenza ' + x.d);
      if (/\ball\b|width|height|\btop\b|\bleft\b/.test(x.prop) || !/opacity|transform/.test(x.prop)) bad.push('C22 proprietà ' + x.prop);
      await ctx.close();
    }
    report(bad);
  },

  async '(g) griglia F20 (+ 360x620, 360x680, 320x600, 390x700): READY e DONE'(b) {
    const bad = [], known = [];
    for (const [width, height] of [...F20, ...EXTRA]) {
      const tag = `grid-${width}x${height}`;
      const { ctx, p, errs } = await openPit(b, { width, height });
      const r = await measure(p); await shot(p, `pit-${tag}-ready`);
      await tapSel(p, '[data-pit-start]'); await waitGo(p); await tapsGo(p); await finish(p); await w(p, 4000);
      const d = await measure(p); await shot(p, `pit-${tag}-done`);
      bad.push(...frameChecks(r, tag + '/ready', { known }), ...frameChecks(d, tag + '/done', { known }), ...sizeChecks(r, tag + '/ready'), ...sizeChecks(d, tag + '/done'));
      bad.push(...hintChipChecks(r, tag + '/ready'), ...hintChipChecks(d, tag + '/done'));
      if (!near(d.rect.car, r.rect.car)) bad.push(`${tag} C5 macchina si muove`);
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    if (known.length) console.log('      KNOWN-RISK R2: ' + known.slice(0, 6).join(' | '));
    report(bad);
  },

  async '(h) accessibilità a 360x640: contrasto, luci non solo col colore, fuoco visibile, un solo tasto principale'(b) {
    const bad = [];
    const { ctx, p, errs } = await openPit(b, { width: 360, height: 640 });
    // Contrasto WCAG: colore del testo contro il primo sfondo pieno (alfa >= 0,85, senza gradienti) sopra il nero.
    const contrast = (sels, tag) => p.evaluate(({ sels, tag }) => {
      const parse = s => { const m = (s || '').match(/[\d.]+/g); if (!m) return null; return { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 }; };
      const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const L = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      const bgOf = e => { for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x), c = parse(cs.backgroundColor); if (c && c.a >= 0.85 && cs.backgroundImage === 'none') return { r: c.r * c.a, g: c.g * c.a, b: c.b * c.a }; } return { r: 0, g: 0, b: 0 }; };
      const out = [];
      for (const [name, sel, mode] of sels) {
        document.querySelectorAll(sel).forEach(e => {
          if (!e.getBoundingClientRect().width) return;
          const cs = getComputedStyle(e), bg = bgOf(mode === 'self-parent' ? e.parentElement : e);
          let fg = parse(mode === 'stroke' ? cs.stroke : cs.color); if (!fg) return;
          fg = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) };
          const l1 = L(fg), l2 = L(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          const size = parseFloat(cs.fontSize), weight = +cs.fontWeight || 400;
          const large = size >= 24 || (size >= 18.66 && weight >= 700);
          const need = mode === 'ui' || mode === 'stroke' || mode === 'disabled' ? 3 : large ? 3 : 4.5;
          out.push({ tag, name, ratio: Math.round(ratio * 100) / 100, need, size, weight, fg: cs.color, ok: ratio >= need });
        });
      }
      return out;
    }, { sels, tag });
    const head = [['titolo', '[data-pit-title]'], ['obiettivo', '[data-pit-title] + div'], ['cronometro', '[data-pit-clock]'], ['cartellini', '[data-pit-chip]']];
    const rows = [];
    rows.push(...await contrast([...head, ['tasto', '[data-pit-start]'], ['suggerimento', '[data-pit-hint]']], 'READY'));
    await tapSel(p, '[data-pit-start]'); await w(p, 1450);
    rows.push(...await contrast([['tasto spento', '[data-pit-start]', 'disabled']], 'LIGHTS'));
    // luci accese contro lo sfondo della riga dei comandi (C17) e segno che non è solo il colore (C18)
    const lightsInfo = await p.evaluate(() => [...document.querySelectorAll('[data-pit-light]')].map(e => ({ on: e.getAttribute('data-on'), kids: e.children.length, bg: getComputedStyle(e).backgroundColor })));
    rows.push(...await p.evaluate(() => {
      const parse = s => (s.match(/[\d.]+/g) || []).map(Number); const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const L = a => 0.2126 * lin(a[0]) + 0.7152 * lin(a[1]) + 0.0722 * lin(a[2]);
      const hud = parse(getComputedStyle(document.querySelector('[data-pit-controls]')).backgroundColor);
      return [...document.querySelectorAll('[data-pit-light][data-on="1"]')].map(e => { const c = parse(getComputedStyle(e).backgroundColor); const r = (Math.max(L(c), L(hud)) + 0.05) / (Math.min(L(c), L(hud)) + 0.05); return { tag: 'LIGHTS', name: 'luce accesa', ratio: Math.round(r * 100) / 100, need: 3, ok: r >= 3 }; });
    }));
    await shot(p, 'pit-360x640-lights-h');
    const on = lightsInfo.filter(x => x.on === '1'), off = lightsInfo.filter(x => x.on === '0');
    if (on.length !== 3) bad.push('C18 dopo 1450 ms le luci accese sono ' + on.length);
    if (!on.every(x => x.kids > 0)) bad.push('C18 luce accesa senza segno');
    await waitGo(p); await tapsGo(p);
    rows.push(...await contrast([['tasto VIA', '[data-pit-start]', 'disabled'], ['cronometro', '[data-pit-clock]'], ['cartellini', '[data-pit-chip]']], 'GO'));
    const goPrim = await p.evaluate(() => [...document.querySelectorAll('[data-pit-phase] button')].filter(e => !e.disabled && e.hasAttribute('data-primary')).length);
    if (goPrim !== 0) bad.push('C20 in GO tasti principali attivi: ' + goPrim);
    await finish(p); await w(p, 4000);
    rows.push(...await contrast([['tasto', '[data-pit-start]'], ['risultato', '[data-pit-result] > div']], 'DONE'));
    await tapSel(p, '[data-pit-help]'); await w(p, 300);
    rows.push(...await contrast([['regole titolo', '#pit-rules-title'], ['regole testo', '[data-pit-rules] p'], ['chiudi', '[data-pit-rules-close] svg', 'stroke']], 'REGOLE'));
    await tapSel(p, '[data-pit-rules-close]'); await w(p, 200);
    // partenza anticipata: anche la riga della penalità
    await tapSel(p, '[data-pit-start]'); await w(p, 100); await tapSel(p, '[data-pit-wheel="rr"]'); await waitGo(p); await tapsGo(p); await finish(p);
    rows.push(...await contrast([['risultato', '[data-pit-result] > div']], 'PARTENZA ANTICIPATA'));
    rows.forEach(r => console.log(`      ${r.ok ? 'ok ' : 'NO '} ${r.tag.padEnd(19)} ${r.name.padEnd(14)} ${String(r.ratio).padStart(6)} (min ${r.need})${r.size ? ` ${r.size}px/${r.weight}` : ''}`));
    rows.filter(r => !r.ok).forEach(r => bad.push(`C17 ${r.tag} ${r.name} ${r.ratio} < ${r.need}`));
    await ctx.close();
    // C19 fuoco visibile e C20 un solo tasto principale, partendo da READY
    {
      const { ctx, p, errs: e2 } = await openPit(b, { width: 360, height: 640 });
      const prim = () => p.evaluate(() => {
        const root = document.querySelector('[data-pit-phase]'), st = root.querySelector('[data-pit-start]');
        const bg = window.__pitPrimBg || (window.__pitPrimBg = getComputedStyle(st).backgroundColor);
        const btns = [...root.querySelectorAll('button')].filter(e => !e.disabled && (e.hasAttribute('data-primary') || getComputedStyle(e).backgroundColor === bg));
        const hud = [...root.querySelectorAll('[data-pit-controls] button')].map(e => { const r = e.getBoundingClientRect(); return [e.hasAttribute('data-pit-start'), r.width * r.height]; });
        const maxOther = Math.max(0, ...hud.filter(x => !x[0]).map(x => x[1])), startArea = (hud.find(x => x[0]) || [0, 0])[1];
        return { n: btns.length, onlyStart: btns.length === 1 && btns[0] === st, largest: startArea > maxOther };
      });
      const pr = await prim();
      if (!pr.onlyStart || !pr.largest) bad.push('C20 READY ' + JSON.stringify(pr));
      const seen = [];
      for (let i = 0; i < 80 && seen.length < 3; i++) {
        await p.keyboard.press('Tab');
        const f = await p.evaluate(() => {
          const a = document.activeElement, root = document.querySelector('[data-pit-phase]'); if (!a || !root.contains(a)) return null;
          const back = root.querySelector('[aria-label="Indietro"]');
          const id = a === back ? 'back' : a.hasAttribute('data-pit-help') ? 'help' : a.hasAttribute('data-pit-start') ? 'start' : null; if (!id) return null;
          const cs = getComputedStyle(a); const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
          return { id, ring, press: a.classList.contains('press') };
        });
        if (f && !seen.find(x => x.id === f.id)) seen.push(f);
      }
      if (seen.map(x => x.id).join(',') !== 'back,help,start') bad.push('C19 ordine del fuoco ' + seen.map(x => x.id).join(','));
      seen.forEach(x => { if (!x.ring || !x.press) bad.push(`C19 ${x.id} anello ${x.ring} press ${x.press}`); });
      await tapSel(p, '[data-pit-help]'); await w(p, 300);
      await p.keyboard.press('Tab'); await w(p, 100);
      const cf = await p.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { close: a.hasAttribute('data-pit-rules-close'), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 }; });
      if (!cf.close || !cf.ring) bad.push('C19 chiudi col Tab ' + JSON.stringify(cf));
      await p.keyboard.press('Escape'); await w(p, 200);
      await tapSel(p, '[data-pit-start]'); await w(p, 200);
      const pl = await prim(); if (pl.n !== 0) bad.push('C20 LIGHTS tasti principali ' + pl.n);
      await waitGo(p); await tapsGo(p); await finish(p);
      const pd = await prim(); if (!pd.onlyStart) bad.push('C20 DONE ' + JSON.stringify(pd));
      if (e2.length) bad.push('errori: ' + e2.join(' | '));
      await ctx.close();
    }
    if (errs.length) bad.push('errori: ' + errs.join(' | '));
    report(bad);
  },

  // 26/12 (giro di correzioni 1): la stessa prova del suggerimento e dei cartellini in inglese, a tutte le misure di M7,
  // F20, le 4 in più e 320x580 (la ruota più stretta), più i cartellini di ogni passo (2, 3, 4, OK) dove le ruote sono strette.
  async '(i) suggerimento e cartellini: mai sopra le ruote, in inglese a ogni misura, ogni passo nelle ruote strette'(b) {
    const bad = [];
    const sizes = [...F20, ...M7, ...EXTRA, [320, 580]].filter((s, i, all) => all.findIndex(x => x[0] === s[0] && x[1] === s[1]) === i);
    for (const [width, height] of sizes) {
      const tag = `en-${width}x${height}`;
      const { ctx, p, errs } = await openPit(b, { width, height, en: true });
      const m = await measure(p);
      if (m.startText !== 'START') bad.push(`${tag} non in inglese: ${m.startText}`);
      bad.push(...hintChipChecks(m, tag + '/ready'));
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    for (const en of [true, false]) for (const [width, height] of NARROW) {
      const tag = `${en ? 'en' : 'it'}-passi-${width}x${height}`;
      const { ctx, p, errs } = await openPit(b, { width, height, en });
      await tapSel(p, '[data-pit-start]'); await waitGo(p);
      for (let r = 0; r < 4; r++) {
        for (const k of WHEELS) { await tapSel(p, `[data-pit-wheel="${k}"]`); await w(p, r === 0 ? 150 : 120); }
        bad.push(...hintChipChecks(await measure(p), `${tag}/passo${r + 2}`));
        if (r === 0 && en && width === 320 && height === 580) await shot(p, `pit-${tag}-go`);
      }
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    report(bad);
  },

  // C27 (emendamento A1): telefono girato. La pista resta alta 180 px (ruote >= 44 px, risultato dentro la pista) e solo
  // allora il gioco scorre; RIPROVA resta scoperto e ogni riga del risultato si raggiunge scorrendo il gioco.
  async '(j) telefono girato 640x360 e 740x360: pista alta 180 px, il gioco scorre, RIPROVA scoperto'(b) {
    const bad = [];
    // Porta in vista ogni riga del risultato scorrendo solo il gioco; controlla RIPROVA a scorrimento 0.
    const land = p => p.evaluate(() => {
      const root = document.querySelector('[data-pit-phase]'), st = root.querySelector('[data-pit-start]');
      const R = root.parentElement.getBoundingClientRect(), nav = document.querySelector('[data-nav-swipe]');
      const A = { top: Math.max(0, R.top), bottom: Math.min(innerHeight, R.bottom, nav ? nav.getBoundingClientRect().top : Infinity) };
      const others = () => { let s = window.scrollY + document.documentElement.scrollTop; for (let e = root.parentElement; e; e = e.parentElement) s += e.scrollTop; return s; };
      root.scrollTop = 0;
      const sr = st.getBoundingClientRect(), hit = document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2);
      const out = { oy: getComputedStyle(root).overflowY, sh: root.scrollHeight, ch: root.clientHeight, startHit: !!(hit && hit.closest('[data-pit-start]')), startIn: sr.top >= A.top - 0.5 && sr.bottom <= A.bottom + 0.5, lines: [] };
      const res = root.querySelector('[data-pit-result]');
      if (res) for (const line of res.children) {
        let r = line.getBoundingClientRect();
        if (r.bottom > A.bottom) root.scrollTop += r.bottom - A.bottom + 1;
        if (r.top < A.top) root.scrollTop -= A.top - r.top + 1;
        r = line.getBoundingClientRect();
        const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        out.lines.push({ text: line.innerText.slice(0, 40), inA: r.top >= A.top - 0.5 && r.bottom <= A.bottom + 0.5, hit: !!(h && res.contains(h)), st: root.scrollTop, others: others() });
      }
      root.scrollTop = 0;
      return out;
    });
    const doneChecks = (d, L, ready, tag) => {
      bad.push(...resultChecks(d, tag), ...hintChipChecks(d, tag));
      if (d.rect.result && d.rect.result.height > d.rect.stage.height) bad.push(`${tag} risultato più alto della pista ${d.rect.result.height}>${d.rect.stage.height}`);
      if (!L.startHit || !L.startIn) bad.push(`${tag} RIPROVA coperto o fuori: hit ${L.startHit} dentro ${L.startIn}`);
      if (!L.lines.length) bad.push(`${tag} nessuna riga del risultato`);
      L.lines.forEach(x => { if (!x.inA || !x.hit || x.others !== 0) bad.push(`${tag} riga non raggiungibile "${x.text}" ${JSON.stringify(x)}`); });
      d.rect.wheels.forEach((r, i) => { if (!near(r, ready.rect.wheels[i])) bad.push(`${tag} ruota ${WHEELS[i]} si muove`); });
      if (!near(d.rect.car, ready.rect.car)) bad.push(`${tag} macchina si muove`);
    };
    for (const [width, height] of [[640, 360], [740, 360]]) {
      const tag = `land-${width}x${height}`;
      const { ctx, p, errs } = await openPit(b, { width, height });
      const r = await measure(p); const Lr = await land(p); await shot(p, `pit-${tag}-ready`);
      if (!(r.rect.stage.height >= PIT_MIN - 0.5)) bad.push(`${tag} pista bassa ${r.rect.stage.height}`);
      r.rect.wheels.forEach((x, i) => { if (!big(x)) bad.push(`${tag} C16 ruota ${WHEELS[i]} ${x.width}x${x.height}`); });
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (inter(r.rect.wheels[i], r.rect.wheels[j]) > 0) bad.push(`${tag} C16 ruote sovrapposte ${WHEELS[i]}/${WHEELS[j]}`);
      if (r.sw > r.iw) bad.push(`${tag} C2 larghezza ${r.sw}>${r.iw}`);
      if (Lr.oy !== 'auto' || !(Lr.sh > Lr.ch)) bad.push(`${tag} il gioco non scorre: ${Lr.oy} ${Lr.sh}/${Lr.ch}`);
      if (!Lr.startHit || !Lr.startIn) bad.push(`${tag} INIZIA coperto o fuori`);
      bad.push(...hintChipChecks(r, tag + '/ready'));
      await tapSel(p, '[data-pit-start]'); await waitGo(p); await tapsGo(p); await finish(p); await w(p, 4000);
      const d = await measure(p); const Ld = await land(p); await shot(p, `pit-${tag}-done`);
      if (d.phase !== 'done') bad.push(`${tag} fase ${d.phase}`);
      else doneChecks(d, Ld, r, tag + '/done');
      await p.evaluate(() => { const e = document.querySelector('[data-pit-phase]'); e.scrollTop = e.scrollHeight; });
      await shot(p, `pit-${tag}-done-scrolled`);
      await p.evaluate(() => { document.querySelector('[data-pit-phase]').scrollTop = 0; });
      // seconda partita con partenza anticipata: il riquadro più alto
      await tapSel(p, '[data-pit-start]'); await w(p, 100); await tapSel(p, '[data-pit-wheel="rr"]'); await w(p, 100);
      await waitGo(p); await tapsGo(p); await finish(p); await w(p, 4000);
      const f = await measure(p); const Lf = await land(p); await shot(p, `pit-${tag}-falsestart`);
      if (f.phase !== 'done') bad.push(`${tag} partenza anticipata: fase ${f.phase}`);
      else { doneChecks(f, Lf, r, tag + '/partenza'); if (!/Partenza anticipata/.test(f.result.text)) bad.push(`${tag} manca la penalità: ${f.result.text}`); }
      if (errs.length) bad.push(`${tag} errori: ${errs.join(' | ')}`);
      await ctx.close();
    }
    report(bad);
  },
});
