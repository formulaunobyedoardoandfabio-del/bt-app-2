// Mappa dei Gran Premi con Mapbox (5/12): caricata a parte (React.lazy) solo quando si apre.
// - mode "stagione": globo scuro con i circuiti della stagione (coordinate vere: src/data/circuit-geo.json, da Jolpica),
//   le linee da un GP al successivo (fatte: grigie; da fare: azzurre tratteggiate); toccando un circuito ci si avvicina
//   e sotto lo zoom compare il satellite.
// - mode "circuito": subito il satellite sul circuito.
// Senza chiave, senza rete o senza WebGL dice perché e non mostra niente di finto.
import LINES from "../data/circuit-lines.json";
import * as Fly from "../logic/flyover";
import React, { useEffect, useRef, useState } from "react";
import { openMapbox, greatCircle } from "../services/mapbox";

const DARK = "mapbox://styles/mapbox/dark-v11";
// 6/12 (Edoardo): pista esaltata. Il tracciato vero (src/data/circuit-lines.json, da bacinger/f1-circuits, MIT) rosso e
// luminoso sopra il satellite, che vicino al circuito diventa più scuro e quasi grigio; vista inclinata che gira piano
// attorno al circuito finché non lo si tocca (ferma con "Rimuovi animazioni").
const TRACK = { glow: "#FF1801", line: "#FF3B26", core: "#FFFFFF" };
const PITCH = 55, BEARING = -20, ORBIT_DEG_S = 3, TRACK_MINZOOM = 8;
const trackOf = id => (id && id !== "_fonte" && Array.isArray(LINES[id]) && LINES[id].length > 1 ? LINES[id] : null);
const boundsOf = c => c.reduce((b, [x, y]) => [[Math.min(b[0][0], x), Math.min(b[0][1], y)], [Math.max(b[1][0], x), Math.max(b[1][1], y)]], [[180, 90], [-180, -90]]);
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
.mbx-tour{display:flex;flex-direction:column;align-items:center;pointer-events:none;font-family:"Titillium Web",system-ui,sans-serif}
.mbx-tour .c{min-width:150px;max-width:220px;padding:9px 13px 10px;border-radius:12px;background:rgba(7,8,11,.88);border:1px solid rgba(255,255,255,.18);border-left:4px solid #FF1801;box-shadow:0 10px 26px rgba(0,0,0,.5)}
.mbx-tour small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.5px;color:#A9B0BC}
.mbx-tour b{display:block;margin-top:1px;font-style:italic;font-weight:900;font-size:20px;line-height:1.15;color:#fff}
.mbx-tour .s{width:2px;height:36px;background:linear-gradient(#FF1801,rgba(255,24,1,.2))}
.mbx-tour .d{width:12px;height:12px;border-radius:50%;background:#FF1801;box-shadow:0 0 0 4px rgba(255,24,1,.3)}
.mbx-tour.in .c{animation:mbxPin .42s cubic-bezier(.2,.9,.25,1.2) both;transform-origin:bottom center}
.mbx-tour.in .s{animation:mbxStem .3s ease-out both;transform-origin:bottom center}
@keyframes mbxPin{from{opacity:0;transform:translateY(14px) scale(.85)}}
@keyframes mbxStem{from{transform:scaleY(0)}}
@media (prefers-reduced-motion: reduce){.mbx-tour.in .c,.mbx-tour.in .s{animation:none}}
`;

// points: [{ id, circuit (id del circuito, per il tracciato), round, name, place, lat, lng, status: "done" | "next" | "todo" }] in ordine di round
// tour: { id, circuit, run } fa partire la presentazione del circuito; onTour({ phase: "intro" | "lap" | "end" | "stop", frac })
export default function MappaGP({ points = [], sel = null, onPick = () => {}, mode = "stagione", height = "100%", radius = 14, onState = null, tour = null, onTour = null, tourPin = null }) {
  const box = useRef(null), mapRef = useRef(null), pins = useRef(new Map()), pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [state, setState] = useState("carico");
  const [tries, setTries] = useState(0);
  const [far, setFar] = useState(mode === "stagione");
  const key = points.map(p => p.id + ":" + p.status).join(",");
  const selPoint = points.find(p => p.id === sel) || null;
  // giro lento attorno al circuito: si ferma al primo tocco (Interruptible) e allontanandosi
  const orbit = useRef(null), touched = useRef(false);
  const stopOrbit = () => { if (orbit.current) { cancelAnimationFrame(orbit.current); orbit.current = null; } };
  const startOrbit = map => {
    stopOrbit();
    if (reduced() || touched.current) return;
    let last = null;
    const step = t => {
      if (last != null) { try { map.setBearing(map.getBearing() + ((t - last) / 1000) * ORBIT_DEG_S); } catch (e) { orbit.current = null; return; } }
      last = t; orbit.current = requestAnimationFrame(step);
    };
    orbit.current = requestAnimationFrame(step);
  };
  // presentazione del circuito (6/12): la telecamera fa un giro di pista sul tracciato vero, poi torna alla vista intera
  const tourRef = useRef(null), tourCb = useRef(onTour);
  tourCb.current = onTour;
  // il numero del momento sta "in piedi" sulla pista, un po' davanti alla telecamera, con l'asta che scende sul tracciato
  const pinRef = useRef(null);
  const dropPin = () => { const m = pinRef.current; pinRef.current = null; if (m) { try { m.remove(); } catch (e) { /* niente */ } } };
  const stopTour = () => { dropPin(); const T = tourRef.current; if (!T) return; cancelAnimationFrame(T.raf); clearTimeout(T.timer); tourRef.current = null; };
  // verso il circuito: tutto il tracciato in vista, inclinato; senza tracciato lo zoom di sempre
  const goTrack = (map, p) => {
    stopOrbit(); touched.current = false;
    const c = trackOf(p.circuit || p.id);
    let to = { center: [p.lng, p.lat], zoom: ZOOM_TRACK, pitch: 0, bearing: 0 };
    if (c) {
      try { const cam = map.cameraForBounds(boundsOf(c), { padding: 40 }); if (cam && cam.center) to = { center: cam.center, zoom: Math.min(16, cam.zoom - 0.25), pitch: PITCH, bearing: BEARING }; } catch (e) { /* zoom di sempre */ }
    }
    try {
      if (reduced()) map.jumpTo(to);
      else { if (c && typeof map.once === "function") map.once("moveend", () => startOrbit(map)); map.flyTo({ ...to, duration: 2600, essential: true }); }
    } catch (e) { /* niente */ }
  };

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
          map.addLayer({ id: "bt-sat", type: "raster", source: "bt-sat", paint: {
            "raster-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0, 7.5, 1],
            "raster-saturation": ["interpolate", ["linear"], ["zoom"], 9, 0, 12, -0.35],
            "raster-brightness-max": ["interpolate", ["linear"], ["zoom"], 9, 1, 12, 0.8],
          } }, below);
          const feats = Object.keys(LINES).filter(trackOf).map(id => ({ type: "Feature", properties: { id }, geometry: { type: "LineString", coordinates: LINES[id] } }));
          map.addSource("bt-track", { type: "geojson", data: { type: "FeatureCollection", features: feats } });
          const wz = (a, b) => ["interpolate", ["exponential", 1.6], ["zoom"], 9, a, 16, b];
          const lay = { "line-join": "round", "line-cap": "round" };
          map.addLayer({ id: "bt-track-glow", type: "line", source: "bt-track", minzoom: TRACK_MINZOOM, layout: lay, paint: { "line-color": TRACK.glow, "line-width": wz(4, 26), "line-blur": wz(3, 14), "line-opacity": 0.55 } });
          map.addLayer({ id: "bt-track", type: "line", source: "bt-track", minzoom: TRACK_MINZOOM, layout: lay, paint: { "line-color": TRACK.line, "line-width": wz(1.6, 9) } });
          map.addLayer({ id: "bt-track-core", type: "line", source: "bt-track", minzoom: TRACK_MINZOOM, layout: lay, paint: { "line-color": TRACK.core, "line-width": wz(0.4, 2.2), "line-opacity": 0.9 } });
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
        if (mode === "circuito" && start) goTrack(map, start);
      });
      map.on("zoomend", () => { if (off) return; setFar(map.getZoom() < 5); if (map.getZoom() < TRACK_MINZOOM) stopOrbit(); });
      ["mousedown", "touchstart", "wheel", "dragstart"].forEach(ev => map.on(ev, () => { touched.current = true; stopOrbit(); }));
    });
    return () => {
      off = true;
      stopOrbit(); stopTour();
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
    goTrack(map, selPoint);
  }, [sel, state]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!tour || state !== "pronta" || !map) return undefined;
    const emit = e => { if (tourCb.current) tourCb.current(e); };
    const pt = points.find(q => q.id === tour.id);
    const path = Fly.buildPath(trackOf(tour.circuit));
    if (!pt || !path) { emit({ phase: "stop" }); return undefined; }
    stopOrbit(); stopTour(); touched.current = false;
    const T = { raf: 0, timer: 0 };
    tourRef.current = T;
    if (reduced()) { goTrack(map, pt); emit({ phase: "end", still: true }); tourRef.current = null; return undefined; }
    const Z = 15.3, P = 62;
    let b = Fly.bearingAt(path, 0), sent = -1;
    emit({ phase: "intro", frac: 0 });
    try { map.flyTo({ center: Fly.at(path, 0), zoom: Z, pitch: P, bearing: b, duration: Fly.INTRO_MS - 200, essential: true }); } catch (e) { /* niente */ }
    T.timer = setTimeout(() => {
      let t0 = null;
      const step = now => {
        if (tourRef.current !== T) return;
        if (touched.current) { stopTour(); emit({ phase: "stop" }); return; }   // un tocco ferma il giro (Interruptible)
        if (t0 == null) t0 = now;
        const t = now - t0, s = Fly.sAt(path, t);
        b = Fly.smoothAngle(b, Fly.bearingAt(path, s), 0.07);
        try { map.jumpTo({ center: Fly.at(path, s), zoom: Z, pitch: P, bearing: b }); } catch (e) { stopTour(); emit({ phase: "stop" }); return; }
        if (pinRef.current) { try { pinRef.current.setLngLat(Fly.at(path, s + 160)); } catch (e) { /* niente */ } }
        const frac = Math.min(1, t / Fly.LAP_MS);
        if (frac - sent >= 0.005 || frac === 1) { sent = frac; emit({ phase: "lap", frac }); }
        if (t >= Fly.LAP_MS) { dropPin(); tourRef.current = null; emit({ phase: "end" }); goTrack(map, pt); return; }
        T.raf = requestAnimationFrame(step);
      };
      T.raf = requestAnimationFrame(step);
    }, Fly.INTRO_MS);
    return () => { if (tourRef.current === T) stopTour(); };
  }, [tour && tour.run, state]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!tour || !tourPin || !map) { if (!tourPin) dropPin(); return; }
    let m = pinRef.current;
    if (!m) {
      const el = document.createElement("div");
      el.className = "mbx-tour"; el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<div class="c"><small></small><b></b></div><div class="s"></div><div class="d"></div>';
      try { m = new window.mapboxgl.Marker({ element: el, anchor: "bottom", pitchAlignment: "viewport", rotationAlignment: "viewport" }).setLngLat((c => [c.lng, c.lat])(map.getCenter())).addTo(map); } catch (e) { return; }
      pinRef.current = m;
    }
    const el = m.getElement ? m.getElement() : null;
    if (!el) return;
    el.setAttribute("data-tour-pin", tourPin.id);
    el.querySelector("small").textContent = tourPin.label;
    el.querySelector("b").textContent = tourPin.value;
    el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");   // ricomincia l'entrata a ogni numero nuovo
  }, [tour && tour.run, tourPin && tourPin.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  const globe = () => {
    const map = mapRef.current;
    if (!map) return;
    stopOrbit();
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
