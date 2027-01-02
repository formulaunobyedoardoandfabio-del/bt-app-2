// 19/12 (Edoardo): nuova scheda pilota per tutti i piloti (design "Sector 4: Scheda pilota"), Antonelli con 1 titolo,
// coppe dei titoli (0 solo il numero, 1-3 grandi, 4-8 piccole con l'anno), "Record F1" solo al primo di sempre; card a
// tempo (Classifica finale 7 giorni, Second Screen 2 giorni dopo la gara); Second Screen sfocato per chi non è Pro.
const assert = require('assert');
const { open, w, login, goTab, tapSel, tapText, run } = require('./helpers');
const SHOTS = process.env.SHOTS || '';

const modal = async (p, id) => {
  await p.evaluate(i => {
    const rows = [...document.querySelectorAll('[data-champ-row], [data-champ-podium] button, [data-champ-podium] [role="button"]')];
    const r = rows.find(e => e.innerText.toLowerCase().includes(i)); const b = r && (r.matches('button, [role="button"]') ? r : r.querySelector('button'));
    if (b) b.click();
  }, id);
  await w(p, 2400);
  return p.evaluate(i => {
    const m = document.querySelector(`[data-driver-modal="${i}"]`); if (!m) return null;
    const q = s => m.querySelector(s);
    return { text: m.innerText, num: q('[data-dp-number]') && q('[data-dp-number]').getAttribute('data-dp-number'), titles: q('[data-dp-titles]') && q('[data-dp-titles]').getAttribute('data-dp-titles'),
      cups: m.querySelectorAll('[data-dp-titles] svg').length, records: [...m.querySelectorAll('[data-dp-record]')].map(e => e.getAttribute('data-dp-record')), champ: q('[data-dp-champ]') && q('[data-dp-champ]').getAttribute('data-dp-champ'),
      over: document.documentElement.scrollWidth > window.innerWidth, imgs: [...m.querySelectorAll('img')].map(x => x.src).filter(s => /wikimedia/.test(s)).length };
  }, id);
};
const openDriver = async (p, id) => {
  await goTab(p, 'RACE'); await w(p, 400);
  await tapSel(p, '[data-race-tab="mondiale"]'); await w(p, 600);
  return modal(p, id);
};

run({
  async 'scheda pilota: Antonelli campione con 1 coppa, Hamilton 7 coppe piccole e record, Hadjar 0 titoli'(b) {
    const { ctx, p, errs } = await open(b, { now: '2026-11-25T12:00:00Z' }); await login(p);
    const out = {};
    for (const id of ['antonelli', 'hamilton', 'hadjar', 'verstappen']) {
      out[id] = await openDriver(p, id);
      if (SHOTS && out[id]) await p.screenshot({ path: `${SHOTS}/pilota-${id}.png`, fullPage: false });
      await p.evaluate(() => { const c = document.querySelector('[data-driver-modal] [aria-label="Chiudi"]'); if (c) c.click(); }); await w(p, 300);
    }
    await ctx.close();
    const a = out.antonelli, h = out.hamilton, z = out.hadjar, v = out.verstappen;
    assert(a && h && z && v, 'schede aperte: ' + JSON.stringify(Object.keys(out).filter(k => !out[k])));
    assert(a.num === '12' && a.titles === '1' && a.cups >= 1, 'Antonelli: numero 12 e 1 titolo con la coppa: ' + JSON.stringify(a));
    assert(a.champ === '2026' && /Campione 2026/.test(a.text), 'Antonelli campione 2026: ' + a.text.slice(0, 200));
    assert(/ANTONELLI/.test(a.text) && /Andrea Kimi/.test(a.text) && /Bologna · 25 agosto 2006 · 20 anni/.test(a.text), 'nome e nascita: ' + a.text.slice(0, 300));
    assert(h.titles === '7' && h.cups === 7 && /'08/.test(h.text) && /'20/.test(h.text) && /McLaren 2008 · Mercedes 2014–2020/.test(h.text), 'Hamilton: 7 coppe con gli anni: ' + JSON.stringify(h).slice(0, 400));
    assert(h.records.includes('wins') && h.records.includes('podiums') && /record condiviso/.test(h.text), 'Hamilton record F1: ' + JSON.stringify(h.records));
    assert(v.titles === '4' && v.cups === 4 && /Red Bull 2021–2024/.test(v.text) && !v.records.length, 'Verstappen: 4 coppe, niente record: ' + JSON.stringify(v).slice(0, 300));
    assert(z.titles === '0' && z.cups === 0 && !z.champ, 'Hadjar: 0 titoli senza coppa: ' + JSON.stringify(z).slice(0, 300));
    assert(/ULTIMO WEEKEND/.test(a.text) && /in gara/.test(a.text) && /Qualifica · miglior giro/.test(a.text), 'ultimo weekend: ' + a.text.slice(-400));
    assert(![a, h, z, v].some(x => x.over || x.imgs), 'niente scorrimento orizzontale né foto');
    assert(!errs.length, errs.join(' | '));
  },

  // La classifica finale (7 giorni) è provata in test/unit/offseason.test.js: a stagione finita si apre il campione.
  async 'Second Screen: c\'è il giorno dopo la gara, non 3 giorni dopo'(b) {
    const card = async now => {
      const o = await open(b, { now }); await login(o.p);
      await goTab(o.p, 'RACE'); await w(o.p, 500);
      const ss = await o.p.evaluate(() => !!document.querySelector('[data-second-screen-open]'));
      await o.ctx.close(); return { ss, errs: o.errs };
    };
    const after = await card('2026-11-30T20:00:00Z'), gap = await card('2026-11-25T12:00:00Z');
    assert(after.ss, 'il giorno dopo la gara del Qatar il Second Screen c\'è');
    assert(!gap.ss, 'tra Las Vegas (+2 giorni) e il Qatar (-3 giorni) niente Second Screen');
    assert(![...after.errs, ...gap.errs].length, [...after.errs, ...gap.errs].join(' | '));
  },

  async 'pre-gara: circuito, presentazione col tocco, strategie da scegliere (+5 al Fanta)'(b) {
    const { ctx, p, errs } = await open(b, { now: '2026-11-25T12:00:00Z' }); await login(p);
    await goTab(p, 'RACE'); await w(p, 600);
    const before = await p.evaluate(() => ({ block: (document.querySelector('[data-pregara]') || { getAttribute: () => null }).getAttribute('data-pregara'), rows: [...document.querySelectorAll('[data-pg-row]')].map(e => e.getAttribute('data-pg-row')), circuit: (document.querySelector('[data-pg-circuit]') || {}).innerText || '' }));
    await tapSel(p, '[data-pg-row="SH"]'); await w(p, 500);
    const mine = await p.evaluate(() => (document.querySelector('[data-pg-mine]') || { getAttribute: () => null }).getAttribute('data-pg-row'));
    if (SHOTS) { await p.evaluate(() => document.querySelector('[data-pregara]').scrollIntoView()); await w(p, 300); await p.screenshot({ path: `${SHOTS}/pregara.png` }); }
    await tapSel(p, '[data-pg-present]'); await w(p, 1200);
    const map = await p.evaluate(() => !!document.querySelector('[data-map-round], [data-tour-start], [data-tour]'));
    await ctx.close();
    assert(before.block && before.rows.join() === 'MH,SH,SMH', 'blocco pre-gara con 3 strategie: ' + JSON.stringify(before));
    assert(/57|GIRI/.test(before.circuit) && /al semaforo verde/.test(before.circuit), 'circuito e conto alla rovescia: ' + before.circuit);
    assert(mine === 'SH', 'la strategia toccata diventa la tua: ' + mine);
    assert(map, 'la presentazione apre la mappa');
    assert(!errs.length, errs.join(' | '));
  },

  async 'Second Screen senza Pro: si apre coi dati sotto il vetro, video o prova Premium'(b) {
    const { ctx, p, errs } = await open(b, { now: '2026-11-30T20:00:00Z' }); await login(p);
    await goTab(p, 'RACE'); await w(p, 400);
    await tapText(p, 'Modalità Second Screen'); await w(p, 900);
    const r = await p.evaluate(() => ({ ss: !!document.querySelector('[data-ss]'), frost: !!document.querySelector('[data-ss-frost]'), gate: !!document.querySelector('[data-pro-gate]'),
      premium: (document.querySelector('[data-ss-frost-premium]') || {}).innerText || '' }));
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/ss-frost.png` });
    await tapSel(p, '[data-ss-frost-close]'); await w(p, 400);
    const closed = await p.evaluate(() => !document.querySelector('[data-ss]') && !document.querySelector('[data-ss-frost]'));
    await ctx.close();
    assert(r.ss && r.frost && !r.gate, 'Second Screen aperto sotto il vetro, senza il foglio: ' + JSON.stringify(r));
    assert(/PREMIUM/.test(r.premium), 'invito a Premium: ' + r.premium);
    assert(closed, 'la X chiude tutto');
    assert(!errs.length, errs.join(' | '));
  },
});
