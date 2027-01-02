// 27/12: animazioni a molla dai disegni di designbookmark.com/motion (src/logic/motion.js). Registrazione: 4 barre della
// password che si riempiono una dopo l'altra dal rosso al verde con la parola sotto, dalla regola vera (pwScore: almeno
// 8 caratteri, lettere e numeri); l'occhio con la barra che si disegna e la pupilla. Rete: senza rete la spina staccata
// ("Senza rete"), quando torna si infila, led verde, "Di nuovo online", poi se ne va. Con "Rimuovi animazioni" tutto
// arriva alla fine senza rimbalzi.
// Uso: node test/build-test.js && node test/e2e/run167-animazioni-molle.js [filtro]
const { open, w, tapSel, tapText, assert, run } = require('./helpers');

const EN_PREF = () => { try { localStorage.setItem('bt-lang-pref', 'en'); } catch (e) {} };

// Campionatore nella pagina: a ogni frame, per ms millisecondi, salva in window.__samp quello che legge `src` (testo di
// una funzione: Playwright non porta le funzioni di fuori). Si avvia prima dell'azione e si legge dopo.
const startSampler = (p, ms, src) => p.evaluate(([ms, src]) => {
  const fn = new Function('return (' + src + ')()');
  window.__samp = [];
  const t0 = performance.now();
  const loop = () => { const t = performance.now() - t0; window.__samp.push({ t, v: fn() }); if (t < ms) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}, [ms, src]);
const samples = p => p.evaluate(() => window.__samp);

// Barre: scaleX di ognuna, colore della prima, parola (testo, opacità, spostamento)
const BARS = `() => {
  const sx = e => { const m = /scaleX\\(([-\\d.]+)\\)/.exec(e.style.transform); return m ? +m[1] : 0; };
  const word = document.querySelector('[data-pw-word]');
  const ty = /translateY\\(([-\\d.]+)px\\)/.exec(word.style.transform);
  return { bars: [...document.querySelectorAll('[data-pw-bar]')].map(sx), op: +word.style.opacity, ty: ty ? +ty[1] : 0 };
}`;
const meterNow = p => p.evaluate(() => {
  const sx = e => { const m = /scaleX\(([-\d.]+)\)/.exec(e.style.transform); return m ? +m[1] : 0; };
  const m = document.querySelector('[data-pw-strength]'), bars = [...document.querySelectorAll('[data-pw-bar]')];
  return m && { lvl: +m.getAttribute('data-pw-strength'), full: bars.filter(b => sx(b) === 1).length, empty: bars.filter(b => sx(b) === 0).length,
    word: document.querySelector('[data-pw-word]').textContent, color: getComputedStyle(bars[0]).backgroundColor,
    wordColor: getComputedStyle(document.querySelector('[data-pw-word]')).color, live: document.querySelector('[data-pw-word]').getAttribute('aria-live'),
    rule: document.querySelector('.pwm-rule').textContent, describedBy: document.querySelector('#authPw').getAttribute('aria-describedby') };
});
// I colori dell'app: rosso, arancio, giallo, verde (C.green)
const RGB = { red: 'rgb(255, 90, 95)', orange: 'rgb(255, 138, 31)', yellow: 'rgb(255, 210, 31)', green: 'rgb(74, 229, 74)' };

async function openSignup(b, opts = {}, tab = 'REGISTRATI') {
  const o = await open(b, opts);
  await tapSel(o.p, '[data-login-mail-open]'); await w(o.p, 400);
  await tapText(o.p, tab, { exact: true }); await w(o.p, 500);
  return o;
}

// Spina: stato, led, scritte, scala della pillola
const PLUG = `() => {
  const r = document.querySelector('[data-net-plug]');
  if (!r) return null;
  const sc = /scale\\(([-\\d.]+)\\)/.exec(r.style.transform), on = /translateY\\(([-\\d.]+)%\\)/.exec(r.querySelector('[aria-hidden] > span:last-child').style.transform);
  return { st: r.getAttribute('data-net-plug'), led: +r.querySelector('[data-net-led]').style.opacity, op: +r.style.opacity, sc: sc ? +sc[1] : 1, on: on ? +on[1] : 105, said: r.querySelector('[data-net-said]').textContent };
}`;
const plugNow = p => p.evaluate(new Function('return (' + PLUG + ')()'));

async function openGuest(b, opts = {}) {
  const o = await open(b, opts);
  await tapSel(o.p, '[data-login-guest]'); await w(o.p, 1200);
  if (await o.p.$('[data-tour-skip]')) { await tapSel(o.p, '[data-tour-skip]'); await w(o.p, 400); }
  return o;
}

// Dalla rete che manca alla rete che torna: ritorna i campioni dal ritorno della rete fino a quando la pillola sparisce.
async function offOn(o) {
  const { ctx, p } = o;
  assert(!(await p.$('[data-net-plug]')), 'con la rete la spina non c\'è');
  await ctx.setOffline(true); await w(p, 900);
  const off = await plugNow(p);
  const box = await p.evaluate(() => { const r = document.querySelector('[data-net-plug]').getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const e = document.elementFromPoint(x, y); return { pe: getComputedStyle(document.querySelector('[data-net-plug]')).pointerEvents, hit: !!(e && e.closest('[data-net-plug]')), role: document.querySelector('[data-net-plug]').getAttribute('role'), live: document.querySelector('[data-net-plug]').getAttribute('aria-live') }; });
  await startSampler(p, 5200, PLUG);
  await ctx.setOffline(false);
  await p.waitForFunction(() => !document.querySelector('[data-net-plug]'), null, { timeout: 7000 }).catch(() => {});
  await w(p, 200);
  return { off, box, s: (await samples(p)).filter(x => x.v), goneNow: !(await p.$('[data-net-plug]')) };
}

run({
  async 'registrazione: 0-4 barre e la parola giusta per ogni password, barre piene fino in fondo, colore dal rosso al verde'(b) {
    const { ctx, p, errs } = await openSignup(b);
    const ph = await p.evaluate(() => document.querySelector('#authPw').placeholder);
    const empty = await meterNow(p);
    const r = {};
    for (const pw of ['abc', 'abcdefgh', 'abcdef12', 'Abcdef12', 'Abcdef12!x']) { await p.fill('#authPw', pw); await w(p, 1100); r[pw] = await meterNow(p); }
    await p.fill('#authPw', ''); await w(p, 1100);
    const cleared = await meterNow(p);
    await ctx.close();
    assert(ph === 'Almeno 8 caratteri, lettere e numeri', 'segnaposto: ' + ph);
    assert(empty && empty.lvl === 0 && empty.empty === 4 && empty.word === '', 'campo vuoto: ' + JSON.stringify(empty));
    assert(empty.rule === '8+ caratteri, lettere e numeri' && empty.live === 'polite' && empty.describedBy === 'authPwStrength', 'regola, aria-live, describedby: ' + JSON.stringify(empty));
    const want = [['abc', 0, 'Troppo corta'], ['abcdefgh', 1, 'Debole', RGB.red], ['abcdef12', 2, 'Discreta', RGB.orange], ['Abcdef12', 3, 'Buona', RGB.yellow], ['Abcdef12!x', 4, 'Forte', RGB.green]];
    for (const [pw, n, word, col] of want) {
      const m = r[pw];
      assert(m.lvl === n && m.full === n && m.empty === 4 - n, pw + ': barre ' + JSON.stringify(m));
      assert(m.word === word, pw + ': parola ' + m.word);
      if (col) assert(m.color === col && m.wordColor === col, pw + ': colore ' + m.color + ' / ' + m.wordColor);
    }
    assert(cleared.lvl === 0 && cleared.empty === 4 && cleared.word === '', 'cancellata: ' + JSON.stringify(cleared));
    assert(!errs.length, errs.join(' | '));
  },

  async 'registrazione: le barre partono una dopo l\'altra, con la molla (piccolo rimbalzo), la parola sale'(b) {
    const { ctx, p, errs } = await openSignup(b);
    await startSampler(p, 1200, BARS);
    await p.fill('#authPw', 'Abcdef12!x');
    await w(p, 1500);
    const s = await samples(p);
    await ctx.close();
    const firstMove = i => (s.find(x => x.v.bars[i] > 0.05) || {}).t;
    const t = [0, 1, 2, 3].map(firstMove);
    assert(t.every(x => x != null) && t[0] < t[1] && t[1] < t[2] && t[2] < t[3], 'una dopo l\'altra: ' + t.map(x => x && x.toFixed(0)).join(' '));
    assert(t[3] - t[0] > 120, 'distacco tra la prima e la quarta: ' + (t[3] - t[0]));
    const max = Math.max(...s.map(x => x.v.bars[0]));
    assert(max > 1.005, 'la molla delle barre rimbalza un poco oltre la fine: ' + max);
    const last = s[s.length - 1].v;
    assert(last.bars.every(x => x === 1), 'tutte piene alla fine: ' + last.bars);
    assert(s.some(x => x.v.op < 0.5 && x.v.ty > 2) && last.op === 1 && last.ty === 0, 'la parola sale e compare: ' + JSON.stringify(last));
    assert(!errs.length, errs.join(' | '));
  },

  async 'registrazione in inglese: parole, regola e segnaposto in inglese'(b) {
    const { ctx, p, errs } = await openSignup(b, { init: EN_PREF }, 'SIGN UP');
    const ph = await p.evaluate(() => document.querySelector('#authPw').placeholder);
    const r = [];
    for (const pw of ['abc', 'abcdefgh', 'abcdef12', 'Abcdef12', 'Abcdef12!x']) { await p.fill('#authPw', pw); await w(p, 1100); r.push(await meterNow(p)); }
    await ctx.close();
    assert(ph === 'At least 8 characters, letters and numbers', 'segnaposto: ' + ph);
    assert(r.map(m => m.word).join() === 'Too short,Weak,Fair,Good,Strong', 'parole: ' + r.map(m => m.word));
    assert(r.map(m => m.full).join() === '0,1,2,3,4', 'barre: ' + r.map(m => m.full));
    assert(r[0].rule === '8+ characters, letters and numbers', 'regola: ' + r[0].rule);
    assert(!errs.length, errs.join(' | '));
  },

  async 'accesso (non registrazione): niente barre'(b) {
    const { ctx, p, errs } = await openSignup(b, {}, 'ACCEDI');
    await p.fill('#authPw', 'Abcdef12!x'); await w(p, 600);
    const r = await p.evaluate(() => ({ meter: document.querySelectorAll('[data-pw-strength], [data-pw-bar]').length, ph: document.querySelector('#authPw').placeholder, db: document.querySelector('#authPw').getAttribute('aria-describedby') }));
    await ctx.close();
    assert(r.meter === 0 && r.ph === 'La tua password' && r.db === null, JSON.stringify(r));
    assert(!errs.length, errs.join(' | '));
  },

  async 'occhio: cambia il tipo del campo e aria-pressed/aria-label, la barra si ritira e torna, la pupilla cresce; tasto da 44 px'(b) {
    const { ctx, p, errs } = await openSignup(b);
    await p.fill('#authPw', 'Abcdef12');
    const st = () => p.evaluate(() => { const e = document.querySelector('[data-pw-eye]'), sl = document.querySelector('[data-pw-slash]'), pu = document.querySelector('[data-pw-pupil]'); const r = e.getBoundingClientRect(); return { type: document.querySelector('#authPw').type, eye: e.getAttribute('data-pw-eye'), pressed: e.getAttribute('aria-pressed'), label: e.getAttribute('aria-label'), slash: sl.getAttribute('transform'), slashOp: +sl.style.opacity, pupil: pu.getAttribute('transform'), w: r.width, h: r.height }; });
    const a = await st();
    await tapSel(p, '[data-pw-eye]'); await w(p, 900);
    const c = await st();
    await tapSel(p, '[data-pw-eye]'); await w(p, 900);
    const d = await st();
    await ctx.close();
    assert(a.type === 'password' && a.eye === 'closed' && a.pressed === 'false' && a.label === 'Mostra la password', 'nascosta: ' + JSON.stringify(a));
    assert(a.slash === 'scale(1.0000 1)' && a.slashOp === 1 && /scale\(0\.5000\)/.test(a.pupil), 'barra disegnata, pupilla piccola: ' + JSON.stringify(a));
    assert(c.type === 'text' && c.eye === 'open' && c.pressed === 'true' && c.label === 'Nascondi la password', 'in chiaro: ' + JSON.stringify(c));
    assert(c.slash === 'scale(0.0000 1)' && c.slashOp === 0 && /scale\(1\.0000\)/.test(c.pupil), 'barra ritirata, pupilla piena: ' + JSON.stringify(c));
    assert(d.type === 'password' && d.slash === 'scale(1.0000 1)' && d.pressed === 'false', 'di nuovo nascosta: ' + JSON.stringify(d));
    assert(a.w >= 44 && a.h >= 44, 'tasto dell\'occhio almeno 44×44: ' + a.w + '×' + a.h);
    assert(!errs.length, errs.join(' | '));
  },

  async 'rete: senza rete la spina staccata ("Senza rete"), quando torna si infila, led verde, "Di nuovo online", poi se ne va'(b) {
    const o = await openGuest(b);
    const { off, box, s, goneNow } = await offOn(o);
    await o.ctx.close();
    assert(off && off.st === 'off' && off.said === 'Senza rete' && off.led === 0 && off.op > 0.99, 'senza rete: ' + JSON.stringify(off));
    assert(box.pe === 'none' && !box.hit && box.role === 'status' && box.live === 'polite', 'non si tocca e si legge: ' + JSON.stringify(box));
    const on = s.find(x => x.v.st === 'on');
    assert(on, 'mai collegata: ' + JSON.stringify(s.slice(-3)));
    const done = s.find(x => x.v.st === 'on' && x.v.led === 1 && x.v.on === 0);
    assert(done && done.v.said === 'Di nuovo online', 'stato collegato (led verde, scritta): ' + JSON.stringify(s[s.length - 1]));
    assert(Math.max(...s.map(x => x.v.sc)) > 1.005, 'il colpo dell\'innesto (scala oltre 1)');
    assert(Math.min(...s.map(x => x.v.on)) < -0.5, 'la scritta scorre con la molla (piccolo rimbalzo)');
    const leftAt = s[s.length - 1].t;
    assert(leftAt - on.t > 2400 && leftAt - on.t < 4200, 'resta circa 2,5 s poi se ne va: ' + (leftAt - on.t).toFixed(0) + ' ms');
    assert(s.some(x => x.v.st === 'leaving' && x.v.op < 0.9), 'esce sfumando');
    assert(goneNow, 'la pillola non se ne va');
    assert(!o.errs.length, o.errs.join(' | '));
  },

  async 'rete in inglese: Offline e Back online'(b) {
    const o = await openGuest(b, { init: EN_PREF });
    await o.ctx.setOffline(true); await w(o.p, 900);
    const off = await plugNow(o.p);
    await o.ctx.setOffline(false); await w(o.p, 1400);
    const on = await plugNow(o.p);
    await o.ctx.close();
    assert(off && off.said === 'Offline', 'senza rete: ' + JSON.stringify(off));
    assert(on && on.st === 'on' && on.said === 'Back online', 'rete tornata: ' + JSON.stringify(on));
    assert(!o.errs.length, o.errs.join(' | '));
  },

  async 'Rimuovi animazioni: barre e spina arrivano alla fine senza rimbalzi'(b) {
    const a = await openSignup(b, { reducedMotion: 'reduce' });
    await startSampler(a.p, 1500, BARS);
    await a.p.fill('#authPw', 'Abcdef12!x');
    await w(a.p, 1800);
    const s = await samples(a.p);
    await a.ctx.close();
    const max = Math.max(...s.flatMap(x => x.v.bars)), last = s[s.length - 1].v;
    assert(max <= 1.0005, 'barre oltre la fine: ' + max);
    assert(last.bars.every(x => x === 1) && last.op === 1 && last.ty === 0, 'fine: ' + JSON.stringify(last));
    assert(s.every(x => x.v.ty >= 0 && x.v.op <= 1), 'parola senza rimbalzi');

    const o = await openGuest(b, { reducedMotion: 'reduce' });
    const { s: ps, goneNow } = await offOn(o);
    await o.ctx.close();
    assert(ps.some(x => x.v.st === 'on' && x.v.led === 1 && x.v.on === 0 && x.v.said === 'Di nuovo online'), 'collegata: ' + JSON.stringify(ps[ps.length - 1]));
    assert(Math.max(...ps.map(x => x.v.sc)) <= 1.0005, 'nessun colpo (scala oltre 1): ' + Math.max(...ps.map(x => x.v.sc)));
    assert(Math.min(...ps.map(x => x.v.on)) >= -0.05, 'scritta senza rimbalzo: ' + Math.min(...ps.map(x => x.v.on)));
    assert(goneNow, 'la pillola non se ne va');
    assert(!a.errs.length && !o.errs.length, a.errs.concat(o.errs).join(' | '));
  },
});
