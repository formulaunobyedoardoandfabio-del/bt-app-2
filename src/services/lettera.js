// Lettera a Babbo Natale (5/12, Natale 2026): un documento per lettera, shared/bt-lettera-<id> =
// {id, text, sign, user, name?, date, year}, con user = email dell'account oppure "anonimo" (come i feedback).
// Chi elimina l'account cancella le sue lettere (cleanupFor, in ACCOUNT_CLEANUPS).
const FB = require("./firebase");
const C = require("./compat");

const PREFIX = "bt-lettera-";
const TEXT_MAX = 600, SIGN_MAX = 40, TEXT_MIN = 3;
const LETTERA_MSG = {
  offline: "Lettera non spedita: controlla la connessione e riprova.",
  // 13/12 (QA 4): tempo scaduto senza rete. Firestore tiene la scrittura e la manda quando la rete torna; rispedendo si
  // riscrive la stessa lettera (stesso id), quindi ne resta una sola.
  queued: "Senza rete: la lettera parte appena torna la connessione. Puoi rispedirla: ne arriva una sola.",
  text: "Scrivi almeno un desiderio per spedirla.",
};
const mkErr = code => Object.assign(new Error(LETTERA_MSG[code] || code), { code });

function createLettera({ ss = FB.ss, dbQuery = FB.dbQuery, dbDelete = FB.dbDelete, now = () => Date.now() } = {}) {
  // id: quello della stessa lettera se si riprova dopo un "offline" (la scrittura di prima può arrivare lo stesso quando
  // torna la rete: con lo stesso id resta una lettera sola).
  async function send({ text = "", sign = "", email = "", name = "", id = null } = {}) {
    const body = String(text || "").trim().slice(0, TEXT_MAX);
    if (body.length < TEXT_MIN) throw mkErr("text");
    const d = new Date(now());
    const letter = {
      id: id && /^[A-Za-z0-9_-]{4,40}$/.test(String(id)) ? String(id) : C.uid(),
      text: body,
      sign: String(sign || "").trim().slice(0, SIGN_MAX),
      user: email || "anonimo",
      ...(email && name ? { name: String(name).trim().slice(0, 24) } : {}),
      date: d.toISOString(),
      year: d.getUTCFullYear(),
    };
    try { await ss(PREFIX + letter.id, letter, true); }
    catch (e) { throw mkErr(e && e.code === "timeout" ? "queued" : "offline"); }
    return letter;
  }
  // Eliminazione dell'account: i documenti shared con user == email e il nome che comincia per bt-lettera-.
  async function cleanupFor(u) {
    if (!u || !u.email) return;
    const docs = await dbQuery("shared", "user", u.email);
    await Promise.all(docs.filter(d => String(d.id).startsWith(PREFIX)).map(d => dbDelete("shared", d.id)));
  }
  return { send, cleanupFor };
}

module.exports = { LETTERA_MSG, TEXT_MAX, createLettera };
