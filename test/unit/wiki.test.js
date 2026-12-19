// Prove della ricerca su Wikipedia (src/services/wiki.js, 19/12) con fetch finto. Uso: node test/unit/wiki.test.js
const assert = require('assert');
const { createWiki, cut, sentences } = require('../../src/services/wiki');
const Sub = require('../../src/logic/enzo-subject');
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); } };

const SENNA = 'Ayrton Senna da Silva (San Paolo, 21 marzo 1960 – Imola, 1º maggio 1994) è stato un pilota automobilistico brasiliano. Detiene tre titoli mondiali di Formula 1. È considerato uno dei più grandi piloti di sempre. Quarta frase che non deve entrare.';
const PAGES = {
  Senna: { pages: [{ title: 'Senna (film)', key: 'Senna_(film)', description: 'film del 2010' }, { title: 'Ayrton Senna', key: 'Ayrton_Senna', description: 'pilota automobilistico brasiliano' }] },
  Monza: { pages: [{ title: 'Monza', key: 'Monza', description: 'comune italiano' }, { title: 'Autodromo nazionale di Monza', key: 'Autodromo_nazionale_di_Monza', description: 'circuito automobilistico italiano' }] },
  Mercurio: { pages: [{ title: 'Mercurio', key: 'Mercurio', description: 'pagina di disambiguazione' }, { title: 'Mercurio (elemento)', key: 'Mercurio_(elemento)', description: 'elemento chimico' }] },
  Napoleone: { pages: [{ title: 'Napoleone Bonaparte', key: 'Napoleone_Bonaparte', description: 'imperatore dei francesi' }] },
};
const SUMS = {
  Ayrton_Senna: { type: 'standard', title: 'Ayrton Senna', extract: SENNA, content_urls: { mobile: { page: 'https://it.m.wikipedia.org/wiki/Ayrton_Senna' }, desktop: { page: 'https://it.wikipedia.org/wiki/Ayrton_Senna' } } },
  Autodromo_nazionale_di_Monza: { type: 'standard', title: 'Autodromo nazionale di Monza', extract: 'L\'autodromo nazionale di Monza è un circuito situato nel parco di Monza.', content_urls: { desktop: { page: 'https://it.wikipedia.org/wiki/Autodromo_nazionale_di_Monza' } } },
  Mercurio: { type: 'disambiguation', title: 'Mercurio', extract: 'Mercurio può riferirsi a:', content_urls: { desktop: { page: 'https://it.wikipedia.org/wiki/Mercurio' } } },
  'Mercurio_(elemento)': { type: 'standard', title: 'Mercurio (elemento)', extract: 'Il mercurio è un elemento chimico.', content_urls: { desktop: { page: 'https://it.wikipedia.org/wiki/Mercurio_(elemento)' } } },
  Napoleone_Bonaparte: { type: 'standard', title: 'Napoleone Bonaparte', extract: 'Napoleone Bonaparte è stato un militare e imperatore francese.', content_urls: { desktop: { page: 'https://it.wikipedia.org/wiki/Napoleone_Bonaparte' } } },
};
function fake({ down = false } = {}) {
  const calls = [];
  const f = async (url, opts) => {
    calls.push({ url, opts });
    if (down) throw new Error('rete');
    const u = new URL(url);
    if (u.pathname === '/w/rest.php/v1/search/page') { const r = PAGES[u.searchParams.get('q')]; return { ok: true, json: async () => r || { pages: [] } }; }
    const key = decodeURIComponent(u.pathname.replace('/api/rest_v1/page/summary/', ''));
    return SUMS[key] ? { ok: true, json: async () => SUMS[key] } : { ok: false, json: async () => ({}) };
  };
  f.calls = calls;
  return f;
}
const mem = () => { const m = {}; return { get: k => (k in m ? JSON.parse(m[k]) : null), set: (k, v) => { m[k] = JSON.stringify(v); }, raw: m }; };

(async () => {
  await t('soggetto: tolti "chi è", articoli e punteggiatura; 1-5 parole', () => {
    const c = [['chi era Senna?', 'Senna'], ["cos'è il DRS?", 'DRS'], ['parlami della Ferrari!', 'Ferrari'], ['storia di Monza', 'Monza'], ['che cos’è l’Halo', 'Halo'], ['dimmi di Niki Lauda', 'Niki Lauda']];
    for (const [q, s] of c) assert.strictEqual(Sub.subjectOf(q), s, q);
    for (const q of ['chi è primo in classifica', 'quanti punti ha Leclerc', 'chi è la persona che ha vinto più gare nella storia della Formula 1 a Monza', 'chi era il campione del 1999', "cos'è il fanta"]) assert.strictEqual(Sub.subjectOf(q), null, q);
  });
  await t('"chi era Senna?": sceglie la pagina di motori (non il film), con testo, link e intestazione', async () => {
    const f = fake(), w = createWiki({ fetchImpl: f });
    const r = await w.lookup('chi era Senna?');
    assert.strictEqual(r.title, 'Ayrton Senna');
    assert.strictEqual(r.url, 'https://it.m.wikipedia.org/wiki/Ayrton_Senna');
    assert.ok(f.calls[0].url.startsWith('https://it.wikipedia.org/w/rest.php/v1/search/page?q=Senna&limit=5'), f.calls[0].url);
    assert.ok(f.calls[1].url.endsWith('/api/rest_v1/page/summary/Ayrton_Senna'), f.calls[1].url);
    assert.strictEqual(f.calls[0].opts.headers['Api-User-Agent'], 'Sector4App (bt.formula1@gmail.com)');
  });
  await t('taglia a frasi intere (max 3, ~450 caratteri) senza cambiare le parole', async () => {
    const r = await createWiki({ fetchImpl: fake() }).lookup('chi era Senna');
    assert.ok(r.text.startsWith('Ayrton Senna da Silva (San Paolo, 21 marzo 1960 – Imola, 1º maggio 1994) è stato un pilota automobilistico brasiliano.'));
    assert.ok(SENNA.includes(r.text) && r.text.endsWith('.') && !/Quarta/.test(r.text) && r.text.length <= 450, r.text);
    assert.deepStrictEqual(sentences('Il sig. Rossi è nato a Roma. È un pilota. Corre in F1.'), ['Il sig. Rossi è nato a Roma.', 'È un pilota.', 'Corre in F1.']);
    assert.strictEqual(cut('A. Prima frase lunga abbastanza. ' + 'Parola '.repeat(70) + 'fine. Altra.'), 'A. Prima frase lunga abbastanza.');
  });
  await t('"cos\'è Monza": preferisce il circuito al comune', async () => {
    const r = await createWiki({ fetchImpl: fake() }).lookup('parlami di Monza');
    assert.strictEqual(r.title, 'Autodromo nazionale di Monza');
  });
  await t('pagina di disambiguazione saltata', async () => {
    const r = await createWiki({ fetchImpl: fake() }).lookup('chi è Mercurio');
    assert.strictEqual(r.title, 'Mercurio (elemento)');
  });
  await t('senza ambiguità di motori vale anche il primo risultato', async () => {
    assert.strictEqual((await createWiki({ fetchImpl: fake() }).lookup('chi era Napoleone')).title, 'Napoleone Bonaparte');
  });
  await t('cache 7 giorni: la seconda volta niente rete; scaduta, si richiede; max 100', async () => {
    const f = fake(), s = mem();
    let now = 1000;
    const w = createWiki({ fetchImpl: f, store: s, now: () => now });
    await w.lookup('chi era Senna');
    const n = f.calls.length;
    const again = await w.lookup('chi era SENNA?');
    assert.strictEqual(f.calls.length, n); assert.strictEqual(again.title, 'Ayrton Senna');
    now += 8 * 24 * 3600 * 1000;
    await w.lookup('chi era Senna');
    assert.ok(f.calls.length > n);
    const big = {}; for (let i = 0; i < 120; i++) big['k' + i] = { t: now - i, v: { text: 'x' } };
    s.set('bt-wiki-cache', big);
    await w.lookup('chi era Senna');
    assert.ok(Object.keys(s.get('bt-wiki-cache')).length <= 100);
  });
  await t('errori: rete giù, niente risultati, domanda senza soggetto → null, mai un errore', async () => {
    assert.strictEqual(await createWiki({ fetchImpl: fake({ down: true }) }).lookup('chi era Senna'), null);
    assert.strictEqual(await createWiki({ fetchImpl: fake() }).lookup('chi era Pippozzo'), null);
    assert.strictEqual(await createWiki({ fetchImpl: fake() }).lookup('chi è primo in classifica'), null);
    assert.strictEqual(await createWiki({ fetchImpl: fake() }).lookup(''), null);
    const slow = createWiki({ fetchImpl: () => new Promise(() => {}), timeoutMs: 30 });
    assert.strictEqual(await slow.lookup('chi era Senna'), null);
  });
  console.log(`\n${pass} passati, ${fail} falliti`);
  if (fail) process.exit(1);
})();
