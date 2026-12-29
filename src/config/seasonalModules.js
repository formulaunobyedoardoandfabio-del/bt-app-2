// 30/12 (Edoardo): lo slot della pagina FANTA dove sta il Fanta Oscar si alterna con la "Classifica B&T" (Delta Points).
// - pre: stagione in corso → Classifica B&T
// - oscar: dalla fine dell'ultima gara, per OSCAR_DAYS giorni → Fanta Oscar (la Classifica B&T non c'è)
// - delta_return: i DELTA_DAYS giorni dopo → di nuovo la Classifica B&T
// - expired: dopo → niente nello slot (nessun componente montato)
// Fine stagione = partenza dell'ultima gara + 3 ore (come seasonOver in src/logic/offseason.js).
// Prove in test/unit/seasonal-slot.test.js.

const DAY = 864e5, RACE_END = 3 * 3600e3;
const SEASONAL = { oscarDays: 14, deltaDays: 14 };
const SLOTS = ["pre", "oscar", "delta_return", "expired"];

/** Fine della stagione in ms (null se il calendario non c'è o non è completo). */
function seasonEndMs(races, startMs) {
  const t = (races || []).map(startMs).filter(Number.isFinite);
  return t.length > 0 && t.length === (races || []).length ? Math.max(...t) + RACE_END : null;
}

/**
 * Stato dello slot. now: Date o ms; config: { seasonEnd (ms o null), oscarDays, deltaDays, override }.
 * Senza fine stagione nota: 'pre'. override (solo per le prove in sviluppo) vince se è uno stato valido.
 * @returns {'pre' | 'oscar' | 'delta_return' | 'expired'}
 */
function resolveSeasonalSlot(now, { seasonEnd = null, oscarDays = SEASONAL.oscarDays, deltaDays = SEASONAL.deltaDays, override = null } = {}) {
  if (override && SLOTS.includes(override)) return override;
  const t = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(seasonEnd) || !Number.isFinite(t) || t < seasonEnd) return "pre";
  if (t < seasonEnd + oscarDays * DAY) return "oscar";
  if (t < seasonEnd + (oscarDays + deltaDays) * DAY) return "delta_return";
  return "expired";
}

/** Forzatura per provarlo in sviluppo: ?slot=oscar nell'indirizzo o localStorage "bt-slot". Mai nella versione pubblicata. */
function devSlotOverride() {
  try {
    if (typeof process === "undefined" || !process.env || process.env.NODE_ENV === "production") return null;
    const q = new URLSearchParams(window.location.search).get("slot");
    const v = q || window.localStorage.getItem("bt-slot");
    return SLOTS.includes(v) ? v : null;
  } catch (e) { return null; }
}

module.exports = { SEASONAL, SLOTS, seasonEndMs, resolveSeasonalSlot, devSlotOverride };
