// Suggerimenti nella chat di Enzo (27/12). Uso: node test/unit/enzo-suggest.test.js
const assert = require("assert");
const { QUESTIONS, suggest } = require("../../src/logic/enzo-suggest");
const Brain = require("../../src/logic/enzo-brain");

// Ogni domanda suggerita è una che Enzo capisce davvero.
QUESTIONS.forEach(q => assert.notStrictEqual(Brain.understand(q).intent, "unknown", "Enzo non capisce: " + q));

assert.strictEqual(suggest("Quando è"), " la prossima gara?");
assert.strictEqual(suggest("quando e"), " la prossima gara?");   // accenti e maiuscole non contano
assert.strictEqual(suggest("cos’è l'un"), "dercut?");
assert.strictEqual(suggest("q"), "");                             // una lettera sola: niente
assert.strictEqual(suggest("  chi"), "");
assert.strictEqual(suggest("zzz"), "");
assert.strictEqual(suggest("Ultime notizie"), "");                // già completa
assert.strictEqual(suggest("quanti", ["Quanti giri ha Monza?"]), " giri ha Monza?");   // prima le tue
assert.strictEqual(suggest(null), "");
console.log("OK enzo-suggest: " + QUESTIONS.length + " domande");
