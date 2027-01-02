// Salvataggio dei minigiochi del Garage (2/1/2027): prima sul telefono, poi (se c'è) su un servizio remoto.
// Interfaccia di remote, per un futuro cloud: { load(): Promise<dati|null>, save(dati): Promise }. Oggi l'app non lo
// passa: tutto resta sul telefono. Dati: { at, circuit, cross, lights }, uno spazio (who) per ogni account.
// Stato: "saved" | "saving" | "error" (telefono pieno o memoria spenta).
const DELAY = 150;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const keyOf = who => "bt-games-" + (who || "ospite");

function createStore({ who = null, storage = typeof localStorage !== "undefined" ? localStorage : null, remote = null, now = Date.now, delay = DELAY } = {}) {
  const key = keyOf(who), subs = new Set();
  let status = "saved", timer = null;
  const read = () => { try { const v = JSON.parse(storage.getItem(key)); return isObj(v) ? v : {}; } catch (e) { return {}; } };
  let data = read();
  const tell = s => { status = s; subs.forEach(fn => fn()); };
  const write = () => { try { storage.setItem(key, JSON.stringify(data)); return true; } catch (e) { return false; } };
  const flush = () => {
    if (!timer) return Promise.resolve();
    clearTimeout(timer); timer = null;
    const ok = write();
    if (!remote) { tell(ok ? "saved" : "error"); return Promise.resolve(); }
    const sent = data.at;
    return Promise.resolve().then(() => remote.save(data)).then(() => { if (!timer && data.at === sent) tell(ok ? "saved" : "error"); }, () => { if (!timer) tell("error"); });
  };
  return {
    get: part => data[part],
    status: () => status,
    subscribe: fn => { subs.add(fn); return () => subs.delete(fn); },
    set(part, value) {
      data = { ...data, [part]: value, at: now() };
      clearTimeout(timer); timer = setTimeout(flush, delay);
      tell("saving");
    },
    flush,
    // Con un cloud: vince la copia più recente.
    sync: () => (remote ? Promise.resolve(remote.load()).then(r => { if (isObj(r) && (r.at || 0) > (data.at || 0)) { data = r; write(); tell(status); } }) : Promise.resolve()),
  };
}

// Eliminando l'account si tolgono dal telefono anche i suoi giochi.
const forget = (who, storage = localStorage) => { try { storage.removeItem(keyOf(who)); } catch (e) { /* niente memoria, niente da togliere */ } };

module.exports = { createStore, keyOf, forget };
