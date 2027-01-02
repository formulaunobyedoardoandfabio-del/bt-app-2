// 13/12 (Edoardo): il terminale del Box e Enzo (solo admin) usano la stessa funzione per le righe: src/logic/terminal-run.js.
// Qui: righe di risposta dei codici, conteggio dei sbagliati e blocco di 30 s (salvato fuori, quindi condiviso), codice admin
// che su un non admin risponde come uno sbagliato, azioni che cambiano pagina, riga vuota che non si cancella.
// Uso: node test/unit/terminal-run.test.js
const assert = require('assert');
const SecretCodes = require('../../src/logic/secret-codes');
const { createTerminal } = require('../../src/logic/terminal-run');
let pass = 0, fail = 0;
const ok = name => { pass++; console.log('PASS  ' + name); }, ko = (name, e) => { fail++; console.log('FAIL  ' + name + '\n      → ' + e.message); };
const t = (name, fn) => { try { const r = fn(); if (r && r.then) r.then(() => ok(name), e => ko(name, e)); else ok(name); } catch (e) { ko(name, e); } };

const mk = () => {
  const st = { guard: { fails: 0, until: 0 }, now: Date.parse('2026-12-13T10:00:00Z'), plays: [] };
  const env = {
    SecretCodes, errLog: { list: () => [] }, BtPromo: { CODE_RE: /^[1-9]\d{5}$/ }, PROMO_WHY: { rete: 'Niente rete.' }, adminCode: '777777', nowMs: () => st.now,
    fx: { play: x => st.plays.push(x), buzz: () => {} }, getGuard: () => SecretCodes.cleanGuard(st.guard), setGuard: g => { st.guard = g; },
  };
  return { st, T: createTerminal(env) };
};
const io = () => { const o = { lines: [], states: [], shakes: 0, video: false, opening: { current: false } }; o.say = l => o.lines.push(...l); o.setState = s => o.states.push(s); o.shake = () => { o.shakes++; }; o.setVideo = v => { o.video = v; }; return o; };
const deps = (extra = {}) => ({ isAdmin: false, unlocks: [], custom: [], onToggle: () => {}, ...extra });
const text = o => o.lines.map(l => l[0]);

t('codice di serie: sblocca e scrive le righe del terminale', () => {
  const { T } = mk(), o = io(); let toggled = null;
  assert.strictEqual(T.run('pitwall', deps({ onToggle: id => { toggled = id; } }), o), true);
  assert.strictEqual(toggled, 'pitswipe');
  assert.deepStrictEqual(text(o), ['> *******', 'SBLOCCATO: PIT SWIPE', SecretCodes.UNLOCKS[0].on]);
  assert.deepStrictEqual(o.states, ['granted']);
  const o2 = io(); T.run('PITWALL', deps({ unlocks: ['pitswipe'] }), o2);
  assert.strictEqual(text(o2)[1], 'BLOCCATO DI NUOVO: PIT SWIPE');
});
t('riga vuota: ritorna false e non scrive; con "opening" acceso non fa niente', () => {
  const { T } = mk(), o = io();
  assert.strictEqual(T.run('  ', deps(), o), false);
  assert.strictEqual(T.run('--', deps(), o), false);
  assert.deepStrictEqual(o.lines, []);
  o.opening.current = true;
  assert.strictEqual(T.run('pitwall', deps(), o), false);
  assert.deepStrictEqual(o.lines, []);
});
t('5 codici sbagliati: al quinto il blocco di 30 s, e il blocco è nello stesso posto per chiunque usi la funzione', () => {
  const { T, st } = mk();
  for (let k = 1; k <= 4; k++) { const o = io(); T.run('ZZZ' + k, deps(), o); assert.deepStrictEqual(text(o), ['> ****', 'ACCESSO NEGATO: codice non riconosciuto', 'tentativi prima del firewall: ' + (5 - k)]); assert.strictEqual(o.shakes, 1); }
  const o5 = io(); T.run('ZZZ5', deps(), o5);
  assert.deepStrictEqual(text(o5), ['> ****', 'ACCESSO NEGATO: codice non riconosciuto', 'FIREWALL ATTIVO: terminale chiuso per 30 s']);
  assert.strictEqual(st.guard.until, st.now + 30000);
  const o6 = io(); T.run('PITWALL', deps(), o6);   // un altro "schermo" con la stessa env: è bloccato
  assert.deepStrictEqual(text(o6), ['> *******', 'FIREWALL ATTIVO: riprova tra 30 s']);
  st.now += 31000;
  const o7 = io(); T.run('PITWALL', deps(), o7);
  assert.strictEqual(text(o7)[1], 'SBLOCCATO: PIT SWIPE');
  assert.deepStrictEqual(st.guard, { fails: 0, until: 0 });
});
t('codice admin: su un non admin risponde come uno sbagliato; su un admin apre il pannello dopo 1,1 s', () => {
  const { T } = mk(), o = io();
  T.run('777777', deps(), o);
  assert.deepStrictEqual(text(o), ['> ******', 'ACCESSO NEGATO: codice non riconosciuto', 'tentativi prima del firewall: 4']);
  let opened = 0; const real = global.setTimeout; const timers = [];
  global.setTimeout = (f, ms) => { timers.push([f, ms]); return 0; };
  try {
    const a = io(); T.run('777777', deps({ isAdmin: true, onAdmin: () => { opened++; } }), a);
    assert.deepStrictEqual(text(a), ['> ******', 'ACCESSO CONSENTITO', 'apertura del pannello admin...']);
    assert.strictEqual(a.opening.current, true);
    assert.strictEqual(timers[0][1], 1100); timers[0][0]();
  } finally { global.setTimeout = real; }
  assert.strictEqual(opened, 1);
});
t('azioni: 04 e 06 riservati ai non admin; 07 chiama la notifica; 02 e 03 aprono dopo 0,7 s e fermano le altre righe', () => {
  const { T } = mk(); const real = global.setTimeout; const timers = [];
  global.setTimeout = (f, ms) => { timers.push([f, ms]); return 0; };
  try {
    const o = io(); T.run('04', deps(), o);
    assert.deepStrictEqual(text(o), ['> **', "CODICE RISERVATO ALL'ADMIN"]);
    let n = 0, tour = 0, demo = 0;
    const o2 = io(); T.run('07', deps({ onNotify: () => { n++; } }), o2);
    assert.strictEqual(n, 1); assert.strictEqual(text(o2)[1], 'ESEGUITO: PROVA NOTIFICHE');
    const o3 = io(); T.run('02', deps({ onTour: () => { tour++; } }), o3);
    assert.strictEqual(o3.opening.current, true); assert.strictEqual(timers.pop()[1], 700);
    const o4 = io(); T.run('03', deps({ onDemoRace: () => { demo++; } }), o4);
    assert.strictEqual(o4.opening.current, true);
    const o5 = io(); T.run('01', deps(), o5);
    assert.strictEqual(o5.video, true);
    assert.strictEqual(tour + demo, 0);
  } finally { global.setTimeout = real; }
});
t('codice dell\'admin nel Pannello (custom): titolo e messaggio', () => {
  const { T } = mk(), o = io();
  T.run('monza', deps({ custom: [{ code: 'MONZA', title: 'Tifosi', say: 'Forza Ferrari', action: '' }] }), o);
  assert.deepStrictEqual(text(o), ['> *****', 'CODICE ACCETTATO: TIFOSI', 'Forza Ferrari']);
});
t('codice promo: 6 cifre non del terminale vanno al promo; accettato azzera i sbagliati', async () => {
  const { T, st } = mk(), o = io();
  st.guard = { fails: 3, until: 0 };
  T.run('123456', deps({ onPromo: () => Promise.resolve({ ok: true, days: 7 }) }), o);
  assert.deepStrictEqual(text(o), ['> ******', 'controllo del codice promo...']);
  return Promise.resolve().then(() => Promise.resolve()).then(() => Promise.resolve()).then(() => {
    assert.deepStrictEqual(text(o).slice(2), ['CODICE PROMO ACCETTATO', '7 giorni di Funzioni Pro']);
    assert.deepStrictEqual(st.guard, { fails: 0, until: 0 });
  });
});

t('isCode (Enzo, admin): vero solo per una riga che è esattamente un codice; frasi, promo e vuoto no; non conta come sbagliato', () => {
  const { T, st } = mk();
  const A = { isAdmin: true, custom: [{ code: 'MONZA', title: 'Tifosi', say: '', action: '' }] };
  for (const c of ['06', ' 04 ', 'pitwall', 'PIT-WALL', '1950', '777777', 'monza', '08']) assert.strictEqual(T.isCode(c, A), true, c);
  for (const c of ['', '  ', '?', 'ciao Enzo', 'chi era Senna', '123456', '0606', 'pitwall please', '2026']) assert.strictEqual(T.isCode(c, A), false, c);
  assert.deepStrictEqual(st.guard, { fails: 0, until: 0 }, 'isCode non tocca il contatore dei sbagliati');
  assert.strictEqual(T.isCode('777777', { isAdmin: false }), false, 'per un non admin il codice admin è come uno sbagliato');
});

setTimeout(() => { console.log(`\n${pass} passati, ${fail} falliti`); process.exit(fail ? 1 : 0); }, 50);
