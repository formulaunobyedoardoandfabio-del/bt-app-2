// 7/11 sera (Edoardo, video): Garage a piastrelle quadrate sfalsate a mattoncino, colorate per sezione, da trascinare
// in tutte le direzioni; i bottoni in alto (GIOCHI, WEEKEND DI GARA, TRACCIATI, ANALISI, IN ARRIVO) portano lì.
// Uso: node test/build-test.js && node test/e2e/run94-garage-griglia.js [filtro]
const { open, w, tapSel, tapText, goTab, login, assert, run } = require('./helpers');

const grid = p => p.evaluate(() => {
  const c = document.querySelector('[data-garage-canvas]'); if (!c) return null;
  const box = c.getBoundingClientRect();
  const tiles = [...c.querySelectorAll('[data-garage-tile]')].map(e => { const r = e.getBoundingClientRect(); return { id: e.getAttribute('data-game') || e.getAttribute('data-soon'), sec: e.getAttribute('data-garage-tile'), x: Math.round(r.left - box.left + c.scrollLeft), y: Math.round(r.top - box.top + c.scrollTop), w: Math.round(r.width), h: Math.round(r.height), bg: getComputedStyle(e).backgroundImage + ' ' + getComputedStyle(e).backgroundColor, button: e.tagName === 'BUTTON' }; });
  return {
    tiles, sx: c.scrollLeft, sy: c.scrollTop, over: { x: c.scrollWidth > c.clientWidth + 20, y: c.scrollHeight > c.clientHeight + 20 },
    chips: [...document.querySelectorAll('[data-garage-sec]')].map(e => ({ id: e.getAttribute('data-garage-sec'), on: e.getAttribute('aria-pressed') === 'true', text: e.innerText.replace(/\s+/g, ' ').trim() })),
    wide: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
});

run({
  // 5/12: design "Garage a lente": la griglia si trascina con l'effetto lente (le piastrelle verso il bordo si
  // schiacciano), al tocco la piastrella va al centro e sale il foglio con descrizione e "Gioca"; la vista a elenco resta
  // scelta. Prima (8/11): piastrelle solo icone; ora il nome corto c'è e si vede solo al centro della lente.
  async 'Garage a lente: lente che schiaccia ai bordi, foglio con Gioca, elenco che resta scelto'(b) {
    const { ctx, p, errs } = await open(b); await login(p); await goTab(p, 'GARAGE'); await w(p, 1600);
    const g = await p.evaluate(() => {
      const L = document.querySelector('[data-garage-lens]'), box = L.getBoundingClientRect();
      const tiles = [...L.querySelectorAll('[data-garage-tile]')].map(e => { const r = e.getBoundingClientRect(); return { id: e.getAttribute('data-game') || e.getAttribute('data-soon'), w: r.width, cx: r.left + r.width / 2 - box.left, cy: r.top + r.height / 2 - box.top, op: +getComputedStyle(e).opacity, label: e.getAttribute('aria-label') || '' }; });
      return { tiles, W: box.width, H: box.height, mode: document.querySelector('[data-garage-screen]').getAttribute('data-garage-mode'), x: L.dataset.lensX, y: L.dataset.lensY };
    });
    const mid = g.tiles.find(t => t.id === 'ghost'), edge = g.tiles.filter(t => Math.abs(t.cx - g.W / 2) > g.W * 0.42);
    // trascino la lente: la piastrella al centro cambia e il punto resta salvato
    const L = await p.$('[data-garage-lens]'), bb = await L.boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down();
    for (let k = 1; k <= 8; k++) { await p.mouse.move(bb.x + bb.width / 2 - k * 14, bb.y + bb.height / 2 - k * 10); await w(p, 16); }
    await p.mouse.up(); await w(p, 1500);
    const moved = await p.evaluate(() => { const L = document.querySelector('[data-garage-lens]'); return { x: +L.dataset.lensX, y: +L.dataset.lensY, rec: document.querySelector('.recenter').classList.contains('on') }; });
    // 6/12 (Edoardo): un tocco apre subito il gioco; tenendo premuto esce il pannello con la descrizione.
    await tapSel(p, '[data-game="pitstop"]'); await w(p, 600);
    const direct = await p.evaluate(() => /PIT STOP CHALLENGE/i.test(document.body.innerText) && !document.querySelector('[data-garage-lens]') && !document.querySelector('[data-garage-sheet]'));
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 800);
    await tapSel(p, '.recenter'); await w(p, 900);   // la lente torna al centro: la piastrella è libera, non sotto un tasto
    const tb = await (await p.$('[data-game="pitstop"]')).boundingBox();
    await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await p.mouse.down(); await w(p, 700); await p.mouse.up(); await w(p, 700);
    const sheet = await p.evaluate(() => { const s = document.querySelector('[data-garage-sheet]'); return s ? { id: s.getAttribute('data-garage-sheet'), text: s.innerText, go: !!s.querySelector('[data-garage-go]'), lens: !!document.querySelector('[data-garage-lens]') } : null; });
    await tapSel(p, '[data-garage-go]'); await w(p, 600);
    const game = await p.evaluate(() => /PIT STOP CHALLENGE/i.test(document.body.innerText) && !document.querySelector('[data-garage-lens]'));
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 600);
    const soonTile = await p.evaluate(() => !!document.querySelector('[data-soon="reaction"]'));
    await tapSel(p, '[data-soon="reaction"]'); await w(p, 700);
    const soon = await p.evaluate(() => { const s = document.querySelector('[data-garage-sheet]'); return s ? { text: s.innerText, go: !!s.querySelector('[data-garage-go]') } : null; });
    await tapText(p, 'Chiudi', { exact: true }); await w(p, 400);
    await tapSel(p, '[data-garage-view="lista"]'); await w(p, 400);
    const list = await p.evaluate(() => ({ rows: document.querySelectorAll('[data-garage-row]').length, text: document.querySelector('[data-garage-list]').innerText }));
    await goTab(p, 'HOME'); await w(p, 400); await goTab(p, 'GARAGE'); await w(p, 400);   // si esce e si rientra
    const again = await p.evaluate(() => (document.querySelector('[data-garage-screen]') || { getAttribute: () => 'nessuna' }).getAttribute('data-garage-mode') + ':' + localStorage.getItem('bt_bt-garage-view'));
    await ctx.close();
    assert(g.mode === 'griglia' && g.tiles.length === 27, 'lente con 27 piastrelle (2/1/2027: + Allenamento e 3 minigiochi): ' + g.tiles.length);
    assert(mid && Math.abs(mid.cx - g.W / 2) < 8 && Math.abs(mid.cy - g.H / 2) < 8 && mid.w > 95 && mid.op > .95, 'Ghost Lap al centro, piena: ' + JSON.stringify(mid));
    assert(edge.length > 2 && edge.every(t => t.w < mid.w * 0.8), 'verso il bordo le piastrelle si schiacciano: ' + JSON.stringify(edge.slice(0, 3)));
    assert(g.tiles.every(t => t.label.length > 3), 'ogni piastrella ha il nome per il lettore dello schermo');
    assert(moved.x < -40 && moved.y < -20 && moved.rec, 'trascinata la lente si sposta e compare "Torna al centro": ' + JSON.stringify(moved));
    assert(direct, 'un tocco sulla piastrella apre subito il Pit Stop');
    assert(sheet && sheet.id === 'pitstop' && sheet.lens && /Pit Stop Challenge/.test(sheet.text) && /4 gomme/.test(sheet.text) && sheet.go, 'tenendo premuto, il pannello del gioco: ' + JSON.stringify(sheet));
    assert(game, '"Gioca" apre il Pit Stop');
    assert(soonTile && soon && /In arrivo/i.test(soon.text) && !soon.go, 'i giochi in arrivo non si aprono: ' + JSON.stringify(soon));
    assert(list.rows >= 10 && /Pit Stop Challenge/.test(list.text) && /GIOCHI/.test(list.text) && /IN ARRIVO/.test(list.text), 'lista: ' + list.text.slice(0, 200));
    assert(again === 'lista:"lista"', 'la scelta resta (salvata sul telefono): ' + again);
    assert(!errs.length, errs.join(' | '));
  },
  async 'SKIP 8/11 tolti i bottoni delle sezioni e i nomi sulle piastrelle (Edoardo): piastrelle quadrate a mattoncino, colori per sezione, si trascina nei due versi; i bottoni portano alla sezione'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    await goTab(p, 'GARAGE'); await w(p, 700);
    const g0 = await grid(p);
    await p.screenshot({ path: '/tmp/bt/run94-garage.png' });
    await tapSel(p, '[data-garage-sec="soon"]'); await w(p, 900);
    const g1 = await grid(p);
    const seen = await p.evaluate(() => { const c = document.querySelector('[data-garage-canvas]').getBoundingClientRect(), e = document.querySelector('[data-soon="reaction"]').getBoundingClientRect(); return e.top >= c.top - 1 && e.bottom <= c.bottom + 1 && e.left >= c.left - 1 && e.right <= c.right + 1; });
    await tapSel(p, '[data-game="aero"]'); await w(p, 500);
    const opened = await p.evaluate(() => !document.querySelector('[data-garage-canvas]') && /Drag vs Downforce/i.test(document.body.innerText));
    await ctx.close();
    const t = g0.tiles;
    assert(t.length === 22 && t.every(x => x.w === x.h && x.w >= 88), 'piastrelle quadrate: ' + JSON.stringify(t.slice(0, 2)));
    const rows = [...new Set(t.map(x => x.y))].sort((a, b) => a - b);
    const row0 = t.filter(x => x.y === rows[0]), row1 = t.filter(x => x.y === rows[1]);
    const step = row0[1].x - row0[0].x;
    assert(row0.length === 4 && Math.abs((row1[0].x - row0[0].x) - step / 2) <= 1, 'mattoncino: la seconda riga spostata di mezza piastrella ' + JSON.stringify({ r0: row0[0].x, r1: row1[0].x, step }));
    assert(t.slice(0, 3).map(x => x.id).join() === 'pitstop,silly,aero', 'prima i giochi: ' + t.slice(0, 3).map(x => x.id).join());
    const bgOf = sec => new Set(t.filter(x => x.sec === sec).map(x => x.bg));
    assert(['giochi', 'weekend', 'tracciati', 'analisi'].every(s => bgOf(s).size === 1) && new Set(['giochi', 'weekend', 'tracciati', 'analisi'].map(s => [...bgOf(s)][0])).size === 4, 'un colore per sezione');
    assert(t.filter(x => x.sec === 'soon').every(x => !x.button) && t.filter(x => x.sec !== 'soon').every(x => x.button), 'solo i giochi pronti si toccano');
    assert(g0.over.x && g0.over.y, 'si trascina di lato e in giù: ' + JSON.stringify(g0.over));
    assert(g0.chips.map(c => c.id).join() === 'giochi,weekend,tracciati,analisi,soon' && g0.chips[0].on && /^GIOCHI 3$/.test(g0.chips[0].text) && /^IN ARRIVO 11$/.test(g0.chips[4].text), 'bottoni: ' + JSON.stringify(g0.chips));
    assert(g1.chips.find(c => c.id === 'soon').on && seen && (g1.sy > g0.sy || g1.sx !== g0.sx), 'IN ARRIVO porta alle piastrelle in arrivo: ' + JSON.stringify({ sx: g1.sx, sy: g1.sy, seen }));
    assert(opened, 'la piastrella apre il gioco');
    assert(!g0.wide, 'niente scorrimento orizzontale della pagina');
    assert(!errs.length, errs.join(' | '));
  },
});
