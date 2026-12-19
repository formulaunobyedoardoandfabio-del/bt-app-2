// Mappe con Mapbox (5/12, Edoardo: "usa Mapbox per tutto quello legato al calendario e dove serve avere una mappa").
// - La libreria (Mapbox GL JS, ~470 KB) si scarica dal sito di Mapbox solo quando si apre una mappa: niente peso in più
//   all'avvio e niente libreria nel pacchetto dell'app. Le prove mettono la loro finta in window.mapboxgl.
// - La chiave è quella pubblica (pk.…) di Edoardo: shared/bt-mappe { token } su Firebase (src/services/appdata.js,
//   contenuto "mappe"), o REACT_APP_MAPBOX_TOKEN nel build. Senza chiave la mappa dice che non è disponibile.
// - Ogni mappa aperta conta per Mapbox (50.000 al mese gratis): per questo nell'app la mappa si apre solo al tocco.
const AppData = require("./appdata");

const GL_VERSION = "3.36.1";
const GL_JS = `https://api.mapbox.com/mapbox-gl-js/v${GL_VERSION}/mapbox-gl.js`;
const GL_CSS = `https://api.mapbox.com/mapbox-gl-js/v${GL_VERSION}/mapbox-gl.css`;
const LOAD_MS = 20000;

let glPromise = null, tokenPromise = null;

// Mapbox GL JS dal sito di Mapbox (una volta sola; se non arriva si può riprovare).
function loadGl() {
  if (typeof window === "undefined") return Promise.reject(new Error("niente finestra"));
  if (window.mapboxgl) return Promise.resolve(window.mapboxgl);
  if (glPromise) return glPromise;
  glPromise = new Promise((resolve, reject) => {
    if (!document.querySelector("link[data-mapbox-css]")) {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = GL_CSS; css.setAttribute("data-mapbox-css", "");
      document.head.appendChild(css);
    }
    const s = document.createElement("script");
    const timer = setTimeout(() => { s.onload = s.onerror = null; reject(new Error("Mapbox lento")); }, LOAD_MS);
    s.src = GL_JS; s.async = true; s.setAttribute("data-mapbox-js", "");
    s.onload = () => { clearTimeout(timer); if (window.mapboxgl) resolve(window.mapboxgl); else reject(new Error("Mapbox non caricato")); };
    s.onerror = () => { clearTimeout(timer); reject(new Error("Mapbox non raggiungibile")); };
    document.head.appendChild(s);
  }).catch(e => { glPromise = null; throw e; });
  return glPromise;
}

// Il build (react-scripts) scrive al posto di process.env.REACT_APP_MAPBOX_TOKEN il valore vero; fuori dal build non c'è.
const envToken = () => {
  let v = null;
  try { v = process.env.REACT_APP_MAPBOX_TOKEN; } catch (e) { v = null; }
  return typeof v === "string" && /^pk\./.test(v.trim()) ? v.trim() : null;
};

// La chiave pubblica: dal build se c'è, altrimenti da Firebase (letta una volta; se manca si rilegge alla prossima mappa).
function mapboxToken() {
  const env = envToken();
  if (env) return Promise.resolve(env);
  if (tokenPromise) return tokenPromise;
  tokenPromise = AppData.loadShared(Date.now(), { kinds: ["mappe"] })
    .then(r => (r && r.values && r.values.mappe ? r.values.mappe.token : null))
    .catch(() => null)
    .then(t => { if (!t) tokenPromise = null; return t; });
  return tokenPromise;
}

// Libreria e chiave insieme: { gl, token } oppure { why: "chiave" | "rete" | "webgl" }.
async function openMapbox() {
  const token = await mapboxToken();
  if (!token) return { why: "chiave" };
  let gl;
  try { gl = await loadGl(); } catch (e) { return { why: "rete" }; }
  if (gl.supported && !gl.supported()) return { why: "webgl" };
  gl.accessToken = token;
  return { gl, token };
}

// Arco di cerchio massimo tra due punti [lat, lng] (n tratti), per le linee tra un GP e l'altro sul globo.
function greatCircle(a, b, n = 48) {
  const rad = Math.PI / 180;
  const v = ([la, lo]) => [Math.cos(la * rad) * Math.cos(lo * rad), Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad)];
  const A = v(a), B = v(b);
  const dot = Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
  const w = Math.acos(dot);
  if (w < 1e-6) return [[a[1], a[0]], [b[1], b[0]]];
  const out = [];
  let prevLng = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
    const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
    let lng = Math.atan2(y, x) / rad;
    // niente salti di 360° quando si passa la linea del cambio di data (Mapbox disegna la linea dall'altra parte)
    if (prevLng != null) { while (lng - prevLng > 180) lng -= 360; while (lng - prevLng < -180) lng += 360; }
    prevLng = lng;
    out.push([lng, Math.asin(Math.max(-1, Math.min(1, z))) / rad]);
  }
  return out;
}

module.exports = { openMapbox, mapboxToken, loadGl, greatCircle, GL_VERSION };
