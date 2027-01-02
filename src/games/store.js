// Salvataggio dei minigiochi del Garage (2/1/2027): prima sul telefono, poi nell'account.
// L'account passa da due porte: `initial` (la copia dell'account quando il gioco si apre) e `push(dati)` (manda tutti i
// dati; chi la riceve li unisce con src/games/sync.js e li salva). Senza `push` (ospite) resta tutto sul telefono.
// Dati: vedi sync.js. Uno spazio (who) per ogni account. Stato del telefono: "saved" | "saving" | "error" (memoria piena).
const { clean, merge, same } = require("./sync");
const DELAY = 150, PUSH_DELAY = 4000;   // all'account al massimo ogni 4 secondi: nel cruciverba si salva a ogni lettera
const DEVICE = "bt-games-dev";
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const keyOf = who => "bt-games-" + (who || "ospite");

// Nome di questo telefono nelle statistiche che si sommano.
function deviceOf(storage) {
  const fresh = "d" + Math.random().toString(36).slice(2, 10);
  try { const d = storage.getItem(DEVICE); if (d) return d; storage.setItem(DEVICE, fresh); } catch (e) { /* senza memoria vale per questa volta */ }
  return fresh;
}

function createStore({ who = null, storage = typeof localStorage !== "undefined" ? localStorage : null, initial = null, push = null, now = Date.now, delay = DELAY, pushDelay = PUSH_DELAY } = {}) {
  const key = keyOf(who), subs = new Set();
  let status = "saved", timer = null, pushTimer = null;
  const read = () => { try { const v = JSON.parse(storage.getItem(key)); return isObj(v) ? clean(v) : {}; } catch (e) { return {}; } };
  let data = read();
  const write = () => { try { storage.setItem(key, JSON.stringify(data)); return true; } catch (e) { return false; } };
  const tell = s => { status = s; subs.forEach(fn => fn()); };
  // Copia dell'account: si unisce a quella del telefono, nessuna delle due si perde.
  const absorb = other => { const next = merge(data, other); if (same(next, data)) return; data = next; write(); };
  if (isObj(initial)) absorb(initial);
  const phone = () => { if (!timer) return; clearTimeout(timer); timer = null; tell(write() ? "saved" : "error"); };
  const send = () => { clearTimeout(pushTimer); pushTimer = null; if (push) push(data); };
  return {
    device: deviceOf(storage),
    get: part => data[part],
    status: () => status,
    subscribe: fn => { subs.add(fn); return () => subs.delete(fn); },
    set(part, value) {
      data = { ...data, [part]: value, at: now() };
      clearTimeout(timer); timer = setTimeout(phone, delay);
      if (push && !pushTimer) pushTimer = setTimeout(send, pushDelay);
      tell("saving");
    },
    absorb,
    send,
    // Uscendo dal gioco o mettendo via l'app: subito tutto, telefono e account.
    flush() { phone(); if (pushTimer) send(); },
  };
}

// Eliminando l'account si tolgono dal telefono anche i suoi giochi.
const forget = (who, storage = localStorage) => { try { storage.removeItem(keyOf(who)); } catch (e) { /* niente memoria, niente da togliere */ } };

module.exports = { createStore, keyOf, forget };
