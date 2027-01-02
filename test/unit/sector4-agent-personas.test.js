'use strict';
const assert = require('assert');
const { buildPersonas, metricValues, summarizePersonas } = require('../../tools/sector4-agent-personas');

const signals = {
  ui: { aria: 12, roles: 7, testHooks: 31, reducedMotion: true, responsive: true, focusStyles: false },
  f1: { liveDataService: true, jolpicaService: true, f1DataModule: true, realWeekendData: false, circuitData: true, f1Disclaimer: false },
  functions: { unitTests: 24, browserTests: 50, buildTest: true, suiteRunner: true, offlineTests: false },
  user: { guestFlow: true, loginFlow: true, offlineUi: false, bottomNavigation: true, reducedMotion: true, accessibilityLabels: 12 }
};

const personas = buildPersonas(signals);
assert.strictEqual(personas.length, 100, 'devono esistere 100 personas');
assert.strictEqual(new Set(personas.map(persona => persona.id)).size, 100, 'gli ID devono essere unici');
for (const group of ['UI/UX', 'F1', 'Funzionalità', 'Utenti simulati']) {
  const members = personas.filter(persona => persona.group === group);
  assert.strictEqual(members.length, 25, group);
  assert.strictEqual(new Set(members.map(persona => persona.profile)).size, 25, group + ': profili distinti');
  assert(new Set(members.map(persona => persona.score)).size > 1, group + ': punteggi individuali');
}
assert(personas.every(persona => persona.profile && persona.scenario && persona.focus && persona.observation));
assert(personas.every(persona => persona.score >= 0 && persona.score <= 100));
assert(personas.some(persona => persona.score !== personas[0].score), 'i punteggi devono riflettere priorità diverse');
assert.deepStrictEqual(buildPersonas(signals), personas, 'la simulazione deve essere deterministica');
assert.strictEqual(metricValues('uiux', { ui: { aria: 30, roles: 20, testHooks: 50, reducedMotion: true, responsive: true, focusStyles: true } }).every(metric => metric.value === 100), true);
assert.strictEqual(summarizePersonas(personas).groups.length, 4);
assert.strictEqual(summarizePersonas(personas).average >= 0, true);
assert.deepStrictEqual(summarizePersonas([]), { groups: [], average: 0 });
console.log('PASS 100 personas, 4 gruppi, profili distinti, punteggi individuali, determinismo e riepilogo');
