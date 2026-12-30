// 30/12 (Edoardo): il Fanta Oscar (scheda Leghe della pagina FANTA) dura due settimane dalla fine dell'ultima gara.
// - pre: stagione in corso → niente Oscar
// - oscar: dalla fine dell'ultima gara, per OSCAR_DAYS giorni → Fanta Oscar
// - expired: dopo → niente (nessun componente montato)
// Fine stagione = partenza dell'ultima gara + 3 ore (come seasonOver in src/logic/offseason.js).
// Prove in test/unit/delta-points.test.js.

const DAY = 864e5, RACE_END = 3 * 3600e3;
const SEASONAL = { oscarDays: 14 };
const SLOTS = ["pre", "oscar", "expired"];

/** Fine della stagione in ms (null se il calendario non c'è o non è completo). */
function seasonEndMs(races, startMs) {
  const t = (races || []).map(startMs).filter(Number.isFinite);
  return t.length > 0 && t.length === (races || []).length ? Math.max(...t) + RACE_END : null;
}

/**
 * Stato dello slot. now: Date o ms; config: { seasonEnd (ms o null), oscarDays, override }.
 * Senza fine stagione nota: 'pre'. override (solo per le prove in sviluppo) vince se è uno stato valido.
 * @returns {'pre' | 'oscar' | 'expired'}
 */
function resolveSeasonalSlot(now, { seasonEnd = null, oscarDays = SEASONAL.oscarDays, override = null } = {}) {
  if (override && SLOTS.includes(override)) return override;
  const t = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(seasonEnd) || !Number.isFinite(t) || t < seasonEnd) return "pre";
  return t < seasonEnd + oscarDays * DAY ? "oscar" : "expired";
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
