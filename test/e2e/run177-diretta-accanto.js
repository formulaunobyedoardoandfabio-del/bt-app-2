// 2/1/2027 (Edoardo: "collegare F1 TV o Sky e scegliere cosa guardare della diretta... al posto della mappa o come una
// delle 4 funzioni... la telecamera Cockpit, helmet camera... più di una assieme"). Il video di F1 TV e Sky è protetto
// e non si può mettere dentro Sector 4, quindi:
//  - Diretta accanto: scheda con F1 TV, Sky Go e NOW; le app sul telefono in cima, poi l'ultima scelta; il plugin BtWatch
//    apre l'app (o il sito) nell'altra metà dello schermo. Nel sito si apre il loro sito in una scheda nuova.
//  - Onboard coi dati: nella pagina Race (Mappa | Box | Onboard, Premium come la telemetria) e nel Second Screen
//    (grafiche Onboard 1-4 e in mezzo al posto della mappa), col pilota scelto.
// Uso: node test/build-test.js && node test/e2e/run177-diretta-accanto.js
const { open, w, tapSel, tapText, goTab, login, openAdmin, assert, run } = require('./helpers');
const FX = require('../fixtures/openf1-baku-race.json');

// Telefono Android finto: Sky Go installata, F1 TV no. open() risponde come Android 13 (schermo diviso).
const WATCH = () => {
  window.__watch = [];
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { BtWatch: {
    apps: async x => { window.__watch.push(['apps', x.packages]); return { installed: ['it.sky.anywhere'] }; },
    open: async x => { window.__watch.push(['open', x]); return { how: x.pkg ? 'app' : 'web', split: true }; },
  } } };
};
const backHome = async p => { await tapSel(p, '[aria-label="Indietro"]'); await w(p); await tapSel(p, '[aria-label="Indietro"]'); await w(p); };
async function startDemo(p) { await openAdmin(p, 'GARA LIVE'); await tapText(p, 'AVVIA GARA', { exact: true }); await w(p, 300); await backHome(p); await goTab(p, 'RACE'); await w(p, 500); }
const attrs = (p, sel, a) => p.evaluate(([s, a]) => [...document.querySelectorAll(s)].map(e => e.getAttribute(a)), [sel, a]);
const attr = (p, sel, a) => p.evaluate(([s, a]) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; }, [sel, a]);
const has = (p, sel) => p.evaluate(s => !!document.querySelector(s), sel);
const inner = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);

// Gara vera di Baku 2026 in forma OpenF1 (come run131): la telemetria arriva giro per giro, niente "adesso".
const CORS = { 'Access-Control-Allow-Origin': '*' };
const BAKU_LIVE = { 'shared/bt-races': { __arr: [{ id: 'r15', name: "GP dell'Azerbaigian", circuit: 'Baku City Circuit', country: 'Azerbaigian', round: 15, date: '2026-09-26T15:00:00', status: 'LIVE', totalLaps: 51, circuitId: 'az-2016' }] } };
const routes = { 'https://api.openf1.org/v1/**': async r => {
  const u = new URL(r.request().url()), path = u.pathname.replace(/^\/v1\//, '');
  const json = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
  if (path === 'sessions') return json(200, [FX.session]);
  const list = FX[path];
  return Array.isArray(list) && list.length ? json(200, list) : json(404, { detail: 'No results found.' });
} };
const waitLive = p => p.waitForFunction(() => window.__btLive && window.__btLive.state().cars.length > 0, null, { timeout: 15000 }).then(() => true, () => false);

run({
  async 'Diretta accanto dalla pagina Race: app sul telefono in cima, apertura nella metà dello schermo, ultima scelta ricordata'(b) {
    const { ctx, p, errs } = await open(b, { capacitor: WATCH, seed: { pro: true } }); await login(p);
    await startDemo(p);
    const btn = await has(p, '[data-watch-open-btn]');
    await tapSel(p, '[data-watch-open-btn]'); await w(p, 400);
    const order = await attrs(p, '[data-watch-open]', 'data-watch-open');
    const inst = await attrs(p, '[data-watch-installed]', 'data-watch-open');
    const txt = await inner(p, '[data-watch-panel]');
    await tapSel(p, '[data-watch-open="f1tv"]'); await w(p, 400);
    const msg = await inner(p, '[data-watch-msg]');
    const calls = await p.evaluate(() => window.__watch);
    const last = await p.evaluate(() => localStorage.getItem('bt_bt-watch-last'));
    await tapSel(p, '[data-watch-panel] [aria-label="Chiudi"]'); await w(p, 300);
    const closed = !(await has(p, '[data-watch-panel]'));
    await tapSel(p, '[data-watch-open-btn]'); await w(p, 400);
    const order2 = await attrs(p, '[data-watch-open]', 'data-watch-open');
    const txt2 = await inner(p, '[data-watch-open="f1tv"]');
    await ctx.close();
    assert(btn, 'nella diretta manca il tasto Diretta');
    assert(order.join() === 'skygo,f1tv,now' && inst.join() === 'skygo', 'prima l\'app che c\'è sul telefono: ' + order.join() + ' / installate ' + inst.join());
    assert(/Sky Go/.test(txt) && /NOW/.test(txt) && /non può mostrare quel video/.test(txt), 'la scheda deve dire che il video non sta in Sector 4: ' + txt);
    const op = calls.find(c => c[0] === 'open');
    assert(calls.some(c => c[0] === 'apps' && c[1].join() === 'com.formulaone.production,it.sky.anywhere'), 'chiede solo F1 TV e Sky Go: ' + JSON.stringify(calls));
    assert(op && op[1].pkg === 'com.formulaone.production' && op[1].url === 'https://f1tv.formula1.com' && op[1].adjacent === true, 'F1 TV va aperta accanto: ' + JSON.stringify(op));
    assert(/altra metà/.test(msg), 'dopo l\'apertura: ' + msg);
    assert(last === '"f1tv"' && closed, 'ultima scelta non ricordata o scheda non chiusa: ' + last);
    assert(order2[0] === 'f1tv' && /ULTIMA SCELTA/.test(txt2), 'l\'ultima scelta va in cima: ' + order2.join() + ' / ' + txt2);
    assert(!errs.length, errs.join(' | '));
  },
  async 'Onboard coi dati nella pagina Race (DEMO): contagiri di adesso, pilota scelto, scritto che sono dati e non video'(b) {
    const { ctx, p, errs } = await open(b, { seed: { pro: true } }); await login(p);
    await startDemo(p);
    await p.evaluate(() => window.__btLive.advance(200)); await w(p, 300);
    const views = await attrs(p, '[data-live-view]', 'data-live-view');
    await tapSel(p, '[data-live-view="onboard"]'); await w(p, 500);
    const st = await p.evaluate(() => window.__btLive.state());
    const first = await attr(p, '[data-ob-card]', 'data-ob-card');
    const dial = await has(p, '[data-live-onboard] [data-contagiri]');
    const now = await inner(p, '[data-ob-now]');
    const note = await inner(p, '[data-ob-note]');
    const pick = st.cars[3].id;
    await tapSel(p, `[data-ob-pick="${pick}"]`); await w(p, 400);
    const picked = await attr(p, '[data-ob-card]', 'data-ob-card');
    const pressed = await attr(p, `[data-ob-pick="${pick}"]`, 'aria-pressed');
    const wide = await p.evaluate(() => document.documentElement.scrollWidth);
    await tapSel(p, '[data-live-view="map"]'); await w(p, 300);
    const map = await has(p, '[data-live-card-map]');
    await ctx.close();
    assert(views.join() === 'map,box,onboard', 'viste della gara: ' + views.join());
    assert(first === st.cars.find(c => !c.dnf).id, 'di serie il primo in gara: ' + first);
    assert(dial && /km\/h/.test(now) && /marcia/.test(now), 'nella prova DEMO il contagiri di adesso: ' + now);
    assert(/non il video/.test(note) && /F1 TV/.test(note), 'scritto che sono dati: ' + note);
    assert(picked === pick && pressed === 'true', 'pilota scelto non mostrato: ' + picked);
    assert(wide <= 390 && map, 'pagina più larga del telefono o mappa non tornata: ' + wide);
    assert(!errs.length, errs.join(' | '));
  },
  async 'Onboard coi dati: con OpenF1 (giro per giro) niente "adesso"; senza Premium chiede Premium come la telemetria'(b) {
    const a = await open(b, { seed: { addDocs: BAKU_LIVE, pro: true }, routes }); await login(a.p);
    await goTab(a.p, 'RACE'); const ok = await waitLive(a.p); await w(a.p, 400);
    await a.p.evaluate(() => window.__btLive.jumpTo(3000)); await w(a.p, 500);
    await tapSel(a.p, '[data-live-view="onboard"]'); await w(a.p, 600);
    const card = await has(a.p, '[data-ob-card]');
    const empty = await attr(a.p, '[data-ob-now]', 'data-ob-now');
    const dial = await has(a.p, '[data-live-onboard] [data-contagiri]');
    const note = await inner(a.p, '[data-ob-note]');
    await a.ctx.close();
    const f = await open(b, { seed: { addDocs: BAKU_LIVE }, routes }); await login(f.p);
    await goTab(f.p, 'RACE'); await waitLive(f.p); await w(f.p, 400);
    await tapSel(f.p, '[data-live-view="onboard"]'); await w(f.p, 500);
    const gate = await has(f.p, '[data-pro-gate]');
    const shown = await has(f.p, '[data-live-onboard]');
    await f.ctx.close();
    assert(ok, 'la sessione rivista non è partita');
    assert(card && empty === 'empty' && !dial, 'con OpenF1 non c\'è la telemetria di adesso: niente contagiri finto');
    assert(/fine giro/.test(note), 'va detto che la telemetria arriva a fine giro: ' + note);
    assert(gate && !shown, 'senza Premium l\'onboard coi dati deve chiedere Premium');
    assert(!a.errs.length && !f.errs.length, [...a.errs, ...f.errs].join(' | '));
  },
  async 'Second Screen: Onboard 1 tra le grafiche, Onboard in mezzo al posto della mappa, piloti scelti, Diretta accanto'(b) {
    const { ctx, p, errs } = await open(b, { capacitor: WATCH, seed: { pro: true } }); await login(p);
    await startDemo(p);
    await p.evaluate(() => window.__btLive.advance(200)); await w(p, 300);
    await tapSel(p, '[data-second-screen-open]'); await w(p, 900);
    await tapSel(p, '[aria-label="Modifica grafiche"]'); await w(p, 300);
    const chips = await attrs(p, '[data-ss-chip]', 'data-ss-chip');
    await tapSel(p, '[data-ss-chip="gomme"]'); await w(p, 200);
    await tapSel(p, '[data-ss-chip="onboard1"]'); await w(p, 300);
    await tapSel(p, '[aria-label="Modifica grafiche"]'); await w(p, 300);
    const st = await p.evaluate(() => window.__btLive.state());
    const run1 = st.cars.filter(c => !c.dnf);
    const w1 = await attr(p, '[data-ss-widget="onboard1"]', 'data-ss-ob-driver');
    const wTitle = await inner(p, '[data-ss-widget="onboard1"] [data-ss-title]');
    await tapSel(p, '[data-ss-widget="onboard1"] [aria-label="Pilota successivo"]'); await w(p, 300);
    const w1b = await attr(p, '[data-ss-widget="onboard1"]', 'data-ss-ob-driver');
    await tapSel(p, '[data-ss-center-view="onboard"]'); await w(p, 400);
    const mid = await attr(p, '[data-ss-center-ob]', 'data-ss-center-ob');
    const midDial = await has(p, '[data-ss-center-ob] [data-contagiri]');
    const map = await has(p, '[data-ss-map] svg[data-live-map], [data-ss-map] [data-live-map]');
    await tapSel(p, '[data-ss-center-pick]'); await w(p, 300);
    const pick = run1[5].id;
    await tapSel(p, `[data-ss-picker="ob:center"] [data-pick-driver="${pick}"]`); await w(p, 300);
    const mid2 = await attr(p, '[data-ss-center-ob]', 'data-ss-center-ob');
    await tapSel(p, '[data-ss-watch]'); await w(p, 400);
    const inStage = await p.evaluate(() => !!document.querySelector('[data-ss-stage] [data-watch-panel]'));
    await tapSel(p, '[data-watch-panel] [aria-label="Chiudi"]'); await w(p, 300);
    await tapSel(p, '[data-ss-center-view="map"]'); await w(p, 300);
    const back = !(await has(p, '[data-ss-center-ob]'));
    await ctx.close();
    assert(['onboard1', 'onboard2', 'onboard3', 'onboard4'].every(k => chips.includes(k)), 'grafiche Onboard 1-4 tra le scelte: ' + chips.join(','));
    assert(w1 === run1[0].id && /ONBOARD 1 · DATI/.test(wTitle), 'Onboard 1 di serie sul primo, con DATI nel titolo: ' + w1 + ' / ' + wTitle);
    assert(w1b === st.cars[st.cars.findIndex(c => c.id === w1) + 1].id, 'la freccia passa al pilota dopo: ' + w1b);
    assert(mid === run1[0].id && midDial && !map, 'in mezzo l\'onboard col contagiri al posto della mappa: ' + mid);
    assert(mid2 === pick, 'pilota scelto in mezzo: ' + mid2);
    assert(inStage && back, 'Diretta accanto dentro il Second Screen, poi di nuovo la mappa');
    assert(!errs.length, errs.join(' | '));
  },
  async 'nel sito (niente plugin): Diretta accanto apre il sito in una scheda nuova'(b) {
    const { ctx, p, errs } = await open(b, { seed: { pro: true } }); await login(p);
    await startDemo(p);
    await tapSel(p, '[data-watch-open-btn]'); await w(p, 400);
    const order = await attrs(p, '[data-watch-open]', 'data-watch-open');
    await tapSel(p, '[data-watch-open="now"]'); await w(p, 400);
    const opened = await p.evaluate(() => window.__opened);
    const msg = await inner(p, '[data-watch-msg]');
    await ctx.close();
    assert(order.join() === 'f1tv,skygo,now', 'senza plugin l\'ordine di serie: ' + order.join());
    assert(opened.includes('https://www.nowtv.it'), 'il sito di NOW non si è aperto: ' + opened.join());
    assert(/scheda nuova/.test(msg), 'messaggio dopo l\'apertura: ' + msg);
    assert(!errs.length, errs.join(' | '));
  },
});
