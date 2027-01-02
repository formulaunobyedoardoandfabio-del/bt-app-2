// 6/12 (Edoardo, design "Fine stagione"): a stagione finita il campione del mondo a tutto schermo (una volta sola),
// le classifiche finali, la tua stagione e la pausa invernale; in RACE la scheda "Stagione finita" al posto della
// prossima gara; in Home la classifica finale. Classifiche vere da Jolpica (finto, con le risposte vere salvate).
// Uso: node test/build-test.js && node test/e2e/run151-fine-stagione.js [filtro]
const { open, w, tapSel, goTab, login, assert, run } = require('./helpers');

const json = (status, body) => r => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
const JOLPICA_FX = {
  '/2026/driverstandings.json': require('../fixtures/jolpica-piloti.json'),
  '/2026/constructorstandings.json': require('../fixtures/jolpica-costruttori.json'),
};
const jolpica = { 'https://api.jolpi.ca/**': r => {
  const path = new URL(r.request().url()).pathname.replace('/ergast/f1', '');
  return JOLPICA_FX[path] ? json(200, JOLPICA_FX[path])(r) : json(404, {})(r);
} };
const END = '2026-12-07T10:00:00Z';   // il giorno dopo l'ultima gara
const waitSel = (p, sel, ms = 15000) => p.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent : null; }, sel);
const rows = (p, tab) => p.evaluate(t => document.querySelectorAll(`[data-fs-rows="${t}"] .row`).length, tab);

run({
  async 'stagione finita: campione una volta sola, classifiche, la tua stagione, pausa; Home e RACE cambiano'(b) {
    const { ctx, p, errs } = await open(b, { now: END, routes: jolpica, seed: { pro: true } }); await login(p);
    const champOpen = await waitSel(p, '[data-fine-stagione="campione"]');
    const champ = await p.evaluate(() => { const e = document.querySelector('[data-fs-champion]'); return e ? e.getAttribute('data-fs-champion') : null; });
    const champText = await txt(p, '[data-fine-stagione]');
    await tapSel(p, '[data-fs-share]'); await w(p, 400);
    const shared = await p.evaluate(() => /Copiato|copiarlo/.test(document.body.innerText));
    await tapSel(p, '[data-fs-go="classifiche"]');
    const cls = await waitSel(p, '[data-fine-stagione="classifiche"]', 5000);
    const nPiloti = await rows(p, 'piloti');
    await tapSel(p, '[data-fs-tab="squadre"]'); await w(p, 300);
    const nSquadre = await rows(p, 'squadre');
    const podTeams = await txt(p, '[data-fine-stagione] .pod');
    await tapSel(p, '[data-fs-go="stagione"]');
    const mine = await waitSel(p, '[data-fine-stagione="stagione"]', 5000);
    const mineText = await txt(p, '[data-fine-stagione]');
    await tapSel(p, '[data-fs-go="pausa"]');
    const pausa = await waitSel(p, '[data-fine-stagione="pausa"]', 5000);
    const pausaText = await txt(p, '[data-fine-stagione]');
    for (let i = 0; i < 3; i++) { await tapSel(p, '[data-fine-stagione] [aria-label="Indietro"]'); await w(p, 250); }
    const backToChamp = await p.evaluate(() => !!document.querySelector('[data-fine-stagione="campione"]'));
    await tapSel(p, '[data-fs-close]'); await w(p, 600);
    const closed = await p.evaluate(() => !document.querySelector('[data-fine-stagione]'));
    const homeCard = await txt(p, '[data-final-standings]');
    await goTab(p, 'RACE'); await w(p, 600);
    const race = await txt(p, '[data-season-end]');
    const noLive = await p.evaluate(() => !document.querySelector('[data-season-end]') || !/LIVE/.test(document.querySelector('[data-season-end]').textContent));
    await tapSel(p, '[data-season-end-open]');
    const fromRace = await waitSel(p, '[data-fine-stagione="classifiche"]', 5000);
    await tapSel(p, '[data-fine-stagione] [aria-label="Indietro"]'); await w(p, 500);
    const raceBack = await p.evaluate(() => !document.querySelector('[data-fine-stagione]') && !!document.querySelector('[data-season-end]'));
    await goTab(p, 'HOME'); await w(p, 1200);
    const notAgain = await p.evaluate(() => !document.querySelector('[data-fine-stagione]'));
    await ctx.close();
    assert(champOpen, 'aprendo la Home, il campione del mondo a tutto schermo');
    assert(/antonelli/i.test(String(champ)), 'campione dalla classifica vera (Antonelli): ' + champ);
    assert(/102 punti/.test(champText) && /Russell/i.test(champText), 'punti di vantaggio sul secondo: ' + String(champText).slice(0, 200));
    assert(/Campione del mondo 2026/.test(champText), 'anno giusto: ' + String(champText).slice(0, 80));
    assert(shared, 'Condividi risponde (nel browser di prova copia il testo)');
    assert(cls && nPiloti === 20, 'classifiche finali: 3 sul podio e il resto in fila (' + nPiloti + ' righe)');
    assert(nSquadre === 8 && /Mercedes/.test(podTeams), 'squadre: Mercedes sul podio, 8 righe: ' + nSquadre + ' ' + podTeams);
    assert(mine && /La tua stagione 2026/.test(mineText), 'la tua stagione: ' + String(mineText).slice(0, 120));
    assert(pausa && /da confermare/.test(pausaText) && /FantaF1 2027/.test(pausaText), 'pausa invernale con le date da confermare: ' + String(pausaText).slice(0, 200));
    assert(backToChamp && closed, 'Indietro torna fino al campione, Chiudi lo chiude');
    assert(homeCard && /Classifica finale 2026/.test(homeCard) && /Antonelli/.test(homeCard), 'in Home la classifica finale: ' + homeCard);
    assert(race && /STAGIONE 2026 FINITA/.test(race) && /Nessuna sessione fino ai test/.test(race) && /Antonelli/.test(race), 'in RACE la scheda di fine stagione: ' + race);
    assert(noLive, 'niente LIVE nella scheda');
    assert(fromRace && raceBack, 'CLASSIFICHE FINALI apre le classifiche e Indietro torna a RACE');
    assert(notAgain, 'il campione si apre una volta sola');
    assert(!/—/.test(champText + mineText + pausaText), 'niente lineette lunghe');
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },

  async 'in piena stagione niente fine stagione'(b) {
    const { ctx, p, errs } = await open(b, { routes: jolpica, seed: { pro: true } }); await login(p); await w(p, 1500);
    const none = await p.evaluate(() => !document.querySelector('[data-fine-stagione]') && !document.querySelector('[data-final-standings]'));
    await goTab(p, 'RACE'); await w(p, 600);
    const noCard = await p.evaluate(() => !document.querySelector('[data-season-end]'));
    await ctx.close();
    assert(none, 'in Home né campione né classifica finale');
    assert(noCard, 'in RACE la prossima gara, non la scheda di fine stagione');
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },
});
