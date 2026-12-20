// 1/12: la carta "NATALE" in cima alla Home ha il tasto "Apri la griglia dell'Avvento" e apre la griglia: 24 caselle,
// si aprono solo fino al giorno di dicembre (giorno di Roma), dentro un fatto vero della stagione. Tutte aperte:
// trofeo segreto "Pole di Natale". Prima del 1/12 la carta non aveva il tasto (la schermata non c'era).
// 5/12: design "B&T: Griglia dell'Avvento": conteggio "N / 24 aperte", tasto "Torna alla griglia", la casella si apre
// dopo il coperchio del regalo (e il semaforo per quella di oggi): si aspetta il foglio invece di un tempo fisso.
// Uso: node test/e2e/run145-avvento.js [filtro]
const { open, w, assert, run, tapText, skipTour } = require('./helpers');
const A = require('../../src/logic/advent');
const fs = require('fs');
const DEC3 = '2026-12-03T10:00:00+01:00';   // helpers.open vuole la data come testo
async function guest(p) { await tapText(p, 'ENTRA COME OSPITE'); await w(p, 1500); await p.waitForFunction(() => !document.querySelector('[data-splash]'), null, { timeout: 8000 }).catch(() => {}); await skipTour(p); await w(p, 400); }

// Il campione del mondo a tutto schermo (dopo l'ultima gara) qui si dà per già visto.
const CHAMP_SEEN = new Function("try { localStorage.setItem('bt_bt-fs-champ-2026', 'true'); } catch (e) {}");

run({
  async '3 dicembre: carta Natale col tasto, griglia con 3 caselle apribili e i fatti veri'(b) {
    const { ctx, p } = await open(b, { init: CHAMP_SEEN, now: DEC3 }); await guest(p);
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
    const kind1 = await p.$eval('[data-advent-kind]', e => e.getAttribute('data-advent-kind'));
    fs.mkdirSync('/tmp/bt', { recursive: true }); await p.screenshot({ path: '/tmp/bt/avvento-casella.png' });
    // 6/12: la casella 1 è del numero 1 del 2026, Lando Norris (prima: vincitore e pole di un GP)
    assert(kind1 === 'pilota' && /Miami|Abu Dhabi/.test(fact) && !/undefined|null/.test(fact), 'casella 1: ' + kind1 + ' ' + fact);
    await tapText(p, 'Torna alla griglia'); await w(p, 300);
    const after = await p.evaluate(() => ({ s: document.querySelector('[data-advent-box="1"]').dataset.state, c: document.querySelector('[data-advent-count]').textContent, t: document.querySelector('[data-advent-today]').dataset.adventToday }));
    await p.screenshot({ path: '/tmp/bt/avvento-griglia.png' });
    await ctx.close();
    assert(after.s === 'open' && /^1 \/ 24 aperte$/.test(after.c) && after.t === '3', 'dopo: ' + JSON.stringify(after));
  },
  async '24 dicembre: aprendo tutte le caselle si sblocca "Pole di Natale"'(b) {
    // i trofei sono dell'account: si entra con l'utente di prova (come run13)
    const { ctx, p } = await open(b, { init: CHAMP_SEEN, now: '2026-12-24T10:00:00+01:00' });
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
  // 6/12 (Edoardo): caselle diverse. 3 = Verstappen, 8 = casco di Natale, 24 = codice per sé (lo si usa subito), due
  // caselle a caso dell'account = codice da regalare. Il server dei codici (api/promo.js) qui è finto.
  async '6/12: pilota col numero della casella, casco, codice del 24 da usare subito e codici da regalare'(b) {
    const calls = [];
    const routes = { 'https://bt-app-2.vercel.app/api/promo': async r => {
      const body = JSON.parse(r.request().postData() || '{}'); calls.push(body);
      const res = body.action === 'avvento' ? (body.box === 24 ? { ok: true, code: '482915', days: 7, kind: 'self' } : { ok: true, code: '73014' + (body.box % 10), days: 7, kind: 'regalo' })
        : body.action === 'riscatta' ? { ok: true, days: 7, kind: 'self' } : { ok: false, reason: 'nessuno' };
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(res) });
    } };
    const { ctx, p, errs } = await open(b, { init: CHAMP_SEEN, now: '2026-12-24T10:00:00+01:00', routes, seed: { addDocs: { 'shared/bt-promo': { codes: [] } } } });
    await p.fill('#authEmail', 'a@b.it'); await p.fill('#authPw', 'x');
    await p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(b => b.textContent.replace(/\s+/g, ' ').trim() === 'ACCEDI'); bs[bs.length - 1].click(); });
    await w(p, 2500); await p.waitForFunction(() => !document.querySelector('[data-splash]'), null, { timeout: 8000 }).catch(() => {}); await skipTour(p); await w(p, 400);
    await p.evaluate(() => localStorage.setItem('bt_bt-advent-2026', JSON.stringify(Array.from({ length: 23 }, (_, i) => i + 1))));
    await p.click('[data-holiday-open="natale"]'); await p.waitForSelector('[data-advent]', { timeout: 8000 }); await w(p, 300);
    const sheet = () => p.evaluate(() => { const s = document.querySelector('[data-advent-open]'); if (!s) return null; const k = s.querySelector('[data-advent-kind]'), c = s.querySelector('[data-advent-code]'); return { kind: k && k.getAttribute('data-advent-kind'), h2: (s.querySelector('h2') || {}).textContent, li: s.querySelectorAll('li').length, code: c && c.getAttribute('data-advent-code'), text: s.innerText }; });
    const look = async n => { await p.click(`[data-advent-box="${n}"]`); await p.waitForSelector('[data-advent-open] [data-advent-kind]', { timeout: 9000 }); await w(p, 500); return sheet(); };
    const closeSheet = async () => { await tapText(p, 'Torna alla griglia'); await w(p, 500); };
    const s3 = await look(3); await closeSheet();
    const s8 = await look(8); await p.click('[data-advent-wear]'); await w(p, 400);
    const worn = await p.evaluate(() => document.querySelector('[data-advent-wear]').textContent); await closeSheet();
    const gifts = A.giftBoxes(A.seedOf('a@b.it'), 2026);
    await p.click(`[data-advent-box="${gifts[0]}"]`); await p.waitForSelector('[data-advent-open] [data-advent-code]', { timeout: 9000 }); await w(p, 400);
    const sg = await sheet(); await closeSheet();
    const labels = await p.evaluate(g => [3, 8, g].map(n => document.querySelector(`[data-advent-box="${n}"] .st`).textContent), gifts[0]);
    await p.click('[data-advent-box="24"]'); await p.waitForSelector('[data-advent-open] [data-advent-code]', { timeout: 12000 }); await w(p, 400);
    const s24 = await sheet();
    await p.click('[data-advent-use]');
    const toast = await p.waitForFunction(() => { const t = document.querySelector('.adv .toast').textContent; return /Fatto|Non|rete|codice/.test(t) ? t : null; }, null, { timeout: 6000 }).then(h => h.jsonValue(), () => '');
    const prog = await p.evaluate(() => document.querySelector('[data-advent-progress]').textContent);
    const stored = await p.evaluate(() => localStorage.getItem('bt_bt-advent-codes-2026'));
    await ctx.close();
    assert(s3 && s3.kind === 'pilota' && /Verstappen/.test(s3.h2) && s3.li >= 3 && /\b3\b/.test(s3.text), 'casella 3: ' + JSON.stringify(s3));
    assert(s8 && s8.kind === 'casco' && /Casco di Natale/.test(s8.h2) && worn === 'Messo', 'casella 8: ' + JSON.stringify(s8) + ' ' + worn);
    assert(sg && sg.kind === 'regalo' && sg.code === '73014' + (gifts[0] % 10) && /regalalo a un amico/i.test(sg.text) && /Regalalo/.test(sg.text), 'regalo: ' + JSON.stringify(sg));
    assert(labels[0] === 'Verstappen' && labels[1] === 'Casco' && labels[2] === 'Da regalare', 'etichette delle caselle aperte: ' + labels.join(','));
    assert(s24 && s24.kind === 'codice' && s24.code === '482915' && /Usalo ora/.test(s24.text), 'casella 24: ' + JSON.stringify(s24));
    assert(/Fatto: 7 giorni di Funzioni Pro/.test(toast), 'usato subito: ' + toast);
    assert(calls.some(c => c.action === 'riscatta' && c.code === '482915' && c.idToken) && calls.filter(c => c.action === 'avvento').every(c => c.idToken && !c.device), 'chiamate al server: ' + JSON.stringify(calls));
    assert(/Trofeo segreto sbloccato/.test(prog), 'avanzamento del trofeo: ' + prog);
    assert(stored && stored.includes('482915'), 'codici ricordati sul telefono: ' + stored);
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },
  async '6/12: da ospite i codici chiedono l\'accesso; le caselle dei fatti sono da 10 secondi'(b) {
    const { ctx, p } = await open(b, { init: CHAMP_SEEN, now: '2026-12-24T10:00:00+01:00' }); await guest(p);
    await p.evaluate(() => localStorage.setItem('bt_bt-advent-2026', JSON.stringify(Array.from({ length: 23 }, (_, i) => i + 1))));
    await p.click('[data-holiday-open="natale"]'); await p.waitForSelector('[data-advent]', { timeout: 8000 }); await w(p, 300);
    const plan = A.boxPlan('ospite', 2026), fact = plan.find(x => x.kind === 'fatto'), gift = plan.find(x => x.kind === 'regalo');
    const read = async n => { await p.click(`[data-advent-box="${n}"]`); await p.waitForSelector('[data-advent-open] [data-advent-kind]', { timeout: 9000 }); await w(p, 500); const r = await p.evaluate(() => ({ kind: document.querySelector('[data-advent-kind]').getAttribute('data-advent-kind'), fact: document.querySelector('[data-advent-fact]').textContent, text: document.querySelector('[data-advent-open]').innerText })); await tapText(p, 'Torna alla griglia'); await w(p, 400); return r; };
    const f = await read(fact.n), g = await read(gift.n);
    await ctx.close();
    assert(f.kind === 'fatto' && f.fact.split(/\s+/).length <= 45 && !/undefined|null/.test(f.fact), 'fatto: ' + JSON.stringify(f));
    assert(g.kind === 'regalo' && /serve un account/.test(g.text) && /Accedi/.test(g.text), 'regalo da ospite: ' + JSON.stringify(g));
  },
});
