// 6/12 (Edoardo, principi del movimento): accesso sbagliato, il riquadro dell'errore trema (Exaggeration) e ritrema a
// ogni nuovo tentativo; con "Rimuovi animazioni" fermo.
// Uso: node test/build-test.js && node test/e2e/run152-movimento.js [filtro]
const { open, w, assert, run } = require('./helpers');

const accedi = p => p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(b => b.textContent.replace(/\s+/g, ' ').trim() === 'ACCEDI'); bs[bs.length - 1].click(); });
const errAnim = p => p.evaluate(() => { const e = document.querySelector('.btl .err'); if (!e) return null; e.dataset.seen = e.dataset.seen || String(Math.random()); return { name: getComputedStyle(e).animationName, id: e.dataset.seen, text: e.textContent }; });

run({
  async 'accesso sbagliato: l\'errore trema e ritrema al nuovo tentativo'(b) {
    const { ctx, p, errs } = await open(b);
    await accedi(p); await w(p, 600);
    const a = await errAnim(p);
    await p.fill('#authEmail', 'non-una-mail'); await accedi(p); await w(p, 600);
    const c = await errAnim(p);
    await ctx.close();
    assert(a && a.name === 'btlNo', 'riquadro dell\'errore che trema: ' + JSON.stringify(a));
    assert(c && c.name === 'btlNo' && c.id !== a.id, 'nuovo tentativo, nuovo riquadro (ritrema): ' + JSON.stringify(c));
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },
  async 'con "Rimuovi animazioni" il riquadro resta fermo'(b) {
    const { ctx, p } = await open(b, { reducedMotion: 'reduce' });
    await accedi(p); await w(p, 600);
    const a = await errAnim(p);
    await ctx.close();
    assert(a && a.name === 'none', 'fermo: ' + JSON.stringify(a));
  },
});
