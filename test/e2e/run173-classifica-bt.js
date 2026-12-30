// 30/12 (Edoardo): "Classifica B&T" (Delta Points) in RACE → Mondiale, terza scelta accanto a Piloti e Costruttori,
// solo a stagione finita; nel Fanta non c'è più. Risultati veri: le risposte salvate di Jolpica (come run153).
// Il Fanta Oscar resta nella scheda Leghe per 2 settimane dalla fine della stagione.
// Uso: node test/build-test.js && node test/e2e/run173-classifica-bt.js [filtro]
const { open, w, tapSel, tapText, goTab, login, assert, run } = require('./helpers');

const json = (status, body) => r => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
const shift = j => { const c = JSON.parse(JSON.stringify(j)); c.MRData.RaceTable.Races = c.MRData.RaceTable.Races.filter(r => +r.round <= 5).map(r => ({ ...r, round: String(+r.round + 15) })); return c; };
const FX = {
  '/2026/driverstandings.json': require('../fixtures/jolpica-piloti.json'),
  '/2026/constructorstandings.json': require('../fixtures/jolpica-costruttori.json'),
  '/2026/results.json': shift(require('../fixtures/jolpica-2026-results.json')),
  '/2026/qualifying.json': shift(require('../fixtures/jolpica-2026-qualifying.json')),
  '/2026/sprint.json': shift(require('../fixtures/jolpica-2026-sprint.json')),
};
// 30/12: dati giro per giro (/api/race-stats): gare dispari = Australia 2025 (bagnata), pari = Cina 2025 (asciutta).
const RS = require('../../src/logic/race-stats');
const { driverIdOf } = require('../../src/services/compat');
const rsOf = fx => RS.raceStats({ results: fx.results, laps: fx.laps, pits: fx.pits, of1: fx.of1 }, d => driverIdOf([d.givenName, d.familyName].join(' ')) || null);
const RS_AUS = rsOf(require('../fixtures/race-stats/2025-01-australia.json')), RS_CHN = rsOf(require('../fixtures/race-stats/2025-02-cina.json'));
const routes = { 'https://bt-app-2.vercel.app/api/race-stats**': r => { const round = +new URL(r.request().url()).searchParams.get('round'); return json(200, { ok: true, complete: true, round, stats: round % 2 ? RS_AUS : RS_CHN })(r); },
  'https://api.jolpi.ca/**': r => { const p = new URL(r.request().url()).pathname.replace('/ergast/f1', ''); return FX[p] ? json(200, FX[p])(r) : json(404, {})(r); } };
const END = Date.parse('2026-12-07T10:00:00Z'), DAY = 864e5;   // il giorno dopo l'ultima gara
const LEAGUE = { 'fanta/lega-BT-M7AS': { name: 'Lega B&T', owner: 'uowner', created: 1, members: {
  uowner: { name: 'MarcoBox', team: 'Box Box', color: '#2E9E8F', log: [{ t: Date.parse('2026-09-01T10:00:00Z'), d: ['norris', 'leclerc', 'hamilton', 'sainz', 'gasly'], c: ['ferrari', 'alpine'], b: 'leclerc' }] },
} } };
// Il campione del mondo a tutto schermo si apre da solo una volta a stagione finita: qui già visto.
const SEEN = "try { localStorage.setItem('bt_bt-fs-champ-2026', 'true'); } catch (e) {}";
const has = (p, s) => p.evaluate(x => !!document.querySelector(x), s);
const values = p => p.evaluate(() => [...document.querySelectorAll('[data-dp-row]')].map(e => Number(e.getAttribute('data-dp-value'))));
async function openAt(b, now) {
  const o = await open(b, { now: new Date(now).toISOString(), routes, seed: { addDocs: LEAGUE }, init: SEEN }); await login(o.p); await w(o.p, 1200);
  return o;
}
// 30/12: a stagione finita la barra Mondiale/Meteo non c'è più (resta solo il Mondiale).
async function mondiale(p) { await goTab(p, 'RACE'); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Mondiale'); if (b) b.click(); }); await w(p, 2500); }

run({
  async 'stagione finita: in RACE → Mondiale c\'è la terza scelta B&T, ordinata, con filtri, riquadro e spiegazione'(b) {
    const { ctx, p, errs } = await openAt(b, END + 20 * DAY);
    await mondiale(p);
    const picks = await p.evaluate(() => [...document.querySelectorAll('[data-champ-pick]')].map(e => e.getAttribute('data-champ-pick')));
    const ui = await p.evaluate(() => ({ meteo: [...document.querySelectorAll('button')].some(x => x.textContent.trim() === 'Meteo'), band: document.querySelectorAll('[data-champ-band]').length, fig: document.querySelectorAll('[data-champ-figure]').length, ring: document.querySelectorAll('[data-podium] [data-img]').length, arrows: document.querySelectorAll('[data-champ-podium] [data-trend], [data-champ-row] [data-trend]').length }));
    const logo = await p.evaluate(() => { const i = document.querySelector('[data-champ-pick="bt"] img[data-bt-logo]'), r = i && i.getBoundingClientRect(); return i ? { h: Math.round(r.height), ok: i.complete && i.naturalWidth > 0, lab: i.parentElement.getAttribute('aria-label') } : null; });
    await tapSel(p, '[data-champ-pick="bt"]'); await w(p, 600);
    const table = await has(p, '[data-champ-row]');
    const short = await values(p), gapRow = await has(p, '.dp-gap');
    await tapSel(p, '[data-dp-full]'); await w(p, 300);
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
    const extra = await p.evaluate(() => ({ over: document.querySelectorAll('[data-dp-over-row]').length, last: document.querySelectorAll('[data-dp-last-row]').length, rain: document.querySelectorAll('[data-dp-rain-row]').length, tyre: document.querySelectorAll('[data-dp-tyre-row]').length, progress: !!document.querySelector('[data-dp-rs-progress]'), giants: document.querySelectorAll('[data-dp-giant-row]').length, under: document.querySelectorAll('[data-dp-under-row]').length, quali: document.querySelectorAll('[data-dp-quali-row]').length, cons: document.querySelectorAll('[data-dp-cons-row]').length, pairs: document.querySelectorAll('[data-dp-sand-row]').length }));
    const more = await p.evaluate(() => { const b = document.querySelector('[data-dp-more="cons"]'); if (!b) return null; b.click(); return true; }); await w(p, 300);
    const full = await p.evaluate(() => ({ n: document.querySelectorAll('[data-dp-cons-row]').length, exp: document.querySelector('[data-dp-more="cons"]')?.getAttribute('aria-expanded'), trunc: [...document.querySelectorAll('[data-dp-row] .dp-n')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }));
    await tapSel(p, '[data-champ-pick="piloti"]'); await w(p, 400);
    const back = await has(p, '[data-champ-row]') && !(await has(p, '[data-delta-points]'));
    await ctx.close();
    assert(picks.join() === 'piloti,costruttori,bt', 'scelte: ' + picks.join());
    assert(!ui.meteo && ui.band > 5 && ui.fig === 3 && ui.ring === 0 && ui.arrows === 0, 'stagione finita: niente barra Meteo; podio senza cerchio; righe con la fascia della scuderia: ' + JSON.stringify(ui));
    assert(extra.over === 3 && extra.last === 3 && extra.rain === 3 && extra.tyre === 3 && !extra.progress, 'schede giro per giro: ' + JSON.stringify(extra));
    assert(extra.giants === 3 && extra.under === 3 && extra.quali === 3 && extra.cons === 3 && extra.pairs === 3 && more && full.n > 3 && full.exp === 'true', 'schede: primi 3, poi Vedi tutti apre la lista intera: ' + JSON.stringify({ extra, full }));
    assert(full.trunc.length === 0, 'nomi non tagliati nella Classifica B&T: ' + full.trunc.join());
    assert(extra.cons > 0 && extra.pairs > 0, 'costanza e coppie perfette ci sono: ' + JSON.stringify(extra));
    assert(logo && logo.ok && logo.h >= 14 && logo.h <= 24 && logo.lab === 'Classifica B&T', 'logo B&T piccolo ma visibile al posto della scritta: ' + JSON.stringify(logo));
    assert(!table, 'con B&T la tabella del mondiale non c\'è');
    assert(short.length === 6 && gapRow && short[0] === v0[0] && short[5] === v0[v0.length - 1], 'all\'inizio primi 3 e ultimi 3: ' + short.join(','));
    assert(v0.length >= 10 && v0.every((x, i) => i === 0 || v0[i - 1] >= x), 'dal più alto al più basso: ' + v0.join(','));
    assert(v0.some(x => x > 0) && v0.some(x => x < 0), 'ci sono positivi e negativi: ' + v0.join(','));
    assert(/^\+\d+$/.test(first) && /^-\d+$/.test(last), 'segno esplicito: ' + first + ' ' + last);
    assert(/Griglia media P/.test(tip) && /arrivo medio/.test(tip) && /ritir/.test(tip) && /domenica|sabato|posizioni/.test(tip), 'riquadro: ' + tip);
    assert(v1.join() !== v0.join(), 'togliendo i ritiri il grafico cambia');
    assert(v2.length > 0 && v2.length < v1.length, 'filtro Backmarker: ' + v2.length + ' su ' + v1.length);
    assert(/non è lineare/.test(info), 'spiegazione apribile: ' + info.slice(0, 120));
    assert(back, 'tornando su Piloti c\'è di nuovo la classifica vera');
    assert(!errs.length, errs.join(' | '));
  },
  async 'in piena stagione: solo Piloti e Costruttori, e nel Fanta niente Classifica B&T'(b) {
    const { ctx, p, errs } = await openAt(b, Date.parse('2026-10-20T10:00:00Z'));
    await mondiale(p);
    const picks = await p.evaluate(() => [...document.querySelectorAll('[data-champ-pick]')].map(e => e.getAttribute('data-champ-pick')));
    await goTab(p, 'FANTA'); await w(p, 2000);
    const dp = await has(p, '[data-delta-points]');
    await ctx.close();
    assert(picks.join() === 'piloti,costruttori', 'scelte: ' + picks.join());
    assert(!dp, 'nel Fanta la Classifica B&T non c\'è più');
    assert(!errs.length, errs.join(' | '));
  },
  async 'Fanta Oscar: due settimane nella scheda Leghe, poi sparisce; la Classifica B&T non va nel Fanta'(b) {
    const a = await openAt(b, END + 3 * DAY);
    await goTab(a.p, 'FANTA'); await w(a.p, 2500); await tapSel(a.p, '[data-fanta-tab="leghe"]'); await w(a.p, 400);
    const oscar = await has(a.p, '[data-fanta-panel="leghe"] [data-oscar-entry]'), dpA = await has(a.p, '[data-delta-points]');
    await a.ctx.close();
    const c = await openAt(b, END + 20 * DAY);
    await goTab(c.p, 'FANTA'); await w(c.p, 2500); await tapSel(c.p, '[data-fanta-tab="leghe"]'); await w(c.p, 400);
    const oscar2 = await has(c.p, '[data-oscar-entry]'), dpC = await has(c.p, '[data-delta-points]');
    await c.ctx.close();
    assert(oscar && !dpA, 'nelle 2 settimane: oscar ' + oscar + ', classifica ' + dpA);
    assert(!oscar2 && !dpC, 'dopo: oscar ' + oscar2 + ', classifica ' + dpC);
    assert(!a.errs.length && !c.errs.length, a.errs.concat(c.errs).join(' | '));
  },
});
