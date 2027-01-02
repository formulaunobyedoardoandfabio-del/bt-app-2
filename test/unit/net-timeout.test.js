// 6/12: chiamate del server con un tempo massimo (api/_lib/net.js). Un servizio che non risponde viene fermato.
// Uso: node test/unit/net-timeout.test.js
const assert = require('assert');
const { fetchT, TIMEOUT_MS } = require('../../api/_lib/net');

let pass = 0, fail = 0;
const t = async (n, f) => { try { await f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + '\n      → ' + e.message); } };
// fetch finto: non risponde mai, ma si ferma quando il segnale scatta (come quello vero).
const hang = (url, o) => new Promise((res, rej) => { if (o && o.signal) o.signal.addEventListener('abort', () => rej(o.signal.reason)); });

(async () => {
  const keep = setInterval(() => {}, 1000);   // il timer di AbortSignal.timeout non tiene vivo Node da solo
  await t('servizio che non risponde: fermato al tempo massimo', async () => {
    global.fetch = hang;
    const t0 = Date.now();
    const err = await fetchT('https://lento.example', {}, 80).then(() => null, e => e);
    assert.ok(err && err.name === 'TimeoutError', 'errore di tempo: ' + (err && err.name));
    assert.ok(Date.now() - t0 < 2000, 'fermato presto');
  });
  await t('risposta veloce: passa com\'è, con le opzioni di chi chiama', async () => {
    let seen = null;
    global.fetch = (url, o) => { seen = o; return Promise.resolve({ ok: true, url }); };
    const r = await fetchT('https://veloce.example', { method: 'POST', headers: { a: '1' } });
    assert.ok(r.ok && seen.method === 'POST' && seen.headers.a === '1' && seen.signal, 'opzioni e segnale');
    assert.strictEqual(TIMEOUT_MS, 10000);
  });
  await t('chi passa già un suo segnale decide da solo', async () => {
    let seen = null;
    global.fetch = (url, o) => { seen = o; return Promise.resolve({ ok: true }); };
    const mine = new AbortController().signal;
    await fetchT('https://x.example', { signal: mine });
    assert.strictEqual(seen.signal, mine);
  });
  clearInterval(keep);
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
