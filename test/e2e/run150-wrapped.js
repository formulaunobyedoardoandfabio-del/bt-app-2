// 6/12 (Edoardo, design "Sector 4: Wrapped"): il Wrapped vero, coi dati presi dentro l'app. Fine stagione (dopo l'ultima
// gara) e d'estate (nella pausa di agosto, solo con quello che c'era prima della pausa). Quello che si fa nell'app resta
// sul telefono (bt-wrapped): qui lo si mette già pieno, come dopo una stagione d'uso, più i trofei dell'account.
// Uso: node test/build-test.js && node test/e2e/run150-wrapped.js [filtro]
const { open, w, tapSel, login, assert, run } = require('./helpers');

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const daysOf = (y, m, d0, d1) => Object.fromEntries(range(d0, d1).map(d => [`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, 1]));
const heatWith = cells => { const h = new Array(168).fill(0); Object.entries(cells).forEach(([i, n]) => { h[+i] = n; }); return h; };

// Una stagione d'uso: novembre pieno (serie di 21 giorni), giri dell'ultima gara e una notte in Qatar, notizie, chat.
const SEASON = {
  v: 1, lastOpen: 0, ids: [],
  days: { ...daysOf(2026, 10, 3, 6), ...daysOf(2026, 11, 10, 30) },
  heat: { '2026-11': heatWith({ 158: 15, 135: 8, 40: 3 }) },            // domenica 14:00 = 6 × 24 + 14
  words: { '2026-10': 2200, '2026-11': 4100 }, reads: { '2026-10': 6, '2026-11': 9 }, longest: { '2026-11': 900 },
  cats: { '2026-11': { Analisi: 5, Mercato: 4 } },
  drvNews: { '2026-11': { LEC: 6, HAM: 3 } }, drvVisits: { '2026-11': { LEC: 4 } },
  chatN: { '2026-11': 120 }, chatGp: { '2026-11': { r22: 70, r23: 30 } }, chatWords: { '2026-11': { sorpasso: 12, leclerc: 9 } },
  laps: { 9001: { l: range(1, 40), r: 'r23', d: '2026-12-06', at: '14:05' }, 9002: { l: range(1, 20), r: 'r22', d: '2026-11-29', at: '03:10', n: 1 } },
  ads: { '2026-11': 4 },
};
// Estate: luglio prima della pausa (conta), agosto dopo la pausa (non conta nel Wrapped d'estate).
const SUMMER = {
  v: 1, lastOpen: 0, ids: [],
  days: { ...daysOf(2026, 7, 1, 20), ...daysOf(2026, 8, 1, 9) },
  heat: { '2026-07': heatWith({ 21: 14, 45: 9 }), '2026-08': heatWith({ 100: 30 }) },
  words: { '2026-07': 3000, '2026-08': 5000 }, reads: { '2026-07': 7, '2026-08': 10 }, longest: { '2026-07': 700 },
  cats: {}, drvNews: { '2026-07': { NOR: 5 } }, drvVisits: {}, chatN: {}, chatGp: {}, chatWords: {},
  laps: { 7001: { l: range(1, 35), r: 'r11', d: '2026-07-26', at: '15:02' } }, ads: {},
};
const TROPHIES = { superlicenza: Date.parse('2026-04-02T10:00:00Z'), casco: Date.parse('2026-05-10T10:00:00Z') };
const seedOf = store => ({ pro: true, addDocs: { 'users/a@b.it': { name: 'Tester', email: 'a@b.it', about: { birth: null, follow: 2, fan: 'vivo' }, app2: { trophies: TROPHIES } } } });
const init = store => new Function(`try { localStorage.setItem('bt_bt-fs-champ-2026', 'true'); if (!localStorage.getItem('bt_bt-wrapped')) localStorage.setItem('bt_bt-wrapped', ${JSON.stringify(JSON.stringify(store))}); } catch (e) {}`);

const waitSel = (p, sel, ms = 15000) => p.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
const screens = p => p.evaluate(() => [...document.querySelectorAll('[data-wrapped-screen]')].map(s => s.getAttribute('data-wrapped-screen')));
const big = (p, k) => p.evaluate(key => { const s = document.querySelector(`[data-wrapped-screen="${key}"]`); if (!s) return null; const b = s.querySelector('.big'); return b ? { n: b.getAttribute('data-n'), t: b.textContent, all: s.textContent } : { all: s.textContent }; }, k);
const at = p => p.evaluate(() => (document.querySelector('[data-wrapped-at]') || { getAttribute: () => null }).getAttribute('data-wrapped-at'));
const key = (p, k) => p.keyboard.press(k);

run({
  async 'fine stagione: in Home il Wrapped, storie coi dati veri, Approfondisci, riepilogo; chiuso non torna in Home ma resta nel Profilo'(b) {
    const { ctx, p, errs } = await open(b, { now: '2026-12-07T10:00:00Z', seed: seedOf(), init: init(SEASON) }); await login(p);
    const card = await waitSel(p, '[data-wrapped-card="st"]');
    await tapSel(p, '[data-wrapped-open]');
    const opened = await waitSel(p, '[data-wrapped="st"] [data-wrapped-screen="intro"]');
    const list = await screens(p);
    const laps = await big(p, 'laps'), night = await big(p, 'night'), words = await big(p, 'words'), drv = await big(p, 'driver');
    const mom = await big(p, 'moment'), streak = await big(p, 'streak'), ads = await big(p, 'ads'), chat = await big(p, 'chat'), tro = await big(p, 'trophies');
    const allText = await p.evaluate(() => document.querySelector('[data-wrapped]').textContent);
    await key(p, 'ArrowRight'); await w(p, 300);
    const second = await at(p);
    await key(p, 'ArrowUp'); await w(p, 500);
    const sheet = await p.evaluate(() => { const s = document.querySelector('[data-wrapped] .sheet'); return s && s.classList.contains('on') ? s.querySelector('.shb').textContent : null; });
    await key(p, 'Escape'); await w(p, 400);
    const sheetClosed = await p.evaluate(() => !document.querySelector('[data-wrapped] .sheet.on'));
    for (let i = 0; i < 20; i++) await key(p, 'ArrowRight');
    await w(p, 400);
    const last = await at(p);
    const tiles = await p.evaluate(() => [...document.querySelectorAll('[data-wrapped-summary] .tile')].map(t => t.textContent));
    await tapSel(p, '[data-wrapped-close]'); await w(p, 600);
    const closed = await p.evaluate(() => !document.querySelector('[data-wrapped]'));
    const cardGone = await p.evaluate(() => !document.querySelector('[data-wrapped-card]'));
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 800);
    const row = await waitSel(p, '[data-profile-row="Il tuo Wrapped 2026"]', 5000);
    if (row) await tapSel(p, '[data-profile-row="Il tuo Wrapped 2026"] button');
    const rows = await p.evaluate(() => [...document.querySelectorAll('[data-profile-row]')].map(x => x.getAttribute('data-profile-row')));
    const fromProfile = row && await waitSel(p, '[data-wrapped="st"]', 8000);
    if (fromProfile) { await tapSel(p, '[data-wrapped-close]'); await w(p, 600); }
    const backToProfile = await p.evaluate(() => !document.querySelector('[data-wrapped]') && !!document.querySelector('[data-profile-row]'));
    await ctx.close();
    assert(card, 'in Home la card del Wrapped di fine stagione');
    assert(opened, 'toccando GUARDA si apre il Wrapped');
    assert(['laps', 'night', 'words', 'driver', 'moment', 'streak', 'ads', 'chat', 'trophies', 'gp'].every(k => list.includes(k)) && list[0] === 'intro' && list[list.length - 1] === 'sum', 'schermate coi dati: ' + list.join(','));
    assert(!list.includes('preds') && !list.includes('elo'), 'senza pronostici chiusi né ELO quelle schermate non ci sono: ' + list.join(','));
    assert(laps && laps.n === '60', 'giri di gara contati: ' + JSON.stringify(laps));
    assert(night && night.n === '1' && /03:10/.test(night.all), 'una sessione di notte, alle 03:10: ' + JSON.stringify(night));
    assert(words && words.n === '6300' && /15 notizie/.test(words.all), 'parole lette 6300 in 15 notizie: ' + JSON.stringify(words));
    assert(drv && /LECLERC/i.test(drv.t) && /6 notizie/.test(drv.all) && /4 volte/.test(drv.all), 'pilota più seguito Leclerc: ' + JSON.stringify(drv));
    assert(mom && /14:00/.test(mom.t) && /domenica/i.test(mom.all), 'ora preferita domenica alle 14: ' + JSON.stringify(mom));
    assert(streak && streak.n === '21', 'serie di 21 giorni: ' + JSON.stringify(streak));
    assert(ads && ads.n === '4', 'video con premio: ' + JSON.stringify(ads));
    assert(chat && chat.n === '120', 'messaggi in chat: ' + JSON.stringify(chat));
    assert(tro && tro.n === '2', 'trofei vinti: ' + JSON.stringify(tro));
    assert(!/dati di esempio|Prova i casi/i.test(allText) && !/—/.test(allText), 'niente dati di esempio né lineette lunghe');
    assert(second === 'laps', 'freccia a destra: seconda schermata, ' + second);
    assert(sheet && /GP seguiti/.test(sheet), 'Approfondisci dei giri: ' + String(sheet).slice(0, 80));
    assert(sheetClosed, 'Esc chiude Approfondisci');
    assert(last === 'sum' && tiles.length >= 3, 'riepilogo con i riquadri: ' + last + ' ' + tiles.join(' | '));
    assert(closed && cardGone, 'chiuso il Wrapped, la card in Home non c\'è più');
    assert(row, 'nel Profilo la riga "Il tuo Wrapped 2026": ' + rows.join(', '));
    assert(fromProfile && backToProfile, 'dal Profilo si apre il Wrapped e, chiuso, si torna al Profilo');
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },

  async 'pausa estiva: Wrapped d\'estate solo con quello che c\'era prima della pausa; in piena stagione niente'(b) {
    const a = await open(b, { now: '2026-08-10T10:00:00Z', seed: seedOf(), init: init(SUMMER) }); await login(a.p);
    const card = await waitSel(a.p, '[data-wrapped-card="es"]');
    await tapSel(a.p, '[data-wrapped-open]');
    await waitSel(a.p, '[data-wrapped="es"] [data-wrapped-screen="intro"]');
    const intro = await a.p.evaluate(() => document.querySelector('[data-wrapped-screen="intro"]').textContent);
    const words = await big(a.p, 'words'), laps = await big(a.p, 'laps'), streak = await big(a.p, 'streak');
    const errsA = a.errs.slice();
    await a.ctx.close();
    const c = await open(b, { now: '2026-10-15T10:00:00Z', seed: seedOf(), init: init(SEASON) }); await login(c.p); await w(c.p, 1500);
    const none = await c.p.evaluate(() => !document.querySelector('[data-wrapped-card]'));
    await tapSel(c.p, '[aria-label="Profilo"]'); await w(c.p, 800);
    await waitSel(c.p, '[data-profile-row]', 5000);
    const noRow = await c.p.evaluate(() => ![...document.querySelectorAll('[data-profile-row]')].some(x => /Wrapped/.test(x.getAttribute('data-profile-row'))));
    await c.ctx.close();
    assert(card, 'nella pausa estiva la card del Wrapped d\'estate');
    assert(/estate/i.test(intro), 'intro d\'estate: ' + intro.slice(0, 60));
    assert(words && words.n === '3000', 'solo le parole di luglio (non quelle di agosto): ' + JSON.stringify(words));
    assert(laps && laps.n === '35', 'giri di luglio: ' + JSON.stringify(laps));
    assert(streak && streak.n === '20', 'serie di luglio, prima della pausa: ' + JSON.stringify(streak));
    assert(none && noRow, 'in piena stagione niente Wrapped');
    assert(!errsA.length, 'nessun errore: ' + errsA.join(' | '));
  },

  async 'si conta davvero: aperture e notizia letta finiscono nel registro del telefono'(b) {
    const { ctx, p, errs } = await open(b, { seed: { pro: true } }); await login(p); await w(p, 1200);
    const id = await p.evaluate(() => { const e = document.querySelector('[data-featured]'); return e ? e.getAttribute('data-featured') : null; });
    if (id) await tapSel(p, '[data-featured]');
    await w(p, 9000);
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    const st = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('bt_bt-wrapped')); } catch (e) { return null; } });
    await ctx.close();
    assert(id, 'c\'è una notizia da aprire');
    assert(st && st.v === 1 && st.days['2026-10-07'] >= 1, 'apertura del giorno contata: ' + JSON.stringify(st && st.days));
    assert(st.reads['2026-10'] === 1 && st.words['2026-10'] > 20 && st.ids.includes(String(id)), 'notizia letta con le parole contate: ' + JSON.stringify({ r: st.reads, w: st.words }));
    assert(!errs.length, 'nessun errore: ' + errs.join(' | '));
  },
});
