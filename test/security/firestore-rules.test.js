// 6/12: le regole di Firestore (docs/firestore.rules) provate nell'emulatore di Firebase, mai sul database vero.
// Ruoli: admin solo da admins/<email>; profili letti solo dal proprietario; campi dei pagamenti scritti solo dal server.
// Con RULES_OLD mostra anche come si comportano altre regole (per confronto). Le righe "noto" sono cose ancora da fare.
// Uso (servono Java e firebase-tools, in una cartella a parte):
//   mkdir -p /tmp/emu && cd /tmp/emu && npm i firebase-tools@13 @firebase/rules-unit-testing firebase
//   cd <repo> && git show <commit>:docs/firestore.rules > /tmp/rules-old.rules
//   EMU=/tmp/emu/node_modules RULES_OLD=/tmp/rules-old.rules /tmp/emu/node_modules/.bin/firebase emulators:exec \
//     --project demo-sector4 --only firestore "node test/security/firestore-rules.test.js"
const fs = require('fs');
const path = require('path');
const mod = n => require(process.env.EMU ? path.join(process.env.EMU, n) : n);
const { initializeTestEnvironment, assertSucceeds, assertFails } = mod('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, arrayUnion } = mod('firebase/firestore');

const NEW = fs.readFileSync(process.env.RULES_NEW || path.join(__dirname, '../../docs/firestore.rules'), 'utf8');   // RULES_NEW: un'altra versione da provare
const OLD = process.env.RULES_OLD ? fs.readFileSync(process.env.RULES_OLD, 'utf8') : null;
const [host, port] = String(process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');

// ogni caso: [nome, chi, azione, atteso con le regole nuove ("si" | "no"), nota]
const ATT = { uid: 'att-uid', email: 'attaccante@esempio.it' }, VIC = { uid: 'vic-uid', email: 'vittima@esempio.it' }, ADM = { uid: 'adm-uid', email: 'admin@esempio.it' };
const CASES = [
  ['un utente non si dà isAdmin da solo', ATT, db => setDoc(doc(db, 'users', ATT.uid), { isAdmin: true }), 'no'],
  ['isAdmin nel profilo non apre shared/bt-promo', ATT, db => setDoc(doc(db, 'shared', 'bt-promo'), { codes: [{ code: '999999', to: 'x', days: 365 }] }), 'no', 'seed-isadmin'],
  ['isAdmin nel profilo non apre shared/bt-notifs', ATT, db => setDoc(doc(db, 'shared', 'bt-notifs'), { __arr: [{ id: 1, title: 'x' }] }), 'no', 'seed-isadmin'],
  ['isAdmin nel profilo non apre admins/<email>', ATT, db => setDoc(doc(db, 'admins', ATT.email), { admin: true }), 'no', 'seed-isadmin'],
  ['senza account niente profili', null, db => getDoc(doc(db, 'users', VIC.email)), 'no'],
  ['un utente non legge il profilo di un altro', ATT, db => getDoc(doc(db, 'users', VIC.email)), 'no'],
  ['un utente legge il proprio profilo', VIC, db => getDoc(doc(db, 'users', VIC.email)), 'si'],
  ['un utente salva i propri dati dell\'app (app2)', VIC, db => setDoc(doc(db, 'users', VIC.email), { app2: { helmet: { base: '#fff' } } }, { merge: true }), 'si'],
  ['isPremium lo scrive solo il server', VIC, db => setDoc(doc(db, 'users', VIC.email), { isPremium: true, premiumUntil: 4102444800000 }, { merge: true }), 'no'],
  // 12/12 revisione B: i campi del server non si tolgono più (prima sì: l'app toglieva quelli della 1.0)
  ['un utente non toglie il vecchio isPremium della 1.0', VIC, db => updateDoc(doc(db, 'users', VIC.email), { isPremium: deleteField() }), 'no', 'seed-legacy'],
  ['un utente cambia il nome lasciando com\'erano i campi del server', VIC, db => updateDoc(doc(db, 'users', VIC.email), { name: 'Vittima 2' }), 'si', 'seed-stripe'],
  ['l\'admin vero (admins/<email>) scrive shared/bt-promo', ADM, db => setDoc(doc(db, 'shared', 'bt-promo'), { codes: [] }), 'si'],
  ['l\'admin legge un profilo', ADM, db => getDoc(doc(db, 'users', VIC.email)), 'si'],
  ['un utente legge i codici dell\'Avvento (advcode, solo server)', ATT, db => getDoc(doc(db, 'advcode', '123456')), 'no'],
  ['un utente legge il legame F1 Pass (f1pass, solo server)', ATT, db => getDoc(doc(db, 'f1pass', 'x')), 'no'],
  // 12/12: ordine degli avvisi di Stripe e acquisti di Google Play, solo server
  ['stripeEventAt lo scrive solo il server (un utente non blocca gli avvisi di Stripe)', VIC, db => updateDoc(doc(db, 'users', VIC.email), { stripeEventAt: 4102444800000 }), 'no', 'seed-stripe'],
  ['un utente non si dà il Premium di Google Play', VIC, db => setDoc(doc(db, 'users', VIC.email), { isPremium: true, premiumSource: 'play', premiumUntil: 4102444800000 }, { merge: true }), 'no'],
  ['un utente non scrive gli avvisi di Stripe già applicati (stripeEvents)', ATT, db => setDoc(doc(db, 'stripeEvents', 'evt_1'), { type: 'x' }), 'no'],
  ['un utente non si prende un acquisto di Google Play (playPurchases)', ATT, db => setDoc(doc(db, 'playPurchases', 'x'), { email: ATT.email }), 'no'],
  // 12/12 revisione B: togliere scadenza e fonte lasciava isPremium: true per sempre; stripe e play solo dal server
  ['un utente non toglie premiumUntil (Premium senza scadenza)', VIC, db => updateDoc(doc(db, 'users', VIC.email), { premiumUntil: deleteField() }), 'no', 'seed-play'],
  ['un utente non toglie premiumSource', VIC, db => updateDoc(doc(db, 'users', VIC.email), { premiumSource: deleteField() }), 'no', 'seed-play'],
  ['un utente non scrive stripe (abbonamenti)', VIC, db => setDoc(doc(db, 'users', VIC.email), { stripe: { subs: { sub_x: { status: 'active', until: 4102444800000 } } } }, { merge: true }), 'no'],
  ['un utente non scrive play', VIC, db => setDoc(doc(db, 'users', VIC.email), { play: { status: 'active', until: 4102444800000 } }, { merge: true }), 'no'],
  ['un utente non si dà il Premium della 1.0 (legacyPremium)', VIC, db => setDoc(doc(db, 'users', VIC.email), { legacyPremium: { at: 1 } }, { merge: true }), 'no'],
  ['un utente non crea il profilo con stripe', ATT, db => setDoc(doc(db, 'users', ATT.email), { name: 'A', stripe: { subs: {} } }), 'no'],
  ['un utente non legge gli acquisti di Google Play (playPurchases)', VIC, db => getDoc(doc(db, 'playPurchases', 'x')), 'no', 'seed-purchase'],
  ['un utente cambia il nome con Google Play attivo (campi del server com\'erano)', VIC, db => updateDoc(doc(db, 'users', VIC.email), { name: 'Vittima 3' }), 'si', 'seed-play'],
  ['un utente cancella tutto il proprio profilo (Elimina account)', VIC, db => deleteDoc(doc(db, 'users', VIC.email)), 'si', 'seed-play'],
  ['noto: un utente riscrive tutta la chat generale', ATT, db => setDoc(doc(db, 'shared', 'bt-chat-generale'), { __arr: [] }), 'si', null, true],
  ['noto: un utente cambia la lega Fanta di altri', ATT, db => setDoc(doc(db, 'fanta', 'lega-altrui'), { members: {} }, { merge: true }), 'si', null, true],
  // 13/12 (QA): chat. Si scrive come l'app: arrayUnion per aggiungere, la lista riscritta (transazione) per togliere.
  // La stanza seminata ha CHAT_N messaggi, come una stanza vera piena.
  ['chat: un utente aggiunge un messaggio di 500 caratteri a una stanza piena', VIC, db => setDoc(chatRef(db), { __arr: arrayUnion(chatMsg('nuovo', 'a'.repeat(500))) }, { merge: true }), 'si', 'seed-chat'],
  ['chat: il primo messaggio di una stanza vuota', VIC, db => setDoc(chatRef(db), { __arr: arrayUnion(chatMsg('primo', 'Ciao')) }, { merge: true }), 'si'],
  ['chat: un messaggio di 501 caratteri no', ATT, db => setDoc(chatRef(db), { __arr: arrayUnion(chatMsg('lungo', 'a'.repeat(501))) }, { merge: true }), 'no', 'seed-chat'],
  ['chat: due messaggi in una scrittura no', ATT, db => setDoc(chatRef(db), { __arr: arrayUnion(chatMsg('d1', 'uno'), chatMsg('d2', 'due')) }, { merge: true }), 'no', 'seed-chat'],
  ['chat: un nome (user) di 61 caratteri no', ATT, db => setDoc(chatRef(db), { __arr: arrayUnion({ ...chatMsg('n1', 'ciao'), user: 'N'.repeat(61) }) }, { merge: true }), 'no', 'seed-chat'],
  ['chat: togliere messaggi (moderazione, reazioni, Elimina account) sì', VIC, db => setDoc(chatRef(db), { __arr: chatSeed().filter((m, i) => i % 3) }, { merge: true }), 'si', 'seed-chat'],
  ['chat: un\'altra chiave oltre __arr no', ATT, db => setDoc(chatRef(db), { __arr: arrayUnion(chatMsg('x1', 'ciao')), extra: 'z'.repeat(1000) }, { merge: true }), 'no', 'seed-chat'],
  ['chat: l\'admin scrive libero (più elementi, testi lunghi, altre chiavi)', ADM, db => setDoc(chatRef(db), { __arr: [chatMsg('a1', 'a'.repeat(2000)), chatMsg('a2', 'b')], nota: 'x' }, { merge: true }), 'si', 'seed-chat'],
  // 19/12: voti veri (api/gp-vote.js). Le somme (gptally) le legge chi ha l'accesso; scrive solo il server; gpvote è privato.
  ['voti: chi ha l\'accesso legge le somme (gptally)', VIC, db => getDoc(doc(db, 'gptally', 'r16_RACE')), 'si', 'seed-gpvote'],
  ['voti: senza account le somme no', null, db => getDoc(doc(db, 'gptally', 'r16_RACE')), 'no', 'seed-gpvote'],
  ['voti: un utente non scrive le somme (gptally)', ATT, db => setDoc(doc(db, 'gptally', 'r16_RACE'), { d: { verstappen: 999 } }, { merge: true }), 'no', 'seed-gpvote'],
  ['voti: un utente non crea le somme di un\'altra sessione', ATT, db => setDoc(doc(db, 'gptally', 'r17_RACE'), { d: { verstappen: 1 } }), 'no'],
  ['voti: un utente non legge il voto di un account (gpvote)', VIC, db => getDoc(doc(db, 'gpvote', 'r16_RACE__vic-uid')), 'no', 'seed-gpvote'],
  ['voti: un utente non scrive il proprio voto (gpvote)', VIC, db => setDoc(doc(db, 'gpvote', 'r16_RACE__vic-uid'), { d: 'verstappen' }), 'no'],
  ['voti: neanche l\'admin scrive le somme dall\'app', ADM, db => setDoc(doc(db, 'gptally', 'r16_RACE'), { voters: 0 }, { merge: true }), 'no', 'seed-gpvote'],
];
const CHAT_N = 1500;
const chatRef = db => doc(db, 'shared', 'bt-chat-generale');
const chatMsg = (id, txt) => ({ id, user: 'Vittima', aid: 'u0123456789abcdef', txt, t: 1765600000000 });
const chatSeed = () => Array.from({ length: CHAT_N }, (_, i) => chatMsg('s' + i, 'Messaggio numero ' + i + ' della stanza piena, scritto per la prova.'));

async function seed(env, kind) {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'admins', ADM.email), { admin: true });
    await setDoc(doc(db, 'users', VIC.email), { name: 'Vittima', email: VIC.email, app2: { trophies: {} } });
    if (kind === 'seed-isadmin') await setDoc(doc(db, 'users', ATT.uid), { isAdmin: true });   // come se fosse riuscito il passo prima
    if (kind === 'seed-legacy') await setDoc(doc(db, 'users', VIC.email), { name: 'Vittima', isPremium: true }, { merge: true });
    if (kind === 'seed-stripe') await setDoc(doc(db, 'users', VIC.email), { isPremium: true, premiumSource: 'stripe', stripeSubscriptionId: 'sub_1' }, { merge: true });
    if (kind === 'seed-play') await setDoc(doc(db, 'users', VIC.email), { isPremium: true, premiumSource: 'play', premiumUntil: 1800000000000, plan: 'stagione', play: { status: 'active', until: 1800000000000 } }, { merge: true });
    if (kind === 'seed-purchase') await setDoc(doc(db, 'playPurchases', 'x'), { email: VIC.email, token: 'tok' });
    if (kind === 'seed-chat') await setDoc(doc(db, 'shared', 'bt-chat-generale'), { __arr: chatSeed() });
    if (kind === 'seed-gpvote') {
      await setDoc(doc(db, 'gptally', 'r16_RACE'), { d: { verstappen: 2 }, t: { ferrari: 1 }, r: {}, voters: 2 });
      await setDoc(doc(db, 'gpvote', 'r16_RACE__vic-uid'), { d: 'verstappen' });
    }
  });
}
async function runAll(rules, label) {
  const env = await initializeTestEnvironment({ projectId: 'demo-sector4', firestore: { rules, host, port: Number(port) } });
  const out = [];
  for (const [name, who, act, want, seedKind] of CASES) {
    await env.clearFirestore();
    await seed(env, seedKind);
    const db = (who ? env.authenticatedContext(who.uid, { email: who.email, email_verified: true }) : env.unauthenticatedContext()).firestore();
    let got;
    try { await act(db); got = 'si'; } catch (e) { got = /PERMISSION_DENIED|permission/i.test(String(e && (e.code || e.message))) ? 'no' : 'errore: ' + (e && e.message); }
    out.push({ name, want, got });
  }
  await env.cleanup();
  console.log(`\n== regole ${label}`);
  out.forEach(r => console.log(`${r.got === r.want ? 'ok  ' : 'NO  '} ${r.got.padEnd(3)} (atteso ${r.want})  ${r.name}`));
  return out;
}

(async () => {
  if (OLD) await runAll(OLD, 'di confronto (RULES_OLD)');
  const res = await runAll(NEW, 'nuove (docs/firestore.rules)');
  const bad = res.filter(r => r.got !== r.want);
  console.log(`\n${res.length - bad.length} passati, ${bad.length} falliti`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
