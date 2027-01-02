// Account della nuova app con Firebase Authentication (email e password): le password le custodisce Firebase, non
// più users/<email>.pw in chiaro come nell'app di oggi (B7 di docs/riferimenti/confronto-app-oggi-2.0.md).
// - Il profilo resta in users/<email>, nel formato di oggi, più "Su di te" (about) e i dati della 2.0 (app2).
// - Gli account di oggi passano da soli ad Authentication al primo accesso con la loro password, che poi si cancella.
// - Admin = esiste il documento admins/<email> (lo crea Edoardo dalla console di Firebase).
// - Gli errori hanno un code; i testi da mostrare sono in MESSAGES (quelli dell'app di oggi dove c'erano).
const FB = require("./firebase");
const C = require("./compat");

const MESSAGES = {
  empty: "Compila tutti i campi",
  "empty-email": "Inserisci la tua email",
  "invalid-email": "Email non valida",
  "wrong-password": "Password errata",
  "not-found": "Account non trovato",
  exists: "Email già registrata",
  weak: "La password deve avere almeno 8 caratteri, con lettere e numeri",
  // 13/12: prima di entrare non si può più controllare se è la password della prima app (le regole non fanno leggere
  // users/<email>): il testo non dice che è quella giusta.
  "weak-old": "Password errata o troppo corta per il nuovo accesso: se è quella della prima app tocca \"Password dimenticata?\" per sceglierne una nuova.",
  mismatch: "Le password non coincidono",
  offline: "Errore di connessione, riprova tra poco",
  "too-many": "Troppi tentativi: aspetta qualche minuto e riprova.",
  "need-password": "Per eliminare l'account scrivi la tua password.",
  "delete-failed": "Eliminazione non riuscita, controlla la connessione e riprova.",
  // 12/12 (revisione del Job 18): senza il server l'app non può annullare Stripe; il server non tocca un profilo che non
  // risulta di questo accesso (api/delete-account.js, 403 "not-owner").
  "stripe-active": "Hai un abbonamento attivo: riprova più tardi, il server non risponde",
  "delete-owner": "Questo profilo non risulta collegato al tuo accesso. Per eliminarlo scrivi a bt.formula1@gmail.com.",
  "reset-sent": "Ti abbiamo mandato un'email per scegliere una nuova password. Controlla anche lo spam.",
  "not-enabled": "L'accesso con email e password non è ancora attivo su Firebase (Authentication → Metodo di accesso).",
  "need-age": "Conferma di avere almeno 14 anni.",
  "need-birth": "Scrivi la tua data di nascita: serve per controllare che tu abbia almeno 14 anni.",   // 8/11
  "too-young": "Per iscriverti a Sector 4 devi avere almeno 14 anni.",
  "not-loaded": "Il tuo profilo non è ancora arrivato: controlla la connessione e riprova tra poco.",
  disabled: "Questo account è stato disattivato. Per saperne di più scrivi a bt.formula1@gmail.com.",
  // 30/11: accesso con Google e GitHub
  cancelled: "Accesso annullato.",
  "social-off":"L'accesso con Google o GitHub non è disponibile qui: usa email e password.",
  "social-no-email": "Il tuo account non ci dà un'email: su GitHub rendi visibile un'email (Impostazioni → Email) oppure usa Google o email e password.",
  "social-exists": "Con questa email hai già un account: entra con email e password (o con Google), poi potrai usare anche questo.",
  "social-not-enabled": "L'accesso con Google o GitHub non è ancora attivo su Firebase (Authentication → Metodo di accesso).",
  "social-domain": "L'accesso con Google o GitHub da questo sito non è ancora attivo: usa email e password oppure l'app.",
  "social-other": "Per eliminare l'account conferma con lo stesso modo con cui entri (Google o GitHub).",
};
// Età minima per iscriversi, come dice la privacy policy (in Italia 14 anni per i servizi online, D.Lgs. 101/2018).
const MIN_AGE = 14;
// Password degli account nuovi (18/10): almeno 8 caratteri, con lettere e numeri. pwStrength per l'indicatore della
// registrazione: 0 vuota, 1 debole, 2 buona, 3 forte (12 caratteri o un simbolo, con maiuscole e minuscole).
const strongPw = pw => { const s = String(pw || ""); return s.length >= 8 && /[a-z]/i.test(s) && /\d/.test(s); };
const pwStrength = pw => {
  const s = String(pw || "");
  if (!s) return 0;
  if (!strongPw(s)) return 1;
  return (s.length >= 12 || /[^a-z0-9]/i.test(s)) && /[a-z]/.test(s) && /[A-Z]/.test(s) ? 3 : 2;
};
// 27/12 (4 barre animate della registrazione): 0..4 dalla stessa regola (strongPw). 0 Troppo corta (meno di 8
// caratteri), 1 Debole (8 o più ma senza lettere e numeri), 2 Discreta (la regola e basta), 3 Buona (più un extra),
// 4 Forte (due extra o più tra: maiuscole e minuscole, un simbolo, 12 caratteri o più).
const pwScore = pw => {
  const s = String(pw || "");
  if (s.length < 8) return 0;
  if (!strongPw(s)) return 1;
  const extra = [/[a-z]/.test(s) && /[A-Z]/.test(s), /[^a-z0-9]/i.test(s), s.length >= 12].filter(Boolean).length;
  return Math.min(4, 2 + extra);
};
const LAST_KEY = "bt-last-account", LOGOUT_KEY = "bt-logout-pending";
const PASS_NONE = "bt-f1pass-none", PASS_DROP = "bt-f1pass-drop";   // 25/11 F1 Pass (keepPass più sotto)
// 14/11 (avvio lento): profilo dell'ultima volta sul telefono (nome, "su di te", Premium di una volta; mai i dati
// personali né la password). All'avvio, con la sessione salvata, l'app parte subito con questo e il profilo vero arriva
// appena Firestore risponde. "Esci" e "Elimina account" lo dimenticano.
const PROFILE_KEY = "bt-last-profile";
// Con "Errore di connessione" si scrive anche il codice vero (raw), quando c'è: sul telefono di Edoardo l'accesso lo
// diceva sempre con la rete che funzionava (11/10), e senza il codice non si capisce cosa risponde Firebase.
const messageOf = e => {
  const m = MESSAGES[(e && e.code) || ""] || MESSAGES.offline;
  return m === MESSAGES.offline && e && e.raw ? `${m} (${String(e.raw).slice(0, 90)})` : m;
};

const mkErr = (code, raw) => Object.assign(new Error(MESSAGES[code] || code), raw ? { code, raw: String(raw) } : { code });
const normEmail = e => String(e || "").trim().toLowerCase();
const NET = ["auth/network-request-failed", "unavailable", "deadline-exceeded", "offline", "timeout", "auth/internal-error"];
const BAD_LOGIN = ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-login-credentials"];
// Errore di Authentication → code dell'app (quelli non previsti contano come problemi di rete: si può riprovare).
function authErr(e) {
  const c = (e && e.code) || "";
  if (c === "auth/invalid-email") return mkErr("invalid-email");
  if (c === "auth/missing-password") return mkErr("empty");
  if (c === "auth/too-many-requests") return mkErr("too-many");
  if (c === "auth/user-disabled") return mkErr("disabled");
  if (c === "auth/email-already-in-use") return mkErr("exists");
  if (c === "auth/weak-password") return mkErr("weak");
  if (["auth/operation-not-allowed", "auth/configuration-not-found", "auth/admin-restricted-operation"].includes(c)) return mkErr("not-enabled");
  if (BAD_LOGIN.includes(c)) return mkErr("wrong-password");
  return mkErr("offline", c || (e && e.message) || "");
}
// 12/12 (Job 18): eliminazione fatta dal server (api/delete-account.js), che toglie anche ciò che l'app non può toccare
// (abbonamento Stripe, codici, collegamenti) e cancella l'account di Authentication per ultimo. remove(idToken) dà la
// risposta del server ({ ok, ... }) o null quando il server di sicuro non c'è: niente rete (la richiesta non parte), 503
// (manca la configurazione) o una risposta che non viene dalla funzione. Con null l'app cancella da sé, come prima.
// Revisione: il tempo massimo (timeoutMs) vale anche per leggere la risposta. Scaduto, la richiesta si interrompe
// (AbortController) e si aspetta al massimo graceMs che si chiuda; il server però potrebbe star ancora cancellando,
// quindi { ok: false, reason: "timeout" } (si riprova), mai l'eliminazione fatta dall'app nello stesso momento.
const DELETE_API = "https://bt-app-2.vercel.app/api/delete-account";
function createDeleteServer({ fetchImpl = (...a) => fetch(...a), url = DELETE_API, timeoutMs = 25000, graceMs = 3000 } = {}) {
  const LATE = {};
  const fromFunction = out => !!out && !!out.j && typeof out.j === "object" && typeof out.j.ok === "boolean";
  async function remove(idToken) {
    if (!idToken) return null;
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const work = (async () => {
      const r = await fetchImpl(url, { method: "POST", headers: { Authorization: "Bearer " + idToken, "Content-Type": "application/json" }, body: "{}", ...(ctl ? { signal: ctl.signal } : {}) });
      let j = null;
      try { j = await r.json(); } catch (e) { j = null; }
      return { r, j };
    })();
    let timer, out;
    try { out = await Promise.race([work, new Promise(res => { timer = setTimeout(() => res(LATE), timeoutMs); })]); }
    catch (e) { return null; }   // la rete non c'è: la richiesta non è arrivata, l'app cancella da sé
    finally { clearTimeout(timer); }
    if (out === LATE) {
      if (ctl) { try { ctl.abort(); } catch (e) {} }
      let t2;
      out = await Promise.race([work.catch(() => null), new Promise(res => { t2 = setTimeout(() => res(null), graceMs); })]);
      clearTimeout(t2);
      if (!fromFunction(out)) return { ok: false, reason: "timeout" };   // una risposta arrivata proprio ora vale
    }
    if (!fromFunction(out) || out.r.status === 503) return null;
    return out.j;
  }
  return { remove };
}
const randomPw = () => {
  const a = new Uint8Array(18);
  const cr = (typeof window !== "undefined" && window.crypto) || (typeof globalThis !== "undefined" && globalThis.crypto);
  if (cr && cr.getRandomValues) cr.getRandomValues(a); else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  return "Bt" + Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
};
// 7/11: data di nascita "AAAA-MM-GG" valida, o null; età esatta in anni a una data.
const validDate = v => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof v === "string" ? v : "");
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? v : null;
};
const ageOn = (iso, now) => { const y = +iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10); const n = new Date(now); return n.getFullYear() - y - ((n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) ? 1 : 0); };
// Troppo giovane: con la data intera si guarda l'età esatta, con il solo anno la differenza degli anni (come prima).
const tooYoung = a => { const bd = a && validDate(a.birthDate), b = a && Number(a.birth); return bd ? ageOn(bd, Date.now()) < MIN_AGE : !!b && new Date().getFullYear() - b < MIN_AGE; };
const cleanAbout = a => {
  const x = a && typeof a === "object" ? a : {};
  const birth = Number(x.birth), follow = Number(x.follow);
  const out = { birth: x.birth == null || x.birth === "" || isNaN(birth) ? null : birth, follow: x.follow == null || isNaN(follow) ? null : follow, fan: x.fan ? String(x.fan) : null };
  // Tappa 3 (G16): gli anni da tifoso esatti, solo se chi salva li manda (da 0 a 99). Un valore non valido diventa null:
  // con la scrittura "merge" di Firestore non resta quello di prima.
  if ("years" in x) { const y = Math.round(Number(x.years)); out.years = x.years == null || x.years === "" || !isFinite(y) || y < 0 ? null : Math.min(99, y); }
  // 7/11: data di nascita intera, solo se chi salva la manda; l'anno viene da lì.
  if ("birthDate" in x) { const d = validDate(x.birthDate); out.birthDate = d; if (d) out.birth = Number(d.slice(0, 4)); }
  return out;
};

function createAccount({
  getAuth = FB.getAuth, dbGet = FB.dbGet, dbSet = FB.dbSet, dbDelete = FB.dbDelete, local = FB.local, cleanups = [],
  credential = (email, pw) => window.firebase.auth.EmailAuthProvider.credential(email, pw),
  storage = () => (typeof window !== "undefined" ? window.localStorage : null),
  pass = null,   // 25/11 F1 Pass (src/services/f1pass.js): null sul sito e nelle prove che non lo usano
  social = null,   // 30/11 accesso con Google e GitHub (src/services/oauth-login.js): null = solo email e password
  server = null,   // 12/12 eliminazione dal server (createDeleteServer): null = l'app cancella da sé
} = {}) {
  let current = null, admin = false, started = null, busy = 0;   // busy: accesso, uscita… in corso (li gestiscono loro)
  let adminKnown = false, retrying = null;   // admins/<email> letto davvero; rilettura del profilo in corso
  // Iscrizione da finire: { email, uid, provider, name } fra loginWith (o login senza profilo) e completeSocial.
  let pending = null;
  const listeners = [];
  // Le operazioni sull'account cambiano anche lo stato di Authentication: mentre lavorano, l'ascolto di start() le lascia fare.
  const op = fn => async (...args) => { busy++; try { return await fn(...args); } finally { busy--; } };
  const notify = () => listeners.forEach(cb => { try { cb(current); } catch (e) {} });
  const needAuth = async () => { const a = await getAuth(); if (!a) throw mkErr("offline", "firebase-non-caricato"); return a; };
  // 13/12 (QA): le regole del 6/12 fanno leggere users/<email> solo a chi è entrato con quell'email, quindi ogni
  // controllo del profilo si fa DOPO l'accesso (prima si leggeva prima, e ogni iscrizione con email rispondeva "Email già
  // registrata"). readUser: il profilo, null se non c'è; senza rete (o rifiutata) "offline" col codice vero.
  async function readUser(email) {
    try { return await dbGet("users", email); }
    catch (e) { throw mkErr("offline", "firestore/" + ((e && e.code) || "errore")); }
  }
  // Toglie l'account di Authentication appena creato da questo telefono (un controllo non è andato): nessun account
  // lasciato a metà, poi si esce.
  async function dropNew(auth) {
    try { if (auth.currentUser) await auth.currentUser.delete(); } catch (e) {}
    try { await auth.signOut(); } catch (e) {}
  }

  // 31/10 (Edoardo: "ci sono molte volte l'utente premium, ne serve una per utente"): campi dell'app di prima che
  // ripetono cose già salvate una volta: nick (= name), isPremium / premium / plan (il Premium sta in app2.premium),
  // notif (interruttori mai usati). Entrando si tolgono; un Premium dato a mano (isPremium: true) passa in app2.premium.
  const LEGACY_FIELDS = ["nick", "isPremium", "premium", "plan", "notif"];
  function tidyProfile(email, doc) {
    // Con un abbonamento Stripe dell'app di prima (stripeSubscriptionId) isPremium e plan li scrive il suo server (anche
    // per togliere il Premium alla disdetta): quelli restano. 12/12: anche quelli scritti dal server per Stripe o Google
    // Play (premiumSource, api/play-verify.js): mai spostati in app2.premium, che l'app può scrivere da sola.
    // 12/12 revisione B: isPremium e plan li scrive solo il server (docs/firestore.rules: l'app non li può più togliere, e
    // un salvataggio che li toglie fallirebbe tutto): restano sempre; il Premium della 1.0 lo sposta l'admin
    // (api/premium-migrate.js).
    const stripe = !!doc.stripeSubscriptionId || doc.premiumSource === "stripe" || doc.premiumSource === "play";
    const old = LEGACY_FIELDS.filter(k => doc[k] !== undefined && k !== "isPremium" && k !== "plan");
    if (!old.length) return doc;
    const patch = {}, app2 = doc.app2 && typeof doc.app2 === "object" ? doc.app2 : {};
    if (!doc.name && typeof doc.nick === "string" && doc.nick.trim()) patch.name = doc.nick.trim();
    const pr = app2.premium && typeof app2.premium === "object" ? app2.premium : { sub: false, trial: null };
    if (!stripe && (doc.isPremium === true || doc.premium === true) && pr.sub !== true) patch.app2 = { premium: { ...pr, sub: true } };
    dbSet("users", email, patch, { remove: old }).catch(() => {});   // senza rete si riprova al prossimo accesso
    const out = { ...doc, ...patch, app2: patch.app2 ? { ...app2, ...patch.app2 } : doc.app2 };
    old.forEach(k => { delete out[k]; });
    return out;
  }
  async function readAdmin(email) {
    try { admin = !!(await dbGet("admins", email)); adminKnown = true; } catch (e) { admin = false; adminKnown = false; }
  }
  // Dopo l'accesso: profilo (users/<email>) e admin (admins/<email>). Se il profilo manca non se ne crea uno (vedi sotto).
  // Senza rete (l'account c'è, il profilo no) current ha loaded: false e nessun nome: mai la parte dell'email prima
  // della @, che finirebbe nei messaggi della chat (revisione della Fase B, C1). retry() lo rilegge.
  // 13/11 (accesso lento): profilo e admin si leggono insieme (prima uno dopo l'altro: un giro di rete in più); known =
  // il profilo appena scritto dall'iscrizione, che non si rilegge.
  async function loadProfile(email, uid, known, { ask = false } = {}) {
    const adminRead = dbGet("admins", email).then(v => ({ ok: true, on: !!v }), () => ({ ok: false, on: false }));
    let doc;
    if (known) doc = known;
    else { try { doc = await dbGet("users", email); } catch (e) { doc = undefined; } }
    const aid = C.authorId(email);
    // Account senza profilo = iscrizione lasciata a metà: con Google o GitHub (30/11) o con email e password (13/12, QA:
    // l'app chiusa fra Authentication e il profilo). Niente profilo minimo "Tifoso XXXX" senza data di nascita (l'età
    // minima non si controllerebbe) né nome scelto. Dall'accesso con email e password (ask) si chiedono i dati che
    // mancano come con Google ({ needProfile }, poi completeSocial; cancelSocial esce); alla riapertura dell'app si esce
    // e al prossimo accesso si finisce l'iscrizione.
    if (doc === null && ask) {
      pending = { email, uid: uid || null, provider: "password", name: "" };
      return { needProfile: true, email, name: "", provider: "password" };
    }
    if (doc === null) {
      try { const a = await getAuth(); if (a) await a.signOut(); } catch (e) {}
      if (social && social.signOut) social.signOut().catch(() => {});
      current = null; admin = false; adminKnown = false;
      notify();
      return null;
    }
    if (doc === undefined) {
      admin = false; adminKnown = false;
      // 14/11: senza rete resta il profilo dell'ultima volta visto su questo telefono, se c'è (mai un nome preso dall'email).
      current = quickUser(email, uid) || { name: "", nick: "", email, about: cleanAbout(null), app2: {}, isPremium: false, aid, uid: uid || null, loaded: false };
      remember(current);
      notify();
      return current;
    }
    if (doc.pw != null) {
      dbSet("users", email, { migrated: Date.now() }, { remove: ["pw"] }).catch(() => {});   // passaggio rimasto a metà
    }
    if (doc) doc = tidyProfile(email, doc);
    const adm = await adminRead;
    admin = adm.on; adminKnown = adm.ok;
    current = { ...C.profileFromStore(doc), email, aid, uid: uid || doc.uid || null, loaded: true };
    remember(current);
    try { local.set(PROFILE_KEY, { email, name: current.name || "", nick: current.nick || "", about: current.about, isPremium: !!current.isPremium }); } catch (e) {}
    notify();
    return current;
  }
  // Account provvisorio dall'ultimo profilo visto su questo telefono (solo se è dello stesso account): loaded false
  // finché Firestore non conferma (nome e "su di te" non si cambiano, admin no), quick true.
  function quickUser(email, uid) {
    const c = local.get(PROFILE_KEY);
    if (!c || typeof c !== "object" || normEmail(c.email) !== email) return null;
    const name = typeof c.name === "string" ? c.name : "";
    return { name, nick: typeof c.nick === "string" && c.nick ? c.nick : name, email, about: cleanAbout(c.about), app2: {}, isPremium: c.isPremium === true, aid: C.authorId(email), uid: uid || null, loaded: false, quick: true };
  }
  // Ultimo account usato su questo telefono (solo email e ID, niente password): senza rete all'avvio l'SDK di Firebase
  // non arriva e la sessione salvata non si legge; si resta dentro con questo account (offline) finché torna la rete
  // (18/10: "se non c'è connessione per molto mi disconnette"). "Esci" lo dimentica.
  function remember(u) { try { local.set(LAST_KEY, { email: u.email, aid: u.aid, uid: u.uid || null }); } catch (e) {} }
  function offlineUser() {
    const l = local.get(LAST_KEY);
    if (!l || typeof l.email !== "string" || !l.email) return null;
    const email = normEmail(l.email);
    return { name: "", nick: "", email, about: cleanAbout(null), app2: {}, isPremium: false, aid: C.authorId(email), uid: l.uid || null, loaded: false, offline: true };
  }
  // Rilegge quello che non si era potuto leggere (profilo o admin), per esempio quando torna la rete.
  function retry() {
    if (current && current.offline && !busy) {
      if (!retrying) retrying = (async () => { started = null; return start(); })().finally(() => { retrying = null; });
      return retrying;
    }
    if (!current || busy) return Promise.resolve(current);
    if (current.loaded && adminKnown) return Promise.resolve(current);
    if (!retrying) {
      const u = current;
      retrying = (async () => {
        if (!u.loaded) return loadProfile(u.email, u.uid);
        const before = admin;
        await readAdmin(u.email);
        if (current === u && admin !== before) { current = { ...u }; notify(); }
        return current;
      })().finally(() => { retrying = null; });
    }
    return retrying;
  }

  // ── 25/11 F1 Pass: "Mantieni il mio F1 Pass" all'iscrizione e all'accesso ──
  // On: il server lega questo telefono all'account e dopo una reinstallazione si rientra da soli. Off: il legame di
  // questo telefono si toglie. "Esci" ed "Elimina account" lo tolgono sempre; se non c'è rete si riprova all'avvio
  // (PASS_DROP) e intanto l'app non rientra da sola (PASS_NONE).
  const passOk = () => !!(pass && pass.available && pass.available());
  // 30/12 (GDPR art. 15 e 20): "Scarica i miei dati": il profilo com'è su Firebase (users/<email>), senza password vecchie.
  async function exportData() {
    const u = current;
    if (!u || !u.email) throw mkErr("guest");
    let doc;
    try { doc = await dbGet("users", u.email); } catch (e) { throw mkErr("offline"); }
    const out = { ...(doc || {}) };
    ["pw", "password", "pass"].forEach(k => { delete out[k]; });
    return out;
  }
  // 12/12: rilegge il profilo già caricato (users/<email>): dopo un acquisto con Google Play il Premium lo scrive il server
  // (api/play-verify.js). Senza rete resta quello di prima.
  async function reload() {
    const u = current;
    if (!u || !u.loaded) return u;
    let doc;
    try { doc = await dbGet("users", u.email); } catch (e) { return current; }
    if (!doc || current !== u) return current;
    doc = tidyProfile(u.email, doc);
    current = { ...u, ...C.profileFromStore(doc), email: u.email, aid: u.aid, uid: u.uid || doc.uid || null, loaded: true };
    remember(current);
    try { local.set(PROFILE_KEY, { email: u.email, name: current.name || "", nick: current.nick || "", about: current.about, isPremium: !!current.isPremium }); } catch (e) {}
    notify();
    return current;
  }
  async function idToken() {
    try { const a = await getAuth(); const u = a && a.currentUser; return u && u.getIdToken ? await u.getIdToken() : null; } catch (e) { return null; }
  }
  async function keepPass(on) {
    if (!passOk()) return false;
    if (on) {
      const ok = await pass.save(await idToken()).catch(() => false);
      if (ok) { local.del(PASS_NONE); local.del(PASS_DROP); }
      return ok;
    }
    const ok = await pass.drop().catch(() => false);
    if (!ok) local.set(PASS_DROP, true);
    return ok;
  }
  function forgetPass() {
    if (!passOk()) return;
    local.set(PASS_NONE, true);
    pass.drop().then(ok => { if (ok) local.del(PASS_DROP); else local.set(PASS_DROP, true); }, () => local.set(PASS_DROP, true));
  }
  // All'avvio senza sessione: se questo telefono ha un F1 Pass si rientra col gettone del server. true = accesso
  // partito (onAuthStateChanged arriva di nuovo, con l'account).
  async function passLogin(auth) {
    if (!passOk() || local.get(PASS_NONE) || local.get(LOGOUT_KEY)) return false;
    if (local.get(PASS_DROP)) { const ok = await pass.drop().catch(() => false); if (ok) local.del(PASS_DROP); local.set(PASS_NONE, true); return false; }
    const r = await pass.login().catch(() => null);
    if (!r) return false;                                  // senza rete: si riprova alla prossima apertura
    if (r.none) { local.set(PASS_NONE, true); return false; }
    try { await auth.signInWithCustomToken(r.token); return true; } catch (e) { return false; }
  }
  // Quando è nato l'account (ms), da Authentication: per i codici promo dei nuovi account.
  async function createdAt() {
    try { const a = await getAuth(); const u = a && a.currentUser; const t = u && u.metadata && Date.parse(u.metadata.creationTime); return isFinite(t) ? t : 0; } catch (e) { return 0; }
  }

  async function login(email, pw) {
    const em = normEmail(email);
    if (!em || !pw) throw mkErr("empty");
    const auth = await needAuth();
    pending = null;
    let res;
    try { res = await auth.signInWithEmailAndPassword(em, pw); }
    catch (e) {
      const err = authErr(e);
      if (err.code !== "wrong-password") throw err;
      // Non c'è in Authentication (o password sbagliata): forse è un account di oggi da far passare. Si crea l'account
      // con la password scritta e solo allora si legge il profilo (13/12, regole); se non è un account di oggi con
      // quella password, l'account appena creato si toglie.
      try { res = await auth.createUserWithEmailAndPassword(em, pw); }
      catch (e2) {
        const err2 = authErr(e2);
        if (err2.code === "exists") throw mkErr("wrong-password");   // c'è già in Authentication: password sbagliata
        if (err2.code === "weak") throw mkErr("weak-old");           // più corta di quanto vuole Firebase: non si controlla
        throw err2;
      }
      let keep = false;
      try {
        const doc = await readUser(em);
        if (!doc) throw mkErr("not-found");
        if (doc.pw == null || doc.pw !== pw) throw mkErr("wrong-password");
        const uid = res && res.user ? res.user.uid : null;
        try { await dbSet("users", em, { uid, migrated: Date.now() }, { remove: ["pw"] }); } catch (e3) { /* si riprova al prossimo accesso (loadProfile) */ }
        keep = true;
      } finally { if (!keep) await dropNew(auth); }
    }
    // Il profilo, o { needProfile: true, email, name, provider: "password" } se manca (iscrizione da finire).
    return loadProfile(em, res && res.user ? res.user.uid : null, null, { ask: true });
  }

  async function register({ name, email, pw, pw2, about, adult } = {}) {
    const nm = String(name || "").trim(), em = normEmail(email);
    if (!nm || !em || !pw || !pw2) throw mkErr("empty");
    if (pw !== pw2) throw mkErr("mismatch");
    if (!strongPw(pw)) throw mkErr("weak");
    // Età: con l'anno di nascita si controlla quello (anno per anno); in ogni caso serve "Ho almeno 14 anni".
    if (tooYoung(about)) throw mkErr("too-young");
    // 8/11 (Edoardo): niente casella "Ho almeno 14 anni": l'età si controlla dalla data di nascita, che serve.
    // (adult true resta valido per chi chiama senza la data, come le versioni vecchie dell'app.)
    if (!validDate(about && about.birthDate) && adult !== true) throw mkErr("need-birth");
    const auth = await needAuth();
    let res, orphan = false;
    try { res = await auth.createUserWithEmailAndPassword(em, pw); }
    catch (e) {
      if (!e || e.code !== "auth/email-already-in-use") throw authErr(e);
      // 13/12 (QA): l'account di Authentication c'è ma il profilo no (iscrizione interrotta fra i due passi): con la sua
      // password si entra e si finisce l'iscrizione con i dati appena scritti; con un'altra resta "Email già registrata".
      try { res = await auth.signInWithEmailAndPassword(em, pw); orphan = true; }
      catch (e2) { const err2 = authErr(e2); throw err2.code === "wrong-password" ? mkErr("exists") : err2; }
    }
    const uid = res && res.user ? res.user.uid : null;
    // 13/12: il profilo si guarda solo ora, da dentro (regole). C'è già: account appena creato → si toglie ed "Email già
    // registrata" (anche un account di oggi non ancora passato); account che c'era già, con la sua password → si entra.
    let old;
    try { old = await readUser(em); }
    catch (e) { if (orphan) { try { await auth.signOut(); } catch (e2) {} } else await dropNew(auth); throw e; }
    if (old && orphan) return loadProfile(em, uid, old);
    if (old) { await dropNew(auth); throw mkErr("exists"); }
    const profile = { name: nm, email: em, ts: Date.now(), uid, about: cleanAbout(about), app2: {} };   // 31/10: un campo per cosa
    // Il profilo si salva subito dopo Authentication: se non va al primo colpo si riprova una volta (18/10: creando
    // l'account Edoardo vedeva "Errore di connessione" senza codice). Se non va, il messaggio dice il codice vero.
    let saveErr = null;
    for (let i = 0; i < 2; i++) {
      try { await dbSet("users", em, profile); saveErr = null; break; }
      catch (e) { saveErr = e; if (i === 0) await new Promise(r => setTimeout(r, 1200)); }
    }
    if (saveErr) {
      // Senza profilo l'account non serve: si toglie, così si può riprovare con la stessa email. Quello che c'era già
      // (orphan) non si cancella: si esce soltanto, e la prossima volta si riprova allo stesso modo.
      if (orphan) { try { await auth.signOut(); } catch (e2) {} }
      else { try { if (auth.currentUser) await auth.currentUser.delete(); } catch (e2) {} }
      throw mkErr("offline", "profilo/" + ((saveErr && (saveErr.code || saveErr.message)) || "errore"));
    }
    return loadProfile(em, uid, profile);
  }

  // ── 30/11 Accesso con Google e GitHub ───────────────────────────────
  // Il profilo resta users/<email> come per tutti: chi aveva già un account con la stessa email ritrova i suoi dati.
  // La prima volta serve ancora la data di nascita (età minima) e il nome: loginWith risponde { needProfile } e
  // completeSocial crea il profilo; cancelSocial esce. Senza un'email (GitHub con l'email nascosta) non si entra.
  // 13/12: lo stesso per chi entra con email e password e non ha il profilo (login → { needProfile }, provider "password").
  const SOCIAL = ["google.com", "github.com"];
  const providersOf = u => ((u && u.providerData) || []).map(p => p && p.providerId).filter(Boolean);
  const socialOnlyUser = u => { const ps = providersOf(u); return ps.length > 0 && !ps.includes("password") && ps.some(p => SOCIAL.includes(p)); };
  function socialErr(e) {
    const c = (e && e.code) || "", m = String((e && e.message) || "");
    if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request" || c === "auth/user-cancelled" || /cancel/i.test(m)) return mkErr("cancelled");
    if (c === "auth/account-exists-with-different-credential" || c === "auth/credential-already-in-use") return mkErr("social-exists");
    if (["auth/operation-not-allowed", "auth/configuration-not-found", "auth/invalid-api-key"].includes(c)) return mkErr("social-not-enabled");
    if (c === "auth/unauthorized-domain") return mkErr("social-domain");
    if (e && e.code && MESSAGES[e.code]) return e;
    return authErr(e);
  }
  async function loginWith(provider) {
    if (!SOCIAL.includes(provider)) throw mkErr("social-off");
    if (!social || !social.available || !social.available()) throw mkErr("social-off");
    const auth = await needAuth();
    let res;
    try { res = await social.signIn(auth, provider); } catch (e) { throw socialErr(e); }
    const fbUser = (res && res.user) || auth.currentUser;
    const email = fbUser && fbUser.email ? normEmail(fbUser.email) : null;
    if (!email) { try { await auth.signOut(); } catch (e) {} social.signOut && social.signOut().catch(() => {}); throw mkErr("social-no-email"); }
    let doc;
    try { doc = await dbGet("users", email); } catch (e) { doc = undefined; }
    if (doc === undefined) { try { await auth.signOut(); } catch (e) {} throw mkErr("offline", "profilo-non-letto"); }
    if (doc) { pending = null; return { user: await loadProfile(email, fbUser.uid, null), created: false }; }
    pending = { email, uid: fbUser.uid || null, provider, name: String(fbUser.displayName || "").trim().slice(0, 40) };
    return { needProfile: true, email, name: pending.name, provider };
  }
  async function completeSocial({ name, about } = {}) {
    if (!pending) throw mkErr("not-found");
    const nm = String(name || "").trim();
    if (!nm) throw mkErr("empty");
    if (tooYoung(about)) throw mkErr("too-young");
    if (!validDate(about && about.birthDate)) throw mkErr("need-birth");
    const { email, uid, provider } = pending;
    // via: con che cosa si è iscritto (Google o GitHub); con email e password niente, come in register.
    const profile = { name: nm, email, ts: Date.now(), uid, about: cleanAbout(about), app2: {}, ...(provider === "password" ? {} : { via: provider }) };
    let saveErr = null;
    for (let i = 0; i < 2; i++) {
      try { await dbSet("users", email, profile); saveErr = null; break; }
      catch (e) { saveErr = e; if (i === 0) await new Promise(r => setTimeout(r, 1200)); }
    }
    if (saveErr) throw mkErr("offline", "profilo/" + ((saveErr && (saveErr.code || saveErr.message)) || "errore"));
    pending = null;
    return { user: await loadProfile(email, uid, profile), created: true };
  }
  async function cancelSocial() {
    pending = null;
    const auth = await getAuth();
    if (auth) { try { await auth.signOut(); } catch (e) {} }
    if (social && social.signOut) social.signOut().catch(() => {});
  }
  // Come si entra ("password", "google.com", "github.com"): per eliminare l'account si conferma allo stesso modo.
  async function signInMethod() {
    try { const a = await getAuth(); const u = a && a.currentUser; if (!u) return null; const ps = providersOf(u); return ps.includes("password") ? "password" : ps.find(p => SOCIAL.includes(p)) || "password"; } catch (e) { return null; }
  }

  async function resetPassword(email) {
    const em = normEmail(email);
    if (!em) throw mkErr("empty-email");
    const auth = await needAuth();
    // Account di oggi non ancora passato: serve l'account di Authentication perché arrivi l'email. 13/12 (regole): si
    // crea prima con una password a caso (solo se nessuno è dentro su questo telefono), poi si legge il profilo: con pw
    // passa, senza profilo l'account si toglie. Si esce subito e l'email di Firebase fa scegliere la password nuova.
    if (!auth.currentUser) {
      let res = null;
      try { res = await auth.createUserWithEmailAndPassword(em, randomPw()); }
      catch (e) { if (!e || e.code !== "auth/email-already-in-use") throw authErr(e); }   // c'è già: email normale
      if (res) {
        let doc;
        try { doc = await readUser(em); } catch (e) { await dropNew(auth); throw e; }
        if (!doc) await dropNew(auth);
        else {
          if (doc.pw != null) { try { await dbSet("users", em, { uid: res.user ? res.user.uid : null, migrated: Date.now() }, { remove: ["pw"] }); } catch (e) { /* lo finisce loadProfile al primo accesso */ } }
          try { await auth.signOut(); } catch (e) {}
        }
      }
    }
    try { await auth.sendPasswordResetEmail(em); } catch (e) { throw authErr(e); }
  }

  async function logout() {
    forgetPass();
    const auth = await getAuth();
    if (auth) { try { await auth.signOut(); } catch (e) {} }
    else local.set(LOGOUT_KEY, true);   // senza rete: la sessione di Firebase si chiude alla prossima apertura
    if (social && social.signOut) social.signOut().catch(() => {});   // 30/11: la prossima volta Google fa scegliere l'account
    local.del(LAST_KEY); local.del(PROFILE_KEY);
    current = null; admin = false; adminKnown = false;
    notify();
  }

  // Eliminazione (richiesta da Google Play): prima la conferma (password, o Google/GitHub), così Firebase non la chiede a
  // metà e con una conferma sbagliata non si tocca niente. 12/12 (Job 18): poi cancella il server (api/delete-account.js:
  // tutto, Stripe compreso, e l'account di Authentication per ultimo); se il server non c'è, l'app fa da sé come prima:
  // pulizie dei Task 8 e 9, resets/<email>, users/<email>, l'account Authentication. Se un passo fallisce prima del
  // profilo, il profilo resta. Alla fine i dati del telefono.
  // 27/12 (design "Pagina che finisce nel cestino"): la conferma (password, o Google/GitHub) si fa subito, al tocco su
  // Elimina, e non cancella niente; l'eliminazione vera parte solo dopo i 5 secondi con Annulla (deleteAccount con
  // { confirmed: true }, entro 4 minuti dalla conferma dello stesso account: poi Firebase la chiederebbe di nuovo).
  let delOk = null;   // { em, at } dell'ultima conferma riuscita
  async function delPrep(pw) {
    const u = current;
    if (!u) throw mkErr("not-found");
    const auth = await needAuth();
    const fbUser = auth.currentUser;
    if (!fbUser) throw mkErr("offline");
    // 30/11: chi entra solo con Google o GitHub conferma con quello (non ha una password).
    const viaSocial = socialOnlyUser(fbUser);
    const prov = viaSocial ? providersOf(fbUser).find(p => SOCIAL.includes(p)) : null;
    const confirm = async () => {
      if (viaSocial) {
        if (!social || !social.reauth) throw mkErr("social-other");
        try { await social.reauth(auth, fbUser, prov); } catch (e) { throw socialErr(e); }
      } else {
        if (!pw) throw mkErr("need-password");
        try { await fbUser.reauthenticateWithCredential(credential(u.email, pw)); } catch (e) { throw authErr(e); }
      }
    };
    return { u, auth, fbUser, viaSocial, confirm };
  }
  async function confirmDelete(pw) {
    const { u, confirm } = await delPrep(pw);
    delOk = null;
    await confirm();
    delOk = { em: u.email, at: Date.now() };
  }
  async function deleteAccount(pw, opts) {
    const { u, auth, fbUser, viaSocial, confirm } = await delPrep(pw);
    const fresh = !!(opts && opts.confirmed) && !!delOk && delOk.em === u.email && Date.now() - delOk.at < 4 * 60000;
    delOk = null;
    if (!fresh) await confirm();
    let tok = null;
    if (server) { try { tok = fbUser.getIdToken ? await fbUser.getIdToken() : null; } catch (e) { tok = null; } }
    const done = tok ? await server.remove(tok) : null;
    // Il server ha risposto ma un passo non è riuscito (o non ha risposto in tempo e potrebbe star ancora lavorando): si
    // riprova. Profilo non di questo accesso: lo dice.
    if (done && !done.ok) throw mkErr(done.reason === "not-owner" ? "delete-owner" : "delete-failed");
    if (done) { try { await auth.signOut(); } catch (e) {} }   // l'account non c'è più: si chiude la sessione del telefono
    else {
      try {
        let timer;
        await Promise.race([
          (async () => {
            // 12/12 revisione: l'app non può annullare l'abbonamento Stripe (lo fa solo il server): con un abbonamento il
            // profilo (che ne tiene l'ID) non si cancella, altrimenti Stripe continuerebbe ad addebitare.
            const prof = await dbGet("users", u.email);
            if (prof && prof.stripeSubscriptionId) throw mkErr("stripe-active");
            for (const c of cleanups) await c(u);
            await dbDelete("resets", u.email); await dbDelete("users", u.email);
          })(),
          new Promise((_, rej) => { timer = setTimeout(() => rej(mkErr("timeout")), 20000); }),
        ]).finally(() => clearTimeout(timer));
      } catch (e) { throw e && e.code === "stripe-active" ? e : mkErr("delete-failed"); }
      // Il profilo è già cancellato: se Firebase vuole un accesso più recente si conferma di nuovo e si riprova una volta,
      // così non resta un account senza profilo ("Email già registrata" a chi si iscrive di nuovo).
      const del = async () => { try { await fbUser.delete(); return null; } catch (e) { return (e && e.code) || "x"; } };
      let err = await del();
      if (err === "auth/requires-recent-login") { try { await confirm(); err = await del(); } catch (e) { err = "x"; } }
      if (err && err !== "auth/user-not-found") throw mkErr("delete-failed");
    }
    if (viaSocial && social.signOut) social.signOut().catch(() => {});
    forgetPass();
    local.del("bt-blocked");
    local.del(LAST_KEY); local.del(PROFILE_KEY);
    if (u.aid) local.del("bt-pubprof-" + u.aid);   // profilo pubblico già mandato: con un account nuovo si rimanda
    const ls = storage();
    if (ls) {
      const keys = [];
      for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith("bt_bt-chat-seen-")) keys.push(k); }
      keys.forEach(k => { try { ls.removeItem(k); } catch (e) {} });
    }
    current = null; admin = false; adminKnown = false;
    notify();
  }

  // All'avvio: la sessione salvata da Authentication. Si risolve al primo avviso di onAuthStateChanged (prima di quello
  // currentUser è null anche se c'è una sessione); senza Authentication (niente rete) subito, senza account.
  function start() {
    if (started) return started;
    started = (async () => {
      const auth = await getAuth();
      if (!auth) { current = offlineUser(); notify(); return current; }
      // "Esci" senza rete: la sessione salvata di Firebase si chiude ora.
      if (local.get(LOGOUT_KEY)) { try { await auth.signOut(); local.del(LOGOUT_KEY); } catch (e) {} }
      await new Promise(res => {
        let first = true, triedPass = false;
        auth.onAuthStateChanged(async fbUser => {
          if (busy && !first) return;
          const email = fbUser && fbUser.email ? normEmail(fbUser.email) : null;
          if (email && (!current || current.email !== email || current.offline)) {
            // 14/11: col profilo dell'ultima volta sul telefono l'app parte subito; quello vero arriva dopo (stessa
            // lettura che usa retry(), così chi riprova intanto non ne fa partire un'altra).
            // Senza profilo (iscrizione lasciata a metà, con Google o con email) loadProfile esce: si finisce all'accesso.
            const quick = first && !current ? quickUser(email, fbUser.uid) : null;
            if (quick) {
              current = quick; admin = false; adminKnown = false;
              notify();
              first = false; res();
              const load = loadProfile(email, fbUser.uid);
              const mine = load.finally(() => { if (retrying === mine) retrying = null; });
              retrying = mine;
              await mine.catch(() => {});
              return;
            }
            await loadProfile(email, fbUser.uid);
          }
          else if (!email && current) { current = null; admin = false; adminKnown = false; notify(); }
          else if (first && !email) {
            // 25/11 F1 Pass: dopo una reinstallazione si rientra da soli; l'avviso con l'account arriva subito dopo.
            if (!triedPass) { triedPass = true; if (await passLogin(auth)) return; }
            notify();
          }
          if (first) { first = false; res(); }
        });
      });
      return current;
    })();
    return started;
  }

  // Con il profilo non ancora letto (loaded: false) nome e "Su di te" non si cambiano: si scriverebbe sopra quelli veri.
  async function updateName(name) {
    const nm = String(name || "").trim();
    if (current && current.loaded === false) throw mkErr("not-loaded");
    if (!current || !nm) throw mkErr("empty");
    await dbSet("users", current.email, { name: nm });
    current = { ...current, name: nm, nick: nm };
    notify();
  }
  async function updateAbout(about) {
    if (!current) throw mkErr("not-found");
    if (current.loaded === false) throw mkErr("not-loaded");
    const a = cleanAbout(about);
    if (tooYoung(a)) throw mkErr("too-young");   // come all'iscrizione
    await dbSet("users", current.email, { about: a });
    current = { ...current, about: a };
    notify();
  }

  return {
    login: op(login), register: op(register), resetPassword: op(resetPassword), logout: op(logout), deleteAccount: op(deleteAccount), confirmDelete: op(confirmDelete),
    start, retry, reload, exportData, updateName, updateAbout, keepPass, passAvailable: passOk, idToken, createdAt,
    loginWith: op(loginWith), completeSocial: op(completeSocial), cancelSocial: op(cancelSocial), signInMethod,
    socialAvailable: () => !!(social && social.available && social.available()),
    current: () => current,
    isAdmin: () => !!current && admin,
    // 31/10: rilegge admins/<email> (aprendo il Profilo): un admin nominato con l'app aperta vede subito il pannello.
    refreshAdmin: async () => {
      if (!current || !current.email) return false;
      const was = admin;
      await readAdmin(current.email);
      if (was !== admin) { current = { ...current }; remember(current); notify(); }   // oggetto nuovo: l'app si ridisegna
      return admin;
    },
    onChange(cb) { listeners.push(cb); return () => { const i = listeners.indexOf(cb); if (i >= 0) listeners.splice(i, 1); }; },
  };
}

module.exports = { MIN_AGE, MESSAGES, messageOf, normEmail, createAccount, createDeleteServer, DELETE_API, pwStrength, pwScore, strongPw };
