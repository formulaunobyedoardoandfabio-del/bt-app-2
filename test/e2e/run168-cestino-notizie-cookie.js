// 27/12, designs "Sector 4: Cestino animato" e "Banner cookie che si trasforma":
// (a) eliminazione dell'account: conferma, la finestra finisce nel cestino, Annulla col conto alla rovescia; il server
//     (api/delete-account) e Firebase si toccano solo finiti i 5 secondi, mai dopo Annulla o uscendo durante il conto;
// (b) notizie: swipe a destra nasconde (con Annulla), restano nascoste dopo il ricarico, "Mostra le notizie nascoste";
//     lo swipe su una notizia non cambia scheda;
// (c) banner dei cookie al primo avvio: Accetta / No grazie salvati con la data, con No grazie le copertine di YouTube
//     si caricano solo al tocco e gli annunci chiedono npa; "Cambia la scelta sui cookie" lo riapre; IT ed EN;
// (d) "Rimuovi animazioni": si arriva subito alla fine.
// Uso: node test/build-test.js && node test/e2e/run168-cestino-notizie-cookie.js [filtro]
const fs = require('fs');
const { open, w, text, tapText, tapSel, assert, run } = require('./helpers');

const SHOTS = '/tmp/pge/designs-gen/shots';
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (e) {}
const shot = (p, name) => p.screenshot({ path: `${SHOTS}/${name}.png` }).catch(() => {});
const doc = (p, path) => p.evaluate(x => window.firebase.__fake.doc(x), path);
const authState = p => p.evaluate(() => window.firebase.__fake.authState());
const stage = p => p.evaluate(() => { const s = document.querySelector('[data-del-stage]'); return s ? s.getAttribute('data-del-stage') : null; });
const countdown = p => p.evaluate(() => { const s = document.querySelector('[data-del-countdown]'); return s ? s.innerText.replace(/\s+/g, ' ').trim() : ''; });

// Server dell'eliminazione finto: conta le chiamate e non risponde (allora l'app cancella da sé su Firebase finto).
function delServer() {
  const st = { calls: 0 };
  st.routes = { 'https://bt-app-2.vercel.app/api/delete-account': r => { st.calls++; r.abort(); } };
  return st;
}
async function register(p, { email = 'fabio@b.it', pw = 'abcdef12' } = {}) {
  await tapText(p, 'REGISTRATI', { exact: true }); await w(p, 300);
  await p.fill('#regName', 'Fabio'); await p.fill('#authEmail', email); await p.fill('#authPw', pw); await p.fill('#regPw2', pw);
  await tapSel(p, '[data-fan-option="vivo"]'); await w(p, 150);
  await p.fill('#regBirth', '15/06/2000');
  await tapText(p, 'CREA ACCOUNT', { exact: true }); await w(p, 1500); await require('./helpers').skipTour(p);
}
async function toDelete(p, pw = 'abcdef12') {
  await tapSel(p, '[aria-label="Profilo"]'); await w(p, 400);
  await tapText(p, 'Elimina account'); await w(p, 300);
  await p.fill('#delPw', pw);
  await tapText(p, 'ELIMINA DEFINITIVAMENTE');
}
const waitCountdown = p => p.waitForSelector('[data-del-countdown]', { timeout: 6000 });
const capacitor = () => {
  const listeners = {};
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { addListener: (ev, cb) => { (listeners[ev] = listeners[ev] || []).push(cb); return Promise.resolve({ remove: () => {} }); } } } };
  window.__back = () => { (listeners.backButton || []).forEach(cb => cb({ canGoBack: false })); };
};

// Notizie finte (come run56) e swipe col mouse sulla riga.
const art = (id, date) => ({ id, title: 'Notizia ' + id, summary: 'Riassunto ' + id, category: 'GARA', author: 'Team B&T', image: '', published: true, date, content: 'Testo ' + id });
const NEWS = { 'shared/bt-news': { __arr: [art('uno', '2026-10-07T11:00:00'), art('due', '2026-10-06T11:00:00'), art('tre', '2026-10-05T11:00:00'), art('quattro', '2026-10-04T11:00:00')] } };
async function swipe(p, id, dx, ms = 240) {
  const box = await p.evaluate(k => { const e = document.querySelector(`[data-news-item="${k}"]`); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
  await w(p, 150);
  await p.mouse.move(box.x, box.y); await p.mouse.down();
  for (let i = 1; i <= 8; i++) { await p.mouse.move(box.x + dx * i / 8, box.y); await p.waitForTimeout(ms / 8); }
  await p.mouse.up();
}
const listed = p => p.evaluate(() => [...document.querySelectorAll('[data-news-item]')].map(e => e.getAttribute('data-news-item')));
const activeTab = p => p.evaluate(() => { const b = document.querySelector('[data-nav-tab][aria-current="page"]'); return b ? b.getAttribute('data-nav-tab') : null; });
const binPhase = p => p.evaluate(() => { const e = document.querySelector('[data-news-bin]'); return e ? e.getAttribute('data-news-bin') : null; });
const storedHidden = p => p.evaluate(() => JSON.parse(localStorage.getItem('bt_bt-news-hidden') || 'null'));

// Primo avvio senza scelta sui cookie (helpers la mette di serie); en: app in inglese. Highlights di YouTube in cache.
// Playwright manda il testo della funzione, senza le variabili di fuori: per questo due funzioni scritte per intero.
const firstRunIt = () => { try { if (String(window.name || '').startsWith('BTKEEP:')) return; localStorage.removeItem('bt_bt-cookies'); localStorage.setItem('bt_bt-yt-highlights', JSON.stringify({ at: 1, items: [{ id: 'yt-abcdefghijk', title: 'Gara · GP di prova', link: 'https://www.youtube.com/watch?v=abcdefghijk', thumb: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg' }] })); } catch (e) {} };
const firstRunEn = () => { try { if (String(window.name || '').startsWith('BTKEEP:')) return; localStorage.removeItem('bt_bt-cookies'); localStorage.setItem('bt-lang-pref', 'en'); } catch (e) {} };
const firstRun = en => (en ? firstRunEn : firstRunIt);
const banner = p => p.evaluate(() => { const e = document.querySelector('[data-cookie-banner]'); return e ? e.getAttribute('data-cookie-banner') : null; });
const storedCookies = p => p.evaluate(() => JSON.parse(localStorage.getItem('bt_bt-cookies') || 'null'));
const overlaps = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const rect = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, sel);
async function openTerms(p) {
  await tapSel(p, '[aria-label="Profilo"]'); await w(p, 500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Termini e Condizioni/.test(x.innerText)); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } }); await w(p, 600);
  await p.evaluate(() => { const e = document.querySelector('[data-cookie-change]') || document.querySelector('[data-privacy-cookies]'); if (e) e.scrollIntoView({ block: 'center' }); }); await w(p, 300);
}

run({
  async '(c) cookie: banner al primo avvio, sopra i campi di accesso senza coprirli; No grazie salvato; copertine di YouTube solo al tocco'(b) {
    const st = { yt: 0 };
    const { ctx, p, errs } = await open(b, { init: firstRun(false), width: 360, height: 740, routes: { 'https://i.ytimg.com/**': r => { st.yt++; r.abort(); } } });
    await p.waitForSelector('[data-cookie-banner="open"]', { timeout: 6000 });
    await p.evaluate(() => { const b = document.querySelector('[data-login-mail-open]'); if (b) b.click(); }); await w(p, 700);
    const t0 = await text(p), bRect = await rect(p, '[data-cookie-banner] [role="dialog"]'), fields = [await rect(p, '#authEmail'), await rect(p, '#authPw')];
    await tapSel(p, '[data-cookie-no]'); await w(p, 500);
    const pill = { st: await banner(p), t: await text(p), kept: await storedCookies(p) };
    await w(p, 3000);
    const gone = await banner(p);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /ENTRA COME OSPITE/.test(x.innerText)); if (b) b.click(); }); await w(p, 1500); await require('./helpers').skipTour(p);
    await p.evaluate(() => { const e = document.querySelector('[data-yt-highlights]'); if (e) e.scrollIntoView({ block: 'center' }); }); await w(p, 600);
    const off = await p.evaluate(() => ({ covers: (document.querySelector('[data-yt-covers]') || {}).getAttribute && document.querySelector('[data-yt-covers]').getAttribute('data-yt-covers'), note: !!document.querySelector('[data-yt-consent]'), bg: [...document.querySelectorAll('[data-highlight] span')].some(s => /ytimg/.test(s.getAttribute('style') || '')) }));
    const ytBefore = st.yt;
    await tapSel(p, '[data-yt-load]'); await w(p, 600);
    const on = await p.evaluate(() => ({ covers: document.querySelector('[data-yt-covers]').getAttribute('data-yt-covers'), bg: [...document.querySelectorAll('[data-highlight] span')].some(s => /ytimg/.test(s.getAttribute('style') || '')) }));
    await ctx.close();
    assert(/Usiamo i cookie/.test(t0) && /No grazie/.test(t0) && /Accetta/.test(t0) && !/cosa usi di più/.test(t0), 'testo del banner: ' + t0.slice(0, 300));
    assert(bRect && fields.every(f => f && !overlaps(bRect, f)), 'il banner copre i campi di accesso: ' + JSON.stringify({ bRect, fields }));
    assert(pill.st === 'pill' && /Solo necessari/.test(pill.t), 'dopo No grazie la pillola "Solo necessari": ' + pill.st);
    assert(pill.kept && pill.kept.v === 'ess' && Number.isFinite(pill.kept.at) && pill.kept.at > 1, 'scelta e data sul telefono: ' + JSON.stringify(pill.kept));
    assert(gone === null, 'la pillola deve andare via: ' + gone);
    assert(off.covers === 'off' && off.note && !off.bg && ytBefore === 0, 'con No grazie niente copertine da YouTube: ' + JSON.stringify(off) + ' richieste ' + ytBefore);
    assert(on.covers === 'on' && on.bg, 'Carica le copertine: ' + JSON.stringify(on));
    assert(!errs.length, errs.join(' | '));
  },

  async '(c) cookie in inglese: Accept (morsi, pillola), salvato; "Change your cookie choice" nei Termini lo riapre'(b) {
    const { ctx, p, errs } = await open(b, { init: firstRun(true), width: 360, height: 740 });
    await p.waitForSelector('[data-cookie-banner="open"]', { timeout: 6000 });
    const t0 = await text(p);
    await tapSel(p, '[data-cookie-yes]'); await w(p, 330);
    await shot(p, 'cookie-meta');
    const mid = await p.evaluate(() => document.querySelectorAll('.ck-bite.on').length);
    await w(p, 1100);
    const pill = { st: await banner(p), t: await text(p), kept: await storedCookies(p) };
    await shot(p, 'cookie-fine');
    await w(p, 2600);
    await p.fill('#authEmail', 'a@b.it'); await p.fill('#authPw', 'x'); await tapSel(p, '[data-login-submit]');   // accesso in inglese (come run164)
    await w(p, 1500); await require('./helpers').skipTour(p);
    await openTerms(p);
    const t1 = await text(p);
    await tapSel(p, '[data-cookie-change]'); await w(p, 700);
    const again = await banner(p);
    await tapSel(p, '[data-cookie-no]'); await w(p, 500);
    const t2 = await text(p), kept2 = await storedCookies(p); await ctx.close();
    assert(/We use cookies/.test(t0) && /No thanks/.test(t0) && /Accept/.test(t0), 'banner in inglese: ' + t0.slice(0, 300));
    assert(mid >= 1, 'a metà: i morsi al biscotto: ' + mid);
    assert(pill.st === 'pill' && /All cookies/.test(pill.t) && pill.kept && pill.kept.v === 'all', 'Accept salvato con la pillola: ' + JSON.stringify(pill.kept));
    assert(/Your choice: Accept, since/.test(t1) && /no analytics/.test(t1), 'Privacy e Cookie con la scelta: ' + (t1.match(/Your choice[^\n]*/) || [''])[0]);
    assert(again === 'open', 'Change your cookie choice riapre il banner: ' + again);
    assert(kept2 && kept2.v === 'ess' && /Your choice: No thanks, since/.test(t2), 'la nuova scelta: ' + JSON.stringify(kept2));
    assert(!errs.length, errs.join(' | '));
  },

  async '(d) cookie con "Rimuovi animazioni": Accetta porta subito alla pillola'(b) {
    const { ctx, p, errs } = await open(b, { init: firstRun(false), reducedMotion: 'reduce' });
    await p.waitForSelector('[data-cookie-banner="open"]', { timeout: 6000 });
    await tapSel(p, '[data-cookie-yes]'); await w(p, 150);
    const st = await banner(p), bites = await p.evaluate(() => document.querySelectorAll('.ck-bite.on').length), kept = await storedCookies(p); await ctx.close();
    assert(st === 'pill' && bites === 0 && kept && kept.v === 'all', 'subito la pillola: ' + st + ' morsi ' + bites);
    assert(!errs.length, errs.join(' | '));
  },

  async '(b) notizie: swipe a destra nasconde col cestino, la scheda non cambia, Annulla la riporta'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: NEWS }, width: 360, height: 740 }); await require('./helpers').login(p);
    await swipe(p, 'due', -200); await w(p, 160);
    const mid = { fx: await p.evaluate(() => { const f = document.querySelector('[data-news-row="due"] [data-swipe-fx]'); return f ? f.getAttribute('data-swipe-fx') : null; }), bin: await binPhase(p) };
    await shot(p, 'notizie-meta');
    await w(p, 1300);
    const end = { bin: await binPhase(p), list: await listed(p), tab: await activeTab(p), t: await text(p), kept: await storedHidden(p) };
    await shot(p, 'notizie-fine');
    await tapSel(p, '[data-news-undo]'); await w(p, 800);
    const back = { list: await listed(p), kept: await storedHidden(p), bin: await binPhase(p) }; await ctx.close();
    assert(mid.fx === 'crumple' && mid.bin === 'crumple', 'a metà: la notizia si accartoccia e sale il cestino: ' + JSON.stringify(mid));
    assert(end.bin === 'undo' && /Notizia nascosta/.test(end.t) && !end.list.includes('due'), 'nascosta con "Notizia nascosta · Annulla": ' + JSON.stringify(end.bin) + ' ' + end.list);
    assert(end.tab === 'home', 'lo swipe sulla notizia ha cambiato scheda: ' + end.tab);
    assert(Array.isArray(end.kept) && end.kept.includes('due'), 'nascosta anche sul telefono (bt-news-hidden): ' + JSON.stringify(end.kept));
    assert(back.list.includes('due') && Array.isArray(back.kept) && !back.kept.includes('due') && back.bin === null, 'Annulla la rimette: ' + JSON.stringify(back));
    assert(!errs.length, errs.join(' | '));
  },

  async '(b) notizie: restano nascoste dopo il ricarico, "Mostra le notizie nascoste" le rimette tutte'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: NEWS } }); await require('./helpers').login(p);
    await swipe(p, 'tre', -200); await w(p, 1500);
    await swipe(p, 'quattro', -220); await w(p, 1800);
    await p.reload(); await w(p, 2500);
    const after = { list: await listed(p), t: await text(p) };
    await tapSel(p, '[data-news-unhide-all]'); await w(p, 600);
    const back = { list: await listed(p), kept: await storedHidden(p) }; await ctx.close();
    assert(after.list.length && !after.list.includes('tre') && !after.list.includes('quattro'), 'dopo il ricarico sono tornate: ' + after.list);
    assert(/Mostra le notizie nascoste \(2\)/.test(after.t), 'manca "Mostra le notizie nascoste (2)"');
    assert(back.list.includes('tre') && back.list.includes('quattro') && Array.isArray(back.kept) && !back.kept.length, 'non le rimette tutte: ' + JSON.stringify(back));
    assert(!errs.length, errs.join(' | '));
  },

  async '(d) notizie con "Rimuovi animazioni": nascosta subito, subito "Annulla"'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: NEWS }, reducedMotion: 'reduce' }); await require('./helpers').login(p);
    await swipe(p, 'due', -200); await w(p, 250);
    const st = { bin: await binPhase(p), list: await listed(p), ball: await p.evaluate(() => document.querySelectorAll('[data-news-bin] svg[width="64"]').length) };
    await tapSel(p, '[data-news-undo]'); await w(p, 250);
    const back = await listed(p); await ctx.close();
    assert(st.bin === 'undo' && !st.list.includes('due') && st.ball === 0, 'fine subito: ' + JSON.stringify(st));
    assert(back.includes('due'), 'Annulla subito: ' + back);
    assert(!errs.length, errs.join(' | '));
  },

  async '(a) eliminazione: password sbagliata = errore subito; giusta = cestino e conto; Annulla la riporta e non si cancella niente'(b) {
    const S = delServer();
    const { ctx, p, errs } = await open(b, { routes: S.routes, width: 360, height: 740 });
    await register(p);
    await toDelete(p, 'sbagliata'); await w(p, 900);
    const wrong = { st: await stage(p), t: await text(p) };
    await p.fill('#delPw', 'abcdef12');
    await tapText(p, 'ELIMINA DEFINITIVAMENTE'); await w(p, 420);
    const mid = await stage(p); await shot(p, 'cestino-meta');
    await waitCountdown(p); await w(p, 450);
    const cd1 = await countdown(p); await shot(p, 'cestino-fine');
    await w(p, 1300);
    const cd2 = await countdown(p), callsIn = S.calls, userIn = await doc(p, 'users/fabio@b.it');
    await tapSel(p, '[data-del-undo]'); await w(p, 1400);
    const back = { st: await stage(p), t: await text(p), pw: await p.inputValue('#delPw').catch(() => 'no') };
    await w(p, 5500);
    const user = await doc(p, 'users/fabio@b.it'), auth = await authState(p); await ctx.close();
    assert(wrong.st === 'idle' && /password|Password/.test(wrong.t) && !/verrà eliminato/.test(wrong.t), 'password sbagliata: ' + JSON.stringify(wrong.st));
    assert(['crumple', 'ball'].includes(mid), 'a metà animazione la finestra si accartoccia: ' + mid);
    assert(/L'account verrà eliminato tra [45] s/.test(cd1) && /Tocca Annulla/.test(cd1), 'conto alla rovescia: ' + cd1);
    const secs = s => +((/tra (\d) s/.exec(s) || [])[1] || 9);   // col telefono (o il PC) sotto sforzo i secondi tardano: basta che scenda
    assert(secs(cd2) < secs(cd1), 'il conto scende: ' + cd1 + ' poi ' + cd2);
    assert(callsIn === 0 && userIn, 'durante il conto non si deve cancellare niente: ' + callsIn);
    assert(back.st === 'idle' && /Eliminare l'account\?/.test(back.t) && back.pw === '', 'Annulla riporta la finestra (password da riscrivere): ' + JSON.stringify(back.st) + ' ' + back.pw);
    assert(S.calls === 0 && user && auth.users['fabio@b.it'], 'dopo Annulla non si deve cancellare niente: ' + S.calls);
    assert(!errs.length, errs.join(' | '));
  },

  async '(a) eliminazione: finiti i 5 secondi di Annulla si cancella, una volta sola'(b) {
    const S = delServer();
    const { ctx, p, errs } = await open(b, { routes: S.routes });
    await register(p);
    await toDelete(p);
    await waitCountdown(p); await w(p, 3800);
    const callsLate = S.calls, userLate = await doc(p, 'users/fabio@b.it');
    await require('./helpers').waitDeleteWindow(p, 2500);
    const t = await text(p), user = await doc(p, 'users/fabio@b.it'), auth = await authState(p); await ctx.close();
    assert(callsLate === 0 && userLate, 'a 4 secondi su 5 non si deve ancora cancellare: ' + callsLate);
    assert(S.calls === 1, 'il server dell\'eliminazione chiamato una volta: ' + S.calls);
    assert(user === undefined && !auth.users['fabio@b.it'], 'account ancora presente');
    assert(/ENTRA COME OSPITE/.test(t), 'dopo l\'eliminazione si torna all\'accesso');
    assert(!errs.length, errs.join(' | '));
  },

  async '(a) eliminazione: app in secondo piano o Indietro durante il conto = niente cancellato, la volta dopo da capo'(b) {
    const S = delServer();
    const { ctx, p, errs } = await open(b, { routes: S.routes, capacitor });
    await register(p);
    await toDelete(p);
    await waitCountdown(p); await w(p, 800);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await w(p, 300);
    const afterHide = await stage(p);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await w(p, 5600);
    const calls1 = S.calls, user1 = await doc(p, 'users/fabio@b.it');
    await tapText(p, 'Elimina account'); await w(p, 300);
    const fresh = { st: await stage(p), pw: await p.inputValue('#delPw') };
    await p.fill('#delPw', 'abcdef12'); await tapText(p, 'ELIMINA DEFINITIVAMENTE');
    await waitCountdown(p); await w(p, 600);
    await p.evaluate(() => window.__back()); await w(p, 300);
    const afterBack = await stage(p);
    await w(p, 5600);
    const user = await doc(p, 'users/fabio@b.it'), auth = await authState(p); await ctx.close();
    assert(afterHide === null, 'in secondo piano la finestra si chiude: ' + afterHide);
    assert(calls1 === 0 && user1, 'in secondo piano non si deve cancellare: ' + calls1);
    assert(fresh.st === 'idle' && fresh.pw === '', 'la volta dopo si riparte da capo: ' + JSON.stringify(fresh));
    assert(afterBack === null, 'Indietro durante il conto chiude: ' + afterBack);
    assert(S.calls === 0 && user && auth.users['fabio@b.it'], 'dopo Indietro non si deve cancellare: ' + S.calls);
    assert(!errs.length, errs.join(' | '));
  },

  async '(d) eliminazione con "Rimuovi animazioni": subito Annulla e conto, Annulla riporta subito la finestra'(b) {
    const S = delServer();
    const { ctx, p, errs } = await open(b, { routes: S.routes, reducedMotion: 'reduce' });
    await register(p);
    await toDelete(p); await w(p, 700);
    const st = await stage(p), cd = await countdown(p), ball = await p.evaluate(() => document.querySelectorAll('[data-del-stage] svg[width="120"]').length);
    await tapSel(p, '[data-del-undo]'); await w(p, 250);
    const back = await stage(p); await ctx.close();
    assert(st === 'gone' && /tra 5 s/.test(cd) && ball === 0, 'fine subito: ' + st + ' ' + cd + ' pallina ' + ball);
    assert(back === 'idle' && S.calls === 0, 'Annulla subito: ' + back);
    assert(!errs.length, errs.join(' | '));
  },
});
