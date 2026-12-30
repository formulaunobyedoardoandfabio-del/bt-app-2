// 30/12 (Edoardo): "Classifica B&T" (Delta Points) nello slot del Fanta Oscar della pagina FANTA, coi risultati veri
// (le risposte salvate di Jolpica, come run153). Oscar per 2 settimane dalla fine della stagione, poi 2 settimane di
// Classifica B&T, poi niente; in piena stagione la Classifica B&T.
// Uso: node test/build-test.js && node test/e2e/run173-classifica-bt.js [filtro]
const { open, w, tapSel, goTab, login, assert, run } = require('./helpers');

const json = (status, body) => r => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
const shift = j => { const c = JSON.parse(JSON.stringify(j)); c.MRData.RaceTable.Races = c.MRData.RaceTable.Races.filter(r => +r.round <= 5).map(r => ({ ...r, round: String(+r.round + 15) })); return c; };
const FX = {
  '/2026/driverstandings.json': require('../fixtures/jolpica-piloti.json'),
  '/2026/constructorstandings.json': require('../fixtures/jolpica-costruttori.json'),
  '/2026/results.json': shift(require('../fixtures/jolpica-2026-results.json')),
  '/2026/qualifying.json': shift(require('../fixtures/jolpica-2026-qualifying.json')),
  '/2026/sprint.json': shift(require('../fixtures/jolpica-2026-sprint.json')),
};
const routes = { 'https://api.jolpi.ca/**': r => { const p = new URL(r.request().url()).pathname.replace('/ergast/f1', ''); return FX[p] ? json(200, FX[p])(r) : json(404, {})(r); } };
const END = Date.parse('2026-12-07T10:00:00Z'), DAY = 864e5;   // il giorno dopo l'ultima gara
const LEAGUE = { 'fanta/lega-BT-M7AS': { name: 'Lega B&T', owner: 'uowner', created: 1, members: {
  uowner: { name: 'MarcoBox', team: 'Box Box', color: '#2E9E8F', log: [{ t: Date.parse('2026-09-01T10:00:00Z'), d: ['norris', 'leclerc', 'hamilton', 'sainz', 'gasly'], c: ['ferrari', 'alpine'], b: 'leclerc' }] },
} } };
// Il campione del mondo a tutto schermo si apre da solo una volta a stagione finita: qui già visto.
const SEEN = "try { localStorage.setItem('bt_bt-fs-champ-2026', 'true'); } catch (e) {}";
const has = (p, s) => p.evaluate(x => !!document.querySelector(x), s);
const values = p => p.evaluate(() => [...document.querySelectorAll('[data-dp-row]')].map(e => Number(e.getAttribute('data-dp-value'))));
async function fanta(b, now) {
  const o = await open(b, { now: new Date(now).toISOString(), routes, seed: { addDocs: LEAGUE }, init: SEEN }); await login(o.p); await w(o.p, 1200);
  await goTab(o.p, 'FANTA'); await w(o.p, 2500);
  if (await has(o.p, '[data-final-league]')) { await tapSel(o.p, '[data-fanta-tab="leghe"]'); await w(o.p, 400); }   // 30/12: classifica finale nella scheda Leghe
  return o;
}

run({
  async 'due settimane di Fanta Oscar: c\'è l\'Oscar e non la Classifica B&T'(b) {
    const { ctx, p, errs } = await fanta(b, END + 3 * DAY);
    const oscar = await has(p, '[data-oscar-entry]'), dp = await has(p, '[data-delta-points]');
    await ctx.close();
    assert(oscar && !dp, 'oscar ' + oscar + ', classifica ' + dp);
    assert(!errs.length, errs.join(' | '));
  },
  async 'le due settimane dopo: Classifica B&T al posto dell\'Oscar, ordinata, con filtri, riquadro e spiegazione'(b) {
    const { ctx, p, errs } = await fanta(b, END + 20 * DAY);
    const oscar = await has(p, '[data-oscar-entry]'), inFin = await has(p, '[data-fanta-panel="leghe"] [data-final-league] [data-delta-points]');
    const v0 = await values(p);
    const first = await p.evaluate(() => { const e = document.querySelector('[data-dp-row] .dp-v'); return e ? e.textContent : ''; });
    const last = await p.evaluate(() => { const l = [...document.querySelectorAll('[data-dp-row] .dp-v')]; return l.length ? l[l.length - 1].textContent : ''; });
    await p.hover('[data-dp-row]'); await w(p, 200);
    const tip = await p.evaluate(() => { const e = document.querySelector('[data-dp-tip]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    await tapSel(p, '[data-dp-dnf]'); await w(p, 300);
    const v1 = await values(p);
    await tapSel(p, '[data-dp-tier="backmarker"]'); await w(p, 300);
    const v2 = await values(p);
    await tapSel(p, '[data-dp-info] summary'); await w(p, 200);
    const info = await p.evaluate(() => { const e = document.querySelector('[data-dp-info]'); return e.open ? e.innerText : ''; });
    await ctx.close();
    assert(!oscar && inFin, 'Oscar spento e Classifica B&T nella card della classifica finale: ' + oscar + ' ' + inFin);
    assert(v0.length >= 10 && v0.every((x, i) => i === 0 || v0[i - 1] >= x), 'dal più alto al più basso: ' + v0.join(','));
    assert(v0.some(x => x > 0) && v0.some(x => x < 0), 'ci sono positivi e negativi: ' + v0.join(','));
    assert(/^\+\d+$/.test(first) && /^-\d+$/.test(last), 'segno esplicito: ' + first + ' ' + last);
    assert(/Griglia media P/.test(tip) && /arrivo medio/.test(tip) && /ritir/.test(tip) && /domenica|sabato|posizioni/.test(tip), 'riquadro: ' + tip);
    assert(v1.join() !== v0.join(), 'togliendo i ritiri il grafico cambia');
    assert(v2.length > 0 && v2.length < v1.length, 'filtro Backmarker: ' + v2.length + ' su ' + v1.length);
    assert(/non è lineare/.test(info), 'spiegazione apribile: ' + info.slice(0, 120));
    assert(!errs.length, errs.join(' | '));
  },
  async 'dopo quattro settimane niente nello slot: né Oscar né Classifica B&T'(b) {
    const { ctx, p, errs } = await fanta(b, END + 30 * DAY);
    const oscar = await has(p, '[data-oscar-entry]'), dp = await has(p, '[data-delta-points]');
    await ctx.close();
    assert(!oscar && !dp, 'oscar ' + oscar + ', classifica ' + dp);
    assert(!errs.length, errs.join(' | '));
  },
  async 'in piena stagione: Classifica B&T in cima alla pagina FANTA, senza Oscar'(b) {
    const { ctx, p, errs } = await fanta(b, Date.parse('2026-10-20T10:00:00Z'));
    const dp = await has(p, '[data-delta-points]'), fin = await has(p, '[data-final-league]'), oscar = await has(p, '[data-oscar-entry]');
    await ctx.close();
    assert(dp && !fin && !oscar, 'classifica ' + dp + ', card finale ' + fin + ', oscar ' + oscar);
    assert(!errs.length, errs.join(' | '));
  },
});
