// 13/12 (disegno nuovo di Edoardo): Enzo nel foglio dal basso, con il pallino in Home e i tre tocchi. Risponde solo con i
// dati veri dell'app (src/logic/enzo-brain.js): prima i passi veri ("Sto pensando…"), poi la risposta con la fonte;
// "Ferma" si ferma e tiene quello che c'è; Esc e il tasto indietro chiudono. src/ui/guida.jsx, src/App.jsx.
// Uso: node test/build-test.js && node test/e2e/run157-enzo.js   (foto in test/logs/run157/)
const path = require('path');
const fs = require('fs');
const { open, w, tapSel, login, assert, run } = require('./helpers');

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
      const e = document.querySelector('[data-enzo-bubble]'), n = document.querySelector('[data-bottom-nav]');
      if (!e || !n) return null;
      const a = e.getBoundingClientRect(), r = n.getBoundingClientRect();
      return { tag: e.tagName, label: e.getAttribute('aria-label'), above: a.bottom <= r.top + 1 && a.bottom > r.top - 60, right: a.left > innerWidth / 2 && innerWidth - a.right < 30, face: !!e.querySelector('[data-live-orb="red"]'), pulse: getComputedStyle(e.querySelector('.bt-enzo-pulse')).animationName };
    });
    await shot(p, '1-home');
    await tapSel(p, '[data-enzo-bubble]'); await w(p, 700);
    const sheet = await p.evaluate(() => ({
      dialog: !!document.querySelector('[data-enzo][role="dialog"][aria-modal="true"]'),
      chips: [...document.querySelectorAll('[data-enzo-chip]')].filter(e => e.getBoundingClientRect().height > 0).map(e => e.getAttribute('data-enzo-chip')),
      face: !!document.querySelector('[data-enzo-ball] [data-live-orb="red"]'), title: (document.querySelector('[data-enzo-intro]') || {}).textContent,
      status: document.querySelector('[data-enzo-status]').textContent, bubble: !!document.querySelector('[data-enzo-bubble]'),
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
    const closed = await p.evaluate(() => ({ gone: !document.querySelector('[data-enzo]'), nav: getComputedStyle(document.querySelector('[data-bottom-nav]')).opacity, bubble: !!document.querySelector('[data-enzo-bubble]') }));
    await ctx.close();
    assert(bub && bub.tag === 'BUTTON' && bub.label === 'Apri Enzo' && bub.above && bub.right && bub.face && bub.pulse !== 'none', 'pallino di Enzo in basso a destra sopra la barra, con la sua faccia, che pulsa: ' + JSON.stringify(bub));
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
    const pulse = await p.evaluate(() => { const e = document.querySelector('[data-enzo-bubble] .bt-enzo-pulse'); return e ? getComputedStyle(e).animationName : null; });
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
    const backClosed = await p.evaluate(() => !document.querySelector('[data-enzo]') && !!document.querySelector('[data-enzo-bubble]'));
    await ctx.close();
    assert(pulse === 'none', 'con Rimuovi animazioni il pallino non pulsa: ' + pulse);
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
});
