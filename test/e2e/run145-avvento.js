// 1/12: la carta "NATALE" in cima alla Home ha il tasto "Apri la griglia dell'Avvento" e apre la griglia: 24 caselle,
// si aprono solo fino al giorno di dicembre (giorno di Roma), dentro un fatto vero della stagione. Tutte aperte:
// trofeo segreto "Pole di Natale". Prima del 1/12 la carta non aveva il tasto (la schermata non c'era).
// 5/12: design "B&T: Griglia dell'Avvento": conteggio "N / 24 aperte", tasto "Torna alla griglia", la casella si apre
// dopo il coperchio del regalo (e il semaforo per quella di oggi): si aspetta il foglio invece di un tempo fisso.
// Uso: node test/e2e/run145-avvento.js [filtro]
const { open, w, assert, run, tapText, skipTour } = require('./helpers');
const fs = require('fs');
const DEC3 = '2026-12-03T10:00:00+01:00';   // helpers.open vuole la data come testo
async function guest(p) { await tapText(p, 'ENTRA COME OSPITE'); await w(p, 1500); await p.waitForFunction(() => !document.querySelector('[data-splash]'), null, { timeout: 8000 }).catch(() => {}); await skipTour(p); await w(p, 400); }

run({
  async '3 dicembre: carta Natale col tasto, griglia con 3 caselle apribili e i fatti veri'(b) {
    const { ctx, p } = await open(b, { now: DEC3 }); await guest(p);
    const card = await p.evaluate(() => { const c = document.querySelector('[data-holiday-card="natale"]'); return c ? { btn: !!c.querySelector('[data-holiday-open="natale"]'), text: c.innerText } : null; });
    assert(card && card.btn && /APRI LA GRIGLIA DELL'AVVENTO/.test(card.text), 'carta o tasto mancanti: ' + JSON.stringify(card));
    await p.click('[data-holiday-open="natale"]'); await w(p, 900);
    await p.waitForSelector('[data-advent]', { timeout: 8000 });
    const st = await p.evaluate(() => [...document.querySelectorAll('[data-advent-box]')].sort((x, y) => x.dataset.adventBox - y.dataset.adventBox).map(b => b.dataset.state));   // 5/12: due colonne (dispari a sinistra)
    assert(st.length === 24 && st.slice(0, 3).every(s => s === 'ready') && st.slice(3).every(s => s === 'locked'), 'stati: ' + st.join(','));
    await p.click('[data-advent-box="4"]'); await w(p, 300);
    assert(!(await p.$('[data-advent-open]')), 'la casella 4 si apre prima del 4 dicembre');
    await p.click('[data-advent-box="1"]'); await p.waitForSelector('[data-advent-fact]', { timeout: 6000 }); await w(p, 500);
    const fact = await p.$eval('[data-advent-fact]', e => e.textContent);
    fs.mkdirSync('/tmp/bt', { recursive: true }); await p.screenshot({ path: '/tmp/bt/avvento-casella.png' });
    assert(/vince|pole|GP/i.test(fact) && !/undefined|null/.test(fact), 'fatto: ' + fact);
    await tapText(p, 'Torna alla griglia'); await w(p, 300);
    const after = await p.evaluate(() => ({ s: document.querySelector('[data-advent-box="1"]').dataset.state, c: document.querySelector('[data-advent-count]').textContent, t: document.querySelector('[data-advent-today]').dataset.adventToday }));
    await p.screenshot({ path: '/tmp/bt/avvento-griglia.png' });
    await ctx.close();
    assert(after.s === 'open' && /^1 \/ 24 aperte$/.test(after.c) && after.t === '3', 'dopo: ' + JSON.stringify(after));
  },
  async '24 dicembre: aprendo tutte le caselle si sblocca "Pole di Natale"'(b) {
    // i trofei sono dell'account: si entra con l'utente di prova (come run13)
    const { ctx, p } = await open(b, { now: '2026-12-24T10:00:00+01:00' });
    await p.fill('#authEmail', 'a@b.it'); await p.fill('#authPw', 'x');
    await p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(b => b.textContent.replace(/\s+/g, ' ').trim() === 'ACCEDI'); bs[bs.length - 1].click(); });
    await w(p, 2500); await p.waitForFunction(() => !document.querySelector('[data-splash]'), null, { timeout: 8000 }).catch(() => {}); await skipTour(p); await w(p, 400);
    await p.evaluate(() => localStorage.setItem('bt_bt-advent-2026', JSON.stringify(Array.from({ length: 23 }, (_, i) => i + 1))));
    await p.click('[data-holiday-open="natale"]'); await p.waitForSelector('[data-advent]', { timeout: 8000 }); await w(p, 300);
    await p.click('[data-advent-box="24"]'); await p.waitForSelector('[data-advent-fact]', { timeout: 9000 }); await w(p, 400); await tapText(p, 'Torna alla griglia'); await w(p, 1500);
    const t = await p.evaluate(() => document.body.innerText);
    await ctx.close();
    assert(/Pole di Natale/.test(t), 'manca l\'avviso del trofeo "Pole di Natale"');
  },
});
