// 2/1/2027 (Edoardo): avviso automatico quando esce una notizia, parte uno sconto o comincia una festa.
// Uso: node test/build-test.js && node test/e2e/run180-avvisi-automatici.js
const { open, w, tapSel, tapText, login, openAdmin, assert, run } = require('./helpers');
const titles = p => p.evaluate(() => { const d = window.firebase.__fake.doc('shared/bt-notifs'); return d && d.__arr ? d.__arr.map(n => n.title + '|' + n.text) : []; });
const routes = calls => ({ '**/api/push': r => { calls.push(r.request().method()); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: true, sent: 1, skipped: 0 }) }); } });
const body = 'Testo della notizia di prova. '.repeat(45);
async function write(p, title, draft) {
  await openAdmin(p, 'NEWS'); await p.fill('#adTitle', title); await p.fill('#adText', body);
  if (draft) await tapSel(p, '[role="switch"][aria-label="Pubblicato"]');
  await w(p, 150); await tapText(p, draft ? 'SALVA BOZZA' : 'PUBBLICA', { exact: true }); await w(p, 900);
}
run({
  async 'notizia pubblicata: un avviso nella campanella e uno ai telefoni; una bozza no, finché non diventa pubblica'(b) {
    const calls = [], { ctx, p, errs } = await open(b, { seed: { admin: true }, routes: routes(calls) }); await login(p);
    const n0 = (await titles(p)).length;
    await write(p, 'Notizia di prova uno'); const t1 = await titles(p), c1 = calls.filter(x => x === 'POST').length, seen = await p.evaluate(() => document.body.innerText);
    await write(p, 'Bozza di prova due', true); const t2 = await titles(p), c2 = calls.filter(x => x === 'POST').length;
    await p.evaluate(() => { const e = [...document.querySelectorAll('[role="switch"]')].find(x => { let n = x; for (let i = 0; i < 4 && n; i++) { n = n.parentElement; if (n && n.innerText.includes('Bozza di prova due') && n.innerText.length < 200) return true; } return false; }); if (!e) throw new Error('interruttore della bozza non trovato'); e.click(); }); await w(p, 900);
    const t3 = await titles(p); await ctx.close();
    assert(t1.length === n0 + 1 && t1.includes('Nuova notizia|Notizia di prova uno') && c1 === 1 && /avvisati anche i telefoni/.test(seen), JSON.stringify([t1, c1]));
    assert(t2.length === t1.length && c2 === 1, 'la bozza non avvisa: ' + JSON.stringify(t2));
    assert(t3.includes('Nuova notizia|Bozza di prova due'), 'bozza pubblicata: ' + JSON.stringify(t3));
    assert(!errs.length, errs.join(' | '));
  },
  async 'sconto acceso: un avviso solo; salvarlo di nuovo o spegnerlo non avvisa'(b) {
    const calls = [], { ctx, p, errs } = await open(b, { seed: { admin: true }, routes: routes(calls) }); await login(p); const n0 = (await titles(p)).length;
    await openAdmin(p, 'PROMO'); await p.fill('[data-sale-offer]', 'sconto50'); await p.fill('[data-sale-name]', 'di Natale'); await p.fill('[data-sale-until]', '2026-12-25');
    await tapSel(p, '[data-sale-save]'); await w(p, 900); const t1 = await titles(p);
    await tapSel(p, '[data-sale-save]'); await w(p, 700); await tapSel(p, '[data-sale-off]'); await w(p, 700); const t2 = await titles(p);
    await ctx.close();
    assert(t1.length === n0 + 1 && t1.includes("Sector 4 Premium in sconto|Sconto di Natale: il prezzo lo trovi nell'app. Fino al 25 dicembre."), JSON.stringify(t1));
    assert(t2.length === t1.length && calls.filter(x => x === 'POST').length === 1, JSON.stringify(t2));
    assert(!errs.length, errs.join(' | '));
  },
  async 'festa: il primo giorno della Befana è nella campanella, prima no'(b) {
    const look = async now => { const { ctx, p, errs } = await open(b, { now }); await login(p); await w(p, 2000); await p.evaluate(() => { const e = document.querySelector('[aria-label="Chiudi"]'); if (e) e.click(); }); await w(p, 500); await tapSel(p, '[aria-label="Notifiche"]'); await w(p, 500); const t = await p.evaluate(() => document.body.innerText); if (/Befana/.test(t)) await p.screenshot({ path: '.skipper/180-befana.png' }); await ctx.close(); assert(!errs.length, errs.join(' | ')); return t; };
    const before = await look('2027-01-04T10:00:00Z'), day = await look('2027-01-05T10:00:00Z');
    assert(!/La Befana spazza la pista/.test(before) && /La Befana spazza la pista/.test(day), day.slice(0, 500));
  },
});
