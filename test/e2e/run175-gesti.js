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

  async '2/1/2027 col dito vero: pallina e pagina vanno nel verso del dito, da qualunque punto della barra; due schede, colpo veloce, ripensamento'(b) {
    const { ctx, p, errs } = await open(b); await login(p); await w(p, 600);
    const cdp = await ctx.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1 })) });
    const look = () => p.evaluate(() => { const t = [...document.querySelectorAll('[data-nav-tab]')].map(e => e.getBoundingClientRect()), q = document.querySelector('[data-nav-ball]').getBoundingClientRect(); return { ball: Math.round((q.left + q.width / 2 - t[0].left) / t[0].width * 100) / 100 - .5, x: parseFloat(document.querySelector('[data-tab-swipe]').style.getPropertyValue('--drag-x')) || 0 }; });
    // from: scheda da cui parte il dito; d: spostamento in schede; hold: pausa prima di lasciare (niente colpo veloce)
    const slide = async (from, d, { hold = 120, step = 20, n = 8 } = {}) => {
      const c = await centerOf(p, `[data-nav-tab="${from}"]`); await touch('touchStart', [[c.x, c.y]]);
      for (let i = 1; i <= n; i++) { await touch('touchMove', [[c.x + d * c.w * i / n, c.y + 2]]); if (step) await w(p, step); }
      if (!hold) { await touch('touchEnd', []); return null; }
      await w(p, hold); const m = await look(); await touch('touchEnd', []); return m;
    };
    // colpo veloce: 38 px in 40 ms, con gli orari del dito decisi qui (il computer delle prove è lento a mandarli)
    const flick = async (from, dx) => { const c = await centerOf(p, `[data-nav-tab="${from}"]`), at = Date.now() / 1000, t = (type, x, ms) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: at + ms / 1000, touchPoints: x == null ? [] : [{ x, y: c.y, id: 1 }] }); await Promise.all([t('touchStart', c.x, 0), t('touchMove', c.x + dx / 2, 16), t('touchMove', c.x + dx, 32), t('touchEnd', null, 40)]); };
    const out = {};
    const m1 = await slide('home', 1); await w(p, 600); out.destra = await active(p);
    const m2 = await slide('garage', 1); await w(p, 600); out.destra2 = await active(p);
    const m3 = await slide('fanta', -1); await w(p, 600); out.sinistra = await active(p);
    const m4 = await slide('race', -.35); await w(p, 600); out.ripensato = await active(p); const back = await look();   // il dito parte lontano dalla pallina
    await slide('garage', 2); await w(p, 600); out.due = await active(p);
    await flick('race', -38); await w(p, 600); out.veloce = await active(p);
    await slide('fanta', -1, { hold: 0 }); await slide('garage', -1, { hold: 0 }); await w(p, 700); out.diFila = await active(p); const end = await look();
    await slide('home', -1); await w(p, 500); out.bordo = await active(p);
    await ctx.close();
    assert(Math.abs(m1.ball - 1) < .1 && m1.x < -350 && Math.abs(m2.ball - 2) < .1 && m2.x < -350, 'a destra: pallina a destra e dentro la pagina di destra: ' + JSON.stringify([m1, m2]));
    assert(Math.abs(m3.ball - 1) < .1 && m3.x > 350 && Math.abs(m4.ball - .65) < .12 && m4.x > 100 && m4.x < 180, 'a sinistra il contrario: ' + JSON.stringify([m3, m4]));
    assert(JSON.stringify(out) === JSON.stringify({ destra: 'garage', destra2: 'fanta', sinistra: 'garage', ripensato: 'garage', due: 'race', veloce: 'fanta', diFila: 'home', bordo: 'home' }), JSON.stringify(out));
    assert(Math.abs(back.ball - 1) < .05 && back.x === 0 && Math.abs(end.ball) < .05 && end.x === 0, 'alla fine tutto a posto: ' + JSON.stringify([back, end]));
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
