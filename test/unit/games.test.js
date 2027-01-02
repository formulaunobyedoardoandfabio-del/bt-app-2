// Minigiochi del Garage (2/1/2027): macchine a stati, statistiche, casi limite, salvataggio.
// Uso: node test/unit/games.test.js
const assert = require('assert');
const CC = require('../../src/games/circuit');
const Z = require('../../src/games/zoom');
const X = require('../../src/games/crossword');
const L = require('../../src/games/lights');
const S = require('../../src/games/store');
const Y = require('../../src/games/sync');
const tests = []; const t = (n, f) => tests.push([n, f]);

const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const game = lv => ({ ...CC.newGame(lv, IDS, () => 0) });   // risposta 'a'
t('Circuit: parte visibile 50, 30 e 15%, tutta alla sesta rivelazione', () => {
  assert.deepStrictEqual(['facile', 'media', 'difficile'].map(l => CC.shown(game(l))), [.5, .3, .15]);
  assert.strictEqual(CC.shown({ ...game('difficile'), step: 6 }), 1);
});
t('Circuit: errore e Rivela di più consumano un tentativo; già scelto non conta; sesto errore chiude', () => {
  let g = CC.reduce(game('facile'), { type: 'reveal' });
  g = CC.reduce(g, { type: 'guess', id: 'b' });
  assert.strictEqual(g.step, 3);
  assert.strictEqual(CC.reduce(g, { type: 'guess', id: 'b' }), g);
  assert.strictEqual(CC.reduce(g, { type: 'guess', id: null }), g);
  const won = CC.reduce(g, { type: 'guess', id: 'a' });
  assert.ok(won.phase === 'won' && won.tries === 3);
  assert.strictEqual(CC.reduce(won, { type: 'reveal' }), won, 'a partita finita non succede niente');
  ['c', 'd', 'e'].forEach(id => { g = CC.reduce(g, { type: 'guess', id }); });
  assert.strictEqual(g.step, 6); assert.strictEqual(CC.reduce(g, { type: 'reveal' }), g);
  assert.strictEqual(CC.reduce(g, { type: 'guess', id: 'f' }).phase, 'lost');
  assert.strictEqual(CC.reduce(g, { type: 'giveUp' }).phase, 'lost');
});
t('Circuit: statistiche solo sulle partite finite; senza partite niente percentuali', () => {
  assert.deepStrictEqual([CC.summary(null).n, CC.summary(null).pct, CC.summary({}).rows[0].avg], [0, null, null]);
  let s = CC.addResult({}, game('facile'));
  assert.deepStrictEqual(s, {});
  s = CC.addResult(s, { ...game('facile'), phase: 'won', tries: 2 });
  s = CC.addResult(s, { ...game('facile'), phase: 'won', tries: 3 });
  s = CC.addResult(s, { ...game('difficile'), phase: 'lost' });
  const v = CC.summary(s);
  assert.deepStrictEqual([v.n, v.won, v.pct, v.rows[0].avg, v.rows[2].pct, v.rows[2].avg], [3, 2, 67, 2.5, 0, null]);
});
t('Circuit: ricerca per paese, circuito e località, senza accenti; vuota = tutti', () => {
  const list = [{ name: 'Interlagos', place: 'São Paulo', country: 'Brasile' }, { name: 'Monza', place: 'Monza', country: 'Italia' }];
  assert.strictEqual(CC.search(list, '').length, 2); assert.strictEqual(CC.search(list, '   ').length, 2);
  assert.strictEqual(CC.search(list, 'sao')[0].name, 'Interlagos'); assert.strictEqual(CC.search(list, 'ITALIA')[0].name, 'Monza');
  assert.strictEqual(CC.search(list, 'zzz').length, 0);
});
t('Circuit: il pezzo di pista è lungo quanto deve, anche a cavallo del via', () => {
  const sq = [[0, 0], [10, 0], [10, 10], [0, 10]], len = p => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  [[0, .5], [.9, .3], [.33, 1], [.5, .15], [0, 1]].forEach(([f, s]) => assert.ok(Math.abs(len(CC.slice(sq, f, s)) - 40 * s) < 1e-6, f + ' ' + s));
});
t('Circuit: partita rovinata sul telefono = scartata', () => {
  assert.ok(CC.valid(game('media'), IDS));
  [null, { ...game('media'), answer: 'zz' }, { ...game('media'), step: 9 }, { ...game('media'), level: 'boh' }].forEach(g => assert.ok(!CC.valid(g, IDS)));
});
t('zoom: limiti, spostamento solo se ingrandito, Reimposta', () => {
  const sz = [300, 400];
  assert.deepStrictEqual(Z.pan(Z.BASE, 50, 50, sz), Z.BASE);
  const z = Z.scale(Z.BASE, 2, sz);
  assert.ok(z.k === 2 && Z.moved(z) && Z.pan(z, 9999, 0, sz).x === 150);
  assert.strictEqual(Z.scale(z, 99, sz).k, Z.MAX);
  assert.deepStrictEqual(Z.scale(Z.pan(z, 80, 0, sz), .01, sz), Z.BASE);
  assert.ok(!Z.moved(Z.BASE));
});

t('zoom del cruciverba: la parola toccata sta nel riquadro con caselle comode, in ogni schema e direzione', () => {
  const rc = k => k.split(',').map(Number);
  [[358, 300], [288, 90], [328, 180], [358, 460], [700, 460]].forEach(size => { for (let w = 2975; w < 2995; w++) X.LEVELS.forEach(l => {
    const p = X.puzzle(w, l.id), u = Z.side(size, p.cols, p.rows), inner = Z.grid(size, p.cols, p.rows);
    p.words.forEach(a => {
      const cells = a.cells.map(rc), on = cells[cells.length - 1], z = Z.toWord(size, p.cols, p.rows, cells, on), s = u * z.k, where = p.id + ' ' + a.answer + ' ' + size;
      assert.ok(s >= Math.min(Z.CELL_MIN, u * Z.MAX) - .01, where + ': casella di ' + s);
      const inside = ([r, c]) => { const x = (c + .5 - p.cols / 2) * s + z.x, y = (r + .5 - p.rows / 2) * s + z.y; return Math.abs(x) + s / 2 <= size[0] / 2 + .5 && Math.abs(y) + s / 2 <= size[1] / 2 + .5; };
      assert.ok(inside(on), where + ': casella scelta fuori');
      const whole = Math.min((size[0] - 8) / (a.dir === 'h' ? a.answer.length : 1), (size[1] - 8) / (a.dir === 'h' ? 1 : a.answer.length));
      if (whole >= Z.CELL_MIN && s <= whole) assert.ok(cells.every(inside), where + ': parola tagliata');
      cells.forEach(c => { const q = Z.toCell(z, size, p.cols, p.rows, c), x = (c[1] + .5 - p.cols / 2) * s + q.x, y = (c[0] + .5 - p.rows / 2) * s + q.y; assert.ok(q.k === z.k && Math.abs(x) + s / 2 <= size[0] / 2 + .5 && Math.abs(y) + s / 2 <= size[1] / 2 + .5, where + ': scrivendo esce'); });
      assert.deepStrictEqual(Z.fit(z, size, inner), z);
    });
  }); });
  const p = X.puzzle(2975, 'facile'), c = p.words[0].cells.map(rc), sz = [358, 300];
  assert.ok(Z.toWord(sz, p.cols, p.rows, c, c[0], 3).k === 3, 'lo zoom scelto con le dita, se è di più, resta');
  assert.strictEqual(Z.toCell(Z.BASE, sz, p.cols, p.rows, c[0]), Z.BASE);   // schema intero: scrivendo non si muove
});

t('Cruciverba: parole del banco pulite e senza doppioni', () => X.BANK.forEach(b => {
  const w = b.words.map(x => x[0]); assert.strictEqual(new Set(w).size, w.length);
  const up = t => t.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  b.words.forEach(([a, , c, h]) => { assert.ok(typeof h === 'string' && h.length >= 12 && h.length <= 72 && !/[—]/.test(h) && !/\.$/.test(h), 'aiuto di ' + a + ': ' + h); assert.ok(h !== c && !up(h).includes(a), 'aiuto con la risposta: ' + a); w.forEach(x => assert.ok(!new RegExp('\\b' + x + '\\b').test(up(h)), 'aiuto di ' + a + ' che svela ' + x)); });
  b.words.forEach(([a, lv, c]) => { assert.ok(/^[A-Z]{3,10}$/.test(a), a); assert.ok([0, 1, 2].includes(lv) && c.length > 8 && c.length < 70 && !/[—]/.test(c), a); assert.ok(!c.toUpperCase().includes(a), 'indizio con la risposta: ' + a); });
}));
t('Cruciverba: per 2 anni di settimane ogni schema è completo, incrociato e sempre uguale', () => {
  for (let w = 2975; w < 3080; w++) X.LEVELS.forEach(l => {
    const p = X.puzzle(w, l.id);
    assert.strictEqual(p.words.length, l.words, p.id + ' parole: ' + p.words.length);
    assert.ok(p.rows <= X.SIZE && p.cols <= X.SIZE);
    p.words.forEach(a => {
      assert.strictEqual(a.cells.map(c => p.letters[c]).join(''), a.answer);
      assert.ok(p.words.some(b => b !== a && b.cells.some(c => a.cells.includes(c))), 'parola isolata ' + a.answer);
    });
    // ogni fila di 2 o più lettere è una parola dello schema
    const runs = (h) => { for (let i = 0; i < (h ? p.rows : p.cols); i++) { let run = []; for (let j = 0; j <= (h ? p.cols : p.rows); j++) { const k = h ? i + ',' + j : j + ',' + i; if (p.letters[k]) run.push(k); else { if (run.length > 1) assert.ok(p.words.some(x => x.dir === (h ? 'h' : 'v') && x.cells.join() === run.join()), p.id + ' fila ' + run); run = []; } } } };
    runs(true); runs(false);
  });
});
t('Cruciverba: settimana ISO', () => {
  assert.deepStrictEqual(X.weekLabel(X.weekNo(Date.parse('2026-12-14T12:00:00Z'))), { year: 2026, week: 51 });
  assert.deepStrictEqual(X.weekLabel(X.weekNo(Date.parse('2027-01-02T12:00:00Z'))), { year: 2026, week: 53 });
  assert.deepStrictEqual(X.weekLabel(X.weekNo(Date.parse('2027-01-04T00:00:00Z'))), { year: 2027, week: 1 });
});
const P = X.puzzle(3000, 'facile'), go = (s, ...es) => es.reduce((a, e) => X.reduce(P, a, e), s);
const typeW = (s, i, txt) => [...txt].reduce((a, l, k) => go({ ...a, cell: P.words[i].cells[k], dir: P.words[i].dir }, { type: 'letter', l }), s);
t('Cruciverba: errore solo a parola piena e sbagliata; cancellare, spostarsi e riscrivere uguale non contano', () => {
  const w = P.words[0], bad = [...w.answer].map(l => (l === 'Z' ? 'Y' : 'Z'));
  let s = X.start(P);
  bad.slice(0, -1).forEach(l => { s = go(s, { type: 'letter', l }); });
  assert.strictEqual(s.errors, 0, 'parola non ancora piena');
  s = go(s, { type: 'letter', l: bad[bad.length - 1] });
  assert.strictEqual(s.errors, 1); assert.ok(X.wrong(P, s, w.cells[0]));
  assert.strictEqual(s.cell, w.cells[0], 'il cursore va alla prima casella rossa');
  const before = s;
  s = go(s, { type: 'back' }, { type: 'select', cell: P.words[1].cells[0] }, { type: 'select', cell: w.cells[0] }, { type: 'back' });
  assert.strictEqual(s.errors, 1);
  s = typeW(before, 0, bad.join(''));
  assert.strictEqual(s.errors, 1, 'stessa parola sbagliata riscritta');
  s = typeW(s, 0, w.answer);
  assert.ok(s.ok.includes(0));
  assert.strictEqual(s.errors, 1, 'correggere una lettera alla volta non aggiunge errori');
  const other = go({ ...before, cell: w.cells[1], dir: w.dir }, { type: 'letter', l: w.answer[1] === 'X' ? 'K' : 'X' });
  assert.strictEqual(other.errors, 2, 'una lettera sbagliata nuova sì');
  const e = s.errors; s = go({ ...s, cell: w.cells[0], dir: w.dir }, { type: 'back' });
  assert.ok(s.fill[w.cells[0]] === w.answer[0] && s.errors === e, 'parola giusta bloccata');
});
const go2 = (p, s, ...es) => es.reduce((a, e) => X.reduce(p, a, e), s);
t('Cruciverba: cominciando a metà parola il cursore torna alle caselle vuote', () => {
  const w = P.words[0], last = w.cells.length - 1;
  const s = go({ ...X.start(P), cell: w.cells[last], dir: w.dir }, { type: 'letter', l: w.answer[last] });
  assert.ok(s.cell === w.cells[0] && s.errors === 0);
});
t('Cruciverba: la selezione tiene la direzione; il secondo tocco la gira solo a un incrocio', () => {
  const cross = Object.keys(P.letters).find(c => X.wordAt(P, c, 'h') && X.wordAt(P, c, 'v'));
  const only = P.words[0].cells.find(c => !X.wordAt(P, c, P.words[0].dir === 'h' ? 'v' : 'h'));
  ['h', 'v'].forEach(dir => { const s = go({ ...X.start(P), cell: only, dir: P.words[0].dir }, { type: 'select', cell: only }); assert.strictEqual(s.dir, P.words[0].dir); const c = go({ ...X.start(P), cell: cross, dir }, { type: 'select', cell: cross }); assert.ok(c.dir !== dir); });
  Object.keys(P.letters).forEach(c => ['h', 'v'].forEach(dir => { const s = go({ ...X.start(P), cell: X.wordAt(P, cross, dir).cells.find(k => k !== c), dir }, { type: 'select', cell: c }); assert.ok(X.wordAt(P, s.cell, s.dir)); if (X.wordAt(P, c, dir)) assert.strictEqual(s.dir, dir); }));
  assert.strictEqual(go(X.start(P), { type: 'select', cell: '99,99' }).cell, X.start(P).cell);
});
t('Cruciverba: fino in fondo senza errori; un suggerimento per parola; finito non cambia più', () => {
  let s = X.start(P), n = 0;
  while (s.phase === 'playing' && n++ < 200) s = go(s, { type: 'letter', l: P.letters[s.cell] });
  assert.ok(s.phase === 'done' && s.errors === 0 && n < 120);
  assert.strictEqual(go(s, { type: 'tick', ms: 500 }), s);
  let h = X.start(P); for (let i = 0; i < 6; i++) h = go(h, { type: 'hint' });
  assert.ok(h.hints === 1 && h.helped.join() === '0', 'una volta sola per parola');
  const themes = new Set();
  for (let wk = 2960; wk < 2980; wk++) X.LEVELS.forEach(l => {
    const q = X.puzzle(wk, l.id); themes.add(q.title); let a = { ...X.start(q), hints: 3 };   // anche con 3 aiuti già usati prima
    q.words.forEach((v, i) => { a = go2(q, a, { type: 'word', i }, { type: 'hint' }); assert.ok(X.helped(a, i) && v.hint && v.hint !== v.clue, q.id + ' ' + v.answer + ': senza suggerimento'); });
    assert.ok(a.hints === 3 + q.words.length && a.errors === 0 && !Object.keys(a.fill).length, 'mai una lettera scritta');
  });
  assert.strictEqual(themes.size, 4);
  const w0 = P.words[0], won = w0.cells.reduce((a, c, i) => go({ ...a, cell: c, dir: w0.dir }, { type: 'letter', l: w0.answer[i] }), X.start(P)), on0 = { ...won, cell: w0.cells[0], dir: w0.dir };
  assert.strictEqual(go(on0, { type: 'hint' }), on0, 'parola già trovata: niente da suggerire');
  const old = { ...X.start(P), fill: { [w0.cells[0]]: w0.answer[0] }, given: [w0.cells[0]], hints: 1 }; delete old.helped;   // partita di prima
  assert.ok(X.valid(P, old) && X.locked(P, old, w0.cells[0]) && go(old, { type: 'hint' }).hints === 2);
  assert.strictEqual(X.clock(61500), '1:01');
  assert.ok(X.valid(P, X.start(P)) && !X.valid(P, { ...X.start(P), id: 'x' }) && !X.valid(P, null));
});

const five = s => { let x = L.step(s, { type: 'start' }); for (let i = 0; i < 5; i++) x = L.step(x, { type: 'light' }); return x; };
t('Lights Out: tempo misurato dallo spegnimento; prima = falsa partenza; 5 tentativi', () => {
  let s = five(L.session(5));
  assert.ok(s.phase === 'hold' && s.on === 5);
  s = L.step(L.step(s, { type: 'out', at: 1000 }), { type: 'tap', at: 1234.4 });
  assert.ok(s.phase === 'result' && s.list[0] === 234);
  assert.strictEqual(L.step(s, { type: 'tap', at: 2000 }), s, 'secondo tocco ignorato');
  s = L.step(L.step(L.step(s, { type: 'next' }), { type: 'start' }), { type: 'tap', at: 1 });
  assert.ok(s.phase === 'early' && s.list[1] === null);
  s = L.step(L.step(five(L.step(s, { type: 'next' })), { type: 'out', at: 0 }), { type: 'tap', at: 60 });
  assert.strictEqual(s.list[2], null, '60 ms: tirato a caso');
  for (let i = 0; i < 2; i++) s = L.step(L.step(L.step(s, { type: 'next' }), { type: 'start' }), { type: 'tap', at: 1 });
  s = L.step(s, { type: 'next' });
  assert.ok(s.phase === 'done' && s.list.length === 5 && L.best(s.list) === 234 && L.mean(s.list) === 234);
  assert.strictEqual(L.step(s, { type: 'start' }), s);
});
t('Lights Out: app in secondo piano = tentativo non perso', () => {
  const s = L.step(five(L.session(5)), { type: 'abort' });
  assert.ok(s.phase === 'ready' && s.list.length === 0);
});
t('VS: chi vince, pari e nessun tempo valido', () => {
  assert.deepStrictEqual(L.verdict([[300, null, 250], [240, 900, null]]), { winner: 1, why: 'best' });
  assert.deepStrictEqual(L.verdict([[312, null, 770], [null, null, null]]), { winner: 0, why: 'only' });
  assert.deepStrictEqual(L.verdict([[null, null, null], [null, null, null]]), { winner: null, why: 'none' });
  assert.deepStrictEqual(L.verdict([[250, 300, 300], [250, null, null]]), { winner: null, why: 'tie' });
});
t('VS: primo giocatore, passaggio del telefono, secondo, esito', () => {
  let v = L.newVs(['Edo', 'Fabio'], 0);
  const early = () => { v = L.vsStep(L.vsStep(L.vsStep(v, { type: 'start' }), { type: 'tap', at: 0 }), { type: 'next' }); };
  assert.strictEqual(L.vsStep(v, { type: 'pass' }), v, 'non si passa prima della fine');
  early(); early(); early();
  v = L.vsStep(v, { type: 'pass' }); assert.strictEqual(v.phase, 'pass');
  assert.strictEqual(L.vsStep(v, { type: 'start' }), v);
  v = L.vsStep(v, { type: 'ready' }); early(); early(); early();
  v = L.vsStep(v, { type: 'pass' });
  assert.ok(v.phase === 'over' && v.runs.every(r => r.list.length === 3));
});
t('VS: nomi obbligatori, diversi, massimo 24 caratteri, e chi sei', () => {
  const e = (a, b, me) => Object.keys(L.checkSetup({ names: [a, b], me }).err).join();
  assert.strictEqual(e('Edo', 'Fabio', 'none'), ''); assert.strictEqual(e(' ', 'Fabio', 0), 'name0');
  assert.strictEqual(e('Edo', 'edo ', 0), 'name1'); assert.strictEqual(e('x'.repeat(25), 'b', 1), 'name0'); assert.strictEqual(e('a', 'b', null), 'me');
});
t('Lights Out: statistiche solo mie, niente numeri senza tempi validi, eliminare ricalcola', () => {
  assert.deepStrictEqual(L.stats([]), { best: null, avg: null, early: null, fast: null });
  const solo = { id: 1, mode: 'solo', list: [200, 300, null, null] }, vs = me => ({ id: 2, mode: 'vs', names: ['a', 'b'], me, a: [150, 400, null], b: [110, 120, 130] });
  assert.deepStrictEqual(L.stats([solo]), { best: 200, avg: 250, early: 50, fast: 50 });
  assert.strictEqual(L.stats([solo, vs('none')]).best, 200); assert.strictEqual(L.stats([solo, vs(0)]).best, 150);
  assert.strictEqual(L.stats(L.remove([solo, vs(0)], 2)).best, 200);
  assert.deepStrictEqual(L.stats([{ id: 3, mode: 'solo', list: [null] }]), { best: null, avg: null, early: 100, fast: null });
});

const mem = (fail) => { const m = {}; return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { if (fail) throw new Error('pieno'); m[k] = v; }, removeItem: k => { delete m[k]; } }; };
t('salvataggio: sul telefono, per account, con stato; memoria piena = errore', async () => {
  const st = mem(), a = S.createStore({ who: 'u1', storage: st }), seen = [];
  a.subscribe(() => seen.push(a.status()));
  a.set('prova', [1]); assert.strictEqual(a.status(), 'saving'); await a.flush();
  assert.deepStrictEqual(seen, ['saving', 'saved']);
  assert.deepStrictEqual(S.createStore({ who: 'u1', storage: st }).get('prova'), [1]);
  assert.strictEqual(S.createStore({ who: 'u2', storage: st }).get('prova'), undefined);
  S.forget('u1', st); assert.deepStrictEqual(Object.keys(st.m), ['bt-games-dev'], 'resta solo il nome del telefono');
  const b = S.createStore({ storage: mem(true) }); b.set('x', 1); await b.flush(); assert.strictEqual(b.status(), 'error');
  const c = S.createStore({ storage: { getItem: () => '{rotto', setItem() {} } }); assert.strictEqual(c.get('x'), undefined);
});
t('salvataggio nell\'account: prima il telefono, poi tutto insieme; aprendo si uniscono le due copie', async () => {
  const st = mem(), sent = [], rec = (id, at) => ({ id, at, mode: 'solo', list: [300] });
  const s = S.createStore({ who: 'u', storage: st, now: () => 5, push: d => { assert.ok(JSON.parse(st.m['bt-games-u']).lights.length); sent.push(d); } });
  s.set('lights', [rec('a', 1)]); s.set('lights', [rec('b', 2), rec('a', 1)]); assert.strictEqual(sent.length, 0); s.flush();
  assert.ok(sent.length === 1 && sent[0].lights.length === 2); s.flush(); assert.strictEqual(sent.length, 1, 'niente di nuovo, niente invio');
  const two = S.createStore({ who: 'u', storage: st, initial: { at: 9, lights: [rec('c', 3)] } });
  assert.deepStrictEqual(two.get('lights').map(r => r.id), ['c', 'b', 'a']);
  assert.ok(s.device && two.device === s.device, 'lo stesso telefono ha sempre lo stesso nome');
});
t('unione: statistiche per telefono, partita più recente, settimane vecchie via, dati rovinati scartati', () => {
  const f = n => ({ n, won: n, tries: n }), X2 = { at: 7 }, X1 = { at: 3 };
  const m = Y.merge({ circuit: { stats: { a: { facile: f(3) } }, game: X1 }, cross: { '100:facile': X2, '96:facile': X1 } }, { circuit: { stats: { a: { facile: f(2) }, b: { media: f(4) } }, game: X2 }, cross: { '100:facile': X1, '99:medio': X1 } });
  assert.deepStrictEqual(CC.total(m.circuit.stats), { facile: f(3), media: f(4) });
  assert.ok(m.circuit.game === X2 && m.cross['100:facile'] === X2); assert.deepStrictEqual(Object.keys(m.cross).sort(), ['100:facile', '99:medio']);
  assert.deepStrictEqual(Y.clean({ lights: [{ id: 1 }, null], cross: [], circuit: 3, gone: {} }), { lights: [] });
  assert.ok(Y.same(Y.merge(m, m), m) && Y.same({ a: 1, b: 2 }, { b: 2, a: 1 }) && !Y.same({ a: 1 }, {})); assert.deepStrictEqual(Y.merge({}, {}), {});
});
t('Firestore rifiuta liste dentro liste: nei dati salvati non ce ne sono', () => {
  const nested = (v, inList) => (Array.isArray(v) ? inList || v.some(x => nested(x, true)) : v && typeof v === 'object' ? Object.values(v).some(x => nested(x, false)) : false);
  const play = go(X.start(P), { type: 'letter', l: 'Z' }, { type: 'hint' });
  const d = Y.merge({ lights: [{ id: 'v', at: 1, mode: 'vs', names: ['a', 'b'], me: 0, a: [200, null], b: [null] }], gone: ['k'], cross: { [P.id]: play }, circuit: { stats: {}, game: game('media') } }, {});
  assert.ok(d.lights.length === 1 && !nested(d, false)); assert.ok(nested({ x: [[1]] }, false));
});

(async () => {
  let pass = 0, fail = 0;
  for (const [n, f] of tests) { try { await f(); pass++; } catch (e) { fail++; console.log('FALLITA: ' + n + '\n  → ' + e.message); } }
  console.log(`${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
