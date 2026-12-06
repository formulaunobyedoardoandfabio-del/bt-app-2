// 5/12 (Edoardo: "usa Mapbox per tutto quello legato al calendario e dove serve avere una mappa"; scelta: "Al tocco"):
// nell'app la mappa Mapbox si apre solo toccando "Mappa della stagione" (Race) o "Vedi sulla mappa" (scheda del
// circuito): prima non si scarica niente. Coordinate vere (src/data/circuit-geo.json, Jolpica). Qui Mapbox è finto
// (window.mapboxgl) e la chiave è in shared/bt-mappe; senza chiave la mappa lo dice.
// Uso: node test/build-test.js && node test/e2e/run147-mappa-app.js [filtro]
const path = require('path');
const { open, w, tapSel, goTab, login, assert, run } = require('./helpers');
const GEO = require('../../src/data/circuit-geo.json');

const SHOTS = path.join(__dirname, '..', 'logs', 'run147');
const FAKE_MAPBOX = () => {
  window.__mbxMaps = 0;
  window.mapboxgl = {
    supported: () => true,
    Map: function (o) {
      window.__mbxMaps++; window.__mbx = { opts: o, calls: [], layers: [] };
      this.on = (ev, f) => { if (ev === 'style.load') setTimeout(f, 30); };
      this.setFog = () => {}; this.addSource = () => {}; this.addLayer = l => window.__mbx.layers.push(l.id);
      this.flyTo = v => window.__mbx.calls.push(['flyTo', v]); this.once = (ev, f) => { if (ev === 'moveend') window.__mbx.orbitArmed = true; };
      this.cameraForBounds = bb => ({ center: [(bb[0][0] + bb[1][0]) / 2, (bb[0][1] + bb[1][1]) / 2], zoom: 14.2 }); this.getBearing = () => 0; this.setBearing = () => {}; this.setPaintProperty = (l, k, v) => window.__mbx.calls.push(['paint', l, k, v]); this.jumpTo = v => window.__mbx.calls.push(['jumpTo', v]);
      this.remove = () => { window.__mbxRemoved = (window.__mbxRemoved || 0) + 1; }; this.getZoom = () => 2; this.getCenter = () => ({ lng: 0, lat: 0 }); this.__box = o.container;
    },
    Marker: function (o) {
      this.el = o.element; this.setLngLat = ll => { this.el.setAttribute('data-ll', ll.join(',')); return this; };
      this.addTo = m => { m.__box.appendChild(this.el); return this; }; this.remove = () => this.el.remove(); this.getElement = () => this.el;
    },
  };
};
const KEY = { 'shared/bt-mappe': { token: 'pk.provaprova.firmafinta' } };
const sheet = p => p.evaluate(() => {
  const s = document.querySelector('[data-map-sheet]');
  if (!s) return null;
  return { mode: s.getAttribute('data-map-sheet'), state: (s.querySelector('[data-mapbox]') || { getAttribute: () => null }).getAttribute('data-mapbox'),
    pins: [...s.querySelectorAll('[data-map-pin]')].map(e => [e.getAttribute('data-map-pin'), e.getAttribute('data-ll'), e.getAttribute('aria-pressed')]),
    rounds: s.querySelectorAll('[data-map-round]').length, text: s.innerText.replace(/\s+/g, ' '), opts: window.__mbx ? { center: window.__mbx.opts.center, zoom: window.__mbx.opts.zoom, projection: window.__mbx.opts.projection } : null, layers: window.__mbx ? window.__mbx.layers.slice() : [], armed: !!(window.__mbx && window.__mbx.orbitArmed) };
});
const until = async (fn, ms = 8000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v || Date.now() - t0 > ms) return v; await new Promise(r => setTimeout(r, 250)); } };

run({
  async 'Race: Mappa della stagione al tocco, globo coi GP veri, toccando un round la mappa ci va; Indietro chiude'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: KEY }, capacitor: FAKE_MAPBOX }); await login(p);
    await goTab(p, 'RACE'); await w(p, 500);
    const before = await p.evaluate(() => window.__mbxMaps);
    await tapSel(p, '[data-season-map-open]');
    const s = await until(async () => { const v = await sheet(p); return v && v.state === 'pronta' && v.pins.length ? v : null; });
    require('fs').mkdirSync(SHOTS, { recursive: true });
    await p.screenshot({ path: path.join(SHOTS, 'stagione-390.png') });
    await tapSel(p, '[data-map-round="r3"]'); await w(p, 300);
    const after = await sheet(p);
    const fly = await p.evaluate(() => window.__mbx.calls.filter(c => c[0] === 'flyTo' || c[0] === 'jumpTo').pop());
    await tapSel(p, '[data-map-close]'); await w(p, 300);
    const closed = await sheet(p);
    const removed = await p.evaluate(() => window.__mbxRemoved || 0);
    await ctx.close();
    const jp = GEO['jp-1962'];
    assert(before === 0, 'prima del tocco nessuna mappa: ' + before);
    assert(s && s.mode === 'stagione' && s.pins.length === 23 && s.rounds === 23, 'i 23 GP sul globo e sotto: ' + JSON.stringify(s && [s.pins.length, s.rounds]));
    assert(s.opts.projection === 'globe' && s.opts.zoom < 3, 'si parte dal globo: ' + JSON.stringify(s.opts));
    assert(s.pins.some(([id, ll]) => id === 'r3' && ll === `${jp.lng},${jp.lat}`), 'Suzuka alle coordinate vere');
    assert(after.pins.find(x => x[0] === 'r3')[2] === 'true' && fly && Math.abs(fly[1].center[1] - jp.lat) < 0.05 && fly[1].zoom > 10 && fly[1].pitch === 55, 'Suzuka scelto: la mappa ci va vicino, inclinata sul tracciato: ' + JSON.stringify(fly));
    assert(s.layers.includes('bt-track') && s.layers.includes('bt-track-glow') && after.armed, 'pista esaltata (tracciato luminoso) e giro attorno al circuito pronto: ' + JSON.stringify([s.layers, after.armed]));
    assert(closed === null && removed >= 1, 'chiusa e mappa tolta');
    assert(!errs.length, errs.join(' | '));
  },

  async 'scheda del circuito: Vedi sulla mappa apre il satellite sul circuito; senza chiave lo dice'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: KEY }, capacitor: FAKE_MAPBOX }); await login(p);
    await goTab(p, 'RACE'); await w(p, 400);
    await tapSel(p, '[data-circuit-cta]').catch(async () => { await p.click('text=Scheda del circuito', { timeout: 3000 }); });
    await w(p, 700);
    const cid = await p.evaluate(() => { const b = document.querySelector('[data-circuit-map-open]'); return b ? true : false; });
    await tapSel(p, '[data-circuit-map-open]');
    const s = await until(async () => { const v = await sheet(p); return v && v.state === 'pronta' && v.pins.length ? v : null; });
    await p.screenshot({ path: path.join(SHOTS, 'circuito-390.png') });
    await ctx.close();
    // senza chiave
    const o2 = await open(b, { capacitor: FAKE_MAPBOX }); await login(o2.p);
    await goTab(o2.p, 'RACE'); await w(o2.p, 400);
    await tapSel(o2.p, '[data-season-map-open]');
    const nokey = await until(async () => { const v = await sheet(o2.p); return v && v.state === 'chiave' ? v : null; });
    await o2.p.screenshot({ path: path.join(SHOTS, 'senza-chiave-390.png') });
    const maps = await o2.p.evaluate(() => window.__mbxMaps);
    await o2.ctx.close();
    assert(cid, 'nella scheda del circuito c\'è Vedi sulla mappa');
    assert(s && s.mode === 'circuito' && s.pins.length === 1 && s.opts.zoom > 10, 'satellite sul circuito: ' + JSON.stringify(s && [s.pins, s.opts]));
    const [id, ll] = s.pins[0], g = Object.values(GEO).find(x => ll === `${x.lng},${x.lat}`);
    assert(g && /°/.test(s.text), 'coordinate vere del circuito e scritte: ' + JSON.stringify([id, ll, s.text.slice(0, 80)]));
    assert(nokey && /manca la chiave di Mapbox/.test(nokey.text) && maps === 0, 'senza chiave: lo dice e non apre Mapbox: ' + JSON.stringify(nokey && nokey.text.slice(0, 120)));
    assert(!errs.length && !o2.errs.length, errs.concat(o2.errs).join(' | '));
  },

  async 'presentazione come in TV: titolo, globo col round, satellite, pista in 3D su fondo notte coi numeri veri in 2 pagine; X ferma'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: KEY }, capacitor: FAKE_MAPBOX }); await login(p);
    await goTab(p, 'RACE'); await w(p, 500);
    await tapSel(p, '[data-season-map-open]');
    await until(async () => { const v = await sheet(p); return v && v.state === 'pronta' && v.pins.length ? v : null; });
    const mz = await p.evaluate(() => { const e = [...document.querySelectorAll('[data-map-round]')].find(x => /Monza/.test(x.textContent)); return e ? e.getAttribute('data-map-round') : null; });
    await tapSel(p, `[data-map-round="${mz}"]`); await w(p, 300);
    const go = await p.evaluate(() => { const e = document.querySelector('[data-tour-start]'); return e ? e.getAttribute('data-tour-start') : null; });
    const txt = sel => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ') : null; }, sel);
    await tapSel(p, '[data-tour-start]'); await w(p, 500);
    const title = await txt('[data-tour-title]');
    await w(p, 3000);
    const round = await txt('[data-tour-round]');
    await w(p, 4000);
    const aerial = await p.evaluate(() => document.querySelector('[data-tour]').getAttribute('data-tour'));
    await p.screenshot({ path: path.join(SHOTS, 'tv-1-satellite.png') });
    await w(p, 6600);
    const st1 = await txt('[data-tour-stats="1"]');
    const paint = await p.evaluate(() => window.__mbx.calls.filter(c => c[0] === 'paint').map(c => c.slice(1).join(':')));
    const layers = await p.evaluate(() => window.__mbx.layers.slice());
    require('fs').mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, 'tv-2-numeri.png') });
    await w(p, 7600);
    const st2 = await txt('[data-tour-stats="2"]');
    await p.screenshot({ path: path.join(SHOTS, 'tv-3-numeri.png') });
    await tapSel(p, '[data-tour-exit]'); await w(p, 300);
    const out = await p.evaluate(() => !document.querySelector('[data-tour]') && !!document.querySelector('[data-tour-start]'));
    const restored = await p.evaluate(() => window.__mbx.calls.filter(c => c[0] === 'paint' && c[1] === 'bt-night').pop());
    await ctx.close();
    const r = await open(b, { seed: { addDocs: KEY }, capacitor: FAKE_MAPBOX, reducedMotion: 'reduce' }); await login(r.p);
    await goTab(r.p, 'RACE'); await w(r.p, 500);
    await tapSel(r.p, '[data-season-map-open]');
    await until(async () => { const v = await sheet(r.p); return v && v.state === 'pronta' && v.pins.length ? v : null; });
    await tapSel(r.p, `[data-map-round="${mz}"]`); await w(r.p, 300);
    await tapSel(r.p, '[data-tour-start]'); await w(r.p, 500);
    const still = await r.p.evaluate(() => ({ end: (document.querySelector('[data-tour-end]') || {}).innerText || null }));
    await r.ctx.close();
    assert(go === 'it-1922', 'tasto Presentazione sul circuito di Monza: ' + go);
    assert(title && /GP d'Italia/i.test(title) && /2026/.test(title), 'titolo del GP con la stagione: ' + title);
    assert(round && /Round 13/.test(round) && /Monza/i.test(round), 'sul globo il round: ' + round);
    assert(aerial === 'aerial', 'poi la ripresa dal satellite: ' + aerial);
    assert(layers.includes('bt-night') && layers.includes('bt-ribbon'), 'fondo notte e pista in 3D pronti: ' + layers);
    assert(paint.includes('bt-night:background-opacity:0.86') && paint.includes('bt-ribbon:fill-extrusion-opacity:0.92') && paint.includes('bt-sat:raster-opacity:0'), 'si accendono notte e pista 3D, si spegne il satellite: ' + paint);
    assert(st1 && /5,793 km/.test(st1) && /3,6\d* miglia/.test(st1) && /Curve/i.test(st1) && /11/.test(st1), 'pagina 1: lunghezza (km e miglia) e curve: ' + st1);
    assert(st2 && /Giro record/i.test(st2) && /1:2\d\.\d{3}/.test(st2) && /Giri in gara/i.test(st2) && /306,72 km di gara/.test(st2) && /1950/.test(st2), 'pagina 2: record, giri, primo GP: ' + st2);
    assert(out && restored && restored[3] === 0, 'X ferma e rimette la mappa normale: ' + JSON.stringify(restored));
    assert(still.end && /5,793 km/.test(still.end), 'Rimuovi animazioni: subito il riepilogo: ' + JSON.stringify(still));
    assert(!errs.length && !r.errs.length, errs.concat(r.errs).join(' | '));
  },
});
