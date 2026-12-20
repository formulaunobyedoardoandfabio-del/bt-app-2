// Voto alle risposte di Enzo (src/services/feedback.js: buildEnzoFeedback, sendEnzo, listEnzo): campi, tagli, ospite.
// Uso: node test/unit/enzo-feedback.test.js
const assert = require('assert');
const { setupWindow } = require('./node-window');
const F = require('../../src/services/firebase');
const { createFeedback, buildEnzoFeedback } = require('../../src/services/feedback');

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const NOW = Date.parse('2026-12-13T10:00:00Z');

t('campi: kind enzo, voto, motivo, fornitore, intent, domanda, risposta, user, t', () => {
  const d = buildEnzoFeedback({ rating: 'down', reason: ' troppo lenta ', provider: 'Groq', intent: 'unknown', question: 'chi era Senna?', answer: 'Un pilota.', email: 'a@b.it', now: NOW, id: 'x1' });
  assert.deepStrictEqual(d, { id: 'x1', kind: 'enzo', rating: 'down', reason: 'troppo lenta', provider: 'Groq', intent: 'unknown', question: 'chi era Senna?', answer: 'Un pilota.', user: 'a@b.it', t: NOW, date: new Date(NOW).toISOString(), appVersion: '2.0.0' });
});
t('tagli: motivo 300, domanda e risposta 500', () => {
  const d = buildEnzoFeedback({ rating: 'up', reason: 'r'.repeat(900), question: 'q'.repeat(900), answer: 'a'.repeat(900), now: NOW });
  assert.strictEqual(d.reason.length, 300);
  assert.strictEqual(d.question.length, 500);
  assert.strictEqual(d.answer.length, 500);
});
t('ospite: user "anonimo"; fornitore di serie "app"; voto non valido = niente', () => {
  const d = buildEnzoFeedback({ rating: 'up', now: NOW });
  assert.strictEqual(d.user, 'anonimo');
  assert.strictEqual(d.provider, 'app');
  assert.strictEqual(d.reason, '');
  assert.strictEqual(buildEnzoFeedback({ rating: 'meh' }), null);
});
t('sendEnzo salva in shared/bt-feedback-<id>; listEnzo li dà, i più nuovi prima; listMine non li mostra', async () => {
  const { firebase } = setupWindow({ seed: {} });
  let n = NOW;
  const fb = createFeedback({ ...F, now: () => n++ });
  await fb.sendEnzo({ rating: 'up', question: 'ciao', answer: 'ciao', email: 'a@b.it' });
  await fb.sendEnzo({ rating: 'down', reason: 'no', question: 'q2', answer: 'a2', email: 'a@b.it' });
  const docs = Object.keys(firebase.__fake.docs()).filter(k => k.startsWith('shared/bt-feedback-'));
  assert.strictEqual(docs.length, 2);
  const l = await fb.listEnzo();
  assert.deepStrictEqual(l.map(x => x.rating), ['down', 'up']);
  assert.deepStrictEqual(await fb.listMine({ email: 'a@b.it' }), []);
  await assert.rejects(() => fb.sendEnzo({ rating: 'x' }));
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e && e.message).split('\n').slice(0, 6).join('\n        ')); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
