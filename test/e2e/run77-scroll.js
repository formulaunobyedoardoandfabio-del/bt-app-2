// 31/10 sera (Edoardo): uscendo da una pagina con una lista lunga e rientrando si riparte dal punto dove si era.
// Uso: node test/build-test.js && node test/e2e/run77-scroll.js [filtro]
const { open, w, tapSel, login, assert, run } = require('./helpers');

const art = i => ({ id: 'n' + i, title: 'Notizia numero ' + i, summary: 'Riassunto ' + i, category: 'NEWS', author: 'Team B&T', image: '', published: true, date: `2026-10-${String(28 - i).padStart(2, '0')}T10:00:00Z`, content: 'Testo ' + i });
const NEWS = { 'shared/bt-news': { __arr: Array.from({ length: 14 }, (_, i) => art(i + 1)) } };
// Lo scroll della pagina visibile (la colonna che scorre nella scheda attiva o nella pagina aperta).
const scroller = p => p.evaluate(() => {
  const page = document.querySelector('[data-tab-page]:not([data-tab-leave])') || document.querySelector('[data-tab-swipe]');
  const el = page && page.querySelector('.scrollcol');
  return el ? Math.round(el.scrollTop) : null;
});
const scrollTo = (p, y) => p.evaluate(y => {
  const page = document.querySelector('[data-tab-page]:not([data-tab-leave])') || document.querySelector('[data-tab-swipe]');
  const el = page.querySelector('.scrollcol'); el.scrollTop = y; el.dispatchEvent(new Event('scroll'));
}, y);

run({
  async 'Home: giù nella lista, apro una notizia, torno: stesso punto'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: NEWS } }); await login(p); await w(p, 600);
    await scrollTo(p, 900); await w(p, 300);
    const before = await scroller(p);
    await p.evaluate(() => { const e = [...document.querySelectorAll('[data-news-item]')].find(x => x.getBoundingClientRect().top > 120); e.click(); });
    await w(p, 700);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 900);
    const after = await scroller(p);
    await ctx.close();
    assert(before > 600, 'la pagina doveva scorrere: ' + before);
    assert(Math.abs(after - before) <= 4, `tornando dalla notizia: era a ${before}, ora a ${after}`);
    assert(!errs.length, errs.join(' | '));
  },
  async 'cambio scheda e torno: la Home è dove l\'avevo lasciata; il Garage parte dall\'alto'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: NEWS } }); await login(p); await w(p, 600);
    await scrollTo(p, 700); await w(p, 300);
    const before = await scroller(p);
    await tapSel(p, '[data-nav-tab="garage"]'); await w(p, 900);
    const garage = await scroller(p);
    await tapSel(p, '[data-nav-tab="home"]'); await w(p, 900);
    const after = await scroller(p);
    await ctx.close();
    // 5/12: col Garage a lente non c'è una colonna che scorre (null): la lente parte dal centro.
    assert(garage === 0 || garage === null, 'il Garage (mai aperto) parte dall\'alto: ' + garage);
    assert(Math.abs(after - before) <= 4, `tornando alla Home: era a ${before}, ora a ${after}`);
    assert(!errs.length, errs.join(' | '));
  },
  // 7/11: il Garage è a piastrelle da trascinare in tutte le direzioni: torna dove l'avevo lasciato, in giù e di lato.
  // 5/12 (Garage a lente): la lente si trascina col dito; aperto un gioco e tornati, è nello stesso punto.
  async 'Garage: trascino giù e di lato, apro un gioco, torno indietro: le piastrelle sono dove le avevo lasciate'(b) {
    const { ctx, p, errs } = await open(b); await login(p); await w(p, 400);
    await tapSel(p, '[data-nav-tab="garage"]'); await w(p, 1600);
    const pos = () => p.evaluate(() => { const el = document.querySelector('[data-garage-lens]'); return el ? { x: +el.dataset.lensX, y: +el.dataset.lensY } : null; });
    const bb = await (await p.$('[data-garage-lens]')).boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down();
    for (let k = 1; k <= 10; k++) { await p.mouse.move(bb.x + bb.width / 2 - k * 12, bb.y + bb.height / 2 - k * 12); await w(p, 16); }
    await p.mouse.up(); await w(p, 1500);
    const before = await pos();
    await p.evaluate(() => { const box = document.querySelector('[data-garage-lens]').getBoundingClientRect(); const e = [...document.querySelectorAll('[data-game]')].find(x => { const r = x.getBoundingClientRect(); return r.width > 90 && r.top > box.top && r.left > box.left && r.right < box.right && r.bottom < box.bottom; }); e.click(); });
    await w(p, 700);
    const mid = await pos();   // la piastrella toccata scivola al centro: la lente è qui quando si apre il gioco
    await tapSel(p, '[data-garage-go]'); await w(p, 700);
    const inGame = await scroller(p);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 900);
    const after = await pos();
    await ctx.close();
    assert(before && before.x < -60 && before.y < -40, 'il Garage doveva spostarsi in giù e di lato: ' + JSON.stringify(before));
    assert(inGame === 0, 'il gioco si apre dall\'alto: ' + inGame);
    assert(after && mid && Math.abs(after.x - mid.x) <= 4 && Math.abs(after.y - mid.y) <= 4 && (mid.x || mid.y), `tornando dal gioco: era a ${JSON.stringify(mid)}, ora a ${JSON.stringify(after)}`);
    assert(!errs.length, errs.join(' | '));
  },
});
