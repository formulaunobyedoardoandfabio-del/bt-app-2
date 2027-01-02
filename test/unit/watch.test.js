// Diretta accanto (2/1/2027): app installate, ordine della scheda, apertura col plugin o col sito.
// Uso: node test/unit/watch.test.js
const assert = require('assert');
const W = require('../../src/services/watch');
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

t('app installate: chiede solo F1 TV e Sky Go; senza plugin non si sa (null)', async () => {
  let asked = null;
  const plugin = { apps: async x => { asked = x.packages; return { installed: ['it.sky.anywhere'] }; } };
  assert.deepStrictEqual(await W.installed(plugin), ['it.sky.anywhere']);
  assert.deepStrictEqual(asked, ['com.formulaone.production', 'it.sky.anywhere']);
  assert.strictEqual(await W.installed(null), null);
  assert.strictEqual(await W.installed({ apps: async () => { throw new Error('x'); } }), null);
});

t('ordine: ultima scelta in cima, poi le installate, poi le altre', () => {
  assert.deepStrictEqual(W.ordered(null, null).map(p => p.id), ['f1tv', 'skygo', 'now']);
  const a = W.ordered(['it.sky.anywhere'], null);
  assert.deepStrictEqual(a.map(p => p.id), ['skygo', 'f1tv', 'now']);
  assert.ok(a[0].installed && !a[1].installed);
  assert.deepStrictEqual(W.ordered(['it.sky.anywhere'], 'now').map(p => p.id), ['now', 'skygo', 'f1tv']);
});

t('apertura: col plugin chiede la metà dello schermo; senza plugin apre il sito in una scheda nuova', async () => {
  let got = null;
  const plugin = { open: async x => { got = x; return { how: 'app', split: true }; } };
  const f1 = W.PROVIDERS.find(p => p.id === 'f1tv');
  assert.deepStrictEqual(await W.open(plugin, f1), { ok: true, how: 'app', split: true });
  assert.deepStrictEqual(got, { pkg: 'com.formulaone.production', url: 'https://f1tv.formula1.com', adjacent: true });
  let opened = null;
  const win = { open: (u, target) => { opened = [u, target]; } };
  const now = W.PROVIDERS.find(p => p.id === 'now');
  assert.deepStrictEqual(await W.open(null, now, { win }), { ok: true, how: 'web', split: false });
  assert.deepStrictEqual(opened, ['https://www.nowtv.it', '_blank']);
  const broken = { open: async () => { throw new Error('no'); } };
  assert.strictEqual((await W.open(broken, now, { win })).how, 'web', 'plugin che fallisce: il sito');
});

(async () => {
  let pass = 0, fail = 0;
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
