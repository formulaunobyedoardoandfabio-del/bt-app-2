// 13/12 (disegno nuovo di Edoardo): Enzo nel foglio dal basso, con il pallino in Home e i tre tocchi. Risponde solo con i
// dati veri dell'app (src/logic/enzo-brain.js): prima i passi veri ("Sto pensando…"), poi la risposta con la fonte;
// "Ferma" si ferma e tiene quello che c'è; Esc e il tasto indietro chiudono. src/ui/guida.jsx, src/App.jsx.
// Uso: node test/build-test.js && node test/e2e/run157-enzo.js   (foto in test/logs/run157/)
const path = require('path');
const fs = require('fs');
const { open, w, tapSel, tapText, skipTour, login, assert, run } = require('./helpers');

const SHOTS = path.join(__dirname, '..', 'logs', 'run157');
fs.mkdirSync(SHOTS, { recursive: true });
const shot = (p, name) => p.screenshot({ path: path.join(SHOTS, name + '.png') }).catch(() => {});
const news = n => ({ id: 'n' + n, title: 'Notizia numero ' + n, summary: 'Riassunto ' + n, category: 'NEWS', author: 'Team B&T', image: '', content: `Testo della notizia ${n}. Seconda frase da non leggere.`, published: true, date: `2026-10-0${n}T10:00:00Z` });
const SEED = { addDocs: { 'shared/bt-news': { __arr: [1, 2, 3, 4, 5, 6].map(news) } } };
const triple = async p => { for (let k = 0; k < 3; k++) { await tapSel(p, '[data-nav-tab="home"]'); await w(p, 130); } await w(p, 700); };
const lastEnzo = p => p.evaluate(() => { const m = [...document.querySelectorAll('[data-enzo-msg="enzo"]')]; return m.length ? m[m.length - 1].textContent : ''; });
const think = p => p.evaluate(() => { const t = [...document.querySelectorAll('[data-enzo-think]')].pop(); return t ? { state: t.getAttribute('data-enzo-think'), steps: [...t.querySelectorAll('[data-enzo-step]')].map(e => e.textContent), stop: !!document.querySelector('[data-enzo-stop]'), send: !!document.querySelector('[data-enzo-send]'), status: document.querySelector('[data-enzo-status]').textContent } : null; });
// Android finto (come run33): il tasto indietro chiama i listener di Capacitor
const capacitor = () => {
  const listeners = {};
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { addListener: (ev, cb) => { (listeners[ev] = listeners[ev] || []).push(cb); return Promise.resolve({ remove: () => {} }); }, exitApp: () => Promise.resolve(), minimizeApp: () => Promise.resolve() } } };
  window.__back = () => { (listeners.backButton || []).forEach(cb => cb({ canGoBack: false })); };
};

run({
  async 'pallino in Home → foglio con le 6 cose; orari del prossimo GP: passi, poi risposta in ora italiana con la fonte; Ferma; Esc'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 900);
    const bub = await p.evaluate(() => {
      const e = document.querySelector('[data-enzo-search]'), f = document.querySelector('#newsSearch');
      if (!e || !f) return null;
      const a = e.getBoundingClientRect(), r = f.getBoundingClientRect(), box = e.parentElement.getBoundingClientRect();
      return { tag: e.tagName, label: e.getAttribute('aria-label'), inside: a.left >= r.right - 1 && a.right <= box.right + 9 && a.top >= box.top - 8 && a.bottom <= box.bottom + 8, size: Math.round(a.width), face: !!e.querySelector('[data-live-orb="red"]'), placeholder: f.placeholder, floating: !!document.querySelector('[data-enzo-bubble]') };
    });
    await shot(p, '1-home');
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    const sheet = await p.evaluate(() => ({
      dialog: !!document.querySelector('[data-enzo][role="dialog"][aria-modal="true"]'),
      chips: [...document.querySelectorAll('[data-enzo-chip]')].filter(e => e.getBoundingClientRect().height > 0).map(e => e.getAttribute('data-enzo-chip')),
      face: !!document.querySelector('[data-enzo-ball] [data-live-orb="red"]'), title: (document.querySelector('[data-enzo-intro]') || {}).textContent,
      status: document.querySelector('[data-enzo-status]').textContent, bubble: false,
      nav: getComputedStyle(document.querySelector('[data-bottom-nav]')).opacity, focus: !!document.activeElement.closest('[data-enzo]'),
    }));
    const hi = await lastEnzo(p);
    await shot(p, '2-foglio');
    await p.fill('[data-enzo-input]', 'quando è la prossima gara'); await p.press('[data-enzo-input]', 'Enter');
    await w(p, 100);
    const t1 = await think(p);
    const early = await p.evaluate(() => !!document.querySelector('[data-enzo-card="gp"]'));
    await shot(p, '3-pensa');
    await w(p, 1300);
    const t2 = await think(p);
    const reply = await lastEnzo(p);
    const gp = await p.evaluate(() => ({ rows: [...document.querySelectorAll('[data-enzo-card="gp"] [data-enzo-session]')].map(e => e.textContent), src: [...document.querySelectorAll('[data-enzo-source]')].map(e => e.textContent) }));
    await shot(p, '4-orari');
    await tapSel(p, '[data-enzo-think-toggle]'); await w(p, 200);
    const t3 = await think(p);
    // Ferma: le notizie hanno 3 passi (750 ms): si ferma al primo o al secondo e la risposta non arriva
    await p.fill('[data-enzo-input]', 'ultime notizie'); await p.press('[data-enzo-input]', 'Enter');
    await p.click('[data-enzo-stop]', { timeout: 2000 });
    await w(p, 1200);
    const t4 = await think(p);
    const stopped = await p.evaluate(() => ({ news: !!document.querySelector('[data-enzo-card="news"]'), think: document.querySelectorAll('[data-enzo-think]').length }));
    await shot(p, '5-ferma');
    await p.keyboard.press('Escape'); await w(p, 600);
    const closed = await p.evaluate(() => ({ gone: !document.querySelector('[data-enzo]'), nav: getComputedStyle(document.querySelector('[data-bottom-nav]')).opacity, bubble: !!document.querySelector('[data-enzo-search]') }));
    await ctx.close();
    assert(bub && bub.tag === 'BUTTON' && bub.label === 'Chiedi a Enzo' && bub.inside && bub.size === 40 && bub.face && !bub.floating && bub.placeholder === 'Cerca o chiedi a Enzo…', 'pulsante tondo di Enzo dentro il campo di ricerca, con la sua faccia, nessun pallino che fluttua: ' + JSON.stringify(bub));
    assert(sheet.dialog && sheet.face && !sheet.bubble && sheet.nav === '0' && sheet.focus, 'foglio di Enzo (finestra con il fuoco dentro), pallino e barra nascosti: ' + JSON.stringify(sheet));
    assert(JSON.stringify(sheet.chips) === JSON.stringify(['Telemetria live', 'Fanta F1', 'Orari GP', 'News', 'Community', "Allega dall'app"]), 'le 6 cose che sa fare: ' + sheet.chips);
    assert(/Sono Enzo\. Purtroppo\./.test(sheet.title) && /sono Enzo/.test(hi) && sheet.status === 'di malavoglia • online', 'presentazione e saluto: ' + JSON.stringify([sheet.title, hi, sheet.status]));
    assert(t1 && t1.state === 'run' && t1.steps.length >= 1 && t1.steps.length < 3 && t1.stop && !t1.send && !early && t1.status === 'sta pensando, controvoglia', 'prima i passi, uno alla volta, con Ferma: ' + JSON.stringify(t1));
    assert(t2 && t2.state === 'done' && !t2.stop && t2.send, 'poi ha finito: ' + JSON.stringify(t2));
    assert(reply === 'Il prossimo è il GP di Singapore, a Marina Bay, weekend con la Sprint. Te li dico in ora italiana, così non mi svegli di notte.', 'risposta: ' + reply);
    // orari ufficiali di circuit-info.json (UTC) in ora italiana (CEST): FP1 08:30Z, SQ 12:30Z, SPRINT 09:00Z, QUALI 13:00Z, RACE 12:00Z
    assert(JSON.stringify(gp.rows) === JSON.stringify(['VEN9Prove libere 110:30 ora italiana', 'VEN9Qualifiche Sprint14:30 ora italiana', 'SAB10Sprint11:00 ora italiana', 'SAB10Qualifiche15:00 ora italiana', 'DOM11Gara14:00 ora italiana']), 'scheda del GP con giorno e ora italiana: ' + JSON.stringify(gp.rows));
    assert(JSON.stringify(gp.src) === JSON.stringify(["Fonte: calendario dell'app, orari ufficiali del weekend"]), 'fonte: ' + JSON.stringify(gp.src));
    assert(JSON.stringify(t3.steps) === JSON.stringify(["Passo 1Leggo il calendario dell'app", 'Passo 2Trovo il prossimo GP: GP di Singapore', 'Passo 3Converto in ora italiana']), 'i passi veri: ' + JSON.stringify(t3.steps));
    assert(t4 && t4.state === 'stopped' && t4.steps.length >= 1 && t4.steps.length < 3 && !stopped.news && t4.send && !t4.stop && stopped.think === 2, 'Ferma: tiene i passi fatti, niente risposta: ' + JSON.stringify([t4, stopped]));
    assert(closed.gone && closed.nav === '1' && closed.bubble, 'Esc chiude e tornano barra e pallino: ' + JSON.stringify(closed));
    assert(!errs.length, errs.join(' | '));
  },

  async 'tre tocchi lo aprono ancora; con Rimuovi animazioni niente pulsazione e passi subito; notizie con la fonte che apre l\'articolo; il fuoco resta dentro; indietro chiude'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED, reducedMotion: 'reduce', capacitor });
    await login(p); await w(p, 900);
    await triple(p);
    const opened = await p.evaluate(() => !!document.querySelector('[data-enzo][role="dialog"]'));
    let inside = true;
    for (let k = 0; k < 12; k++) { await p.keyboard.press('Tab'); inside = inside && await p.evaluate(() => !!document.activeElement.closest('[data-enzo]')); }
    await tapSel(p, '[data-enzo-chip="News"]'); await w(p, 250);
    const t = await think(p);
    const nw = await p.evaluate(() => ({ items: [...document.querySelectorAll('[data-enzo-card="news"] [data-enzo-news]')].map(e => e.textContent), src: [...document.querySelectorAll('[data-enzo-source]')].map(e => e.textContent) }));
    await shot(p, '6-notizie');
    await p.fill('[data-enzo-input]', 'mi dai la ricetta della carbonara?'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 250);
    const off = await lastEnzo(p);
    await tapSel(p, '[data-enzo-source="n6"]'); await w(p, 900);
    const article = await p.evaluate(() => ({ gone: !document.querySelector('[data-enzo]'), text: document.body.innerText.includes('Seconda frase da non leggere') }));
    await p.evaluate(() => window.__back()); await w(p, 700);
    await triple(p);
    const again = await p.evaluate(() => !!document.querySelector('[data-enzo]'));
    await p.evaluate(() => window.__back()); await w(p, 500);
    const backClosed = await p.evaluate(() => !document.querySelector('[data-enzo]') && !!document.querySelector('[data-enzo-search]'));
    await ctx.close();
    assert(opened, 'tre tocchi sulla scheda aprono Enzo');
    assert(inside, 'con Tab il fuoco resta dentro il foglio');
    assert(t && t.state === 'done', 'con Rimuovi animazioni la risposta arriva subito: ' + JSON.stringify(t));
    assert(nw.items.length === 3 && /^Notizia numero 6Team B&TTesto della notizia 6\.$/.test(nw.items[0]) && /^Notizia numero 4/.test(nw.items[2]), 'le 3 più recenti con autore e prima frase copiata: ' + JSON.stringify(nw.items));
    assert(JSON.stringify(nw.src) === JSON.stringify(['Fonte: notizia «Notizia numero 6»', 'Fonte: notizia «Notizia numero 5»', 'Fonte: notizia «Notizia numero 4»']), 'fonti: ' + JSON.stringify(nw.src));
    assert(off.startsWith('Questa non la so: chiedimi orari, classifiche, notizie o il Fanta.'), 'fuori tema: lo dice: ' + off);
    assert(article.gone && article.text, 'la fonte apre la notizia: ' + JSON.stringify(article));
    assert(again && backClosed, 'riaperto con i tre tocchi, il tasto indietro lo chiude: ' + JSON.stringify([again, backClosed]));
    assert(!errs.length, errs.join(' | '));
  },

  async 'campo di ricerca: scrivo "quando è la prossima gara", tocco il pulsante di Enzo → Enzo risponde; il campo resta com\'era; con campo vuoto Enzo si apre e basta'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED, reducedMotion: 'reduce' });
    await login(p); await w(p, 900);
    await p.fill('#newsSearch', 'quando è la prossima gara'); await w(p, 200);
    await tapSel(p, '[data-enzo-search]'); await w(p, 900);
    const r = await p.evaluate(() => ({ me: (document.querySelector('[data-enzo-msg="me"]') || {}).textContent, rows: document.querySelectorAll('[data-enzo-card="gp"] [data-enzo-session]').length, last: [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent }));
    await shot(p, '12-ricerca');
    await p.keyboard.press('Escape'); await w(p, 600);
    const field = await p.evaluate(() => document.querySelector('#newsSearch').value);
    await tapSel(p, '#newsSearch'); await p.fill('#newsSearch', ''); await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    const empty = await p.evaluate(() => ({ open: !!document.querySelector('[data-enzo]'), asked: !!document.querySelector('[data-enzo-msg="me"]') }));
    await ctx.close();
    assert(r.me === 'quando è la prossima gara' && r.rows === 5 && /Singapore/.test(r.last), 'la domanda scritta nel campo arriva a Enzo che risponde: ' + JSON.stringify(r));
    assert(field === 'quando è la prossima gara', 'il campo resta com\'era: ' + field);
    assert(empty.open && !empty.asked, 'campo vuoto: Enzo si apre senza domande: ' + JSON.stringify(empty));
    assert(!errs.length, errs.join(' | '));
  },

  // ---- job B (13/12): allegati dell'app, conti del Fanta, azioni con conferma ----
  async 'allegato "La mia squadra" → scheda "Enzo fa i conti" coi numeri veri della squadra; budget uguale a quello del Fanta; l\'allegato si toglie'(b) {
    const SQ = { drivers: ['russell', 'antonelli', 'stroll', 'perez', 'bottas'], teams: ['mercedes', 'audi'] };
    const USER = { name: 'Tester', email: 'a@b.it', about: { birth: null, follow: 2, fan: 'vivo' }, app2: { squad: { name: 'Squadra del Tester', ...SQ, boost: 'russell', paid: { drivers: { russell: 27.5, antonelli: 27.4, stroll: 3, perez: 3, bottas: 3.6 }, teams: { mercedes: 33, audi: 9.2 } }, gain: 0.4 }, squadBase: SQ } };
    const { ctx, p, errs } = await open(b, { seed: { addDocs: { ...SEED.addDocs, 'users/a@b.it': USER } } });
    await login(p); await w(p, 1500);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await tapSel(p, '[data-enzo-attach]'); await w(p, 250);
    const items = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-att-item]')].map(e => e.textContent));
    await tapSel(p, '[data-enzo-att-item="squad"]'); await w(p, 200);
    const chip = await p.evaluate(() => { const c = document.querySelector('[data-enzo-att-chip]'); return c ? c.textContent : null; });
    await shot(p, '7-allegato');
    await tapSel(p, '[data-enzo-send]'); await w(p, 3000);
    const calc = await p.evaluate(() => { const e = document.querySelector('[data-enzo-calc]'); return e ? { text: e.textContent, state: document.querySelector('[data-enzo-calc-state]').getAttribute('data-enzo-calc-state') } : null; });
    const me = await p.evaluate(() => (document.querySelector('[data-enzo-msg-att]') || {}).textContent);
    const chipGone = await p.evaluate(() => !document.querySelector('[data-enzo-att-chip]'));
    await shot(p, '8-conti');
    await p.fill('[data-enzo-input]', 'quanto budget mi resta'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 3000);
    const bud = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-calc]')].pop().textContent);
    await p.keyboard.press('Escape'); await w(p, 700);
    await tapSel(p, '[data-nav-tab="fanta"]'); await w(p, 1500);
    const left = await p.evaluate(() => document.querySelector('[data-budget-left]').textContent);
    await ctx.close();
    assert(JSON.stringify(items) === JSON.stringify(['La mia squadra', 'Classifica piloti', 'Classifica costruttori', 'Prossimo GP']), 'solo allegati dell\'app che esistono (niente notizia letta): ' + JSON.stringify(items));
    assert(chip && /La mia squadra/.test(chip), 'l\'allegato è un chip sopra il campo: ' + chip);
    assert(calc && calc.state === 'done', 'scheda dei conti scritta: ' + JSON.stringify(calc && calc.state));
    const rows = calc.text.split('\n'), num = s => parseFloat(s.replace('$', '').replace('M', ''));
    const mem = rows.slice(0, 7).map(r => r.match(/^(\S+)\s+\$([\d.]+)M → \$([\d.]+)M\s+([+-]?)\$([\d.]+)M$/));
    assert(mem.every(Boolean) && ['Russell', 'Antonelli', 'Stroll', 'Pérez', 'Bottas', 'Mercedes', 'Audi'].every((n, i) => mem[i][1] === n), 'una riga per ognuno dei 7 della squadra: ' + JSON.stringify(calc.text));
    assert(mem[0][2] === '27.5' && mem[0][4] + mem[0][5] === '+0.6' && mem[1][2] === '27.4' && mem[1][4] + mem[1][5] === '-0.5' && mem[5][2] === '33.0' && mem[5][4] + mem[5][5] === '+0.8', 'pagato dalla squadra salvata, oggi dal listino, differenza col segno: ' + JSON.stringify(calc.text));
    const paid = mem.reduce((s, m) => s + num(m[2]), 0), now = mem.reduce((s, m) => s + num(m[3]), 0);
    const tot = Object.fromEntries(rows.slice(8).map(r => r.split(/\s{2,}/)));
    assert(Math.abs(num(tot.pagato) - paid) < 0.051 && Math.abs(num(tot.oggi) - now) < 0.051 && Math.abs(num(tot.differenza) - (now - paid)) < 0.051, 'totali = somma delle righe: ' + calc.text);
    assert(me === 'La mia squadra', 'il tuo messaggio mostra l\'allegato: ' + me);
    assert(chipGone, 'dopo l\'invio il chip sparisce');
    const libero = bud.split('\n').find(r => /^libero/.test(r)).split(/\s+/)[1];
    assert(libero === left, 'budget che resta di Enzo = budget del Fanta: ' + libero + ' / ' + left);
    assert(!errs.length, errs.join(' | '));
  },

  async 'azioni: "crea una lega Amici" → scheda di conferma, niente prima di Conferma; Conferma → la lega c\'esiste e "1 su 20"; Annulla non fa niente; il nome si chiede se manca'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 1500);
    const leagues = () => p.evaluate(() => Object.entries(window.firebase.__fake.docs()).filter(([k]) => /^fanta\/lega-/.test(k)).map(([, v]) => v.name));
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await p.fill('[data-enzo-input]', 'crea una lega Amici'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1500);
    const card = await p.evaluate(() => { const c = document.querySelector('[data-enzo-action="league_create"]'); return c ? { text: c.textContent, state: c.getAttribute('data-enzo-action-state'), acts: (c.querySelector('[data-enzo-acts]') || {}).textContent, confirm: !!c.querySelector('[data-enzo-confirm]'), cancel: !!c.querySelector('[data-enzo-cancel]') } : null; });
    const before = await leagues();
    await shot(p, '9-conferma');
    await tapSel(p, '[data-enzo-confirm]'); await w(p, 1800);
    const after = await leagues();
    const done = await p.evaluate(() => { const c = document.querySelector('[data-enzo-action="league_create"]'); return { state: c.getAttribute('data-enzo-action-state'), acts: c.querySelector('[data-enzo-acts]').textContent, said: [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent, stored: Object.entries(localStorage).filter(([k]) => /bt-enzo-acts/.test(k)).map(([, v]) => v) }; });
    await shot(p, '10-fatto');
    await p.fill('[data-enzo-input]', 'crea una lega'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1500);
    const ask = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent);
    await p.fill('[data-enzo-input]', 'Zeta'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1500);
    const names = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-action="league_create"]')].pop().textContent);
    await p.evaluate(() => [...document.querySelectorAll('[data-enzo-cancel]')].pop().click()); await w(p, 600);
    const cancelled = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-action="league_create"]')].pop().getAttribute('data-enzo-action-state'));
    const final = await leagues();
    await ctx.close();
    assert(card && card.state === 'ask' && card.confirm && card.cancel && /Creo la lega «Amici»/.test(card.text) && card.acts === 'Azioni di oggi: 0 su 20', 'scheda: cosa succede, Conferma e Annulla, contatore: ' + JSON.stringify(card));
    assert(before.length === 0, 'prima di Conferma non esiste nessuna lega: ' + JSON.stringify(before));
    assert(JSON.stringify(after) === JSON.stringify(['Amici']), 'dopo Conferma la lega esiste: ' + JSON.stringify(after));
    assert(done.state === 'done' && done.acts === 'Azioni di oggi: 1 su 20' && /Il codice da dare agli amici è BT-/.test(done.said) && done.stored.length === 1 && JSON.parse(done.stored[0]).n === 1, 'fatto e contato: ' + JSON.stringify(done));
    assert(/Come la chiamiamo/.test(ask), 'senza nome lo chiede: ' + ask);
    assert(/Creo la lega «Zeta»/.test(names) && /1 su 20/.test(names), 'il nome scritto dopo diventa la scheda: ' + names);
    assert(cancelled === 'no' && JSON.stringify(final) === JSON.stringify(['Amici']), 'Annulla non crea niente: ' + JSON.stringify([cancelled, final]));
    assert(!errs.length, errs.join(' | '));
  },

  async 'azioni da ospite: la scheda dice che serve l\'accesso e ha "Accedi" al posto di Conferma; Accedi apre l\'accesso'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await w(p, 2600); await tapText(p, 'ENTRA COME OSPITE'); await w(p, 700); await skipTour(p); await w(p, 400);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await p.fill('[data-enzo-input]', 'crea una lega Amici'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1500);
    const card = await p.evaluate(() => { const c = document.querySelector('[data-enzo-action="league_create"]'); return c ? { state: c.getAttribute('data-enzo-action-state'), login: !!c.querySelector('[data-enzo-login]'), confirm: !!c.querySelector('[data-enzo-confirm]'), said: [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent } : null; });
    await shot(p, '11-ospite');
    await tapSel(p, '[data-enzo-login]'); await w(p, 900);
    const after = await p.evaluate(() => ({ enzo: !!document.querySelector('[data-enzo]'), auth: !!document.querySelector('#authEmail') }));
    await ctx.close();
    assert(card && card.state === 'login' && card.login && !card.confirm && /serve l'account/.test(card.said), 'ospite: serve l\'accesso, c\'è Accedi e non Conferma: ' + JSON.stringify(card));
    assert(!after.enzo && after.auth, 'Accedi chiude Enzo e apre l\'accesso: ' + JSON.stringify(after));
    assert(!errs.length, errs.join(' | '));
  },

  // ---- job C (13/12): la X chiude senza congedo; Enzo come il terminale del Box (solo admin) ----
  async 'la X chiude subito senza il congedo; scrivere "grazie" invece lo fa dire a Enzo, poi si chiude'(b) {
    const { CLOSING } = require('../../src/logic/enzo');
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 900);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await tapSel(p, '[data-enzo-close]'); await w(p, 120);
    const early = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-msg="enzo"]')].map(e => e.textContent));
    await w(p, 700);
    const x = await p.evaluate(() => ({ gone: !document.querySelector('[data-enzo]'), nav: getComputedStyle(document.querySelector('[data-bottom-nav]')).opacity }));
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await p.fill('[data-enzo-input]', 'grazie'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 400);
    const bye = await p.evaluate(() => ({ open: !!document.querySelector('[data-enzo]'), last: [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent }));
    await w(p, 7200);
    const after = await p.evaluate(() => !document.querySelector('[data-enzo]'));
    await ctx.close();
    assert(early.length === 1 && !CLOSING.some(c => early[0].includes(c)), 'con la X c\'è solo il saluto iniziale, nessun congedo: ' + JSON.stringify(early));
    assert(x.gone && x.nav === '1', 'la X chiude a subito e tornano barra e pulsante: ' + JSON.stringify(x));
    assert(bye.open && CLOSING.includes(bye.last), '"grazie" fa dire il congedo: ' + JSON.stringify(bye));
    assert(after, 'dopo il congedo si chiude');
    assert(!errs.length, errs.join(' | '));
  },

  async 'admin: "Terminale" tra le cose che so fare; stesse righe del terminale del Box (06); "esci"; il blocco dopo 5 errori vale anche nel terminale vero'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await p.evaluate(() => window.firebase.__fake.setDoc('admins/a@b.it', { ruolo: 'admin' }));   // prima dell'accesso: l'admin si legge lì
    await login(p); await w(p, 1500);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    const chips = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-chip]')].map(e => e.getAttribute('data-enzo-chip')));
    await tapSel(p, '[data-enzo-chip="Terminale"]'); await w(p, 400);
    const entered = await p.evaluate(() => ({ status: document.querySelector('[data-enzo-status]').textContent, card: !!document.querySelector('[data-enzo-term]'), boot: document.querySelectorAll('[data-enzo-term-line]').length, ig: !!document.querySelector('[data-enzo-term-ig]') }));
    await p.fill('[data-enzo-input]', '06'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 500);
    const enzoLines = await p.evaluate(() => [...[...document.querySelectorAll('[data-enzo-term]')].pop().querySelectorAll('[data-enzo-term-line]')].map(e => e.textContent));
    const noMe = await p.evaluate(() => document.querySelectorAll('[data-enzo-msg="me"]').length);
    await shot(p, '13-terminale');
    await p.fill('[data-enzo-input]', 'esci'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 500);
    const out = await p.evaluate(() => ({ status: document.querySelector('[data-enzo-status]').textContent, last: [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent }));
    await p.fill('[data-enzo-input]', 'terminale'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 400);
    const again = await p.evaluate(() => document.querySelector('[data-enzo-status]').textContent);
    await tapSel(p, '[data-enzo-chip="Terminale"]'); await w(p, 400);
    const chipOff = await p.evaluate(() => document.querySelector('[data-enzo-status]').textContent);
    // lo stesso codice nel terminale vero
    await p.keyboard.press('Escape'); await w(p, 700);
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 600);
    await tapSel(p, '[data-hack-open]'); await w(p, 1800);
    await p.fill('[data-hack-input]', '06'); await p.press('[data-hack-input]', 'Enter'); await w(p, 3500);
    const real = await p.evaluate(() => [...document.querySelectorAll('[data-hack-line] > span:nth-child(2)')].map(e => e.textContent));
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 700);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 700);   // dal Profilo alla Home
    // 5 codici sbagliati in Enzo → il terminale vero è bloccato
    await tapSel(p, '[data-nav-tab="home"]'); await w(p, 600);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await tapSel(p, '[data-enzo-chip="Terminale"]'); await w(p, 300);
    for (let k = 1; k <= 5; k++) { await p.fill('[data-enzo-input]', 'ZZZ' + k); await p.press('[data-enzo-input]', 'Enter'); await w(p, 250); }
    const lock = await p.evaluate(() => [...[...document.querySelectorAll('[data-enzo-term]')].pop().querySelectorAll('[data-enzo-term-line]')].map(e => e.textContent));
    await p.keyboard.press('Escape'); await w(p, 700);
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 600);
    await tapSel(p, '[data-hack-open]'); await w(p, 1500);
    const locked = await p.evaluate(() => document.querySelector('[data-hack-term]').getAttribute('data-hack-state'));
    await ctx.close();
    assert(chips.length === 7 && chips[6] === 'Terminale', 'admin: il riquadro Terminale c\'è: ' + chips);
    assert(entered.status === 'modalità terminale' && entered.card && entered.boot >= 6 && entered.ig, 'entra in modalità terminale: ' + JSON.stringify(entered));
    assert(enzoLines[0] === '> **' && enzoLines[1] === "ESEGUITO: ERRORI DELL'APP" && enzoLines[2] === 'ultimi errori registrati su questo telefono:', 'righe del codice 06 come nel terminale: ' + JSON.stringify(enzoLines));
    assert(noMe === 0, 'il codice non resta scritto nella chat');
    const tail = real.slice(real.length - enzoLines.length);
    assert(JSON.stringify(tail) === JSON.stringify(enzoLines), 'stesso testo di quello che scrive il terminale vero: ' + JSON.stringify([enzoLines, tail]));
    assert(out.status !== 'modalità terminale' && /terminale/i.test(out.last) && again === 'modalità terminale' && chipOff !== 'modalità terminale', '"esci", "terminale" e il riquadro di nuovo: ' + JSON.stringify([out, again, chipOff]));
    assert(lock[lock.length - 1] === 'FIREWALL ATTIVO: terminale chiuso per 30 s', 'al quinto sbagliato il blocco: ' + JSON.stringify(lock.slice(-3)));
    assert(locked === 'locked', 'il blocco fatto in Enzo vale anche nel terminale del Box: ' + locked);
    assert(!errs.length, errs.join(' | '));
  },

  async 'non admin: niente riquadro Terminale; "terminale" e i codici sono testo normale e Enzo non dice niente sui codici'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED, reducedMotion: 'reduce' });
    await login(p); await w(p, 900);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    const chips = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-chip]')].map(e => e.getAttribute('data-enzo-chip')));
    const said = [];
    for (const q of ['terminale', '06', 'PITWALL', '080824']) {
      await p.fill('[data-enzo-input]', q); await p.press('[data-enzo-input]', 'Enter'); await w(p, 500);
      said.push(await p.evaluate(() => ({ me: [...document.querySelectorAll('[data-enzo-msg="me"]')].pop().textContent, last: [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent, term: !!document.querySelector('[data-enzo-term]'), status: document.querySelector('[data-enzo-status]').textContent })));
    }
    const unlocks = await p.evaluate(() => localStorage.getItem('bt-unlocks'));
    await ctx.close();
    assert(chips.length === 6 && !chips.includes('Terminale'), 'niente riquadro: ' + chips);
    assert(said.every((x, i) => x.me === ['terminale', '06', 'PITWALL', '080824'][i] && !x.term && x.status !== 'modalità terminale' && x.last.startsWith('Questa non la so')), 'sono testo normale, risposta di sempre: ' + JSON.stringify(said));
    assert(!said.some(x => /codic|accesso|riservat|admin|firewall/i.test(x.last)), 'Enzo non parla di codici: ' + JSON.stringify(said.map(x => x.last)));
    assert(!unlocks || unlocks === '[]', 'nessuno sblocco: ' + unlocks);
    assert(!errs.length, errs.join(' | '));
  },

  async 'domanda che Enzo non sa: la chiede all\'AI (api/enzo-ai finta) con il gettone e il CONTEXT, senza email; risposta con "Risposta AI (Groq)" e il tasto della pagina; al limite lo dice; ospite senza AI'(b) {
    const calls = [];
    let reply = { ok: true, text: 'Senna ha vinto tre mondiali. Adesso lasciami dormire.', provider: 'Groq', go: 'fanta' };
    const routes = { 'https://bt-app-2.vercel.app/api/enzo-ai': async r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Content-Type, Authorization', 'access-control-allow-methods': 'POST, OPTIONS' } });
      calls.push({ auth: r.request().headers().authorization || '', body: r.request().postData() || '' });
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(reply) });
    } };
    const { ctx, p, errs } = await open(b, { seed: SEED, reducedMotion: 'reduce', routes });
    await login(p); await w(p, 900);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await p.fill('[data-enzo-input]', 'chi era Ayrton Senna?'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1200);
    const got = await p.evaluate(() => ({ src: [...document.querySelectorAll('[data-enzo-source]')].map(e => e.textContent), offer: (document.querySelector('[data-enzo-offer]') || {}).textContent || '', steps: [...document.querySelectorAll('[data-enzo-think]')].pop().getAttribute('data-enzo-think') }));
    const said = await lastEnzo(p);
    await shot(p, 'ai-risposta');
    reply = { ok: false, reason: 'limit' };
    await p.fill('[data-enzo-input]', 'e Alain Prost?'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1200);
    const limit = await lastEnzo(p);
    await p.fill('[data-enzo-input]', 'quando è la prossima gara'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 900);
    const n = calls.length;
    await ctx.close();
    const body = calls[0] ? JSON.parse(calls[0].body) : {};
    assert(calls.length >= 1 && /^Bearer fake-id-/.test(calls[0].auth), 'chiamata col gettone: ' + JSON.stringify(calls.map(c => c.auth)));
    assert(body.text === 'chi era Ayrton Senna?' && body.context && Array.isArray(body.context.news) && body.context.news[0].title === 'Notizia numero 6', 'testo e CONTEXT coi dati veri: ' + calls[0].body);
    assert(!/a@b\.it/.test(calls[0].body), 'niente email nella richiesta');
    assert(said === 'Senna ha vinto tre mondiali. Adesso lasciami dormire.', 'il testo dell\'AI nel fumetto di Enzo: ' + said);
    assert(got.src.includes('Risposta AI (Groq)') && got.src.includes('Dati: app Sector 4') && got.offer === 'Apri il Fanta' && got.steps === 'done', 'fonte AI e tasto: ' + JSON.stringify(got));
    assert(/60 cose/.test(limit), 'al limite lo dice: ' + limit);
    assert(n === 2, 'le domande che Enzo sa non vanno all\'AI: ' + n);
    assert(!errs.length, errs.join(' | '));
    // ospite: nessuna chiamata, la risposta onesta di sempre
    const calls0 = calls.length;
    const g = await open(b, { seed: SEED, reducedMotion: 'reduce', routes, welcome: true, init: () => { try { localStorage.setItem('bt_bt-entry', JSON.stringify('door')); } catch (e) {} } });
    await tapSel(g.p, '[data-door-guest]'); await w(g.p, 900);
    await skipTour(g.p); await w(g.p, 700);
    const hasSearch = await g.p.evaluate(() => !!document.querySelector('[data-enzo-search]'));
    assert(hasSearch, 'ospite in Home col campo di Enzo');
    await tapSel(g.p, '[data-enzo-search]'); await w(g.p, 700);
    await g.p.fill('[data-enzo-input]', 'chi era Ayrton Senna?'); await g.p.press('[data-enzo-input]', 'Enter'); await w(g.p, 900);
    const gs = await lastEnzo(g.p);
    await g.ctx.close();
    assert(gs.startsWith('Questa non la so'), 'ospite: senza AI: ' + gs);
    assert(calls.length === calls0, 'ospite: nessuna chiamata all\'AI');
  },
});
