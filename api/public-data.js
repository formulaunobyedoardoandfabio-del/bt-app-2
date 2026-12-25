// Unica funzione pubblica per Highlights F1 e meteo circuiti.
// Gli URL pubblici /api/highlights e /api/meteo sono mantenuti da rewrite in vercel.json.
// GET /api/highlights -> { source, updated, items: [{ id, title, link, thumb, date }] }
// GET /api/meteo?c=<circuitId> -> { circuitId, source, updated, hours: [...] }
const { CHANNEL_ID, FEED, parseFeed, channelFromPage } = require("../src/services/highlights");
const { CIRCUIT_COORDS, MET_URL, USER_AGENT, shapeForecast } = require("../src/services/meteo");
const { fetchT } = require("./_lib/net");

const UA = { "User-Agent": "Sector4/2.0 https://bt-app-2.vercel.app", Accept: "application/atom+xml, text/xml, */*" };

async function highlights(res) {
  async function feedOf(id) {
    const r = await fetchT(FEED(id), { headers: UA });
    return r && r.ok ? parseFeed(await r.text()) : null;
  }
  try {
    let items = await feedOf(process.env.F1_YT_CHANNEL || CHANNEL_ID).catch(() => null);
    if (!items || !items.length) {
      const page = await fetchT("https://www.youtube.com/@formula1", { headers: { ...UA, Accept: "text/html" } })
        .then(r => (r && r.ok ? r.text() : ""), () => "");
      const id = channelFromPage(page);
      if (id) items = await feedOf(id).catch(() => null);
    }
    if (!items) {
      res.setHeader("Cache-Control", "no-store");
      res.status(502).json({ error: "YouTube non ha risposto" });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=600, s-maxage=1800, stale-while-revalidate=3600");
    res.status(200).json({ source: "YouTube · FORMULA 1", updated: new Date().toISOString(), items });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "YouTube non raggiungibile" });
  }
}

async function meteo(req, res) {
  const id = String((req.query && req.query.c) || "");
  const pos = CIRCUIT_COORDS[id];
  if (!pos) {
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(400).json({ error: "Circuito sconosciuto" });
    return;
  }
  try {
    const r = await fetchT(`${MET_URL}?lat=${pos[0]}&lon=${pos[1]}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" }
    });
    const out = r && r.ok ? shapeForecast(await r.json()) : null;
    if (!out) {
      res.setHeader("Cache-Control", "no-store");
      res.status(502).json({ error: "MET Norway non ha risposto" });
      return;
    }
    const exp = Date.parse((r.headers && r.headers.get && r.headers.get("expires")) || "");
    const ttl = Math.max(600, Math.min(3600, isFinite(exp) ? Math.round((exp - Date.now()) / 1000) : 1800));
    res.setHeader("Cache-Control", `public, max-age=600, s-maxage=${ttl}, stale-while-revalidate=1800`);
    res.status(200).json({ circuitId: id, source: "MET Norway", ...out });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "MET Norway non raggiungibile" });
  }
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const kind = String((req.query && req.query.kind) || "");
  if (kind === "highlights") return highlights(res);
  if (kind === "meteo") return meteo(req, res);
  res.setHeader("Cache-Control", "no-store");
  return res.status(404).json({ error: "Servizio sconosciuto" });
};
