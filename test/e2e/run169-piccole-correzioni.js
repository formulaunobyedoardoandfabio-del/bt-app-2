// 27/12 (Edoardo), tre correzioni: per pubblicare una notizia servono almeno 1000 caratteri nel contenuto (la bozza si
// salva anche più corta); "Rivedi" nella scheda pilota rifà la grafica dove sei; Natale finisce il 25 dicembre e un
// "Sempre" senza data (salvato prima) non resta acceso dopo.
// Uso: node test/build-test.js && node test/e2e/run169-piccole-correzioni.js [filtro]
const { open, w, text, inner, has, tapText, tapSel, goTab, login, openAdmin, assert, run, longBody } = require('./helpers');

const doc = (p, path) => p.evaluate(x => window.firebase.__fake.doc(x), path);
const newsNamed = async (p, title) => (((await doc(p, 'shared/bt-news')) || { __arr: [] }).__arr).find(n => n.title === title) || null;
const alerts = p => p.evaluate(() => [...document.querySelectorAll('[role="alert"]')].map(e => e.innerText).join(' | '));
const backHome = async p => { await tapSel(p, '[aria-label="Indietro"]'); await w(p); await tapSel(p, '[aria-label="Indietro"]'); await w(p, 400); };
// Il campione del mondo a tutto schermo (dopo l'ultima gara) qui si dà per già visto.
const CHAMP_SEEN = () => { try { localStorage.setItem('bt_bt-fs-champ-2026', 'true'); } catch (e) {} };
// "Sempre" come lo salvava l'app di prima: senza forceAt.
const OLD_FORCE = { addDocs: { 'shared/bt-holidays': { force: 'natale', off: [] } } };

async function natale(b, now) {
  const { ctx, p, errs } = await open(b, { now, seed: OLD_FORCE, init: CHAMP_SEEN }); await login(p); await w(p, 600);
  const out = { home: await has(p, '[data-featured]'), card: await has(p, '[data-holiday-card="natale"]'), errs };
  await ctx.close();
  return out;
}

run({
  async 'notizie: con 999 caratteri non si pubblica, con 1000 sì'(b) {
    const TITLE = 'Notizia da mille caratteri';
    const { ctx, p, errs } = await open(b); await login(p); await openAdmin(p, 'NEWS');
    await p.fill('#adTitle', TITLE);
    await p.fill('#adText', 'a'.repeat(999)); await w(p, 100);
    const count = await inner(p, '#adTextCount');
    await tapText(p, 'PUBBLICA', { exact: true }); await w(p, 700);
    const refused = await alerts(p), stored = await newsNamed(p, TITLE);
    assert(/almeno 1000 caratteri/.test(refused), 'con 999 caratteri manca l\'errore: "' + refused + '"');
    await backHome(p);
    const homeShort = await text(p);
    await openAdmin(p, 'NEWS');
    await p.fill('#adTitle', TITLE);
    await p.fill('#adText', 'a'.repeat(1000)); await w(p, 100);
    await tapText(p, 'PUBBLICA', { exact: true }); await w(p, 700);
    const saved = await newsNamed(p, TITLE);
    const home = await text(p); await ctx.close();   // pubblicata: l'app torna in Home da sola
    assert(!stored && !homeShort.includes(TITLE), 'con 999 caratteri la notizia è stata pubblicata');
    assert(/999 \/ 1000/.test(count), 'contatore: ' + count);
    assert(saved && saved.published === true && saved.content.length === 1000, 'con 1000 caratteri la notizia non è salvata: ' + JSON.stringify(saved).slice(0, 200));
    assert(home.includes(TITLE), 'con 1000 caratteri la notizia non è in Home');
    assert(!errs.length, errs.join(' | '));
  },
  async 'notizie: la bozza corta si salva, ma dall\'elenco non si pubblica'(b) {
    const TITLE = 'Bozza ancora corta';
    const { ctx, p, errs } = await open(b); await login(p); await openAdmin(p, 'NEWS');
    await p.fill('#adTitle', TITLE);
    await p.fill('#adText', 'Due righe soltanto.');
    await tapSel(p, '[role="switch"][aria-label="Pubblicato"]'); await w(p, 200);
    await tapText(p, 'SALVA BOZZA', { exact: true }); await w(p, 700);
    const draft = await newsNamed(p, TITLE);
    await tapSel(p, `[role="switch"][aria-label="Pubblica ${TITLE}"]`); await w(p, 900);
    const after = await newsNamed(p, TITLE); await ctx.close();
    assert(draft && draft.published === false, 'la bozza corta non è salvata come bozza: ' + JSON.stringify(draft));
    assert(after && after.published === false, 'la bozza corta è stata pubblicata dall\'elenco: ' + JSON.stringify(after));
    assert(!errs.length, errs.join(' | '));
  },
  async 'notizie: un testo di prova lungo si pubblica (longBody)'(b) {
    const TITLE = 'Notizia lunga';
    const { ctx, p, errs } = await open(b); await login(p); await openAdmin(p, 'NEWS');
    await p.fill('#adTitle', TITLE); await p.fill('#adText', longBody('Primo paragrafo.'));
    await tapText(p, 'PUBBLICA', { exact: true }); await w(p, 700);
    const saved = await newsNamed(p, TITLE); await ctx.close();
    assert(saved && saved.published === true && saved.content.startsWith('Primo paragrafo.'), JSON.stringify(saved).slice(0, 200));
    assert(!errs.length, errs.join(' | '));
  },
  // 30/12 (Edoardo): "Rivedi" nella scheda pilota fa riguardare l'ultima gara (Replay dell'archivio, Premium).
  async 'scheda pilota: "Rivedi" apre il replay dell\'ultima gara (senza Premium, la finestra Premium)'(b) {
    const openCard = async pro => {
      const { ctx, p, errs } = await open(b, { now: '2026-11-25T12:00:00Z', seed: pro ? { pro: true } : undefined }); await login(p);
      await goTab(p, 'RACE'); await w(p, 400);
      await tapSel(p, '[data-race-tab="mondiale"]'); await w(p, 600);
      await p.evaluate(() => {
        const rows = [...document.querySelectorAll('[data-champ-row], [data-champ-podium] button, [data-champ-podium] [role="button"]')];
        const r = rows.find(e => e.innerText.toLowerCase().includes('hamilton'));
        const btn = r && (r.matches('button, [role="button"]') ? r : r.querySelector('button'));
        if (btn) btn.click();
      });
      await w(p, 1200);
      const card = await p.evaluate(() => !!document.querySelector('[data-driver-modal]'));
      await tapSel(p, '[data-dp-replay]'); await w(p, 900);
      const s = await p.evaluate(() => ({ card: !!document.querySelector('[data-driver-modal]'), sheet: !!document.querySelector('[data-premium-sheet]'), arch: !!document.querySelector('[data-archive], [data-race-replay], [data-map-replay], [data-map-loading]') }));
      await ctx.close();
      return { card, s, errs };
    };
    const free = await openCard(false), pro = await openCard(true);
    assert(free.card && !free.s.card && free.s.sheet && !free.s.arch, 'senza Premium: si chiude la scheda e si apre la finestra Premium: ' + JSON.stringify(free));
    assert(pro.card && !pro.s.card && pro.s.arch, 'con Premium: si apre il replay (archivio): ' + JSON.stringify(pro));
    assert(!free.errs.length && !pro.errs.length, free.errs.concat(pro.errs).join(' | '));
  },
  async 'Natale: dal 26 dicembre la carta non c\'è più, anche con un "Sempre" salvato prima'(b) {
    const before = await natale(b, '2026-12-20T10:00:00Z');
    const after = await natale(b, '2026-12-26T10:00:00Z');
    assert(before.card, 'il 20 dicembre manca la carta Natale');
    assert(after.home && !after.card, 'il 26 dicembre la carta Natale c\'è ancora: ' + JSON.stringify(after));
    assert(!before.errs.length && !after.errs.length, before.errs.concat(after.errs).join(' | '));
  },
  async 'Natale: l\'admin vede che "Sempre" è scaduto'(b) {
    const { ctx, p, errs } = await open(b, { now: '2026-12-26T10:00:00Z', seed: OLD_FORCE, init: CHAMP_SEEN }); await login(p); await w(p, 600);
    await openAdmin(p, 'TEMI'); await w(p, 300);
    const expired = await has(p, '[data-hol-expired="natale"]'); await ctx.close();
    assert(expired, 'in TEMI manca l\'avviso che "Sempre" su Natale è scaduto');
    assert(!errs.length, errs.join(' | '));
  },
});
