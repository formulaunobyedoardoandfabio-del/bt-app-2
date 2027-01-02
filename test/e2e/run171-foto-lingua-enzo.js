// 27/12 (richieste di Edoardo): foto nuove dei piloti dappertutto (Ocon, che non l'ha ancora, resta disegnato); la lingua
// scelta nel Login segue l'account e si cambia da Profilo → Profilo; i pensieri di Enzo come la ricerca AI di Google
// (pillola con la luce, puntini, passo vero e fonti, poi una riga piccola) e la frase chiave evidenziata; il campo di
// Enzo a molle con la domanda completata in grigio; la pillola del titolo senza tagli negli schermi a 1,25.
// Uso: node test/build-test.js && node test/e2e/run171-foto-lingua-enzo.js [filtro]
const fs = require('fs'), path = require('path');
const { open, w, tapSel, login, goTab: tab, MY_PROFILE, assert, run } = require('./helpers');
const PUB = path.join(__dirname, '../../public/piloti');
const OUT = process.env.SHOTS || '';
const shot = (p, n) => (OUT ? p.screenshot({ path: path.join(OUT, n + '.png') }) : Promise.resolve());
// La pagina delle prove è un file: le foto si servono da public/piloti.
const PHOTOS = { '**/piloti/*.webp': r => { const f = path.join(PUB, path.basename(new URL(r.request().url()).pathname)); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }) : r.abort(); } };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
const LONG = 'Senna ha vinto tre mondiali con la McLaren, nel 1988, nel 1990 e nel 1991. Correva con il casco giallo e in Brasile lo ricordano ancora tutti, anche chi non segue le corse.';
const AI = {
  'https://it.wikipedia.org/**': async r => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (new URL(r.request().url()).pathname === '/w/rest.php/v1/search/page') { await new Promise(x => setTimeout(x, 1000)); return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{"pages":[]}' }); }
    return r.fulfill({ status: 404, headers: CORS, body: '{}' });
  },
  'https://bt-app-2.vercel.app/api/enzo-ai*': async r => {
    const m = r.request().method();
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (m === 'POST') await new Promise(x => setTimeout(x, 900));
    return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(m === 'GET' ? { ok: true, models: [] } : { ok: true, text: LONG, provider: 'Groq' }) });
  },
};
async function enzo(b, opts = {}) {
  const o = await open(b, { seed: {}, routes: { ...PHOTOS, ...AI }, ...opts });
  await login(o.p); await w(o.p, 500);
  await tapSel(o.p, '[data-enzo-search]'); await w(o.p, 900);
  return o;
}
const field = p => p.evaluate(() => {
  const f = document.querySelector('[data-enzo-input]'), l = document.querySelector('[data-spring-text]'), chip = document.querySelector('[data-spring-accept]');
  const cs = getComputedStyle(f);
  const typed = l.firstChild, plain = document.createElement('span');   // lo stesso testo scritto normale, coi caratteri del campo vero
  Object.assign(plain.style, { position: 'absolute', whiteSpace: 'pre', fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontKerning: cs.fontKerning, fontVariantLigatures: cs.fontVariantLigatures, letterSpacing: cs.letterSpacing });
  plain.textContent = f.value; document.body.appendChild(plain);
  const real = plain.getBoundingClientRect().width; plain.remove();
  return { value: f.value, typed: typed.textContent.replace(/\u00a0/g, ' '), ghost: document.querySelector('[data-spring-ghost]').textContent.replace(/\u00a0/g, ' '),
    chip: getComputedStyle(chip).visibility, chipName: chip.getAttribute('aria-label'), wide: document.querySelector('[data-enzo-pill]').getAttribute('data-enzo-pill'),
    drift: Math.abs(l.offsetWidth - real), color: cs.color, focus: document.activeElement === f };
});

run({
  async 'Foto dei piloti: volto nella scelta del Fanta, mezzo busto nella scheda; Ocon resta disegnato; una foto che non si carica torna il disegno'(b) {
    const { ctx, p, errs } = await open(b, { seed: {}, routes: PHOTOS });
    await login(p); await w(p, 500);
    await tab(p, 'Fanta'); await w(p, 900);
    const faces = await p.evaluate(() => [...document.querySelectorAll('[data-face]')].map(e => [e.getAttribute('data-face'), e.tagName.toLowerCase(), e.naturalWidth || 0]));
    await shot(p, 'foto-fanta');
    await tab(p, 'Race'); await w(p, 900);
    await shot(p, 'foto-race');
    const race = await p.evaluate(() => [...document.querySelectorAll('[data-face]')].map(e => [e.getAttribute('data-face'), e.tagName.toLowerCase(), e.naturalWidth || 0]));
    await p.evaluate(() => { const e = document.querySelector('[data-face="leclerc"]'); e.closest('button, [role="button"]').click(); }); await w(p, 1100);
    const card = await p.evaluate(() => { const i = document.querySelector('[data-geo-driver-big] img'); if (!i) return null; const r = i.getBoundingClientRect(), h = i.closest('[data-geo-driver-big]').parentElement.getBoundingClientRect(); return { kind: i.getAttribute('data-face-photo'), w: r.width, right: h.right - r.right, over: Math.round(h.top - r.top - 1) }; });
    await shot(p, 'foto-scheda');
    await ctx.close();
    const x = await open(b, { seed: {} });   // qui le foto non ci sono
    await login(x.p); await tab(x.p, 'Fanta'); await w(x.p, 900);
    const broken = await x.p.evaluate(() => [...document.querySelectorAll('[data-face]')].map(e => e.tagName.toLowerCase()));
    await x.ctx.close();
    const seen = [...faces, ...race];
    const drawn = seen.filter(x => x[1] !== 'img').map(x => x[0]);
    assert(faces.length >= 5 && race.length >= 20 && seen.filter(x => x[1] === 'img').every(x => x[2] === 256), 'foto caricate: ' + JSON.stringify(seen));
    assert(drawn.every(id => id === 'ocon' || id.startsWith('x-')) && drawn.includes('ocon'), 'disegno solo per chi non ha la foto: ' + drawn);
    assert(card && card.kind === 'busto' && card.w > 100 && Math.abs(card.right) <= 1 && card.over <= 0, 'mezzo busto nella scheda, attaccato a destra: ' + JSON.stringify(card));
    assert(broken && broken.every(t => t === 'svg'), 'foto che non si carica: disegno: ' + broken);
    assert(!errs.length, errs.join(' | '));
  },

  async 'Lingua: English nel Login resta dopo l\'accesso, si salva nell\'account e si cambia da Profilo → Profilo'(b) {
    const { ctx, p, errs } = await open(b, { seed: {}, routes: PHOTOS });
    await tapSel(p, '[data-lang-set="en"]'); await w(p, 300);
    const saved = pg => pg.evaluate(() => ((window.firebase.__fake.doc('users/a@b.it') || {}).app2 || {}).lang);
    await p.fill('#authEmail', 'a@b.it'); await p.fill('#authPw', 'x');
    await p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(b => /^(LOG IN|SIGN IN)$/i.test(b.textContent.trim())); bs[bs.length - 1].click(); });
    await w(p, 4000);
    const a = { pref: await p.evaluate(() => localStorage.getItem('bt-lang-pref')), acc: await saved(p) };
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 700);
    const row = await p.evaluate(() => [...document.querySelectorAll('[data-profile-row]')].map(e => e.getAttribute('data-profile-row')));
    await tapSel(p, MY_PROFILE); await w(p, 600);
    const page = () => p.evaluate(() => ({ title: document.querySelector('[data-profile-public] h1').textContent, on: [...document.querySelectorAll('[data-lang-pick]')].map(e => e.getAttribute('data-lang-pick') + ':' + e.getAttribute('aria-checked')).join(' '), text: document.querySelector('[data-pub-lang]').textContent }));
    const en = await page();
    await shot(p, 'lingua-en');
    await tapSel(p, '[data-lang-pick="it"]'); await w(p, 2500);
    const it = await page();
    await shot(p, 'lingua-it');
    const after = await p.evaluate(() => localStorage.getItem('bt-lang-pref')), acc = await saved(p);
    await ctx.close();
    // un altro telefono in italiano: entra chi ha scelto l'inglese nell'account → l'app diventa inglese
    const o = await open(b, { seed: { addDocs: { 'users/a@b.it': { name: 'Tester', nick: 'Tester', email: 'a@b.it', app2: { lang: 'en' } } } } });
    await login(o.p); await w(o.p, 1500);
    const other = await o.p.evaluate(() => localStorage.getItem('bt-lang-pref'));
    await o.ctx.close();
    assert(a.pref === 'en' && a.acc === 'en', 'resta inglese dopo l\'accesso e si salva: ' + JSON.stringify(a));
    assert(acc === 'it', 'il cambio si salva nell\'account: ' + acc);
    assert(other === 'en', 'la lingua dell\'account vale su un altro telefono: ' + other);
    assert(row.includes('Profilo') && !row.includes('Profilo pubblico'), 'la voce si chiama Profilo: ' + row);
    assert(en.title === 'Profile' && en.on === 'it:false en:true' && /App language/.test(en.text), 'pagina in inglese: ' + JSON.stringify(en));
    assert(it.title === 'Profilo' && it.on === 'it:true en:false' && /Lingua dell'app/.test(it.text) && after === 'it', 'torna in italiano: ' + JSON.stringify(it) + after);
    assert(!errs.length, errs.join(' | '));
  },

  async 'Pensieri di Enzo: puntini, poi il passo vero con le fonti usate; risposta con la frase chiave evidenziata; la riga piccola apre i passi'(b) {
    const { ctx, p, errs } = await enzo(b);
    await p.fill('[data-enzo-input]', 'chi era Ayrton Senna?'); await p.press('[data-enzo-input]', 'Enter');
    const read = () => p.evaluate(() => { const t = [...document.querySelectorAll('[data-enzo-think]')].pop(), b = t && t.querySelector('[data-enzo-think-pill]'); return t ? { st: t.getAttribute('data-enzo-think'), pill: b && b.getAttribute('data-enzo-think-pill'), step: b && b.querySelector('[data-enzo-step]').textContent, src: [...t.querySelectorAll('[data-enzo-think-src]')].map(e => e.getAttribute('data-enzo-think-src')).join(), w: b ? b.offsetWidth : 0, list: t.querySelectorAll('li').length } : null; });
    await w(p, 160); const dots = await read(); await shot(p, 'enzo-1-puntini');
    await w(p, 480); const wiki = await read(); await shot(p, 'enzo-2-wikipedia');
    await w(p, 900); const ai = await read(); await shot(p, 'enzo-3-ai');
    await p.waitForSelector('[data-stream="done"]', { timeout: 8000 }); await w(p, 1300);
    const done = await read();
    const mark = await p.evaluate(() => { const m = [...document.querySelectorAll('[data-stream-mark]')]; return { n: m.length, text: m.map(e => e.parentElement.textContent).join(' '), full: m.every(e => getComputedStyle(e).transform === 'none' || /^matrix\(1, 0, 0, 1/.test(getComputedStyle(e).transform)) }; });
    await shot(p, 'enzo-4-risposta');
    await tapSel(p, '[data-enzo-think-toggle]'); await w(p, 300);
    const openList = await read(); await shot(p, 'enzo-5-passi');
    await ctx.close();
    assert(dots.st === 'run' && dots.pill === 'dots' && dots.list === 0, 'prima i puntini: ' + JSON.stringify(dots));
    assert(wiki.pill === 'step' && wiki.step === 'Cerco su Wikipedia…' && wiki.src === 'wiki' && wiki.w > dots.w, 'il passo vero con la W: ' + JSON.stringify(wiki));
    assert(ai.step === "Non la so: chiedo all'AI…" && ai.src === 'wiki,ai', 'poi l\'AI: ' + JSON.stringify(ai));
    assert(done.st === 'done' && done.src === 'wiki,ai' && done.list === 0 && openList.list >= 3, 'finito: riga piccola, i passi si aprono: ' + JSON.stringify([done, openList]));
    assert(mark.text === 'Senna ha vinto tre mondiali con la McLaren, nel 1988, nel 1990 e nel 1991.' && mark.full, 'frase chiave evidenziata: ' + JSON.stringify(mark));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Campo di Enzo: lettere sotto il testo vero, suggerimento in grigio accettato con Tab e col tocco; cancellare e inviare puliscono'(b) {
    const { ctx, p, errs } = await enzo(b);
    await p.click('[data-enzo-input]'); await p.keyboard.type('Quando', { delay: 40 }); await w(p, 900);
    const g1 = await field(p); await shot(p, 'campo-1-suggerimento');
    await p.keyboard.type(' è', { delay: 40 }); await w(p, 120);
    const g2 = await field(p);
    await p.keyboard.press('Tab'); await w(p, 160); await shot(p, 'campo-2-accetta'); await w(p, 900);
    const g3 = await field(p); await shot(p, 'campo-3-accettato');
    for (let i = 0; i < 9; i++) await p.keyboard.press('Backspace');
    await w(p, 1000);
    const g4 = await field(p);
    await p.tap('[data-spring-accept]'); await w(p, 900);
    const g5 = await field(p);
    await p.keyboard.press('Enter'); await w(p, 90); await shot(p, 'campo-4-invio'); await w(p, 1500);
    const g6 = await field(p), msg = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-msg="me"]')].pop().textContent);
    await p.fill('[data-enzo-input]', 'forza 🏎️👨‍👩‍👧 dai'); await w(p, 700);
    const g7 = await field(p);
    await ctx.close();
    assert(g1.typed === 'Quando' && g1.ghost === ' è la prossima gara?' && g1.chip === 'visible' && g1.wide === 'wide' && g1.color === 'rgba(0, 0, 0, 0)', 'suggerimento: ' + JSON.stringify(g1));
    assert(g1.chipName === 'Completa: Quando è la prossima gara?', 'nome del tasto: ' + g1.chipName);
    assert(g2.ghost === ' la prossima gara?' && g2.typed === 'Quando è', 'scrivendo il suggerimento si accorcia: ' + JSON.stringify(g2));
    assert(g3.value === 'Quando è la prossima gara?' && g3.typed === g3.value && !g3.ghost && g3.chip === 'hidden' && g3.focus && g3.drift < 1.5, 'Tab accetta e resta nel campo: ' + JSON.stringify(g3));
    assert(g4.value === 'Quando è la pross' && g4.ghost === 'ima gara?', 'dopo la cancellazione: ' + JSON.stringify(g4));
    assert(g5.value === 'Quando è la prossima gara?' && g5.focus, 'il tocco accetta: ' + JSON.stringify(g5));
    assert(g6.value === '' && g6.typed === '' && g6.wide === 'row' && msg === 'Quando è la prossima gara?', 'inviato: ' + JSON.stringify(g6) + msg);
    assert(g7.typed === g7.value && g7.drift < 1.5, 'faccine: ' + JSON.stringify(g7));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Campo di Enzo con "Rimuovi animazioni": tutto fermo ma funziona'(b) {
    const { ctx, p, errs } = await enzo(b, { reducedMotion: 'reduce' });
    await p.click('[data-enzo-input]'); await p.keyboard.type('Ultime'); await w(p, 600);
    const g = await field(p);
    await p.keyboard.press('Tab'); await w(p, 60);
    const a = await field(p), moving = await p.evaluate(() => document.querySelectorAll('.bt-ch.in, .bt-ch.out, .bt-ch.fly').length);
    await p.keyboard.press('Enter'); await w(p, 300);
    const state = await p.evaluate(() => [...document.querySelectorAll('[data-enzo-think]')].pop().getAttribute('data-enzo-think'));
    await ctx.close();
    assert(g.ghost === ' notizie' && a.value === 'Ultime notizie' && !moving && state === 'done', JSON.stringify([g, a, moving, state]));
    assert(!errs.length, errs.join(' | '));
  },

  // La pillola è bianca: sulla riga di pixel poco sotto il suo bordo alto (sopra le lettere) dev'essere un pezzo solo.
  async 'Titolo della notizia: la pillola è intera, senza tagli, negli schermi a 1,25 e 1,1'(b) {
    const TITLE = 'La Ferrari scioglie il V10 sulla neve: la sua storia';
    const NEWS = { 'shared/bt-news': { __arr: [{ id: 'lungo', title: TITLE, summary: 'Prova', category: 'GARA', author: 'Team B&T', image: '', published: true, date: '2026-10-07T11:00:00', content: 'Uno.\n\nDue.' }] } };
    const bad = [];
    for (const dsf of [1.25, 1.1]) {
      const { ctx, p } = await open(b, { seed: { addDocs: NEWS }, dsf });
      await login(p); await w(p, 600);
      await tapSel(p, '[data-featured="lungo"]');
      await p.waitForSelector('[data-read="run"] [data-read-pill]', { state: 'attached', timeout: 5000 });
      for (let i = 0; i < 14; i++) {
        await w(p, 170);
        const box = await p.evaluate(() => { const e = document.querySelector('[data-read-pill]'); if (!e || getComputedStyle(e).opacity < .98) return null; const l = e.children[0].getBoundingClientRect(), r = e.children[2].getBoundingClientRect(); return { x: l.left, y: l.top, w: r.right - l.left, h: l.height }; });
        if (!box || box.w < 24) continue;
        const png = await p.screenshot({ clip: { x: Math.max(0, box.x - 4), y: box.y, width: box.w + 8, height: box.h } });
        const runs = await p.evaluate(async b64 => {
          const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
          const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
          const g = c.getContext('2d'); g.drawImage(im, 0, 0);
          const d = g.getImageData(0, Math.max(2, Math.round(im.height * .1)), im.width, 1).data;
          let n = 0, on = false;
          for (let x = 0; x < im.width; x++) { const v = d[x * 4] > 200 && d[x * 4 + 2] > 200; if (v && !on) n++; on = v; }
          return n;
        }, png.toString('base64'));
        if (runs > 1) { bad.push(dsf + ': ' + runs + ' pezzi'); if (OUT) fs.writeFileSync(path.join(OUT, `pillola-${dsf}-${i}.png`), png); }
        else if (OUT && i === 6) fs.writeFileSync(path.join(OUT, `pillola-ok-${dsf}.png`), png);
      }
      await ctx.close();
    }
    assert(!bad.length, 'pillola tagliata: ' + bad.join(', '));
  },
});
