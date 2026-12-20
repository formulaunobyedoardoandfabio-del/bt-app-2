// 6/12 (Edoardo, "Timeouts"): ogni chiamata del server verso un servizio esterno (Google, Stripe, OpenF1, MET Norway,
// YouTube) ha un tempo massimo. Se il servizio è lento la chiamata si ferma con un errore invece di tenere occupata la
// funzione di Vercel fino al suo limite. Chi passa già un suo `signal` decide da solo.
const TIMEOUT_MS = 10000;
function fetchT(url, opts = {}, ms = TIMEOUT_MS) {
  const o = opts || {};
  if (o.signal || typeof AbortSignal === "undefined" || typeof AbortSignal.timeout !== "function") return fetch(url, o);
  return fetch(url, { ...o, signal: AbortSignal.timeout(ms) });
}
module.exports = { fetchT, TIMEOUT_MS };
