// 29/11 (Edoardo: "per non far caricare e far scrollare sempre tutte le notizie, dopo 10 notizie un qualcosa per dire
// carica altre dieci, e l'animazione con cui compaiono a carosello: sfocate, la prima fa zoom in avanti e poi quella
// dopo a seguire"). Uso: node test/build-test.js && node test/e2e/run141-carica-altre.js [filtro]
const { open, w, tapSel, login, assert, run } = require('./helpers');

const news = n => ({ id: 'c' + n, title: 'Notizia di prova numero ' + n, summary: 'Riassunto ' + n, category: 'NEWS', author: 'Team B&T', image: '', content: 'Testo ' + n + '.', published: true, date: new Date(Date.UTC(2026, 9, 6, 23, 0) - n * 3600e3).toISOString() });
const SEED = count => ({ addDocs: { 'shared/bt-news': { __arr: Array.from({ length: count }, (_, i) => news(i + 1)) } } });
const state = p => p.evaluate(() => {
  const items = [...document.querySelectorAll('[data-news-list] [data-news-item]')];
  const more = document.querySelector('[data-news-more]');
  return {
    featured: !!document.querySelector('[data-featured]'), items: items.length,
    more: more ? more.innerText.replace(/\s+/g, ' ').trim() : null,
    anim: items.map(e => (e.classList.contains('news-in') ? getComputedStyle(e).animationName + '@' + getComputedStyle(e).animationDelay : '')),
  };
});

run({
  async '25 notizie: 10 alla volta (con quella in grande), "Carica altre 10", poi "Carica altre 5"; le nuove a carosello una dopo l\'altra'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED(25) });
    await login(p); await w(p, 900);
    const first = await state(p);
    await p.$eval('[data-news-more]', e => e.scrollIntoView({ block: 'center' }));
    await tapSel(p, '[data-news-more]'); await w(p, 120);
    const second = await state(p);
    await w(p, 1600);
    await p.$eval('[data-news-more]', e => e.scrollIntoView({ block: 'center' }));
    await tapSel(p, '[data-news-more]'); await w(p, 1500);
    const third = await state(p);
    await ctx.close();
    assert(first.featured && first.items === 9 && first.more === 'Carica altre 10 notizie' && first.anim.every(a => !a), 'all\'inizio 1 in grande + 9: ' + JSON.stringify(first));
    assert(second.items === 19, 'dopo il tocco 19 in lista: ' + second.items);
    const fresh = second.anim.slice(9);
    assert(second.anim.slice(0, 9).every(a => !a), 'quelle di prima non si muovono: ' + JSON.stringify(second.anim.slice(0, 9)));
    assert(fresh.length === 10 && fresh.every(a => a.startsWith('newsIn@')), 'le 10 nuove a carosello: ' + JSON.stringify(fresh));
    assert(fresh[0].endsWith('@0s') && fresh[1].endsWith('@0.09s') && fresh[9].endsWith('@0.81s'), 'una dopo l\'altra (90 ms): ' + JSON.stringify(fresh));
    assert(third.items === 24 && third.more === null, 'alla fine tutte e niente tasto: ' + JSON.stringify({ items: third.items, more: third.more }));
    assert(!errs.length, errs.join(' | '));
  },

  async 'poche notizie: niente tasto; Rimuovi animazioni: le nuove compaiono ferme'(b) {
    const few = await open(b, { seed: SEED(6) });
    await login(few.p); await w(few.p, 800);
    const s = await state(few.p);
    await few.ctx.close();
    const { ctx, p, errs } = await open(b, { seed: SEED(15), reducedMotion: 'reduce' });
    await login(p); await w(p, 800);
    await p.$eval('[data-news-more]', e => e.scrollIntoView({ block: 'center' }));
    await tapSel(p, '[data-news-more]'); await w(p, 200);
    const still = await p.evaluate(() => [...document.querySelectorAll('[data-news-list] .news-in')].map(e => getComputedStyle(e).animationName));
    await ctx.close();
    assert(s.items === 5 && s.more === null, 'con 6 notizie nessun tasto: ' + JSON.stringify(s));
    assert(still.length === 5 && still.every(a => a === 'none'), 'ferme con Rimuovi animazioni: ' + JSON.stringify(still));
    assert(!errs.length, errs.join(' | '));
  },
});
