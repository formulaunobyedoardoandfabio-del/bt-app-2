// Mappa dei Gran Premi con Mapbox (5/12): caricata a parte (React.lazy) solo quando si apre.
// - mode "stagione": globo scuro con i circuiti della stagione (coordinate vere: src/data/circuit-geo.json, da Jolpica),
//   le linee da un GP al successivo (fatte: grigie; da fare: azzurre tratteggiate); toccando un circuito ci si avvicina
//   e sotto lo zoom compare il satellite.
// - mode "circuito": subito il satellite sul circuito.
// Senza chiave, senza rete o senza WebGL dice perché e non mostra niente di finto.
import React, { useEffect, useRef, useState } from "react";
import { openMapbox, greatCircle } from "../services/mapbox";

const DARK = "mapbox://styles/mapbox/dark-v11";
const COL = { done: "#34D399", next: "#60A5FA", todo: "#A1A7B3", line: "#5B6270", lineNext: "#60A5FA", ring: "#FFFFFF", bg: "#07080B" };
const ZOOM_GLOBE = 1.35, ZOOM_TRACK = 13.6;
const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const WHY = {
  chiave: "Mappa non disponibile: manca la chiave di Mapbox.",
  rete: "Mappa non raggiungibile: controlla la connessione.",
  webgl: "Questo dispositivo non riesce a disegnare la mappa.",
};
const CSS = `
.mbx-pin{width:14px;height:14px;padding:0;border-radius:50%;border:2px solid ${COL.bg};cursor:pointer;transition:transform .15s ease-out}
.mbx-pin:hover{transform:scale(1.3)}
.mbx-pin[aria-pressed="true"]{width:18px;height:18px;box-shadow:0 0 0 4px rgba(96,165,250,.45)}
.mbx-pin:focus-visible{outline:2px solid #fff;outline-offset:3px}
@media (prefers-reduced-motion: reduce){.mbx-pin{transition:none}}
`;

// points: [{ id, round, name, place, lat, lng, status: "done" | "next" | "todo" }] in ordine di round
export default function MappaGP({ points = [], sel = null, onPick = () => {}, mode = "stagione", height = "100%", radius = 14, onState = null }) {
  const box = useRef(null), mapRef = useRef(null), pins = useRef(new Map()), pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [state, setState] = useState("carico");
  const [tries, setTries] = useState(0);
  const [far, setFar] = useState(mode === "stagione");
  const key = points.map(p => p.id + ":" + p.status).join(",");
  const selPoint = points.find(p => p.id === sel) || null;

  useEffect(() => { if (onState) onState(state); }, [state]);   // eslint-disable-line react-hooks/exhaustive-deps

  // la mappa: una volta (e di nuovo con Riprova)
  useEffect(() => {
    let off = false, map = null;
    setState("carico");
    openMapbox().then(r => {
      if (off) return;
      if (!r.gl) { setState(r.why || "rete"); return; }
      const start = selPoint || points[0];
      try {
        map = new r.gl.Map({
          container: box.current, style: DARK, projection: "globe", attributionControl: true,
          center: start ? [start.lng, start.lat] : [12, 42], zoom: mode === "circuito" ? ZOOM_TRACK : ZOOM_GLOBE,
        });
      } catch (e) { setState("webgl"); return; }
      mapRef.current = map;
      map.on("error", () => {});   // una tessera che non arriva non deve rompere la pagina
      map.on("style.load", () => {
        if (off) return;
        try {
          map.setFog({ color: "rgb(13,15,20)", "high-color": "rgb(26,30,39)", "horizon-blend": 0.04, "space-color": "rgb(7,8,11)", "star-intensity": 0.12 });
          map.addSource("bt-sat", { type: "raster", url: "mapbox://mapbox.satellite", tileSize: 256 });
          // sotto lo zoom 4 il globo resta scuro, da 7,5 in su si vede il satellite
          // sotto i nomi dei posti (il primo livello di scritte dello stile), così restano leggibili sul satellite
          let below;
          try { const sym = (map.getStyle().layers || []).find(l => l.type === "symbol"); below = sym ? sym.id : undefined; } catch (e) { below = undefined; }
          map.addLayer({ id: "bt-sat", type: "raster", source: "bt-sat", paint: { "raster-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0, 7.5, 1] } }, below);
          if (mode === "stagione" && points.length > 1) {
            // un tratto è "fatto" se il GP dove arriva è già stato corso
            const legs = points.slice(0, -1).map((p, i) => ({ done: points[i + 1].status === "done", c: greatCircle([p.lat, p.lng], [points[i + 1].lat, points[i + 1].lng]) }));
            const doneLines = legs.filter(l => l.done).map(l => l.c), todoLines = legs.filter(l => !l.done).map(l => l.c);
            map.addSource("bt-done", { type: "geojson", data: { type: "Feature", geometry: { type: "MultiLineString", coordinates: doneLines } } });
            map.addSource("bt-todo", { type: "geojson", data: { type: "Feature", geometry: { type: "MultiLineString", coordinates: todoLines } } });
            map.addLayer({ id: "bt-done", type: "line", source: "bt-done", paint: { "line-color": COL.line, "line-width": 1.2, "line-opacity": 0.8 } });
            map.addLayer({ id: "bt-todo", type: "line", source: "bt-todo", paint: { "line-color": COL.lineNext, "line-width": 1.2, "line-opacity": 0.8, "line-dasharray": [2, 2] } });
          }
        } catch (e) { /* senza satellite o linee la mappa resta usabile */ }
        setState("pronta");
      });
      map.on("zoomend", () => { if (!off) setFar(map.getZoom() < 5); });
    });
    return () => {
      off = true;
      pins.current.forEach(m => { try { m.remove(); } catch (e) { /* niente */ } });
      pins.current = new Map();
      if (map) { try { map.remove(); } catch (e) { /* niente */ } }
      mapRef.current = null;
    };
  }, [tries, mode]);   // eslint-disable-line react-hooks/exhaustive-deps

  // i circuiti: pallini cliccabili (pulsanti veri, con il nome per chi usa il lettore di schermo)
  useEffect(() => {
    const map = mapRef.current;
    if (state !== "pronta" || !map) return;
    const gl = window.mapboxgl;
    pins.current.forEach(m => { try { m.remove(); } catch (e) { /* niente */ } });
    pins.current = new Map();
    points.forEach(p => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "mbx-pin";
      el.setAttribute("data-map-pin", p.id);
      el.setAttribute("aria-label", (p.round ? `Round ${p.round}: ` : "") + p.name + (p.place ? `, ${p.place}` : ""));
      el.style.background = COL[p.status] || COL.todo;
      el.setAttribute("aria-pressed", p.id === sel ? "true" : "false");
      el.addEventListener("click", e => { e.stopPropagation(); pickRef.current(p.id); });
      try { pins.current.set(p.id, new gl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map)); } catch (e) { /* niente */ }
    });
  }, [state, key]);   // eslint-disable-line react-hooks/exhaustive-deps

  // il circuito scelto: evidenziato; quando lo si cambia (non all'apertura: si parte dal globo) ci si avvicina
  const flownSel = useRef(sel);
  useEffect(() => {
    pins.current.forEach((m, id) => { const el = m.getElement ? m.getElement() : null; if (el) el.setAttribute("aria-pressed", id === sel ? "true" : "false"); });
    const map = mapRef.current;
    if (state !== "pronta" || !map || !selPoint || flownSel.current === sel) return;
    flownSel.current = sel;
    const to = { center: [selPoint.lng, selPoint.lat], zoom: ZOOM_TRACK, pitch: 0, bearing: 0 };
    try { if (reduced()) map.jumpTo(to); else map.flyTo({ ...to, duration: 2600, essential: true }); } catch (e) { /* niente */ }
  }, [sel, state]);   // eslint-disable-line react-hooks/exhaustive-deps

  const globe = () => {
    const map = mapRef.current;
    if (!map) return;
    const to = { center: selPoint ? [selPoint.lng, selPoint.lat] : map.getCenter(), zoom: ZOOM_GLOBE, pitch: 0, bearing: 0 };
    try { if (reduced()) map.jumpTo(to); else map.flyTo({ ...to, duration: 2000, essential: true }); } catch (e) { /* niente */ }
  };
  const msg = WHY[state];
  return (
    <div data-mapbox={state} style={{ position: "relative", width: "100%", height, borderRadius: radius, overflow: "hidden", background: COL.bg }}>
      <style>{CSS}</style>
      <div ref={box} aria-label={mode === "circuito" ? "Mappa del circuito" : "Mappa dei circuiti della stagione"} role="region" style={{ position: "absolute", inset: 0 }} />
      {state === "carico" && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#A1A7B3", font: "600 13px/1.4 'Work Sans', sans-serif" }}>Carico la mappa…</div>}
      {msg && (
        <div data-mapbox-why={state} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: 20, textAlign: "center", color: "#A1A7B3", font: "600 13px/1.45 'Work Sans', sans-serif" }}>
          {msg}
          {state === "rete" && <button type="button" data-mapbox-retry="" onClick={() => setTries(n => n + 1)} style={{ height: 34, padding: "0 14px", borderRadius: 10, border: "1px solid #3A404C", background: "transparent", color: "#E9ECF1", font: "700 13px 'Titillium Web', sans-serif", cursor: "pointer" }}>Riprova</button>}
        </div>
      )}
      {state === "pronta" && mode === "stagione" && !far && (
        <button type="button" data-mapbox-globe="" onClick={globe} style={{ position: "absolute", left: 10, top: 10, height: 32, padding: "0 12px", borderRadius: 10, border: "1px solid #3A404C", background: "rgba(13,15,20,.88)", color: "#E9ECF1", font: "700 12px 'Titillium Web', sans-serif", cursor: "pointer" }}>Tutta la stagione</button>
      )}
    </div>
  );
}
