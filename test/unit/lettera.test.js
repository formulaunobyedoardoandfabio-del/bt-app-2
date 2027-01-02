// Prove del modulo lettera (src/services/lettera.js), col Firebase finto: una lettera a Babbo Natale per documento,
// testo obbligatorio, senza rete "offline", e cancellazione delle lettere di chi elimina l'account.
// Uso: node test/unit/lettera.test.js [filtro]
const assert = require('assert');
const { setupWindow } = require('./node-window');
const F = require('../../src/services/firebase');
const { createLettera, LETTERA_MSG, TEXT_MAX } = require('../../src/services/lettera');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const NOW = Date.parse('2026-12-05T10:00:00Z');
function ctx(docs = {}) {
  const { firebase } = setupWindow({ seed: { addDocs: docs } });
  const lt = createLettera({ ...F, now: () => NOW });
  const letters = () => Object.entries(firebase.__fake.docs()).filter(([k]) => k.startsWith('shared/bt-lettera-'));
  return { fake: firebase.__fake, lt, letters };
}

t('invio con l\'account: shared/bt-lettera-<id> = {id, text, sign, user, name, date, year}', async () => {
  const c = ctx();
  const out = await c.lt.send({ text: '  vorrei un posto in tribuna alla prima gara  ', sign: ' Edo ', email: 'a@b.it', name: 'Edoardo' });
  const all = c.letters();
  assert.strictEqual(all.length, 1);
  const [path, d] = all[0];
  assert.strictEqual(path, 'shared/bt-lettera-' + d.id);
  assert.deepStrictEqual({ ...d, id: 'x' }, { id: 'x', text: 'vorrei un posto in tribuna alla prima gara', sign: 'Edo', user: 'a@b.it', name: 'Edoardo', date: '2026-12-05T10:00:00.000Z', year: 2026 });
  assert.deepStrictEqual(out, d);
});

t('da ospite: user "anonimo", niente nome; testo tagliato a 600 caratteri, firma a 40', async () => {
  const c = ctx();
  const d = await c.lt.send({ text: 'a'.repeat(700), sign: 'b'.repeat(60), name: 'Non si salva' });
  assert.strictEqual(d.user, 'anonimo');
  assert.ok(!('name' in d));
  assert.strictEqual(d.text.length, TEXT_MAX);
  assert.strictEqual(d.sign.length, 40);
});

// 13/12 (QA 4): senza rete Firestore tiene la scrittura e dopo 20 s l'app smette di aspettare: la lettera parte lo stesso
// quando torna la rete, e rispedita dallo schermo (stesso id) resta una. Senza Firebase caricato non parte niente.
t('senza testo non parte (codice "text"); senza rete tempo scaduto "queued": arriva quando torna la rete, rispedita resta una', async () => {
  const c = ctx();
  for (const text of ['', '   ', 'ok']) await assert.rejects(c.lt.send({ text }), e => e.code === 'text');
  c.fake.offline = true;
  await assert.rejects(c.lt.send({ text: 'vorrei la tuta della mia scuderia', id: 'lett01' }), e => e.code === 'queued' && e.message === LETTERA_MSG.queued);
  assert.strictEqual(c.letters().length, 0, 'senza rete non è ancora arrivata');
  c.fake.offline = false;
  await new Promise(r => setTimeout(r, 30));
  assert.strictEqual(c.letters().length, 1, 'tornata la rete la lettera arriva lo stesso');
  await c.lt.send({ text: 'vorrei la tuta della mia scuderia', id: 'lett01' });
  assert.strictEqual(c.letters().length, 1, 'rispedita: sempre una lettera');
  const off = createLettera({ ...F, now: () => NOW, ss: async () => { throw Object.assign(new Error('offline'), { code: 'offline' }); } });
  await assert.rejects(off.send({ text: 'vorrei la tuta della mia scuderia' }), e => e.code === 'offline' && e.message === LETTERA_MSG.offline);
});

t('eliminazione account: cleanupFor toglie solo le lettere con user == email', async () => {
  const c = ctx({
    'shared/bt-lettera-old1': { id: 'old1', text: 'uno', user: 'fabio@b.it', date: '2026-12-01T00:00:00.000Z', year: 2026 },
    'shared/bt-lettera-old2': { id: 'old2', text: 'due', user: 'marco@b.it', date: '2026-12-01T00:00:00.000Z', year: 2026 },
    'shared/bt-feedback-x': { id: 'x', user: 'fabio@b.it', msg: 'non è una lettera' },
  });
  await c.lt.send({ text: 'vorrei vedere un pit stop dal vivo', email: 'fabio@b.it' });
  await c.lt.cleanupFor({ email: 'fabio@b.it', name: 'Fabio' });
  const left = Object.keys(c.fake.docs()).filter(k => k.startsWith('shared/bt-lettera-') || k === 'shared/bt-feedback-x').sort();
  assert.deepStrictEqual(left, ['shared/bt-feedback-x', 'shared/bt-lettera-old2']);
});

(async () => {
  const filter = process.argv[2] ? new RegExp(process.argv[2], 'i') : null;
  for (const [name, fn] of tests) {
    if (filter && !filter.test(name)) continue;
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e && e.message).split('\n').slice(0, 6).join('\n        ')); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
