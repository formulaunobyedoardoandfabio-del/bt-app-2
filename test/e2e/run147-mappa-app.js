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
      this.cameraForBounds = bb => ({ center: [(bb[0][0] + bb[1][0]) / 2, (bb[0][1] + bb[1][1]) / 2], zoom: 14.2 }); this.getBearing = () => 0; this.setBearing = () => {}; this.jumpTo = v => window.__mbx.calls.push(['jumpTo', v]);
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

  async 'presentazione del circuito: giro di pista coi numeri veri, Esci la ferma; con Rimuovi animazioni subito il riepilogo'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: KEY }, capacitor: FAKE_MAPBOX }); await login(p);
    await goTab(p, 'RACE'); await w(p, 500);
    await tapSel(p, '[data-season-map-open]');
    await until(async () => { const v = await sheet(p); return v && v.state === 'pronta' && v.pins.length ? v : null; });
    const mz = await p.evaluate(() => { const e = [...document.querySelectorAll('[data-map-round]')].find(x => /Monza/.test(x.textContent)); return e ? e.getAttribute('data-map-round') : null; });
    await tapSel(p, `[data-map-round="${mz}"]`); await w(p, 300);
    const go = await p.evaluate(() => { const e = document.querySelector('[data-tour-start]'); return e ? e.getAttribute('data-tour-start') : null; });
    await tapSel(p, '[data-tour-start]'); await w(p, 400);
    const intro = await p.evaluate(() => ({ hud: (document.querySelector('[data-tour]') || {}).innerText || null, fly: window.__mbx.calls.filter(c => c[0] === 'flyTo').pop() }));
    await w(p, 5200);
    const lap = await p.evaluate(() => ({ phase: (document.querySelector('[data-tour]') || { getAttribute: () => null }).getAttribute('data-tour'), fact: (document.querySelector('[data-tour-fact]') || { getAttribute: () => null }).getAttribute('data-tour-fact'), pin: (document.querySelector('[data-tour-pin]') || { innerText: null, getAttribute: () => null }).getAttribute('data-tour-pin') + ' ' + (document.querySelector('[data-tour-pin]') || {}).innerText, bottomBar: !!document.querySelector('.tour-bottom'),
      jumps: window.__mbx.calls.filter(c => c[0] === 'jumpTo').length, last: window.__mbx.calls.filter(c => c[0] === 'jumpTo').pop() }));
    require('fs').mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, 'presentazione-390.png') });
    await tapSel(p, '[data-tour-exit]'); await w(p, 300);
    const out = await p.evaluate(() => !document.querySelector('[data-tour]') && !!document.querySelector('[data-tour-start]'));
    await ctx.close();
    const r = await open(b, { seed: { addDocs: KEY }, capacitor: FAKE_MAPBOX, reducedMotion: 'reduce' }); await login(r.p);
    await goTab(r.p, 'RACE'); await w(r.p, 500);
    await tapSel(r.p, '[data-season-map-open]');
    await until(async () => { const v = await sheet(r.p); return v && v.state === 'pronta' && v.pins.length ? v : null; });
    await tapSel(r.p, `[data-map-round="${mz}"]`); await w(r.p, 300);
    await tapSel(r.p, '[data-tour-start]'); await w(r.p, 500);
    await r.p.screenshot({ path: path.join(SHOTS, 'presentazione-fine-390.png') });
    const still = await r.p.evaluate(() => ({ end: (document.querySelector('[data-tour-end]') || {}).innerText || null, jumps: window.__mbx.calls.filter(c => c[0] === 'jumpTo').length }));
    await r.ctx.close();
    assert(go === 'it-1922', 'tasto Presentazione sul circuito di Monza: ' + go);
    assert(intro.hud && /Presentazione/.test(intro.hud) && /GP d'Italia|Italia/.test(intro.hud) && intro.fly && intro.fly[1].pitch === 62, 'si parte: titolo e volo inclinato verso la pista: ' + JSON.stringify(intro));
    assert(lap.phase === 'lap' && lap.jumps > 20 && lap.last && lap.last[1].pitch === 62 && Math.abs(lap.last[1].center[1] - 45.62) < 0.03, 'la telecamera gira sul tracciato di Monza: ' + JSON.stringify(lap));
    assert(lap.fact === 'lunghezza' && /^lunghezza /.test(lap.pin) && /5,793 km/.test(lap.pin), 'primo numero vero in piedi sulla pista: ' + lap.pin);
    assert(!lap.bottomBar, 'niente barra in basso');
    assert(out, 'Esci ferma la presentazione');
    assert(still.end && /5,793 km/.test(still.end) && /Giro record/.test(still.end) && still.jumps <= 2, 'Rimuovi animazioni: niente volo, subito il riepilogo coi numeri veri: ' + JSON.stringify(still));
    assert(!errs.length && !r.errs.length, errs.concat(r.errs).join(' | '));
  },
});
