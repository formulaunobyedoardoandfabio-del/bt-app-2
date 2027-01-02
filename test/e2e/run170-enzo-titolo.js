// 27/12: due disegni di designbookmark.com/motion sulle molle di src/logic/motion.js (src/ui/effetti.jsx).
// Enzo ("Streaming reply"): l'ultima risposta arriva una parola alla volta (ogni parola sale e compare), il fumetto ha già
// la sua misura finale e cresce solo lo sfondo; una risposta lunga dura circa 2,5 s; il testo finale è quello della
// risposta, a capo compresi; i messaggi vecchi sono testo normale; con "Rimuovi animazioni" il testo intero subito.
// Articolo ("Read along"): all'apertura una pillola legge il titolo una volta, parola per parola, poi sparisce e il
// titolo resta quello; con "Rimuovi animazioni" niente pillola.
// Uso: node test/build-test.js && node test/e2e/run170-enzo-titolo.js [filtro]
const { open, w, tapSel, login, assert, run } = require('./helpers');

// Campionatore nella pagina (come run167): a ogni frame, per ms millisecondi, salva in window.__samp quello che legge `src`.
const startSampler = (p, ms, src) => p.evaluate(([ms, src]) => {
  const fn = new Function('return (' + src + ')()');
  window.__samp = [];
  const t0 = performance.now();
  const loop = () => { const t = performance.now() - t0; window.__samp.push({ t, v: fn() }); if (t < ms) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}, [ms, src]);
const samples = p => p.evaluate(() => window.__samp);

// ---------- Enzo ----------
const news = n => ({ id: 'n' + n, title: 'Notizia numero ' + n, summary: 'Riassunto ' + n, category: 'NEWS', author: 'Team B&T', image: '', published: true, date: '2026-12-2' + n + 'T10:00:00', content: 'Testo della notizia ' + n + '.' });
const SEED = { addDocs: { 'shared/bt-news': { __arr: [1, 2, 3].map(news) } } };
// Risposta lunga dell'AI (90 parole, con un a capo): a 0,07 s per parola durerebbe più di 6 s.
const LONG = 'Senna ha vinto tre mondiali con la McLaren, nel 1988, nel 1990 e nel 1991.\n\n'
  + Array.from({ length: 78 }, (_, i) => ['curva', 'giro', 'pioggia', 'sorpasso', 'box', 'gomme'][i % 6]).join(' ') + ' fine.';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
const ROUTES = {
  'https://it.wikipedia.org/**': async r => {   // Wikipedia senza risultati: la domanda passa all'AI
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    const u = new URL(r.request().url());
    if (u.pathname === '/w/rest.php/v1/search/page') return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{"pages":[]}' });
    return r.fulfill({ status: 404, headers: CORS, body: '{}' });
  },
  'https://bt-app-2.vercel.app/api/enzo-ai*': async r => {
    const m = r.request().method();
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ ok: true, models: [] }) });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ ok: true, text: LONG, provider: 'Groq' }) });
  },
};
// Ultimo fumetto di Enzo: parole (opacità e spostamento), sfondo (scala), misura, testo
const ENZO = `() => {
  const ms = [...document.querySelectorAll('[data-enzo-msg="enzo"]')], m = ms[ms.length - 1];
  if (!m) return null;
  const ws = [...m.querySelectorAll('[data-stream-word]')], bg = m.querySelector('[data-stream-bg]');
  const op = e => e.style.opacity === '' ? 1 : +e.style.opacity;
  const sc = bg && /scale\\(([-\\d.]+), ([-\\d.]+)\\)/.exec(bg.style.transform);
  return { n: ms.length, words: ws.length, low: ws.filter(e => op(e) < 1).length, shifted: ws.filter(e => /translateY\\((?!0\\.00px)/.test(e.style.transform)).length,
    sy: sc ? +sc[2] : 1, h: m.offsetHeight, st: m.getAttribute('data-stream'), text: m.textContent, ws: getComputedStyle(m).whiteSpace };
}`;
async function askLong(b, opts) {
  const o = await open(b, { seed: SEED, routes: ROUTES, ...opts });
  await login(o.p); await w(o.p, 900);
  await tapSel(o.p, '[data-enzo-search]'); await w(o.p, 900);
  await startSampler(o.p, 9000, ENZO);
  await o.p.fill('[data-enzo-input]', 'chi era Ayrton Senna?'); await o.p.press('[data-enzo-input]', 'Enter');
  await w(o.p, 9300);
  const s = (await samples(o.p)).filter(x => x.v && x.v.text === LONG);   // da quando c'è il fumetto della risposta
  const older = await o.p.evaluate(() => { const m = document.querySelector('[data-enzo-msg="enzo"]'); return { text: m.textContent, words: m.querySelectorAll('[data-stream-word]').length, st: m.getAttribute('data-stream') }; });
  return { ...o, s, older };
}

// ---------- Articolo ----------
const TITLE = 'Leclerc in pole a Monza con un giro perfetto';
const NEWS = { 'shared/bt-news': { __arr: [{ id: 'lungo', title: TITLE, summary: 'Il giro della pole', category: 'GARA', author: 'Team B&T', image: '', published: true, date: '2026-10-07T11:00:00', content: 'Paragrafo uno.\n\nParagrafo due.' }] } };
const PILL = `() => {
  const h = document.querySelector('[data-article-title]');
  if (!h) return null;
  const pl = h.querySelector('[data-read-pill]'), ws = [...h.querySelectorAll('[data-read-word]')];
  const tr = pl && /translate\\(([-\\d.]+)px, ([-\\d.]+)px\\)/.exec(pl.style.transform);
  return { pill: !!pl, x: tr ? +tr[1] : null, y: tr ? +tr[2] : null, op: pl ? +getComputedStyle(pl).opacity : null, st: h.getAttribute('data-read'),
    dark: ws.filter(e => getComputedStyle(e).color === 'rgb(0, 0, 0)').length, text: h.textContent };
}`;
async function openTitle(b, opts) {
  const o = await open(b, { seed: { addDocs: NEWS }, ...opts });
  await login(o.p); await w(o.p, 600);
  await startSampler(o.p, 6500, PILL);
  await tapSel(o.p, '[data-featured="lungo"]');
  await w(o.p, 6800);
  const s = (await samples(o.p)).filter(x => x.v);
  const end = await o.p.evaluate(() => {
    const h = document.querySelector('[data-article-title]');
    return { tag: h.tagName, text: h.textContent, pills: h.querySelectorAll('[data-read-pill]').length, lines: Math.round(h.offsetHeight / (parseFloat(getComputedStyle(h).fontSize) * 1.25)),
      colors: [...new Set([...h.querySelectorAll('[data-read-word]')].map(e => getComputedStyle(e).color))], title: getComputedStyle(h).color };
  });
  return { ...o, s, end };
}

run({
  async 'Enzo: la risposta arriva una parola alla volta, il fumetto non cambia misura, lo sfondo cresce; lunga ma finita entro 3 s; testo finale identico (a capo compresi); il messaggio vecchio è testo normale'(b) {
    const { ctx, p, errs, s, older } = await askLong(b, {});
    await ctx.close();
    assert(s.length > 10, 'il fumetto della risposta non è arrivato: ' + s.length + ' campioni');
    const t0 = s[0].t, at = ms => s.find(x => x.t >= t0 + ms), first = s[0].v, last = s[s.length - 1].v;
    assert(first.words > 80, 'parole come span: ' + first.words);
    assert(s.some(x => x.t - t0 < 2000 && x.v.low > 0 && x.v.low < x.v.words), 'mentre scrive alcune parole sono già comparse e altre no: ' + JSON.stringify(s.slice(0, 40).map(x => x.v.low)));
    assert(s.some(x => x.v.shifted > 0), 'le parole salgono (translateY)');
    assert(first.sy < 0.6 && s.some(x => x.v.sy > first.sy + 0.2), 'lo sfondo parte piccolo e cresce: ' + first.sy + ' → ' + Math.max(...s.map(x => x.v.sy)));
    assert(s.every(x => x.v.h === first.h), 'il fumetto ha la misura finale dall\'inizio: ' + [...new Set(s.map(x => x.v.h))].join(','));
    const t3 = at(3000), t4 = at(4000);
    assert(t3 && t3.v.low === 0 && t3.v.sy > 0.99, 'dopo 3 s tutte le parole a opacità 1 e lo sfondo pieno (risposta lunga accorciata): ' + JSON.stringify(t3 && { low: t3.v.low, sy: t3.v.sy }));
    assert(t4 && t4.v.st === 'done' && t4.v.shifted === 0 && t4.v.sy === 1, 'dopo 4 s fermo, senza stili: ' + JSON.stringify(t4 && { st: t4.v.st, shifted: t4.v.shifted, sy: t4.v.sy }));
    assert(last.text === LONG && last.ws === 'pre-line', 'testo finale identico alla risposta, a capo compresi: ' + JSON.stringify(last.text.slice(0, 90)));
    assert(older.text.length > 5 && older.words === 0 && older.st === null, 'il saluto (vecchio) è testo normale: ' + JSON.stringify(older));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Enzo con "Rimuovi animazioni": il testo intero subito, niente parole animate'(b) {
    const { ctx, p, errs, s } = await askLong(b, { reducedMotion: 'reduce' });
    await ctx.close();
    assert(s.length > 0, 'il fumetto della risposta non è arrivato');
    assert(s.every(x => x.v.words === 0 && x.v.st === null && x.v.text === LONG), 'testo intero dal primo frame, senza span: ' + JSON.stringify(s[0].v));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Articolo: la pillola legge il titolo una volta (si muove, va a capo), poi sparisce; il titolo resta identico col colore normale'(b) {
    const { ctx, p, errs, s, end } = await openTitle(b, {});
    await ctx.close();
    const reading = s.filter(x => x.v.pill && x.v.st === 'run');
    assert(reading.length > 10, 'pillola nel titolo mentre legge: ' + reading.length + ' campioni');
    const xs = new Set(reading.map(x => x.v.x)), ys = new Set(reading.map(x => x.v.y));
    assert(xs.size > 5, 'la pillola si muove (transform diverso tra i campioni): ' + [...xs].slice(0, 8).join(','));
    assert(reading.some(x => x.v.op > 0.9), 'pillola visibile mentre legge');
    assert(reading.some(x => x.v.dark === 1), 'la parola sotto la pillola ha il colore scuro della pagina');
    if (end.lines >= 2) assert(ys.size > 1, 'titolo su ' + end.lines + ' righe: la pillola passa alla riga sotto');
    const last = s[s.length - 1].v;
    assert(last.st === 'done' && last.op === 0, 'finito: pillola a opacità 0: ' + JSON.stringify(last));
    assert(end.tag === 'H1' && end.text === TITLE, 'titolo identico: ' + JSON.stringify(end.text));
    assert(end.colors.length === 1 && end.colors[0] === end.title && end.title === 'rgb(244, 242, 239)', 'tutte le parole col colore del titolo: ' + JSON.stringify(end));
    assert(s.every(x => x.v.text === TITLE), 'il testo del titolo non cambia mai');
    assert(!errs.length, errs.join(' | '));
  },

  async 'Articolo con "Rimuovi animazioni": niente pillola, titolo normale'(b) {
    const { ctx, p, errs, end } = await openTitle(b, { reducedMotion: 'reduce' });
    await ctx.close();
    assert(end.pills === 0 && end.text === TITLE && end.colors.length === 0, 'senza pillola e senza parole separate: ' + JSON.stringify(end));
    assert(!errs.length, errs.join(' | '));
  },
});
