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

// 19/12: Wikipedia (it) finta. WIKI_NONE = nessun risultato (la domanda passa all'AI come prima); wikiRoutes(fix) = pagine di prova.
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, OPTIONS' };
const wikiRoutes = (fix, hits) => ({
  'https://it.wikipedia.org/**': async r => {
    const req = r.request(), u = new URL(req.url());
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (hits) hits.push(u.pathname + u.search);
    if (u.pathname === '/w/rest.php/v1/search/page') { const q = u.searchParams.get('q'); return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ pages: (fix && fix.search && fix.search[q]) || [] }) }); }
    const key = decodeURIComponent(u.pathname.replace('/api/rest_v1/page/summary/', ''));
    const sum = fix && fix.summary && fix.summary[key];
    return sum ? r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(sum) }) : r.fulfill({ status: 404, headers: CORS, body: '{}' });
  },
});
const WIKI_NONE = wikiRoutes(null);
const WIKI_FIX = {
  search: { Senna: [{ title: 'Ayrton Senna', key: 'Ayrton_Senna', description: 'pilota automobilistico brasiliano' }], Leclerc: [{ title: 'Charles Leclerc', key: 'Charles_Leclerc', description: 'pilota automobilistico monegasco' }] },
  summary: {
    Ayrton_Senna: { type: 'standard', title: 'Ayrton Senna', extract: 'Ayrton Senna da Silva è stato un pilota automobilistico brasiliano. Detiene tre titoli mondiali di Formula 1. Frase tre. Frase quattro che non entra.', content_urls: { mobile: { page: 'https://it.m.wikipedia.org/wiki/Ayrton_Senna' } } },
    Charles_Leclerc: { type: 'standard', title: 'Charles Leclerc', extract: 'Charles Leclerc è un pilota automobilistico monegasco.', content_urls: { mobile: { page: 'https://it.m.wikipedia.org/wiki/Charles_Leclerc' } } },
  },
};
const PILOTI = [
  { id: 'p1', name: 'Andrea Kimi Antonelli', team: 'MERCEDES', position: 1, points: 302 },
  { id: 'p5', name: 'Charles Leclerc', team: 'FERRARI', position: 5, points: 179 },
];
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

  async 'admin: nessun riquadro Terminale; un codice scritto a Enzo (06) si esegue con le stesse righe del terminale del Box; il resto è un messaggio normale e non fa bloccare; 080824 apre il pannello; il diag dell\'AI come passi'(b) {
    const calls = [];
    const routes = { ...WIKI_NONE, 'https://bt-app-2.vercel.app/api/enzo-ai*': async r => {
      const m = r.request().method();
      if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Content-Type, Authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' } });
      if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, models: [] }) });
      calls.push(r.request().postData() || '');
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: false, reason: 'none', diag: ['Groq (llama-3.1-8b-instant): http 404 model not found', 'Cloudflare: no-key'] }) });
    } };
    const { ctx, p, errs } = await open(b, { seed: { ...SEED, admin: true }, routes, reducedMotion: 'reduce' });
    await login(p); await w(p, 1500);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    const chips = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-chip]')].map(e => e.getAttribute('data-enzo-chip')));
    await p.fill('[data-enzo-input]', '06'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 500);
    const enzoLines = await p.evaluate(() => [...[...document.querySelectorAll('[data-enzo-term]')].pop().querySelectorAll('[data-enzo-term-line]')].map(e => e.textContent));
    const noMe = await p.evaluate(() => document.querySelectorAll('[data-enzo-msg="me"]').length);
    const status = await p.evaluate(() => document.querySelector('[data-enzo-status]').textContent);
    await shot(p, '13-codice-in-enzo');
    // frasi e codici sbagliati: messaggi normali (all'AI finta), mai un blocco
    const said = [];
    for (const q of ['terminale', 'esci', 'ZZZ1', 'ZZZ2', 'ZZZ3', 'ZZZ4', 'ZZZ5', 'ZZZ6']) {
      await p.fill('[data-enzo-input]', q); await p.press('[data-enzo-input]', 'Enter'); await w(p, 450);
      said.push(await p.evaluate(() => ({ me: [...document.querySelectorAll('[data-enzo-msg="me"]')].pop().textContent, last: [...document.querySelectorAll('[data-enzo-msg="enzo"]')].pop().textContent })));
    }
    const diag = await p.evaluate(() => { const t = [...document.querySelectorAll('[data-enzo-think]')].pop(); return { state: t.getAttribute('data-enzo-think'), steps: [...t.querySelectorAll('[data-enzo-step]')].map(e => e.textContent) }; });
    await shot(p, '14-diag');
    // lo stesso codice nel terminale vero: stesse righe, e nessun blocco dovuto alle frasi scritte a Enzo
    await p.keyboard.press('Escape'); await w(p, 700);
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 600);
    await tapSel(p, '[data-hack-open]'); await w(p, 1800);
    const stateBefore = await p.evaluate(() => document.querySelector('[data-hack-term]').getAttribute('data-hack-state'));
    await p.fill('[data-hack-input]', '06'); await p.press('[data-hack-input]', 'Enter'); await w(p, 3500);
    const real = await p.evaluate(() => [...document.querySelectorAll('[data-hack-line] > span:nth-child(2)')].map(e => e.textContent));
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 700);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 700);   // dal Profilo alla Home
    // il codice admin scritto a Enzo apre il pannello
    await tapSel(p, '[data-nav-tab="home"]'); await w(p, 600);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await p.fill('[data-enzo-input]', '080824'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 2600);
    const opened = await p.evaluate(() => [...document.querySelectorAll('button')].some(x => x.textContent.trim() === 'NOTIFICHE') && !document.querySelector('[data-enzo]'));
    await ctx.close();
    assert(chips.length === 6 && !chips.includes('Terminale'), 'niente riquadro Terminale: ' + chips);
    assert(enzoLines[0] === '> **' && enzoLines[1] === "ESEGUITO: ERRORI DELL'APP" && enzoLines[2] === 'ultimi errori registrati su questo telefono:', 'righe del codice 06 come nel terminale: ' + JSON.stringify(enzoLines));
    assert(noMe === 0 && status !== 'modalità terminale', 'il codice non resta scritto nella chat e non c\'è una modalità: ' + status);
    assert(said.every((x, i) => x.me === ['terminale', 'esci', 'ZZZ1', 'ZZZ2', 'ZZZ3', 'ZZZ4', 'ZZZ5', 'ZZZ6'][i] && x.last.startsWith('Questa non la so')), 'messaggi normali, nessun blocco: ' + JSON.stringify(said));
    assert(calls.length === 8, 'le 8 frasi vanno all\'AI: ' + calls.length);
    assert(diag.steps.some(x => x.endsWith('Groq (llama-3.1-8b-instant): http 404 model not found')) && diag.steps.some(x => x.endsWith('Cloudflare: no-key')), 'il diag tra i passi: ' + JSON.stringify(diag));
    assert(stateBefore !== 'locked', 'il terminale vero non è bloccato: ' + stateBefore);
    const tail = real.slice(real.length - enzoLines.length);
    assert(JSON.stringify(tail) === JSON.stringify(enzoLines), 'stesso testo di quello che scrive il terminale vero: ' + JSON.stringify([enzoLines, tail]));
    assert(opened, '080824 scritto a Enzo apre il pannello admin');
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
    const routes = { ...WIKI_NONE, 'https://bt-app-2.vercel.app/api/enzo-ai*': async r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Content-Type, Authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' } });
      if (r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, models: [] }) });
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

  async 'selettore del modello: senza Premium i modelli hanno il lucchetto e aprono la pagina Premium; Esc chiude solo il menu; con Premium scelgo Groq e l\'API finta riceve model; la scelta resta; Gemini nascosto ai minorenni'(b) {
    const posts = [];
    const MODELS = [{ id: 'groq', name: 'Groq', model: 'Llama 3.1 8B', adult: false }, { id: 'cloudflare', name: 'Cloudflare', model: 'Llama 3.3 70B', adult: false }, { id: 'gemini', name: 'Gemini', model: '3.5 Flash-Lite', adult: true }];
    const routes = { ...WIKI_NONE, 'https://bt-app-2.vercel.app/api/enzo-ai*': async r => {
      const m = r.request().method();
      const h = { 'access-control-allow-origin': '*' };
      if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...h, 'access-control-allow-headers': 'Content-Type, Authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' } });
      if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify({ ok: true, models: MODELS }) });
      posts.push(JSON.parse(r.request().postData() || '{}'));
      await r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify({ ok: true, text: 'Risposta finta.', provider: 'Groq' }) });
    } };
    const menuItems = p => p.evaluate(() => [...document.querySelectorAll('[data-enzo-models] [role="menuitemradio"]')].map(e => ({ id: e.getAttribute('data-enzo-model'), on: e.getAttribute('aria-checked'), lock: !!e.querySelector('[data-enzo-model-lock]'), text: e.textContent })));
    const pill = p => p.evaluate(() => { const e = document.querySelector('[data-enzo-model-btn]'); return e ? { text: e.textContent, label: e.getAttribute('aria-label'), exp: e.getAttribute('aria-expanded'), popup: e.getAttribute('aria-haspopup'), left: e.getBoundingClientRect().right <= document.querySelector('[data-enzo-send],[data-enzo-stop]').getBoundingClientRect().left + 1 } : null; });
    // senza Premium
    const f = await open(b, { seed: SEED, routes, reducedMotion: 'reduce' });
    await login(f.p); await w(f.p, 1200);
    await tapSel(f.p, '[data-enzo-search]'); await w(f.p, 900);
    const pillFree = await pill(f.p);
    await tapSel(f.p, '[data-enzo-model-btn]'); await w(f.p, 250);
    const menuFree = await menuItems(f.p);
    const role = await f.p.evaluate(() => ({ menu: !!document.querySelector('[data-enzo-models][role="menu"]'), groups: [...document.querySelectorAll('[data-enzo-model-group]')].map(e => e.textContent), seps: document.querySelectorAll('[data-enzo-models] [role="separator"]').length }));
    await shot(f.p, '15-modelli');
    await f.p.keyboard.press('Escape'); await w(f.p, 250);
    const afterEsc = await f.p.evaluate(() => ({ menu: !!document.querySelector('[data-enzo-models]'), enzo: !!document.querySelector('[data-enzo]') }));
    await tapSel(f.p, '[data-enzo-model-btn]'); await w(f.p, 250);
    await tapSel(f.p, '[data-enzo-model="groq"]'); await w(f.p, 900);
    const premiumPage = await f.p.evaluate(() => ({ sheet: !!document.querySelector('[data-premium-sheet]'), enzo: !!document.querySelector('[data-enzo]') }));
    await f.ctx.close();
    // con Premium (utente col Premium scritto dal server)
    const USER = { name: 'Tester', email: 'a@b.it', about: { birth: 1990, birthDate: '1990-05-01', follow: 2, fan: 'vivo' }, isPremium: true, plan: 'stagione', premiumSource: 'stripe', premiumUntil: Date.parse('2030-01-01T00:00:00Z') };
    const g = await open(b, { seed: { addDocs: { ...SEED.addDocs, 'users/a@b.it': USER } }, routes, reducedMotion: 'reduce' });
    await login(g.p); await w(g.p, 1500);
    await tapSel(g.p, '[data-enzo-search]'); await w(g.p, 900);
    await tapSel(g.p, '[data-enzo-model-btn]'); await w(g.p, 250);
    const menuPrem = await menuItems(g.p);
    await tapSel(g.p, '[data-enzo-model="groq"]'); await w(g.p, 250);
    const pillPrem = await pill(g.p);
    const pref1 = await g.p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('bt_bt-enzo-model:')).map(k => [k, JSON.parse(localStorage.getItem(k))]));
    await g.p.fill('[data-enzo-input]', 'chi era Ayrton Senna?'); await g.p.press('[data-enzo-input]', 'Enter'); await w(g.p, 1000);
    await tapSel(g.p, '[data-enzo-model-btn]'); await w(g.p, 250);
    await tapSel(g.p, '[data-enzo-model="auto"]'); await w(g.p, 250);
    await g.p.fill('[data-enzo-input]', 'e Alain Prost?'); await g.p.press('[data-enzo-input]', 'Enter'); await w(g.p, 1000);
    const pref = await g.p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('bt_bt-enzo-model:')).map(k => [k, JSON.parse(localStorage.getItem(k))]));
    await g.ctx.close();
    // minorenne con Premium: niente Gemini nel menu
    const KID = { ...USER, about: { birth: 2012, birthDate: '2012-01-01', follow: 2, fan: 'vivo' } };
    const k = await open(b, { seed: { addDocs: { ...SEED.addDocs, 'users/a@b.it': KID } }, routes, reducedMotion: 'reduce' });
    await login(k.p); await w(k.p, 1500);
    await tapSel(k.p, '[data-enzo-search]'); await w(k.p, 900);
    await tapSel(k.p, '[data-enzo-model-btn]'); await w(k.p, 250);
    const menuKid = await menuItems(k.p);
    await k.ctx.close();
    assert(pillFree && pillFree.text.trim() === 'Auto' && pillFree.popup === 'menu' && pillFree.exp === 'false' && pillFree.left, 'pillola "Auto" a sinistra di Invia: ' + JSON.stringify(pillFree));
    assert(menuFree.map(x => x.id).join() === 'auto,groq,cloudflare' && menuFree[0].on === 'true' && !menuFree[0].lock && menuFree.slice(1).every(x => x.lock && x.on === 'false'), 'senza Premium: Automatico scelto, gli altri col lucchetto: ' + JSON.stringify(menuFree));
    assert(role.menu && role.groups.join() === 'Groq,Cloudflare' && role.seps === 2, 'menu con gruppi e separatori: ' + JSON.stringify(role));
    assert(!afterEsc.menu && afterEsc.enzo, 'Esc chiude solo il menu: ' + JSON.stringify(afterEsc));
    assert(premiumPage.sheet && !premiumPage.enzo, 'senza Premium un modello apre la pagina Premium: ' + JSON.stringify(premiumPage));
    assert(menuPrem.map(x => x.id).join() === 'auto,groq,cloudflare,gemini' && menuPrem.every(x => !x.lock), 'con Premium e maggiorenne: niente lucchetti, c\'è Gemini: ' + JSON.stringify(menuPrem));
    assert(pillPrem && pillPrem.text.trim() === 'Groq' && /Groq/.test(pillPrem.label), 'la pillola dice Groq: ' + JSON.stringify(pillPrem));
    assert(posts.length === 2 && posts[0].model === 'groq' && !('model' in posts[1]), 'l\'API finta riceve model "groq", poi con Automatico niente: ' + JSON.stringify(posts.map(x => x.model)));
    assert(pref1.length === 1 && pref1[0][1] === 'groq', 'scelta salvata per account: ' + JSON.stringify(pref1));
    assert(pref.length === 1 && pref[0][1] === '', 'scelta salvata per account (ora Automatico): ' + JSON.stringify(pref));
    assert(menuKid.map(x => x.id).join() === 'auto,groq,cloudflare', 'ai minorenni niente Gemini: ' + JSON.stringify(menuKid));
  },
  // ---- job E (13/12): pollice su/giù, evidenziare senza coprire, altezza regolabile ----
  async 'pollice giù con motivo → documento shared/bt-feedback con kind enzo (domanda e risposta tagliate); un voto per risposta; l\'admin lo vede nel Pannello (FEEDBACK) con l\'etichetta Enzo'(b) {
    const { ctx, p, errs } = await open(b, { seed: { ...SEED, admin: true } });
    await login(p); await w(p, 1200);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    await p.fill('[data-enzo-input]', 'quando è la prossima gara'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 3000);
    const aria = await p.evaluate(() => ({ up: document.querySelector('[data-enzo-rate="up"]').getAttribute('aria-label'), down: document.querySelector('[data-enzo-rate="down"]').getAttribute('aria-label'), pressed: document.querySelector('[data-enzo-rate="down"]').getAttribute('aria-pressed') }));
    await tapSel(p, '[data-enzo-rate="down"]'); await w(p, 300);
    const form = await p.evaluate(() => ({ pressed: document.querySelector('[data-enzo-rate="down"]').getAttribute('aria-pressed'), ph: (document.querySelector('[data-enzo-rate-reason]') || {}).placeholder, max: (document.querySelector('[data-enzo-rate-reason]') || {}).maxLength, note: /Insieme al voto mandiamo la domanda e la risposta/.test((document.querySelector('[data-enzo-rate-form]') || {}).textContent || '') }));
    await p.fill('[data-enzo-rate-reason]', 'Non mi serve così'); await tapSel(p, '[data-enzo-rate-send]'); await w(p, 600);
    const after = await p.evaluate(() => ({ thanks: (document.querySelector('[data-enzo-rate-thanks]') || {}).textContent, buttons: document.querySelectorAll('[data-enzo-rate]').length, docs: Object.entries(window.firebase.__fake.docs()).filter(([k]) => k.startsWith('shared/bt-feedback-')).map(([, v]) => v) }));
    await p.fill('[data-enzo-input]', '080824'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 2600);
    await p.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'FEEDBACK').click(); });
    await w(p, 900);
    const row = await p.evaluate(() => { const r = document.querySelector('[data-admin-feedback-row="down"]'); return r ? r.textContent : ''; });
    await ctx.close();
    assert(aria.up === 'Risposta utile' && aria.down === 'Risposta non utile' && aria.pressed === 'false', 'etichette dei pollici: ' + JSON.stringify(aria));
    assert(form.pressed === 'true' && form.ph === 'Perché? (facoltativo)' && form.max === 300 && form.note, 'campo del motivo: ' + JSON.stringify(form));
    assert(after.thanks === 'Grazie, lo dico a chi mi ha programmato.' && after.buttons === 0, 'ringraziamento e niente secondo voto: ' + JSON.stringify(after));
    assert(after.docs.length === 1, 'un documento: ' + after.docs.length);
    const d = after.docs[0];
    assert(d.kind === 'enzo' && d.rating === 'down' && d.reason === 'Non mi serve così' && d.provider === 'app' && d.intent && /prossima gara/.test(d.question) && d.answer.length > 5 && d.answer.length <= 500 && d.question.length <= 500 && typeof d.t === 'number' && d.user, 'campi del voto: ' + JSON.stringify(d));
    assert(/Enzo/.test(row) && /Non utile/.test(row) && /Non mi serve così/.test(row), 'riga nel Pannello admin: ' + row);
    assert(!errs.length, errs.join(' | '));
  },

  async 'altezza del foglio: maniglia con tocco (92 → 40 → 65), trascinamento e frecce con altezze a scatto, ricordata alla riapertura; campo visibile e lista sempre in fondo'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 1200);
    const st = () => p.evaluate(() => { const s = document.querySelector('[data-enzo]').getBoundingClientRect(), i = document.querySelector('[data-enzo-input]').getBoundingClientRect(), H = window.innerHeight, l = document.querySelector('[data-enzo-list]'); return { r: Math.round(s.height / H * 100), inputIn: i.top >= s.top && i.bottom <= H + 1, msgIn: l.scrollTop + l.clientHeight >= l.scrollHeight - 2 && l.getBoundingClientRect().bottom <= i.top + 1 }; });
    const handle = async () => { const h = await p.evaluate(() => { const r = document.querySelector('[data-enzo-handle]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); return h; };
    await tapSel(p, '[data-enzo-search]'); await w(p, 800);
    await p.fill('[data-enzo-input]', 'quando è la prossima gara'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 3000);
    const label = await p.evaluate(() => { const h = document.querySelector('[data-enzo-handle]'); return h.tagName + '|' + h.getAttribute('aria-label'); });
    const s0 = await st();
    await tapSel(p, '[data-enzo-handle]'); await w(p, 500); const s1 = await st();
    await tapSel(p, '[data-enzo-handle]'); await w(p, 500); const s2 = await st();
    // trascino la maniglia verso l'alto fino quasi in cima: scatta a 92
    const h = await handle();
    await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x, h.y - 60, { steps: 4 }); await p.mouse.move(h.x, h.y - 300, { steps: 6 }); await p.mouse.up(); await w(p, 500);
    const s3 = await st();
    // trascino in basso fino al fondo: scatta a 40
    const h2 = await handle();
    await p.mouse.move(h2.x, h2.y); await p.mouse.down(); await p.mouse.move(h2.x, h2.y + 80, { steps: 4 }); await p.mouse.move(h2.x, h2.y + 600, { steps: 6 }); await p.mouse.up(); await w(p, 500);
    const s4 = await st();
    await p.focus('[data-enzo-handle]'); await p.keyboard.press('ArrowUp'); await w(p, 400); const s5 = await st();
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await w(p, 400); const s6 = await st();
    await p.keyboard.press('ArrowUp'); await w(p, 300);   // 65
    await p.keyboard.press('Escape'); await w(p, 700);
    await tapSel(p, '[data-enzo-search]'); await w(p, 900);
    const s7 = await st();
    await ctx.close();
    assert(label === 'BUTTON|Cambia altezza di Enzo', 'la maniglia è un bottone: ' + label);
    assert(s0.r >= 90 && s0.r <= 94, 'di serie 92%: ' + JSON.stringify(s0));
    assert(Math.abs(s1.r - 40) <= 2 && Math.abs(s2.r - 65) <= 2, 'il tocco gira: ' + s1.r + ' ' + s2.r);
    assert(Math.abs(s3.r - 92) <= 2 && Math.abs(s4.r - 40) <= 2, 'trascinamento a scatti: ' + s3.r + ' ' + s4.r);
    assert(Math.abs(s5.r - 65) <= 2 && Math.abs(s6.r - 40) <= 2, 'frecce: ' + s5.r + ' ' + s6.r);
    assert(Math.abs(s7.r - 65) <= 2, 'ricordata alla riapertura: ' + s7.r);
    assert([s0, s1, s2, s3, s4, s5, s6].every(x => x.inputIn && x.msgIn), 'campo visibile e lista sempre in fondo: ' + JSON.stringify([s0, s1, s2, s3, s4, s5, s6]));
    assert(!errs.length, errs.join(' | '));
  },

  async 'pezzo evidenziato: il foglio si ripiega in una barra sul bordo lontano, non copre il pezzo (riquadri), il pezzo sta nel posto libero; "Riapri" riporta l\'altezza di prima'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 1200);
    await tapSel(p, '[data-enzo-search]'); await w(p, 800);
    const before = await p.evaluate(() => Math.round(document.querySelector('[data-enzo]').getBoundingClientRect().height));
    await tapSel(p, '[data-enzo-chip="Fanta F1"]'); await w(p, 2200);
    const m = await p.evaluate(() => {
      const bar = document.querySelector('[data-enzo-bar]'), sp = document.querySelector('[data-enzo-spot]'), sh = document.querySelector('[data-enzo]');
      if (!bar || !sp) return null;
      const b = sh.getBoundingClientRect(), s = sp.getBoundingClientRect(), H = window.innerHeight;
      const lst = document.querySelector('[data-enzo-list]');
      return { dock: sh.getAttribute('data-enzo-dock'), bar: { t: b.top, b: b.bottom, h: b.height }, spot: { t: s.top, b: s.bottom }, H, apart: s.bottom <= b.top || s.top >= b.bottom, inView: s.top >= 0 && s.bottom <= H, hidden: lst.getBoundingClientRect().height === 0, text: bar.textContent, reopen: !!document.querySelector('[data-enzo-reopen]') };
    });
    await tapSel(p, '[data-enzo-reopen]'); await w(p, 700);
    const after = await p.evaluate(() => ({ h: Math.round(document.querySelector('[data-enzo]').getBoundingClientRect().height), dock: document.querySelector('[data-enzo]').getAttribute('data-enzo-dock'), spot: !!document.querySelector('[data-enzo-spot]'), input: !!document.querySelector('[data-enzo-input]').getClientRects().length }));
    await ctx.close();
    assert(m, 'barra e anello presenti');
    assert(m.apart && m.inView, 'la barra non copre il pezzo: ' + JSON.stringify(m));
    assert(m.bar.h < 80 && m.hidden && /Riapri/.test(m.text), 'barra compatta con "Riapri": ' + JSON.stringify(m));
    assert(after.h === before && after.dock === 'sheet' && !after.spot && after.input, 'Riapri riporta il foglio com\'era: ' + JSON.stringify({ before, after }));
    assert(!errs.length, errs.join(' | '));
  },
  async 'chi era Senna: risposta da Wikipedia (testo intero, fonte CC BY-SA col link) senza chiamare l\'AI; chi è Leclerc: Wikipedia + riga dei dati dell\'app; Wikipedia giù: passa all\'AI'(b) {
    const ai = [], hits = [];
    let aiReply = { ok: true, text: 'Leclerc? Un monegasco veloce.', provider: 'Groq' };
    const aiRoute = { 'https://bt-app-2.vercel.app/api/enzo-ai*': async r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Content-Type, Authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' } });
      if (r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, models: [] }) });
      ai.push(r.request().postData() || '');
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(aiReply) });
    } };
    let wiki = wikiRoutes(WIKI_FIX, hits);
    const routes = { ...aiRoute, 'https://it.wikipedia.org/**': (r) => wiki['https://it.wikipedia.org/**'](r) };
    const { ctx, p, errs } = await open(b, { seed: { addDocs: { ...SEED.addDocs, 'shared/bt-piloti': { __arr: PILOTI } } }, reducedMotion: 'reduce', routes });
    await login(p); await w(p, 900);
    await tapSel(p, '[data-enzo-search]'); await w(p, 700);
    const read = async () => { await p.evaluate(() => { const t = [...document.querySelectorAll('[data-enzo-think-toggle]')].pop(); if (t && t.getAttribute('aria-expanded') !== 'true') t.click(); }); await w(p, 200); return readNow(); };
    const readNow = () => p.evaluate(() => ({ src: [...document.querySelectorAll('[data-enzo-source]')].map(e => ({ t: e.textContent, url: e.getAttribute('data-enzo-url') })), steps: [...document.querySelectorAll('[data-enzo-step]')].map(e => e.textContent) }));
    await p.fill('[data-enzo-input]', 'chi era Senna?'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1500);
    const senna = await lastEnzo(p), sSrc = await read(), aiAfterSenna = ai.length;
    await shot(p, 'wiki-senna');
    await p.fill('[data-enzo-input]', 'chi è Leclerc'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1500);
    const lec = await lastEnzo(p), lSrc = await read();
    await shot(p, 'wiki-leclerc');
    wiki = wikiRoutes(null, null);
    await p.fill('[data-enzo-input]', 'chi era Niki Lauda'); await p.press('[data-enzo-input]', 'Enter'); await w(p, 1500);
    const down = await lastEnzo(p);
    await ctx.close();
    assert(/^Ayrton Senna da Silva è stato un pilota automobilistico brasiliano\. Detiene tre titoli mondiali di Formula 1\. Frase tre\.$/.test(senna), 'testo di Wikipedia a frasi intere: ' + senna);
    assert(aiAfterSenna === 0, 'nessuna chiamata all\'AI per Senna: ' + aiAfterSenna);
    assert(sSrc.src.some(x => x.t === 'Fonte: Wikipedia (CC BY-SA)' && x.url === 'https://it.m.wikipedia.org/wiki/Ayrton_Senna') && !sSrc.src.some(x => /Dati: app/.test(x.t)), 'fonte con il link: ' + JSON.stringify(sSrc.src));
    assert(sSrc.steps.some(x => /Cerco su Wikipedia/.test(x)), 'passo vero: ' + sSrc.steps);
    assert(/^Charles Leclerc è un pilota automobilistico monegasco\.\s*Nel 2026 su Sector 4: 5° con 179 pt/.test(lec), 'Wikipedia + dati dell\'app: ' + lec);
    assert(lSrc.src.some(x => /Wikipedia \(CC BY-SA\)/.test(x.t)) && lSrc.src.some(x => x.t === 'Dati: app Sector 4'), 'due fonti: ' + JSON.stringify(lSrc.src));
    assert(down === 'Leclerc? Un monegasco veloce.' && ai.length === 1, 'Wikipedia senza risultati: risponde l\'AI: ' + down + ' / ' + ai.length);
    assert(hits.some(h => /search\/page\?q=Senna&limit=5/.test(h)) && hits.some(h => /summary\/Ayrton_Senna/.test(h)), 'le due chiamate a Wikipedia: ' + hits);
    assert(!errs.length, errs.join(' | '));
  },
});
