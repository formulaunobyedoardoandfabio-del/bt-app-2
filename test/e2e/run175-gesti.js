// 30/12 (Edoardo): il pallino rosso della barra si trascina su un'altra scheda; i tocchi a meno di 12 px da un bottone
// valgono per il bottone (solo nel vuoto); le notifiche si eliminano con lo swipe a sinistra, con "Annulla".
// Uso: node test/build-test.js && node test/e2e/run175-gesti.js [filtro]
const { open, w, tapSel, login, assert, run } = require('./helpers');

const NOTIFS = { 'shared/bt-notifs': { __arr: [
  { id: 'n1', title: 'Qualifiche alle 16', text: 'Squadra e pronostici si chiudono al via delle qualifiche.', date: '2026-10-07T08:30:00.000Z' },
  { id: 'n2', title: 'Nuovo video su Instagram', text: 'Il riassunto del GP di Singapore.', date: '2026-10-06T19:10:00.000Z' },
] } };
const centerOf = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }, sel);
const active = p => p.evaluate(() => { const b = document.querySelector('[data-nav-tab][aria-current="page"]'); return b ? b.getAttribute('data-nav-tab') : null; });
async function drag(p, from, dx, steps = 12) {
  await p.mouse.move(from.x, from.y); await p.mouse.down();
  for (let i = 1; i <= steps; i++) { await p.mouse.move(from.x + dx * i / steps, from.y); await w(p, 16); }
  await p.mouse.up();
}

run({
  async 'pallino rosso: tenuto premuto e trascinato porta su un\'altra scheda; un tocco normale resta un tocco'(b) {
    const { ctx, p, errs } = await open(b); await login(p); await w(p, 600);
    const t0 = await active(p);
    const home = await centerOf(p, `[data-nav-tab="${t0}"]`);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-nav-tab]')].map(e => e.getAttribute('data-nav-tab')));
    await drag(p, home, home.w * 2);   // due schede più in là
    await w(p, 700);
    const t1 = await active(p), menu = await p.evaluate(() => !!document.querySelector('[role="menu"]'));
    const dragVar = await p.evaluate(() => document.querySelector('[data-bottom-nav]').style.getPropertyValue('--nav-drag'));
    await ctx.close();
    assert(t1 === tabs[tabs.indexOf(t0) + 2], `dal pallino su ${t0} trascinato di due schede si va su ${tabs[tabs.indexOf(t0) + 2]}, non su ${t1}`);
    assert(!menu, 'il trascinamento non deve aprire il menù della scheda');
    assert(['', '0'].includes(dragVar.trim()), 'finito il trascinamento la palla torna al suo posto (vuoto = 0): ' + dragVar);
    assert(!errs.length, errs.join(' | '));
  },

  async 'tocco vicino a un bottone (nel vuoto): vale per il bottone; lontano o sopra altro no'(b) {
    const { ctx, p, errs } = await open(b); await login(p); await w(p, 400);
    const r = await p.evaluate(() => {
      window.__hit = 0;
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999;background:#000';
      const btn = document.createElement('button');
      btn.style.cssText = 'position:absolute;left:150px;top:300px;width:30px;height:30px';
      btn.onclick = () => { window.__hit += 1; };
      box.appendChild(btn); document.body.appendChild(box);
      return true;
    });
    await p.mouse.click(150 - 8, 315); await w(p, 100);     // 8 px a sinistra
    const near = await p.evaluate(() => window.__hit);
    await p.mouse.click(150 - 30, 315); await w(p, 100);    // 30 px: troppo lontano
    const far = await p.evaluate(() => window.__hit);
    await ctx.close();
    assert(r && near === 1, 'a 8 px dal bottone il tocco vale per il bottone: ' + near);
    assert(far === 1, 'a 30 px non deve valere: ' + far);
    assert(!errs.length, errs.join(' | '));
  },

  async 'notifiche: swipe a sinistra la elimina (resta eliminata), Annulla la rimette'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: NOTIFS } }); await login(p); await w(p, 600);
    await tapSel(p, '[aria-label="Notifiche"]'); await w(p, 900);
    const ids = () => p.evaluate(() => [...document.querySelectorAll('[data-notif-id]')].map(e => e.getAttribute('data-notif-id')));
    const before = await ids();
    const row = await centerOf(p, '[data-swipe-away="n1"]');
    await drag(p, row, -200); await w(p, 150);
    const lane = await p.evaluate(() => !!document.querySelector('[data-swipe-away="n1"] [data-swipe-fx="crumple"]'));
    await w(p, 1300);
    const after = await ids(), pill = await p.evaluate(() => document.body.innerText.includes('Notifica eliminata'));
    const saved = await p.evaluate(() => localStorage.getItem('bt-notif-gone'));
    await tapSel(p, '[data-news-undo]'); await w(p, 900);
    const back = await ids();
    await drag(p, await centerOf(p, '[data-swipe-away="n2"]'), -200); await w(p, 1500);
    await p.reload(); await w(p, 800);
    await p.waitForFunction(() => !document.querySelector('[data-splash]'), null, { timeout: 8000 }).catch(() => {});
    await w(p, 600);
    await tapSel(p, '[aria-label="Notifiche"]'); await w(p, 900);
    const reload = await ids();
    await ctx.close();
    assert(before.includes('n1') && before.includes('n2'), 'notifiche iniziali: ' + before);
    assert(lane, 'la riga si accartoccia');
    assert(!after.includes('n1') && pill, 'n1 eliminata con "Notifica eliminata": ' + after);
    assert(/n1/.test(saved || ''), 'salvata sul telefono: ' + saved);
    assert(back.includes('n1'), 'Annulla la rimette: ' + back);
    assert(!reload.includes('n2') && reload.includes('n1'), 'dopo il riavvio n2 resta eliminata, n1 c\'è: ' + reload);
    assert(!errs.length, errs.join(' | '));
  },
});
