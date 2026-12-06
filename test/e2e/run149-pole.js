// 5/12 (Edoardo, design "Sector 4: Pole position"): finita la qualifica, la pagina Pole position con l'intro (cronometro,
// settori, POLE) appena si entra nell'app (una volta per qualifica) e toccando la notifica "Pole position" (sempre);
// griglia nell'ordine della qualifica e, con starting_grid, con le penalità: le due con la stessa divisione in tre parti.
// Dati veri della qualifica del Qatar 2026 (test/fixtures/openf1-qatar-quali.json).
// Uso: node test/build-test.js && node test/e2e/run149-pole.js [filtro]
const { open, w, tapSel, goTab, login, assert, run } = require('./helpers');
const FX = require('../fixtures/openf1-qatar-quali.json');

const QNOW = '2026-11-28T18:30:00Z';   // dopo la qualifica del Qatar, prima della gara
const CORS = { 'Access-Control-Allow-Origin': '*' };
const QA_LIVE = { 'shared/bt-races': { __arr: [{ id: 'r22', name: 'GP del Qatar', circuit: 'Lusail', country: 'Qatar', round: 22, date: '2026-11-29T16:00:00', status: 'LIVE', totalLaps: 57, circuitId: 'qa-2004' }] } };
const routes = grid => ({ 'https://api.openf1.org/v1/**': async r => {
  const u = new URL(r.request().url()), path = u.pathname.replace(/^\/v1\//, '');
  const json = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
  if (path === 'sessions') return json(200, [FX.session]);
  if (path === 'starting_grid') return grid ? json(200, grid) : json(404, { detail: 'No results found.' });
  const list = FX[path];
  return Array.isArray(list) && list.length ? json(200, list) : json(404, { detail: 'No results found.' });
} });
// Notifiche finte del telefono: il tocco sulla notifica si fa chiamando l'ascoltatore registrato dall'app.
const CAP = () => {
  window.__lnL = [];
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { LocalNotifications: {
    checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }),
    cancel: async () => {}, schedule: async () => {}, createChannel: async () => {},
    addListener: (ev, fn) => { window.__lnL.push([ev, fn]); return Promise.resolve({ remove: () => {} }); },
  } } };
};
const tapNotif = (p, id) => p.evaluate(n => window.__lnL.filter(x => x[0] === 'localNotificationActionPerformed').forEach(x => x[1]({ actionId: 'tap', notification: { id: n } })), id);
const waitSel = (p, sel, ms = 15000) => p.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
const read = p => p.evaluate(() => {
  const g = document.querySelector('[data-pole-grid]');
  return {
    driver: (document.querySelector('[data-pole-driver]') || {}).getAttribute ? document.querySelector('[data-pole-driver]').getAttribute('data-pole-driver') : null,
    lap: (document.querySelector('[data-pole-lap]') || { innerText: '' }).innerText,
    sectors: document.querySelector('[data-pole-sectors]') ? document.querySelector('[data-pole-sectors]').getAttribute('data-pole-sectors') : null,
    gap: (document.querySelector('[data-pole] .gap') || { innerText: '' }).innerText,
    kind: g ? g.getAttribute('data-pole-grid') : null,
    cuts: [...document.querySelectorAll('[data-pole-cut]')].map(c => c.innerText),
    slots: [...document.querySelectorAll('[data-pole-slot]')].map(s => [s.getAttribute('data-pole-slot'), +s.getAttribute('data-pole-pos'), s.getAttribute('data-pole-delta'), +s.getAttribute('data-pole-stage')]),
    note: (document.querySelector('[data-pole-note]') || { innerText: '' }).innerText,
  };
});

run({
  async 'si entra dopo la qualifica: si apre la Pole position con l\'intro, poi Russell, settori veri e griglia in tre parti; la seconda volta no'(b) {
    const { ctx, p, errs } = await open(b, { now: QNOW, seed: { addDocs: QA_LIVE, pro: true }, routes: routes(null) }); await login(p);
    const intro = await waitSel(p, '[data-pole-intro]');
    const clock0 = await p.evaluate(() => (document.querySelector('[data-pole-clock]') || {}).textContent);
    await p.waitForFunction(() => !document.querySelector('[data-pole-intro]'), null, { timeout: 9000 }).catch(() => {});
    await w(p, 400);
    const r = await read(p);
    await tapSel(p, '[data-pole] [aria-label="Indietro"]'); await w(p, 500);
    const closed = await p.evaluate(() => !document.querySelector('[data-pole]'));
    await p.reload(); await w(p, 4000);
    const again = await p.evaluate(() => !!document.querySelector('[data-pole]'));
    // 6/12 (Edoardo): in RACE la Pole non è un bottone ma la sezione al posto della vecchia griglia di partenza;
    // niente "Mappa della stagione" né "Riguarda una gara" durante il weekend di gara.
    await goTab(p, 'RACE'); await waitSel(p, '[data-pole-section]');
    const inRace = await p.evaluate(() => ({ section: !!document.querySelector('[data-pole-section] [data-pole-driver="RUS"]'), slots: document.querySelectorAll('[data-pole-section] [data-pole-slot]').length,
      oldGrid: !!document.querySelector('[data-start-grid]'), button: !!document.querySelector('[data-pole-open]'), map: !!document.querySelector('[data-season-map-open]'), archive: !!document.querySelector('[data-race-archive]') }));
    await tapSel(p, '[data-pole-section] [data-pole-replay]'); await w(p, 600);
    const fromRace = await p.evaluate(() => ({ page: !!document.querySelector('[data-pole]'), intro: !!document.querySelector('[data-pole-intro]') }));
    await ctx.close();
    assert(intro && /^0:/.test(clock0 || ''), 'intro all\'ingresso: ' + intro + ' ' + clock0);
    assert(r.driver === 'RUS' && r.lap === '1:21.695', 'pole di Russell: ' + JSON.stringify({ d: r.driver, l: r.lap }));
    assert(r.sectors === '-v-', 'settori: viola solo il secondo (S1 e S3 più veloci di Antonelli): ' + r.sectors);
    assert(/0\.128 s/.test(r.gap) && /davanti ad Antonelli/.test(r.gap), 'distacco del secondo: ' + r.gap);
    assert(r.kind === 'qualifica' && JSON.stringify(r.cuts) === JSON.stringify(['FUORI IN Q2', 'FUORI IN Q1']), 'griglia della qualifica in tre parti: ' + JSON.stringify(r.cuts));
    assert(r.slots.length === 22 && r.slots[0][0] === 'RUS' && r.slots.filter(s => s[3] === 2).length === 6 && r.slots.filter(s => s[3] === 1).length === 6, 'posti: ' + JSON.stringify(r.slots.slice(0, 3)));
    assert(/arriva quando la pubblica la FIA/.test(r.note), 'nota: ' + r.note);
    assert(closed && !again, 'la seconda volta (qualifica già vista) non si riapre da sola: ' + again);
    assert(inRace.section && inRace.slots === 22 && !inRace.oldGrid && !inRace.button, 'in RACE la sezione Pole al posto della griglia: ' + JSON.stringify(inRace));
    assert(!inRace.map && !inRace.archive, 'nel weekend di gara niente Mappa della stagione e Riguarda una gara: ' + JSON.stringify(inRace));
    assert(fromRace.page && fromRace.intro, 'dalla sezione si rivede l\'intro a tutto schermo: ' + JSON.stringify(fromRace));
    assert(!errs.length, errs.join(' | '));
  },

  async 'con la griglia ufficiale: penalità con ▲▼ e la stessa divisione (zona Q2 dall\'11°, zona Q1 dal 17°)'(b) {
    const num = c => FX.drivers.find(d => d.name_acronym === c).driver_number;
    // Verstappen (6°) parte 11° per 5 posti di penalità; dal 7° all'11° salgono di un posto.
    const order = FX.session_result.map(x => x.driver_number), ver = num('VER');
    const grid = order.map((n, i) => ({ driver_number: n, position: n === ver ? 11 : i + 1 > 6 && i + 1 <= 11 ? i : i + 1 }));
    const { ctx, p, errs } = await open(b, { now: QNOW, seed: { addDocs: QA_LIVE, pro: true }, routes: routes(grid) }); await login(p);
    await waitSel(p, '[data-pole]');
    await tapSel(p, '[data-pole-skip]'); await w(p, 600);
    await p.waitForFunction(() => document.querySelector('[data-pole-grid="penalita"]'), null, { timeout: 8000 }).catch(() => {});
    const pen = await read(p);
    await tapSel(p, '[data-pole-view="quali"]'); await w(p, 300);
    const q = await read(p);
    await ctx.close();
    const v = pen.slots.find(s => s[0] === 'VER');
    assert(pen.kind === 'penalita' && v && v[1] === 11 && v[2] === '-5', 'Verstappen 11° (▼5): ' + JSON.stringify(v));
    assert(JSON.stringify(pen.cuts) === JSON.stringify(['ZONA Q2 · DAL 11°', 'ZONA Q1 · DAL 17°']), 'stessa divisione: ' + JSON.stringify(pen.cuts));
    assert(/penalità/.test(pen.note), 'nota della griglia ufficiale: ' + pen.note);
    assert(q.kind === 'qualifica' && q.slots.find(s => s[0] === 'VER')[1] === 6, 'ordine della qualifica: Verstappen 6°');
    assert(!errs.length, errs.join(' | '));
  },

  async 'notifica "Pole position" toccata: la pagina si apre con l\'intro anche se già vista'(b) {
    const { ctx, p, errs } = await open(b, { now: QNOW, capacitor: CAP, init: () => { try { localStorage.setItem('bt_bt-pole-seen', JSON.stringify(99922)); } catch (e) {} }, seed: { addDocs: QA_LIVE, pro: true }, routes: routes(null) });
    await login(p); await w(p, 3500);
    const before = await p.evaluate(() => !!document.querySelector('[data-pole]'));
    await tapNotif(p, 140);
    const opened = await waitSel(p, '[data-pole-intro]', 5000);
    await ctx.close();
    assert(!before, 'già vista: non si apre da sola');
    assert(opened, 'dalla notifica si apre con l\'intro');
    assert(!errs.length, errs.join(' | '));
  },
});
