// Task 8: chat vera e moderazione come nell'app di oggi (stanze su Firebase, segnalazioni, sospensioni, blocchi,
// non letti, eliminazione dei messaggi con l'account).
// Uso: node test/build-test.js && node test/e2e/run32-chat.js [filtro]
const { open, w, text, tapText, tapSel, goTab, login, openAdmin, assert, run } = require('./helpers');
const { authorId } = require('../../src/services/compat');

const doc = (p, path) => p.evaluate(x => window.firebase.__fake.doc(x), path);
const toast = p => p.evaluate(() => { const t = document.querySelector('.toast'); return t ? t.innerText : ''; });
async function openChats(p) { await goTab(p, 'RACE'); await tapSel(p, '[data-race-chat]'); await w(p, 500); }
async function openRoom(p, name = 'Chat Generale') { await openChats(p); await tapText(p, name); await w(p, 600); }
async function say(p, msg) { await p.fill('input[placeholder="Scrivi un messaggio…"]', msg); await w(p, 100); await tapSel(p, '[aria-label="Invia"]'); await w(p, 600); }
const T0 = Date.parse('2026-10-07T09:00:00Z');
const MARCO = { aid: authorId('marco@b.it'), name: 'Marco' };
const ROOM = { 'shared/bt-chat-generale': { __arr: [
  { id: 'mm1', user: 'Marco', aid: MARCO.aid, txt: 'Messaggio da segnalare', t: T0 },
  { id: 'gg1', user: 'Giulia', aid: authorId('giulia@b.it'), txt: 'Ciao da Giulia', t: T0 + 1000 },
] } };

run({
  async 'il messaggio resta dopo aver ricaricato'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    await openRoom(p); await say(p, 'Ciao dalla prova');
    const stored = await doc(p, 'shared/bt-chat-generale');
    await p.reload(); await w(p, 1000);
    await openRoom(p);
    const t = await text(p); await ctx.close();
    const m = stored && stored.__arr && stored.__arr[0];
    assert(m && m.txt === 'Ciao dalla prova' && m.user === 'Tester' && m.aid === authorId('a@b.it') && typeof m.t === 'number', 'messaggio salvato: ' + JSON.stringify(m));
    assert(/Ciao dalla prova/.test(t), 'dopo aver ricaricato il messaggio non c\'è più');
    assert(!/Ragazzi pronti per il weekend/.test(t), 'ci sono ancora i messaggi d\'esempio della 2.0');
    assert(!errs.length, errs.join(' | '));
  },

  async 'blocco: i messaggi di quell\'utente spariscono anche dopo aver ricaricato'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: ROOM } }); await login(p);
    await openRoom(p);
    await tapSel(p, '[aria-label="Opzioni messaggio di Marco"]'); await w(p, 300);
    await tapText(p, 'Blocca Marco'); await w(p, 400);
    const t1 = await text(p);
    await p.reload(); await w(p, 1000);
    await openRoom(p);
    const t2 = await text(p);
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await tapSel(p, '[aria-label="Profilo"]').catch(async () => { await goTab(p, 'HOME'); await tapSel(p, '[aria-label="Profilo"]'); }); await w(p, 400);
    const prof = await text(p); await ctx.close();
    assert(!/Messaggio da segnalare/.test(t1) && /Ciao da Giulia/.test(t1), 'dopo il blocco: ' + t1.slice(0, 300));
    assert(!/Messaggio da segnalare/.test(t2) && /Ciao da Giulia/.test(t2), 'dopo aver ricaricato il messaggio bloccato è tornato');
    assert(/UTENTI BLOCCATI/.test(prof) && /Marco/.test(prof), 'nel profilo manca l\'utente bloccato');
    assert(!errs.length, errs.join(' | '));
  },

  async 'segnalazione: arriva nel Pannello Admin con stanza e autore; SOSPENDI impedisce di scrivere'(b) {
    const seed = {
      addDocs: { ...ROOM, 'users/marco@b.it': { name: 'Marco', nick: 'Marco', email: 'marco@b.it', about: { birth: null, follow: 1, fan: 'vivo' } } },
      users: { 'a@b.it': { pw: 'x', uid: 'uid-a' }, 'marco@b.it': { pw: 'abcdef12', uid: 'uid-m' } },
    };
    const { ctx, p, errs } = await open(b, { seed }); await login(p);
    await openRoom(p);
    await tapSel(p, '[aria-label="Opzioni messaggio di Marco"]'); await w(p, 300);
    await tapText(p, 'Segnala'); await w(p, 300);
    await tapSel(p, '[data-report-why="offesa"]'); await tapSel(p, '[data-report-send]'); await w(p, 600);   // 28/12: si sceglie il motivo
    const msg = await toast(p);
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await goTab(p, 'HOME').catch(() => {});
    await openAdmin(p, 'CHAT'); await w(p, 800);
    const admin = await text(p);
    await tapText(p, 'SOSPENDI Marco'); await w(p, 600);
    const banned = await doc(p, 'shared/bt-chat-banned');
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await tapText(p, 'Esci', { exact: true }); await w(p, 500);
    await login(p, { email: 'marco@b.it', pw: 'abcdef12' });
    await openRoom(p); await say(p, 'Provo a scrivere');
    const blockedMsg = await toast(p);
    const room = await doc(p, 'shared/bt-chat-generale'); await ctx.close();
    assert(/Segnalazione inviata/.test(msg), 'avviso della segnalazione: ' + msg);
    assert(/SEGNALAZIONI \(1\)/.test(admin) && /Chat Generale · scritto da Marco/.test(admin) && /Messaggio da segnalare/.test(admin), 'nel Pannello Admin: ' + admin.slice(0, 400));
    assert(banned && banned.__arr.length === 1 && banned.__arr[0].aid === MARCO.aid && banned.__arr[0].name === 'Marco', 'bt-chat-banned: ' + JSON.stringify(banned));
    assert(/Non puoi più scrivere in chat: il tuo account è stato sospeso/.test(blockedMsg), 'l\'utente sospeso scrive ancora: ' + blockedMsg);
    assert(!room.__arr.some(m => m.txt === 'Provo a scrivere'), 'il messaggio dell\'utente sospeso è stato salvato');
    assert(!errs.length, errs.join(' | '));
  },

  async 'non letti: il numero vero dopo un messaggio nuovo'(b) {
    const { ctx, p, errs } = await open(b, { seed: { addDocs: ROOM } }); await login(p);
    await openChats(p);
    const first = await p.evaluate(() => [...document.querySelectorAll('[data-chat-unread]')].map(e => e.getAttribute('data-chat-unread') + ':' + e.innerText));
    await tapText(p, 'Chat Generale'); await w(p, 600);
    await tapSel(p, '[aria-label="Indietro"]'); await w(p, 400);
    await p.evaluate(t => { const d = window.firebase.__fake.doc('shared/bt-chat-generale'); d.__arr.push({ id: 'nuovo', user: 'Giulia', aid: 'u_giulia', txt: 'Messaggio nuovo', t }); window.firebase.__fake.setDoc('shared/bt-chat-generale', d); }, Date.parse('2026-10-07T09:59:00Z'));
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await openChats(p); await w(p, 400);
    const after = await p.evaluate(() => [...document.querySelectorAll('[data-chat-unread]')].map(e => e.getAttribute('data-chat-unread') + ':' + e.innerText));
    await ctx.close();
    assert(first.join() === 'generale:2', 'non letti all\'inizio (2 messaggi della Generale): ' + JSON.stringify(first));
    assert(after.join() === 'generale:1', 'non letti dopo un messaggio nuovo: ' + JSON.stringify(after));
    assert(!errs.length, errs.join(' | '));
  },

  async 'stanza vuota: "Nessun messaggio: scrivi tu il primo!"'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    await openRoom(p, 'Paddock Talk');
    const t = await text(p); await ctx.close();
    assert(/Nessun messaggio: scrivi tu il primo!/.test(t), 'stanza vuota senza il messaggio');
    assert(!errs.length, errs.join(' | '));
  },

  async 'Live Gara con una gara LIVE: la fascia "LIVE: <gara>"'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    await openAdmin(p, 'GARA LIVE');
    await p.selectOption('select[aria-label="Stato GP di Singapore"]', 'LIVE'); await w(p, 600);
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await openRoom(p, 'Live Gara');
    const t = await text(p); await ctx.close();
    assert(/LIVE: GP di Singapore/.test(t), 'nella stanza Live Gara manca la fascia della gara in diretta');
    assert(!errs.length, errs.join(' | '));
  },

  async 'senza rete: "Messaggio non inviato" e il testo torna nel campo'(b) {
    const { ctx, p, errs } = await open(b); await login(p);
    await openRoom(p);
    await p.evaluate(() => { window.firebase.__fake.failWrites = true; });
    await say(p, 'Non parte');
    const msg = await toast(p);
    const draft = await p.evaluate(() => document.querySelector('input[placeholder="Scrivi un messaggio…"]').value);
    const t = await text(p); await ctx.close();
    assert(msg === 'Messaggio non inviato: controlla la connessione e riprova.', 'avviso: ' + msg);
    assert(draft === 'Non parte', 'il testo non è tornato nel campo: "' + draft + '"');
    assert(!/Non parte/.test(t), 'il messaggio non inviato è rimasto in chat');
    assert(!errs.length, errs.join(' | '));
  },

  // 13/12 (QA): un messaggio vecchio lunghissimo (di prima del limite di 500) si vede in 8 righe con "Mostra tutto";
  // una parola lunghissima va a capo dentro la bolla; il campo accetta al massimo 500 caratteri.
  async 'messaggio di 900 caratteri: 8 righe con "Mostra tutto", che lo apre e lo richiude'(b) {
    const long = ('Che gara ragazzi, ' + 'davvero incredibile la rimonta nel finale '.repeat(21)).slice(0, 900);
    const word = 'https://esempio.it/' + 'x'.repeat(220);
    const seed = { addDocs: { 'shared/bt-chat-generale': { __arr: [
      { id: 'long1', user: 'Marco', aid: MARCO.aid, txt: long, t: T0 },
      { id: 'word1', user: 'Marco', aid: MARCO.aid, txt: word, t: T0 + 1000 },
      { id: 'short1', user: 'Giulia', aid: authorId('giulia@b.it'), txt: 'Ciao da Giulia', t: T0 + 2000 },
    ] } } };
    const { ctx, p, errs } = await open(b, { seed }); await login(p);
    await openRoom(p);
    const state = () => p.evaluate(() => {
      const s = document.querySelector('[data-chat-bubble="long1"] [data-chat-text]'), btn = document.querySelector('[data-chat-bubble="long1"] [data-chat-more]');
      const r = btn && btn.getBoundingClientRect();
      return { h: s.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(s).lineHeight), full: s.textContent.length, btn: btn ? btn.textContent : null, exp: btn ? btn.getAttribute('aria-expanded') : null, tag: btn ? btn.tagName : null, seen: !!r && r.width > 0 && r.height > 0 };
    });
    const before = await state();
    await tapSel(p, '[data-chat-bubble="long1"] [data-chat-more]'); await w(p, 200);
    const opened = await state();
    await tapSel(p, '[data-chat-bubble="long1"] [data-chat-more]'); await w(p, 200);
    const closed = await state();
    const other = await p.evaluate(() => {
      const wb = document.querySelector('[data-chat-bubble="word1"]'), col = wb.parentElement.parentElement.getBoundingClientRect(), r = wb.getBoundingClientRect();
      return { shortBtn: !!document.querySelector('[data-chat-bubble="short1"] [data-chat-more]'), wordFits: r.right <= col.right + 1 && wb.scrollWidth <= wb.clientWidth + 1, max: document.querySelector('input[placeholder="Scrivi un messaggio…"]').maxLength };
    });
    await ctx.close();
    assert(before.full === 900, 'il testo intero deve restare nella pagina: ' + before.full);
    assert(before.tag === 'BUTTON' && before.seen && before.btn === 'Mostra tutto' && before.exp === 'false', 'tasto prima: ' + JSON.stringify(before));
    assert(before.h <= before.lh * 8 + 2 && before.h >= before.lh * 7, `chiuso deve essere alto 8 righe: ${before.h}px, riga ${before.lh}px`);
    assert(opened.btn === 'Mostra meno' && opened.exp === 'true', 'tasto aperto: ' + JSON.stringify(opened));
    assert(opened.h > before.h * 1.5, `aperto deve mostrare tutto: ${opened.h}px contro ${before.h}px`);
    assert(closed.btn === 'Mostra tutto' && closed.exp === 'false' && Math.abs(closed.h - before.h) < 2, 'richiuso: ' + JSON.stringify(closed));
    assert(!other.shortBtn, 'un messaggio corto non deve avere "Mostra tutto"');
    assert(other.wordFits, 'la parola lunghissima esce dalla bolla');
    assert(other.max === 500, 'il campo del messaggio deve accettare al massimo 500 caratteri: ' + other.max);
    assert(!errs.length, errs.join(' | '));
  },

  async 'eliminazione account: spariscono anche i suoi messaggi'(b) {
    const { ctx, p, errs } = await open(b);
    await tapText(p, 'REGISTRATI', { exact: true }); await w(p, 300);
    await p.fill('#regName', 'Fabio'); await p.fill('#authEmail', 'fabio@b.it'); await p.fill('#authPw', 'abcdef12'); await p.fill('#regPw2', 'abcdef12');
    await tapSel(p, '[data-fan-option="vivo"]'); await p.fill('#regBirth', '15/06/2000'); await tapText(p, 'CREA ACCOUNT', { exact: true }); await w(p, 1500); await require('./helpers').skipTour(p);   // 15/11: dopo la registrazione parte il giro guidato
    await openRoom(p); await say(p, 'Messaggio di Fabio');
    await tapSel(p, '[aria-label="Indietro"]').catch(() => {}); await w(p, 300);
    await goTab(p, 'HOME').catch(() => {});
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 400);
    await tapText(p, 'Elimina account'); await w(p, 300);
    await p.fill('#delPw', 'abcdef12'); await tapText(p, 'ELIMINA DEFINITIVAMENTE'); await require('./helpers').waitDeleteWindow(p, 1500);
    const room = await doc(p, 'shared/bt-chat-generale'); await ctx.close();
    assert(room && !room.__arr.some(m => m.txt === 'Messaggio di Fabio'), 'il messaggio dell\'account eliminato è ancora in chat');
    assert(!errs.length, errs.join(' | '));
  },
});
