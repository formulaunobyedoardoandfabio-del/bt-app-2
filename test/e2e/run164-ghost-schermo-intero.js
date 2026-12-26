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
    assert(/VELOCITÀ.*km\/h.*DATO VERO/.test(v.heads[0]) && /DISTACCO.*\bs\b.*DATO VERO/.test(v.heads[1]) && /GAS.*%.*DATO VERO/.test(v.heads[2]) && /FRENO.*acceso\/spento.*DATO VERO/.test(v.heads[3]) && /MARCIA.*marcia.*DATO VERO/.test(v.heads[4]), 'intestazioni: ' + v.heads.join(' | '));
    assert(/RUS/.test(v.brk) && /LEC/.test(v.brk) && v.zero, 'fasce del freno con i codici e riga dello zero');
    assert(v.miss === 'Non nei dati: giri motore, DRS, pressione del freno, sterzo, temperature delle gomme', 'riga dei dati mancanti: ' + v.miss);
    await shot(p, 'ghost-full-360x740');
    await tapSel(p, '[data-ghost-full-close]'); await w(p, 300);
    await tapSel(p, '[data-ghost-expand="button"]'); await w(p, 400);
    assert(await p.$('[data-ghost-full]'), 'il tasto non apre la vista');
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
    await tapAt(p, 'speed', (2488 - a) / (z - a));
    const d = +(await p.$eval('[data-ghost-full-readout]', e => e.dataset.d));
    const got = await readRows(p);
    assert(Math.abs(d - 2488) <= 2 && got.A.g === '6', 'marcia di RUS a ' + d + ' m: ' + got.A.g);
    await shot(p, 'ghost-full-100m');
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
    assert(errs.length === 0, 'errori: ' + errs.join(' | ')); await ctx.close();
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
});
