// 7/11 (Edoardo: "metti il primo file HTML al posto di signup e login, il secondo per la schermata di caricamento
// se internet è molto lento"): design "Accesso e Registrazione" e "Icone F1 in orbita" (src/benvenuto/).
// 19/12: niente più schede di benvenuto né Entrata: la prima schermata è l'accesso. Giro guidato dell'ospite, accesso col nuovo stile, orbita quando la rete è lenta.
// Uso: node test/build-test.js && node test/e2e/run89-accesso.js [filtro]
const { open, w, text, norm, inner, count, has, tapText, tapSel, goTab, login, assert, run } = require('./helpers');

const loginMode = p => p.evaluate(() => { const e = document.querySelector('[data-login]'); return e ? e.getAttribute('data-login') : null; });
const BAKU_LIVE = { 'shared/bt-races': { __arr: [{ id: 'r15', name: "GP dell'Azerbaigian", circuit: 'Baku City Circuit', country: 'Azerbaigian', round: 15, date: '2026-09-26T15:00:00', status: 'LIVE', totalLaps: 51, circuitId: 'az-2016' }] } };

run({
  async 'primo avvio: subito la schermata di accesso, niente schede di benvenuto né Entrata'(b) {
    const { ctx, p, errs } = await open(b, { welcome: true });
    const lm = await loginMode(p), t0 = await text(p);
    const old = await p.evaluate(() => ({ welcome: !!document.querySelector('[data-welcome]'), bars: document.querySelectorAll('[data-welcome-bar]').length, door: !!document.querySelector('[data-login-door]'), skip: !!document.querySelector('[data-welcome-skip]') }));
    const guest = await has(p, '[data-login-guest]');
    await ctx.close();
    assert(lm === 'login', 'al primo avvio si apre ACCEDI: ' + lm);
    assert(!old.welcome && old.bars === 0 && !old.door && !old.skip, 'restano pezzi delle vecchie schede: ' + JSON.stringify(old));
    assert(!/Il paddock è aperto/.test(t0) && /Sei a un tocco dalla pista/.test(t0), 'testi della prima schermata: ' + t0.slice(0, 200));
    assert(guest && /ENTRA COME OSPITE/.test(t0), 'manca ENTRA COME OSPITE');
    assert(!errs.length, errs.join(' | '));
  },

  async 'dalla schermata di accesso si crea l\'account (REGISTRATI) e si torna ad ACCEDI; poi si entra'(b) {
    const { ctx, p, errs } = await open(b, { welcome: true });
    await tapText(p, 'REGISTRATI', { exact: true }); await w(p, 400);
    const reg = await loginMode(p), regText = await text(p);
    await tapText(p, 'ACCEDI', { exact: true }); await w(p, 400);
    const lg = await loginMode(p);
    const font = await p.evaluate(() => getComputedStyle(document.querySelector('[data-login] h1')).fontFamily);
    await login(p); await w(p, 600);
    const inApp = await has(p, '[aria-label="Profilo"]');
    await ctx.close();
    assert(reg === 'register' && /Data di nascita/.test(regText), 'REGISTRATI apre la registrazione: ' + reg);
    // 5/12: design "B&T: Login nuovo", titolo in Titillium Web (prima Manrope)
    assert(lg === 'login' && /Titillium/.test(font), 'ACCEDI col carattere del design: ' + lg + ' ' + font);
    assert(inApp, 'dopo l\'accesso si entra: ' + inApp);
    assert(!errs.length, errs.join(' | '));
  },

  // 15/11: il giro guidato ora è a tappe in tutta l'app (src/ui/guida.jsx); per l'ospite si saltano i pezzi che non vede.
  async 'ospite dalla schermata di accesso: giro guidato a tappe sulle parti vere dell\'app, una volta sola'(b) {
    const { ctx, p, errs } = await open(b, { welcome: true });
    await tapSel(p, '[data-login-guest]'); await w(p, 900);
    const seen = [];
    for (let i = 0; i < 30; i++) {
      await p.waitForFunction(() => !!document.querySelector('[data-tour-spot="on"]') || !document.querySelector('[data-guest-tour]'), null, { timeout: 4000 }).catch(() => {});
      seen.push(await p.evaluate(() => { const t = document.querySelector('[data-guest-tour]'); const s = document.querySelector('[data-tour-spot="on"]'); return t ? { n: +t.getAttribute('data-guest-tour'), title: t.querySelector('[role="dialog"]').innerText.split('\n')[1], spot: !!s } : null; }));
      if (await has(p, '[data-tour-done]')) break;
      await tapSel(p, '[data-tour-next]'); await w(p, 900);
    }
    const lastText = await inner(p, '[data-guest-tour]');
    await tapSel(p, '[data-tour-done]'); await w(p, 600);
    const gone = !(await has(p, '[data-guest-tour]')), saved = await p.evaluate(() => !!localStorage.getItem('bt_bt-guest-tour'));
    const home = await has(p, '[data-home]');
    await ctx.close();
    assert(seen.length >= 8 && seen.every(s => s && s.spot), 'tappe del giro col pezzo acceso: ' + seen.length + ' ' + JSON.stringify(seen.slice(0, 3)));
    assert(seen[0].title === 'La notizia del giorno' && seen[seen.length - 1].title === "E poi c'è Enzo", 'prima e ultima tappa: ' + seen.map(s => s && s.title).join('|'));
    assert(/Continua a guardare/.test(lastText) && /Registrati/.test(lastText), 'ultimo passo dell\'ospite: ' + lastText);
    assert(gone && saved && home, 'Continua a guardare chiude il giro e lo ricorda: ' + JSON.stringify({ gone, saved, home }));
    assert(!errs.length, errs.join(' | '));
  },

  async 'giro guidato: Registrati apre la registrazione; ENTRA COME OSPITE fa il giro solo la prima volta (15/11)'(b) {
    const { ctx, p, errs } = await open(b, { welcome: true });
    await tapSel(p, '[data-login-guest]'); await w(p, 600);
    for (let i = 0; i < 30 && !(await has(p, '[data-tour-register]')); i++) { await tapSel(p, '[data-tour-next]'); await w(p, 900); }
    await tapSel(p, '[data-tour-register]'); await w(p, 500);
    const mode = await loginMode(p);
    await ctx.close();
    const two = await open(b);
    await tapText(two.p, 'ENTRA COME OSPITE'); await w(two.p, 700);
    const tour2 = await has(two.p, '[data-guest-tour]'), home2 = await has(two.p, '[data-home]');
    await two.ctx.close();
    assert(mode === 'register', 'dal giro si apre REGISTRATI: ' + mode);
    assert(tour2, '15/11: anche ENTRA COME OSPITE da Accedi fa partire il giro guidato col pallino (Edoardo)');
    assert(!errs.length && !two.errs.length, errs.concat(two.errs).join(' | '));
  },

  async 'rete lenta all\'avvio: prima i LED, dopo 2,5 secondi le icone F1 in orbita'(b) {
    const { ctx, p, errs } = await open(b, { query: '?nofake', waitSplash: false, waitUntil: 'domcontentloaded', routes: { 'https://www.gstatic.com/**': () => {} } });
    await w(p, 1200);
    const early = await has(p, '[data-orbit-loader]');
    await w(p, 2400);
    const late = await p.evaluate(() => { const e = document.querySelector('[data-orbit-loader]'); return e ? e.innerText : null; });
    await ctx.close();
    assert(!early, 'l\'orbita compare subito: deve aspettare che la rete sia lenta');
    assert(late && /Casco|Monoposto|Volante|Gomme/.test(late) && /rete è lenta/.test(late), 'dopo 2,5 secondi niente orbita: ' + late);
    assert(!errs.length, errs.join(' | '));
  },

  async 'dati della gara che non arrivano: dopo 2,5 secondi l\'orbita nella scheda della sessione'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: BAKU_LIVE }, routes: { 'https://api.openf1.org/**': () => {} } }); await login(p);
    await goTab(p, 'RACE'); await w(p, 600);
    const first = await p.evaluate(() => { const e = document.querySelector('[data-of1-status="loading"]'); return e ? { skel: !!e.querySelector('[data-skeleton]'), orbit: !!e.querySelector('[data-orbit-loader]') } : null; });
    await w(p, 2600);
    const later = await p.evaluate(() => { const e = document.querySelector('[data-of1-status="loading"]'); return e ? { skel: !!e.querySelector('[data-skeleton]'), orbit: !!e.querySelector('[data-orbit-loader]'), text: e.innerText } : null; });
    await ctx.close();
    assert(first && first.skel && !first.orbit, 'all\'inizio il caricamento normale: ' + JSON.stringify(first));
    assert(later && later.orbit && !later.skel && /dati della gara/.test(later.text), 'con la rete lenta l\'orbita: ' + JSON.stringify(later));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Rimuovi animazioni: la schermata di accesso non ha animazioni CSS in corso'(b) {
    const { ctx, p, errs } = await open(b, { welcome: true, reducedMotion: 'reduce' });
    const anims = await p.evaluate(() => [...document.querySelectorAll('[data-login] *')].filter(e => getComputedStyle(e).animationName !== 'none' && getComputedStyle(e).animationIterationCount === 'infinite').length);
    await ctx.close();
    assert(anims === 0, 'con "Rimuovi animazioni" si muovono ancora ' + anims + ' elementi');
    assert(!errs.length, errs.join(' | '));
  },
});
