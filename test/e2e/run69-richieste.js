// Richieste di Edoardo del 18/10: Home senza i tasti LIVE RACE e FANTA F1; ricerca con "#soggetto"; pagina Race senza
// sessione: in fondo il mondiale (l'ultima gara in una scheda a parte); Ghost Lap solo dopo le qualifiche di quel GP.
// Uso: node test/build-test.js && node test/e2e/run69-richieste.js [filtro]
const { open, w, text, tapSel, tapText, goTab, login, assert, run } = require('./helpers');

const NEWS = { 'shared/bt-news': { __arr: [
  { id: 1, title: 'Leclerc vola nelle libere', summary: 'Il monegasco davanti a tutti', category: 'GARA', author: 'Redazione', published: true, date: '2026-10-06' },
  { id: 2, title: 'Mercato: novità in casa Haas', summary: 'Ocon resta', category: 'NEWS', author: 'Redazione', published: true, date: '2026-10-05' },
] } };
const titles = p => p.evaluate(() => [...document.querySelectorAll('[data-article-row], [data-hero]')].map(e => e.innerText.split('\n')[0]).join(' | '));

run({
  async 'Home senza i tasti LIVE RACE e FANTA F1'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    const t = await text(p);
    await ctx.close();
    assert(!/LIVE RACE/.test(t) && !/FANTA F1/.test(t), 'i tasti ci sono ancora');
    assert(!errs.length, errs.join(' | '));
  },

  async 'ricerca con #soggetto: anche le notizie che lo nominano solo nel testo'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: NEWS } }); await login(p);
    await p.fill('#newsSearch', '#leclerc'); await w(p, 500);
    const t1 = await text(p);
    await p.fill('#newsSearch', '#haas'); await w(p, 500);
    const t2 = await text(p);
    await ctx.close();
    assert(/Leclerc vola nelle libere/.test(t1) && !/novità in casa Haas/.test(t1), '#leclerc: ' + t1.slice(0, 300));
    assert(/novità in casa Haas/.test(t2) && !/Leclerc vola/.test(t2), '#haas: ' + t2.slice(0, 300));
    assert(!errs.length, errs.join(' | '));
  },

  async 'SKIP tolta l\'8/11 (senza sessione solo Mondiale e Meteo): Race senza sessione: in fondo il mondiale, l\'ultima gara nella sua scheda'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    await goTab(p, 'RACE'); await w(p, 600);
    const first = await p.evaluate(() => ({ podium: !!document.querySelector('[data-champ-podium]'), last: !!document.querySelector('[data-last-race]'), tabs: [...document.querySelectorAll('[data-race-tab]')].map(e => e.getAttribute('data-race-tab') + ':' + e.textContent.trim()) }));
    await tapSel(p, '[data-race-tab="classifica"]'); await w(p, 400);
    const last = await p.evaluate(() => !!document.querySelector('[data-last-race]'));
    await ctx.close();
    assert(first.podium && !first.last, 'di serie il mondiale, non l\'ultima gara: ' + JSON.stringify(first));
    assert(first.tabs[0] === 'mondiale:Mondiale' && first.tabs.includes('classifica:Ultima gara'), 'schede: ' + JSON.stringify(first.tabs));
    assert(last, 'l\'ultima gara nella sua scheda');
    assert(!errs.length, errs.join(' | '));
  },

  async 'Ghost Lap solo dopo le qualifiche di quel GP'(b) {
    const card = async now => { const o = await open(b, { now }); await login(o.p); await goTab(o.p, 'RACE'); await w(o.p, 500); const c = await o.p.evaluate(() => { const e = document.querySelector('[data-ghost-open]'); return e ? e.getAttribute('data-ghost-open') : null; }); const errs = o.errs; await o.ctx.close(); return { c, errs }; };
    const before = await card('2026-09-27T10:00:00Z');   // il giorno dopo la gara di Baku (26/9)
    const gone = await card('2026-10-02T10:00:00Z');     // 19/12: 2 giorni dopo la gara di Baku il Ghost Lap sparisce
    const after = await card('2026-10-05T10:00:00Z');    // dopo le qualifiche di Sepang
    const next = await card('2026-10-11T10:00:00Z');     // dopo le qualifiche di Singapore (dati non ancora nell'app)
    assert(before.c === 'baku2026q', 'prima delle qualifiche di Sepang: quello di Baku (ultime qualifiche corse), non Sepang: ' + before.c);
    assert(!gone.c, 'più di 2 giorni dopo la gara di Baku niente Ghost Lap: ' + gone.c);
    assert(after.c === 'sepang2026q', 'dopo le qualifiche di Sepang: ' + after.c);
    assert(!next.c, 'dopo le qualifiche di Singapore si vede ancora quello di Sepang: ' + next.c);
    assert(![...before.errs, ...after.errs, ...next.errs].length, [...before.errs, ...after.errs, ...next.errs].join(' | '));
  },

  // 1/11 (Edoardo): Second Screen, telemetria, tempi sul giro, radio e gomme tornano funzioni Pro (Premium o un video);
  // avvisi e sondaggi restano gratis.
  async 'Premium: avvisi e sondaggi gratis; Second Screen e funzioni della gara sono Pro; stagione 6 €, prova gratis che finisce da sola'(b) {
    const POLL = { 'shared/bt-home-poll': { id: 'home', q: 'Chi vince il prossimo GP?', options: [{ id: 'a', label: 'Norris' }, { id: 'b', label: 'Leclerc' }] } };
    const { ctx, p, errs } = await open(b, { now: '2026-10-05T12:00:00Z', seed: { addDocs: POLL } }); await login(p);   // 19/12: Second Screen solo vicino a una gara
    const poll = await p.evaluate(() => document.querySelectorAll('[data-poll-option]').length);
    await tapSel(p, '[data-premium-chip="off"]'); await w(p, 500);
    const sheet = await text(p);
    await tapSel(p, '[aria-label="Chiudi"]'); await w(p, 300);
    await goTab(p, 'RACE'); await w(p, 400);
    await tapText(p, 'Modalità Second Screen'); await w(p, 700);
    const ss = await p.evaluate(() => ({ open: !!document.querySelector('[data-ss]') && !document.querySelector('[data-ss-frost]'), gate: !!document.querySelector('[data-pro-gate="ss"], [data-ss-frost]') }));   // 19/12: vetro sopra il Second Screen
    await ctx.close();
    assert(poll === 2, 'il sondaggio della redazione senza Premium: ' + poll);
    ['Tempi su giro in tempo reale', 'Gomme: usura e strategia', 'Team radio audio live', 'Pit stop e distacchi completi', 'Modalità Second Screen durante la gara', 'Notifiche personalizzate in tempo reale', 'Sondaggi e contenuti della redazione']
      .forEach(f => assert(!sheet.includes(f), 'ancora nel Premium: ' + f));
    assert(/6 €/.test(sheet) && /stagione/i.test(sheet) && /1 € in meno/.test(sheet), 'prezzo a stagione: ' + sheet.slice(0, 400));
    assert(/Prova 2 settimane gratis/.test(sheet) && /finisce da sola/.test(sheet), 'prova gratis che finisce da sola (8/11: di nuovo 14 giorni)');
    assert(!/2,99|24,99/.test(sheet), 'prezzi vecchi');
    assert(!ss.open && ss.gate, 'il Second Screen senza Premium chiede Premium: ' + JSON.stringify(ss));
    assert(/TELEMETRIA/.test(sheet) && /Team radio/.test(sheet) && /Gomme/.test(sheet) && /Zero pubblicità/.test(sheet), 'nel Premium mancano le funzioni Pro della gara (8/11: nuovo design)');
    assert(!errs.length, errs.join(' | '));
  },

  async 'avvisi in gara nel Centro Notifiche senza Premium; "Offrici un caffè" e giochi "In arrivo"'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    await tapSel(p, '[aria-label="Notifiche"]').catch(() => {}); await w(p, 500);
    await tapSel(p, '[data-notif-open-settings]').catch(() => {}); await w(p, 300);   // 22/11: sta nelle impostazioni delle notifiche
    const notif = await text(p);
    await tapSel(p, '[aria-label="Chiudi"]').catch(() => {}); await w(p, 300);
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 400);
    const prof = await text(p);
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await goTab(p, 'GARAGE'); await w(p, 500);
    await tapSel(p, '[data-garage-view="lista"]'); await w(p, 300);   // 8/11: i nomi si leggono nella lista
    const garage = await text(p);
    await ctx.close();
    assert(/Avvisi in gara sul tuo pilota attivi/.test(notif), 'avvisi in gara senza Premium: ' + notif.slice(0, 300));
    assert(/Offrici un caffè/.test(prof), 'manca "Offrici un caffè" nel Profilo');
    assert(/IN ARRIVO/i.test(garage) && /Reaction Test/.test(garage) && /Setup Radar/.test(garage), 'giochi in arrivo nel Garage: ' + garage.slice(0, 300));
    assert(!errs.length, errs.join(' | '));
  },

  async 'registrazione: indicatore della password (debole, buona, forte)'(b) {
    const { ctx, p, errs } = await open(b);
    await tapText(p, 'REGISTRATI', { exact: true }); await w(p, 300);
    const meter = async pw => { await p.fill('#authPw', pw); await w(p, 150); return p.evaluate(() => { const e = document.querySelector('[data-pw-strength]'); return e ? e.getAttribute('data-pw-strength') + ':' + e.innerText.trim() : null; }); };
    const r = [await meter('abc'), await meter('abcdef12'), await meter('Abcdef12!x')];
    await ctx.close();
    // 27/12: 4 barre e 5 parole (pwScore): Troppo corta, Debole, Discreta, Buona, Forte; a destra la regola
    assert(r[0] && r[0].startsWith('0:') && /troppo corta/i.test(r[0]) && /8\+ caratteri, lettere e numeri/.test(r[0]), 'troppo corta: ' + r[0]);
    assert(r[1] && r[1].startsWith('2:') && /discreta/i.test(r[1]), 'discreta: ' + r[1]);
    assert(r[2] && r[2].startsWith('4:') && /forte/i.test(r[2]), 'forte: ' + r[2]);
    assert(!errs.length, errs.join(' | '));
  },
});
