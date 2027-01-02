// 2/1/2027 (Edoardo): minigiochi nel Garage. Circuit Challenge, Cruciverba e Lights Out (Solo e VS).
// Uso: node test/build-test.js && node test/e2e/run179-minigiochi.js
const { open, w, tapSel, tapText, goTab, login, assert, run } = require('./helpers');
const X = require('../../src/games/crossword');
const has = (p, s) => p.evaluate(x => !!document.querySelector(x), s);
const txt = (p, s) => p.evaluate(x => { const e = document.querySelector(x); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
const attr = (p, s, a) => p.evaluate(([x, y]) => { const e = document.querySelector(x); return e ? e.getAttribute(y) : null; }, [s, a]);
const click = (p, s) => p.evaluate(x => { const e = document.querySelector(x); if (!e) throw new Error('manca ' + x); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, s);
const data = p => p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('bt-games-'))) || '{}'));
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
    await tapSel(p, '[data-cw-hint]'); await w(p, 300); const hint = await attr(p, '[data-cw-hints]', 'data-cw-hints');
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 200); const row = await txt(p, `[data-cw-open="${id}"]`); await tapSel(p, `[data-cw-open="${id}"]`); await w(p, 200);
    for (let i = 0; i < 150 && !(await has(p, '[data-cw-done]')); i++) { const c = await attr(p, '[data-cw-on]', 'data-cw-cell'); await p.keyboard.press(P.letters[c].toLowerCase()); await w(p, 15); if (i === 20) await shot(p, 'cw-play'); }
    const done = await txt(p, '[data-cw-done]'); await shot(p, 'cw-done');
    await ctx.close();
    assert(e0 === '0' && e1 === '1' && e2 === '1', `errori ${e0} ${e1} ${e2}`);
    assert(d1 !== d2 && hint === '1' && /Riprendi/.test(row), [d1, d2, hint, row].join());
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
