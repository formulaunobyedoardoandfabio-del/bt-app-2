// 19/12 (Edoardo: "Aiuti Fanta automatici ma anche personalizzabili dagli admin"): la scheda "Consiglio pre-gara" del Fanta
// (Premium) mostra i consigli calcolati dai dati veri (forma nelle ultime gare, leader del mondiale, miglior rapporto
// punti/prezzo), niente testi vecchi inventati; nel Pannello Admin (FANTA F1) si scrive un consiglio per il prossimo GP e
// compare per primo; con l'interruttore spento restano solo quelli dell'admin.
// Uso: node test/build-test.js && node test/e2e/run161-aiuti-fanta.js [filtro]
const { open, w, tapSel, goTab, login, openAdmin, assert, run } = require('./helpers');

const doc = (p, path) => p.evaluate(x => window.firebase.__fake.doc(x), path);
// Tutti i consigli della scheda, in ordine: { source, driver, note }.
const tips = p => p.evaluate(() => {
  const card = document.querySelector('[data-fanta-tips]');
  return card ? { text: card.textContent.replace(/\s+/g, ' ').trim(), tip: (card.querySelector('[data-fanta-tip]') || { getAttribute: () => null }).getAttribute('data-fanta-tip'), more: !!card.querySelector('button.link') } : null;
});
// Scorre tutti i consigli con "Vedi l'altro consiglio" e li raccoglie.
const allTips = async p => {
  const seen = [];
  for (let i = 0; i < 6; i++) {
    const t = await p.evaluate(() => { const e = document.querySelector('[data-fanta-tips] .tip'); return e ? { src: e.getAttribute('data-fanta-tip'), text: e.textContent.replace(/\s+/g, ' ').trim() } : null; });
    if (!t || seen.some(s => s.text === t.text)) break;
    seen.push(t);
    const more = await p.evaluate(() => { const b = document.querySelector('[data-fanta-tips] button.link'); if (b) b.click(); return !!b; });
    if (!more) break;
    await w(p, 150);
  }
  return seen;
};
// Dal Pannello Admin si torna indietro (admin, terminale...) finché non c'è di nuovo la barra delle schede.
const leaveAdmin = async p => {
  for (let i = 0; i < 4; i++) {
    if (!(await p.evaluate(() => !!document.querySelector('[aria-label="Indietro"]')))) return;
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 500);
  }
};
const openFanta = async p => { await goTab(p, 'FANTA'); await w(p, 1000); };

run({
  async 'Premium: consigli automatici dai dati veri, senza testi inventati'(b) {
    const { ctx, p, errs } = await open(b, { seed: { pro: true } }); await login(p);
    await openFanta(p);
    const list = await allTips(p), card = await tips(p);
    await ctx.close();
    assert(card, 'la scheda dei consigli non c\'è');
    assert(list.length >= 1 && list.every(t => t.src === 'auto'), 'tutti automatici: ' + JSON.stringify(list));
    assert(!/Sepang/.test(card.text), 'testo vecchio inventato: ' + card.text);
    assert(list.every(t => /\d/.test(t.text)), 'ogni consiglio ha i suoi numeri veri: ' + JSON.stringify(list));
    assert(list.some(t => /Nelle ultime \d gare: (\d+°, )*\d+° \(\d+ punti\)|Nell'ultima gara/.test(t.text)), 'consiglio "forma": ' + JSON.stringify(list));
    assert(list.some(t => /Leader del mondiale con \d+ punti/.test(t.text)), 'consiglio "leader": ' + JSON.stringify(list));
    assert(list.some(t => /\d+ punti FantaF1 a [\d,]+ M\$: il rapporto migliore/.test(t.text)), 'consiglio "affare": ' + JSON.stringify(list));
    assert(/Dai risultati veri/.test(card.text), 'etichetta: ' + card.text);
    assert(!errs.length, errs.join(' | '));
  },

  async 'Non Premium: resta il blocco dei consigli'(b) {
    const { ctx, p, errs } = await open(b, {}); await login(p);
    await openFanta(p);
    const r = await p.evaluate(() => ({ card: !!document.querySelector('[data-fanta-tips]'), lock: /Consigli formazione pre-gara/.test(document.body.textContent) }));
    await ctx.close();
    assert(!r.card && r.lock, 'senza Premium: ' + JSON.stringify(r));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Admin aggiunge un consiglio: compare per primo in Fanta; con gli automatici spenti restano solo i suoi'(b) {
    const { ctx, p, errs } = await open(b, { seed: { pro: true } }); await login(p);
    await openAdmin(p, 'FANTA F1');
    const sec = await p.evaluate(() => { const s = document.querySelector('[data-admin-fantatips]'); return s ? s.textContent.replace(/\s+/g, ' ') : null; });
    assert(sec && /CONSIGLI FANTA/.test(sec) && /Mostra i consigli automatici/.test(sec), 'sezione CONSIGLI FANTA: ' + sec);
    assert(await p.evaluate(() => document.querySelectorAll('[data-fantatip-auto]').length >= 1), 'consigli automatici in sola lettura');
    await p.selectOption('#ftPilot', 'norris');
    await p.fill('#ftText', 'Ottimo in qualifica: schieralo');
    await tapSel(p, '[data-fantatip-add]'); await w(p, 700);
    const saved = await doc(p, 'shared/bt-fantatips');
    const rid = saved && Object.keys(saved.races || {})[0];
    assert(rid && saved.races[rid].custom.length === 1 && saved.races[rid].custom[0].driverId === 'norris' && saved.races[rid].custom[0].note === 'Ottimo in qualifica: schieralo', 'salvato: ' + JSON.stringify(saved));
    assert(await p.evaluate(() => !!document.querySelector('[data-fantatip-custom]')), 'consiglio in elenco');
    await leaveAdmin(p);
    await openFanta(p);
    const on = await allTips(p);
    assert(on[0] && on[0].src === 'custom' && /Norris/.test(on[0].text) && /Ottimo in qualifica: schieralo/.test(on[0].text) && /Redazione/.test(on[0].text), 'primo consiglio: ' + JSON.stringify(on));
    assert(on.length >= 2 && on.slice(1).every(t => t.src === 'auto'), 'dopo, gli automatici: ' + JSON.stringify(on));
    // interruttore spento
    await openAdmin(p, 'FANTA F1');
    await p.evaluate(() => { const t = [...document.querySelectorAll('[data-admin-fantatips] [role="switch"], [data-admin-fantatips] button')].find(x => /Mostra i consigli automatici/.test(x.getAttribute('aria-label') || x.textContent)); if (t) t.click(); });
    await w(p, 700);
    const after = await doc(p, 'shared/bt-fantatips');
    assert(after && after.races[rid].auto === false, 'interruttore salvato: ' + JSON.stringify(after));
    await leaveAdmin(p);
    await openFanta(p);
    const off = await allTips(p);
    await ctx.close();
    assert(off.length === 1 && off[0].src === 'custom', 'solo il consiglio dell\'admin: ' + JSON.stringify(off));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Consiglio dell\'admin già salvato: si elimina dal pannello (il cestino chiede conferma)'(b) {
    const { ctx, p, errs } = await open(b, { seed: { pro: true } }); await login(p);
    await openAdmin(p, 'FANTA F1');
    await p.selectOption('#ftPilot', 'leclerc'); await p.fill('#ftText', 'Da tenere'); await tapSel(p, '[data-fantatip-add]'); await w(p, 600);
    await tapSel(p, '[data-fantatip-custom] button'); await w(p, 300);   // il cestino chiede conferma: "Elimina?"
    await tapSel(p, '[data-fantatip-custom] button'); await w(p, 600);
    const saved = await doc(p, 'shared/bt-fantatips');
    const rid = saved && Object.keys(saved.races || {})[0];
    await ctx.close();
    assert(rid && saved.races[rid].custom.length === 0, 'eliminato: ' + JSON.stringify(saved));
    assert(!errs.length, errs.join(' | '));
  },
});
