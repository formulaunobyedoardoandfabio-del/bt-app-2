// Aiuti per le funzioni dei pagamenti su Vercel (1/11). I file con "_" davanti non sono indirizzi: solo codice in comune.
// Segreti SOLO nelle variabili di Vercel, mai nell'app né su GitHub:
//   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_PREMIUM, STRIPE_PRICE_COFFEE,
//   FIREBASE_SERVICE_ACCOUNT (il JSON dell'account di servizio scaricato dalla console di Firebase).
// Niente librerie: Stripe e Google si chiamano con fetch, le firme con crypto di Node.
const crypto = require("crypto");
const { fetchT } = require("./net");   // 6/12: chiamate esterne con un tempo massimo

const SITE = "https://bt-app-2.vercel.app";
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const cfgErr = () => Object.assign(new Error("config"), { code: "config" });

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(obj));
}
// Corpo della richiesta così com'è (serve per la firma di Stripe): prima il flusso, poi quello già letto da Vercel.
async function rawBody(req) {
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString("utf8");
  if (typeof req.rawBody === "string") return req.rawBody;
  const chunks = [];
  try { if (req.readable !== false && typeof req[Symbol.asyncIterator] === "function") for await (const c of req) chunks.push(Buffer.from(c)); } catch (e) {}
  if (chunks.length) return Buffer.concat(chunks).toString("utf8");
  const b = req.body;
  if (Buffer.isBuffer(b)) return b.toString("utf8");
  if (typeof b === "string") return b;
  if (b && typeof b === "object") return JSON.stringify(b, null, 2);   // Stripe manda il JSON con 2 spazi
  return "";
}
async function jsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  try { return JSON.parse(await rawBody(req) || "{}"); } catch (e) { return {}; }
}

// ── Stripe ──
// Parametri come li vuole Stripe: { line_items: [{ price }] } → line_items[0][price]=...
function form(obj, pre = "", out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = pre ? `${pre}[${k}]` : k;
    if (typeof v === "object") form(v, key, out);
    else out.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(v)));
  }
  return out.join("&");
}
// Firma degli avvisi di Stripe (intestazione Stripe-Signature: t=..., v1=...): HMAC-SHA256 di "t.corpo"; al massimo 5
// minuti di differenza, così un avviso vecchio rimandato non vale.
function stripeSigOk(payload, header, secret, nowS, tolS = 300) {
  if (!header || !secret) return false;
  let t = null; const v1 = [];
  for (const part of String(header).split(",")) {
    const [k, v] = part.split("=");
    if (k && v && k.trim() === "t") t = v.trim();
    if (k && v && k.trim() === "v1") v1.push(v.trim());
  }
  if (!t || !v1.length || !isFinite(+t) || Math.abs(nowS - +t) > tolS) return false;
  const exp = crypto.createHmac("sha256", secret).update(t + "." + payload, "utf8").digest("hex");
  return v1.some(s => s.length === exp.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(exp)));
}

// ── Google (Firestore con l'account di servizio) ──
const b64u = b => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
// 12/12: i pass di Google per tipo: "fs" (Firestore, notifiche, Authentication) e "play" (API Google Play Developer, per
// controllare gli acquisti fatti nell'APK: api/play-verify.js). Stesso account di servizio.
const SCOPES = {
  fs: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/identitytoolkit",
  play: "https://www.googleapis.com/auth/androidpublisher",
};
function createGoogle({ fetchImpl = fetchT, env = process.env, now = () => Date.now() } = {}) {
  let sa = null;
  const toks = {};
  function account() {
    if (sa) return sa;
    let a = null;
    try { a = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || ""); } catch (e) { a = null; }
    if (!a || !a.client_email || !a.private_key || !a.project_id) throw cfgErr();
    sa = a;
    return sa;
  }
  async function token(kind = "fs") {
    const c = toks[kind];
    if (c && now() < c.exp - 60000) return c.tok;
    const a = account(), iat = Math.floor(now() / 1000);
    const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const claim = b64u(JSON.stringify({ iss: a.client_email, scope: SCOPES[kind] || SCOPES.fs, aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600 }));
    const sig = crypto.createSign("RSA-SHA256").update(head + "." + claim).sign(a.private_key);
    const r = await fetchImpl("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + claim + "." + b64u(sig) }).toString() });
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    if (!r.ok || !j || !j.access_token) throw Object.assign(new Error("google-auth"), { code: "auth" });
    toks[kind] = { tok: j.access_token, exp: now() + (Number(j.expires_in) || 3600) * 1000 };
    return j.access_token;
  }
  const val = v => (v === null || v === undefined ? { nullValue: null }
    : v instanceof Date ? { timestampValue: v.toISOString() }   // 12/12 revisione A: stripeEvents.expireAt (TTL)
    : typeof v === "boolean" ? { booleanValue: v }
    : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
    : { stringValue: String(v) });
  // Cambia solo questi campi di users/<email>, e solo se l'account c'è: un pagamento non crea mai account nuovi.
  // 12/12: con updateTime (letto con getDocMeta) scrive solo se il documento è ancora quello letto; se intanto è cambiato
  // { ok: false, reason: "changed" } e si rilegge (avvisi di Stripe in ordine, api/stripe-webhook.js).
  // 12/12 revisione A: "changed" solo se Firestore risponde FAILED_PRECONDITION; ogni altro errore è { reason: "error" }.
  // I valori possono essere anche oggetti (i campi stripe e play).
  async function patchUser(email, fields, { updateTime = null } = {}) {
    const a = account(), keys = Object.keys(fields);
    const pre = updateTime ? "currentDocument.updateTime=" + encodeURIComponent(updateTime) : "currentDocument.exists=true";
    const q = keys.map(k => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&") + "&" + pre;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(a.project_id)}/databases/(default)/documents/users/${encodeURIComponent(email)}?${q}`;
    const r = await fetchImpl(url, { method: "PATCH", headers: { Authorization: "Bearer " + await token(), "Content-Type": "application/json" }, body: JSON.stringify({ fields: Object.fromEntries(keys.map(k => [k, dval(fields[k])])) }) });
    if (r.status === 404) return { ok: false, reason: "no-user" };
    if (r.ok) return { ok: true, status: r.status };
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    if (updateTime && j && j.error && j.error.status === "FAILED_PRECONDITION") return { ok: false, reason: "changed", status: r.status };
    return { ok: false, reason: "error", status: r.status };
  }
  // ── Notifiche push (13/11, api/push.js) ──
  const base = () => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(account().project_id)}/databases/(default)/documents`;
  const auth = async () => ({ Authorization: "Bearer " + await token(), "Content-Type": "application/json" });
  // Valore di Firestore → valore normale (bastano testi, numeri, sì/no, elenchi e oggetti).
  const unval = v => (!v || typeof v !== "object" ? null
    : "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue
    : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? v.timestampValue : "arrayValue" in v ? ((v.arrayValue && v.arrayValue.values) || []).map(unval)
    : "mapValue" in v ? Object.fromEntries(Object.entries((v.mapValue && v.mapValue.fields) || {}).map(([k, x]) => [k, unval(x)])) : null);
  // L'elenco di shared/<doc> (campo __arr, come lo scrive l'app con arrayUnion).
  async function getShared(doc) {
    const r = await fetchImpl(`${base()}/shared/${encodeURIComponent(doc)}`, { headers: await auth() });
    if (r.status === 404) return [];
    if (!r.ok) throw Object.assign(new Error("firestore"), { code: "firestore" });
    const j = await r.json();
    const arr = unval(j && j.fields && j.fields.__arr);
    return Array.isArray(arr) ? arr : [];
  }
  // Prenota pushlog/<id>: riesce solo la prima volta (se c'è già Firestore risponde 409).
  async function claim(id, data = {}) {
    const fields = Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)]));
    const r = await fetchImpl(`${base()}/pushlog?documentId=${encodeURIComponent(id)}`, { method: "POST", headers: await auth(), body: JSON.stringify({ fields }) });
    if (r.status === 409) return false;
    if (!r.ok) throw Object.assign(new Error("firestore"), { code: "firestore" });
    return true;
  }
  async function release(id) { await fetchImpl(`${base()}/pushlog/${encodeURIComponent(id)}`, { method: "DELETE", headers: await auth() }); }
  async function fcm(msg) {
    const r = await fetchImpl(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account().project_id)}/messages:send`, { method: "POST", headers: await auth(), body: JSON.stringify(msg) });
    return { ok: !!r.ok, status: r.status };
  }
  // ── 25/11 F1 Pass e codice promo dei nuovi account (api/f1pass.js, api/promo.js); scope identitytoolkit in token() ──
  const fieldsOf = data => Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)]));
  // Documento <col>/<id>: i campi come valori normali, null se non c'è. getDocMeta: { data, updateTime } (12/12, per
  // scrivere solo se nel frattempo non è cambiato: patchUser con updateTime).
  async function getDocMeta(col, id) {
    const r = await fetchImpl(`${base()}/${col}/${encodeURIComponent(id)}`, { headers: await auth() });
    if (r.status === 404) return null;
    if (!r.ok) throw Object.assign(new Error("firestore"), { code: "firestore" });
    const j = await r.json();
    return { data: Object.fromEntries(Object.entries((j && j.fields) || {}).map(([k, x]) => [k, unval(x)])), updateTime: (j && j.updateTime) || null };
  }
  async function getDoc(col, id) { const d = await getDocMeta(col, id); return d ? d.data : null; }
  // Scrive (o riscrive) <col>/<id> con questi campi semplici.
  async function putDoc(col, id, data) {
    const r = await fetchImpl(`${base()}/${col}/${encodeURIComponent(id)}`, { method: "PATCH", headers: await auth(), body: JSON.stringify({ fields: fieldsOf(data) }) });
    if (!r.ok) throw Object.assign(new Error("firestore"), { code: "firestore" });
    return true;
  }
  // Crea <col>/<id> solo se non c'è: false se c'era già (Firestore risponde 409).
  async function createDoc(col, id, data) {
    const r = await fetchImpl(`${base()}/${col}?documentId=${encodeURIComponent(id)}`, { method: "POST", headers: await auth(), body: JSON.stringify({ fields: fieldsOf(data) }) });
    if (r.status === 409) return false;
    if (!r.ok) throw Object.assign(new Error("firestore"), { code: "firestore" });
    return true;
  }
  async function delDoc(col, id) {
    const r = await fetchImpl(`${base()}/${col}/${encodeURIComponent(id)}`, { method: "DELETE", headers: await auth() });
    return r.ok || r.status === 404;
  }
  // Account di Authentication, dal gettone dell'app (idToken) o dall'uid: { uid, email, created, disabled } o null.
  async function lookup(sel) {
    const r = await fetchImpl(`https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(account().project_id)}/accounts:lookup`, { method: "POST", headers: await auth(), body: JSON.stringify(sel) });
    if (r.status === 400) return null;   // gettone scaduto o falso
    if (!r.ok) throw Object.assign(new Error("auth-lookup"), { code: "auth" });
    const j = await r.json(), u = j && Array.isArray(j.users) ? j.users[0] : null;
    if (!u || !u.localId) return null;
    return { uid: u.localId, email: u.email ? String(u.email).toLowerCase() : null, created: Number(u.createdAt) || 0, disabled: !!u.disabled };
  }
  const userOfToken = idToken => (typeof idToken === "string" && idToken.length > 20 && idToken.length < 5000 ? lookup({ idToken }) : Promise.resolve(null));
  const userOfUid = uid => lookup({ localId: [String(uid)] });
  // Gettone personalizzato di Firebase (auth.signInWithCustomToken), firmato con la chiave dell'account di servizio:
  // vale un'ora.
  function customToken(uid) {
    const a = account(), iat = Math.floor(now() / 1000);
    const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const body = b64u(JSON.stringify({ iss: a.client_email, sub: a.client_email, aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit", iat, exp: iat + 3600, uid: String(uid) }));
    const sig = crypto.createSign("RSA-SHA256").update(head + "." + body).sign(a.private_key);
    return head + "." + body + "." + b64u(sig);
  }
  // Impronta segreta (HMAC con la chiave privata): l'ID del telefono non si salva mai in chiaro.
  const secretHash = (kind, v) => crypto.createHmac("sha256", account().private_key).update(kind + ":" + String(v)).digest("hex");
  // ── 12/12 Eliminazione dell'account (api/delete-account.js) ──
  const fsErr = () => Object.assign(new Error("firestore"), { code: "firestore" });
  // Come val, ma anche elenchi e oggetti (il membro di una lega).
  const dval = v => (Array.isArray(v) ? { arrayValue: { values: v.map(dval) } }
    : v && typeof v === "object" ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dval(x)])) } } : val(v));
  // Documenti di <col> con field == value: [{ id, data }]. field può essere un percorso "a.b.c"; con op "IN" value è un
  // elenco (12/12 revisione: le leghe di cui si è membri, "members.<aid>.gone" IN [true, false]).
  async function queryDocs(col, field, value, limit = 300, op = "EQUAL") {
    const r = await fetchImpl(`${base()}:runQuery`, { method: "POST", headers: await auth(), body: JSON.stringify({ structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op, value: dval(value) } }, limit } }) });
    if (!r.ok) throw fsErr();
    const j = await r.json();
    return (Array.isArray(j) ? j : []).filter(x => x && x.document && x.document.name)
      .map(x => ({ id: String(x.document.name).split("/").pop(), data: Object.fromEntries(Object.entries(x.document.fields || {}).map(([k, v]) => [k, unval(v)])) }));
  }
  // Toglie dall'elenco <col>/<id>.<field> gli elementi per cui drop(x) è vero, in una sola scrittura (removeAllFromArray coi
  // valori esatti appena letti): un elemento aggiunto intanto da un altro telefono resta. drop(x, tutti) riceve anche
  // l'elenco intero. Quanti ne ha tolti.
  async function pullFromArray(col, id, field, drop) {
    const r = await fetchImpl(`${base()}/${col}/${encodeURIComponent(id)}`, { headers: await auth() });
    if (r.status === 404) return 0;
    if (!r.ok) throw fsErr();
    const j = await r.json(), f = j && j.fields && j.fields[field];
    const raw = (f && f.arrayValue && f.arrayValue.values) || [], all = raw.map(unval);
    const out = raw.filter((v, i) => { try { return !!drop(all[i], all); } catch (e) { return false; } });
    if (!out.length) return 0;
    const w = await fetchImpl(`${base()}:commit`, { method: "POST", headers: await auth(), body: JSON.stringify({ writes: [{ transform: { document: j.name, fieldTransforms: [{ fieldPath: field, removeAllFromArray: { values: out } }] } }] }) });
    if (!w.ok) throw fsErr();
    return out.length;
  }
  // Cambia solo questi campi (anche percorsi "a.b") di <col>/<id>, se il documento c'è: false se non c'è.
  async function patchDoc(col, id, data) {
    const fields = {};
    for (const [path, v] of Object.entries(data)) {
      const parts = path.split(".");
      let at = fields;
      parts.slice(0, -1).forEach(p => { at[p] = at[p] || { mapValue: { fields: {} } }; at = at[p].mapValue.fields; });
      at[parts[parts.length - 1]] = dval(v);
    }
    const q = Object.keys(data).map(k => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&") + "&currentDocument.exists=true";
    const r = await fetchImpl(`${base()}/${col}/${encodeURIComponent(id)}?${q}`, { method: "PATCH", headers: await auth(), body: JSON.stringify({ fields }) });
    if (r.status === 404) return false;
    if (!r.ok) throw fsErr();
    return true;
  }
  // 13/12 (api/enzo-ai.js): contatore <col>/<id>.<field> + 1 in una sola scrittura (increment di Firestore, crea il
  // documento se non c'è); il valore nuovo.
  async function bump(col, id, field = "n") {
    const name = `projects/${account().project_id}/databases/(default)/documents/${col}/${id}`;
    const r = await fetchImpl(`${base()}:commit`, { method: "POST", headers: await auth(), body: JSON.stringify({ writes: [{ transform: { document: name, fieldTransforms: [{ fieldPath: field, increment: { integerValue: "1" } }] } }] }) });
    if (!r.ok) throw fsErr();
    const j = await r.json(), tr = j && j.writeResults && j.writeResults[0] && j.writeResults[0].transformResults;
    const v = Number(unval(tr && tr[0]));
    if (!Number.isFinite(v)) throw fsErr();
    return v;
  }
  // 19/12 (api/gp-vote.js): in UNA sola scrittura (:commit) somma i numeri di deltas ({ "a.b.c": +1 | -1 | ... },
  // increment di Firestore; crea <col>/<id> se non c'è) e, se c'è put { col, id, data, updateTime }, riscrive tutto
  // put.col/put.id con data, ma solo se è ancora quello letto (updateTime; null = solo se non c'era).
  // { ok: true } o { ok: false, reason: "changed" } (put cambiato intanto: si rilegge e si riprova).
  const fpath = p => String(p).split(".").map(s => (/^[A-Za-z_][A-Za-z_0-9]*$/.test(s) ? s : "`" + s.replace(/[`\\]/g, "\\$&") + "`")).join(".");
  async function incr(col, id, deltas, { put = null } = {}) {
    const name = (c, i) => `projects/${account().project_id}/databases/(default)/documents/${c}/${i}`;
    const writes = [];
    if (put) writes.push({ update: { name: name(put.col, put.id), fields: Object.fromEntries(Object.entries(put.data).map(([k, x]) => [k, dval(x)])) }, currentDocument: put.updateTime ? { updateTime: put.updateTime } : { exists: false } });
    const tr = Object.entries(deltas || {}).filter(([, v]) => Number.isInteger(v) && v !== 0).map(([p, v]) => ({ fieldPath: fpath(p), increment: { integerValue: String(v) } }));
    if (tr.length) writes.push({ transform: { document: name(col, id), fieldTransforms: tr } });
    if (!writes.length) return { ok: true };
    const r = await fetchImpl(`${base()}:commit`, { method: "POST", headers: await auth(), body: JSON.stringify({ writes }) });
    if (r.ok) return { ok: true };
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    const st = j && j.error && j.error.status;
    if (put && (r.status === 409 || st === "FAILED_PRECONDITION" || st === "ALREADY_EXISTS" || st === "ABORTED")) return { ok: false, reason: "changed" };
    throw fsErr();
  }
  // Toglie l'account da Authentication (come l'Admin SDK): true anche se non c'era più.
  async function deleteAuthUser(uid) {
    const r = await fetchImpl(`https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(account().project_id)}/accounts:delete`, { method: "POST", headers: await auth(), body: JSON.stringify({ localId: String(uid) }) });
    if (r.ok) return true;
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    if (r.status === 400 && /USER_NOT_FOUND/.test(JSON.stringify(j || {}))) return true;
    throw Object.assign(new Error("auth-delete"), { code: "auth" });
  }
  // ── 12/12 Google Play (api/play-verify.js): API Google Play Developer v3, path dopo applications/ ──
  // { ok, status, json } (json null se la risposta è vuota, come per acknowledge).
  async function playApi(path, { method = "GET", body = null } = {}) {
    const r = await fetchImpl("https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + path, { method, headers: { Authorization: "Bearer " + await token("play"), "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    return { ok: !!r.ok, status: r.status, json: j };
  }
  return { token, patchUser, getShared, claim, release, fcm, getDoc, getDocMeta, putDoc, createDoc, delDoc, userOfToken, userOfUid, customToken, secretHash, queryDocs, pullFromArray, patchDoc, bump, incr, deleteAuthUser, playApi };
}

// ── 12/12 revisione A: il Premium da più fonti ──
// Stripe (sito) e Google Play (APK) hanno ciascuno i suoi campi in users/<email>, scritti solo dal server:
//   stripe: { subs: { <id abbonamento>: { status, until, plan, at } }, customerId }   (at = created dell'ultimo avviso, ms)
//   play:   { status: "active" | "inactive", until, plan, productId, key, checkedAt }   (riassunto di playPurchases/<key>)
// isPremium, premiumSource, premiumUntil e plan (quelli che legge l'app) si ricalcolano da tutte le fonti a ogni
// scrittura del server: Premium se almeno una fonte è attiva; premiumUntil = la scadenza più lontana.
const STRIPE_ON = ["active", "trialing", "past_due"];   // past_due: Stripe sta ancora riprovando la carta
const PLANS = ["stagione", "mese"];
// Account scritti prima della revisione (solo i campi piatti): si leggono come una fonte sola.
function stripeOf(d) {
  const s = d && d.stripe;
  if (s && typeof s === "object" && s.subs && typeof s.subs === "object") return { subs: s.subs, customerId: s.customerId || null };
  const subs = {};
  if (d && d.stripeSubscriptionId) subs[d.stripeSubscriptionId] = { status: d.isPremium === true && d.premiumSource !== "play" && d.premiumSource !== "legacy" ? "active" : "canceled", until: (d.premiumSource === "stripe" && Number(d.premiumUntil)) || null, plan: d.plan || "stagione", at: Number(d.stripeEventAt) || 0 };
  return { subs, customerId: (d && d.stripeCustomerId) || null };
}
function playOf(d, now) {
  if (d && d.play && typeof d.play === "object") return d.play;
  if (d && d.premiumSource === "play") return { status: d.isPremium === true && Number(d.premiumUntil) > now ? "active" : "inactive", until: Number(d.premiumUntil) || null, plan: d.plan || "stagione" };
  return null;
}
// 12/12 revisione B: Premium della 1.0 spostato dall'admin (api/premium-migrate.js): legacyPremium: { at }, attivo e
// senza scadenza (premiumSource "legacy", premiumUntil null), e vince sulle altre fonti.
function premiumOf(d, now) {
  if (d && ((d.legacyPremium && typeof d.legacyPremium === "object") || d.premiumSource === "legacy")) return { isPremium: true, premiumSource: "legacy", premiumUntil: null, plan: PLANS.includes(d.plan) ? d.plan : "stagione" };
  const srcs = Object.values(stripeOf(d).subs).filter(s => s && typeof s === "object")
    .map(s => ({ source: "stripe", on: STRIPE_ON.includes(s.status), until: Number(s.until) || null, plan: s.plan }));
  const p = playOf(d, now);
  if (p) srcs.push({ source: "play", on: p.status === "active" && Number(p.until) > now, until: Number(p.until) || null, plan: p.plan });
  const on = srcs.filter(s => s.on), pool = on.length ? on : srcs;
  const best = pool.slice().sort((a, b) => (b.until || 0) - (a.until || 0))[0] || null;
  const untils = pool.map(s => s.until).filter(Boolean);
  return { isPremium: on.length > 0, premiumSource: best ? best.source : null, premiumUntil: untils.length ? Math.max(...untils) : null, plan: best && PLANS.includes(best.plan) ? best.plan : "stagione" };
}
// Legge users/<email>, change(dati) → { fields } (i campi della propria fonte) o { skip }, e scrive quei campi più quelli
// ricalcolati, solo se l'account è ancora quello letto (updateTime); se intanto è cambiato rilegge (3 volte, poi "busy").
// change si richiama a ogni giro, così quello che chiede fuori (Stripe, Google Play) è sempre dopo l'ultima lettura.
async function writePremium(G, email, change, now = () => Date.now()) {
  for (let i = 0; i < 3; i++) {
    const d = await G.getDocMeta("users", email);
    if (!d) return { ok: false, reason: "no-user" };
    const c = await change(d.data);
    if (!c || c.skip) return { ok: false, skip: (c && c.skip) || "none" };
    const fields = { ...c.fields, ...premiumOf({ ...d.data, ...c.fields }, now()) };
    const r = await G.patchUser(email, fields, { updateTime: d.updateTime });
    if (r.reason !== "changed") return { ...r, fields };
  }
  return { ok: false, reason: "busy" };
}

module.exports = { SITE, EMAIL, send, rawBody, jsonBody, form, stripeSigOk, createGoogle, cfgErr, STRIPE_ON, PLANS, stripeOf, premiumOf, writePremium };
