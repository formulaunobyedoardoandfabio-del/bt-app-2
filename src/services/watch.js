// Diretta accanto (2/1/2027, Edoardo: "collegare F1 TV o Sky e scegliere cosa guardare della diretta").
// I video di F1 TV e di Sky sono protetti (Widevine, PlayReady) e le condizioni di F1 TV vietano di inserirli in altri
// servizi (punto 9.2(m)): Sector 4 non li mostra. Apre la loro app, o il sito, nell'altra metà dello schermo con il
// plugin nativo BtWatch (resources/android-watch); la camera (cockpit, casco, più riquadri) si sceglie dentro F1 TV.
// Nel sito (niente plugin) si apre il loro sito in una scheda nuova.
const PROVIDERS = [
  { id: "f1tv", name: "F1 TV", pkg: "com.formulaone.production", url: "https://f1tv.formula1.com", cams: true,
    note: "Onboard, camera sul casco e più riquadri insieme (F1 TV Pro e Premium)" },
  { id: "skygo", name: "Sky Go", pkg: "it.sky.anywhere", url: "https://www.sky.it/skygo", note: "Per chi ha l'abbonamento Sky" },
  { id: "now", name: "NOW", pkg: null, url: "https://www.nowtv.it", note: "Lo streaming di Sky senza contratto" },
];
const LAST_KEY = "bt-watch-last";

// Quali app ci sono sul telefono: elenco dei package, oppure null se non si può sapere (sito, plugin assente).
async function installed(plugin) {
  if (!plugin || typeof plugin.apps !== "function") return null;
  try {
    const r = await plugin.apps({ packages: PROVIDERS.filter(p => p.pkg).map(p => p.pkg) });
    return r && Array.isArray(r.installed) ? r.installed.filter(x => typeof x === "string") : [];
  } catch (e) { return null; }
}

// Ordine della scheda: l'ultima scelta in cima, poi quelle installate, poi le altre (ordine di PROVIDERS).
function ordered(inst, last) {
  const has = p => !!(p.pkg && Array.isArray(inst) && inst.includes(p.pkg));
  const rank = p => (p.id === last ? 0 : has(p) ? 1 : 2);
  return PROVIDERS.map((p, i) => ({ ...p, installed: has(p), i })).sort((a, b) => rank(a) - rank(b) || a.i - b.i).map(({ i, ...p }) => p);
}

// Apre: col plugin l'app (o il sito) accanto a Sector 4; senza, il sito in una scheda nuova.
// Risposta: { ok, how: "app" | "web", split } (split: Android ha potuto dividere lo schermo).
async function open(plugin, p, { win = typeof window !== "undefined" ? window : null } = {}) {
  if (!p) return { ok: false };
  if (plugin && typeof plugin.open === "function") {
    try {
      const r = await plugin.open({ pkg: p.pkg || "", url: p.url, adjacent: true });
      return { ok: true, how: r && r.how === "app" ? "app" : "web", split: !!(r && r.split) };
    } catch (e) { /* sotto: il sito */ }
  }
  if (win && typeof win.open === "function") {
    try { win.open(p.url, "_blank", "noopener"); return { ok: true, how: "web", split: false }; } catch (e) { return { ok: false }; }
  }
  return { ok: false };
}

module.exports = { PROVIDERS, LAST_KEY, installed, ordered, open };
