// Lingua dell'app (20/12): scelta automatica dal telefono, tasto IT/EN, testi inglesi del Login/Registrazione e della
// pagina dell'articolo, data delle notizie in inglese. Controlla anche che ogni testo tradotto nell'app abbia la sua
// versione inglese e che l'inglese non perda i segnaposto. Uso: node test/unit/lang.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../../src/logic/lang');
const EN = require('../../src/logic/i18n-en');
const Compat = require('../../src/services/compat');
const ACC = require('../../src/services/account');
let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const mem = (init = {}) => { const m = { ...init }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, dump: () => m }; };

t('automatica: basta una lingua italiana nell\'elenco; altre lingue → inglese; senza elenco → italiano', () => {
  assert.strictEqual(L.resolve('auto', ['it-IT']), 'it');
  assert.strictEqual(L.resolve('auto', ['en-US', 'it']), 'it', 'inglese e italiano: italiano');
  assert.strictEqual(L.resolve('auto', ['en-GB']), 'en');
  assert.strictEqual(L.resolve('auto', ['es', 'fr-FR']), 'en');
  assert.strictEqual(L.resolve('auto', ['IT_it']), 'it', 'maiuscole e trattino basso');
  assert.strictEqual(L.resolve('auto', []), 'it');
  assert.strictEqual(L.resolve('auto', undefined), 'it');
  assert.strictEqual(L.resolve('auto', ['', null]), 'it');
  assert.strictEqual(L.resolve('en', ['it-IT']), 'en', 'la scelta vale più del telefono');
  assert.strictEqual(L.resolve('it', ['en-US']), 'it');
  assert.strictEqual(L.resolve('xx', ['en-US']), 'en', 'scelta sconosciuta: come automatica');
});

t('scelta salvata: it/en restano sul telefono, auto la toglie; una scelta rovinata vale auto', () => {
  const st = mem();
  const a = L.createLang({ storage: st, tags: () => ['en-US'] });
  assert.strictEqual(a.get(), 'en'); assert.strictEqual(a.pref(), 'auto');
  assert.strictEqual(a.set('it'), 'it'); assert.strictEqual(st.dump()[L.KEY], 'it');
  const b = L.createLang({ storage: st, tags: () => ['en-US'] });
  assert.strictEqual(b.get(), 'it', 'al prossimo avvio: la scelta');
  assert.strictEqual(b.set('auto'), 'en'); assert.ok(!(L.KEY in st.dump()), 'auto cancella la scelta');
  assert.strictEqual(b.set('fr'), 'en', 'scelta non valida: non cambia nulla');
  assert.strictEqual(L.createLang({ storage: mem({ [L.KEY]: 'zz' }), tags: () => ['en'] }).pref(), 'auto');
  assert.strictEqual(L.createLang({ storage: null, tags: () => ['en'] }).get(), 'en', 'senza memoria funziona lo stesso');
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  const c = L.createLang({ storage: bad, tags: () => ['it'] });
  assert.strictEqual(c.set('en'), 'en', 'memoria che rifiuta: vale finché l\'app è aperta');
});

t('chi ascolta riceve la lingua nuova solo se è cambiata; subscribe ritorna il modo di smettere', () => {
  const l = L.createLang({ storage: mem(), tags: () => ['it'] }), got = [];
  const off = l.subscribe(x => got.push(x));
  l.set('it'); l.set('en'); l.set('en'); l.set('it');
  assert.deepStrictEqual(got, ['en', 'it']);
  off(); l.set('en');
  assert.deepStrictEqual(got, ['en', 'it'], 'dopo off non arriva più niente');
  l.subscribe(() => { throw new Error('rotto'); }); l.subscribe(x => got.push('ok' + x));
  l.set('it');
  assert.strictEqual(got[got.length - 1], 'okit', 'un ascoltatore rotto non ferma gli altri');
});

t('27/12 la lingua segue l\'account: adopt prende quella salvata; una scelta appena fatta nel Login vince una volta sola', () => {
  const l = L.createLang({ storage: mem(), tags: () => ['it'] }), prefs = [];
  l.subscribePref(() => prefs.push(l.pref()));
  l.adopt('en');
  assert.strictEqual(l.get(), 'en', 'account in inglese su un telefono italiano');
  l.set('it', { pick: true }); l.adopt('en');
  assert.strictEqual(l.get(), 'it', 'scelto ora nel Login: resta');
  l.adopt('en');
  assert.strictEqual(l.get(), 'en', 'la volta dopo comanda di nuovo l\'account');
  l.adopt('boh');
  assert.deepStrictEqual([l.pref(), l.get()], ['auto', 'it'], 'valore strano: lingua del telefono');
  l.set('it');
  assert.deepStrictEqual(prefs, ['en', 'it', 'en', 'auto', 'it'], 'chi salva la scelta sente anche auto → it');
});

t('tl: italiano com\'è, inglese dal dizionario; chiave senza inglese → italiano; segnaposto riempiti', () => {
  const l = L.createLang({ storage: mem(), tags: () => ['it'] });
  assert.strictEqual(l.t('login.title', 'Sei a un tocco dalla pista'), 'Sei a un tocco dalla pista');
  assert.strictEqual(l.t('x.y', 'Ciao {n}', { n: 'Edo' }), 'Ciao Edo');
  l.set('en');
  assert.strictEqual(l.t('login.title', 'Sei a un tocco dalla pista'), "You're one tap from the track");
  assert.strictEqual(l.t('login.continueWith', 'Continua con {p}', { p: 'Google' }), 'Continue with Google');
  assert.strictEqual(l.t('non.esiste', 'Solo italiano {n}', { n: 3 }), 'Solo italiano 3', 'chiave mancante: l\'italiano');
  assert.strictEqual(l.t('login.continueWith', 'Continua con {p}'), 'Continue with {p}', 'segnaposto senza valore: resta com\'è');
  assert.strictEqual(l.ti('login.title', 'Sei a un tocco dalla pista'), 'Sei a un tocco dalla pista', 'ti: sempre italiano');
  assert.strictEqual(L.fill('{a}{a}-{b}', { a: 1 }), '11-{b}');
});

t('motivo sopra il Login, categoria, mesi e giorni nella lingua di adesso', () => {
  const l = L.createLang({ storage: mem(), tags: () => ['it'] });
  const reason = 'Per votare nei sondaggi serve un account.', mesi = ['Gennaio'], sett = ['L'];
  assert.strictEqual(l.tx(reason), reason); assert.strictEqual(l.cat('GARA'), 'GARA'); assert.strictEqual(l.months(mesi), mesi); assert.strictEqual(l.week(sett), sett);
  l.set('en');
  assert.strictEqual(l.tx(reason), 'You need an account to vote in polls.');
  assert.strictEqual(l.tx('Un motivo mai visto'), 'Un motivo mai visto');
  assert.strictEqual(l.cat('GARA'), 'RACE'); assert.strictEqual(l.cat('analisi'), 'ANALYSIS'); assert.strictEqual(l.cat('NEWS'), 'NEWS'); assert.strictEqual(l.cat(undefined), undefined);
  assert.strictEqual(l.months(mesi)[2], 'March'); assert.strictEqual(l.week(sett).length, 7);
});

t('ogni testo tradotto nell\'app (tl, X, Lang.tx) ha il suo inglese e lo stesso numero di segnaposto', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../src/App.jsx'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');   // senza le righe di commento
  const used = new Map();
  for (const m of src.matchAll(/\b(?:tl|X)\("([A-Za-z0-9._-]+)", ("(?:[^"\\]|\\.)*"|`[^`]*`)/g)) used.set(m[1], m[2]);
  assert.ok(used.size >= 85, 'trovati pochi testi tradotti: ' + used.size);
  const missing = [...used.keys()].filter(k => EN.STR[k] == null);
  assert.deepStrictEqual(missing, [], 'senza inglese: ' + missing.join(', '));
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [k, it] of used) {
    const itText = JSON.parse(it.startsWith('"') ? it : '""') ;
    if (it.startsWith('"')) assert.strictEqual(holes(EN.STR[k]), holes(itText), 'segnaposto diversi in ' + k);
  }
  // chiavi composte nel codice: fan.<id>, acc.<codice>, pw.<livello>
  ['vivo', 'vroom', 'matricola', 'nuovo'].forEach(id => assert.ok(EN.STR['fan.' + id], 'fan.' + id));
  ['pw.weak', 'pw.good', 'pw.strong'].forEach(k => assert.ok(EN.STR[k], k));
  Object.keys(ACC.MESSAGES).forEach(code => assert.ok(EN.STR['acc.' + code], 'messaggio dell\'account senza inglese: ' + code));
  Object.keys(EN.STR).filter(k => k.startsWith('acc.')).forEach(k => assert.ok(ACC.MESSAGES[k.slice(4)], 'testo inglese di un messaggio che non esiste più: ' + k));
});

t('i motivi dei needLogin nell\'app sono tutti tradotti', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../src/App.jsx'), 'utf8');
  const reasons = new Set([...src.matchAll(/needLogin\("([^"]+)"\)/g)].map(m => m[1]));
  const save = /const SAVE_NEEDS_ACCOUNT = "([^"]+)"/.exec(src);
  assert.ok(save); reasons.add(save[1]);
  assert.ok(reasons.size >= 18, 'trovati pochi motivi: ' + reasons.size);
  const missing = [...reasons].filter(r => EN.TEXT[r] == null);
  assert.deepStrictEqual(missing, [], 'motivi senza inglese: ' + missing.join(' | '));
});

t('niente "—" né emoji nei testi inglesi (come nell\'app italiana)', () => {
  const all = [...Object.values(EN.STR), ...Object.values(EN.TEXT), ...Object.values(EN.CATS), ...EN.MONTHS, ...EN.WEEK].join('\n');
  assert.ok(!/—/.test(all), 'trattino lungo');
  assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(all), 'emoji');
  assert.strictEqual(EN.MONTHS.length, 12); assert.strictEqual(EN.WEEK.length, 7);
});

t('data delle notizie in inglese: Now, min ago, h ago, Yesterday, days ago, poi la data; l\'italiano non cambia', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const ago = ms => new Date(now - ms).toISOString();
  assert.strictEqual(Compat.relTime(ago(20e3), now, 'en'), 'Now');
  assert.strictEqual(Compat.relTime(ago(5 * 60e3), now, 'en'), '5 min ago');
  assert.strictEqual(Compat.relTime(ago(3 * 3600e3), now, 'en'), '3 h ago');
  assert.strictEqual(Compat.relTime(ago(30 * 3600e3), now, 'en'), 'Yesterday');
  assert.strictEqual(Compat.relTime(ago(4 * 86400e3), now, 'en'), '4 days ago');
  assert.strictEqual(Compat.relTime('2026-09-26T10:00:00', now, 'en'), '26 Sep 2026');
  assert.strictEqual(Compat.relTime('boh', now, 'en'), '');
  assert.strictEqual(Compat.relTime(ago(5 * 60e3), now), '5 min fa');
  assert.strictEqual(Compat.relTime(ago(30 * 3600e3), now, 'it'), 'Ieri');
  assert.strictEqual(Compat.relTime('2026-09-26T10:00:00', now), '26 set 2026');
  assert.strictEqual(Compat.fmtDate('2026-09-26'), '26 set 2026'); assert.strictEqual(Compat.fmtDate('2026-09-26', 'en'), '26 Sep 2026');
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e.message).split('\n')[0].slice(0, 400)); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
