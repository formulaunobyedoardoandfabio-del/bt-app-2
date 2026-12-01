// 1/12 (grafica "B&T: Copertine GP" di Edoardo): la prossima gara nella schermata Gara ha la copertina del GP:
// alta 300, larga quanto la carta, anno e data dalla gara vera, simbolo che entra e galleggia, bandiera che sventola.
// Un tocco rivede l'entrata. Con "Rimuovi animazioni" tutto fermo. Le gare senza copertina restano come prima.
// Uso: node test/e2e/run144-copertine-gp.js [filtro]
const { open, text, w, assert, run, tapText } = require('./helpers');
const fs = require('fs');
// come run13: accesso con l'utente di prova e tab RACE
async function login(p) {
  await p.fill('#authEmail', 'a@b.it'); await p.fill('#authPw', 'x');
  await p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(b => b.textContent.replace(/\s+/g, ' ').trim() === 'ACCEDI'); bs[bs.length - 1].click(); });
  await w(p, 2500); await p.waitForFunction(() => !document.querySelector('[data-splash]'), null, { timeout: 8000 }).catch(() => {}); await w(p, 400);
}
const goRace = async p => { await tapText(p, 'RACE', { exact: true }); await w(p, 400); };

run({
  async 'prossima gara: copertina con nome, luogo, data e anno veri; scheda circuito sotto'(b) {
    const { ctx, p } = await open(b); await login(p); await goRace(p); await w(p, 1200);
    const c = await p.evaluate(() => {
      const el = document.querySelector('[data-gp-cover]'); if (!el) return null;
      const r = el.getBoundingClientRect();
      const q = s => { const e = el.querySelector(s); return e ? e.textContent.trim() : null; };
      return { cid: el.getAttribute('data-gp-cover'), h: Math.round(r.height), w: Math.round(r.width), vw: innerWidth, yr: q('.gpc-yr'), nm: q('.gpc-nm'), chips: [...el.querySelectorAll('.gpc-chip')].map(x => x.textContent), motif: el.querySelector('.gpc-motif').innerHTML.length, float: !!el.querySelector('.gpc-float'), cta: !!document.querySelector('[data-next-cover] [data-circuit-cta]') };
    });
    const t = await text(p);
    fs.mkdirSync('/tmp/bt', { recursive: true });
    const el = await p.$('[data-next-cover]'); if (el) await el.screenshot({ path: '/tmp/bt/copertina-app.png' });
    await ctx.close();
    assert(c, 'la copertina non c\'è');
    assert(c.h === 300 && Math.abs(c.w - (c.vw - 32)) <= 1, 'misure: ' + JSON.stringify(c));
    // con la data delle prove (helpers NOW) la prossima è Singapore, 11 ottobre
    assert(c.cid === 'sg-2008' && c.nm === 'Singapore' && c.yr === '2026', 'gara: ' + JSON.stringify(c));
    assert(c.chips[0] === 'Marina Bay, Singapore' && c.chips[1] === '11 OTT', 'chip: ' + c.chips);
    assert(c.motif > 200, 'manca il disegno del GP');
    assert(c.cta, 'manca la scheda del circuito sotto');
    assert(/PROSSIMA GARA/.test(t) && /GP di Singapore/.test(t), 'il nome italiano per i lettori di schermo manca');
  },
  async 'animazioni: entrata con il blur, simbolo che galleggia; un tocco rivede l\'entrata'(b) {
    const { ctx, p } = await open(b); await login(p); await goRace(p); await w(p, 300);
    const a = await p.evaluate(() => {
      const el = document.querySelector('[data-gp-cover]');
      return { motif: getComputedStyle(el.querySelector('.gpc-motif')).animationName, nm: getComputedStyle(el.querySelector('.gpc-nm')).animationName, float: getComputedStyle(el.querySelector('.gpc-float')).animationName };
    });
    const before = await p.evaluate(() => document.querySelector('[data-gp-cover] .gpc-run'));
    await p.evaluate(() => { window.__gpcOld = document.querySelector('[data-gp-cover] .gpc-run'); });
    await p.click('[data-gp-cover]'); await w(p, 100);
    const replayed = await p.evaluate(() => document.querySelector('[data-gp-cover] .gpc-run') !== window.__gpcOld);
    await ctx.close();
    assert(a.motif === 'gpcM' && a.nm === 'gpcT' && a.float === 'gpcF', 'animazioni: ' + JSON.stringify(a));
    assert(before !== undefined && replayed, 'il tocco non rivede l\'entrata');
  },
  async 'Rimuovi animazioni: tutto fermo, niente bandiera che sventola'(b) {
    const { ctx, p } = await open(b, { reducedMotion: 'reduce' }); await login(p); await goRace(p); await w(p, 600);
    const r = await p.evaluate(() => {
      const el = document.querySelector('[data-gp-cover]');
      return { anim: [...el.querySelectorAll('*')].filter(e => getComputedStyle(e).animationName !== 'none').length, smil: el.querySelectorAll('animate,animateTransform').length };
    });
    await ctx.close();
    assert(r.anim === 0 && r.smil === 0, 'si muove ancora: ' + JSON.stringify(r));
  },
});
