// 26/12 (Sprint 2, Edoardo: "nel Ghost lap si può allargare e mettere molto più dettagliata la telemetria"): Ghost Lap a
// tutto schermo. Cinque corsie di dati veri, cursore unico, finestra, rotazione, canali mancanti, scheda della Race e
// piastrella del Garage sulla loro sessione.   Uso: node test/build-test.js && node test/e2e/run164-ghost-schermo-intero.js [filtro]
const fs = require('fs'), path = require('path');
const H = require('./helpers');
const { open, login, goTab, tapSel, w, assert, run } = H;
const SHOTS = process.env.SHOTS || '/tmp/pge/ghost-full';
fs.mkdirSync(SHOTS, { recursive: true });
const NOW_BAKU = '2026-09-27T11:48:00Z', NOW_SEPANG = '2026-10-05T11:48:00Z';
const F1DIR = path.join(__dirname, '../../public/data/f1');
const shot = (p, name) => p.screenshot({ path: `${SHOTS}/${name}.png` });

async function openGhost(b, opts = {}) {
  const o = await open(b, { now: NOW_BAKU, width: 360, height: 740, ...opts });
  await login(o.p); await w(o.p, 800); await goTab(o.p, 'RACE'); await tapSel(o.p, '[data-ghost-open]'); await w(o.p, 600);
  return o;
}
const openView = async p => { await tapSel(p, '[data-ghost-expand="icon"]'); await w(p, 400); };
const win = async p => (await p.$eval('[data-ghost-full]', e => e.dataset.window)).split('-').map(Number);
// Punto della corsia alla frazione f della finestra: con la vista ruotata la distanza corre lungo Y.
async function pt(p, lane, f) {
  return p.evaluate(({ lane, f }) => {
    const v = document.querySelector('[data-ghost-full]'), r = v.querySelector(`[data-ghost-lane="${lane}"] [data-ghost-plot]`).getBoundingClientRect();
    return v.dataset.rotated === 'on' ? [r.left + r.width / 2, r.top + f * r.height] : [r.left + f * r.width, r.top + r.height / 2];
  }, { lane, f });
}
const tapAt = async (p, lane, f) => { const [x, y] = await pt(p, lane, f); await p.touchscreen.tap(x, y); await w(p, 200); };
// Misure della vista (stampate quando una prova fallisce).
const measure = p => p.evaluate(() => {
  const v = document.querySelector('[data-ghost-full]'), R = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const lanes = [...v.querySelectorAll('[data-ghost-lane]')].map(l => ({ k: l.dataset.ghostLane, ...R(l), plot: R(l.querySelector('[data-ghost-plot]')), traces: [...l.querySelectorAll('[data-ghost-trace]')].map(t => t.dataset.ghostTrace + ':' + t.dataset.n) }));
  const ro = v.querySelector('[data-ghost-full-readout]');
  return { vw: innerWidth, vh: innerHeight, view: R(v), rot: v.dataset.rotated, win: v.dataset.window, lanes, readout: { d: ro.dataset.d, dt: ro.dataset.dt, text: ro.innerText }, scroll: v.scrollHeight - v.clientHeight, pageW: document.documentElement.scrollWidth };
});
// Riferimenti calcolati nella pagina con le stesse funzioni pure e gli stessi giri veri dell'app.
const refAt = (p, sid, a, b, d) => p.evaluate(({ sid, a, b, d }) => {
  const G = window.__req('./logic/bt-ghost'), S = window.__req('./data/real-data')[sid], A = S.laps[a], B = S.laps[b];
  const one = L => ({ v: Math.round(G.at(L, 'v', d)), thr: Math.round(G.at(L, 'thr', d)), g: G.stepAt(L, 'g', d), brk: G.stepAt(L, 'brk', d) });
  return { A: one(A), B: one(B), dt: (G.at(B, 't', d) - G.at(A, 't', d)).toFixed(3), L: G.end(A) };
}, { sid, a, b, d });
const readRows = p => p.$$eval('[data-ghost-read]', rs => Object.fromEntries(rs.map(r => [r.dataset.ghostRead, { v: r.dataset.v, g: r.dataset.g, thr: r.dataset.thr, brk: r.dataset.brk }])));
// Inglese (come run162) e Android finto col tasto indietro (come run157).
const EN_PREF = () => { try { localStorage.setItem('bt-lang-pref', 'en'); } catch (e) {} };
async function loginEn(p, email = 'a@b.it', pw = 'x') { await p.fill('#authEmail', email); await p.fill('#authPw', pw); await tapSel(p, '[data-login-submit]'); await w(p, 1500); }
const capacitor = () => {
  const listeners = {};
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { addListener: (ev, cb) => { (listeners[ev] = listeners[ev] || []).push(cb); return Promise.resolve({ remove: () => {} }); }, exitApp: () => Promise.resolve(), minimizeApp: () => Promise.resolve() } } };
  window.__back = () => { (listeners.backButton || []).forEach(cb => cb({ canGoBack: false })); };
};
// Tocco vero al centro di un elemento; trascinamento col dito vero (CDP).
const centre = (p, sel) => p.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
const tapCentre = async (p, sel) => { const [x, y] = await centre(p, sel); await p.touchscreen.tap(x, y); await w(p, 250); };
async function touchDrag(p, from, to, steps, gap = 16) {
  const s = await p.context().newCDPSession(p), tp = ([x, y]) => [{ x, y, id: 1 }];
  await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(from) });
  for (let i = 1; i <= steps; i++) { await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps]) }); if (gap) await w(p, gap); }
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await s.detach(); await w(p, 250);
}
const curD = async p => { const s = await p.$eval('[data-ghost-full-readout]', e => e.dataset.d); return s === '' ? null : +s; };
// Finestra larga quanto [a, b], spostata dentro [0, L] (come la regola G14).
const keepW = (a, b, L) => { const wd = Math.round(b - a), s = Math.max(0, Math.min(L - wd, Math.round(a))); return [s, s + wd]; };
// Riferimenti di una finestra dai giri veri: campioni dentro, vertici del distacco, settori dal tempo del giro A.
const ref = (p, sid, a, b, d0, d1) => p.evaluate(({ sid, a, b, d0, d1 }) => {
  const G = window.__req('./logic/bt-ghost'), S = window.__req('./data/real-data')[sid], A = S.laps[a], B = S.laps[b];
  const inn = Lp => Lp.d.filter(d => d >= d0 && d <= d1).length;
  const dOfT = (Lp, T) => { for (let i = 0; i < Lp.t.length - 1; i++) if (Lp.t[i] <= T && T <= Lp.t[i + 1]) return Lp.d[i] + (Lp.d[i + 1] - Lp.d[i]) * (T - Lp.t[i]) / (Lp.t[i + 1] - Lp.t[i]); return null; };
  const all = [...new Set([...A.d, ...B.d])].sort((x, y) => x - y), ins = all.filter(d => d >= d0 && d <= d1), bef = all.filter(d => d < d0).pop(), aft = all.find(d => d > d1);
  const dv = [...(bef != null ? [bef] : []), ...ins, ...(aft != null ? [aft] : [])].map(d => [d, G.at(B, 't', d) - G.at(A, 't', d)]);
  const vs = [A, B].flatMap(Lp => Lp.d.map((d, i) => [d, Lp.v[i]]).filter(([d]) => d >= d0 && d <= d1).map(x => x[1]));
  return { L: A.d[A.d.length - 1], b1: dOfT(A, A.sectors[0]), b2: dOfT(A, A.sectors[0] + A.sectors[1]), nA: inn(A), nB: inn(B), dv, mxd: Math.max(0.05, ...ins.map(d => Math.abs(G.at(B, 't', d) - G.at(A, 't', d)))), vmin: Math.min(...vs), vmax: Math.max(...vs), corners: S.corners.map(c => ({ n: c.n, d: c.d, w: G.cornerDuel(A, B, c).window })) };
}, { sid, a, b, d0, d1 });
const traces = p => p.$$eval('[data-ghost-lane]', ls => ls.map(l => { const pl = l.querySelector('[data-ghost-plot]'); return { k: l.dataset.ghostLane, ph: +pl.getAttribute('height'), px: +pl.getAttribute('x'), pw: +pl.getAttribute('width'), ymin: l.querySelector('svg').dataset.ymin, ymax: l.querySelector('svg').dataset.ymax, ylab: [...l.querySelectorAll('svg text')].filter(t => !t.closest('g[clip-path]')).map(t => t.textContent), t: [...l.querySelectorAll('[data-ghost-trace]')].map(t => ({ who: t.dataset.ghostTrace, n: +t.dataset.n, mx: t.dataset.mx, dash: t.getAttribute('stroke-dasharray') || '', fill: t.getAttribute('fill'), pts: (t.getAttribute('points') || '').trim().split(/\s+/).filter(Boolean).map(s => s.split(',').map(Number)) })) }; }));
// Correzione 3 (regola 1, niente numeri inventati): ogni vertice disegnato di velocità, gas e marcia (a gradini) e ogni
// fascia del freno, riportato a (metro, valore) con la geometria vera (getScreenCTM, quindi anche con un transform) e con
// le tacche dell'asse y, contro i campioni veri del giro: quelli della finestra più uno per parte, entro 0,12 px.
const drawn = (p, sid, a, b) => p.evaluate(({ sid, a, b }) => {
  const S = window.__req('./data/real-data')[sid], laps = { A: S.laps[a], B: S.laps[b] }, v = document.querySelector('[data-ghost-full]');
  const [d0, d1] = v.dataset.window.split('-').map(Number), w = d1 - d0, bad = [], cnt = { v: 0, b: 0 }, KEY = { speed: 'v', thr: 'thr', gear: 'g' };
  const idx = Lp => { let i0 = 0, i1 = Lp.d.length - 1; while (i0 < Lp.d.length - 1 && Lp.d[i0 + 1] < d0) i0++; while (i1 > 0 && Lp.d[i1 - 1] > d1) i1--; return [i0, i1]; };
  v.querySelectorAll('[data-ghost-lane]').forEach(l => {
    const k = l.dataset.ghostLane, svg = l.querySelector('svg'), plot = svg.querySelector('[data-ghost-plot]');
    const px = +plot.getAttribute('x'), pw = +plot.getAttribute('width'), ph = +plot.getAttribute('height'), X = d => px + (d - d0) / w * pw;
    const toSvg = (el, x, y) => { const m = svg.getScreenCTM().inverse().multiply(el.getScreenCTM()); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
    if (KEY[k]) {
      const tk = [...svg.querySelectorAll(':scope > g')].filter(g => !g.getAttribute('clip-path') && g.querySelector('line') && g.querySelector('text')).map(g => [+g.querySelector('text').textContent, +g.querySelector('line').getAttribute('y1')]).sort((p, q) => p[0] - q[0]);
      if (tk.length < 2) { bad.push(k + ': tacche dell\'asse y ' + tk.length); return; }
      const [v1, y1] = tk[0], [v2, y2] = tk[tk.length - 1], Ye = val => y1 + (val - v1) * (y2 - y1) / (v2 - v1);
      ['A', 'B'].forEach(who => {
        const t = svg.querySelector(`[data-ghost-trace="${who}"]`), Lp = laps[who], key = KEY[k];
        if (!t) { if (Array.isArray(Lp[key]) && Lp[key].length === Lp.d.length) bad.push(`${k} ${who}: traccia assente`); return; }
        const [i0, i1] = idx(Lp), got = t.getAttribute('points').trim().split(/\s+/).map(s => toSvg(t, ...s.split(',').map(Number))), exp = [];
        for (let i = i0; i <= i1; i++) { exp.push([X(Lp.d[i]), Ye(Lp[key][i])]); if (k === 'gear' && i < i1) exp.push([X(Lp.d[i + 1]), Ye(Lp[key][i])]); }
        if (got.length !== exp.length) { bad.push(`${k} ${who}: ${got.length} vertici invece di ${exp.length}`); return; }
        got.forEach(([x, y], j) => { cnt.v++; if (Math.abs(x - exp[j][0]) > 0.12 || Math.abs(y - exp[j][1]) > 0.12) bad.push(`${k} ${who} vertice ${j}: ${x.toFixed(2)},${y.toFixed(2)} invece di ${exp[j][0].toFixed(2)},${exp[j][1].toFixed(2)}`); });
      });
    }
    if (k === 'brk') ['A', 'B'].forEach(who => {
      const t = svg.querySelector(`[data-ghost-trace="${who}"]`), Lp = laps[who];
      if (!t) { if (Array.isArray(Lp.brk) && Lp.brk.length === Lp.d.length) bad.push('brk ' + who + ': fasce assenti'); return; }
      const got = [...t.getAttribute('d').matchAll(/M([-\d.]+),([-\d.]+)H([-\d.]+)V([-\d.]+)H([-\d.]+)Z/g)].map(m => { const [xa, ya] = toSvg(t, +m[1], +m[2]), [xb, yb] = toSvg(t, +m[3], +m[4]); return [xa, xb, Math.min(ya, yb), Math.max(ya, yb)]; });
      // fascia: dal primo campione col freno al primo campione senza (o all'ultimo della finestra), larga almeno 0,8 px
      const [i0, i1] = idx(Lp), exp = []; let on = null;
      for (let i = i0; i <= i1; i++) { const o = Lp.brk[i] >= .5; if (o && on == null) on = i; if ((!o || i === i1) && on != null) { const xa = X(Lp.d[on]); exp.push([xa, Math.max(xa + .8, X(Lp.d[i]))]); on = null; } }
      if (got.length !== exp.length) { bad.push(`brk ${who}: ${got.length} fasce invece di ${exp.length}`); return; }
      got.forEach((g, j) => { cnt.b++; const row = who === 'A' ? g[2] >= 0 && g[3] <= ph / 2 : g[2] >= ph / 2 && g[3] <= ph; if (Math.abs(g[0] - exp[j][0]) > 0.12 || Math.abs(g[1] - exp[j][1]) > 0.12 || !row) bad.push(`brk ${who} fascia ${j}: ${g.map(x => x.toFixed(2))} invece di ${exp[j].map(x => x.toFixed(2))}`); });
    });
  });
  return { bad: bad.slice(0, 6), nbad: bad.length, cnt, win: [d0, d1] };
}, { sid, a, b });
// G6, G26, G32: controlli di ogni misura della vista (torna l'elenco dei problemi; vuoto = a posto).
const audit = p => p.evaluate(() => {
  const v = document.querySelector('[data-ghost-full]'), bad = [], W = innerWidth, H = innerHeight, rot = v.dataset.rotated === 'on';
  const R = e => e.getBoundingClientRect(), r4 = e => { const r = R(e); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); };
  const inside = r => r.left >= -0.5 && r.top >= -0.5 && r.right <= W + 0.5 && r.bottom <= H + 0.5;
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const nm = e => e.getAttribute('aria-label') || e.textContent.trim().slice(0, 14) || e.tagName;
  const vr = R(v);
  if (Math.abs(vr.width - W) > 1 || Math.abs(vr.height - H) > 1) bad.push('vista ' + r4(v));
  if (v.scrollHeight - v.clientHeight > 1) bad.push('la vista scorre');
  v.querySelectorAll('*').forEach(e => { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight - e.clientHeight > 1) bad.push('scorre dentro: ' + nm(e)); });
  if (document.documentElement.scrollWidth > W) bad.push('pagina larga ' + document.documentElement.scrollWidth);
  const lanes = [...v.querySelectorAll('[data-ghost-lane]')], plots = lanes.map(l => l.querySelector('[data-ghost-plot]'));
  const top = v.querySelector('[data-ghost-full-top]'), bar = v.querySelector('[data-ghost-winbar]'), sc = bar && bar.scrollWidth > bar.clientWidth + 1;
  top.querySelectorAll('button').forEach(e => { if (!inside(R(e))) bad.push('fuori: ' + nm(e)); });
  v.querySelectorAll('[data-ghost-win], [data-ghost-zoom]').forEach(e => { if (!inside(R(e)) && !(sc && inside(R(bar)) && e.offsetLeft + e.offsetWidth <= bar.scrollWidth)) bad.push('fuori: ' + nm(e)); });
  [...lanes, ...v.querySelectorAll('[data-ghost-brush], [data-ghost-full-readout], [data-ghost-missing], [data-ghost-pan]')].forEach(e => { if (!inside(R(e))) bad.push('fuori: ' + (e.dataset.ghostLane || nm(e)) + ' ' + r4(e)); });
  if (lanes.some(l => l.offsetHeight > lanes[0].offsetHeight)) bad.push('la velocità non è la corsia più grande');
  const long = r => Math.max(r.width, r.height), along = r => rot ? [r.top, r.height] : [r.left, r.width], [a0, n0] = along(R(plots[0]));
  lanes.forEach((l, i) => { const pr = R(plots[i]), [a, n] = along(pr); if (long(pr) < long(R(l)) - 40) bad.push('asse y oltre 40 px: ' + l.dataset.ghostLane); if (Math.abs(a - a0) > 1 || Math.abs(n - n0) > 1) bad.push('grafico non allineato: ' + l.dataset.ghostLane); });
  const heads = [...v.querySelectorAll('[data-ghost-lane-head]')], corners = [...v.querySelectorAll('[data-ghost-full-corner]')];
  corners.forEach(c => { const r = R(c); if (plots.some(pl => hit(r, R(pl))) || heads.some(h => hit(r, R(h.firstChild)))) bad.push('etichetta di curva su un grafico: ' + c.textContent); });
  if (!rot && H > W) { if (top.offsetHeight > 52) bad.push('barra in alto ' + top.offsetHeight); if (bar && bar.offsetHeight > 52) bad.push('barra della finestra ' + bar.offsetHeight); }
  const small = [...v.querySelectorAll('button, [role="button"], [tabindex="0"]')].filter(e => !e.matches('[data-ghost-lanes], [data-ghost-brush]') && R(e).width > 0);
  small.forEach((e, i) => {
    const r = R(e), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (r.width < 43.5 || r.height < 43.5) bad.push('piccolo: ' + nm(e) + ' ' + r4(e));
    if (!t || !e.contains(t)) bad.push('coperto: ' + nm(e));
    small.slice(i + 1).forEach(f => { if (hit(r, R(f))) bad.push('si toccano: ' + nm(e) + ' / ' + nm(f)); });
    if (plots.some(pl => hit(r, R(pl)))) bad.push('comando su un grafico: ' + nm(e));
  });
  ['[data-ghost-lanes]', '[data-ghost-brush]'].forEach(s => { const r = R(v.querySelector(s)); if (r.width <= 44 || r.height <= 44) bad.push('troppo piccolo: ' + s); });
  heads.forEach(h => { if (h.scrollWidth > h.clientWidth + 1) bad.push('intestazione tagliata: ' + h.textContent); plots.forEach((pl, j) => { if (!lanes[j].contains(h) && hit(R(h), R(pl))) bad.push('intestazione su un altro grafico: ' + h.textContent); }); });
  v.querySelectorAll('[data-ghost-win]').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) bad.push('chip tagliato: ' + e.textContent); });
  const ti = v.querySelector('[data-ghost-full-title]');
  if (ti.scrollWidth > ti.clientWidth + 1) {   // si può tagliare solo il nome del luogo
    const tn = [...ti.childNodes].filter(n => n.nodeType === 3 && n.textContent.includes(' · ')).pop(), rg = document.createRange();
    rg.setStart(ti, 0); rg.setEnd(tn, tn.textContent.indexOf(' · ')); const pr = rg.getBoundingClientRect(), tr = R(ti);
    if ((rot ? pr.bottom - tr.bottom : pr.right - tr.right) > 0.5) bad.push('titolo tagliato prima del luogo: ' + ti.textContent);
  }
  const ro = v.querySelector('[data-ghost-full-readout]'), rr = R(ro);
  [...ro.children].forEach(c => { const r = R(c); if (r.right > rr.right + 1 || r.left < rr.left - 1 || r.bottom > rr.bottom + 1 || r.top < rr.top - 1) bad.push('lettura tagliata: ' + c.textContent); });
  const mi = v.querySelector('[data-ghost-missing]'); if (mi.scrollHeight > mi.clientHeight + 1 || mi.scrollWidth > mi.clientWidth + 1) bad.push('riga dei dati mancanti tagliata');
  const apart = (els, what) => { const rs = els.map(R); rs.forEach((a, i) => rs.slice(i + 1).forEach((b2, j) => { if (hit(a, b2)) bad.push(what + ' sovrapposte: ' + els[i].textContent + '/' + els[i + 1 + j].textContent); })); };
  apart([...corners, ...v.querySelectorAll('[data-ghost-clabel]')], 'etichette di curva');
  lanes.forEach(l => apart([...l.querySelectorAll('svg text')].filter(t => !t.closest('g[clip-path]')), 'tacche y ' + l.dataset.ghostLane));
  apart([...v.querySelectorAll('[data-ghost-dtick]')], 'tacche della distanza');
  return bad;
});
// Correzione 1 (26/12): nessuna intestazione sopra i dati. Rettangoli delle intestazioni contro i grafici; poi, con le
// intestazioni rese "toccabili" solo per la misura, per ogni vertice delle tracce, centro delle fasce del freno ed
// etichetta di curva dentro il grafico l'elemento in cima è nella sua corsia (traccia, fascia, grafico), mai un'intestazione.
const cover = p => p.evaluate(() => {
  const v = document.querySelector('[data-ghost-full]'), R = e => e.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const heads = [...v.querySelectorAll('[data-ghost-lane-head]')], plots = [...v.querySelectorAll('[data-ghost-plot]')], out = { inter: 0, pts: 0, bands: 0, labels: 0, covered: 0, bad: [] };
  heads.forEach(h => plots.forEach(pl => { if (hit(R(h), R(pl))) { out.inter++; out.bad.push('intestazione su un grafico: ' + h.textContent.slice(0, 24)); } }));
  const pe = heads.map(h => h.style.pointerEvents); heads.forEach(h => { h.style.pointerEvents = 'auto'; });
  const top = (x, y, lane, what) => { const t = document.elementFromPoint(x, y), hd = t && t.closest('[data-ghost-lane-head]'); if (!t || hd || !lane.contains(t)) { out.covered++; if (out.bad.length < 12) out.bad.push(what + ' coperto da ' + (hd ? 'intestazione' : t ? t.tagName : 'niente')); } };
  v.querySelectorAll('[data-ghost-lane]').forEach(l => {
    const svg = l.querySelector('svg'), m = svg.getScreenCTM(), pr = R(l.querySelector('[data-ghost-plot]')), k = l.dataset.ghostLane;
    const inPlot = q => q.x > pr.left + 0.5 && q.x < pr.right - 0.5 && q.y > pr.top + 0.5 && q.y < pr.bottom - 0.5 && q.x < W && q.y < H;
    l.querySelectorAll('[data-ghost-trace]').forEach(t => {
      if (t.tagName === 'polyline') (t.getAttribute('points') || '').trim().split(/\s+/).forEach(s => { const [x, y] = s.split(',').map(Number), q = new DOMPoint(x, y).matrixTransform(m); if (!inPlot(q)) return; out.pts++; top(q.x, q.y, l, k + ' ' + t.dataset.ghostTrace + ' vertice'); });
      else for (const r of (t.getAttribute('d') || '').matchAll(/M([-\d.]+),([-\d.]+)H([-\d.]+)V([-\d.]+)/g)) { const q = new DOMPoint((+r[1] + +r[3]) / 2, (+r[2] + +r[4]) / 2).matrixTransform(m); if (!inPlot(q)) continue; out.bands++; top(q.x, q.y, l, 'fascia ' + t.dataset.ghostTrace); }
    });
    l.querySelectorAll('[data-ghost-clabel]').forEach(c => { const r = R(c); out.labels++; if (heads.some(h => hit(r, R(h)))) { out.covered++; out.bad.push('etichetta ' + c.textContent + ' sotto un\'intestazione'); } top(r.left + r.width / 2, r.top + r.height / 2, l, 'etichetta ' + c.textContent); });
  });
  heads.forEach((h, i) => { h.style.pointerEvents = pe[i]; });
  return out;
});
// Correzioni 4 e 8: lettura su una riga dentro la sua striscia, titolo su una riga dentro la barra (misure di layout,
// valide anche con la vista ruotata).
const lineFit = p => p.evaluate(() => {
  const v = document.querySelector('[data-ghost-full]'), ro = v.querySelector('[data-ghost-full-readout]'), cs = getComputedStyle(ro), bad = [];
  const lh = parseFloat(cs.lineHeight), right = ro.clientWidth - parseFloat(cs.paddingRight) + 1, kids = [...ro.children].map(c => ({ l: c.offsetLeft - ro.offsetLeft, t: c.offsetTop - ro.offsetTop, w: c.offsetWidth, h: c.offsetHeight, x: c.innerText }));
  kids.forEach(c => { if (c.l + c.w > right || c.l < 0 || c.t < -1 || c.t + c.h > ro.clientHeight + 1 || c.h > lh + 1) bad.push('lettura fuori o a capo: ' + c.x + ' ' + JSON.stringify([c.l, c.t, c.w, c.h, ro.clientWidth, ro.clientHeight])); });
  if (kids.length > 1 && Math.max(...kids.map(c => c.t)) - Math.min(...kids.map(c => c.t)) > 1) bad.push('lettura su più righe');
  const ti = v.querySelector('[data-ghost-full-title]'), tb = v.querySelector('[data-ghost-full-top]');
  if (ti.offsetHeight > 30 || ti.offsetTop < tb.offsetTop || ti.offsetTop + ti.offsetHeight > tb.offsetTop + tb.offsetHeight) bad.push('titolo a capo o fuori: ' + ti.offsetHeight + ' ' + ti.textContent);
  if (ti.scrollWidth > ti.clientWidth + 1) {   // tagliato: i codici devono restare interi, con posto per i puntini
    const tn = [...ti.childNodes].filter(n => n.nodeType === 3 && n.textContent.includes(' · ')).pop();
    if (!tn) bad.push('titolo tagliato: ' + ti.textContent);
    else { const rg = document.createRange(); rg.setStart(ti, 0); rg.setEnd(tn, tn.textContent.indexOf(' · ')); const r = rg.getBoundingClientRect(), len = Math.max(r.width, r.height); if (len + 0.8 * parseFloat(getComputedStyle(ti).fontSize) > ti.clientWidth) bad.push('titolo tagliato prima del luogo: ' + ti.textContent); }
  }
  return { bad, text: ro.innerText.replace(/\s+/g, ' '), brk: [...ro.querySelectorAll('[data-ghost-read]')].map(r => r.dataset.brk).join('') };
});
// Metri dove frenano tutti e due (tratti di almeno 30 m, il centro): la lettura più lunga.
const bothBrake = p => p.evaluate(() => {
  const G = window.__req('./logic/bt-ghost'), S = window.__req('./data/real-data').baku2026q, A = S.laps.RUS, B = S.laps.LEC, L = Math.round(G.end(A)), mids = [];
  let s = null; for (let m = 0; m <= L; m++) { const on = G.stepAt(A, 'brk', m) >= 0.5 && G.stepAt(B, 'brk', m) >= 0.5; if (on && s == null) s = m; if ((!on || m === L) && s != null) { if (m - s >= 30) mids.push(Math.round((s + m) / 2)); s = null; } }
  return { L, mids };
});
// G27: contrasto (colore calcolato sul primo fondo con alfa >= 0,85, sopra il nero; tracce sul fondo delle corsie).
const contrast = p => p.evaluate(() => {
  const v = document.querySelector('[data-ghost-full]'), rows = [];
  const parse = s => { s = String(s || '').trim(); if (s[0] === '#') { const h = s.slice(1), f = h.length === 3 ? h.split('').map(c => c + c).join('') : h; return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)).concat(1); } const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const over = (c, bg) => c[3] >= 1 ? c : [0, 1, 2].map(i => c[i] * c[3] + bg[i] * (1 - c[3])).concat(1);
  const hex = c => '#' + c.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  const bgOf = e => { for (let x = e; x; x = x.parentElement) { const c = parse(getComputedStyle(x).backgroundColor); if (c && c[3] >= 0.85) return over(c, [0, 0, 0, 1]); } return [0, 0, 0, 1]; };
  const PLOT = parse('#0B0B0E'), plots = [...v.querySelectorAll('[data-ghost-plot]')].map(e => e.getBoundingClientRect());
  const onPlot = e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return plots.some(q => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom); };
  const add = (what, col, bg, min) => { const c = over(parse(col), bg), x = lum(c), y = lum(bg), r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); rows.push({ what, col: hex(c), bg: hex(bg), r: Math.round(r * 100) / 100, min, ok: r >= min }); };
  const tmin = e => { const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), fw = +cs.fontWeight || 400; return fs >= 24 || (fs >= 18.66 && fw >= 700) ? 3 : 4.5; };
  v.querySelectorAll('[data-ghost-lane-head] span, [data-ghost-win], [data-ghost-full-corner], [data-ghost-full-title], [data-ghost-full-title] span, [data-ghost-full-readout] span, [data-ghost-full-readout] b, [data-ghost-missing]').forEach(e => {
    const t = e.textContent.trim(), glyph = /^[■▢]$/.test(t), what = (e.dataset.ghostWin ? 'chip ' + (e.getAttribute('aria-pressed') === 'true' ? 'attivo ' : '') : '') + (e.closest('[data-ghost-lane-head]') ? 'intestazione ' : '') + t.slice(0, 22);
    add(what, getComputedStyle(e).color, bgOf(e), glyph ? 3 : tmin(e));
  });
  v.querySelectorAll('[data-ghost-zoom], [data-ghost-pan], [data-ghost-full-close], [data-ghost-rotate]').forEach(e => add('icona ' + e.getAttribute('aria-label') + (e.disabled ? ' (spenta)' : ''), getComputedStyle(e).color, bgOf(e), 3));
  v.querySelectorAll('svg text').forEach(e => { if (e.closest('[data-ghost-brush]')) return; add('testo svg ' + e.textContent, getComputedStyle(e).fill, onPlot(e) ? PLOT : bgOf(e.closest('svg').parentElement), 4.5); });
  v.querySelectorAll('[data-ghost-trace]').forEach(e => { const lane = e.closest('[data-ghost-lane]').dataset.ghostLane, f = e.getAttribute('fill'); add('traccia ' + lane + ' ' + e.dataset.ghostTrace, e.getAttribute('stroke'), PLOT, 3); if (f && f !== 'none') add('fascia ' + lane + ' ' + e.dataset.ghostTrace, getComputedStyle(e).fill, PLOT, 3); });
  v.querySelectorAll('[data-ghost-cursor]').forEach((e, i) => { if (!i) add('cursore', getComputedStyle(e).backgroundColor, PLOT, 3); });
  return rows;
});
const printTable = (tag, rows) => { const seen = new Set(); console.log('      G27 ' + tag + ' (elemento | colore | fondo | rapporto | minimo)'); rows.forEach(r => { const k = r.what + r.col + r.bg; if (seen.has(k)) return; seen.add(k); console.log(`        ${r.ok ? '  ' : '!!'} ${r.what} | ${r.col} | ${r.bg} | ${r.r} | ${r.min}`); }); };
// G23: parole italiane vietate in inglese; G23b: le parole dei testi italiani "ghost.*" che l'inglese non usa.
const DENY = /(^|[^\p{L}])(DATI VERI|DATO VERO|giri|giro|sovrapposti|metro per metro|QUALIFICHE|ULTIMA|PILOTA|VELOCITÀ|LUNGO|TOCCA|SCORRI|DISTACCO|sopra la riga|dietro|grafico|leggere|valori|punto|marcia|gas|freno|CURVA|curve|Scegli|frena|frenata|più tardi|minima|apice|torna|prima|dal via|NESSUNO|STESSO|STESSA|PIENO|DOPO|PASSA|VELOCE|CENTRO|PARI|GUADAGNA|Chiudi|GUARDA|Invia|AFFIANCATI|DAVANTI|Pausa|Rallenty|Uscita|vetture|insieme|Posizioni|interpolate|Indietro|Telemetria|campioni|incertezza|lunghezza|ufficiale|anteprima|pubblicità|permesso|ricavate|Non nei dati|motore|pressione|sterzo|temperature|gomme|acceso|spento|COMPLETA|APRI|Ruota|orizzontale|Ingrandisci|Riduci|Sposta|settore|tutto schermo|Qualifiche|dati|dell)(?![\p{L}])/iu;
const ALLOW = new Set(['ghost', 'tracinginsights', 'fastf', 'formula', 'speed', 'trap', 'baku', 'sepang', 'lusail']);
function denyB() {
  const src = fs.readFileSync(path.join(__dirname, '../../src/App.jsx'), 'utf8'), EN = require('../../src/logic/i18n-en.js').STR, words = new Set(), re = /tl\("(ghost\.[\w.-]+)",\s*"((?:[^"\\]|\\.)*)"/g;
  for (let m; (m = re.exec(src));) {
    const en = String(EN[m[1]] || '');
    (m[2].replace(/\{[^}]*\}/g, ' ').match(/\p{L}{4,}/gu) || []).forEach(x => { const l = x.toLowerCase(); if (!new RegExp(`(^|[^\\p{L}])${l}(?![\\p{L}])`, 'iu').test(en) && !ALLOW.has(l)) words.add(l); });
  }
  return { n: words.size, re: new RegExp(`(^|[^\\p{L}])(${[...words].join('|')})(?![\\p{L}])`, 'iu') };
}
// Testi di [data-ghost] e [data-ghost-full] più aria-label, aria-labelledby e title dentro.
const texts = p => p.evaluate(() => { const out = []; ['[data-ghost]', '[data-ghost-full]'].forEach(s => { const r = document.querySelector(s); if (!r) return; out.push(r.innerText); [r, ...r.querySelectorAll('*')].forEach(e => { ['aria-label', 'title'].forEach(a => { const x = e.getAttribute(a); if (x) out.push(x); }); const lb = e.getAttribute('aria-labelledby'); if (lb) lb.split(/\s+/).forEach(id => { const t = document.getElementById(id); if (t) out.push(t.textContent); }); }); }); return out.join('\n'); });
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.max(0, Math.ceil(q * s.length) - 1)]; };

run({
  async '(a) apertura e corsie: un tocco apre cinque corsie di dati veri, grandi, senza scorrere'(b) {
    const { ctx, p, errs } = await openGhost(b);
    const icon = await p.$eval('[data-ghost-expand="icon"]', e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, h: r.height, label: e.getAttribute('aria-label'), inCard: !!e.closest('div').parentElement.querySelector('[data-ghost-chart="speed"]'), top: e.contains(t) }; });
    assert(icon.w >= 44 && icon.h >= 44 && icon.top && icon.inCard && icon.label === 'Telemetria a tutto schermo', 'icona: ' + JSON.stringify(icon));
    const btn = await p.$eval('[data-ghost-expand="button"]', e => ({ h: e.getBoundingClientRect().height, t: e.innerText.trim() }));
    assert(btn.h >= 44 && btn.t === 'APRI LA TELEMETRIA COMPLETA', 'tasto: ' + JSON.stringify(btn));
    assert(!(await p.$('[data-ghost-full]')) && !(await p.$('[data-ghost-lane]')), 'vista montata prima del tocco');
    await shot(p, 'ghost-page-360x740');
    // Primo fotogramma completo: clic e controllo nel requestAnimationFrame dopo.
    const first = await p.evaluate(() => new Promise(res => { document.querySelector('[data-ghost-expand="icon"]').click(); requestAnimationFrame(() => { const v = document.querySelector('[data-ghost-full]'); if (!v) return res(null); const t = [...v.querySelectorAll('[data-ghost-trace]')]; res({ lanes: v.querySelectorAll('[data-ghost-lane]').length, ok: t.every(x => +x.dataset.n > 0 && (x.getAttribute('points') || x.getAttribute('d'))), speedH: v.querySelector('[data-ghost-lane="speed"]').offsetHeight }); }); }));
    assert(first && first.lanes === 5 && first.ok && first.speedH >= 170, 'primo fotogramma: ' + JSON.stringify(first));
    await w(p, 400);
    const m = await measure(p);
    assert(Math.abs(m.view.w - 360) <= 1 && Math.abs(m.view.h - 740) <= 1 && m.win === '0-6003' && m.rot === 'off', 'vista: ' + JSON.stringify(m));
    assert(m.lanes.map(l => l.k).join() === 'speed,delta,thr,brk,gear', 'corsie: ' + JSON.stringify(m.lanes));
    const [sp, de, th, br, ge] = m.lanes;
    assert(sp.h >= 170 && sp.plot.h >= 140 && de.h >= 60 && th.h >= 60 && ge.h >= 60 && br.h >= 32, 'altezze: ' + JSON.stringify(m.lanes));
    assert(m.lanes.every(l => l.plot.w >= l.w - 40 && Math.abs(l.plot.w - sp.plot.w) <= 1 && Math.abs(l.plot.x - sp.plot.x) <= 1), 'grafici allineati');
    assert(m.lanes.every(l => l.h <= sp.h), 'la velocità è la corsia più grande');
    assert(m.scroll <= 1 && m.pageW <= m.vw, 'scorre: ' + m.scroll + ' ' + m.pageW);
    assert(sp.traces.length === 2 && th.traces.length === 2 && ge.traces.length === 2 && br.traces.length === 2 && de.traces.join() .startsWith('delta:'), 'tracce: ' + JSON.stringify(m.lanes));
    const v = await p.$eval('[data-ghost-full]', e => ({ role: e.getAttribute('role'), modal: e.getAttribute('aria-modal'), name: e.getAttribute('aria-label'), heads: [...e.querySelectorAll('[data-ghost-lane]')].map(l => l.innerText.replace(/\s+/g, ' ')), lanes: [...e.querySelectorAll('[data-ghost-lane]')].map(l => [l.getAttribute('role'), l.dataset.laneKind, l.getAttribute('aria-label')]), miss: e.querySelector('[data-ghost-missing]').innerText.trim(), old: e.querySelectorAll('[data-ghost-chart], [data-ghost-readout]').length, brk: e.querySelector('[data-ghost-lane="brk"]').textContent, zero: !!e.querySelector('[data-ghost-zero]') }));
    assert(v.role === 'dialog' && v.modal === 'true' && /RUS/.test(v.name) && /LEC/.test(v.name) && v.old === 0, 'dialogo: ' + JSON.stringify(v));
    assert(v.lanes.every(([r, k, l]) => r === 'img' && k === 'real' && /RUS/.test(l) && /LEC/.test(l)), 'corsie aria');
    assert(/VELOCITÀ.*km\/h.*DATO VERO/.test(v.heads[0]) && /DISTACCO.*\bs\b.*DATO VERO/.test(v.heads[1]) && /GAS.*%.*DATO VERO/.test(v.heads[2]) && /FRENO.*acceso\/spento.*DATO VERO/.test(v.heads[3]) && /MARCIA · 1-8.*DATO VERO/.test(v.heads[4]), 'intestazioni: ' + v.heads.join(' | '));   // 26/12: "MARCIA · 1-8", non più "marcia" due volte
    // Correzione 11: corsie e minimappa sono cursori (role slider) con nome e posizione in metri; il distacco non ripete i codici
    const sl = await p.$eval('[data-ghost-full]', e => ['[data-ghost-lanes]', '[data-ghost-brush]'].map(s => { const x = e.querySelector(s); return ['role', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'].map(a => x.getAttribute(a)); }));
    assert(sl[0][0] === 'slider' && /^Corsie/.test(sl[0][1]) && sl[0][2] === '0' && sl[0][3] === '6003' && sl[0][4] === '0' && sl[0][5] === 'nessun punto scelto' && sl[1][0] === 'slider' && /^Minimappa/.test(sl[1][1]) && sl[1][4] === '0' && sl[1][5] === '0-6.003 m', 'cursori accessibili: ' + JSON.stringify(sl));
    assert(!/ di RUS e LEC/.test(v.lanes[1][2]), 'nome della corsia del distacco: ' + v.lanes[1][2]);
    assert(/RUS/.test(v.brk) && /LEC/.test(v.brk) && v.zero, 'fasce del freno con i codici e riga dello zero');
    assert(v.miss === 'Non nei dati: giri motore, DRS, pressione del freno, sterzo, temperature delle gomme', 'riga dei dati mancanti: ' + v.miss);
    await shot(p, 'ghost-full-360x740');
    await tapSel(p, '[data-ghost-full-close]'); await w(p, 300);
    await tapSel(p, '[data-ghost-expand="button"]'); await w(p, 400);
    assert(await p.$('[data-ghost-full]'), 'il tasto non apre la vista');
    // G1: B = VER nella pagina, poi di nuovo la vista: titolo e corsie dicono VER
    await tapSel(p, '[data-ghost-full-close]'); await w(p, 300); await tapSel(p, '[data-ghost-b="VER"]'); await w(p, 300); await openView(p);
    const ver = await p.$eval('[data-ghost-full]', e => ({ title: e.querySelector('[data-ghost-full-title]').innerText, lanes: [...e.querySelectorAll('[data-ghost-lane]')].map(l => l.getAttribute('aria-label')) }));
    assert(/RUS vs .*VER/.test(ver.title) && ver.lanes.every(l => /RUS/.test(l) && /VER/.test(l)), 'con VER: ' + JSON.stringify(ver));
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(c) cursore e lettura: il tocco va al metro giusto, i valori sono quelli veri, mai una marcia inventata'(b) {
    const { ctx, p, errs } = await openGhost(b); await openView(p);
    const L = 6003;
    for (const f of [0.25, 0.75]) {
      await tapAt(p, 'speed', f);
      const m = await measure(p), d = +m.readout.d;
      assert(Math.abs(d - f * L) <= 0.015 * L && m.win === '0-6003', `tocco ${f}: ` + JSON.stringify(m.readout));
      const cs = await p.$$eval('[data-ghost-cursor]', es => es.map(e => e.dataset.d));
      assert(cs.length === 5 && cs.every(x => x === String(d)), 'cursori: ' + cs);
      const ax = await p.$eval('[data-ghost-lanes]', e => [e.getAttribute('aria-valuenow'), e.getAttribute('aria-valuetext')]);
      assert(ax[0] === String(d) && ax[1] === String(d).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' m', 'posizione per il lettore di schermo: ' + ax);
    }
    for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      await tapAt(p, f === 0.5 ? 'gear' : 'speed', f);
      const d = +(await p.$eval('[data-ghost-full-readout]', e => e.dataset.d)), R = await refAt(p, 'baku2026q', 'RUS', 'LEC', d), got = await readRows(p);
      for (const k of ['A', 'B']) assert(+got[k].v === R[k].v && +got[k].thr === R[k].thr && +got[k].g === R[k].g && +got[k].brk === R[k].brk, `valori a ${d} m (${k}): ` + JSON.stringify([got[k], R[k]]));
      assert((await p.$eval('[data-ghost-full-readout]', e => e.dataset.dt)) === R.dt, 'distacco a ' + d);
    }
    // G10: zoom su 2440-2540 m e cursore a 2488 m, tra la 6ª (2481,8 m) e la 4ª (2494,1 m) di RUS.
    await tapAt(p, 'speed', 2490 / L);
    for (let i = 0; i < 8; i++) { const [a, z] = await win(p); if (z - a <= 100) break; await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); }
    const [a, z] = await win(p);
    assert(z - a === 100 && a <= 2488 && z >= 2488, 'finestra: ' + a + '-' + z);
    assert(await p.$eval('[data-ghost-zoom="in"]', e => e.disabled), 'zoom in non disattivato a 100 m');
    { const dk = await p.$$eval('[data-ghost-dtick]', es => es.map(e => e.textContent)); assert(dk.length >= 3, 'tacche della distanza a 100 m: ' + dk); }
    await tapAt(p, 'speed', (2488 - a) / (z - a));
    const d = +(await p.$eval('[data-ghost-full-readout]', e => e.dataset.d));
    const got = await readRows(p);
    assert(Math.abs(d - 2488) <= 2 && got.A.g === '6', 'marcia di RUS a ' + d + ' m: ' + got.A.g);
    // G10 anche nella corsia della marcia: RUS in 6ª fino a 2494,1 m, poi 4ª; ogni vertice a gradini sui campioni veri
    {
      const DR = await drawn(p, 'baku2026q', 'RUS', 'LEC');
      const lv = await p.evaluate(() => { const l = document.querySelector('[data-ghost-lane="gear"]'), svg = l.querySelector('svg'), t = svg.querySelector('[data-ghost-trace="A"]'), tk = [...svg.querySelectorAll(':scope > g')].filter(g => !g.getAttribute('clip-path')).map(g => [+g.querySelector('text').textContent, +g.querySelector('line').getAttribute('y1')]).sort((p, q) => p[0] - q[0]), [g1, y1] = tk[0], [g2, y2] = tk[tk.length - 1]; return [...new Set(t.getAttribute('points').trim().split(/\s+/).map(s => Math.round((g1 + (+s.split(',')[1] - y1) * (g2 - g1) / (y2 - y1)) * 10) / 10))]; });
      assert(!DR.nbad && lv.includes(6) && lv.includes(4) && !lv.includes(5), `G10 corsia della marcia a 100 m: livelli ${lv}, ${DR.bad.join(' | ')}`);
    }
    await shot(p, 'ghost-full-100m');
    // G11 trascinamento col dito vero; G6 la rotella non fa scorrere niente
    await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 200);
    const sc = () => p.evaluate(() => [document.querySelector('[data-ghost-full]').scrollTop, document.querySelector('[data-ghost]').scrollTop, window.scrollY, document.querySelector('[data-ghost-stage]').scrollTop]);
    const sc0 = await sc(), seen = [];
    const s = await p.context().newCDPSession(p), [fx, fy] = await pt(p, 'speed', 0.2), [tx] = await pt(p, 'speed', 0.6);
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fx, y: fy, id: 1 }] });
    for (let i = 1; i <= 10; i++) { await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: fx + (tx - fx) * i / 10, y: fy, id: 1 }] }); await w(p, 30); seen.push(await curD(p)); }
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await s.detach(); await w(p, 200);
    assert(seen.every((x, i) => !i || x >= seen[i - 1]) && Math.abs((await curD(p)) - 0.6 * L) <= 0.015 * L && (await p.$('[data-ghost-full]')) && JSON.stringify(await sc()) === JSON.stringify(sc0), 'trascinamento: ' + JSON.stringify({ seen, sc0, sc: await sc() }));
    for (const sel of ['[data-ghost-lanes]', '[data-ghost-full-readout]']) { const [x, y] = await centre(p, sel); await p.mouse.move(x, y); await p.mouse.wheel(0, 600); await w(p, 300); }
    assert(JSON.stringify(await sc()) === JSON.stringify(sc0), 'la rotella fa scorrere: ' + JSON.stringify([sc0, await sc()]));
    await tapAt(p, 'speed', (2488 - 0) / L); await tapSel(p, '[data-ghost-win="lap"]').catch(() => {});
    for (let i = 0; i < 8; i++) { const [a2, z2] = await win(p); if (z2 - a2 <= 100) break; await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); }
    { const [a2, z2] = await win(p); await tapAt(p, 'speed', (2488 - a2) / (z2 - a2)); }
    await tapSel(p, '[data-ghost-full-close]'); await w(p, 300);
    const page = await p.$eval('[data-ghost-readout]', e => ({ t: e.innerText, g: (e.querySelector('[data-contagiri="RUS"] [data-contagiri-gear]') || {}).textContent }));
    assert(/RUS\s+\d+ km\/h, 6ª/.test(page.t) && page.g === '6', 'pagina dopo la chiusura: ' + JSON.stringify(page));
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(f) rotazione e orizzontale: corsie lungo il lato lungo, scelta ricordata'(b) {
    const { ctx, p, errs } = await openGhost(b); await openView(p);
    await tapSel(p, '[data-ghost-rotate]'); await w(p, 400);
    let m = await measure(p);
    assert(m.rot === 'on' && await p.$eval('[data-ghost-rotate]', e => e.getAttribute('aria-pressed')) === 'true', 'non ruotata');
    assert(m.lanes.every(l => Math.max(l.w, l.h) >= 700 && Math.min(l.w, l.h) >= 20) && Math.min(m.lanes[0].w, m.lanes[0].h) >= 70 && m.scroll <= 1, 'ruotata: ' + JSON.stringify(m.lanes));
    await tapAt(p, 'speed', 0.25);
    const d = +(await p.$eval('[data-ghost-full-readout]', e => e.dataset.d));
    assert(Math.abs(d - 0.25 * 6003) <= 0.015 * 6003, 'tocco ruotato: ' + d);
    await shot(p, 'ghost-full-rot-360x740');
    await p.setViewportSize({ width: 740, height: 360 }); await w(p, 400);
    m = await measure(p);
    assert(m.rot === 'off' && !(await p.$('[data-ghost-rotate]')) && m.lanes.every(l => l.w >= 700) && m.lanes[0].h >= 70 && m.readout.d === String(d), 'telefono girato: ' + JSON.stringify(m));
    await shot(p, 'ghost-full-740x360');
    await p.setViewportSize({ width: 360, height: 740 }); await w(p, 400);
    assert((await measure(p)).rot === 'on', 'tornando in verticale non è più ruotata');
    await tapSel(p, '[data-ghost-full-close]'); await w(p, 300); await openView(p);
    assert((await measure(p)).rot === 'on', 'scelta non ricordata');
    // G15 ruotata: la minimappa si trascina lungo Y
    await tapSel(p, '[data-ghost-win="lap"]'); await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 200);
    const [a0] = await win(p), bb = await p.$eval('[data-ghost-brush]', e => { const r = e.getBoundingClientRect(), x = e.querySelector('[data-ghost-brush-window]').getBoundingClientRect(); return { len: r.height, cx: x.left + x.width / 2, cy: x.top + x.height / 2 }; });
    await p.mouse.move(bb.cx, bb.cy); await p.mouse.down(); await p.mouse.move(bb.cx, bb.cy + 0.2 * bb.len, { steps: 8 }); await p.mouse.up(); await w(p, 200);
    const [a1] = await win(p); assert(Math.abs(a1 - a0 - 0.2 * 6003) <= 0.03 * 6003, `minimappa ruotata: ${a0} -> ${a1}`);
    // R3: altre misure, con la vista ruotata
    for (const [width, height, lng, sp] of [[412, 915, 870, 80], [320, 568, 0, 0]]) {
      await p.setViewportSize({ width, height }); await w(p, 400);
      const m = await measure(p), bad = await audit(p), S = m.lanes[0], short = l => Math.min(l.w, l.h);
      assert(m.rot === 'on' && m.lanes.every(l => Math.max(l.w, l.h) >= lng && short(l) >= (l.k === 'brk' ? 32 : 20)) && short(S) >= sp && m.lanes.every(l => short(l) <= short(S)) && !bad.length, `ruotata ${width}x${height}: ` + JSON.stringify(m.lanes.map(l => [l.k, l.w, l.h])) + ' ' + bad.join(' | '));
      if (width === 320) await shot(p, 'ghost-full-rot-320x568');
    }
    // la scelta resta anche ricaricando l'app
    await p.setViewportSize({ width: 360, height: 740 }); await p.reload(); await w(p, 2500);
    if (await p.$('#authEmail')) { await login(p); await w(p, 800); }
    await goTab(p, 'RACE'); await tapSel(p, '[data-ghost-open]'); await w(p, 600); await openView(p);
    assert((await measure(p)).rot === 'on', 'scelta persa ricaricando');
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
    // L3: telefono girato, vista aperta da zero: niente tasto per ruotare, corsie larghe
    for (const [width, height, lw, sh] of [[640, 360, 600, 70], [915, 412, 870, 85]]) {
      const o = await openGhost(b, { width, height }); await openView(o.p);
      const m = await measure(o.p), bad = await audit(o.p), rb = await o.p.$('[data-ghost-rotate]');
      assert(m.rot === 'off' && !rb && m.lanes.every(l => l.w >= lw) && m.lanes[0].h >= sh && !bad.length, `orizzontale ${width}x${height}: ` + JSON.stringify(m.lanes.map(l => [l.k, l.w, l.h])) + ' ' + bad.join(' | '));
      await shot(o.p, `ghost-full-${width}x${height}`);
      assert(o.errs.length === 0, 'errori: ' + o.errs.join(' | ')); await o.ctx.close();
    }
    // Correzioni 1, 4, 8 (26/12): in orizzontale e ruotata, italiano e inglese, finestre giro e S1, nessuna intestazione
    // copre tracce, fasce o etichette; titolo su una riga; lettura su una riga anche dove frenano tutti e due.
    const WIDE = [[640, 360, 0], [740, 360, 0], [800, 384, 0], [915, 412, 0], [360, 740, 1], [412, 915, 1], [320, 568, 1], [320, 480, 1]];
    for (const en of [false, true]) {
      const lg = en ? 'EN' : 'IT', o = await open(b, { now: NOW_BAKU, width: 360, height: 740, ...(en ? { init: EN_PREF } : {}) });
      if (en) await loginEn(o.p); else await login(o.p);
      await w(o.p, 800); await goTab(o.p, 'RACE'); await tapSel(o.p, '[data-ghost-open]'); await w(o.p, 600); await openView(o.p);
      for (const [width, height, r] of WIDE) {
        await o.p.setViewportSize({ width, height }); await w(o.p, 400);
        if (r && (await o.p.$eval('[data-ghost-full]', e => e.dataset.rotated)) !== 'on') { await tapSel(o.p, '[data-ghost-rotate]'); await w(o.p, 400); }
        const tag = `${lg} ${width}x${height}${r ? ' ruotata' : ''}`;
        for (const k of ['lap', 's1']) {
          await tapSel(o.p, `[data-ghost-win="${k}"]`); await w(o.p, 250);
          const c = await cover(o.p), m = await measure(o.p), sh = l => Math.min(l.w, l.h), ps = l => Math.min(l.plot.w, l.plot.h);
          console.log(`      ${tag} ${k}: intestazioni sui grafici ${c.inter}, vertici ${c.pts}, fasce ${c.bands}, etichette ${c.labels}, coperti ${c.covered}; corsie ${m.lanes.map(l => `${l.k} ${sh(l)}/${ps(l)}`).join(', ')}`);
          assert(c.pts > 500 && c.bands >= 8 && !c.bad.length, `${tag} ${k}: ` + c.bad.join(' | '));
          { const bad = await audit(o.p); if (height === 480) { if (bad.length) console.log(`      ${tag} ${k} (fuori da R3, solo da sapere): ${bad.join(', ')}`); } else assert(!bad.length, `${tag} ${k} G32: ` + bad.join(' | ')); }
          const lf = await lineFit(o.p); assert(!lf.bad.length, `${tag} ${k}: ` + lf.bad.join(' | '));
        }
        if (width === 320) {   // lettura: ogni frenata comune più 12 punti del giro
          await tapSel(o.p, '[data-ghost-win="lap"]'); await w(o.p, 200);
          const { L, mids } = await bothBrake(o.p), pos = [...mids, ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => Math.round(i * L / 13))];
          let both = 0, worst = '';
          for (const d of pos) {
            await tapAt(o.p, 'speed', d / L);
            const lf = await lineFit(o.p); if (lf.brk === '11') both++; if (lf.text.length > worst.length) worst = lf.text;
            assert(!lf.bad.length, `${tag} a ${d} m: ` + lf.bad.join(' | '));
          }
          console.log(`      ${tag} lettura: ${pos.length} punti, ${both} con due frenate, la più lunga "${worst}"`);
          assert(both >= 6, `${tag}: poche frenate comuni provate (${both})`);
          await shot(o.p, `ghost-full-rot-${width}x${height}-${lg}`);
        }
      }
      assert(o.errs.length === 0, 'errori: ' + o.errs.join(' | ')); await o.ctx.close();
    }
  },
  async '(i) canali mancanti: niente errori, niente zeri finti, niente frasi false'(b) {
    const IDX = JSON.parse(fs.readFileSync(path.join(F1DIR, 'index.json'), 'utf8'));
    const g0 = IDX.ghosts.find(g => g.circuitId === 'qa-2004');
    IDX.ghosts = [{ ...g0, id: 'qa-2004-2026-q', place: 'Lusail', h: 'run164missing' }];
    const GH = JSON.parse(fs.readFileSync(path.join(F1DIR, 'ghost-qa-2004.json'), 'utf8')), codes = Object.keys(GH.laps);
    for (const c of codes) { delete GH.laps[c].brk; delete GH.laps[c].g; }
    delete GH.laps[codes[1]].thr;
    const files = { 'index.json': JSON.stringify(IDX), 'ghost-qa-2004.json': JSON.stringify(GH) };
    const routes = { 'https://bt-app-2.vercel.app/data/f1/**': r => { const n = new URL(r.request().url()).pathname.split('/').pop(), f = path.join(F1DIR, n); const body = files[n] || (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null); return body ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body }) : r.fulfill({ status: 404, body: '' }); } };
    const CI = require('../../src/data/circuit-info.json'), Q = CI['qa-2004'].weekend.find(x => x.key === 'QUALI');
    const { ctx, p, errs } = await open(b, { now: new Date(Date.parse(Q.utc) + 14 * 3600e3).toISOString(), width: 360, height: 740, routes });
    await login(p); await w(p, 1500); await goTab(p, 'RACE'); await w(p, 600); await tapSel(p, '[data-ghost-open]'); await w(p, 700);
    const [cA, cB] = codes;
    // pagina: valori al cursore, contagiri, curva 1
    const [px, py] = await p.$eval('[data-ghost-chart="speed"]', e => { const r = e.getBoundingClientRect(); return [r.left + r.width * 0.4, r.top + r.height / 2]; });
    await p.mouse.click(px, py); await w(p, 300);
    const pg = await p.$eval('[data-ghost-readout]', e => ({ t: e.innerText, dial: [...e.querySelectorAll('[data-contagiri]')].map(d => ({ c: d.dataset.contagiri, thr: d.getAttribute('data-throttle'), brk: d.getAttribute('data-brake'), gear: !!d.querySelector('[data-contagiri-gear]'), arc: !!d.querySelector('[data-contagiri-thr]') })) }));
    assert(!/\d+ª/.test(pg.t) && /freno –/.test(pg.t) && new RegExp(cB + '[^·]*gas –').test(pg.t), 'lettura della pagina: ' + pg.t);
    const dB = pg.dial.find(x => x.c === cB);
    assert(pg.dial.every(x => x.brk == null && !x.gear) && dB.thr == null && !dB.arc, 'contagiri: ' + JSON.stringify(pg.dial));
    await tapSel(p, '[data-ghost-corner="1"]'); await w(p, 300);
    const duel = await p.$eval('[data-ghost-duel]', e => e.innerText);
    assert(!/NESSUNO FRENA|STESSO PUNTO DI FRENATA|FRENA .* DOPO|100% DI GAS|NESSUNO TORNA/.test(duel) && /GUADAGNA|PARI/.test(duel), 'curva 1: ' + duel);
    await tapSel(p, '[data-ghost-replay]'); await w(p, 400);
    await tapSel(p, '[data-ghost-freeze="frenata"]'); await w(p, 300);
    const capB = await p.$eval('[data-ghost-caption]', e => e.innerText);
    await tapSel(p, '[data-ghost-freeze="uscita"]'); await w(p, 300);
    const capU = await p.$eval('[data-ghost-caption]', e => e.innerText);
    await tapSel(p, '[data-ghost-freeze="apice"]'); await w(p, 300);
    assert(/non nei dati/i.test(capB) && !/NESSUNO FRENA|STESSO PUNTO/.test(capB) && /non nei dati/i.test(capU) && !/TORNA PRIMA|INSIEME AL/.test(capU), 'didascalie: ' + capB + ' / ' + capU);
    await shot(p, 'ghost-page-missing');
    // vista: solo velocità, distacco, gas (con una sola traccia)
    await tapSel(p, '[data-ghost-replay]'); await w(p, 200);
    await openView(p);
    const m = await measure(p);
    assert(m.lanes.map(l => l.k).join() === 'speed,delta,thr' && m.lanes[2].traces.length === 1 && m.lanes[2].traces[0].startsWith('A:'), 'corsie: ' + JSON.stringify(m.lanes));
    const v = await p.$eval('[data-ghost-full]', e => ({ head: e.querySelector('[data-ghost-lane="thr"]').innerText, miss: e.querySelector('[data-ghost-missing]').innerText }));
    assert(new RegExp(cB + ': non nei dati').test(v.head) && /^Non nei dati: giri motore, DRS, pressione del freno, sterzo, temperature delle gomme/.test(v.miss) && /freno/.test(v.miss.split('gomme')[1]) && /marcia/.test(v.miss), 'testi: ' + JSON.stringify(v));
    await tapAt(p, 'speed', 0.4);
    const rows = await readRows(p), ro = await p.$eval('[data-ghost-full-readout]', e => e.innerText);
    assert(rows.A.brk === '' && rows.A.g === '' && rows.B.brk === '' && rows.B.g === '' && rows.B.thr === '' && rows.A.thr !== '', 'lettura: ' + JSON.stringify(rows));
    assert(!/0ª|gas 0%.*\n.*gas 0%/.test(ro) && /–/.test(ro), 'testo della lettura: ' + ro);
    await shot(p, 'ghost-full-missing');
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(m) scheda della Race e piastrella del Garage: aprono la sessione scritta sopra'(b) {
    for (const [now, sid, place] of [[NOW_BAKU, 'baku2026q', 'Baku'], [NOW_SEPANG, 'sepang2026q', 'Sepang']]) {
      const { ctx, p, errs } = await open(b, { now, width: 360, height: 740 }); await login(p); await w(p, 800);
      await goTab(p, 'RACE'); await w(p, 500);
      assert((await p.$eval('[data-ghost-open]', e => e.dataset.ghostOpen)) === sid, 'scheda: ' + sid);
      await tapSel(p, '[data-ghost-open]'); await w(p, 600);
      assert((await p.$eval(`[data-ghost-session="${sid}"]`, e => e.getAttribute('aria-pressed'))) === 'true', 'Race apre ' + sid);
      if (sid === 'baku2026q') assert((await p.$eval('[data-ghost]', e => e.innerText)).includes('1:42.526'), 'tempo di Baku');
      await tapSel(p, '[data-ghost] button').catch(() => {}); await w(p, 300);
      await goTab(p, 'GARAGE'); await w(p, 500);
      assert(new RegExp(place).test(await p.$eval('[data-game="ghost"]', e => e.innerText + ' ' + e.getAttribute('aria-label'))), 'piastrella: ' + place);
      await tapSel(p, '[data-game="ghost"]'); await w(p, 600);
      if (!(await p.$('[data-ghost]'))) { await H.tapText(p, 'APRI', { timeout: 1500 }).catch(() => {}); await w(p, 600); }
      assert((await p.$eval(`[data-ghost-session="${sid}"]`, e => e.getAttribute('aria-pressed'))) === 'true', 'Garage apre ' + sid);
      assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
    }
  },
  async '(b) dimensioni: a ogni misura del telefono tutto dentro, senza scorrere, corsie alte abbastanza'(b) {
    // G6: [velocità, grafico della velocità, distacco, gas, marcia, freno]
    const MINS = { '360x540': [100, 80, 44, 44, 48, 32], '390x844': [190, 160, 60, 60, 60, 32], '412x915': [210, 180, 60, 60, 60, 32], '320x568': [80, 0, 32, 32, 32, 32] };
    const hs = m => JSON.stringify(m.lanes.map(l => [l.k, l.h, l.plot.h]));
    for (const [k, [s, sp, de, th, ge, br]] of Object.entries(MINS)) {
      const [width, height] = k.split('x').map(Number);
      const { ctx, p, errs } = await openGhost(b, { width, height }); await openView(p);
      const m = await measure(p), bad = await audit(p), [S, D, T, B, G] = m.lanes;
      assert(m.lanes.map(l => l.k).join() === 'speed,delta,thr,brk,gear' && S.h >= s && S.plot.h >= sp && D.h >= de && T.h >= th && G.h >= ge && B.h >= br, k + ' altezze: ' + hs(m));
      assert(!bad.length, k + ': ' + bad.join(' | '));
      if (width >= 390) assert((await p.$$('[data-ghost-full-corner]')).length > 0, k + ': nessuna etichetta di curva');
      console.log(`      ${k}: ${hs(m)}`);
      await shot(p, 'ghost-full-' + k);
      assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
    }
    // F20: una vista aperta, il telefono cambia misura
    const { ctx, p, errs } = await openGhost(b); await openView(p);
    const out = [], NOT_G6 = /tagliat|su un altro grafico|sovrapposte|piccolo|coperto|si toccano|comando su un grafico/;   // G26 e G32 valgono in P5, R3, L3
    for (const width of [320, 360, 390, 412]) for (const height of [480, 540, 640, 740, 844]) {
      await p.setViewportSize({ width, height }); await w(p, 400);
      const m = await measure(p), all = await audit(p), bad = all.filter(x => !NOT_G6.test(x) || /^tacche y/.test(x)), [S, D, T, B, G] = m.lanes;   // 26/12: tacche y mai sovrapposte, anche a 480
      if (all.length > bad.length) console.log(`      F20 ${width}x${height} (solo da sapere, non G6): ${all.filter(x => NOT_G6.test(x)).join(', ')}`);
      if (!(S.h >= 80 && D.h >= 32 && T.h >= 32 && B.h >= 32 && G.h >= 32)) bad.push('altezze ' + hs(m));
      if (bad.length) out.push(`${width}x${height}: ${bad.join(', ')}`);
    }
    assert(!out.length, 'F20: ' + out.join(' || '));
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(d) finestra: settori, zoom, spostamento, minimappa, tracce dai soli campioni veri'(b) {
    const { ctx, p, errs } = await openGhost(b); await openView(p);
    const st = () => p.evaluate(() => { const v = document.querySelector('[data-ghost-full]'), ro = v.querySelector('[data-ghost-full-readout]'), q = s => { const e = v.querySelector(s), r = e.getBoundingClientRect(); return { dis: e.disabled, x: r.left, y: r.top, w: r.width, h: r.height }; }; return { win: v.dataset.window.split('-').map(Number), cur: ro.dataset.d === '' ? null : +ro.dataset.d, curs: [...v.querySelectorAll('[data-ghost-cursor]')].map(c => +c.dataset.d), in: q('[data-ghost-zoom="in"]'), out: q('[data-ghost-zoom="out"]'), prev: q('[data-ghost-pan="prev"]'), next: q('[data-ghost-pan="next"]'), pressed: [...v.querySelectorAll('[data-ghost-win][aria-pressed="true"]')].map(e => e.dataset.ghostWin) }; });
    // G17 su una finestra: data-n, vertici, distacco sui campioni veri, puntini, asse della velocità, tacche
    const g17 = async (sid, a, b2, tag) => {
      const [d0, d1] = await win(p), R = await ref(p, sid, a, b2, d0, d1), T = await traces(p), wd = d1 - d0;
      for (const l of T) for (const t of l.t) {
        if (l.k === 'brk') continue;
        if (t.who === 'delta') {
          assert(t.n === R.dv.length && t.pts.length === t.n && Math.abs(+t.mx - R.mxd) < 1e-9, `${tag} distacco: n ${t.n}/${R.dv.length}, vertici ${t.pts.length}, max ${t.mx}/${R.mxd}`);
          const mid = l.ph / 2;
          for (const i of [0, 0.25, 0.5, 0.75, 1].map(f => Math.round(f * (t.n - 1)))) {
            const [x, y] = t.pts[i], val = (mid - y) / (mid - 4) * +t.mx, xe = l.px + (R.dv[i][0] - d0) / wd * l.pw;
            assert(Math.abs(val - R.dv[i][1]) <= 0.001 && Math.abs(x - xe) <= 0.06, `${tag} distacco al vertice ${i}: ${val} invece di ${R.dv[i][1]}, x ${x}/${xe}`);
          }
          continue;
        }
        const inn = t.who === 'A' ? R.nA : R.nB, vc = t.pts.length;
        assert(t.n >= inn && t.n <= inn + 2, `${tag} ${l.k} ${t.who}: data-n ${t.n}, dentro ${inn}`);
        assert(l.k === 'gear' ? vc >= t.n && vc <= 2 * t.n + 2 : vc >= t.n && vc <= t.n + 2, `${tag} ${l.k} ${t.who}: ${vc} vertici per ${t.n} campioni`);
      }
      const [S, D, Th, , Gr] = T, ymin = +S.ymin, ymax = +S.ymax;
      assert(ymin <= R.vmin && ymax >= R.vmax && ymin % 20 === 0 && ymax % 20 === 0 && R.vmin - ymin < 20 && (ymax - R.vmax < 20 || ymax - ymin === 40) && ymax - ymin >= 40, `${tag} asse della velocità ${ymin}-${ymax} per ${R.vmin}-${R.vmax}`);
      assert(S.ylab.length >= 2 && ['0', '100'].every(x => Th.ylab.includes(x)) && Gr.ylab.length >= 2 && D.ylab.includes('0') && D.ylab.some(x => x === '+' + R.mxd.toFixed(2).replace('.', ',')), `${tag} tacche: ${JSON.stringify([S.ylab, Th.ylab, Gr.ylab, D.ylab])}`);
      const dt = await p.$$eval('[data-ghost-dtick]', es => es.map(e => [+e.dataset.ghostDtick, e.textContent]));
      assert(dt.length >= 3 && dt.every(([n, s]) => /^\d{1,3}(\.\d{3})*$/.test(s) && +s.replace(/\./g, '') === n), `${tag} tacche della distanza: ${JSON.stringify(dt)}`);
      const bad = (await audit(p)).filter(x => /tacche|sovrapposte/.test(x)); assert(!bad.length, tag + ': ' + bad.join(' | '));
      if (wd <= 400) { const dots = await p.$$eval('[data-ghost-sample]', es => es.map(e => e.dataset.ghostSample)); assert(dots.filter(x => x === 'A').length === R.nA && dots.filter(x => x === 'B').length === R.nB, `${tag} puntini ${dots.length} invece di ${R.nA}+${R.nB}`); }
      const DR = await drawn(p, sid, a, b2);
      console.log(`      valori disegnati ${tag} ${DR.win.join('-')}: ${DR.cnt.v} vertici e ${DR.cnt.b} fasce confrontati, ${DR.nbad} diversi`);
      assert(!DR.nbad && DR.cnt.v > 0 && (wd < 1000 || DR.cnt.b > 0), `${tag} valori disegnati: ` + DR.bad.join(' | '));
    };
    for (const [sid, a, b2] of [['baku2026q', 'RUS', 'LEC'], ['sepang2026q', 'VER', 'HAM']]) {
      if (sid === 'sepang2026q') { await tapSel(p, '[data-ghost-full-close]'); await w(p, 300); await tapSel(p, '[data-ghost-session="sepang2026q"]'); await w(p, 500); await openView(p); }
      const R0 = await ref(p, sid, a, b2, 0, 1), L = Math.round(R0.L), chips = { lap: [0, L], s1: [0, R0.b1], s2: [R0.b1, R0.b2], s3: [R0.b2, L] };
      const ok = s => Object.entries(chips).filter(([, [e0, e1]]) => Math.abs(s.win[0] - e0) <= 1 && Math.abs(s.win[1] - e1) <= 1).map(([k]) => k);
      // G13 settori
      for (const k of ['s2', 's1', 's3', 'lap']) {
        await tapSel(p, `[data-ghost-win="${k}"]`); await w(p, 200);
        const s = await st(), [e0, e1] = chips[k];
        assert(Math.abs(s.win[0] - e0) <= 5 && Math.abs(s.win[1] - e1) <= 5, `${sid} ${k}: ${s.win.join('-')} invece di ${Math.round(e0)}-${Math.round(e1)}`);
        assert(s.pressed.join() === k, `${sid} ${k} premuto: ${s.pressed}`);
        if (k === 's2') { await g17(sid, a, b2, sid + ' s2'); if (sid === 'baku2026q') await shot(p, 'ghost-full-s2'); }
      }
      if (sid !== 'baku2026q') continue;
      await g17(sid, a, b2, 'giro');
      // G14 zoom: dentro fino a 100 m, poi fuori fino al giro
      let s = await st();
      assert(s.out.dis && s.prev.dis && s.next.dis && !s.in.dis && s.cur == null, 'al giro: ' + JSON.stringify(s));
      const dis0 = { out: s.out, prev: s.prev, next: s.next }, widths = [];
      const chk = (s, tag) => { assert(s.pressed.join() === ok(s).join(), `${tag}: premuto ${s.pressed} con la finestra ${s.win.join('-')}`); assert(s.cur == null ? !s.curs.length : s.curs.length === 5 && s.cur >= s.win[0] && s.cur <= s.win[1] && s.curs.every(c => c === s.cur), tag + ' cursore: ' + JSON.stringify([s.cur, s.curs, s.win])); };
      for (let i = 0; i < 10 && !s.in.dis; i++) {
        const [d0, d1] = s.win, wd = d1 - d0, c = s.cur != null && s.cur >= d0 && s.cur <= d1 ? s.cur : (d0 + d1) / 2;
        await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); s = await st(); widths.push(s.win[1] - s.win[0]);
        if (wd / 2 >= 100) { const [e0, e1] = keepW(c - wd / 4, c + wd / 4, L); assert(Math.abs(s.win[0] - e0) <= 1 && Math.abs(s.win[1] - e1) <= 1, `zoom in da ${d0}-${d1}: ${s.win.join('-')} invece di ${e0}-${e1}`); }
        else assert(s.win[1] - s.win[0] === 100 && s.win[0] <= c - wd / 4 + 1 && s.win[1] >= c + wd / 4 - 1, `zoom in sotto 100 m da ${d0}-${d1}: ${s.win.join('-')}`);
        chk(s, 'zoom in ' + i);
        if (Math.abs(s.win[1] - s.win[0] - 375) <= 1) { await g17(sid, a, b2, '375 m'); await shot(p, 'ghost-full-375m'); }
      }
      assert(s.in.dis && widths[widths.length - 1] === 100 && widths.length <= 7 && widths.every(x => x >= 100), 'zoom in: ' + widths.join(' -> '));
      await g17(sid, a, b2, '100 m');
      assert(s.in.w >= 44 && s.in.h >= 44, 'zoom in spento troppo piccolo');
      for (let i = 0; i < 10 && !s.out.dis; i++) {
        const [d0, d1] = s.win, wd = d1 - d0, c = s.cur != null && s.cur >= d0 && s.cur <= d1 ? s.cur : (d0 + d1) / 2, nw = Math.min(2 * wd, L);
        await tapSel(p, '[data-ghost-zoom="out"]'); await w(p, 150); s = await st();
        const [e0, e1] = nw >= L ? [0, L] : keepW(c - wd, c + wd, L);
        assert(Math.abs(s.win[0] - e0) <= 1 && Math.abs(s.win[1] - e1) <= 1, `zoom out da ${d0}-${d1}: ${s.win.join('-')} invece di ${e0}-${e1}`);
        chk(s, 'zoom out ' + i);
      }
      assert(s.win.join('-') === `0-${L}` && s.out.dis && s.prev.dis && s.next.dis, 'di nuovo al giro: ' + JSON.stringify(s));
      // G14 spostamento
      await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); s = await st();
      for (const k of ['next', 'prev']) for (let i = 0; i < 10 && !s[k].dis; i++) {
        const [d0, d1] = s.win, wd = d1 - d0, e0 = k === 'next' ? Math.min(d0 + wd / 2, L - wd) : Math.max(d0 - wd / 2, 0);
        await tapSel(p, `[data-ghost-pan="${k}"]`); await w(p, 150); s = await st();
        assert(Math.abs(s.win[0] - e0) <= 1 && s.win[1] - s.win[0] === wd, `pan ${k} da ${d0}-${d1}: ${s.win.join('-')}`);
        chk(s, 'pan ' + k);
        for (const q of ['out', 'prev', 'next']) if (s[q].dis) assert(Math.abs(s[q].x - dis0[q].x) <= 1 && Math.abs(s[q].y - dis0[q].y) <= 1 && s[q].w >= 44 && s[q].h >= 44, `${q} spento si sposta: ` + JSON.stringify([s[q], dis0[q]]));
      }
      assert(s.prev.dis && !s.next.dis && s.win[0] === 0, 'pan prev in fondo: ' + JSON.stringify(s));
      // G15 minimappa: bordi, trascinamento del 20 %, tocco fuori dalla finestra
      const br = () => p.evaluate(() => { const v = document.querySelector('[data-ghost-full]'), b = v.querySelector('[data-ghost-brush]').getBoundingClientRect(), x = v.querySelector('[data-ghost-brush-window]').getBoundingClientRect(); return { b: [b.left, b.right, b.height], w: [x.left, x.right], c: [x.left + x.width / 2, x.top + x.height / 2], cy: b.top + b.height / 2, win: v.dataset.window.split('-').map(Number) }; });
      const edges = B => Math.abs(B.w[0] - (B.b[0] + B.win[0] / L * (B.b[1] - B.b[0]))) <= 2 && Math.abs(B.w[1] - (B.b[0] + B.win[1] / L * (B.b[1] - B.b[0]))) <= 2;
      await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 150);
      let B = await br(); assert(edges(B) && B.b[2] >= 44 && B.b[2] <= 56, 'minimappa al giro: ' + JSON.stringify(B));
      await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); B = await br(); assert(edges(B), 'minimappa dopo lo zoom: ' + JSON.stringify(B));
      const len = B.b[1] - B.b[0], w0 = B.win;
      await p.mouse.move(B.c[0], B.c[1]); await p.mouse.down(); await p.mouse.move(B.c[0] + 0.2 * len, B.c[1], { steps: 8 }); await p.mouse.up(); await w(p, 200);
      B = await br(); s = await st();
      assert(Math.abs(B.win[0] - w0[0] - 0.2 * L) <= 0.03 * L && B.win[1] - B.win[0] === w0[1] - w0[0] && edges(B), 'trascinamento: ' + JSON.stringify([w0, B.win]));
      chk(s, 'trascinamento');
      await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); B = await br();
      const wd = B.win[1] - B.win[0], f = [0.1, 0.15, 0.2, 0.25, 0.3, 0.7, 0.75, 0.8, 0.85, 0.9].find(x => (x * L < B.win[0] || x * L > B.win[1]) && x * L - wd / 2 >= 0 && x * L + wd / 2 <= L);
      await p.touchscreen.tap(B.b[0] + f * len, B.cy); await w(p, 250); B = await br();
      assert(Math.abs((B.win[0] + B.win[1]) / 2 - f * L) <= 0.02 * L && B.win[1] - B.win[0] === wd && edges(B), `tocco sulla minimappa a ${f}: ` + JSON.stringify(B.win));
      // G14 cursore fuori dalla finestra: va al centro
      await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 150); await tapAt(p, 'speed', 0.1);
      await tapSel(p, '[data-ghost-win="s3"]'); await w(p, 200); s = await st();
      assert(s.cur === Math.round((s.win[0] + s.win[1]) / 2) && s.curs.every(c => c === s.cur), 'cursore dopo s3: ' + JSON.stringify([s.cur, s.curs, s.win]));
    }
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(e) curva: dalla pagina e dalle etichette della vista si apre la finestra della curva'(b) {
    const { ctx, p, errs } = await openGhost(b);
    const R = await ref(p, 'baku2026q', 'RUS', 'LEC', 0, 1), L = Math.round(R.L), cwin = n => { const c = R.corners.find(x => x.n === n); return keepW(c.w[0] - 50, c.w[1] + 50, L); };
    await tapSel(p, '[data-ghost-corner="1"]'); await w(p, 300); await openView(p);
    let [d0, d1] = await win(p), [e0, e1] = cwin(1);
    assert(d0 < 299.2 && d1 > 299.2 && d1 - d0 <= 800 && Math.abs(d0 - e0) <= 2 && Math.abs(d1 - e1) <= 2 && (await curD(p)) === 299, `curva 1 dalla pagina: ${d0}-${d1} (attesa ${e0}-${e1}), cursore ${await curD(p)}`);
    await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 200);
    const labels = await p.$$eval('[data-ghost-full-corner]', es => es.map(e => { const r = e.getBoundingClientRect(); return { n: +e.dataset.ghostFullCorner, tag: e.tagName, w: r.width, h: r.height }; }));
    assert(labels.length >= 3 && labels.every(l => l.tag === 'BUTTON' && l.w >= 44 && l.h >= 44), 'etichette al giro: ' + JSON.stringify(labels));
    const bad = await audit(p); assert(!bad.length, 'etichette: ' + bad.join(' | '));
    const pick = labels[2].n; await tapCentre(p, `[data-ghost-full-corner="${pick}"]`);
    [d0, d1] = await win(p); [e0, e1] = cwin(pick);
    const cd = Math.round(R.corners.find(x => x.n === pick).d);
    assert(Math.abs(d0 - e0) <= 2 && Math.abs(d1 - e1) <= 2 && (await curD(p)) === cd, `etichetta ${pick}: ${d0}-${d1} (attesa ${e0}-${e1}), cursore ${await curD(p)}/${cd}`);
    // un'etichetta nascosta al giro si vede in una finestra di 375 m
    await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 200);
    const shown = new Set(await p.$$eval('[data-ghost-full-corner]', es => es.map(e => +e.dataset.ghostFullCorner)));
    const hid = [...R.corners].sort((x, y) => x.d - y.d).find(c => !shown.has(c.n));
    assert(hid, 'nessuna etichetta nascosta al giro');
    await tapAt(p, 'speed', hid.d / L);
    for (let i = 0; i < 4; i++) { await tapSel(p, '[data-ghost-zoom="in"]'); await w(p, 150); }
    [d0, d1] = await win(p);
    const vis = await p.$eval(`[data-ghost-full-corner="${hid.n}"]`, e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.contains(t) && r.left >= 0 && r.right <= innerWidth; }).catch(() => false);
    assert(Math.abs(d1 - d0 - 375) <= 1 && d0 < hid.d && d1 > hid.d && vis, `curva ${hid.n} (${hid.d} m) a ${d0}-${d1}: etichetta ${vis}`);
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(g) tastiera e focus: frecce sul cursore, Tab resta nella vista, anello del focus visibile'(b) {
    const { ctx, p, errs } = await openGhost(b);
    await p.$eval('[data-ghost-expand="icon"]', e => e.click()); await w(p, 300);
    assert(await p.evaluate(() => !!document.activeElement.closest('[data-ghost-full]')), 'focus fuori dalla vista appena aperta');
    const ring = () => p.evaluate(() => { const e = document.activeElement, cs = getComputedStyle(e); return { in: !!e.closest('[data-ghost-full]'), reg: e.closest('[data-ghost-full-top]') ? 0 : e.closest('[data-ghost-winbar]') ? 1 : e.closest('[data-ghost-cstrip]') ? 1.5 : e.matches('[data-ghost-lanes]') ? 2 : 3, k: e.dataset.ghostWin || e.dataset.ghostZoom || e.dataset.ghostPan || (e.matches('[data-ghost-lanes]') ? 'lanes' : e.matches('[data-ghost-brush]') ? 'brush' : e.getAttribute('aria-label')), os: cs.outlineStyle, ow: parseFloat(cs.outlineWidth), oc: cs.outlineColor }; });
    const lum = c => { const [r, g, b2] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b2; };
    // G29: 40 Tab dentro la vista, ordine barra in alto -> finestra -> corsie -> minimappa, anello visibile su ognuno
    const seq = [];
    for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); const r = await ring(); seq.push(r); assert(r.in, 'Tab ' + i + ' esce dalla vista'); assert(r.os !== 'none' && r.ow >= 2 && (lum(r.oc) + 0.05) / 0.05 >= 3, 'anello del focus su ' + r.k + ': ' + JSON.stringify(r)); }
    const start = seq.findIndex(r => r.reg === 0), cyc = seq.slice(start, start + seq.slice(start + 1).findIndex(r => r.reg === 0) + 1);
    assert(cyc.every((r, i) => !i || r.reg >= cyc[i - 1].reg) && [0, 1, 2, 3].every(x => cyc.some(r => r.reg === x)), 'ordine del Tab: ' + cyc.map(r => r.k).join(' > '));
    // G12: frecce
    const lanes = await p.$eval('[data-ghost-lanes]', e => ({ ti: e.tabIndex, label: e.getAttribute('aria-label') }));
    assert(lanes.ti === 0 && /frecce/.test(lanes.label), 'corsie: ' + JSON.stringify(lanes));
    for (let i = 0; i < 40 && (await ring()).k !== 'lanes'; i++) await p.keyboard.press('Tab');
    assert((await curD(p)) == null, 'cursore già messo');
    await p.keyboard.press('ArrowRight'); assert((await curD(p)) === 3002, 'prima freccia: ' + (await curD(p)));
    await tapAt(p, 'speed', 0.4); await p.focus('[data-ghost-lanes]');
    const d = await curD(p);
    for (let i = 0; i < 5; i++) await p.keyboard.press('ArrowRight');
    assert((await curD(p)) === d + 50, `5 frecce da ${d}: ${await curD(p)}`);
    await p.keyboard.press('Shift+ArrowRight'); assert((await curD(p)) === d + 150, 'Maiuscole+freccia: ' + (await curD(p)));
    await p.keyboard.press('ArrowLeft'); assert((await curD(p)) === d + 140, 'freccia a sinistra: ' + (await curD(p)));
    assert((await p.$$eval('[data-ghost-cursor]', es => es.map(e => +e.dataset.d))).every(x => x === d + 140), 'cursori non allineati');
    await tapSel(p, '[data-ghost-win="s1"]'); await w(p, 200); await p.focus('[data-ghost-lanes]');
    const [, e1] = await win(p);
    for (let i = 0; i < 25; i++) await p.keyboard.press('Shift+ArrowRight');
    assert((await curD(p)) === e1, `in fondo alla finestra: ${await curD(p)} invece di ${e1}`);
    const ro = await p.$eval('[data-ghost-full-readout]', e => [e.getAttribute('aria-live'), e.getAttribute('role')]);
    assert(ro[0] === 'polite' || ro[1] === 'status', 'lettura non annunciata');
    // Correzione 5: il comando col focus si spegne (zoom a 100 m, avanti in fondo) o sparisce (ruota, col telefono girato),
    // oppure si tocca il titolo: il focus resta nella vista (mai su body) ed Esc chiude sempre.
    const foc = () => p.evaluate(() => { const a = document.activeElement; return { body: a === document.body, inV: !!(a && a.closest('[data-ghost-full]')), k: a ? a.dataset.ghostZoom || a.dataset.ghostPan || (a.matches('[data-ghost-lanes]') ? 'lanes' : a.tagName) : null }; });
    const escCloses = async tag => { await p.keyboard.press('Escape'); await w(p, 200); assert(!(await p.$('[data-ghost-full]')), 'Esc non chiude ' + tag); };
    await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 150); await p.focus('[data-ghost-zoom="in"]');
    for (let i = 0; i < 8 && !(await p.$eval('[data-ghost-zoom="in"]', e => e.disabled)); i++) { await p.keyboard.press('Enter'); await w(p, 120); }
    let fo = await foc();
    assert(fo.inV && !fo.body && fo.k === 'out', 'zoom in spento col focus sopra: ' + JSON.stringify(fo));
    await tapSel(p, '[data-ghost-win="s2"]'); await w(p, 150); await p.focus('[data-ghost-pan="next"]');
    for (let i = 0; i < 12 && !(await p.$eval('[data-ghost-pan="next"]', e => e.disabled)); i++) { await p.keyboard.press('Enter'); await w(p, 120); }
    fo = await foc();
    assert(fo.inV && !fo.body && fo.k === 'prev', 'avanti spento col focus sopra: ' + JSON.stringify(fo));
    await escCloses('dopo i comandi spenti');
    await openView(p); await p.click('[data-ghost-full-title]'); await w(p, 100); fo = await foc();
    assert(fo.inV && !fo.body, 'tocco sul titolo: ' + JSON.stringify(fo));
    await escCloses('dopo un tocco sul titolo');
    await openView(p); await p.focus('[data-ghost-rotate]'); await p.setViewportSize({ width: 740, height: 360 }); await w(p, 400); fo = await foc();
    assert(!(await p.$('[data-ghost-rotate]')) && fo.inV && !fo.body, 'ruota sparita col focus sopra: ' + JSON.stringify(fo));
    await escCloses('dopo la rotazione del telefono');
    await p.setViewportSize({ width: 360, height: 740 }); await w(p, 300);
    // Esc chiude da qualunque comando
    for (const sel of ['[data-ghost-lanes]', '[data-ghost-brush]', '[data-ghost-zoom="in"]', '[data-ghost-full-close]']) {
      if (!(await p.$('[data-ghost-full]'))) { await openView(p); }
      await p.focus(sel); await p.keyboard.press('Escape'); await w(p, 200);
      assert(!(await p.$('[data-ghost-full]')), 'Esc non chiude da ' + sel);
    }
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(h) chiusura e indietro, Garage: chiude solo la vista, cursore e focus tornano alla pagina'(b) {
    const { ctx, p, errs } = await openGhost(b, { capacitor });
    await p.$eval('[data-ghost]', e => { e.scrollTop = 60; }); await w(p, 200);
    for (const how of ['X', 'Esc', 'indietro']) {
      const top0 = await p.$eval('[data-ghost]', e => e.scrollTop);
      await tapCentre(p, '[data-ghost-expand="icon"]'); await w(p, 300);
      await tapAt(p, 'speed', 0.4); const d = await curD(p);
      if (how === 'X') { const [x, y] = await centre(p, '[data-ghost-full-close]'); await p.touchscreen.tap(x, y); }
      else if (how === 'Esc') await p.keyboard.press('Escape');
      else await p.evaluate(() => window.__back());
      const t0 = Date.now(); while (await p.$('[data-ghost-full]') && Date.now() - t0 < 300) await w(p, 30);
      const gone = !(await p.$('[data-ghost-full]')); await w(p, 150);
      const pg = await p.evaluate(() => { const g = document.querySelector('[data-ghost]'), r = g && g.querySelector('[data-ghost-readout]'); return g && { top: g.scrollTop, m: (/([\d.]+) m/.exec(r.innerText) || [])[1], focus: document.activeElement === g.querySelector('[data-ghost-expand="icon"]') }; });
      assert(gone && pg && pg.m && +pg.m.replace(/\./g, '') === d && Math.abs(pg.top - top0) <= 1 && pg.focus, `chiusura con ${how}: ` + JSON.stringify({ gone, d, pg, top0 }));
    }
    // Correzione 7: due tocchi veloci sulla X chiudono la vista e lasciano aperta la pagina del Ghost Lap (il secondo tocco
    // non arriva al logo o al tasto indietro sotto); dopo 350 ms quel punto si tocca di nuovo.
    // (pagina in cima: sotto la X c'è il tasto Indietro del Ghost Lap)
    await p.$eval('[data-ghost]', e => { e.scrollTop = 0; }); await w(p, 150);
    await tapCentre(p, '[data-ghost-expand="icon"]'); await w(p, 300);
    {
      const [x, y] = await centre(p, '[data-ghost-full-close]');
      await p.touchscreen.tap(x, y); await w(p, 90); await p.touchscreen.tap(x, y); await w(p, 600);
      const dt = await p.evaluate(() => ({ view: !!document.querySelector('[data-ghost-full]'), page: !!document.querySelector('[data-ghost]'), guard: !!document.querySelector('[data-ghost-tapguard]') }));
      assert(!dt.view && dt.page && !dt.guard, 'doppio tocco sulla X: ' + JSON.stringify(dt));
    }
    await p.evaluate(() => window.__back()); await w(p, 600);
    assert(!(await p.$('[data-ghost]')) && (await p.$('[data-ghost-open]')), 'il secondo indietro non torna alla Race');
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
    // G19: dal Garage, aperta subito dopo il cambio di scheda
    const g = await open(b, { now: NOW_BAKU, width: 360, height: 740, capacitor }); await login(g.p); await w(g.p, 800);
    await H.tapText(g.p, 'GARAGE', { exact: true }); await tapSel(g.p, '[data-game="ghost"]');
    if (!(await g.p.$('[data-ghost]'))) await H.tapText(g.p, 'APRI', { timeout: 1500 }).catch(() => {});
    await tapSel(g.p, '[data-ghost-expand="icon"]'); await w(g.p, 120);
    const cov = await g.p.evaluate(() => { const v = document.querySelector('[data-ghost-full]'), r = v.getBoundingClientRect(), anc = []; for (let x = v.parentElement; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.transform !== 'none' || cs.filter !== 'none' || cs.perspective !== 'none' || /transform/.test(cs.willChange) || /paint|layout|strict|content/.test(cs.contain)) anc.push(x.tagName + '.' + x.className); } return { r: [r.left, r.top, r.width, r.height], top: v.contains(document.elementFromPoint(innerWidth / 2, 10)), bot: v.contains(document.elementFromPoint(innerWidth / 2, innerHeight - 10)), anc, tab: (document.querySelector('[data-tab-page]:not([data-tab-leave]):not([data-tab-neighbor])') || { dataset: {} }).dataset.tabPage }; });
    assert(Math.abs(cov.r[0]) <= 1 && Math.abs(cov.r[1]) <= 1 && Math.abs(cov.r[2] - 360) <= 1 && Math.abs(cov.r[3] - 740) <= 1 && cov.top && cov.bot && !cov.anc.length, 'vista dal Garage: ' + JSON.stringify(cov));
    await w(g.p, 400); const tab0 = cov.tab;
    await tapAt(g.p, 'speed', 0.5); const dA = await curD(g.p);
    await touchDrag(g.p, await pt(g.p, 'speed', 0.8), await pt(g.p, 'speed', 0.2), 6, 0);
    const after = await g.p.evaluate(() => ({ open: !!document.querySelector('[data-ghost-full]'), tab: document.querySelector('[data-tab-page]:not([data-tab-leave]):not([data-tab-neighbor])').dataset.tabPage }));
    const dB = await curD(g.p);
    assert(after.open && after.tab === tab0 && tab0 === 'garage' && dB !== dA && Math.abs(dB - 0.2 * 6003) <= 0.015 * 6003, 'trascinamento nel Garage: ' + JSON.stringify({ after, tab0, dA, dB }));
    await shot(g.p, 'ghost-full-garage-360x740');
    await g.p.evaluate(() => window.__back()); await w(g.p, 400);
    assert(!(await g.p.$('[data-ghost-full]')) && (await g.p.$('[data-ghost]')), 'indietro nel Garage: prima la vista');
    await g.p.evaluate(() => window.__back()); await w(g.p, 500);
    assert(!(await g.p.$('[data-ghost]')), 'indietro nel Garage: poi il Ghost Lap');
    assert(g.errs.length === 0, 'errori: ' + g.errs.join(' | ')); await g.ctx.close();
  },
  async '(j) inglese: niente italiano nel Ghost Lap e nella vista, numeri all\'inglese'(b) {
    const DB = denyB(); console.log('      G23b: ' + DB.n + ' parole');
    assert(DB.n >= 40, 'G23b: lista corta ' + DB.n);
    const { ctx, p, errs } = await open(b, { now: NOW_BAKU, width: 360, height: 740, init: EN_PREF });
    await loginEn(p); await w(p, 800); await goTab(p, 'RACE'); await tapSel(p, '[data-ghost-open]'); await w(p, 600);
    const CODES = new Set(await p.evaluate(() => Object.values(window.__req('./data/real-data')).filter(S => S && S.laps).flatMap(S => Object.keys(S.laps))));
    const check = async tag => {
      // codici dei piloti (tre maiuscole che sono un codice nei dati, es. GAS = Gasly) esclusi; il resto com'è
      const t = (await texts(p)).replace(/(?<![\p{L}])[A-Z]{3}(?![\p{L}])/gu, m => CODES.has(m) ? ' ' : m);
      const m1 = DENY.exec(t), m2 = DB.re.exec(t), dl = (t.match(/[+−]\d+[.,]\d+\s?s\b/g) || []).filter(x => !/^[+−]\d+\.\d{3} s$/.test(x));
      assert(!m1 && !m2 && !/ª/.test(t) && !/\d,\d{1,2}(?!\d)/.test(t) && !/\d,\d{3} s\b/.test(t) && !dl.length, `${tag}: ${JSON.stringify([m1 && m1[0], m2 && m2[0], (t.match(/.{0,20}(ª|\d,\d{1,2}(?!\d)).{0,10}/) || [])[0], dl])}`);
      return t;
    };
    let t = await check('pagina');
    assert(/Baku 2026 · Qualifying/.test(t) && /TracingInsights \([^)]+\), FastF1 data from Formula 1 live timing/.test(t), 'sottotitolo o fonte: ' + t.slice(0, 300));
    const aria = await p.evaluate(() => ({ exp: document.querySelector('[data-ghost-expand="icon"]').getAttribute('aria-label'), back: document.querySelector('[data-ghost] button').getAttribute('aria-label') }));
    assert(aria.exp === 'Full-screen telemetry' && aria.back === 'Back', 'aria della pagina: ' + JSON.stringify(aria));
    await shot(p, 'ghost-en-page');
    await tapSel(p, '[data-ghost-corner="1"]'); await w(p, 300); await check('curva 1');
    await tapSel(p, '[data-ghost-replay]'); await w(p, 400);
    for (const k of ['frenata', 'apice', 'uscita']) { await tapSel(p, `[data-ghost-freeze="${k}"]`); await w(p, 300); await check('replay ' + k); }
    await tapSel(p, '[data-ghost-replay]'); await w(p, 200);
    const [cx, cy] = await p.$eval('[data-ghost-chart="speed"]', e => { const r = e.getBoundingClientRect(); return [r.left + r.width * 0.4, r.top + r.height / 2]; });
    await p.mouse.click(cx, cy); await w(p, 300); await check('lettura della pagina');
    // Correzioni 10 e 12: asse del distacco della pagina all'inglese; una sola parola per il gas (quadrante e lettura)
    const pg = await p.evaluate(() => ({ ax: [...document.querySelectorAll('[data-ghost-dmax]')].map(e => e.textContent), dial: [...document.querySelectorAll('[data-ghost-readout] [data-contagiri] svg text')].map(e => e.textContent).filter(x => /THR/i.test(x)) }));
    assert(pg.ax.length === 2 && pg.ax.every(x => /^[+−]\d+\.\d{2}$/.test(x)) && pg.dial.length && pg.dial.every(x => x === 'THROTTLE'), 'pagina inglese: ' + JSON.stringify(pg));
    await openView(p); await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 200); await tapAt(p, 'speed', 0.6);
    t = await check('vista al giro');
    const v = await p.evaluate(() => { const v = document.querySelector('[data-ghost-full]'), a = s => (v.querySelector(s) || {}).getAttribute ? v.querySelector(s).getAttribute('aria-label') : null; return { title: v.querySelector('[data-ghost-full-title]').innerText, aria: ['[data-ghost-full-close]', '[data-ghost-rotate]', '[data-ghost-zoom="in"]', '[data-ghost-zoom="out"]', '[data-ghost-pan="prev"]', '[data-ghost-pan="next"]'].map(a), heads: [...v.querySelectorAll('[data-ghost-lane-head]')].map(h => h.innerText), miss: v.querySelector('[data-ghost-missing]').innerText.trim(), chips: [...v.querySelectorAll('[data-ghost-win]')].map(e => e.innerText) }; });
    assert(/RUS vs .*LEC · Baku$/.test(v.title) && v.aria.join() === 'Close,Rotate to landscape,Zoom in,Zoom out,Pan back,Pan forward' && v.heads.length === 5 && v.heads.every(h => /REAL DATA/.test(h)) && v.chips.join() === 'LAP,S1,S2,S3', 'vista: ' + JSON.stringify(v));
    assert(v.miss === 'Not in the data: engine rpm, DRS, brake pressure, steering, tyre temperatures', 'riga dei dati mancanti: ' + v.miss);
    const ro = await p.evaluate(() => ({ head: document.querySelector('[data-ghost-lane="gear"] [data-ghost-lane-head]').innerText, read: document.querySelector('[data-ghost-full-readout]').innerText, vt: document.querySelector('[data-ghost-lanes]').getAttribute('aria-valuetext') }));
    assert(/^GEAR · 1-8/.test(ro.head) && /throttle \d+%/.test(ro.read) && /^\d{1,3}(,\d{3})? m$/.test(ro.vt), 'testi inglesi della vista: ' + JSON.stringify(ro));
    const bad = await audit(p); assert(!bad.length, 'G32 in inglese: ' + bad.join(' | '));
    await shot(p, 'ghost-en-full');
    await tapSel(p, '[data-ghost-win="s2"]'); await w(p, 200); await check('vista s2');
    await tapSel(p, '[data-ghost-rotate]'); await w(p, 400); await check('vista ruotata');
    const badR = await audit(p); assert(!badR.length, 'G32 in inglese, ruotata: ' + badR.join(' | '));
    await shot(p, 'ghost-en-rot');
    await tapSel(p, '[data-ghost-rotate]'); await w(p, 300);
    await tapSel(p, '[data-ghost-full-close]'); await w(p, 300);
    await tapSel(p, '[data-ghost-session="sepang2026q"]'); await w(p, 500); await check('Sepang');
    const det = await p.$$eval('[data-ghost-corner]', es => es.map(e => e.innerText.trim()));
    await openView(p); const detV = await p.$$eval('[data-ghost-full-corner], [data-ghost-clabel]', es => es.map(e => e.textContent.trim()));
    assert(det.length && det.every(x => /^B\d+$/.test(x)) && detV.length && detV.every(x => /^B\d+$/.test(x)), 'curve ricavate: ' + det.join() + ' / ' + detV.join());
    const bz = await p.$$eval('[data-ghost-full-corner]', es => es.map(e => e.getAttribute('aria-label')));
    assert(bz.length && bz.every(x => /^Braking zone B\d+$/.test(x)), 'zone di frenata: ' + bz.join());
    await check('vista Sepang');
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(k) accessibilità: comandi da 44 px, contrasto, mai solo il colore'(b) {
    const { ctx, p, errs } = await openGhost(b); await openView(p);
    for (const rotd of [false, true]) {
      const tag = rotd ? 'ruotata' : '360x740';
      if (rotd) { await tapSel(p, '[data-ghost-win="lap"]'); await tapSel(p, '[data-ghost-rotate]'); await w(p, 400); }
      const bad = await audit(p); assert(!bad.length, tag + ': ' + bad.join(' | '));
      const nop = await p.$$eval('[data-ghost-full] button', es => es.filter(e => !e.classList.contains('press')).map(e => e.getAttribute('aria-label') || e.textContent));
      assert(!nop.length, 'senza press: ' + nop.join());
      await tapCentre(p, '[data-ghost-win="s2"]'); let [d0, d1] = await win(p);
      assert(Math.abs(d0 - 2035) <= 5 && Math.abs(d1 - 4044) <= 5, tag + ' tocco su S2: ' + d0 + '-' + d1);
      await tapCentre(p, '[data-ghost-zoom="in"]'); const [z0, z1] = await win(p);
      assert(Math.abs(z1 - z0 - (d1 - d0) / 2) <= 1, tag + ' tocco su zoom in: ' + z0 + '-' + z1);
      await tapSel(p, '[data-ghost-win="lap"]'); await w(p, 150); await tapAt(p, 'speed', 0.3);
      // Correzione 6: al giro "riduci" e i due "sposta" sono spenti e si vedono spenti (colore diverso da "ingrandisci")
      const dis = await p.evaluate(() => { const v = document.querySelector('[data-ghost-full]'), S = ['[data-ghost-zoom="out"]', '[data-ghost-pan="prev"]', '[data-ghost-pan="next"]'].map(s => v.querySelector(s)); return { off: S.map(e => e.disabled), col: S.map(e => getComputedStyle(e).color), on: getComputedStyle(v.querySelector('[data-ghost-zoom="in"]')).color }; });
      assert(dis.off.every(Boolean) && dis.col.every(c => c !== dis.on), tag + ' comandi spenti: ' + JSON.stringify(dis));
      // Correzione 9: fasce del freno piene del colore schiarito (riempimento = contorno, senza trasparenza)
      const bf = await p.$$eval('[data-ghost-lane="brk"] [data-ghost-trace]', es => es.map(e => [e.getAttribute('fill'), e.getAttribute('stroke')]));
      assert(bf.length === 2 && bf.every(([f, s]) => f === s), tag + ' fasce del freno: ' + JSON.stringify(bf));
      const rows = await contrast(p); printTable(tag + ' RUS/LEC', rows);
      assert(rows.filter(r => /\(spenta\)/.test(r.what)).length >= 3 && rows.filter(r => /\(spenta\)/.test(r.what)).every(r => r.col !== '#ffffff' && r.ok), tag + ' icone spente nella tabella');
      const kinds = ['intestazione', 'chip attivo', 'chip ', 'testo svg', 'traccia speed A', 'traccia speed B', 'traccia delta', 'fascia brk', 'cursore', 'icona'];
      assert(kinds.every(k => rows.some(r => r.what.startsWith(k))), tag + ': tabella incompleta');
      const ko = rows.filter(r => !r.ok); assert(!ko.length, tag + ' contrasto: ' + JSON.stringify(ko.slice(0, 6)));
      // G28: chip attivo con un segno che non è solo il colore; comandi spenti con disabled
      const g28 = await p.evaluate(() => { const v = document.querySelector('[data-ghost-full]'), on = v.querySelector('[data-ghost-win][aria-pressed="true"]'), off = v.querySelector('[data-ghost-win][aria-pressed="false"]'), a = getComputedStyle(on), z = getComputedStyle(off); return { cue: a.borderTopWidth !== z.borderTopWidth || a.fontWeight !== z.fontWeight, out: v.querySelector('[data-ghost-zoom="out"]').hasAttribute('disabled'), accent: [...v.querySelectorAll('button')].filter(e => getComputedStyle(e).backgroundColor === getComputedStyle(on).backgroundColor).length }; });
      assert(g28.cue && g28.out && g28.accent === 1, tag + ' G28/G30: ' + JSON.stringify(g28));
    }
    await tapSel(p, '[data-ghost-rotate]'); await w(p, 300);
    await tapSel(p, '[data-ghost-full-close]'); await w(p, 300);
    await tapSel(p, '[data-ghost-b="HAM"]'); await w(p, 200); await tapSel(p, '[data-ghost-a="LEC"]'); await w(p, 300); await openView(p); await tapAt(p, 'speed', 0.3);
    const rows = await contrast(p); printTable('LEC/HAM', rows);
    const ko = rows.filter(r => !r.ok); assert(!ko.length, 'LEC/HAM contrasto: ' + JSON.stringify(ko.slice(0, 6)));
    const T = await traces(p), dash = T.filter(l => l.k !== 'delta').map(l => l.t.map(t => [l.k, t.who, t.dash, t.fill]));
    assert(T.filter(l => l.k !== 'delta').every(l => l.t.every(t => t.who === 'A' ? !t.dash : !!t.dash)), 'compagni di squadra: ' + JSON.stringify(dash));
    // Correzione 9: fascia del freno di ogni scuderia (colori di src/data/f1-2026.js) dopo la schiaritura, con le funzioni
    // di App.jsx (le stesse righe, non una copia): >= 3:1 sul fondo delle corsie. Nessun giro vero è di un pilota Audi.
    const SRC = fs.readFileSync(path.join(__dirname, '../../src/App.jsx'), 'utf8').split('\n').filter(l => /^const (GF_BG|gfRgb|gfHex|gfLum|gfRatio|gfTint) =/.test(l)).join('\n');
    const CF = new Function(SRC + '\nreturn { gfTint, gfRatio, GF_BG };')();
    const TEAMS = [...fs.readFileSync(path.join(__dirname, '../../src/data/f1-2026.js'), 'utf8').matchAll(/name: "([^"]+)", tag: "[^"]*", color: "(#[0-9A-Fa-f]{6})"/g)].map(m => { const t = CF.gfTint(m[2]); return { n: m[1], c: m[2], t, r: Math.round(CF.gfRatio(t, CF.GF_BG) * 100) / 100 }; });
    console.log('      G27 fasce del freno per scuderia (scuderia | colore | fascia piena | rapporto su ' + CF.GF_BG + ')');
    TEAMS.forEach(x => console.log(`        ${x.r >= 3 ? '  ' : '!!'} ${x.n} | ${x.c} | ${x.t} | ${x.r}`));
    assert(TEAMS.length >= 11 && TEAMS.every(x => x.r >= 3), 'fasce sotto 3:1: ' + JSON.stringify(TEAMS.filter(x => x.r < 3)));
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
  async '(l) movimento e prestazioni: dissolvenza breve, ferma con Rimuovi animazioni; fluida col telefono lento'(b) {
    const motion = p => p.evaluate(() => new Promise(res => {
      document.querySelector('[data-ghost-expand="icon"]').click();
      requestAnimationFrame(() => {
        const v = document.querySelector('[data-ghost-full]'), cs = getComputedStyle(v), bad = [];
        v.querySelectorAll('*').forEach(e => { const c = getComputedStyle(e); if (c.transitionDuration.split(',').some(x => parseFloat(x) > 0) && /\b(all|width|height|top|left)\b/.test(c.transitionProperty)) bad.push(e.tagName + ' ' + c.transitionProperty); if (c.animationName !== 'none' && e !== v) bad.push('animazione ' + c.animationName); });
        const kf = []; for (const s of document.styleSheets) { let rs = []; try { rs = [...s.cssRules]; } catch (e) {} rs.forEach(r => { if (r.type === 7 && r.name === cs.animationName) [...r.cssRules].forEach(k => { for (let i = 0; i < k.style.length; i++) kf.push(k.style[i]); }); }); }
        const first = { op: +cs.opacity, name: cs.animationName, dur: cs.animationDuration, ease: cs.animationTimingFunction, kf: [...new Set(kf)], bad };
        setTimeout(() => { first.op400 = +getComputedStyle(v).opacity; document.querySelector('[data-ghost-full-close]').click(); requestAnimationFrame(() => { first.closed1 = !document.querySelector('[data-ghost-full]'); setTimeout(() => { first.closed300 = !document.querySelector('[data-ghost-full]'); res(first); }, 300); }); }, 400);
      });
    }));
    {
      const { ctx, p, errs } = await openGhost(b), m = await motion(p);
      assert(m.op < 0.9 && m.op400 === 1 && m.name !== 'none' && parseFloat(m.dur) >= 0.15 && parseFloat(m.dur) <= 0.25 && /ease-out/.test(m.ease) && m.kf.every(k => /^(opacity|transform)/.test(k)) && !m.bad.length && m.closed300, 'movimento: ' + JSON.stringify(m));
      assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
    }
    {
      const { ctx, p, errs } = await openGhost(b, { reducedMotion: 'reduce' }), m = await motion(p);
      const still = await p.evaluate(() => new Promise(res => { document.querySelector('[data-ghost-expand="icon"]').click(); requestAnimationFrame(() => { const v = document.querySelector('[data-ghost-full]'), bad = []; [v, ...v.querySelectorAll('*')].forEach(e => { const c = getComputedStyle(e); if (c.transitionDuration.split(',').some(x => parseFloat(x) > 0) || c.animationName !== 'none') bad.push(e.tagName + '.' + e.className); }); res(bad); }); }));
      assert(m.op === 1 && m.name === 'none' && m.closed1 && !still.length, 'Rimuovi animazioni: ' + JSON.stringify([m, still.slice(0, 5)]));
      assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
    }
    // G33: CPU rallentata 4 volte, 360x740, Baku
    const perf = async () => {
      const { ctx, p, errs } = await openGhost(b), cdp = await ctx.newCDPSession(p);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const opens = [];
      for (let i = 0; i < 3; i++) {
        opens.push(await p.evaluate(() => new Promise(res => { const t0 = performance.now(); document.querySelector('[data-ghost-expand="icon"]').click(); const f = () => { const v = document.querySelector('[data-ghost-full]'); if (v && v.querySelectorAll('[data-ghost-lane]').length === 5 && [...v.querySelectorAll('[data-ghost-trace]')].every(t => (t.getAttribute('points') || t.getAttribute('d') || '').length > 3)) res(performance.now() - t0); else requestAnimationFrame(f); }; requestAnimationFrame(f); })));
        if (i < 2) { await p.$eval('[data-ghost-full-close]', e => e.click()); await w(p, 500); }
      }
      await w(p, 500);
      const r = await p.evaluate(() => new Promise(async res => {
        const v = document.querySelector('[data-ghost-full]'), long = [], raf2 = () => new Promise(z => requestAnimationFrame(() => requestAnimationFrame(z)));
        const obs = new PerformanceObserver(l => l.getEntries().forEach(e => long.push(e))); obs.observe({ type: 'longtask', buffered: true });
        const T0 = performance.now(), svgs = () => v.querySelectorAll('svg, svg *').length, svgLap = svgs();
        const lanes = v.querySelector('[data-ghost-lanes]'), pr = v.querySelector('[data-ghost-lane="speed"] [data-ghost-plot]').getBoundingClientRect(), [d0, d1] = v.dataset.window.split('-').map(Number);
        const pe = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y }));
        pe(lanes, 'pointerdown', pr.left + 2, pr.top + pr.height / 2); await raf2();
        const moves = [], wrong = [];
        for (let i = 0; i < 40; i++) { const f = 0.05 + 0.9 * i / 39, t0 = performance.now(); pe(lanes, 'pointermove', pr.left + f * pr.width, pr.top + pr.height / 2); await raf2(); moves.push(performance.now() - t0); const d = +v.querySelector('[data-ghost-full-readout]').dataset.d; if (Math.abs(d - Math.round(d0 + f * (d1 - d0))) > 1) wrong.push([f, d]); }
        pe(lanes, 'pointerup', pr.left, pr.top);
        v.querySelector('[data-ghost-zoom="in"]').click(); await raf2();
        const wins = [];
        for (let i = 0; i < 10; i++) { const t0 = performance.now(); v.querySelector(`[data-ghost-pan="${i % 2 ? 'prev' : 'next'}"]`).click(); await raf2(); wins.push(performance.now() - t0); }
        const bw = v.querySelector('[data-ghost-brush-window]').getBoundingClientRect(), bb = v.querySelector('[data-ghost-brush]');
        pe(bb, 'pointerdown', bw.left + bw.width / 2, bw.top + bw.height / 2); await raf2();
        for (let i = 1; i <= 10; i++) { const t0 = performance.now(); pe(bb, 'pointermove', bw.left + bw.width / 2 + i * 0.02 * bb.getBoundingClientRect().width, bw.top + bw.height / 2); await raf2(); wins.push(performance.now() - t0); }
        pe(bb, 'pointerup', bw.left, bw.top);
        let svgMax = svgs();
        for (let i = 0; i < 4; i++) { v.querySelector('[data-ghost-zoom="in"]').click(); await raf2(); svgMax = Math.max(svgMax, svgs()); }
        await raf2(); obs.disconnect();
        res({ moves, wrong, wins, svgLap, svgMax, long: long.filter(e => e.startTime >= T0).map(e => Math.round(e.duration)) });
      }));
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await ctx.close();
      const o = [...opens].sort((x, y) => x - y)[1], res = { open: opens.map(Math.round), openMed: Math.round(o), p95: Math.round(pct(r.moves, 0.95)), p50: Math.round(pct(r.moves, 0.5)), max: Math.round(Math.max(...r.moves)), winP95: Math.round(pct(r.wins, 0.95)), winP50: Math.round(pct(r.wins, 0.5)), long: r.long, svgLap: r.svgLap, svgMax: r.svgMax, wrong: r.wrong, errs };
      res.ok = o <= 600 && res.p95 <= 50 && res.max <= 120 && !r.wrong.length && res.winP95 <= 80 && !r.long.some(x => x >= 200) && r.svgLap <= 400 && r.svgMax <= 700 && !errs.length;
      console.log('      G33: ' + JSON.stringify(res));
      return res;
    };
    let r = await perf();
    if (!r.ok) { await new Promise(z => setTimeout(z, 2000)); r = await perf(); }
    assert(r.ok, 'G33: ' + JSON.stringify(r));
  },
  async '(n) italiano invariato: i testi di prima, parola per parola, e i numeri all\'italiana'(b) {
    const { ctx, p, errs } = await openGhost(b);
    const PAGE = ['GHOST LAP · DATI VERI', 'due giri veloci sovrapposti, metro per metro.', 'QUALIFICHE', 'ULTIMA', 'PILOTA A', 'PILOTA B', 'VELOCITÀ (km/h) LUNGO IL GIRO · TOCCA E SCORRI', 'Tocca o scorri sul grafico per leggere i valori in quel punto.', 'CURVA PER CURVA', 'Scegli una curva per vedere chi frena più tardi, la velocità minima e chi torna prima sul gas.', 'Telemetria a circa 4 campioni al secondo: il punto di frenata ha qualche metro di incertezza. Distanze riportate alla lunghezza ufficiale della pista. Solo per l\'anteprima: per l\'app pubblica con pubblicità serve il permesso di Formula 1.', '+0,837'];
    const DUEL = ['Punto di frenata', 'Velocità alla frenata', 'Velocità minima (apice)', 'Gas al 100% da', 'GUARDA IL REPLAY 2D DELLA CURVA', 'Invia in chat', 'CURVA 1 · '];
    const REPLAY = ['Rallenty', 'Frenata', 'Apice', 'Uscita'];
    const has = async (list, tag) => { const t = (await p.$eval('[data-ghost]', e => e.innerText)).replace(/\s+/g, ' '); const miss = list.filter(s => !t.includes(s)); assert(!miss.length, tag + ': mancano ' + JSON.stringify(miss)); return t; };
    let t = await has(PAGE, 'pagina');
    assert(/Dati veri: TracingInsights \([^)]+\), dati FastF1 dal live timing di Formula 1\./.test(t) && /Baku/.test(t), 'fonte: ' + t.slice(-500));
    const gears = new Set(); let thou = 0;
    for (const f of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      const [x, y] = await p.$eval('[data-ghost-chart="speed"]', (e, f) => { const r = e.getBoundingClientRect(); return [r.left + 30 / 360 * r.width + f * (r.width * 322 / 360), r.top + r.height / 2]; }, f);
      await p.mouse.click(x, y); await w(p, 150);
      const ro = await p.$eval('[data-ghost-readout]', e => e.innerText.replace(/\s+/g, ' '));
      assert(/^\d{1,3}(\.\d{3})? m · RUS \d+ km\/h, [1-8]ª, gas \d+%(, freno)? · LEC \d+ km\/h, [1-8]ª, gas \d+%(, freno)? · distacco [+−]\d+,\d{3} s/.test(ro), 'lettura: ' + ro);
      (ro.match(/[1-8]ª/g) || []).forEach(g => gears.add(g)); if (/^\d\.\d{3} m/.test(ro)) thou++;
    }
    assert(gears.has('7ª') && thou >= 5, 'marce viste: ' + [...gears] + ', metri con il punto delle migliaia: ' + thou);
    const ax = await p.$$eval('[data-ghost-dmax]', es => es.map(e => e.textContent));   // correzione 10: "+0,88", non "+0.88"
    assert(ax.length === 2 && ax.every(x => /^[+−]\d+,\d{2}$/.test(x)), 'asse del distacco della pagina: ' + ax);
    await tapSel(p, '[data-ghost-corner="1"]'); await w(p, 300); await has(DUEL, 'curva 1');
    await tapSel(p, '[data-ghost-replay]'); await w(p, 400); await has(REPLAY, 'replay');
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
  },
});
