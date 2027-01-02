// Ingrandire e spostare con le dita, per il tracciato di Circuit Challenge e per la griglia del cruciverba: un dito
// trascina, due ingrandiscono, rotella sul computer. Un tocco fermo resta un tocco. Calcoli in src/games/zoom.js.
import { useEffect, useRef, useState } from "react";
import Zoom from "./zoom";

const SLOP = 8;   // pixel: sotto è un tocco, non un trascinamento
const whole = size => size;

// inner(size): grandezza del disegno a ingrandimento 1 dentro un riquadro di quella misura. onResize: il riquadro ha cambiato
// misura mentre si è ingranditi (di serie si resta dove si è).
export function useZoom(inner = whole, onResize = null) {
  const box = useRef(null), fingers = useRef(new Map()), drag = useRef(false), hand = useRef(1), inn = useRef(inner), res = useRef(onResize), [z, setZ] = useState(Zoom.BASE);
  inn.current = inner; res.current = onResize;
  const size = () => { const r = box.current.getBoundingClientRect(); return [r.width, r.height]; };
  const mid = (x, y) => { const r = box.current.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2]; };
  const zoomBy = (f, c = [0, 0]) => { const s = size(); setZ(v => { const n = Zoom.scale(v, f, s, c[0], c[1], inn.current(s)); hand.current = n.k; return n; }); };
  useEffect(() => {
    if (!box.current || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => { if (!box.current) return; const s = size(); setZ(v => (Zoom.moved(v) ? Zoom.fit(v, s, inn.current(s)) : v)); if (res.current) res.current(); });
    ro.observe(box.current); return () => ro.disconnect();
  }, []);
  const down = e => { if (!fingers.current.size) drag.current = false; fingers.current.set(e.pointerId, [e.clientX, e.clientY]); };
  const move = e => {
    const f = fingers.current, was = f.get(e.pointerId); if (!was) return;
    if (e.pointerType === "mouse" && !e.buttons) { f.delete(e.pointerId); return; }   // tasto lasciato fuori dal riquadro
    const now = [e.clientX, e.clientY], other = [...f].find(([id]) => id !== e.pointerId);
    if (!drag.current) {
      if (!other && Math.hypot(now[0] - was[0], now[1] - was[1]) < SLOP) return;
      drag.current = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* dito già alzato */ }
    }
    f.set(e.pointerId, now);
    const s = size(), dx = now[0] - was[0], dy = now[1] - was[1];
    if (!other) { setZ(v => Zoom.pan(v, dx, dy, s, inn.current(s))); return; }
    const o = other[1], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c = mid((now[0] + o[0]) / 2, (now[1] + o[1]) / 2), by = d(now, o) / d(was, o);
    setZ(v => { const n = Zoom.pan(Zoom.scale(v, by, s, c[0], c[1], inn.current(s)), dx / 2, dy / 2, s, inn.current(s)); hand.current = n.k; return n; });
  };
  const up = e => { fingers.current.delete(e.pointerId); };
  return {
    z, moved: Zoom.moved(z), by: zoomBy,
    reset: () => { hand.current = 1; setZ(v => (Zoom.moved(v) ? { ...Zoom.BASE, soft: true } : v)); },
    // fn(zoom, misura, zoom scelto con le dita) → nuovo zoom, raggiunto con un movimento dolce
    glide: fn => { if (!box.current) return; const s = size(); setZ(v => { const n = fn(v, s, hand.current); return n === v ? v : { ...n, soft: true }; }); },
    style: { width: "100%", height: "100%", transform: `translate(${z.x}px, ${z.y}px) scale(${z.k})`, transition: z.soft ? "transform .26s cubic-bezier(.23,1,.32,1)" : "none" },
    bind: {
      ref: box, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up,
      onWheel: e => zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, mid(e.clientX, e.clientY)),
      onClickCapture: e => { if (drag.current && e.detail) { e.stopPropagation(); e.preventDefault(); } },   // la fine di un trascinamento non è un tocco
    },
  };
}
