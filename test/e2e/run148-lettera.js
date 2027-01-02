// 5/12: Lettera a Babbo Natale. Dalla carta "NATALE" in cima alla Home il tasto "Scrivi a Babbo Natale" apre la busta;
// si apre, si scrive (con i desideri da toccare e la firma), si spedisce: la lettera si salva su Firebase
// (shared/bt-lettera-<id>) e la busta vola via. Senza rete non parte e lo dice; il foglio resta aperto.
// Uso: node test/e2e/run148-lettera.js [filtro]
const { open, w, assert, run, login, tapSel } = require('./helpers');
const DEC5 = '2026-12-05T18:00:00+01:00';
const letters = p => p.evaluate(() => Object.entries(window.firebase.__fake.docs()).filter(([k]) => k.startsWith('shared/bt-lettera-')).map(([, v]) => v));
const state = p => p.evaluate(() => (document.querySelector('[data-lettera]') || { getAttribute: () => null }).getAttribute('data-lettera'));

run({
  async 'dalla carta di Natale: apro la busta, scrivo, spedisco; la lettera è su Firebase'(b) {
    const { ctx, p, errs } = await open(b, { now: DEC5 }); await login(p); await w(p, 600);
    const card = await p.evaluate(() => { const c = document.querySelector('[data-holiday-card="natale"]'); return c ? { extra: (c.querySelector('[data-holiday-extra]') || {}).innerText, open: !!c.querySelector('[data-holiday-open]') } : null; });
    await tapSel(p, '[data-holiday-extra="natale"]');
    await p.waitForSelector('[data-lettera="closed"]', { timeout: 8000 }); await w(p, 300);
    const closed = await p.evaluate(() => ({ text: document.querySelector('[data-lettera]').innerText, go: document.querySelector('[data-lettera-go]').getAttribute('data-lettera-go') }));
    await p.screenshot({ path: '/tmp/bt/lettera-chiusa.png' });
    await tapSel(p, '[data-lettera-go="open"]');
    await p.waitForSelector('[data-lettera="open"]', { timeout: 8000 }); await w(p, 300);
    const empty = await p.evaluate(() => ({ dis: document.querySelector('[data-lettera-go]').disabled, hint: document.querySelector('.lt .hint').innerText }));
    await p.fill('#letteraMsg', 'quest\'anno ho tifato tanto e vorrei');
    await tapSel(p, '[data-lettera-chip]'); await w(p, 200);
    await p.fill('#letteraWho', 'Tester');
    const written = await p.evaluate(() => document.querySelector('#letteraMsg').value);
    await p.screenshot({ path: '/tmp/bt/lettera-aperta.png' });
    await tapSel(p, '[data-lettera-go="send"]');
    await p.waitForSelector('[data-lettera="sent"]', { timeout: 10000 }); await w(p, 600);
    const done = await p.evaluate(() => ({ text: document.querySelector('[data-lettera-done]').innerText, count: document.querySelector('[data-lettera-count]').getAttribute('data-lettera-count'), draft: localStorage.getItem('bt_bt-lettera-bozza') }));
    await p.screenshot({ path: '/tmp/bt/lettera-spedita.png' });
    const saved = await letters(p);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 600);
    const home = await p.evaluate(() => !!document.querySelector('[data-holiday-card="natale"]'));
    await ctx.close();
    assert(card && card.open && card.extra === 'SCRIVI A BABBO NATALE', 'tasto sulla carta di Natale: ' + JSON.stringify(card));
    assert(/La letterina/.test(closed.text) && /Natale 2026/.test(closed.text) && closed.go === 'open', 'busta chiusa: ' + closed.text.slice(0, 120));
    assert(empty.dis && /almeno un desiderio/.test(empty.hint), 'senza testo non si spedisce: ' + JSON.stringify(empty));
    assert(/vorrei, un posto in tribuna alla prima gara$/.test(written), 'il desiderio toccato si aggiunge al testo: ' + written);
    assert(saved.length === 1 && saved[0].text === written && saved[0].sign === 'Tester' && saved[0].user === 'a@b.it' && saved[0].year === 2026, 'lettera su Firebase: ' + JSON.stringify(saved));
    assert(/Lettera partita!/.test(done.text) && done.count === '1' && done.draft === '""', 'conferma: ' + JSON.stringify(done));
    assert(home, 'Indietro torna alla Home');
    assert(!errs.length, errs.join(' | '));
  },

  async 'senza rete la lettera non parte: avviso e foglio ancora aperto; con la rete parte'(b) {
    const { ctx, p, errs } = await open(b, { now: DEC5, reducedMotion: 'reduce' }); await login(p); await w(p, 600);
    await tapSel(p, '[data-holiday-extra="natale"]');
    await p.waitForSelector('[data-lettera="closed"]', { timeout: 8000 });
    await tapSel(p, '[data-lettera-go="open"]'); await p.waitForSelector('[data-lettera="open"]', { timeout: 8000 });
    await p.fill('#letteraMsg', 'vorrei vedere un pit stop dal vivo');
    await p.evaluate(() => { window.firebase.__fake.offline = true; });
    await tapSel(p, '[data-lettera-go="send"]'); await w(p, 900);
    const busy = await state(p);   // intanto "Spedisco…"; il salvataggio senza rete si arrende dopo 20 s
    await p.waitForFunction(() => /non spedita/.test((document.querySelector('.lt .hint') || {}).innerText || ''), null, { timeout: 26000 });
    const off = await p.evaluate(() => ({ st: document.querySelector('[data-lettera]').getAttribute('data-lettera'), hint: document.querySelector('.lt .hint').innerText, msg: document.querySelector('#letteraMsg').value }));
    const none = (await letters(p)).length;
    await p.evaluate(() => { window.firebase.__fake.offline = false; });
    await tapSel(p, '[data-lettera-go="send"]');
    await p.waitForSelector('[data-lettera="sent"]', { timeout: 8000 });
    const after = (await letters(p)).length;
    await ctx.close();
    assert(busy === 'busy', 'mentre prova a spedire: ' + busy);
    assert(off.st === 'open' && /non spedita/.test(off.hint) && off.msg === 'vorrei vedere un pit stop dal vivo', 'senza rete: ' + JSON.stringify(off));
    assert(none === 0 && after === 1, 'lettere su Firebase (una sola anche riprovando): ' + none + ' poi ' + after);
    assert(!errs.length, errs.join(' | '));
  },
});
