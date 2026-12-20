// Prove del glossario al tocco (src/logic/glossary.js).
// Uso: node test/unit/glossary.test.js
const assert = require('assert');
const { GLOSSARY, findTerms, MAX_TERMS } = require('../../src/logic/glossary');

let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; } catch (e) { fail++; console.log('FALLITA: ' + name + '\n  ' + e.message); } };
const ids = s => findTerms(s).map(x => x.id);
const slice = s => findTerms(s).map(x => s.slice(x.start, x.end));

t('maiuscole e minuscole', () => assert.deepStrictEqual(slice('Un UNDERCUT perfetto'), ['UNDERCUT']));
t('forma con trattino', () => assert.deepStrictEqual(ids('un under-cut riuscito'), ['undercut']));
t('solo parole intere', () => { assert.deepStrictEqual(ids('il software e il boxer'), []); assert.deepStrictEqual(ids('sprinter e polenta'), []); });
t('apostrofo dritto e curvo', () => { assert.deepStrictEqual(slice("grazie all'undercut"), ['undercut']); assert.deepStrictEqual(slice('grazie all’undercut'), ['undercut']); });
t('parole accentate non si spezzano', () => { assert.deepStrictEqual(ids('penalità di 5 secondi'), ['penalita-5s']); assert.deepStrictEqual(ids('la vivacità della scia'), ['scia']); });
t('il termine piu lungo vince', () => {
  assert.deepStrictEqual(ids('Virtual Safety Car in pista'), ['vsc']);
  assert.deepStrictEqual(ids('sosta ai box'), ['pit-stop']);
  assert.deepStrictEqual(ids('safety car e virtual safety car'), ['safety-car', 'vsc']);
});
t('solo la prima volta', () => {
  const s = 'undercut, poi ancora undercut e undercut';
  const f = findTerms(s);
  assert.strictEqual(f.length, 1);
  assert.strictEqual(f[0].start, 0);
});
t('ordine di posizione e indici giusti', () => {
  const s = 'La safety car dopo la pole';
  const f = findTerms(s);
  assert.deepStrictEqual(f.map(x => x.id), ['safety-car', 'pole']);
  f.forEach(x => assert.ok(/safety car|pole/.test(s.slice(x.start, x.end))));
});
t('al massimo 8 termini', () => {
  const s = 'pole giro veloce stint undercut overcut sprint chicane scia budget cap porpoising DNF';
  assert.strictEqual(findTerms(s).length, MAX_TERMS);
  assert.strictEqual(MAX_TERMS, 8);
});
t('un termine non attraversa i paragrafi', () => assert.deepStrictEqual(ids('safety\n\ncar'), []));
t('testo vuoto o strano', () => { assert.deepStrictEqual(findTerms(''), []); assert.deepStrictEqual(findTerms(null), []); assert.deepStrictEqual(findTerms(5), []); });
t('Q1 Q2 Q3 e DNF', () => { assert.deepStrictEqual(ids('eliminato in Q2 con un DNF'), ['q1q2q3', 'dnf']); });
t('DRS dice che era fino al 2025', () => assert.ok(/2025/.test(GLOSSARY.find(g => g.id === 'drs').text)));
t('niente MGU-H', () => assert.ok(!GLOSSARY.some(g => /mgu/i.test(g.words.join(' ') + g.text))));
t('ogni voce e completa', () => {
  GLOSSARY.forEach(g => {
    assert.ok(g.id && g.words.length > 0, g.id);
    const n = g.simple.trim().split(/\s+/).length;
    assert.ok(n >= 2 && n <= 5, g.id + ' simple: ' + g.simple);
    assert.ok(g.text.length > 20 && g.text.length <= 220, g.id + ' text ' + g.text.length);
    assert.ok(!/—|–/.test(g.simple + g.text), g.id + ' trattino lungo');
  });
});
t('id e parole uniche, circa 40 voci', () => {
  assert.strictEqual(new Set(GLOSSARY.map(g => g.id)).size, GLOSSARY.length);
  const all = GLOSSARY.flatMap(g => g.words.map(w => w.toLowerCase()));
  assert.strictEqual(new Set(all).size, all.length);
  assert.ok(GLOSSARY.length >= 40);
});

console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
