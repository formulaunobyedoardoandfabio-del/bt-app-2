// Prove delle molle (27/12; src/logic/motion.js): il passo della molla come nell'originale di designbookmark, lo
// smorzamento critico 2·√k con "Rimuovi animazioni" (nessun rimbalzo) e il giro che si spegne da solo. Gira in Node.
// Uso: node test/unit/motion.test.js [filtro]
const assert = require('assert');
const path = require('path');
const M = require(path.join(__dirname, '..', '..', 'src', 'logic', 'motion.js'));

// Fa correre una molla per sec secondi a passi di dt; ritorna il punto più alto toccato.
function run(s, sec = 3, dt = 1 / 240) {
  let max = s.x;
  for (let t = 0; t < sec; t += dt) { M.step(s, dt); max = Math.max(max, s.x); }
  return max;
}

const tests = {
  'un passo: prima la velocità, poi la posizione (come l\'originale)'() {
    const s = M.S(0, 100, 10); s.t = 1;
    M.step(s, 0.01);
    assert.ok(Math.abs(s.v - 1) < 1e-12, 'v = a·dt = 100·0,01: ' + s.v);
    assert.ok(Math.abs(s.x - 0.01) < 1e-12, 'x = v·dt con la v nuova: ' + s.x);
    M.step(s, 0.01);
    // a = -100·(0,01 - 1) - 10·1 = 89; v = 1,89; x = 0,0289
    assert.ok(Math.abs(s.v - 1.89) < 1e-12 && Math.abs(s.x - 0.0289) < 1e-12, 'secondo passo: ' + s.v + ' ' + s.x);
  },
  'S: ferma dove nasce, bersaglio uguale; valori di serie 400 e 30'() {
    const s = M.S(3);
    assert.deepStrictEqual(s, { x: 3, v: 0, t: 3, k: 400, c: 30 });
  },
  'senza "Rimuovi animazioni": tune tiene lo smorzamento e settle rimbalza un poco'() {
    M._setReduced(false);
    const s = M.tune(M.S(0), 280, 22);
    assert.strictEqual(s.k, 280); assert.strictEqual(s.c, 22);
    s.t = 1;
    const max = run(s);
    assert.ok(max > 1.01, 'un piccolo rimbalzo oltre il bersaglio: ' + max);
    assert.ok(Math.abs(s.x - 1) < 1e-3, 'arriva: ' + s.x);
  },
  'con "Rimuovi animazioni": smorzamento 2·√k e nessun rimbalzo, per ogni preset'() {
    M._setReduced(true);
    try {
      Object.entries(M.PRESETS).forEach(([name, [k, c]]) => {
        const s = M.make(0, k, c);
        assert.ok(Math.abs(s.c - 2 * Math.sqrt(k)) < 1e-12, name + ': c = ' + s.c);
        s.t = 1;
        const max = run(s);
        assert.ok(max <= 1 + 1e-9, name + ': oltre il bersaglio ' + max);
        assert.ok(Math.abs(s.x - 1) < 1e-3, name + ': non arriva ' + s.x);
      });
      // anche le molle delle due animazioni con valori propri (barre 260 24, parola e occhio 300 24)
      [[260, 24], [300, 24]].forEach(([k, c]) => { const s = M.make(0, k, c); s.t = 1; assert.ok(run(s) <= 1 + 1e-9, k + ' ' + c); });
    } finally { M._setReduced(null); }
  },
  'make = S + tune'() {
    M._setReduced(false);
    assert.deepStrictEqual(M.make(2, 620, 36), { x: 2, v: 0, t: 2, k: 620, c: 36 });
    M._setReduced(null);
  },
  'clamp'() {
    assert.strictEqual(M.clamp(-1, 0, 1), 0); assert.strictEqual(M.clamp(2, 0, 1), 1); assert.strictEqual(M.clamp(.4, 0, 1), .4);
  },
  'tick: il componente si muove, poi si ferma esattamente sul bersaglio e il giro dice "fermo"'() {
    M._setReduced(false);
    const s = M.make(0, 520, 16); s.t = 1;
    let renders = 0;
    const off = M.register({ springs: [s], render() { renders++; } });
    let busy = true, frames = 0;
    while (busy && frames < 600) { busy = M.tick(1 / 60); frames++; }
    off();
    assert.ok(!busy, 'dopo 10 s si muove ancora');
    assert.ok(frames > 10, 'troppo presto: ' + frames);
    assert.strictEqual(s.x, 1); assert.strictEqual(s.v, 0);
    assert.ok(renders >= frames, 'render a ogni passo: ' + renders);
    assert.strictEqual(M.tick(1 / 60), false, 'senza componenti né timer il giro è fermo');
  },
  'after e cancel: i timer scattano col tempo delle molle e tengono acceso il giro'() {
    const hit = [];
    M.after(0.05, () => hit.push('a'));
    const t = M.after(0.02, () => hit.push('x'));
    M.cancel(t);
    assert.strictEqual(M.tick(1 / 60), true, 'un timer in attesa tiene acceso il giro');
    M.tick(1 / 60); M.tick(1 / 60); M.tick(1 / 60);
    assert.deepStrictEqual(hit, ['a']);
    assert.strictEqual(M.tick(1 / 60), false);
  },
  'tick: un passo lungo (telefono fermo) conta al massimo 1/30 di secondo'() {
    const s = M.S(0, 100, 20); s.t = 1;
    const off = M.register({ springs: [s] });
    M.tick(5);
    off();
    const ref = M.S(0, 100, 20); ref.t = 1;
    for (let k = 0; k < 4; k++) M.step(ref, 1 / 120);
    assert.ok(Math.abs(s.x - ref.x) < 1e-12, s.x + ' vs ' + ref.x);
  },
};

let pass = 0, fail = 0;
const filter = process.argv[2] ? new RegExp(process.argv[2], 'i') : null;
for (const [name, fn] of Object.entries(tests)) {
  if (filter && !filter.test(name)) continue;
  try { fn(); pass++; console.log('PASS  ' + name); }
  catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e.message).split('\n')[0].slice(0, 300)); }
}
console.log(`\n${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
