// 2/1/2027 (Edoardo: "chiedi il permesso alle notifiche solo quando ce n'è bisogno, non appena viene scaricata l'app" e
// "non mettere troppa oppressione"): nessuna richiesta all'avvio; al primo pronostico l'app propone il promemoria e solo
// col Sì chiede il permesso; impostazioni con quanti promemoria, pausa di una settimana e tipi spenti da riaccendere;
// un avviso ignorato 3 volte si spegne e la campanella lo dice.
// Uso: node test/build-test.js && node test/e2e/run176-notifiche-gentili.js [filtro]
const { open, w, tapSel, goTab, login, assert, run, NOW } = require('./helpers');

const NOTIF = () => {
  window.__notif = [];
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { LocalNotifications: {
    checkPermissions: async () => ({ display: localStorage.getItem('perm') || 'prompt' }),
    requestPermissions: async () => { window.__notif.push(['ask']); localStorage.setItem('perm', 'granted'); return { display: 'granted' }; },
    cancel: async x => { window.__notif.push(['cancel', x.notifications.length]); },
    schedule: async x => { window.__notif.push(['schedule', x.notifications.map(n => n.title + ' | ' + n.body)]); },
    addListener: () => ({ remove() {} }),
  } } };
};
const SQUAD = { name: 'Prova', drivers: ['leclerc', 'hamilton', 'norris', 'piastri', 'russell'], teams: ['ferrari', 'mclaren'], boost: null };
const user = (app2 = {}, fan = 'vivo') => ({ 'users/a@b.it': { name: 'Tester', email: 'a@b.it', about: { birth: 1999, follow: 2, fan, years: 5 }, app2 } });
const asks = p => p.evaluate(() => (window.__notif || []).filter(x => x[0] === 'ask').length);
const toast = p => p.evaluate(() => { const t = document.querySelector('.toast'); return t ? t.innerText : ''; });

run({
  async 'prima apertura: nessuna richiesta del permesso, neanche con la squadra pronta'(b) {
    const { ctx, p, errs } = await open(b, { capacitor: NOTIF, seed: { addDocs: user({ squad: SQUAD }) } }); await login(p); await w(p, 2500);
    const n = await asks(p), t = await toast(p);
    await ctx.close();
    assert(n === 0, 'all\'avvio ha chiesto il permesso ' + n + ' volte');
    assert(!/un'ora prima di qualifiche/.test(t), 'all\'avvio propone già il promemoria: ' + t);
    assert(!errs.length, errs.join(' | '));
  },

  async 'primo pronostico: propone il promemoria e solo col Sì chiede il permesso, una volta'(b) {
    const { ctx, p, errs } = await open(b, { capacitor: NOTIF, seed: { addDocs: user() } }); await login(p); await w(p, 800);
    await goTab(p, 'FANTA');
    await tapSel(p, '[data-prediction="h1"] [data-option="verstappen"]'); await w(p, 3000);
    const quiz = await toast(p);   // una domanda di storia non è un pronostico: nessuna proposta
    await tapSel(p, '[data-prediction="auto:r17:pole"] [data-pred-open]'); await w(p, 300);
    await tapSel(p, '[data-pred-picker="auto:r17:pole"] [data-pick-option="antonelli"]'); await w(p, 600);
    const first = await toast(p);
    await w(p, 2200);
    const offer = await toast(p), before = await asks(p);
    await tapSel(p, '[data-toast-act]'); await w(p, 900);
    const after = await asks(p), ok = await toast(p);
    await tapSel(p, '[data-prediction="h2"] [data-option="alonso"]'); await w(p, 3000);
    const again = await toast(p);
    await ctx.close();
    assert(/Giusto|sbagliata|salvata/.test(first), 'la proposta copre l\'avviso del gesto: ' + first);
    assert(!/un'ora prima/.test(quiz), 'proposta dopo una domanda di storia: ' + quiz);
    assert(/un'ora prima di qualifiche e gara/.test(offer), 'manca la proposta: ' + offer);
    assert(before === 0 && after === 1, `permesso chiesto ${before} prima e ${after} dopo il Sì`);
    assert(/ti avviso un'ora prima/.test(ok), 'manca la conferma: ' + ok);
    assert(!/un'ora prima di qualifiche/.test(again), 'la proposta torna una seconda volta: ' + again);
    assert(!errs.length, errs.join(' | '));
  },

  async 'impostazioni: quanti promemoria, pausa di una settimana, riaccendi uno spento perché non lo aprivi'(b) {
    const { ctx, p, errs } = await open(b, { capacitor: NOTIF, seed: { addDocs: user({ notifPrefs: { team: true, driver: true, muted: { deck: true } } }) } }); await login(p); await w(p, 800);
    await tapSel(p, '[aria-label="Notifiche"]'); await w(p, 800);
    await tapSel(p, '[data-notif-open-settings]'); await w(p, 500);
    const day0 = await p.evaluate(() => document.querySelector('[data-freq="day"]').getAttribute('aria-checked'));
    await tapSel(p, '[data-freq="week"]'); await w(p, 300);
    const week = await p.evaluate(() => document.querySelector('[data-freq="week"]').getAttribute('aria-checked'));
    await tapSel(p, '[data-pref-row="pause"] [role="switch"]'); await w(p, 300);
    const until = await p.evaluate(() => document.querySelector('[data-pause-until]').innerText);
    const muted0 = await p.evaluate(() => { const e = document.querySelector('[data-muted-box]'); return e ? e.innerText : ''; });
    await tapSel(p, '[data-unmute="deck"]'); await w(p, 1500);
    const muted1 = await p.evaluate(() => !!document.querySelector('[data-muted-box]'));
    const prefs = await p.evaluate(() => { const d = window.firebase.__fake.doc('users/a@b.it'); return d && d.app2 ? d.app2.notifPrefs : null; });
    await ctx.close();
    assert(day0 === 'true' && week === 'true', `scelta: all'inizio ${day0}, dopo ${week}`);
    assert(/Silenzio fino a/.test(until), 'pausa: ' + until);
    assert(/Il giro di Pit Swipe/.test(muted0) && !muted1, 'spenti: ' + muted0 + ' / dopo ' + muted1);
    assert(prefs && prefs.freq === 'week' && prefs.pause > Date.parse(NOW) && !(prefs.muted || {}).deck, 'salvate: ' + JSON.stringify(prefs));
    assert(!errs.length, errs.join(' | '));
  },

  async 'avviso ignorato 3 volte: si spegne, la campanella lo dice e il tocco lo riaccende'(b) {
    const at = Date.parse(NOW) - 30 * 3600000;
    const init = `localStorage.setItem('perm','granted');localStorage.setItem('bt_bt-rem-log',JSON.stringify([{id:101,kind:'deck',at:${at}}]));localStorage.setItem('bt_bt-rem-ign',JSON.stringify({deck:2}));`;
    const { ctx, p, errs } = await open(b, { capacitor: NOTIF, init, seed: { addDocs: user({ swipe: { tot: { decks: 3 } } }) } }); await login(p); await w(p, 1500);
    const sched = await p.evaluate(() => (window.__notif || []).filter(x => x[0] === 'schedule').map(x => x[1].join(' / ')).pop() || '');
    await tapSel(p, '[aria-label="Notifiche"]'); await w(p, 800);
    const row = await p.evaluate(() => { const e = document.querySelector('[data-notif-action="remon:deck"]'); return e ? e.innerText : ''; });
    await tapSel(p, '[data-notif-action="remon:deck"]'); await w(p, 1200);
    const prefs = await p.evaluate(() => { const d = window.firebase.__fake.doc('users/a@b.it'); return d && d.app2 ? d.app2.notifPrefs : null; });
    await ctx.close();
    assert(!/Il giro di oggi/.test(sched), 'il giro spento esce ancora: ' + sched);
    assert(/Un avviso in meno/.test(row) && /Il giro di Pit Swipe/.test(row), 'campanella: ' + row);
    assert(prefs && !(prefs.muted || {}).deck, 'dopo il tocco è ancora spento: ' + JSON.stringify(prefs));
    assert(!errs.length, errs.join(' | '));
  },

  async 'chi comincia (nuovo): il promemoria spiega cosa succede'(b) {
    const { ctx, p, errs } = await open(b, { capacitor: NOTIF, init: "localStorage.setItem('perm','granted')", seed: { addDocs: user({ swipe: { tot: { decks: 3 } } }, 'nuovo') } }); await login(p); await w(p, 1500);
    const all = await p.evaluate(() => (window.__notif || []).filter(x => x[0] === 'schedule').map(x => x[1].join(' / ')).pop() || '');
    await ctx.close();
    assert(/ordine di partenza della gara.*vale di più per il Mondiale/.test(all), 'testi per chi comincia: ' + all);
    assert(!errs.length, errs.join(' | '));
  },
});
