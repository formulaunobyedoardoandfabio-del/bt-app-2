// Regole della guardia del laboratorio (tools/lab-guardia.js).
// Uso: node test/unit/lab-guardia.test.js
const assert = require('assert');
const { problemi } = require('../../tools/lab-guardia');

const results = [];
const t = (name, fn) => { try { fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
const caso = extra => problemi({ ramo: 'sector4-agent-lab', cambi: [], funzioni: [], conflitti: [], ...extra });

t('file nuovi e modifiche normali passano', () => {
  assert.deepStrictEqual(caso({ cambi: [{ stato: 'A', file: 'docs/x.md' }, { stato: 'M', file: 'src/App.jsx' }] }), []);
});
t('i file condivisi sono bloccati', () => {
  for (const file of ['vercel.json', 'HANDOFF.md', '.github/workflows/nuovo.yml', 'scripts/prepare_android.py', 'public/data/a.json', 'firestore.rules']) {
    assert.strictEqual(caso({ cambi: [{ stato: 'M', file }] }).length, 1, file);
  }
});
t('una cancellazione è bloccata (il caso vero: api/highlights.js)', () => {
  assert.strictEqual(caso({ cambi: [{ stato: 'D', file: 'api/highlights.js' }] }).length, 1);
});
t('dodici funzioni passano, tredici no', () => {
  assert.strictEqual(caso({ funzioni: Array(12).fill('f.js') }).length, 0);
  assert.strictEqual(caso({ funzioni: Array(13).fill('f.js') }).length, 1);
});
t('ramo sbagliato e conflitti sono bloccati', () => {
  assert.strictEqual(caso({ ramo: 'tappa-3' }).length, 1);
  assert.strictEqual(caso({ conflitti: ['src/App.jsx'] }).length, 1);
});

for (const [s, n, m] of results) console.log(`${s}  ${n}${m ? '\n      → ' + m : ''}`);
const fail = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - fail} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
