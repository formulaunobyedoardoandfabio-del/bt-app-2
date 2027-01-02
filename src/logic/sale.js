// Sconto del Premium comandato da Firebase (25/11, Edoardo: "la possibilità facile di modificare il prezzo del premium e
// gli sconti, visibili anche nell'app, es. -50%"). Documento shared/bt-sconto (Pannello admin → PROMO, o a mano nella
// console di Firebase):
//   { on: true, offer: "sconto50", name: "Sconto di Natale", pct: 50, until: <ms, 0 = senza fine> }
// Google Play fa pagare SOLO i prezzi di Play Console: offer è l'id di un'offerta del piano Stagione creata là. L'app
// mostra lo sconto solo se Play le dà davvero il prezzo di quell'offerta, e la percentuale si calcola dai due prezzi
// veri (pct serve solo se Play non dà i numeri). Così sullo schermo non c'è mai uno sconto che Google non applica.
(function (root) {
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const OFFER_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;   // regole degli id delle offerte di Play Console
  const DEFAULT = { on: false, offer: "", name: "", pct: 0, until: 0 };
  function cleanSale(v) {
    if (!isObj(v)) return { ...DEFAULT };
    const offer = typeof v.offer === "string" ? v.offer.trim().toLowerCase() : "";
    const name = typeof v.name === "string" ? v.name.replace(/\s+/g, " ").trim().slice(0, 40) : "";
    const pct = typeof v.pct === "number" && isFinite(v.pct) ? Math.max(0, Math.min(90, Math.round(v.pct))) : 0;
    const until = typeof v.until === "number" && isFinite(v.until) && v.until > 0 ? v.until : 0;
    return { on: v.on === true && OFFER_RE.test(offer), offer: OFFER_RE.test(offer) ? offer : "", name, pct, until };
  }
  // Sconto acceso adesso: { id, name, pct } come quello delle feste (holidays.saleOf), o null.
  function activeSale(v, now = Date.now()) {
    const s = cleanSale(v);
    if (!s.on || (s.until && now > s.until)) return null;
    return { id: s.offer, name: s.name, pct: s.pct, until: s.until };
  }
  // Percentuale vera dai prezzi di Play (numeri), arrotondata; null se non si può.
  function realPct(full, sale) {
    if (!(typeof full === "number" && typeof sale === "number" && isFinite(full) && isFinite(sale) && full > 0 && sale > 0 && sale < full)) return null;
    const p = Math.round((1 - sale / full) * 100);
    return p >= 1 ? p : null;
  }
  const api = { OFFER_RE, cleanSale, activeSale, realPct };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BtSale = api;
})(typeof window !== "undefined" ? window : this);
