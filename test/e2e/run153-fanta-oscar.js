// 12/12 (Edoardo, design "Sector 4: Fanta Oscar 2026"): a stagione finita nella pagina FANTA la classifica finale della
// lega e la serata dei Fanta Oscar coi premi calcolati dai dati veri (storia delle squadre della lega + risultati di
// Jolpica, finti con le risposte vere salvate dei GP 1-5 rinumerate 16-20: nell'app contano solo i weekend con gli
// orari delle sessioni, che ci sono dal GP 16). La squadra resta in parc fermé. Un premio senza
// dati non c'è (qui nessuno ha cambiato a meno di 5 minuti dalla chiusura: niente "Ultimo secondo"). Card per la chat
// nella chat dell'app, storia Instagram 1080×1920. In piena stagione e da ospite niente di nuovo.
// Uso: node test/build-test.js && node test/e2e/run153-fanta-oscar.js [filtro]   (foto in test/logs/run153/)
const fs = require('fs');
const path = require('path');
const { open, w, tapSel, goTab, login, assert, run } = require('./helpers');

const SHOTS = path.join(__dirname, '..', 'logs', 'run153');
fs.mkdirSync(SHOTS, { recursive: true });
const json = (status, body) => r => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
// GP 1-5 veri → GP 16-20 (Malesia, Singapore, Austin, Messico, San Paolo); le Sprint 9 e 12 restano fuori.
const shift = j => { const c = JSON.parse(JSON.stringify(j)); c.MRData.RaceTable.Races = c.MRData.RaceTable.Races.filter(r => +r.round <= 5).map(r => ({ ...r, round: String(+r.round + 15) })); return c; };
const JOLPICA_FX = {
  '/2026/driverstandings.json': require('../fixtures/jolpica-piloti.json'),
  '/2026/constructorstandings.json': require('../fixtures/jolpica-costruttori.json'),
  '/2026/results.json': shift(require('../fixtures/jolpica-2026-results.json')),
  '/2026/qualifying.json': shift(require('../fixtures/jolpica-2026-qualifying.json')),
  '/2026/sprint.json': shift(require('../fixtures/jolpica-2026-sprint.json')),
};
const jolpica = { 'https://api.jolpi.ca/**': r => {
  const p = new URL(r.request().url()).pathname.replace('/ergast/f1', '');
  return JOLPICA_FX[p] ? json(200, JOLPICA_FX[p])(r) : json(404, {})(r);
} };
const END = '2026-12-07T10:00:00Z';   // il giorno dopo l'ultima gara
// La lega B&T (ci entra da solo chi accede): quattro squadre con la loro storia vera, cambi a metà settimana.
const T0 = Date.parse('2026-09-01T10:00:00Z'), T1 = Date.parse('2026-10-14T10:00:00Z'), T2 = Date.parse('2026-10-28T10:00:00Z');
const e = (t, d, c, b) => ({ t, d, c, b });
const LEAGUE = { 'fanta/lega-BT-M7AS': { name: 'Lega B&T', owner: 'uowner', created: 1, members: {
  uowner: { name: 'MarcoBox', team: 'Box Box', color: '#2E9E8F', log: [
    e(T0, ['norris', 'leclerc', 'hamilton', 'sainz', 'gasly'], ['ferrari', 'alpine'], 'leclerc'),
    e(T1, ['norris', 'leclerc', 'hamilton', 'sainz', 'piastri'], ['ferrari', 'alpine'], 'leclerc')] },
  upaolo: { name: 'PitStopPaolo', team: 'Undercut', color: '#E8842C', log: [
    e(T0, ['antonelli', 'russell', 'verstappen', 'albon', 'ocon'], ['mercedes', 'williams'], 'antonelli'),
    e(T1, ['hulkenberg', 'russell', 'verstappen', 'albon', 'ocon'], ['mercedes', 'williams'], 'russell')] },
  ufede: { name: 'Fede_Kerb', team: 'Kerb', color: '#3B6FD4', log: [
    e(T0, ['russell', 'leclerc', 'verstappen', 'sainz', 'colapinto'], ['mercedes', 'ferrari'], 'russell')] },
  uluca: { name: 'LucaPole', team: 'Pole', color: '#7B5FC4', log: [
    e(T0, ['hadjar', 'alonso', 'stroll', 'bottas', 'bortoleto'], ['astonmartin', 'audi'], 'hadjar'),
    e(T2, ['antonelli', 'norris', 'piastri', 'hamilton', 'lawson'], ['mercedes', 'mclaren'], 'antonelli')] },
} } };
const waitSel = (p, sel, ms = 15000) => p.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
const txt = (p, sel) => p.evaluate(s => { const x = document.querySelector(s); return x ? x.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const shot = (p, name) => p.screenshot({ path: path.join(SHOTS, name) });
// Dimensioni di un PNG (intestazione IHDR).
const pngSize = f => { const b = fs.readFileSync(f); return b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
const at = (p, k) => p.evaluate(() => { const r = document.querySelector('[data-fanta-oscar]'); return r ? r.getAttribute('data-fanta-oscar') + ':' + (r.getAttribute('data-fo-award') || '') : ''; });

run({
  async 'stagione finita: classifica finale, Fanta Oscar coi premi veri, premio senza dati nascosto, card in chat e storia'(b) {
    const { ctx, p, errs } = await open(b, { now: END, routes: jolpica, seed: { pro: true, addDocs: LEAGUE } }); await login(p);
    if (await waitSel(p, '[data-fine-stagione="campione"]', 12000)) { await tapSel(p, '[data-fs-close]'); await w(p, 600); }
    await goTab(p, 'FANTA');
    await waitSel(p, '[data-fanta-panel="squadra"]', 20000);
    const notTop = await p.evaluate(() => !document.querySelector('[data-fanta-root] > .scrollcol > [data-final-league]'));
    assert(notTop, 'la classifica finale non sta più in cima alla pagina FANTA');
    await tapSel(p, '[data-fanta-tab="leghe"]'); await w(p, 400);   // 30/12: la classifica finale sta nella scheda Leghe
    const fin = await waitSel(p, '[data-fanta-panel="leghe"] [data-final-league] [data-oscar-entry]', 20000);
    const finText = await txt(p, '[data-final-league]');
    const firstRow = await txt(p, '[data-final-league] [data-league-table] .lr');
    const parc = await txt(p, '[data-parc-ferme="season"]');
    const lockLine = await txt(p, '[data-team-lock]');
    await p.evaluate(() => { const s = document.querySelector('[data-fanta-root] .scrollcol'); if (s) s.scrollTop = 0; });
    await w(p, 300); await shot(p, '01-fanta-classifica-finale.png');
    await p.evaluate(() => { const x = document.querySelector('[data-parc-ferme="season"]'), s = document.querySelector('[data-fanta-root] .scrollcol'); if (x && s) s.scrollTop += x.getBoundingClientRect().top - s.getBoundingClientRect().top - 210; });
    await w(p, 300); await shot(p, '01b-fanta-parc-ferme.png');
    // la serata
    await tapSel(p, '[data-oscar-entry]');
    const serata = await waitSel(p, '[data-fanta-oscar="serata"]', 15000);
    const chips = await txt(p, '[data-fo-chips]');
    await w(p, 4600); await shot(p, '02-serata.png');
    await tapSel(p, '[data-fo-start]'); await w(p, 400);
    const nomAt = await at(p);
    const noms = await p.evaluate(() => [...document.querySelectorAll('[data-fo-nominee]')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
    await w(p, 2600); await shot(p, '03-candidati.png');
    await tapSel(p, '[data-fo-envelope]'); await w(p, 2200);
    const opened = await txt(p, '[data-fanta-oscar="candidati"] .tag');
    await shot(p, '04-busta-aperta.png');
    await tapSel(p, '[data-fo-ceremony]'); await w(p, 400);
    const winAt = await at(p);
    const winner = await txt(p, '[data-fo-winner]');
    const card = await txt(p, '[data-fo-card]');
    await w(p, 4600); await shot(p, '05-vincitore.png');
    // storia Instagram dal vincitore: nel browser delle prove si scarica
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }).catch(() => null), tapSel(p, '[data-fo-story]')]);
    let story = null, storyName = '';
    if (dl) { const f = path.join(SHOTS, '09-storia-instagram.png'); await dl.saveAs(f); story = pngSize(f); storyName = dl.suggestedFilename(); }
    await w(p, 500);
    const savedToast = await p.evaluate(() => /Storia salvata/.test(document.body.innerText));
    // peggior scambio (senza busta, come nel design)
    await tapSel(p, '[data-fo-next]'); await w(p, 500);
    const swapAt = await at(p);
    const swap = await txt(p, '[data-fanta-oscar="scambio"]');
    await w(p, 1200); await shot(p, '06-peggior-scambio.png');
    // fino a "Tutti i premi"
    const seen = [];
    for (let i = 0; i < 12; i++) {
      const k = await at(p);
      if (k.startsWith('tutti')) break;
      seen.push(k);
      if (k.startsWith('candidati')) { await tapSel(p, '[data-fo-envelope]'); await w(p, 300); await tapSel(p, '[data-fo-ceremony]'); }
      else await tapSel(p, '[data-fo-next]');
      await w(p, 400);
    }
    const rows = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-fo-row]')].map(x => [x.getAttribute('data-fo-row'), x.innerText.replace(/\s+/g, ' ').trim()])));
    await w(p, 400); await shot(p, '07-tutti-i-premi.png');
    const allText = await txt(p, '.fo4');
    // card per la chat: scelta della stanza, poi il link allegato nella chat FantaF1 Talk
    await tapSel(p, '[data-fanta-oscar="tutti"] [data-fo-chat]');
    const picker = await waitSel(p, '[data-room-picker]', 5000);
    await w(p, 300); await shot(p, '08-chat-scelta-stanza.png');
    await tapSel(p, '[data-room="fanta"]');
    const attached = await waitSel(p, '[data-chat-link="oscar"]', 8000);
    const attachText = await txt(p, '[data-chat-link="oscar"]');
    await w(p, 500); await shot(p, '08b-chat-card.png');
    // mandata: in chat la card si apre coi premi, una riga per premio
    await tapSel(p, '[aria-label="Invia"]'); await w(p, 1200);
    await tapSel(p, 'button[data-chat-link="oscar"]');
    const sheet = await waitSel(p, '[data-chat-link-sheet="oscar"]', 5000);
    const lines = await p.evaluate(() => [...document.querySelectorAll('[data-chat-link-sheet="oscar"] [data-link-line]')].map(x => x.innerText.trim()));
    await w(p, 400); await shot(p, '08c-chat-card-aperta.png');
    await ctx.close();
    assert(fin, 'a stagione finita in FANTA la classifica finale della lega con l\'ingresso del Fanta Oscar');
    assert(/classifica finale 2026/i.test(finText) && /5 premi/.test(finText), 'classifica finale e 5 premi: ' + finText);
    assert(/Fede_Kerb/.test(firstRow) && /1\.184 pt/.test(firstRow), 'prima Fede_Kerb coi punti veri della stagione (1.184): ' + firstRow);
    assert(/PARC FERMÉ/.test(parc || '') && /Stagione 2026 finita/.test(parc), 'la squadra 2026 resta in parc fermé: ' + parc);
    assert(/Stagione 2026 conclusa/.test(lockLine || ''), 'nel riepilogo la stagione conclusa: ' + lockLine);
    assert(serata && /5 premi/.test(chips) && /5 squadre/.test(chips) && /5 GP/.test(chips), 'la serata coi numeri veri (premi, squadre, GP): ' + chips);
    assert(nomAt === 'candidati:acquisto', 'prima busta: miglior acquisto (' + nomAt + ')');
    assert(noms.length === 2 && /LucaPole/.test(noms[0]) && /\+89/.test(noms[0]) && /Antonelli · preso al GP 19/.test(noms[0]) && /MarcoBox/.test(noms[1]) && /\+63/.test(noms[1]), 'candidati coi punti veri dopo l\'acquisto: ' + JSON.stringify(noms));
    assert(/VINCE · \+89/.test(opened || ''), 'aperta la busta, vince LucaPole: ' + opened);
    assert(winAt === 'vincitore:acquisto' && winner === 'LucaPole', 'premiazione: ' + winAt + ' ' + winner);
    assert(/ANTONELLI/.test(card) && /preso al GP 19/.test(card) && /\+89/.test(card) && /Davanti a MarcoBox \(\+63\)/.test(card), 'scheda del vincitore: ' + card);
    assert(story && story[0] === 1080 && story[1] === 1920, 'storia Instagram 1080×1920: ' + JSON.stringify(story) + ' ' + storyName);
    assert(/fanta-oscar-2026-acquisto\.png$/.test(storyName) && savedToast, 'nome del file e avviso: ' + storyName);
    assert(swapAt === 'scambio:scambio' && /PitStopPaolo/.test(swap) && /K\. ANTONELLI/.test(swap) && /N\. HÜLKENBERG/.test(swap) && /−166/.test(swap), 'peggior scambio coi punti rimpianti veri (134 contro −32): ' + swap);
    assert(/\b134\b/.test(swap) && /−32/.test(swap), 'punti dei due piloti da quel giorno: ' + swap);
    assert(!seen.some(k => /ultimo/.test(k)) && !rows.ultimo, 'nessun cambio a meno di 5 minuti dalla chiusura: niente "Ultimo secondo" (' + seen.join(', ') + ')');
    assert(Object.keys(rows).join(',') === 'acquisto,scambio,boost,fedelta,rimonta', 'tutti i premi, nell\'ordine: ' + Object.keys(rows));
    assert(/Fede_Kerb/.test(rows.boost) && /3 volte su 5/.test(rows.boost), 're del 2X (a pari merito con PitStopPaolo vince chi è più su): ' + rows.boost);
    assert(/Fede_Kerb/.test(rows.fedelta) && /Stessa squadra dal GP 16, zero cambi/.test(rows.fedelta), 'fedeltà assoluta: ' + rows.fedelta);
    assert(/MarcoBox/.test(rows.rimonta) && /Da 3° a 2° nella lega in 3 GP/.test(rows.rimonta), 'rimonta (chi non ha mai giocato non conta): ' + rows.rimonta);
    assert(picker && attached && /FANTA OSCAR/.test(attachText) && /Fanta Oscar 2026 · Lega B&T/.test(attachText), 'card per la chat allegata nella chat: ' + attachText);
    assert(sheet && lines.length === 5 && lines[0] === 'Miglior acquisto: LucaPole (+89 punti)' && /Peggior scambio: PitStopPaolo/.test(lines[1]), 'in chat la card coi premi: ' + JSON.stringify(lines));
    assert(!/—/.test(finText + allText + swap + card), 'niente lineette lunghe');
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },

  async 'in piena stagione niente Fanta Oscar né parc fermé di fine stagione'(b) {
    const { ctx, p, errs } = await open(b, { routes: jolpica, seed: { pro: true, addDocs: LEAGUE } }); await login(p);
    await goTab(p, 'FANTA'); await w(p, 2500);
    const none = await p.evaluate(() => !document.querySelector('[data-final-league]') && !document.querySelector('[data-oscar-entry]') && !document.querySelector('[data-parc-ferme="season"]') && !document.querySelector('[data-team-lock="season"]'));
    const team = await p.evaluate(() => !!document.querySelector('[data-squad-area]'));
    await ctx.close();
    assert(team, 'la squadra c\'è');
    assert(none, 'niente classifica finale, Fanta Oscar o parc fermé di fine stagione');
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },

  async 'da ospite a stagione finita niente Fanta Oscar (serve una lega)'(b) {
    const { ctx, p, errs } = await open(b, { now: END, routes: jolpica, seed: { addDocs: LEAGUE } });
    await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(el => /ospite/i.test(el.textContent)); if (x) x.click(); });
    await w(p, 2000);
    if (await waitSel(p, '[data-fine-stagione="campione"]', 8000)) { await tapSel(p, '[data-fs-close]'); await w(p, 600); }
    await goTab(p, 'FANTA'); await w(p, 2500);
    const none = await p.evaluate(() => !document.querySelector('[data-final-league]') && !document.querySelector('[data-oscar-entry]'));
    const parc = await p.evaluate(() => !!document.querySelector('[data-parc-ferme="season"]'));
    await ctx.close();
    assert(none, 'da ospite niente classifica finale né Fanta Oscar');
    assert(parc, 'la squadra resta in parc fermé anche da ospite');
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },
});
