// Allenamento (2/1/2027): si legge la spiegazione e si sceglie la parola giusta. Domande e risposte vengono dal glossario
// (src/logic/glossary.js), quindi niente da inventare. La difficoltà segue il livello (src/logic/level.js):
//  0 Primo giro: parole di base, 3 risposte, senza tempo; 1 Pilota: tutte, 4 risposte, 20 secondi;
//  2 Ingegnere: parole tecniche, 4 risposte dello stesso argomento quando ci sono, 10 secondi.
const { GLOSSARY, isHard, groupOf, titleOf } = require("./glossary");

const ROUND = 8;
const RULES = [{ options: 3, secs: null }, { options: 4, secs: 20 }, { options: 4, secs: 10 }];

function shuffle(list, rnd) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const norm = s => s.toLowerCase();
// La spiegazione contiene già la parola? Allora la domanda si risponde da sola e non si fa.
const gives = g => g.words.some(w => norm(g.text).includes(norm(w)));

function round(level, rnd = Math.random) {
  const lv = level === 0 || level === 2 ? level : 1, R = RULES[lv];
  const all = GLOSSARY.filter(g => !gives(g));
  const pool = lv === 0 ? all.filter(g => !isHard(g.id)) : lv === 2 ? all.filter(g => isHard(g.id)) : all;
  return shuffle(pool, rnd).slice(0, ROUND).map(g => {
    const rest = all.filter(x => x.id !== g.id && !norm(g.text).includes(norm(x.words[0])));
    const near = shuffle(rest.filter(x => groupOf(x.id) === groupOf(g.id)), rnd), far = shuffle(rest.filter(x => groupOf(x.id) !== groupOf(g.id)), rnd);
    const wrong = (lv === 2 ? [...near, ...far] : lv === 0 ? [...far, ...near] : shuffle(rest, rnd)).slice(0, R.options - 1);
    return { id: g.id, text: g.text, answer: g.id, secs: R.secs, options: shuffle([g, ...wrong], rnd).map(x => ({ id: x.id, label: titleOf(x) })) };
  });
}

module.exports = { ROUND, RULES, round };
