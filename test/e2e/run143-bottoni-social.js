// 30/11 (grafica "B&T: Varianti Login" di Edoardo): bottoni Google e GitHub di vetro, uno sotto l'altro, "Continua
// con ...", anello dal punto toccato. Con "Rimuovi animazioni" niente anello né riflesso.
// Uso: node test/e2e/run143-bottoni-social.js [filtro]
const { open, w, assert, run } = require('./helpers');

run({
  async 'vetro, uno sotto l\'altro, testo "Continua con", anello al tocco'(b) {
    const { p } = await open(b);
    // 5/12 (Login nuovo): il pannello entra dal basso; si misura quando l'entrata è finita.
    await p.waitForFunction(() => !document.querySelector('.btl.pre, .btl.run'), null, { timeout: 6000 }).catch(() => {});
    const info = await p.evaluate(() => [...document.querySelectorAll('[data-social]')].map(e => {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      return { cls: e.className, text: e.textContent.trim(), top: Math.round(r.top), w: Math.round(r.width), bg: s.backgroundColor, sh: s.boxShadow !== 'none' };
    }));
    assert(info.length === 2, 'due bottoni: ' + JSON.stringify(info));
    assert(info[0].text === 'Continua con Google' && info[1].text === 'Continua con GitHub', 'testi: ' + info.map(i => i.text));
    assert(info[1].top > info[0].top + 40 && Math.abs(info[0].w - info[1].w) < 2, 'uno sotto l\'altro, larghi uguali: ' + JSON.stringify(info));
    assert(info.every(i => /rgba\(255, 255, 255, 0\.07\)/.test(i.bg) && i.sh), 'vetro con ombra: ' + JSON.stringify(info));
    const btn = await p.$('[data-social="github.com"]');
    const box = await btn.boundingBox();
    await p.evaluate(() => { window.__btSocialNext = { 'github.com': 'cancel' }; });
    await p.mouse.move(box.x + 40, box.y + 20);
    await p.mouse.down();
    await w(p, 80);
    const ring = await p.evaluate(() => { const r = document.querySelector('[data-social="github.com"] .soc-ring'); return r ? { l: parseFloat(r.style.left), t: parseFloat(r.style.top) } : null; });
    await p.mouse.up();
    assert(ring && Math.abs(ring.l - 40) < 3 && Math.abs(ring.t - 20) < 3, 'anello dal punto toccato: ' + JSON.stringify(ring));
    await w(p, 800);
    assert(!(await p.$('.soc-ring')), 'l\'anello sparisce');
  },
  async 'Rimuovi animazioni: niente anello né riflesso'(b) {
    const { p } = await open(b, { reducedMotion: 'reduce' });
    const st = await p.evaluate(() => {
      const e = document.querySelector('[data-social="google.com"]');
      return { anim: getComputedStyle(e).animationName, after: getComputedStyle(e, '::after').display };
    });
    assert(st.anim === 'none' && st.after === 'none', 'fermi: ' + JSON.stringify(st));
  },
});
