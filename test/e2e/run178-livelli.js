// 2/1/2027 (Edoardo): parole difficili segnate anche in Race, Second Screen e pronostici, con la mini spiegazione; tre
// livelli (Primo giro, Pilota, Ingegnere) che cambiano da soli o a mano; Allenamento nel Garage al proprio livello.
// Uso: node test/build-test.js && node test/e2e/run178-livelli.js
const { open, w, tapSel, tapText, goTab, login, openAdmin, assert, run } = require('./helpers');
const user = (fan, lvl) => ({ 'users/a@b.it': { name: 'Tester', nick: 'Tester', email: 'a@b.it', about: { birth: null, follow: 2, fan }, ...(lvl ? { app2: { lvl } } : {}) } });
const seed = (fan, lvl) => ({ pro: true, addDocs: user(fan, lvl) });
const backHome = async p => { await tapSel(p, '[aria-label="Indietro"]'); await w(p); await tapSel(p, '[aria-label="Indietro"]'); await w(p); };
async function demo(p) { await openAdmin(p, 'GARA LIVE'); await tapText(p, 'AVVIA GARA', { exact: true }); await w(p, 300); await backHome(p); await goTab(p, 'RACE'); await w(p, 400); await p.evaluate(() => window.__btLive.advance(200)); await w(p, 400); }
const has = (p, s) => p.evaluate(x => !!document.querySelector(x), s);
const txt = (p, s) => p.evaluate(x => { const e = document.querySelector(x); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
const marks = (p, s) => p.evaluate(x => ({ all: document.querySelectorAll(x + ' [data-term]').length, mark: document.querySelectorAll(x + ' [data-term-mark]').length }), s);
const WEEK = 7 * 864e5, NOW = Date.parse('2026-10-07T10:00:00Z'), wk = n => String(Math.floor((Math.floor(n / 864e5) + 3) / 7));

run({
  async 'Race, Primo giro: la gara a parole, tocco su una parola, Guardalo adesso, parole segnate una volta'(b) {
    const { ctx, p, errs } = await open(b, { seed: seed('nuovo') }); await login(p); await demo(p);
    const plain = await txt(p, '[data-plain-live]'), m = await marks(p, '[data-plain-live]');
    const id = await p.evaluate(() => document.querySelector('[data-plain-live] [data-term="distacco"]') ? 'distacco' : null);
    await tapSel(p, '[data-plain-live] [data-term="distacco"]'); await w(p, 300);
    const sheet = await txt(p, '[data-gl-sheet]');
    await tapSel(p, '[data-gl-see]'); await w(p, 400);
    const closed = !(await has(p, '[data-gl-sheet]')), pane = await p.evaluate(() => document.querySelector('[data-race-pane]').getAttribute('data-race-pane'));
    await tapSel(p, '[data-race-tab="messaggi"]'); await w(p, 300);
    const dup = await p.evaluate(() => { const i = [...document.querySelectorAll('[data-race-pane] [data-term]')].map(e => e.getAttribute('data-term')); return i.length - new Set(i).size; });
    const wide = await p.evaluate(() => document.documentElement.scrollWidth);
    await ctx.close();
    assert(/Cosa succede adesso/.test(plain) && /In testa c'è/.test(plain) && m.mark === m.all && id, 'racconto a parole: ' + plain + JSON.stringify(m));
    assert(/secondi tra due piloti/.test(sheet) && /Guardalo adesso/.test(sheet), 'scheda: ' + sheet);
    assert(closed && pane === 'classifica', 'Guardalo adesso: ' + pane);
    assert(dup === 0 && wide <= 390, `doppioni ${dup}, larghezza ${wide}`);
    assert(!errs.length, errs.join(' | '));
  },
  async 'i livelli: Pilota segna solo le tecniche, Ingegnere nessuna ma si toccano; cambio a mano dal Profilo'(b) {
    const { ctx, p, errs } = await open(b, { seed: seed('vroom') }); await login(p); await demo(p);
    const plain1 = await has(p, '[data-plain-live]');
    await tapSel(p, '[data-race-tab="gomme"]'); await w(p, 300);
    const t1 = await marks(p, '[data-tyres]');
    await goTab(p, 'HOME'); await w(p, 300); await tapSel(p, '[aria-label="Profilo"]'); await w(p, 400);
    await tapSel(p, '[data-profile-row="Quanto ti spiego"] button'); await w(p, 300);
    const on = await p.evaluate(() => [...document.querySelectorAll('[data-level]')].map(e => e.getAttribute('aria-checked')).join());
    await tapSel(p, '[data-level="ingegnere"]'); await w(p, 200); await tapText(p, 'Fatto', { exact: true }); await w(p, 300);
    const row = await txt(p, '[data-profile-row="Quanto ti spiego"]');
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 300); await goTab(p, 'RACE'); await w(p, 300); await tapSel(p, '[data-race-tab="messaggi"]'); await w(p, 300);
    const t2 = await marks(p, '[data-race-pane]');
    await ctx.close();
    assert(!plain1 && t1.all >= 2 && t1.mark === t1.all, 'Pilota: ' + JSON.stringify(t1));
    assert(on === 'false,true,false' && /Ingegnere/.test(row), on + ' / ' + row);
    assert(t2.mark === 0, 'Ingegnere: niente segni: ' + JSON.stringify(t2));
    assert(!errs.length, errs.join(' | '));
  },
  async 'cambia da solo: sale con due settimane buone (Annulla torna indietro), scende solo se dici sì'(b) {
    const good = { ok: 8, tot: 8, taps: 0, days: [] };
    const a = await open(b, { seed: seed('nuovo', { lv: null, auto: true, wk: { [wk(NOW)]: good, [wk(NOW - WEEK)]: good } }) }); await login(a.p); await w(a.p, 3200);
    const up = await a.p.evaluate(() => document.body.innerText.includes('Passi a Pilota'));
    await tapText(a.p, 'Annulla', { exact: true }); await w(a.p, 300);
    await goTab(a.p, 'HOME'); await w(a.p, 300); await tapSel(a.p, '[aria-label="Profilo"]'); await w(a.p, 400);
    const back = await txt(a.p, '[data-profile-row="Quanto ti spiego"]');
    await a.ctx.close();
    const c = await open(b, { seed: seed('vroom', { lv: null, auto: true, wk: { [wk(NOW)]: { ok: 1, tot: 8, taps: 0, days: [] } } }) }); await login(c.p); await w(c.p, 3200);
    const ask = await c.p.evaluate(() => document.body.innerText.includes('Vuoi che ti spieghi di più?'));
    await goTab(c.p, 'HOME'); await w(c.p, 300); await tapSel(c.p, '[aria-label="Profilo"]'); await w(c.p, 400);
    const before = await txt(c.p, '[data-profile-row="Quanto ti spiego"]');
    await tapText(c.p, 'Sì', { exact: true }); await w(c.p, 400);
    const after = await txt(c.p, '[data-profile-row="Quanto ti spiego"]');
    await c.ctx.close();
    assert(up && /Primo giro/.test(back), 'sale e Annulla: ' + up + ' ' + back);
    assert(ask && /Pilota/.test(before) && /Primo giro/.test(after), 'scende solo col sì: ' + before + ' → ' + after);
    assert(!a.errs.length && !c.errs.length, [...a.errs, ...c.errs].join(' | '));
  },
  async 'Allenamento: 3 risposte senza tempo al Primo giro, 4 col tempo all\'Ingegnere; risultato e parole da ripassare'(b) {
    const a = await open(b, { seed: seed('nuovo') }); await login(a.p);
    await goTab(a.p, 'GARAGE'); await w(a.p, 500);
    await tapSel(a.p, '[data-garage-view="lista"]'); await w(a.p, 300); await tapSel(a.p, '[data-game="train"]'); await w(a.p, 400);
    const n0 = await a.p.evaluate(() => document.querySelectorAll('[data-train-opt]').length), time0 = await has(a.p, '[data-train-time]');
    for (let i = 0; i < 8; i++) { await a.p.evaluate(() => document.querySelector('[data-train-opt]').click()); await w(a.p, 120); await a.p.evaluate(() => document.querySelector('[data-train-next]').click()); await w(a.p, 120); }
    const end = await txt(a.p, '[data-train-end]'), rev = await a.p.evaluate(() => document.querySelectorAll('[data-train-review]').length);
    await a.ctx.close();
    const c = await open(b, { seed: seed('vivo') }); await login(c.p);
    await goTab(c.p, 'GARAGE'); await w(c.p, 500);
    await tapSel(c.p, '[data-garage-view="lista"]'); await w(c.p, 300); await tapSel(c.p, '[data-game="train"]'); await w(c.p, 400);
    const n2 = await c.p.evaluate(() => document.querySelectorAll('[data-train-opt]').length), time2 = await txt(c.p, '[data-train-time]');
    await c.ctx.close();
    assert(n0 === 3 && !time0 && n2 === 4 && /s$/.test(time2), `${n0} ${time0} ${n2} ${time2}`);
    const k = Number((/(\d) su 8/.exec(end) || [])[1]);
    assert(k + rev === 8, 'risultato: ' + end);
    assert(!a.errs.length && !c.errs.length, [...a.errs, ...c.errs].join(' | '));
  },
  async 'Second Screen: la parola nel titolo apre la spiegazione dentro lo schermo girato, non la grafica'(b) {
    const { ctx, p, errs } = await open(b, { seed: seed('nuovo') }); await login(p); await demo(p);
    await tapSel(p, '[data-second-screen-open]'); await w(p, 900);
    const id = await p.evaluate(() => { const e = document.querySelector('[data-ss-title] [data-term]'); return e && e.getAttribute('data-term'); });
    await tapSel(p, `[data-ss-title] [data-term="${id}"]`); await w(p, 300);
    const r = await p.evaluate(() => ({ inside: !!document.querySelector('[data-ss-stage] [data-gl-sheet]'), n: document.querySelectorAll('[data-gl-sheet]').length, see: !!document.querySelector('[data-gl-see]') }));
    await p.screenshot({ path: '.skipper/178-ss.png' });
    await tapText(p, 'Chiudi', { exact: true }); await w(p, 300);
    const still = await has(p, '[data-gl-sheet]');
    await ctx.close();
    assert(id && r.inside && r.n === 1 && !r.see && !still, id + JSON.stringify(r));
    assert(!errs.length, errs.join(' | '));
  },
});
