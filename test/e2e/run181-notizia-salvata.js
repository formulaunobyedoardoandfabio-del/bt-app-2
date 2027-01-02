// 2/1/2027 (Edoardo): "se si mette tra i Pref una notizia che non è quella in rilievo ed illuminata passa ad esserlo quella
// toccata". Col segnalibro o scorrendo a destra; non togliendola dai preferiti, non per l'ospite.
// Uso: node test/build-test.js && node test/e2e/run181-notizia-salvata.js
const { open, w, tapSel, tapText, login, assert, run } = require('./helpers');
const news = n => ({ id: 'n' + n, title: 'Notizia di prova numero ' + n, summary: 'Riassunto ' + n, category: 'NEWS', author: 'Team B&T', image: '', content: 'Testo ' + n + '.', published: true, date: `2026-10-0${n}T08:00:00Z` });
const seed = { addDocs: { 'shared/bt-news': { __arr: [1, 2, 3, 4, 5, 6, 7].map(news) }, 'users/a@b.it': { name: 'Tester', nick: 'Tester', email: 'a@b.it', about: { birth: null, follow: 2, fan: 'vivo' }, app2: { saved: ['n5'] } } } };
const lit = p => p.evaluate(() => [...document.querySelectorAll('.news-center')].map(e => { const x = e.querySelector('[data-news-item], [data-featured]'); return x.getAttribute('data-news-item') || x.getAttribute('data-featured'); }).join());
const save = (p, id) => p.evaluate(x => { const e = document.querySelector(`[data-news-item="${x}"]`); e.closest('[data-news-row]').querySelector('[data-save-btn]').click(); }, id);
const scroll = (p, d) => p.evaluate(x => { document.querySelector('[data-home]').scrollTop += x; }, d);

run({
  async 'salvata col segnalibro: si illumina lei, resta con un piccolo movimento, poi torna a comandare lo scorrimento'(b) {
    const { ctx, p, errs } = await open(b, { seed }); await login(p); await w(p, 1500);
    await p.evaluate(() => { document.querySelector('[data-home]').style.scrollSnapType = 'none'; });
    const a = await lit(p); await save(p, 'n5'); await w(p, 500); const off = await lit(p);   // n5 era già salvata: si toglie
    const center = id => p.evaluate(x => { const h = document.querySelector('[data-home]'), q = h.getBoundingClientRect(), r = document.querySelector(`[data-news-item="${x}"]`).getBoundingClientRect(); h.scrollTop += r.top + r.height / 2 - q.top - q.height / 2; }, id);
    await center('n5'); await w(p, 600); const mid0 = await lit(p);
    await save(p, 'n4'); await w(p, 900); const c = await lit(p), op = await p.evaluate(() => getComputedStyle(document.querySelector('[data-news-item="n4"]').closest('[data-news-row]')).opacity); await p.screenshot({ path: '.skipper/181-salvata.png' });
    await scroll(p, 20); await w(p, 300); const d = await lit(p); await center('n2'); await w(p, 700); const e = await lit(p);
    await ctx.close();
    assert(a === 'n7' && off === 'n7', 'prima è illuminata la più recente, e togliere un preferito non cambia niente: ' + a + ' ' + off);
    assert(c === 'n4' && Number(op) > .95, 'salvata = illuminata: ' + c + ' ' + op);
    assert(mid0 === 'n5' && d === 'n4' && e === 'n2', 'piccolo movimento resta, scorrendo passa a quella al centro: ' + [mid0, d, e].join(' '));
    assert(!errs.length, errs.join(' | '));
  },
  async 'salvata scorrendo a destra: si illumina lei; l\'ospite, che non può salvare, non cambia niente'(b) {
    const { ctx, p, errs } = await open(b, { seed }); await login(p); await w(p, 1500);
    const r = await p.evaluate(() => { const q = document.querySelector('[data-news-item="n6"]').getBoundingClientRect(); return [q.x + 60, q.y + q.height / 2]; });
    await p.mouse.move(r[0], r[1]); await p.mouse.down(); for (let i = 1; i <= 10; i++) await p.mouse.move(r[0] + i * 20, r[1]); await p.mouse.up(); await w(p, 900);
    const a = await lit(p), saved = await p.evaluate(() => document.querySelector('[data-news-item="n6"]').closest('[data-news-row]').querySelector('[data-save-btn]').getAttribute('aria-pressed')); await ctx.close();
    const g = await open(b, { seed }); await tapText(g.p, 'ENTRA COME OSPITE'); await w(g.p, 1500); const g0 = await lit(g.p); await save(g.p, 'n4'); await w(g.p, 500); const g1 = await lit(g.p), ask = await g.p.evaluate(() => /serve un account/.test(document.body.innerText)); await g.ctx.close();
    assert(saved === 'true' && a === 'n6', 'swipe a destra: ' + a + ' ' + saved);
    assert(g0 === 'n7' && g1 !== 'n4' && ask, 'ospite: gli si chiede l\'account, niente si illumina: ' + [g0, g1, ask].join(' '));
    assert(!errs.length, errs.join(' | '));
  },
});
