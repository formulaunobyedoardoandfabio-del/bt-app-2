// Coordinate vere dei circuiti dell'app (src/data/circuit-geo.json) dai dati di Jolpica F1 (api.jolpi.ca, erede di
// Ergast). Uso: scarica https://api.jolpi.ca/ergast/f1/2026/circuits.json in un file e poi
//   node tools/make-circuit-geo.js <file scaricato>
// Il legame tra i circuitId dell'app (src/data/circuits.json) e quelli di Jolpica è scritto qui sotto a mano.
const fs = require("fs");
const path = require("path");

const LINK = {
  "au-1953": "albert_park", "cn-2004": "shanghai", "jp-1962": "suzuka", "us-2022": "miami", "ca-1978": "villeneuve",
  "mc-1929": "monaco", "es-1991": "catalunya", "at-1969": "red_bull_ring", "gb-1948": "silverstone", "be-1925": "spa",
  "hu-1986": "hungaroring", "nl-1948": "zandvoort", "it-1922": "monza", "es-2026": "madring", "az-2016": "baku",
  "my-1999": "sepang", "sg-2008": "marina_bay", "us-2012": "americas", "mx-1962": "rodriguez", "br-1940": "interlagos",
  "us-2023": "vegas", "qa-2004": "losail", "ae-2009": "yas_marina",
};

const file = process.argv[2];
if (!file) { console.error("Manca il file di Jolpica"); process.exit(1); }
const all = JSON.parse(fs.readFileSync(file, "utf8")).MRData.CircuitTable.Circuits;
const byId = Object.fromEntries(all.map(c => [c.circuitId, c]));
const out = {};
for (const [id, jid] of Object.entries(LINK)) {
  const c = byId[jid];
  if (!c) { console.error("Jolpica non ha " + jid + " (" + id + ")"); process.exit(1); }
  const lat = Number(c.Location.lat), lng = Number(c.Location.long);
  if (!isFinite(lat) || !isFinite(lng)) { console.error("Coordinate strane per " + jid); process.exit(1); }
  out[id] = { lat, lng, place: c.Location.locality, jolpica: jid };
}
const dest = path.join(__dirname, "..", "src", "data", "circuit-geo.json");
fs.writeFileSync(dest, JSON.stringify(out) + "\n");
console.log("Scritto " + dest + ": " + Object.keys(out).length + " circuiti");
