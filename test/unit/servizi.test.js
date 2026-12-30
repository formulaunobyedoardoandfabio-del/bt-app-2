// 27/12: Vercel gratis accetta al massimo 12 funzioni in api/. Dal 20/12 erano 13 e poi 14, e ogni pubblicazione del
// sito falliva in un minuto. gp-vote, news-translate e meteo ora passano da api/servizi.js (vercel.json li riscrive lì).
// Uso: node test/unit/servizi.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const results = [];
const t = (name, fn) => {
  return Promise.resolve().then(fn).then(() => results.push(['PASS', name]), e => results.push(['FAIL', name, e.message]));
};

// Ogni file .js o .ts in api/ (anche nelle cartelle) che non inizia con _ né sta in una cartella che inizia con _.
function funzioni(dir, rel = '') {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_') || e.name.startsWith('.')) continue;
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out = out.concat(funzioni(path.join(dir, e.name), r));
    else if (/\.(js|ts|mjs|cjs)$/.test(e.name)) out.push(r);
  }
  return out;
}

function fakeRes() {
  const res = { statusCode: 200, headers: {}, body: '' };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.end = b => { res.body = b || ''; return res; };
  return res;
}

(async () => {
  await t('in api/ ci sono al massimo 12 funzioni (limite di Vercel gratis)', () => {
    const list = funzioni(path.join(ROOT, 'api'));
    assert(list.length <= 12, `${list.length} funzioni: ${list.join(', ')}`);
  });

  await t('vercel.json riscrive /api/gp-vote, /api/news-translate e /api/meteo su /api/servizi', () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
    const S = require('../../api/servizi');
    for (const fn of Object.keys(S.SERVIZI)) {
      const r = (cfg.rewrites || []).find(x => x.source === '/api/' + fn);
      assert(r, 'manca la riscrittura di /api/' + fn);
      assert.strictEqual(r.destination, '/api/servizi?fn=' + fn);
      assert(!fs.existsSync(path.join(ROOT, 'api', fn + '.js')), `api/${fn}.js esiste ancora: sarebbe una funzione in più`);
    }
  });

  await t('il nome del servizio viene da ?fn= o dall\'indirizzo', () => {
    const { nomeServizio } = require('../../api/servizi');
    assert.strictEqual(nomeServizio({ query: { fn: 'meteo' }, url: '/api/servizi?fn=meteo' }), 'meteo');
    assert.strictEqual(nomeServizio({ query: {}, url: '/api/gp-vote?x=1' }), 'gp-vote');
    assert.strictEqual(nomeServizio({ url: '/api/news-translate' }), 'news-translate');
  });

  await t('ogni servizio porta al suo codice; uno sconosciuto risponde 404', async () => {
    const S = require('../../api/servizi');
    assert.strictEqual(S.SERVIZI['gp-vote'](), require('../../api/_lib/gp-vote'));
    assert.strictEqual(S.SERVIZI['news-translate'](), require('../../api/_lib/news-translate'));
    assert.strictEqual(S.SERVIZI.meteo(), require('../../api/_lib/meteo'));
    assert.strictEqual(S.SERVIZI['race-stats'](), require('../../api/_lib/race-stats'));
    const res = fakeRes();
    await S({ query: { fn: 'toString' }, url: '/api/servizi?fn=toString', method: 'GET' }, res);
    assert.strictEqual(res.statusCode, 404);
    assert.deepStrictEqual(JSON.parse(res.body), { ok: false, reason: 'none' });
  });

  await t('una chiamata vera passa al servizio (gp-vote con un metodo sbagliato risponde come prima)', async () => {
    const S = require('../../api/servizi');
    const direct = fakeRes(), via = fakeRes();
    await require('../../api/_lib/gp-vote')({ method: 'DELETE', headers: {}, query: {}, url: '/api/gp-vote' }, direct);
    await S({ method: 'DELETE', headers: {}, query: { fn: 'gp-vote' }, url: '/api/servizi?fn=gp-vote' }, via);
    assert.strictEqual(via.statusCode, direct.statusCode);
    assert.strictEqual(via.body, direct.body);
  });

  for (const [s, n, m] of results) console.log(`${s}  ${n}${m ? '\n      → ' + m : ''}`);
  const fail = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - fail} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
