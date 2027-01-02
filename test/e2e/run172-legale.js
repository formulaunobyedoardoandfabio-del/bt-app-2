// 28/12 (controllo legale di Sector 4): segnalazione con il motivo (Digital Services Act, art. 16), avvisi della
// moderazione a chi ha scritto e a chi ha segnalato (art. 17), Termini nuovi da riaccettare (versione 2) e
// "Recedi dal contratto qui" nel Premium (art. 54-bis del Codice del consumo).
// Uso: node test/build-test.js && node test/e2e/run172-legale.js [filtro]
const { open, w, tapText, tapSel, goTab, login, openAdmin, assert, run } = require('./helpers');
const { authorId } = require('../../src/services/compat');

const T0 = Date.parse('2026-10-07T09:00:00Z');
const MARCO = { aid: authorId('marco@b.it'), name: 'Marco' }, ME = authorId('a@b.it');
const ROOM = { 'shared/bt-chat-generale': { __arr: [{ id: 'mm1', user: 'Marco', aid: MARCO.aid, txt: 'Messaggio da segnalare', t: T0 }] } };
const doc = (p, path) => p.evaluate(x => window.firebase.__fake.doc(x), path);
const has = (p, sel) => p.evaluate(s => !!document.querySelector(s), sel);
const inner = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, sel);
async function openRoom(p) { await goTab(p, 'RACE'); await tapSel(p, '[data-race-chat]'); await w(p, 500); await tapText(p, 'Chat Generale'); await w(p, 600); }
async function openReport(p) { await tapSel(p, '[aria-label="Opzioni messaggio di Marco"]'); await w(p, 300); await tapText(p, 'Segnala messaggio'); await w(p, 300); }

run({
  async 'segnalazione: si sceglie il motivo (anche Contenuto illegale) e si spiega; arriva al moderatore'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: ROOM } }); await login(p); await w(p, 600);
    await openRoom(p); await openReport(p);
    const sheet = await inner(p, '[data-report-sheet]');
    const off = await p.evaluate(() => document.querySelector('[data-report-send]').disabled);
    await tapSel(p, '[data-report-why="illegale"]'); await w(p, 150);
    const label = await inner(p, 'label[for="repNote"]');
    await p.fill('[data-report-note]', 'Sono i dati di una persona'); await w(p, 100);
    await tapSel(p, '[data-report-send]'); await w(p, 700);
    const gone = !(await has(p, '[data-report-sheet]'));
    const reps = await doc(p, 'shared/bt-chat-reports');
    await ctx.close();
    assert(/SEGNALA IL MESSAGGIO/.test(sheet) && /Contenuto illegale/.test(sheet) && /Messaggio da segnalare/.test(sheet), 'foglio della segnalazione: ' + sheet.slice(0, 200));
    assert(off, 'senza motivo non si invia');
    assert(/Perché è illegale/.test(label), 'per il contenuto illegale chiede perché: ' + label);
    assert(gone, 'dopo l\'invio il foglio si chiude');
    const r = reps && reps.__arr && reps.__arr[0];
    assert(r && r.why === 'illegale' && r.note === 'Sono i dati di una persona' && r.msgId === 'mm1' && r.byAid === ME, 'segnalazione salvata: ' + JSON.stringify(r));
    assert(!errs.length, errs.join(' | '));
  },
  async 'moderazione: il moderatore toglie il messaggio e l\'app avvisa chi l\'ha scritto e chi l\'ha segnalato'(b) {
    const REP = { 'shared/bt-chat-reports': { __arr: [{ id: 'r1', room: 'generale', msgId: 'mm1', txt: 'Messaggio da segnalare', author: 'Marco', aid: MARCO.aid, by: 'Giulia', byAid: authorId('giulia@b.it'), t: T0 + 1000, why: 'odio', note: 'offende' }] } };
    const { ctx, p, errs } = await open(b, { seed: { addDocs: { ...ROOM, ...REP } } }); await login(p); await w(p, 600);
    await openAdmin(p, 'CHAT'); await w(p, 600);
    const panel = await inner(p, '[data-admin-report-why]');
    await tapText(p, 'ELIMINA MESSAGGIO'); await w(p, 900);
    const notes = await doc(p, 'shared/bt-chat-notices');
    await ctx.close();
    assert(/Odio o discriminazione/.test(panel) && /offende/.test(panel), 'il moderatore vede motivo e spiegazione: ' + panel);
    const arr = (notes && notes.__arr) || [];
    assert(arr.some(n => n.aid === MARCO.aid && n.kind === 'removed' && n.why === 'odio'), 'avviso a chi ha scritto: ' + JSON.stringify(arr));
    assert(arr.some(n => n.aid === authorId('giulia@b.it') && n.kind === 'report-removed'), 'avviso a chi ha segnalato: ' + JSON.stringify(arr));
    assert(!errs.length, errs.join(' | '));
  },
  async 'avviso della moderazione: chi ha scritto lo vede dopo l\'accesso, una volta sola'(b) {
    const N = { 'shared/bt-chat-notices': { __arr: [{ id: 'n1', aid: ME, kind: 'removed', why: 'spam', txt: 'compra qui', t: T0 }] } };
    const { ctx, p, errs } = await open(b, { seed: { addDocs: N } }); await login(p); await w(p, 5200);
    const t = await inner(p, '[data-mod-notice]');
    await tapSel(p, '[data-mod-notice-ok]'); await w(p, 400);
    const gone = !(await has(p, '[data-mod-notice]'));
    const seen = await p.evaluate(() => localStorage.getItem('bt_bt-mod-notices-seen'));
    await p.reload(); await w(p, 6500);
    const again = await has(p, '[data-mod-notice]');
    await ctx.close();
    assert(/Abbiamo tolto un tuo messaggio/.test(t) && /Spam o pubblicità/.test(t) && /compra qui/.test(t) && /Team B&T/.test(t) && /bt\.formula1@gmail\.com/.test(t), 'avviso: ' + t);
    assert(gone && /n1/.test(seen || ''), 'HO CAPITO lo chiude e lo segna come visto: ' + seen);
    assert(!again, 'un avviso già visto non torna');
    assert(!errs.length, errs.join(' | '));
  },
  async 'Termini nuovi: chi aveva accettato i vecchi vede il biscotto "Termini aggiornati", non la pagina intera'(b) {
    const { ctx, p, errs } = await open(b, { seed: { freshInstall: true }, init: "try { localStorage.setItem('bt_bt-terms-accepted', JSON.stringify({ ts: 1 })); localStorage.setItem('bt_bt-cookies', JSON.stringify({ v: 'ess', at: 1 })); } catch (e) {}" });
    await w(p, 1500);
    const full = await p.evaluate(() => !!document.querySelector('[data-terms-body]'));
    const ban = await p.evaluate(() => { const e = document.querySelector('[data-terms-banner="open"]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    await tapSel(p, '[data-terms-banner-read]'); await w(p, 700);
    const t = await p.evaluate(() => { const e = document.querySelector('[data-terms-body]'); return e ? e.innerText : ''; });
    const hidden = await p.evaluate(() => !document.querySelector('[data-terms-banner]'));
    await tapSel(p, '[data-terms-accept]'); await w(p, 600);
    await tapSel(p, '[data-terms-banner-yes]'); await w(p, 1400);
    const pill = await p.evaluate(() => { const e = document.querySelector('[data-terms-banner="pill"], [data-terms-banner="leave"]'); return e ? e.innerText : ''; });
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('bt_bt-terms-accepted') || 'null'));
    await w(p, 4000);
    const gone = await p.evaluate(() => !document.querySelector('[data-terms-banner]'));
    await ctx.close();
    assert(!full, 'niente pagina intera dei Termini per chi li aveva già accettati');
    assert(/Termini aggiornati/.test(ban) && /Leggi/.test(ban) && /Accetta/.test(ban), 'biscotto: ' + ban);
    assert(hidden, 'mentre si leggono i Termini il biscotto non copre');
    assert(/Edoardo Barettini/.test(t) && /Recedi dal contratto qui/.test(t) && /66-bis/.test(t) && /14 anni/.test(t) && !/Foro di Milano/.test(t), 'Termini nuovi: ' + t.slice(0, 400));
    assert(!/Wikimedia Commons/.test(t), 'le foto di Wikimedia Commons non si usano più (dal 3/11)');
    assert(/6 € la prima stagione, poi a ogni rinnovo 1 € in meno, fino a 1 €/.test(t), 'prezzo della Stagione come nel Premium');
    assert(/Termini accettati/.test(pill), 'pillola: ' + pill);
    assert(saved && saved.v === 2, 'accettati nella versione nuova: ' + JSON.stringify(saved));
    assert(gone, 'poi il biscotto se ne va');
    assert(!errs.length, errs.join(' | '));
  },
  async 'Termini al primo avvio: pagina intera come prima (nessuna accettazione salvata)'(b) {
    const { ctx, p, errs } = await open(b, { seed: { freshInstall: true } });
    await w(p, 1200);
    const full = await p.evaluate(() => !!document.querySelector('[data-terms-body]'));
    const ban = await p.evaluate(() => !!document.querySelector('[data-terms-banner]'));
    await ctx.close();
    assert(full && !ban, 'pagina ' + full + ', biscotto ' + ban);
    assert(!errs.length, errs.join(' | '));
  },
  async 'Profilo: "Scarica i miei dati" dà un file JSON col profilo, senza password (GDPR art. 15 e 20)'(b) {
    const U = { 'users/a@b.it': { name: 'Tester', email: 'a@b.it', pw: 'vecchia', about: { birth: 1999, follow: 2, fan: 'vivo' }, app2: { lang: 'it' } } };
    const { ctx, p, errs } = await open(b, { seed: { addDocs: U } }); await login(p); await w(p, 900);
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 900);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), tapSel(p, '[data-export-data]')]);
    const fs = require('fs'), file = await dl.path();
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    await ctx.close();
    assert(dl.suggestedFilename() === 'sector4-miei-dati.json', dl.suggestedFilename());
    assert(data.account && data.account.email === 'a@b.it' && data.account.about && data.account.about.birth === 1999, 'profilo: ' + JSON.stringify(data.account).slice(0, 200));
    assert(!('pw' in data.account), 'niente password vecchie');
    assert(data.preferenze_sul_telefono && typeof data.preferenze_sul_telefono === 'object' && /bt\.formula1@gmail\.com/.test(data.nota), 'preferenze e nota');
    assert(!errs.length, errs.join(' | '));
  },
  async 'Premium: "Recedi dal contratto qui" → "Conferma recesso" → conferma con data e ora, e arriva all\'admin'(b) {
    const PREM = { 'users/a@b.it': { name: 'Tester', email: 'a@b.it', about: { birth: 1999, follow: 2, fan: 'vivo' }, isPremium: true, premiumSource: 'play',
      app2: { premium: { plan: 'season', receipt: { orderId: 'GPA.1111-2222-3333-44444', at: T0 - 86400000, plan: 'season', price: '6 €' } } } } };
    const { ctx, p, errs } = await open(b, { seed: { addDocs: PREM } }); await login(p); await w(p, 900);
    await tapSel(p, '[data-premium-chip="on"]'); await w(p, 600);
    const member = await p.evaluate(() => { const e = document.querySelector('[data-premium-sheet]'); return e ? e.getAttribute('data-premium-screen') : null; });
    await tapSel(p, '[data-premium-withdraw]'); await w(p, 400);
    const wd = await inner(p, '[data-premium-sheet]');
    await tapSel(p, '[data-withdraw-confirm]'); await w(p, 900);
    const rec = await inner(p, '[data-withdraw-receipt]');
    const fbs = await p.evaluate(() => Object.entries(window.firebase.__fake.docs()).filter(([k]) => k.startsWith('shared/bt-feedback-')).map(([, d]) => d));
    await tapSel(p, '[data-premium-close]'); await w(p, 400);
    await tapSel(p, '[data-premium-chip="on"]'); await w(p, 600);
    const after = await inner(p, '[data-premium-withdrawn]');
    await ctx.close();
    assert(member === 'member', 'schermata del Premium attivo: ' + member);
    assert(/Conferma recesso/.test(wd) && /14 giorni/.test(wd) && /GPA\.1111-2222-3333-44444/.test(wd), 'schermata del recesso: ' + wd.slice(0, 300));
    assert(/CONFERMA DI RECESSO/.test(rec) && /2026/.test(rec) && /GPA\.1111-2222-3333-44444/.test(rec), 'conferma con data e ora: ' + rec);
    const f = fbs.find(x => x.kind === 'recesso');
    assert(f && f.user === 'a@b.it' && f.orderId === 'GPA.1111-2222-3333-44444' && /Google Play/.test(f.msg), 'recesso all\'admin: ' + JSON.stringify(fbs));
    assert(/Recesso chiesto il/.test(after), 'riaprendo il Premium si vede il recesso già chiesto: ' + after);
    assert(!errs.length, errs.join(' | '));
  },
});
