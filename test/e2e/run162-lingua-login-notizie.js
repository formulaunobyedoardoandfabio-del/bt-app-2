// 20/12 (Edoardo: "traduci inizialmente in auto per le Notizie e per la schermata Login SignUp"): la lingua dell'app si sceglie
// dal telefono (automatica) o col tasto IT/EN del Login; Login/Registrazione e pagina dell'articolo parlano inglese, le Notizie
// si leggono tradotte (traduzione fatta dal server, shared/bt-news-en); l'italiano resta com'era; l'admin vede l'originale.
// Uso: node test/build-test.js && node test/e2e/run162-lingua-login-notizie.js [filtro]
const { open, w, tapSel, tapText, login, openAdmin, assert, run } = require('./helpers');
const NI = require('../../src/logic/news-i18n');

const EN_PREF = () => { try { localStorage.setItem('bt-lang-pref', 'en'); } catch (e) {} };
// Nessuna scelta salvata: vale la lingua del telefono (languages)
// (testo, non funzione: Playwright non porta con sé le variabili di fuori)
const AUTO = langs => `try { localStorage.removeItem('bt-lang-pref'); Object.defineProperty(navigator, 'languages', { get: () => ${JSON.stringify(langs)} }); Object.defineProperty(navigator, 'language', { get: () => ${JSON.stringify(langs[0])} }); } catch (e) {}`;
const body = p => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const attr = (p, sel, a) => p.evaluate(([s, n]) => { const e = document.querySelector(s); return e ? e.getAttribute(n) : null; }, [sel, a]);
const pref = p => p.evaluate(() => localStorage.getItem('bt-lang-pref'));
// La notizia più nuova sta nel riquadro grande (data-featured), le altre nell'elenco (data-news-item)
const NEWS_ANY = '[data-featured], [data-news-item]';
const NEWS = id => `[data-featured="${id}"], [data-news-item="${id}"]`;
const waitNews = async p => { for (let k = 0; k < 14 && !(await p.$(NEWS_ANY)); k++) { if (await p.$('[data-tour-skip]')) await tapSel(p, '[data-tour-skip]'); await w(p, 400); } };
const htmlLang = p => p.evaluate(() => document.documentElement.lang);

const ART = (id, title, summary, content, date) => ({ id, title, summary, category: 'GARA', author: 'Team B&T', image: '', content, published: true, date });
const A1 = ART('t1', 'Norris vince il GP di Baku', 'Una gara piena di colpi di scena.', "Lando Norris ha vinto il Gran Premio dell'Azerbaigian davanti a Leclerc e Verstappen.\n\nLa gara è stata decisa negli ultimi giri dopo una safety car.", '2026-10-06T10:00:00');
const A2 = ART('t2', 'Leclerc in pole a Monza', 'Prima fila tutta Ferrari.', 'Charles Leclerc ha conquistato la pole position a Monza davanti al compagno di squadra.\n\nIl tempo migliore è arrivato nell\'ultimo tentativo del Q3.', '2026-10-05T10:00:00');
const EN1 = { h: NI.hashOf(A1), title: 'Norris wins the Baku GP', excerpt: 'A race full of twists.', body: 'Lando Norris won the Azerbaijan Grand Prix ahead of Leclerc and Verstappen.\n\nThe race was decided in the final laps after a safety car.' };
const NEWS_DOCS = { 'shared/bt-news': { __arr: [A1, A2] } };
const seedEn = (items = { t1: EN1 }) => ({ addDocs: { ...NEWS_DOCS, 'shared/bt-news-en': { items, at: 1 } } });

// Dal Login in inglese: Continue with email → i campi, poi l'accesso (il tasto si chiama LOG IN)
async function loginEn(p, email = 'a@b.it', pw = 'x') {
  await p.fill('#authEmail', email); await p.fill('#authPw', pw);
  await tapSel(p, '[data-login-submit]'); await w(p, 1500);
}

run({
  async 'telefono in inglese: il Login è in inglese, senza italiano; html lang = en'(b) {
    const { ctx, p, errs } = await open(b, { init: EN_PREF });
    const t = await body(p), lang = await htmlLang(p);
    await ctx.close();
    assert(/You're one tap from the track/.test(t), 'titolo: ' + t.slice(0, 300));
    assert(/Welcome back to .*Log in to save news, FantaF1 and predictions\./.test(t), 'sottotitolo: ' + t.slice(0, 400));
    assert(/Continue with email/.test(t) && /ENTER AS GUEST/.test(t) && /Browse first:/.test(t), 'tasti: ' + t.slice(0, 500));
    assert(/By continuing you accept our Terms and Privacy Policy\./.test(t), 'note legali: ' + t);
    assert(!/Sei a un tocco|Bentornato|Continua con email|ENTRA COME OSPITE|Continuando accetti/.test(t), 'italiano rimasto: ' + t);
    assert(lang === 'en', 'html lang: ' + lang);
    assert(!errs.length, errs.join(' | '));
  },

  async 'telefono italiano (di serie nelle prove): il Login è quello di sempre'(b) {
    const { ctx, p, errs } = await open(b, {});
    const t = await body(p), lang = await htmlLang(p), sw = await p.evaluate(() => [...document.querySelectorAll('[data-lang-set]')].filter(x => x.offsetParent).map(x => x.getAttribute('data-lang-set') + ':' + x.getAttribute('aria-pressed')));
    await ctx.close();
    assert(/Sei a un tocco dalla pista/.test(t) && /Bentornato su .*Accedi per salvare notizie, Fanta e pronostici\./.test(t) && /ENTRA COME OSPITE/.test(t), 'italiano: ' + t.slice(0, 400));
    assert(!/You're one tap|Continue with/.test(t), 'inglese in più: ' + t);
    assert(lang === 'it', 'html lang: ' + lang);
    assert(sw.join() === 'it:true,en:false', 'tasto IT/EN: ' + sw);
    assert(!errs.length, errs.join(' | '));
  },

  async 'tasto IT/EN: cambia subito la lingua del Login, resta sul telefono e non perde quello che hai scritto'(b) {
    const { ctx, p, errs } = await open(b, { init: EN_PREF });
    await tapSel(p, '[data-login-mail-open]'); await w(p, 400);
    await p.fill('#authEmail', 'mario@esempio.it');
    await tapSel(p, '[data-lang-set="it"]'); await w(p, 300);
    const it = await body(p), prefIt = await pref(p), langIt = await htmlLang(p), kept = await p.inputValue('#authEmail');
    const labels = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(x => x.textContent.trim()));
    await tapSel(p, '[data-lang-set="en"]'); await w(p, 300);
    const en = await body(p), prefEn = await pref(p), langEn = await htmlLang(p), labelsEn = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(x => x.textContent.trim()));
    await ctx.close();
    assert(/Altri modi per entrare/.test(it) && /Password dimenticata\?/.test(it) && labels.join() === 'ACCEDI,REGISTRATI', 'italiano: ' + it.slice(0, 300) + ' | ' + labels);
    assert(prefIt === 'it' && langIt === 'it', 'salvato it: ' + prefIt + ' ' + langIt);
    assert(kept === 'mario@esempio.it', 'l\'email scritta resta: ' + kept);
    assert(/Other ways to log in/.test(en) && /Forgot your password\?/.test(en) && labelsEn.join() === 'LOG IN,SIGN UP', 'inglese: ' + en.slice(0, 300) + ' | ' + labelsEn);
    assert(prefEn === 'en' && langEn === 'en', 'salvato en: ' + prefEn + ' ' + langEn);
    assert(!errs.length, errs.join(' | '));
  },

  async 'automatica: telefono in inglese → inglese, telefono con l\'italiano → italiano; senza scelta salvata'(b) {
    const a = await open(b, { init: AUTO(['en-US']) });
    const ta = await body(a.p), pa = await pref(a.p); await a.ctx.close();
    const c = await open(b, { init: AUTO(['de-DE', 'it-IT']) });
    const tc = await body(c.p), pc = await pref(c.p); await c.ctx.close();
    assert(/You're one tap from the track/.test(ta) && pa === null, 'en-US: ' + ta.slice(0, 200) + ' | pref ' + pa);
    assert(/Sei a un tocco dalla pista/.test(tc) && pc === null, 'de + it: ' + tc.slice(0, 200) + ' | pref ' + pc);
    assert(!a.errs.length && !c.errs.length, a.errs.concat(c.errs).join(' | '));
  },

  async 'registrazione in inglese: etichette, "Su di te", manettino, calendario, forza e conferma della password'(b) {
    const { ctx, p, errs } = await open(b, { init: EN_PREF });
    await tapSel(p, '[data-login-mail-open]'); await w(p, 400);
    await tapText(p, 'SIGN UP', { exact: true }); await w(p, 500);
    const t = await body(p);
    assert(/Create an account to save your team, chats and helmet and find them on any phone\./.test(t), 'introduzione: ' + t.slice(0, 500));
    for (const s of ['Name', 'Email', 'Password', 'Confirm password', 'About you', 'Date of birth', '· needed to confirm you\'re at least 14', 'How many years have you followed F1?', 'YEARS', 'What kind of fan are you?', 'I live and breathe F1!', 'If it goes Vroom, it\'s cool', 'Total rookie', 'A new sport to follow', 'CREATE ACCOUNT']) assert(t.includes(s), 'manca "' + s + '": ' + t.slice(0, 900));
    assert(!/Conferma password|Su di te|Data di nascita|Vivo e respiro|CREA ACCOUNT/.test(t), 'italiano rimasto: ' + t);
    const ph = await p.evaluate(() => ({ name: document.querySelector('#regName').placeholder, mail: document.querySelector('#authEmail').placeholder, pw: document.querySelector('#authPw').placeholder, pw2: document.querySelector('#regPw2').placeholder, birth: document.querySelector('#regBirth').placeholder, odo: document.querySelector('[data-follow-label]').textContent }));
    assert(ph.name === 'What they call you in the garage' && ph.mail === 'name@example.com' && ph.pw === 'At least 8 characters, letters and numbers' && ph.pw2 === 'The password again' && ph.birth === 'DD/MM/YYYY', 'segnaposto: ' + JSON.stringify(ph));
    assert(/^\d+ years?$/.test(ph.odo), 'anni da tifoso: ' + ph.odo);
    // forza della password
    await p.fill('#authPw', 'abc');
    const weak = await p.evaluate(() => document.querySelector('[data-pw-strength]').textContent.replace(/\s+/g, ' '));
    await p.fill('#authPw', 'abcdefgh1');
    const good = await p.evaluate(() => document.querySelector('[data-pw-strength]').textContent.replace(/\s+/g, ' '));
    await p.fill('#authPw', 'Abcdefgh1234!');
    const strong = await p.evaluate(() => document.querySelector('[data-pw-strength]').textContent.replace(/\s+/g, ' '));
    // 27/12: 4 barre e 5 parole (Too short, Weak, Fair, Good, Strong) con la regola a destra
    assert(/Too short/.test(weak) && /8\+ characters, letters and numbers/.test(weak) && /Fair/.test(good) && /Strong/.test(strong), 'forza: ' + [weak, good, strong].join(' | '));
    // occhio e conferma diversa
    const eye = await p.evaluate(() => { const e = document.querySelector('[data-pw-eye]'); return { label: e.getAttribute('aria-label'), text: e.textContent.trim() }; });
    assert(eye.label === 'Show the password' && eye.text === 'SHOW', 'occhio: ' + JSON.stringify(eye));
    await p.fill('#regPw2', 'diversa-lunga-davvero'); await w(p, 300);
    const kerb = await p.evaluate(() => { const e = document.querySelector('.kerb-err'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; });
    assert(kerb === "Track Limits Exceeded: passwords don't match", 'conferma diversa: ' + kerb);
    // data di nascita: errore e calendario
    await p.fill('#regBirth', '31/02/2000'); await w(p, 200);
    const e1 = await p.evaluate(() => (document.querySelector('[data-birth-err]') || {}).textContent);
    await p.fill('#regBirth', '01/01/1800'); await w(p, 200);
    const e2 = await p.evaluate(() => (document.querySelector('[data-birth-err]') || {}).textContent);
    await p.fill('#regBirth', ''); await tapSel(p, '[data-birth-cal]'); await w(p, 300);
    const cal = await p.evaluate(() => ({ month: document.querySelector('[data-birth-month]').textContent, day: document.querySelector('[data-birth-day="15"]').getAttribute('aria-label'), wd: [...document.querySelectorAll('[data-birth-panel] [aria-hidden=true]')].map(x => x.textContent).join(''), prev: document.querySelector('[data-birth-panel] button').getAttribute('aria-label'), toggle: document.querySelector('[data-birth-cal]').getAttribute('aria-label') }));
    await ctx.close();
    assert(e1 === 'Invalid date' && /^The year goes from \d{4} to \d{4}$/.test(e2), 'errori della data: ' + e1 + ' | ' + e2);
    assert(cal.month === 'January' && /^15 January \d{4}$/.test(cal.day) && cal.wd === 'MTWTFSS' && cal.prev === 'Previous month' && cal.toggle === 'Close the calendar', 'calendario: ' + JSON.stringify(cal));
    assert(!errs.length, errs.join(' | '));
  },

  async 'accesso in inglese: errori e conferme dell\'account in inglese; accesso riuscito con il messaggio in inglese'(b) {
    const { ctx, p, errs } = await open(b, { init: EN_PREF });
    await tapSel(p, '[data-login-mail-open]'); await w(p, 400);
    await tapText(p, 'Forgot your password?'); await w(p, 400);
    const empty = await p.evaluate(() => (document.querySelector('.err') || {}).textContent);
    await p.fill('#authEmail', 'a@b.it');
    await tapText(p, 'Forgot your password?'); await w(p, 700);
    const sent = await p.evaluate(() => (document.querySelector('.info') || {}).textContent);
    await p.fill('#authEmail', 'nessuno@esempio.it'); await p.fill('#authPw', 'sbagliata1');
    await tapSel(p, '[data-login-submit]'); await w(p, 1500);
    const wrong = await p.evaluate(() => (document.querySelector('.err') || {}).textContent);
    await p.fill('#authEmail', 'a@b.it'); await p.fill('#authPw', 'x');
    await tapSel(p, '[data-login-submit]'); await w(p, 1500);
    const toast = await body(p);
    await ctx.close();
    assert(empty === 'Enter your email', 'email vuota: ' + empty);
    assert(/We sent you an email to choose a new password\. Check your spam folder too\./.test(sent), 'reset: ' + sent);
    assert(wrong && /^[A-Z]/.test(wrong) && !/Password errata|Account non trovato|Errore di connessione|Compila|Inserisci/.test(wrong), 'errore in inglese: ' + wrong);
    assert(/Logged in/.test(toast) || /For you|Home|NEWS/i.test(toast), 'dentro l\'app: ' + toast.slice(0, 200));
    assert(!errs.length, errs.join(' | '));
  },

  async 'il motivo sopra il Login (ospite che salva un articolo) è in inglese; in italiano resta com\'era'(b) {
    for (const [init, re, label] of [[EN_PREF, /You need an account to save articles to your favorites\./, 'en'], [undefined, /Per salvare gli articoli tra i preferiti serve un account\./, 'it']]) {
      const { ctx, p, errs } = await open(b, { init, seed: seedEn() });
      await tapSel(p, '[data-login-guest]'); await w(p, 1200);
      await waitNews(p);
      await tapSel(p, NEWS('t1')); await w(p, 700);
      await tapSel(p, '[aria-label="Save to favorites"], [aria-label="Salva tra i preferiti"]'); await w(p, 800);
      const t = await body(p);
      await ctx.close();
      assert(re.test(t), label + ': motivo non trovato: ' + t.slice(0, 400));
      assert(!errs.length, label + ' ' + errs.join(' | '));
    }
  },

  async 'Notizie in inglese: titolo, riassunto, testo e tempo tradotti nell\'elenco e nella pagina dell\'articolo; chi non è tradotto resta italiano'(b) {
    const { ctx, p, errs } = await open(b, { init: EN_PREF, seed: seedEn() });
    await tapSel(p, '[data-login-mail-open]'); await w(p, 300);
    await loginEn(p);
    await waitNews(p);
    const list = await p.evaluate(() => [...document.querySelectorAll('[data-featured], [data-news-item]')].map(e => ({ id: e.getAttribute('data-featured') || e.getAttribute('data-news-item'), text: e.textContent.replace(/\s+/g, ' ') })));
    const l1 = list.find(x => x.id === 't1'), l2 = list.find(x => x.id === 't2');
    assert(l1 && /Norris wins the Baku GP/.test(l1.text) && /A race full of twists\./.test(l1.text) && !/Norris vince/.test(l1.text), 'elenco tradotto: ' + (l1 && l1.text));
    assert(/\b(Yesterday|\d+ days ago|\d+ h ago|\d+ \w{3} \d{4})\b/.test(l1.text) && !/ fa\b|Ieri/.test(l1.text), 'tempo in inglese: ' + l1.text);
    assert(l2 && /Leclerc in pole a Monza/.test(l2.text), 'senza traduzione resta italiano: ' + (l2 && l2.text));
    await tapSel(p, NEWS('t1')); await w(p, 800);
    const t = await body(p);
    assert(/ARTICLE/.test(t) && /Norris wins the Baku GP/.test(t) && /Lando Norris won the Azerbaijan Grand Prix ahead of Leclerc and Verstappen\./.test(t) && /The race was decided in the final laps/.test(t), 'articolo: ' + t.slice(0, 700));
    assert(/RACE/.test(t) && /Did you like it\?/.test(t) && /SHARE/.test(t) && /Share it or download it as an image\./.test(t), 'pagina articolo in inglese: ' + t.slice(0, 900));
    assert(!/Ti è piaciuto|CONDIVIDI|ARTICOLO|Lando Norris ha vinto/.test(t), 'italiano rimasto nell\'articolo: ' + t);
    const aria = await p.evaluate(() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')));
    assert(aria.includes('Share article') && aria.includes('Save to favorites') && aria.some(x => /^ERS: how much of the article you've read$/.test(x)), 'etichette: ' + aria.join(' | '));
    await ctx.close();
    assert(!errs.length, errs.join(' | '));
  },

  async 'Notizie: traduzione vecchia (testo italiano cambiato) → si legge l\'italiano; con la lingua italiana nessuna traduzione, nemmeno se c\'è'(b) {
    const stale = { t1: { ...EN1, h: '00000000' } };
    const a = await open(b, { init: EN_PREF, seed: seedEn(stale) });
    await tapSel(a.p, '[data-login-mail-open]'); await w(a.p, 300); await loginEn(a.p);
    await waitNews(a.p);
    const ta = await a.p.evaluate(sel => (document.querySelector(sel) || { textContent: '' }).textContent, NEWS('t1'));
    await a.ctx.close();
    assert(/Norris vince il GP di Baku/.test(ta) && !/Norris wins/.test(ta), 'testo cambiato: ' + ta);
    const c = await open(b, { seed: seedEn() }); await login(c.p); await w(c.p, 600);
    await waitNews(c.p);
    const tc = await c.p.evaluate(sel => (document.querySelector(sel) || { textContent: '' }).textContent, NEWS('t1'));
    await c.ctx.close();
    assert(/Norris vince il GP di Baku/.test(tc) && !/Norris wins/.test(tc), 'italiano: ' + tc);
    assert(!a.errs.length && !c.errs.length, a.errs.concat(c.errs).join(' | '));
  },

  async 'Notizie: chi ha l\'accesso e vede notizie non tradotte le fa tradurre al server (col gettone, senza testo); l\'ospite no'(b) {
    // il server finto risponde "fatto 1" e mette la traduzione nel documento, come farebbe api/news-translate.js
    const calls = [];
    const routes = { 'https://bt-app-2.vercel.app/api/news-translate': async r => {
      const req = r.request(); calls.push({ auth: req.headers().authorization, body: req.postData() });
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, done: 0, pending: 1 }) });
    } };
    const g = await open(b, { init: EN_PREF, seed: { addDocs: NEWS_DOCS }, routes });
    await tapSel(g.p, '[data-login-guest]'); await w(g.p, 4000);
    await g.ctx.close();
    assert(calls.length === 0, 'l\'ospite non chiede traduzioni: ' + calls.length);
    const u = await open(b, { init: EN_PREF, seed: { addDocs: NEWS_DOCS }, routes });
    await tapSel(u.p, '[data-login-mail-open]'); await w(u.p, 300); await loginEn(u.p); await w(u.p, 4500);
    await u.ctx.close();
    assert(calls.length >= 1 && /^Bearer .{10,}/.test(calls[0].auth || ''), 'chiamata col gettone: ' + JSON.stringify(calls[0]));
    assert(calls.every(c => !/Norris|Leclerc|Baku/.test(c.body || '')), 'nessun testo dal telefono: ' + JSON.stringify(calls));
    assert(calls.length <= 1, 'con "fatto 0" si ferma subito, niente richieste a ripetizione: ' + calls.length);
    assert(!g.errs.length && !u.errs.length, g.errs.concat(u.errs).join(' | '));
  },

  async 'admin con l\'app in inglese: nel Pannello le notizie restano in italiano (si modifica l\'originale)'(b) {
    const { ctx, p, errs } = await open(b, { init: EN_PREF, seed: { ...seedEn(), admin: true } });
    await tapSel(p, '[data-login-mail-open]'); await w(p, 300); await loginEn(p);
    await openAdmin(p, 'NEWS'); await w(p, 600);
    const t = await body(p);
    await ctx.close();
    assert(/ARTICOLI \(2\)/.test(t) && /Norris vince il GP di Baku/.test(t) && !/Norris wins the Baku GP/.test(t), 'pannello: ' + t.slice(0, 600));
    assert(!errs.length, errs.join(' | '));
  },
});
