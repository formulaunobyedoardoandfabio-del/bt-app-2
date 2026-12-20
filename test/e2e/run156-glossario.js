// 13/12: glossario al tocco nelle notizie. Una parola difficile (undercut, safety car) è sottolineata e si tocca: si apre
// un foglio con la spiegazione e "Chiudi". Per i tipi di tifoso "matricola" e "nuovo" accanto compaiono le parole semplici.
// Uso: node test/build-test.js && node test/e2e/run156-glossario.js [filtro]
const { open, w, tapSel, login, assert, run } = require('./helpers');

const BODY = "Alla fine il team ha scelto l'undercut al giro 20.\n\nPoi è entrata la safety car e la gara si è riaperta.";
const NEWS = { 'shared/bt-news': { __arr: [{ id: 'gloss', title: 'Strategia da incubo a Monza', summary: 'Sosta anticipata', category: 'GARA', author: 'Team B&T', image: '', published: true, date: '2026-10-07T11:00:00', content: BODY }] } };
const seed = fan => ({ addDocs: { ...NEWS, 'users/a@b.it': { name: 'Tester', nick: 'Tester', email: 'a@b.it', about: { birth: null, follow: 2, fan } } } });
const openArticle = async p => { await tapSel(p, '[data-featured="gloss"]'); await w(p, 500); };
const simple = p => p.evaluate(() => [...document.querySelectorAll('[data-gl-simple]')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));

run({
  async 'tocco su "undercut": foglio con la spiegazione, Chiudi lo chiude e il fuoco torna sulla parola'(b) {
    const { ctx, p, errs } = await open(b, { seed: seed('vivo') }); await login(p);
    await openArticle(p);
    const words = await p.evaluate(() => [...document.querySelectorAll('[data-gl]')].map(e => ({ id: e.getAttribute('data-gl'), t: e.textContent, a: e.getAttribute('aria-label'), tag: e.tagName })));
    await tapSel(p, '[data-gl="undercut"]'); await w(p, 300);
    const sheet = await p.evaluate(() => { const s = document.querySelector('[data-gl-sheet]'); return s ? { id: s.getAttribute('data-gl-sheet'), text: s.innerText } : null; });
    await p.getByRole('button', { name: 'Chiudi' }).click(); await w(p, 300);
    const closed = await p.evaluate(() => !document.querySelector('[data-gl-sheet]'));
    const focus = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-gl'));
    await tapSel(p, '[data-gl="safety-car"]'); await w(p, 200);
    await p.keyboard.press('Escape'); await w(p, 300);
    const esc = await p.evaluate(() => !document.querySelector('[data-gl-sheet]'));
    await tapSel(p, '[data-gl="safety-car"]'); await w(p, 200);
    await p.mouse.click(200, 40); await w(p, 300);
    const outside = await p.evaluate(() => !document.querySelector('[data-gl-sheet]'));
    const plain = await simple(p);
    await ctx.close();
    assert(words.length === 2 && words.every(x => x.tag === 'BUTTON'), 'parole: ' + JSON.stringify(words));
    assert(words.some(x => x.id === 'undercut' && x.t === 'undercut' && x.a === "Cos'è undercut"), 'aria-label: ' + JSON.stringify(words));
    assert(sheet && sheet.id === 'undercut' && /undercut/.test(sheet.text) && /Ci si ferma ai box prima del rivale/.test(sheet.text) && /Chiudi/.test(sheet.text), 'foglio: ' + JSON.stringify(sheet));
    assert(closed, 'Chiudi non chiude il foglio');
    assert(focus === 'undercut', 'il fuoco non torna sulla parola: ' + focus);
    assert(esc, 'Escape non chiude il foglio');
    assert(outside, 'il tocco fuori non chiude il foglio');
    assert(plain.length === 0, 'per "vivo" non servono le parole semplici: ' + JSON.stringify(plain));
    assert(!errs.length, errs.join(' | '));
  },

  async 'tipo "nuovo": accanto ai termini le parole semplici tra parentesi'(b) {
    const { ctx, p, errs } = await open(b, { seed: seed('nuovo') }); await login(p);
    await openArticle(p);
    const s = await simple(p);
    const para = await p.evaluate(() => document.querySelector('[data-gl="undercut"]').closest('p').innerText);
    await ctx.close();
    assert(s.length === 2 && s.includes('(cambio gomme in anticipo)') && s.includes('(auto che rallenta tutti)'), 'parole semplici: ' + JSON.stringify(s));
    assert(/undercut \(cambio gomme in anticipo\)/.test(para), 'testo: ' + para);
    assert(!errs.length, errs.join(' | '));
  },

  async 'tipo "matricola": parole semplici; tipo "vroom": solo sottolineato'(b) {
    const a = await open(b, { seed: seed('matricola') }); await login(a.p); await openArticle(a.p);
    const m = await simple(a.p); await a.ctx.close();
    const c = await open(b, { seed: seed('vroom') }); await login(c.p); await openArticle(c.p);
    const v = await simple(c.p);
    const n = await c.p.evaluate(() => document.querySelectorAll('[data-gl]').length);
    await c.ctx.close();
    assert(m.length === 2, 'matricola: ' + JSON.stringify(m));
    assert(v.length === 0 && n === 2, 'vroom: ' + JSON.stringify(v) + ' ' + n);
  },
});
