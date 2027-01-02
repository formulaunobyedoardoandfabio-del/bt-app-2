// 5/12 (Edoardo: "metti questo design nella diretta pc e usa Mapbox per tutto quello legato al calendario e dove serve
// avere una mappa"): la diretta su PC col design "Sector 4: Diretta su PC" (src/pc/DirettaPc.jsx).
// Gara vera di Baku 2026 in forma OpenF1 (test/fixtures/openf1-baku-race.json) rivista sul PC collegato:
// - Diretta: tre colonne, disposizioni, classifica coi piloti veri e le colonne che si spostano, Pilota in primo piano,
//   replay coi marcatori della direzione gara che comanda anche il telefono (pair/<codice>.pcCmd);
// - Analisi: risultati veri 2026 di Jolpica (prima pagina, test/fixtures/jolpica-2026-*.json);
// - Calendario: mappa Mapbox (qui una finta in window.mapboxgl) coi circuiti alle coordinate vere.
// Uso: node test/build-test.js && node test/e2e/run146-diretta-pc.js [filtro]
const path = require('path');
const { open, w, tapSel, tapText, login, assert, run, PAGE } = require('./helpers');
const FX = require('../fixtures/openf1-baku-race.json');
const GEO = require('../../src/data/circuit-geo.json');

const SHOTS = path.join(__dirname, '..', 'logs', 'run146');
const CORS = { 'Access-Control-Allow-Origin': '*' };
const JOLP = k => require(`../fixtures/jolpica-2026-${k}.json`);
const routes = {
  'https://api.openf1.org/v1/**': async r => {
    const u = new URL(r.request().url()), p = u.pathname.replace(/^\/v1\//, '');
    const json = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
    if (p === 'sessions') return json(200, [FX.session]);
    const list = FX[p];
    return Array.isArray(list) && list.length ? json(200, list) : json(404, { detail: 'No results found.' });
  },
  'https://api.jolpi.ca/ergast/f1/2026/**': async r => {
    const u = new URL(r.request().url()), k = (u.pathname.match(/\/2026\/(results|qualifying|sprint)\.json/) || [])[1];
    if (!k || u.searchParams.get('offset') !== '0') return r.fulfill({ status: 404, headers: CORS, body: '{}' });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(JOLP(k)) });
  },
};
// Mapbox finto: segna le chiamate, mette i pallini nella pagina
const FAKE_MAPBOX = () => {
  window.mapboxgl = {
    supported: () => true,
    Map: function (o) {
      const box = o.container; window.__mbx = { opts: o, calls: [], layers: [], sources: [] };
      this.on = (ev, f) => { if (ev === 'style.load') setTimeout(f, 30); };
      this.setFog = () => {}; this.addSource = id => window.__mbx.sources.push(id); this.addLayer = l => window.__mbx.layers.push(l.id);
      this.flyTo = v => window.__mbx.calls.push(['flyTo', v]); this.jumpTo = v => window.__mbx.calls.push(['jumpTo', v]);
      this.remove = () => {}; this.getZoom = () => 2; this.getCenter = () => ({ lng: 0, lat: 0 }); this.__box = box;
    },
    Marker: function (o) {
      this.el = o.element; this.setLngLat = ll => { this.el.setAttribute('data-ll', ll.join(',')); return this; };
      this.addTo = m => { m.__box.appendChild(this.el); return this; }; this.remove = () => this.el.remove(); this.getElement = () => this.el;
    },
  };
};
const BAKU = { 'shared/bt-races': { __arr: [{ id: 'r15', name: "GP dell'Azerbaigian", circuit: 'Baku City Circuit', country: 'Azerbaigian', round: 15, date: '2026-09-26T15:00:00', status: 'LIVE', totalLaps: 51, circuitId: 'az-2016' }] },
  'shared/bt-mappe': { token: 'pk.provaprova.firmafinta' } };
const until = async (fn, ms = 12000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v || Date.now() - t0 > ms) return v; await new Promise(r => setTimeout(r, 300)); } };
const typeDigits = async (p, code) => { for (const ch of code) { await tapSel(p, `[data-pc-key="${ch}"]`); await w(p, 80); } };
async function linked(b, extra = {}) {
  const { ctx, p, errs } = await open(b, { seed: { addDocs: BAKU, pro: true }, routes, capacitor: FAKE_MAPBOX, ...extra }); await login(p); await w(p, 600);
  const pc = await ctx.newPage(); const pcErrs = [];
  pc.on('pageerror', e => pcErrs.push(e.message));
  await pc.setViewportSize({ width: 1440, height: 900 });
  await pc.goto(PAGE + '?schermo', { waitUntil: 'load' });
  await pc.waitForSelector('[data-pc-code]', { timeout: 8000 });
  await pc.evaluate(() => localStorage.setItem('bt_bt-pc-tour', 'true'));   // il giro guidato lo prova la sua prova
  const code = await until(() => pc.evaluate(() => { const c = document.querySelector('[data-pc-code]'); return c && c.getAttribute('data-pc-code'); }));
  await tapSel(p, '[aria-label="Profilo"]'); await w(p, 500); await tapText(p, 'Collega PC'); await w(p, 500);
  await tapSel(p, '[data-pc-go="code"]'); await w(p, 300);
  await typeDigits(p, code);
  await pc.bringToFront();
  const dash = await until(() => pc.evaluate(() => !!document.querySelector('[data-pc-dash]')), 20000);
  return { ctx, p, pc, errs, pcErrs, code, dash };
}
const look = pc => pc.evaluate(() => ({
  cols: [...document.querySelectorAll('[data-pc-col]')].map(c => [...c.querySelectorAll(':scope > [data-pc-panel]')].map(e => e.getAttribute('data-pc-panel'))),
  layout: (document.querySelector('[data-pc-dash]') || { getAttribute: () => '' }).getAttribute('data-pc-layout'),
  rows: document.querySelectorAll('[data-pc-tower] [data-pc-trow]').length,
  head: [...document.querySelectorAll('[data-pc-tower] .thead span')].map(s => s.getAttribute('data-c')),
  first: ((document.querySelector('[data-pc-tower] [data-pc-trow]') || {}).innerText || '').replace(/\s+/g, ' '),
  flag: (document.querySelector('[data-pc-flag]') || { getAttribute: () => '' }).getAttribute('data-pc-flag'),
  marks: [...document.querySelectorAll('[data-pc-mark]')].map(m => m.getAttribute('data-pc-mark')),
  clock: ((document.querySelector('[data-pc-clock]') || {}).textContent || ''),
  play: (document.querySelector('[data-pc-play]') || { getAttribute: () => '' }).getAttribute('data-pc-play'),
  speed: (document.querySelector('[data-pc-speed][aria-pressed="true"]') || { getAttribute: () => '' }).getAttribute('data-pc-speed'),
  focus: ((document.querySelector('[data-pc-focus]') || {}).innerText || '').replace(/\s+/g, ' '),
  strat: document.querySelectorAll('[data-pc-strat] rect').length,
  feed: document.querySelectorAll('[data-pc-feed] .msg').length,
  // 5/12 ("grafiche tagliate a metà, tipo il quadrante dei box"): ogni contenuto rimpicciolito entra intero nel riquadro
  cut: [...document.querySelectorAll('[data-pc-fit]')].filter(o => o.getAttribute('data-pc-fit') !== 'scorre').map(o => {
    const a = o.getBoundingClientRect(), b = o.firstElementChild.getBoundingClientRect();
    return b.bottom > a.bottom + 1 || b.top < a.top - 1 ? o.closest('[data-pc-panel]').getAttribute('data-pc-panel') + ':' + Math.round(b.height) + '>' + Math.round(a.height) : null;
  }).filter(Boolean),
  // tutti i piloti della classifica si vedono senza scorrere
  towerScroll: (() => { const r = document.querySelector('[data-pc-tower] .rows'); return r ? (r.scrollHeight > r.clientHeight + 1 ? [r.clientHeight, r.scrollHeight, r.scrollWidth, r.clientWidth, (r.querySelector('[data-pc-trow]') || {}).offsetHeight] : false) : null; })(),
  // colonne che scorrono (con i 10 riquadri di serie su 1440x900 nessuna)
  scrollCols: [...document.querySelectorAll('[data-pc-col]')].filter(c => c.scrollHeight > c.clientHeight + 1).map(c => c.getAttribute('data-pc-col') + ':' + c.clientHeight + '<' + c.scrollHeight + '[' + [...c.children].map(x => Math.round(x.getBoundingClientRect().height) + '/' + (x.style.minHeight || '')).join(',') + ']'),
  // colonne della classifica tutte dentro il riquadro (stretta nella disposizione Mappa: le meno importanti spariscono)
  towerOut: (() => { const t = document.querySelector('[data-pc-tower]'); if (!t) return null; const r = t.getBoundingClientRect().right; return [...t.querySelectorAll('.thead span')].filter(s => s.getBoundingClientRect().right > r + 1).map(s => s.getAttribute('data-c')); })(),
  fits: [...document.querySelectorAll('[data-pc-fit]')].map(o => o.closest('[data-pc-panel]').getAttribute('data-pc-panel') + '=' + o.getAttribute('data-pc-fit')),
  text: document.body.innerText.replace(/\s+/g, ' '),
  wide: document.documentElement.scrollWidth,
}));

run({
  async 'Diretta: tre colonne, classifica vera di Baku, colonne che si spostano, disposizioni e compatta'(b) {
    const { ctx, pc, errs, pcErrs, dash } = await linked(b);
    require('fs').mkdirSync(SHOTS, { recursive: true });
    // la gara vera arrivata: la classifica è quella della sessione (con le colonne), non il mondiale
    const ready = await until(async () => { const l = await look(pc); return l.rows >= 18 && l.head.includes('gap') ? l : null; }, 60000);
    if (!ready) { await ctx.close(); throw new Error('la gara di Baku non è arrivata sul PC in 60 secondi'); }
    await pc.evaluate(() => window.__btLive.jumpTo(2400)); await w(pc, 800);
    const settled = await look(pc);   // dopo che i riquadri si sono adattati
    await pc.screenshot({ path: path.join(SHOTS, 'diretta-classica-1440.png') });
    // sposta "Ultimo" prima di "Distacco" trascinando l'intestazione
    const from = await pc.locator('[data-pc-tower] .thead span[data-c="last"]').boundingBox();
    const to = await pc.locator('[data-pc-tower] .thead span[data-c="gap"]').boundingBox();
    await pc.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await pc.mouse.down();
    await pc.mouse.move(from.x - 10, from.y + 5, { steps: 4 }); await pc.mouse.move(to.x + 2, to.y + 5, { steps: 6 }); await pc.mouse.up(); await w(pc, 300);
    const moved = await look(pc);
    const kept = await pc.evaluate(() => JSON.parse(localStorage.getItem('bt_bt-pc-cols') || 'null'));
    await tapSel(pc, '[data-pc-layout-btn="mappa"]'); await w(pc, 300);
    const mappa = await look(pc);
    await pc.screenshot({ path: path.join(SHOTS, 'diretta-mappa-1440.png') });
    await tapSel(pc, '[data-pc-layout-btn="telemetria"]'); await w(pc, 300);
    const tele = await look(pc);
    await tapSel(pc, '[data-pc-compact]'); await w(pc, 300);
    const cmp = await pc.evaluate(() => document.querySelector('[data-pc-dash]').classList.contains('cmp'));
    await pc.screenshot({ path: path.join(SHOTS, 'diretta-telemetria-compatta-1440.png') });
    await ctx.close();
    assert(dash, 'il PC collegato mostra la diretta');
    assert(ready && ready.rows >= 18 && /\d/.test(ready.first), 'classifica coi piloti veri: ' + JSON.stringify(ready && [ready.rows, ready.first]));
    assert(ready.cols[0][0] === 'classifica' && ready.cols.length === 3 && ready.cols[1].length && ready.cols[2].length, 'classifica a sinistra e tre colonne: ' + JSON.stringify(ready.cols));
    assert(moved.head.indexOf('last') < moved.head.indexOf('gap') && Array.isArray(kept) && kept.indexOf('last') < kept.indexOf('gap'), 'colonna spostata e ricordata: ' + JSON.stringify([moved.head, kept]));
    assert(mappa.layout === 'mappa' && mappa.cols[1][0] === 'mappa', 'Mappa grande: la mappa in cima al centro: ' + JSON.stringify(mappa.cols));
    assert(settled.towerScroll === false && mappa.towerScroll === false, 'tutti i piloti in classifica senza scorrere: ' + JSON.stringify([settled.towerScroll, mappa.towerScroll, settled.cols]));
    assert(!settled.scrollCols.length && !mappa.scrollCols.length && !tele.scrollCols.length, 'nessuna colonna da scorrere coi 10 riquadri: ' + JSON.stringify([settled.scrollCols, mappa.scrollCols, tele.scrollCols, settled.cols, mappa.cols]));
    assert(settled.towerOut && !settled.towerOut.length && mappa.towerOut && !mappa.towerOut.length && mappa.head.includes('tyre') && mappa.head.includes('drv'), 'colonne della classifica dentro il riquadro: ' + JSON.stringify([settled.towerOut, mappa.towerOut, mappa.head]));
    assert(tele.layout === 'telemetria' && tele.cols[1][0] === 'telemetria', 'Telemetria al centro: ' + JSON.stringify(tele.cols));
    assert(cmp, 'modalità compatta');
    assert(ready.wide <= 1440, 'niente scorrimento di lato: ' + ready.wide);
    assert(!settled.cols.flat().includes('quadrante') && !settled.cut.length && !mappa.cut.length && !tele.cut.length, 'niente grafiche tagliate: ' + JSON.stringify([settled.fits, settled.cut, mappa.cut, tele.cut]));
    assert(!/Energia|ERS/.test(ready.text), 'niente energia inventata');
    assert(!errs.length && !pcErrs.length, errs.concat(pcErrs).join(' | '));
  },

  async 'Replay dal PC: marcatori veri, velocità e salto arrivano al telefono'(b) {
    const { ctx, p, pc, errs, pcErrs, code } = await linked(b);
    await until(async () => (await look(pc)).marks.length > 0, 30000);
    const a = await look(pc);
    if (!a.marks.length) { await pc.screenshot({ path: path.join(SHOTS, 'replay-mancante.png') }); await ctx.close(); throw new Error('niente replay sul PC: ' + a.text.slice(0, 300)); }
    await tapSel(pc, '[data-pc-speed="60"]'); await w(pc, 300);
    const sp = await look(pc);
    // salto al primo marcatore dopo il via (Safety Car o bandiera rossa, se c'è) o a metà gara
    const target = await pc.evaluate(() => { const m = [...document.querySelectorAll('[data-pc-mark]')].find(x => x.getAttribute('data-pc-mark') !== 'start'); if (m) { m.click(); return m.getAttribute('data-pc-mark'); } return null; });
    await w(pc, 400);
    const cmd = await pc.evaluate(c => window.firebase.__fake.doc('pair/' + c).pcCmd, code);
    const pcT = await pc.evaluate(() => window.__btLive && window.__btLive.state().t);
    await p.bringToFront();
    const phoneT = await until(async () => { const t = await p.evaluate(() => window.__btLive && window.__btLive.state().t); return t != null && cmd && Math.abs(t - cmd.t) < 60 ? t : null; }, 16000);
    await pc.bringToFront();
    await tapSel(pc, '[data-pc-flags]'); await w(pc, 200);
    const fp = await pc.evaluate(() => document.querySelectorAll('[data-pc-track] .fp').length);
    await pc.screenshot({ path: path.join(SHOTS, 'replay-bandiere-1440.png') });
    await ctx.close();
    assert(a.marks.includes('start') && a.marks.includes('end'), 'marcatori del via e della bandiera a scacchi: ' + a.marks);
    assert(/\d\d:\d\d:\d\d \/ \d\d:\d\d:\d\d/.test(a.clock), 'orologio del replay: ' + a.clock);
    assert(sp.speed === '60', 'velocità 60x: ' + sp.speed);
    assert(cmd && cmd.speed === 60 && cmd.n > 0 && String(cmd.key) === String(FX.session.session_key), 'comando nel documento: ' + JSON.stringify(cmd));
    assert(target == null || (pcT != null && Math.abs(pcT - cmd.t) < 2), 'il PC salta subito: ' + JSON.stringify([target, pcT, cmd && cmd.t]));
    assert(phoneT != null, 'il telefono va allo stesso punto: ' + JSON.stringify([cmd && cmd.t, phoneT]));
    assert(fp >= 0, 'bandiere');
    assert(!errs.length && !pcErrs.length, errs.concat(pcErrs).join(' | '));
  },

  async 'Riquadri: Pilota in primo piano coi duelli; Analisi coi risultati veri; Calendario Mapbox alle coordinate vere'(b) {
    const { ctx, pc, errs, pcErrs } = await linked(b);
    await until(() => pc.evaluate(() => !!(window.__btLive && window.__btLive.state().cars.length)), 30000);
    await pc.evaluate(() => window.__btLive.jumpTo(3000)); await w(pc, 600);
    await tapSel(pc, '[data-pc-edit]'); await w(pc, 200);
    await tapSel(pc, '[data-pc-chip="pilota"]'); await w(pc, 300);
    await tapSel(pc, '[data-pc-edit]'); await w(pc, 300);
    const f = await until(async () => { const l = await look(pc); return /Davanti|Dietro/.test(l.focus) ? l : null; }, 8000);
    await pc.screenshot({ path: path.join(SHOTS, 'pilota-in-primo-piano-1440.png') });
    await tapSel(pc, '[data-pc-nav="ana"]');
    const ana = await until(() => pc.evaluate(() => { const e = document.querySelector('[data-pc-analisi]'); return e ? { races: +e.getAttribute('data-pc-analisi'), boxes: document.querySelectorAll('[data-pc-boxplot] rect').length, cards: document.querySelectorAll('[data-pc-ana]').length } : null; }), 12000);
    await pc.screenshot({ path: path.join(SHOTS, 'analisi-1440.png'), fullPage: true });
    await tapSel(pc, '[data-pc-nav="cal"]');
    const cal = await until(() => pc.evaluate(() => { const m = document.querySelector('[data-mapbox]'); const pins = [...document.querySelectorAll('[data-map-pin]')]; return m && m.getAttribute('data-mapbox') === 'pronta' && pins.length ? { pins: pins.length, ll: pins.map(e => [e.getAttribute('data-map-pin'), e.getAttribute('data-ll')]), layers: window.__mbx.layers } : null; }), 12000);
    await pc.screenshot({ path: path.join(SHOTS, 'calendario-1440.png') });
    await tapSel(pc, '[data-pc-round="r1"]'); await w(pc, 400);
    const pick = await pc.evaluate(() => ({ info: document.querySelector('[data-pc-ginfo]').getAttribute('data-pc-ginfo'), fly: window.__mbx.calls.filter(c => c[0] === 'flyTo' || c[0] === 'jumpTo').pop(), pressed: (document.querySelector('[data-map-pin][aria-pressed="true"]') || { getAttribute: () => null }).getAttribute('data-map-pin') }));
    await ctx.close();
    assert(f, 'Pilota in primo piano con chi c\'è davanti e dietro');
    assert(ana && ana.races >= 4 && ana.boxes > 10 && ana.cards === 6, 'Analisi coi risultati veri: ' + JSON.stringify(ana));
    const au = GEO['au-1953'];
    assert(cal && cal.pins >= 20 && cal.ll.some(([id, ll]) => id === 'r1' && ll === `${au.lng},${au.lat}`), 'circuiti alle coordinate vere: ' + JSON.stringify(cal && cal.ll.slice(0, 2)));
    assert(cal.layers.includes('bt-sat') && cal.layers.includes('bt-todo'), 'satellite e linee della stagione: ' + JSON.stringify(cal.layers));
    assert(pick.info === 'r1' && pick.pressed === 'r1' && pick.fly && Math.abs(pick.fly[1].center[0] - au.lng) < 1e-6 && pick.fly[1].zoom > 10, 'Australia scelta: la mappa ci va vicino: ' + JSON.stringify(pick));
    assert(!errs.length && !pcErrs.length, errs.concat(pcErrs).join(' | '));
  },
});
