// 13/12 (Edoardo, come nell'app di Claude): tenendo premuta una scheda della barra in basso si apre un menù scuro
// sopra quella scheda con il nome della sezione, le azioni principali di quella pagina e, sotto una riga sottile, il
// "+" (Fanta: Nuova lega). Righe = scorciatoie a cose che esistono già; "Chiedi a Enzo" in Home, Fanta e Race.
// src/App.jsx (BottomNav, TabMenu, tabMenuOf). Uso: node test/build-test.js && node test/e2e/run158-menu-schede.js
// (foto in test/logs/run158/)
const path = require('path');
const fs = require('fs');
const { open, w, tapSel, login, assert, run } = require('./helpers');

const SHOTS = path.join(__dirname, '..', 'logs', 'run158');
fs.mkdirSync(SHOTS, { recursive: true });
const shot = (p, name) => p.screenshot({ path: path.join(SHOTS, name + '.png') }).catch(() => {});
const SQ = { drivers: ['russell', 'antonelli', 'stroll', 'perez', 'bottas'], teams: ['mercedes', 'audi'] };
const USER = { name: 'Tester', email: 'a@b.it', about: { birth: null, follow: 2, fan: 'vivo' }, app2: { squad: { name: 'Squadra del Tester', ...SQ, boost: 'russell', paid: { drivers: { russell: 27.5, antonelli: 27.4, stroll: 3, perez: 3, bottas: 3.6 }, teams: { mercedes: 33, audi: 9.2 } }, gain: 0.4 }, squadBase: SQ } };
const SEED = { addDocs: { 'users/a@b.it': USER } };

const centre = (p, id) => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, `[data-nav-tab="${id}"]`);
const hold = async (p, id, ms = 650) => { const c = await centre(p, id); await p.mouse.move(c.x, c.y); await p.mouse.down(); await w(p, ms); return c; };
const menu = p => p.evaluate(() => {
  const m = document.querySelector('[data-tabmenu]');
  if (!m) return null;
  const r = m.getBoundingClientRect(), tab = document.querySelector(`[data-nav-tab="${m.getAttribute('data-tabmenu')}"]`).getBoundingClientRect();
  return {
    tab: m.getAttribute('data-tabmenu'), role: m.getAttribute('role'), title: m.querySelector('[data-tabmenu-title]').textContent,
    rows: [...m.querySelectorAll('[role="menuitem"]')].map(e => e.getAttribute('data-tabmenu-row') + '|' + e.textContent.trim()),
    heights: [...m.querySelectorAll('[role="menuitem"]')].map(e => Math.round(e.getBoundingClientRect().height)),
    above: r.bottom <= tab.top, inside: r.left >= 0 && r.right <= innerWidth, focusIn: !!document.activeElement.closest('[data-tabmenu]'),
    divider: m.children.length, expanded: document.querySelector(`[data-nav-tab="${m.getAttribute('data-tabmenu')}"]`).getAttribute('aria-expanded'),
  };
});
const closeAll = async p => { await p.mouse.up().catch(() => {}); await p.keyboard.press('Escape'); await w(p, 250); };
const activeTab = p => p.evaluate(() => (document.querySelector('[data-nav-tab][aria-current="page"]') || {}).dataset.navTab);

run({
  async 'pressione lunga su ogni scheda: titolo e righe giusti, sopra la scheda, dentro lo schermo, fuoco nel menù; nessun pallino di Enzo in Home'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 1500);
    const got = {};
    for (const id of ['home', 'garage', 'fanta', 'race']) {
      if (id !== 'home') { await tapSel(p, `[data-nav-tab="${id}"]`); await w(p, 700); }
      await hold(p, id);
      got[id] = await menu(p);
      got[id].page = await activeTab(p);
      await shot(p, id);
      await closeAll(p);
    }
    const bubble = await p.evaluate(() => !!document.querySelector('[data-enzo-bubble]'));
    await ctx.close();
    assert(got.home && got.home.title === 'Home' && got.home.role === 'menu' && JSON.stringify(got.home.rows.slice(0, 3)) === JSON.stringify(['cerca|Cerca notizie', 'salvate|Notizie salvate', 'notifiche|Notifiche']) && got.home.rows[got.home.rows.length - 1] === 'enzo|Chiedi a Enzo', 'Home: ' + JSON.stringify(got.home));
    assert(got.garage && got.garage.title === 'Garage' && got.garage.rows.length === 4 && /Pit Stop Challenge/.test(got.garage.rows[0]), 'Garage: ' + JSON.stringify(got.garage));
    assert(got.fanta && got.fanta.title === 'Fanta' && JSON.stringify(got.fanta.rows.slice(0, 3)) === JSON.stringify(['squadra|La mia squadra', 'pron|Pronostici', 'leghe|Leghe']) && got.fanta.rows.includes('enzo|Chiedi a Enzo') && got.fanta.rows[got.fanta.rows.length - 1] === 'nuova-lega|Nuova lega' && got.fanta.divider === 1 + got.fanta.rows.length + 1, 'Fanta: ' + JSON.stringify(got.fanta));
    assert(got.race && got.race.title === 'Race' && /Prossimo GP e orari|Diretta/.test(got.race.rows[0]) && got.race.rows.some(r => /Chat dei tifosi/.test(r)) && got.race.rows[got.race.rows.length - 1] === 'enzo|Chiedi a Enzo', 'Race: ' + JSON.stringify(got.race));
    for (const id of Object.keys(got)) assert(got[id].above && got[id].inside && got[id].focusIn && got[id].expanded === 'true' && got[id].heights.every(h => h >= 44), 'posizione, fuoco, righe da 44 px: ' + id + JSON.stringify(got[id]));
    for (const id of Object.keys(got)) assert(got[id].page === id, 'la scheda aperta è quella toccata: ' + id + ' ' + got[id].page);
    assert(!bubble, 'in Home non c\'è più il pallino che fluttua');
    assert(!errs.length, errs.join(' | '));
  },

  async 'tocco breve cambia scheda come prima; il dito che si muove annulla; Escape e tocco fuori chiudono; Shift+F10 apre dalla tastiera e il fuoco torna sulla scheda'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 1500);
    await tapSel(p, '[data-nav-tab="garage"]'); await w(p, 700);
    const tap = await activeTab(p);
    const tapMenu = await menu(p);
    // pressione lunga e rilascio: la scheda NON cambia
    await hold(p, 'fanta'); const opened = await menu(p); await p.mouse.up(); await w(p, 700);
    const afterRelease = { tab: await activeTab(p), menu: !!(await menu(p)) };
    await p.keyboard.press('Escape'); await w(p, 300);
    const esc = { menu: !!(await menu(p)), focus: await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-nav-tab')) };
    // dito che si muove di 30 px: niente menù
    const c = await centre(p, 'race'); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 30, c.y, { steps: 4 }); await w(p, 650); await p.mouse.up(); await w(p, 300);
    const moved = !!(await menu(p));
    // tocco fuori
    await hold(p, 'race'); await p.mouse.up(); await w(p, 300);
    const open1 = !!(await menu(p));
    await p.mouse.click(180, 200); await w(p, 400);
    const out = { menu: !!(await menu(p)), tab: await activeTab(p) };
    // tastiera
    await p.focus('[data-nav-tab="fanta"]'); await p.keyboard.press('Shift+F10'); await w(p, 400);
    const kb = await menu(p);
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
    const arrow = await p.evaluate(() => document.activeElement.getAttribute('data-tabmenu-row'));
    await p.keyboard.press('Escape'); await w(p, 300);
    const back = await p.evaluate(() => document.activeElement.getAttribute('data-nav-tab'));
    await ctx.close();
    assert(tap === 'garage' && !tapMenu, 'un tocco breve cambia scheda, niente menù: ' + JSON.stringify([tap, tapMenu]));
    assert(opened && opened.tab === 'fanta' && afterRelease.tab === 'garage' && afterRelease.menu, 'rilasciando dopo la pressione lunga la scheda non cambia e il menù resta: ' + JSON.stringify([opened && opened.tab, afterRelease]));
    assert(!esc.menu && esc.focus === 'fanta', 'Escape chiude e il fuoco torna sulla scheda: ' + JSON.stringify(esc));
    assert(!moved, 'se il dito si muove più di 10 px non si apre');
    assert(open1 && !out.menu && out.tab === 'garage', 'il tocco fuori chiude senza cambiare scheda: ' + JSON.stringify([open1, out]));
    assert(kb && kb.tab === 'fanta' && kb.focusIn, 'Shift+F10 su una scheda col fuoco apre il menù: ' + JSON.stringify(kb));
    assert(arrow === 'pron' || arrow === 'leghe', 'le frecce spostano tra le righe: ' + arrow);
    assert(back === 'fanta', 'chiuso, il fuoco è di nuovo sulla scheda: ' + back);
    assert(!errs.length, errs.join(' | '));
  },

  async 'le righe aprono le pagine giuste: Notifiche, Pit Stop del Garage, Leghe del Fanta, Chat dei tifosi; "Notizie salvate" accende il filtro'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 1500);
    const row = async (id, r) => { await hold(p, id); await p.mouse.up(); await w(p, 300); await tapSel(p, `[data-tabmenu-row="${r}"]`); await w(p, 1300); };
    await row('home', 'notifiche');
    const notif = await p.evaluate(() => ({ view: /Notifiche/.test(document.body.innerText), nav: !document.querySelector('[data-bottom-nav]') }));
    await shot(p, 'riga-notifiche');
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 700);
    await row('home', 'salvate');
    const saved = await p.evaluate(() => (document.querySelector('[data-saved-chip]') || {}).getAttribute('aria-pressed'));
    await row('garage', 'pitstop');
    const pit = await p.evaluate(() => ({ tab: (document.querySelector('[data-nav-tab][aria-current="page"]') || {}).dataset.navTab, text: document.body.innerText }));
    await shot(p, 'riga-pitstop');
    await tapSel(p, '[data-nav-tab="home"]'); await w(p, 700);
    await row('fanta', 'leghe');
    const leghe = await p.evaluate(() => ({ tab: (document.querySelector('[data-fanta-tab="leghe"]') || {}).getAttribute('aria-selected'), tabNav: (document.querySelector('[data-nav-tab][aria-current="page"]') || {}).dataset.navTab }));
    await row('race', 'chat');
    const chat = await p.evaluate(() => ({ nav: !document.querySelector('[data-bottom-nav]') || getComputedStyle(document.querySelector('[data-bottom-nav]')).display === 'none' || !document.querySelector('[data-race-chat]'), text: document.body.innerText }));
    await shot(p, 'riga-chat');
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 700);
    await row('fanta', 'nuova-lega');
    const nuova = await p.evaluate(() => ({ sheet: /Premium|Nome della lega|Crea la lega|lega/i.test(document.body.innerText), dlg: !!document.querySelector('[role="dialog"]') }));
    await shot(p, 'riga-nuova-lega');
    await ctx.close();
    assert(notif.view && notif.nav, 'la riga Notifiche apre le Notifiche: ' + JSON.stringify(notif));
    assert(saved === 'true', 'Notizie salvate accende il filtro dei salvati: ' + saved);
    assert(pit.tab === 'garage' && /Pit Stop/i.test(pit.text), 'la riga Pit Stop apre il gioco nel Garage: ' + pit.tab);
    assert(leghe.tab === 'true' && leghe.tabNav === 'fanta', 'la riga Leghe apre la scheda Leghe del Fanta: ' + JSON.stringify(leghe));
    assert(nuova.sheet, 'Nuova lega: stesso bottone di prima (qui si apre il foglio Premium o il modulo): ' + JSON.stringify(nuova));
    assert(chat.nav, 'la riga Chat dei tifosi apre la chat: ' + JSON.stringify(chat.nav));
    assert(!errs.length, errs.join(' | '));
  },

  async 'riga "Chiedi a Enzo": Fanta apre Enzo con "La mia squadra" allegata; Race chiede il prossimo GP; Home apre solo Enzo'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p); await w(p, 1500);
    const pick = async (id, r) => { await hold(p, id); await p.mouse.up(); await w(p, 300); await tapSel(p, `[data-tabmenu-row="${r}"]`); await w(p, 1800); };
    await pick('fanta', 'enzo');
    const fanta = await p.evaluate(() => ({ open: !!document.querySelector('[data-enzo]'), att: (document.querySelector('[data-enzo-msg-att]') || {}).textContent, calc: !!document.querySelector('[data-enzo-calc]') }));
    await shot(p, 'enzo-fanta');
    await p.keyboard.press('Escape'); await w(p, 700);
    await pick('race', 'enzo');
    const race = await p.evaluate(() => ({ me: (document.querySelector('[data-enzo-msg="me"]') || {}).textContent, gp: document.querySelectorAll('[data-enzo-card="gp"] [data-enzo-session]').length }));
    await shot(p, 'enzo-race');
    await p.keyboard.press('Escape'); await w(p, 700);
    await pick('home', 'enzo');
    const home = await p.evaluate(() => ({ open: !!document.querySelector('[data-enzo]'), asked: !!document.querySelector('[data-enzo-msg="me"]'), face: !!document.querySelector('[data-enzo-ball] [data-live-orb="red"]') }));
    await ctx.close();
    assert(fanta.open && fanta.att === 'La mia squadra' && fanta.calc, 'Fanta: Enzo con la squadra allegata e i conti: ' + JSON.stringify(fanta));
    assert(race.me === 'quando è la prossima gara' && race.gp === 5, 'Race: chiede gli orari del prossimo GP: ' + JSON.stringify(race));
    assert(home.open && !home.asked && home.face, 'Home: si apre solo Enzo: ' + JSON.stringify(home));
    assert(!errs.length, errs.join(' | '));
  },

  async 'il menù ha la faccia di Enzo nella riga, con Rimuovi animazioni niente movimento'(b) {
    const { ctx, p, errs } = await open(b, { reducedMotion: 'reduce' });
    await login(p); await w(p, 1500);
    await tapSel(p, '[data-nav-tab="fanta"]'); await w(p, 700);
    await hold(p, 'fanta');
    const face = await p.evaluate(() => ({ face: !!document.querySelector('[data-tabmenu-row="enzo"] [data-live-orb="red"]'), anim: getComputedStyle(document.querySelector('[data-tabmenu]')).animationName }));
    await p.mouse.up(); await w(p, 300);
    await tapSel(p, '[data-tabmenu-row="enzo"]'); await w(p, 1200);
    const plain = await p.evaluate(() => ({ open: !!document.querySelector('[data-enzo]'), att: !!document.querySelector('[data-enzo-msg-att]') }));
    await ctx.close();
    assert(face.face && face.anim === 'none', 'faccia di Enzo nella riga e nessuna animazione: ' + JSON.stringify(face));
    assert(plain.open, 'la riga apre Enzo: ' + JSON.stringify(plain));
    assert(!errs.length, errs.join(' | '));
  },
});
