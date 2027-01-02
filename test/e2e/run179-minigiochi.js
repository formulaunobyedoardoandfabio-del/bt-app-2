// 2/1/2027 (Edoardo): minigiochi nel Garage. Circuit Challenge, Cruciverba e Lights Out (Solo e VS).
// Uso: node test/build-test.js && node test/e2e/run179-minigiochi.js
const { open, w, tapSel, tapText, goTab, login, assert, run } = require('./helpers');
const X = require('../../src/games/crossword');
const has = (p, s) => p.evaluate(x => !!document.querySelector(x), s);
const txt = (p, s) => p.evaluate(x => { const e = document.querySelector(x); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
const attr = (p, s, a) => p.evaluate(([x, y]) => { const e = document.querySelector(x); return e ? e.getAttribute(y) : null; }, [s, a]);
const click = (p, s) => p.evaluate(x => { const e = document.querySelector(x); if (!e) throw new Error('manca ' + x); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, s);
const data = p => p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('bt-games-') && k !== 'bt-games-dev')) || '{}'));
const shot = (p, n) => p.screenshot({ path: `.skipper/179-${n}.png` });
async function start(b, id) { const o = await open(b, { seed: { pro: true } }); await login(o.p); await goTab(o.p, 'GARAGE'); await w(o.p, 1600); if (id === 'circuit') await shot(o.p, 'lens'); await tapSel(o.p, '[data-garage-view="lista"]'); await w(o.p, 400); if (id === 'circuit') await shot(o.p, 'tab'); await tapSel(o.p, `[data-game="${id}"]`); await o.p.waitForSelector(`[data-games="${id}"]`, { timeout: 8000 }); await w(o.p, 200); return o; }

run({
  async 'Circuit Challenge: difficoltà, ricerca, già scelto, zoom e reset, ripresa, resa, statistiche'(b) {
    const { ctx, p, errs } = await start(b, 'circuit');
    await tapSel(p, '[data-cc-new]'); await w(p, 200); await shot(p, 'cc-level'); const lv = await txt(p, '[data-cc-levels]');
    await tapSel(p, '[data-cc-level="difficile"]'); await w(p, 300);
    const g0 = (await data(p)).circuit.game, share = await attr(p, '[data-cc-track]', 'data-cc-share'), head = await txt(p, '[data-cc-head]');
    const off = await p.evaluate(() => document.querySelector('[data-cc-confirm]').disabled);
    const bad = ['it-1922', 'mc-1929'].find(x => x !== g0.answer), key = bad === 'it-1922' ? 'ITALIA' : 'monaco';
    await tapSel(p, '[data-cc-pick]'); await w(p, 200);
    await p.fill('[data-cc-search]', 'zzzz'); const empty = await txt(p, '[data-cc-empty]');
    await p.fill('[data-cc-search]', key); await w(p, 100); const found = await p.evaluate(() => [...document.querySelectorAll('[data-cc-opt]')].map(e => e.getAttribute('data-cc-opt')).join());
    await tapSel(p, `[data-cc-opt="${bad}"]`); await w(p, 100); await tapSel(p, '[data-cc-confirm]'); await w(p, 200);
    const head2 = await txt(p, '[data-cc-head]');
    await tapSel(p, '[data-cc-pick]'); await w(p, 200); const old = await p.evaluate(x => { const e = document.querySelector(`[data-cc-opt="${x}"]`); return e.disabled && /Già scelto/.test(e.innerText); }, bad); await shot(p, 'cc-pick');
    await p.keyboard.press('Escape'); await w(p, 100);
    await tapSel(p, '[data-cc-more]'); await w(p, 100); const head3 = await txt(p, '[data-cc-head]'); await shot(p, 'cc-game');
    await tapSel(p, '[data-cc-expand]'); await w(p, 200); await tapSel(p, '[aria-label="Ingrandisci"]'); await w(p, 100);
    const k1 = await attr(p, '[data-cc-zoom-k]', 'data-cc-zoom-k'); await tapSel(p, '[data-cc-zoom-reset]'); await w(p, 100); const k2 = await attr(p, '[data-cc-zoom-k]', 'data-cc-zoom-k');
    await tapSel(p, '[data-cc-zoom] [aria-label="Indietro"]'); await w(p, 100);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 300); const resume = await txt(p, '[data-cc-hub]');
    await tapSel(p, '[data-cc-resume]'); await w(p, 100); await tapSel(p, '[data-cc-giveup]'); await w(p, 100); const ask = await txt(p, '[data-gm-confirm]');
    await tapSel(p, '[data-gm-yes]'); await w(p, 400); const end = await txt(p, '[data-cc-game]'), save = await attr(p, '[data-gm-save]', 'data-gm-save'); await shot(p, 'cc-end');
    await tapSel(p, '[data-cc-again]'); await w(p, 300); const g1 = (await data(p)).circuit.game;
    const names = { ...(require('../../src/data/circuits.json')) };
    await tapSel(p, '[data-cc-pick]'); await w(p, 200); await p.fill('[data-cc-search]', names[g1.answer].name); await w(p, 100); await tapSel(p, `[data-cc-opt="${g1.answer}"]`); await w(p, 100); await tapSel(p, '[data-cc-confirm]'); await w(p, 300);
    const won = await txt(p, '[data-cc-head]'); await tapSel(p, '[aria-label="Indietro"]'); await w(p, 200); const stats = await txt(p, '[data-cc-stats]');
    await ctx.close();
    assert(/50%/.test(lv) && /30%/.test(lv) && /15%/.test(lv) && share === '0.15' && head === 'Rivelazione 1 di 6' && off, lv + share + head);
    assert(/Nessun circuito/.test(empty) && found === bad && head2 === 'Rivelazione 2 di 6' && old && head3 === 'Rivelazione 3 di 6', [empty, found, head2, old, head3].join('|'));
    assert(k1 === '1.50' && k2 === '1.00' && /rivelazione 3 di 6/.test(resume), k1 + k2 + resume);
    assert(/senza successo/.test(ask) && /Circuito rivelato/.test(end) && end.includes(names[g0.answer].name) && save === 'saved', ask + end + save);
    assert(won === 'Indovinato in 1/6' && /completate 2/.test(stats) && /50%/.test(stats) && /media tentativi 1,0\/6/.test(stats), won + stats);
    assert(!errs.length, errs.join(' | '));
  },
  async 'Cruciverba: errori solo a parola sbagliata completa, non cancellando; direzione, suggerimento, ripresa e fine'(b) {
    const { ctx, p, errs } = await start(b, 'cross');
    const id = await attr(p, '[data-cw-open$=":facile"]', 'data-cw-open'), P = X.puzzle(Number(id.split(':')[0]), 'facile'), word = P.words[0];
    await shot(p, 'cw-hub'); await tapSel(p, `[data-cw-open="${id}"]`); await w(p, 300);
    const key = l => click(p, `[data-cw-key="${l}"]`), err = () => attr(p, '[data-cw-errors]', 'data-cw-errors');
    const bad = [...word.answer].map(l => (l === 'Z' ? 'Y' : 'Z'));
    for (const l of bad.slice(0, -1)) await key(l); await w(p, 60); const e0 = await err();
    await key(bad[bad.length - 1]); await w(p, 60); const e1 = await err(); await shot(p, 'cw-bad');
    await click(p, '[data-cw-back]'); await click(p, '[data-cw-back]'); await click(p, `[data-cw-cell="${P.words[1].cells[0]}"]`); await click(p, `[data-cw-cell="${word.cells[0]}"]`); await w(p, 60); const e2 = await err();
    const cross = Object.keys(P.letters).find(c => X.wordAt(P, c, 'h') && X.wordAt(P, c, 'v') && c !== word.cells[0]);
    await click(p, `[data-cw-cell="${cross}"]`); await w(p, 60); const d1 = await attr(p, '[data-cw-clue]', 'data-cw-dir'); await click(p, `[data-cw-cell="${cross}"]`); await w(p, 60); const d2 = await attr(p, '[data-cw-clue]', 'data-cw-dir');
    const letters = () => p.evaluate(() => [...document.querySelectorAll('[data-cw-cell]')].filter(e => !/vuota/.test(e.getAttribute('aria-label'))).length), before = await letters();
    await tapSel(p, '[data-cw-hint]'); await w(p, 300); const hint = await attr(p, '[data-cw-hints]', 'data-cw-hints'), help = await txt(p, '[data-cw-help]'), wd = P.words[Number(Object.keys(P.words).find(i => P.words[i].hint === help))], filled = await letters(); await shot(p, 'cw-aiuto'); const again = await p.evaluate(() => document.querySelector('[data-cw-hint]').disabled);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 200); const row = await txt(p, `[data-cw-open="${id}"]`); await tapSel(p, `[data-cw-open="${id}"]`); await w(p, 200);
    for (let i = 0; i < 150 && !(await has(p, '[data-cw-done]')); i++) { const c = await attr(p, '[data-cw-on]', 'data-cw-cell'); await p.keyboard.press(P.letters[c].toLowerCase()); await w(p, 15); if (i === 20) await shot(p, 'cw-play'); }
    const done = await txt(p, '[data-cw-done]'); await shot(p, 'cw-done');
    await ctx.close();
    assert(e0 === '0' && e1 === '1' && e2 === '1', `errori ${e0} ${e1} ${e2}`);
    assert(d1 !== d2 && hint === '1' && /Riprendi/.test(row), [d1, d2, hint, row].join());
    assert(wd && wd.cells.includes(cross) && !help.toUpperCase().includes(wd.answer) && filled === before && again, 'il suggerimento è un secondo indizio, nessuna lettera scritta: ' + [help, before, filled, again].join(' | '));
    assert(/Cruciverba finito/.test(done) && /1 errore e 1 suggerimento/.test(done), done);
    assert(!errs.length, errs.join(' | '));
  },
  async 'Lights Out Solo: falsa partenza, tempo in ms, 5 tentativi, statistiche ed eliminazione'(b) {
    const { ctx, p, errs } = await start(b, 'lights');
    await tapSel(p, '[data-lo-start]'); await w(p, 200); await tapSel(p, '[data-lo-mode="solo"]'); await w(p, 200);
    const pad = '[data-lo-pad]', tap = () => p.evaluate(s => document.querySelector(s).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), pad);
    await click(p, pad); await p.waitForSelector('[data-lo-phase="hold"]', { timeout: 9000 }); await shot(p, 'lo-hold');
    await p.waitForSelector('[data-lo-phase="go"]', { timeout: 6000 }); await p.waitForTimeout(150); await tap(); await w(p, 60);
    const ms = Number(await attr(p, '[data-lo-ms]', 'data-lo-ms'));
    for (let i = 0; i < 4; i++) { await tapSel(p, '[data-lo-next]'); await w(p, 40); await click(p, pad); await w(p, 40); await tap(); await w(p, 40); if (!i) await shot(p, 'lo-early'); }
    await tapSel(p, '[data-lo-next]'); await w(p, 400); const best = Number(await attr(p, '[data-lo-best]', 'data-lo-best')), recs = (await data(p)).lights;
    await tapSel(p, '[data-lo-home]'); await w(p, 200); const st = await txt(p, '[data-lo-stats]'); await shot(p, 'lo-hub');
    await tapSel(p, '[data-lo-old]'); await w(p, 200); await tapSel(p, '[data-lo-del]'); await w(p, 100); await tapSel(p, '[data-gm-yes]'); await w(p, 300);
    const left = await attr(p, '[data-lo-history]', 'data-lo-history'); await tapSel(p, '[aria-label="Indietro"]'); await w(p, 200); const st2 = await txt(p, '[data-lo-stats]');
    await ctx.close();
    assert(ms >= 100 && ms < 3000 && best === ms && recs.length === 1 && recs[0].list.filter(x => x === null).length === 4, ms + ' ' + JSON.stringify(recs));
    assert(st.includes(ms + ' ms') && /80% False partenze/.test(st) && left === '0' && !/\d/.test(st2.replace('250', '')), st + ' / ' + st2);
    assert(!errs.length, errs.join(' | '));
  },
  async 'Lights Out VS: dati obbligatori, passaggio senza risultato, tutte false partenze = nessun vincitore'(b) {
    const { ctx, p, errs } = await start(b, 'lights');
    await tapSel(p, '[data-lo-start]'); await w(p, 200); await tapSel(p, '[data-lo-mode="vs"]'); await w(p, 200);
    await tapSel(p, '[data-lo-go]'); await w(p, 100); const e = await txt(p, '[data-lo-setup]');
    await p.fill('[data-lo-input="0"]', 'E'.repeat(24)); await p.fill('[data-lo-input="1"]', 'Fabio'); await tapSel(p, '[data-lo-me="none"]'); await shot(p, 'vs-setup'); await tapSel(p, '[data-lo-go]'); await w(p, 200);
    const lose = async () => { for (let i = 0; i < 3; i++) { await click(p, '[data-lo-pad]'); await w(p, 30); await p.evaluate(() => document.querySelector('[data-lo-pad]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await w(p, 30); await tapSel(p, '[data-lo-next]'); await w(p, 30); } };
    await lose(); await tapSel(p, '[data-lo-handover]'); await w(p, 200); const pass = await txt(p, '[data-games]'); await shot(p, 'vs-pass');
    await tapSel(p, '[data-lo-ready]'); await w(p, 100); const clean = await txt(p, '[data-lo-session]'); await lose(); await tapSel(p, '[data-lo-handover]'); await w(p, 300);
    const why = await attr(p, '[data-lo-verdict]', 'data-lo-verdict'), win = await attr(p, '[data-lo-verdict]', 'data-lo-winner'), out = await txt(p, '[data-lo-verdict]'); await shot(p, 'vs-end');
    await tapText(p, 'Fatto', { exact: true }); await w(p, 200); const st = await txt(p, '[data-lo-stats]');
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 300); const rows = await p.evaluate(() => ['circuit', 'cross', 'lights'].every(id => document.querySelector(`[data-garage-row="giochi"][data-game="${id}"]`))); await goTab(p, 'FANTA'); await w(p, 600); const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-fanta-tab]')].map(e => e.getAttribute('data-fanta-tab')).join());
    await ctx.close();
    assert(/Scrivi un nome/.test(e) && /Scegli chi sei/.test(e), e);
    assert(/Passa il dispositivo a Fabio/.test(pass) && !/ms|Falsa|valido/.test(pass) && clean === '–', pass + clean);
    assert(why === 'none' && win === '' && /Nessun vincitore/.test(out), why + win + out);
    assert(!/\d/.test(st.replace('250', '')), 'chi organizza non tocca le statistiche: ' + st);
    assert(rows && tabs === 'squadra,pron,leghe', 'giochi nel Garage, Fanta con le sue 3 schede: ' + rows + tabs);
    assert(!errs.length, errs.join(' | '));
  },
  async '2/1/2027 giochi nell\'account: un telefono nuovo ritrova risultati e cruciverba; un risultato tolto resta tolto'(b) {
    const { ctx, p, errs } = await start(b, 'lights');
    await tapSel(p, '[data-lo-start]'); await w(p, 200); await tapSel(p, '[data-lo-mode="solo"]'); await w(p, 200);
    for (let i = 0; i < 5; i++) { await click(p, '[data-lo-pad]'); await w(p, 40); await p.evaluate(() => document.querySelector('[data-lo-pad]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await w(p, 40); await tapSel(p, '[data-lo-next]'); await w(p, 40); }
    await tapSel(p, '[data-lo-home]'); await w(p, 200); await tapSel(p, '[aria-label="Indietro"]'); await w(p, 400);
    await tapSel(p, '[data-game="cross"]'); await w(p, 400); const id = await attr(p, '[data-cw-open$=":facile"]', 'data-cw-open'); await tapSel(p, `[data-cw-open="${id}"]`); await w(p, 200); await click(p, '[data-cw-key="Q"]'); await w(p, 200);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 100); await tapSel(p, '[aria-label="Indietro"]'); await w(p, 1500);
    const cloud = () => p.evaluate(() => { const d = window.firebase.__fake.doc('users/a@b.it'); return (d && d.app2 && d.app2.games) || null; });
    const c1 = await cloud();
    await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('bt-games-')).forEach(k => localStorage.removeItem(k)));   // come un telefono nuovo
    await tapSel(p, '[data-game="cross"]'); await w(p, 400); const row = await txt(p, `[data-cw-open="${id}"]`); await tapSel(p, '[aria-label="Indietro"]'); await w(p, 300);
    await tapSel(p, '[data-game="lights"]'); await w(p, 300); const st = await txt(p, '[data-lo-stats]'); await tapSel(p, '[data-lo-old]'); await w(p, 200); await tapSel(p, '[data-lo-del]'); await w(p, 100); await tapSel(p, '[data-gm-yes]'); await w(p, 200);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 100); await tapSel(p, '[aria-label="Indietro"]'); await w(p, 1500); const c2 = await cloud();
    await ctx.close();
    assert(c1 && c1.lights.length === 1 && Object.keys(c1.cross[id].fill).length === 1, 'nell\'account: ' + JSON.stringify(c1));
    assert(/Riprendi/.test(row) && /100% False partenze/.test(st), row + ' / ' + st);
    assert(c2.lights.length === 0 && c2.gone.length === 1, 'tolto: ' + JSON.stringify(c2));
    assert(!errs.length, errs.join(' | '));
  },
  async '2/1/2027 sera, Lights Out col dito vero: il tempo resta a schermo, si va avanti solo con un tocco nuovo'(b) {
    const { ctx, p, errs } = await start(b, 'lights');
    await tapSel(p, '[data-lo-start]'); await w(p, 200); await tapSel(p, '[data-lo-mode="solo"]'); await w(p, 200);
    const phase = () => attr(p, '[data-lo-phase]', 'data-lo-phase'), out = [];
    const spot = (s, dy) => p.evaluate(([x, d]) => { const r = document.querySelector(x).getBoundingClientRect(); return [r.x + r.width / 2, r.y + d]; }, [s, dy]);
    for (const dy of [60, 85]) {   // il punto dove compare "Prossimo tentativo"
      const at = await spot('[data-lo-pad]', dy); await p.touchscreen.tap(...at);
      await p.waitForSelector('[data-lo-phase="go"]', { timeout: 15000 }); await p.waitForTimeout(150);
      await p.touchscreen.tap(...at); await p.waitForTimeout(150); await p.touchscreen.tap(...at); await p.waitForTimeout(900);   // doppio tocco di nervosismo
      const ms = await attr(p, '[data-lo-ms]', 'data-lo-ms'); out.push(await phase(), Number(ms) > 0); if (dy === 85) await shot(p, 'lo-tempo');
      const n = await spot('[data-lo-next]', 25); await p.touchscreen.tap(...n); await w(p, 200); out.push(await phase(), (await txt(p, '[data-lo-last]')) === ms + ' ms');
    }
    await shot(p, 'lo-dopo'); await ctx.close();
    assert(out.join() === 'result,true,ready,true,result,true,ready,true', out.join());
    assert(!errs.length, errs.join(' | '));
  },
  async '2/1/2027 sera, Cruciverba: tocchi una parola e si ingrandisce, segue quello che scrivi, due dita, Vedi tutto'(b) {
    const { ctx, p, errs } = await start(b, 'cross');
    const id = await attr(p, '[data-cw-open$=":medio"]', 'data-cw-open'), P = X.puzzle(Number(id.split(':')[0]), 'medio'); await tapSel(p, `[data-cw-open="${id}"]`); await w(p, 400);
    const at = s => p.evaluate(x => { const r = document.querySelector(x).getBoundingClientRect(), q = document.querySelector('[data-cw-k]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, in: r.left >= q.left - 1 && r.right <= q.right + 1 && r.top >= q.top - 1 && r.bottom <= q.bottom + 1, q: [q.x, q.y, q.width, q.height] }; }, s);
    const k = async () => Number(await attr(p, '[data-cw-k]', 'data-cw-k')), on = () => attr(p, '[data-cw-on]', 'data-cw-cell'), cell = c => `[data-cw-cell="${c}"]`;
    const k0 = await k(), c0 = (await at(cell(P.words[0].cells[0]))).w; await shot(p, 'cw-intero');
    const v = P.words.filter(x => x.dir === 'v').sort((a, c) => c.answer.length - a.answer.length)[0], target = v.cells.find(c => !X.wordAt(P, c, 'h') || X.wordAt(P, c, 'h').dir === 'v') || v.cells[1];
    const a = await at(cell(target)); await p.touchscreen.tap(a.x, a.y); await w(p, 500);
    const k1 = await k(), big = await at(cell(target)), sel = await on(); await shot(p, 'cw-parola');
    const seen = []; for (const l of v.answer) { await click(p, `[data-cw-key="${l}"]`); await w(p, 320); seen.push((await at('[data-cw-on]')).in); }
    // trascinare non sceglie un'altra casella
    const s0 = await on(), q = big.q, cx = q[0] + q[2] / 2, cy = q[1] + q[3] / 2, cdp = await ctx.newCDPSession(p);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
    await touch('touchStart', [[cx, cy]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[cx - i * 12, cy]]); await touch('touchEnd', []); await w(p, 200);
    const s1 = await on();
    await tapSel(p, '[data-cw-zoom="in"]'); await w(p, 500); const k2 = await k();
    await touch('touchStart', [[cx - 30, cy], [cx + 30, cy]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[cx - 30 - i * 8, cy], [cx + 30 + i * 8, cy]]); await touch('touchEnd', []); await w(p, 200);
    const k3 = await k(), s2 = await on(); await shot(p, 'cw-dita');
    await tapSel(p, '[aria-label="Parola successiva"]'); await w(p, 500); const k4 = await k(), next = (await at('[data-cw-on]')).in;
    await ctx.close();
    assert(k0 === 1 && k1 > 1 && big.w >= 35.5 && big.w > c0 * 1.25 && big.in && sel === target, JSON.stringify({ k0, c0, k1, big, sel, target }));
    assert(seen.every(Boolean), 'scrivendo la casella resta in vista: ' + seen.join());
    assert(s0 === s1 && k2 === 1, 'trascinare non è toccare, e Vedi tutto torna intero: ' + [s0, s1, k2].join(' '));
    assert(k3 > 2 && s2 === s1 && k4 >= k3 - .01 && next, 'due dita: ' + [k3, s2, k4, next].join(' '));
    assert(!errs.length, errs.join(' | '));
  },
  async '2/1/2027 sera, Cruciverba: ogni parola ha il suo suggerimento, in tutte le difficoltà e nelle quattro settimane'(b) {
    const { ctx, p, errs } = await start(b, 'cross'), bad = []; let n = 0;
    const ids = await p.evaluate(() => [...document.querySelectorAll('[data-cw-open]')].map(e => e.getAttribute('data-cw-open')));
    for (const id of ids) {
      const P = X.puzzle(...(([a, l]) => [Number(a), l])(id.split(':'))); await tapSel(p, `[data-cw-open="${id}"]`); await w(p, 120);
      for (let i = 0; i < P.words.length; i++) { await click(p, '[data-cw-hint]'); await w(p, 25); const h = await txt(p, '[data-cw-help]'), c = await txt(p, '[data-cw-clue]'), v = P.words[i]; n++; if (h !== v.hint || !c.includes(v.clue) || h === v.clue) bad.push(id + ' ' + v.answer + ': ' + h); await click(p, '[aria-label="Parola successiva"]'); await w(p, 25); }
      await tapSel(p, '[aria-label="Indietro"]'); await w(p, 120);
    }
    await ctx.close();
    assert(ids.length === 12 && n > 80 && !bad.length, n + ' parole, senza suggerimento: ' + bad.slice(0, 5).join(' | '));
    assert(!errs.length, errs.join(' | '));
  },
  async '2/1/2027 sera, Cruciverba su telefoni bassi: la tastiera non copre la griglia e la casella scelta si vede'(b) {
    const out = [];
    for (const [width, height] of [[360, 640], [320, 568]]) {
      const { ctx, p } = await open(b, { seed: { pro: true }, width, height }); await login(p); await goTab(p, 'GARAGE'); await w(p, 1600); await tapSel(p, '[data-garage-view="lista"]'); await w(p, 400); await tapSel(p, '[data-game="cross"]'); await w(p, 600); await tapSel(p, '[data-cw-open$=":difficile"]'); await w(p, 400);
      const r = () => p.evaluate(() => { const g = s => document.querySelector(s).getBoundingClientRect(), q = g('[data-cw-k]'), c = g('[data-cw-on]'), k = g('.keys'), a = document.querySelector('[data-cw-play]'); return { h: Math.round(q.height), over: q.bottom <= k.top + 1, scroll: a.scrollHeight - a.clientHeight, cell: Math.round(c.width), seen: c.top >= q.top - 1 && c.bottom <= q.bottom + 1 && c.left >= q.left - 1 && c.right <= q.right + 1 }; });
      for (let i = 0; i < 4; i++) { await tapSel(p, '[aria-label="Parola successiva"]'); await w(p, 450); out.push(await r()); }
      await shot(p, 'cw-basso-' + width); await ctx.close();
    }
    assert(out.every(o => o.over && o.scroll <= 1 && o.h >= 84 && o.cell >= 35 && o.seen), JSON.stringify(out));
  },
  async '2/1/2027 sera, Circuit Challenge: la ricerca resta sopra la tastiera; Rivela di più e Rivela risposta uguali'(b) {
    // tastiera finta: visualViewport si accorcia e la pagina no, come nel browser di Android
    const init = () => { const v = new EventTarget(); Object.assign(v, { width: 390, height: innerHeight, offsetTop: 0, offsetLeft: 0, scale: 1 }); Object.defineProperty(window, 'visualViewport', { configurable: true, value: v }); window.__kb = h => { v.height = innerHeight - h; v.dispatchEvent(new Event('resize')); }; };
    const o = await open(b, { seed: { pro: true }, init }); const { ctx, p, errs } = o; await login(p); await goTab(p, 'GARAGE'); await w(p, 1600); await tapSel(p, '[data-garage-view="lista"]'); await w(p, 400); await tapSel(p, '[data-game="circuit"]'); await p.waitForSelector('[data-games="circuit"]'); await w(p, 200);
    await tapSel(p, '[data-cc-new]'); await w(p, 200); await tapSel(p, '[data-cc-level="media"]'); await w(p, 300);
    const two = await p.evaluate(() => ['[data-cc-more]', '[data-cc-giveup]'].map(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), c = getComputedStyle(e); return [Math.round(r.width), Math.round(r.height), Math.round(r.top), c.color, c.borderColor, c.backgroundColor, c.fontSize, e.scrollWidth <= e.clientWidth].join(); })); await shot(p, 'cc-tasti');
    await tapSel(p, '[data-cc-pick]'); await w(p, 200); await p.evaluate(() => window.__kb(336)); await w(p, 200);
    const see = () => p.evaluate(() => { const top = 844 - 336, r = s => document.querySelector(s).getBoundingClientRect(), all = document.querySelectorAll('[data-cc-opt]'), l = document.querySelector('[data-cc-list]'); l.scrollTop = 1e6; const last = all[all.length - 1].getBoundingClientRect(); const o = { input: r('[data-cc-search]').bottom < top, inputTop: Math.round(r('[data-cc-search]').top), list: r('[data-cc-list]').bottom <= top + 1 && r('[data-cc-list]').height > 150, last: last.bottom <= top + 1, n: all.length }; l.scrollTop = 0; return o; });
    const s1 = await see(); await p.fill('[data-cc-search]', 'ital'); await w(p, 150); const s2 = await see(); await shot(p, 'cc-tastiera');
    await p.evaluate(() => window.__kb(0)); await w(p, 150); const closed = await attr(p, '.scr', 'data-gm-kb'); await tapSel(p, '[data-cc-picker] [aria-label="Chiudi"]'); await w(p, 150); const gone = !(await has(p, '[data-cc-picker]'));
    await ctx.close();
    assert(two[0] === two[1] && two[0].endsWith('true'), 'due tasti uguali: ' + two.join(' | '));
    assert(s1.input && s1.list && s1.last && s1.n > 20 && s2.input && s2.n >= 1, JSON.stringify([s1, s2]));
    assert(closed === null && gone, 'tastiera chiusa: ' + closed + ' ' + gone);
    assert(!errs.length, errs.join(' | '));
  },
  async '2/1/2027 Silly Season a mercato chiuso: 22 sedili decisi, Câmara per Ocon, niente classifica demo'(b) {
    const { ctx, p, errs } = await open(b, { now: '2027-01-02T10:00:00Z' }); await login(p); await w(p, 2000); await tapSel(p, '[aria-label="Chiudi"]'); await w(p, 400); await goTab(p, 'GARAGE'); await w(p, 1600); await tapSel(p, '[data-garage-view="lista"]'); await w(p, 300);
    const tile = await txt(p, '[data-game="silly"]'); await tapSel(p, '[data-game="silly"]'); await w(p, 500);
    const open6 = await p.evaluate(() => document.querySelectorAll('[data-seat-open="true"]').length), ocon = await txt(p, '[data-seat="ocon"]'), rus = await txt(p, '[data-seat="russell"]'); await shot(p, 'silly');
    await tapSel(p, '[data-silly-tab="punti"]'); await w(p, 200); const all = await p.evaluate(() => document.body.innerText); await shot(p, 'silly-punti');
    await ctx.close();
    assert(/Mercato 2027 chiuso/.test(tile) && open6 === 0 && /Rafael Câmara/.test(ocon) && /15\/10/.test(ocon) && /non ha fatto un comunicato/.test(rus), [tile, open6, ocon, rus].join(' | '));
    assert(!/TifosoRosso|BoxBoxGiulia|demo/i.test(all) && /0 punti/.test(all), all.slice(0, 400));
    assert(!errs.length, errs.join(' | '));
  },
});
