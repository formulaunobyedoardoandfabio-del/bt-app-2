// 5/12, design "B&T: Login nuovo": in alto la vera icona B&T (monoposto con la luce di pioggia e logo) in 3 livelli
// (public/login: carrozzeria, LED, logo); sotto, su un canvas, le linee della pista disegnate seguendo quelle
// dell'icona fino ai bordi dello schermo, l'alone rosso e il riflesso sull'asfalto bagnato, le scie di velocità e i
// lampi di luce che corrono sulle linee. Le misure seguono l'icona originale (2576 px di larghezza).
// Con "Rimuovi animazioni" il disegno è fermo (una volta, a luce piena). Il LED cambia solo l'opacity dell'immagine.
import React, { useEffect, useRef } from "react";

const IW = 2576, Y0 = 100, CX = 1293.5;
const yT = X => (X > 597 ? 1992 : 2026 + (500 - X) * .35), yB = X => 2165 + (500 - X) * .47;   // bordi della linea sinistra dell'icona
const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const LED = "255 24 1";
const red = a => `rgb(${LED} / ${Number.isFinite(a) ? Math.max(0, Math.min(1, a)) : 0})`;

export const LOGIN_ART = { car: "login/car.webp", leds: "login/leds.webp", logo: "login/logo.webp" };

// rootRef: il contenitore della pagina; heroRef: l'icona (le sue misure decidono dove vanno le linee); ledsRef: livello LED.
// exitAt: momento dell'uscita (accesso riuscito): le linee svaniscono.
export function LoginTrack({ rootRef, heroRef, ledsRef, startAt, reduced, exitAt = 0 }) {
  const ref = useRef(null);
  const exitRef = useRef(exitAt);
  exitRef.current = exitAt;
  useEffect(() => {
    const cv = ref.current, root = rootRef.current, x = cv && cv.getContext && cv.getContext("2d");
    if (!x || !root) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0, raf = 0, alive = true, last = 0;
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); if (reduced) draw(performance.now()); };
    const glints = [{ sd: -1, t: -.3 }, { sd: 1, t: -1.2 }], lane = Array.from({ length: 10 }, (_, i) => ({ a: (i / 9) * 1.5 - .75, t: Math.random(), v: .3 + Math.random() * .3 }));
    const ledI = T => { if (reduced) return 1; if (!(T > 0)) return 0; if (T < .5) return [0, 1, 1, .12, .12, 1, .3, 1][Math.min(7, Math.floor(T / .0625))]; const p = (T - .5) % 2.8; return (p > 2 && p < 2.09) || (p > 2.2 && p < 2.29) ? .2 : .86 + .14 * Math.sin(p * Math.PI * 2 / 2.8); };
    function draw(now) {
      if (!alive) return;
      const t0 = startAt.current || now, T = reduced ? 9 : (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      const hero = heroRef.current; if (!hero) return;
      const hr = hero.getBoundingClientRect(), pr = root.getBoundingClientRect(), ox = hr.left - pr.left, oy = hr.top - pr.top, kx = hr.width / IW, ky = hr.height / 1860;
      const M = (X, Y, sd = -1) => [ox + (sd < 0 ? X : 2 * CX - X) * kx, oy + (Y - Y0) * ky], I = startAt.current ? ledI(T) : 0;
      const ex = exitRef.current, fade = ex ? Math.max(0, 1 - (now - ex) / 450) : 1;
      x.clearRect(0, 0, W, H); x.globalAlpha = fade;
      if (ledsRef.current) ledsRef.current.style.opacity = String(I);
      // alone rosso dietro la macchina e riflesso sull'asfalto bagnato
      const [lx, ly] = M(CX, 1590), g1 = x.createRadialGradient(lx, ly, 0, lx, ly, Math.max(1, 900 * kx));
      g1.addColorStop(0, red(.32 * I)); g1.addColorStop(1, red(0)); x.fillStyle = g1; x.fillRect(0, 0, W, H);
      const [tx, ty] = M(CX, 1945), hw = 150 * kx, bw = hw + (H - ty) * .3, g2 = x.createLinearGradient(0, ty, 0, Math.max(ty + 1, H));
      g2.addColorStop(0, red(.42 * I)); g2.addColorStop(.45, red(.1 * I)); g2.addColorStop(1, red(0));
      x.fillStyle = g2; x.beginPath(); x.moveTo(tx - hw, ty); x.lineTo(tx + hw, ty); x.lineTo(tx + bw, H); x.lineTo(tx - bw, H); x.closePath(); x.fill();
      x.fillStyle = red(.5 * I); x.fillRect(tx - 1, ty, 2, (H - ty) * .55);
      // linee della pista: partono dove finiscono nell'icona e arrivano oltre i bordi dello schermo
      const xl = (0 - ox) / kx, xr = (W - ox) / kx, full = Math.min(xl, 2 * CX - xr) - 40 / kx, e = reduced ? 1 : startAt.current ? ease((T - .55) / .6) : 0, xe = 752 + (full - 752) * e;
      if (e > 0) for (const sd of [-1, 1]) {
        const pts = [[752, 1992], [Math.max(xe, 597), 1992], [xe, yT(xe)], [xe, yB(xe)], [752, yB(752)]];
        x.beginPath(); pts.forEach(([X, Y], i) => { const [a, b] = M(X, Y, sd); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath();
        const [a0, b0] = M(752, 2020, sd), [a1, b1] = M(full, yT(full), sd), gr = x.createLinearGradient(a0, b0, a1, b1);
        gr.addColorStop(0, "#CFCFD2"); gr.addColorStop(1, "#A6A6AB");
        x.save(); x.shadowColor = "rgba(255,255,255,.3)"; x.shadowBlur = 14 * dpr; x.fillStyle = gr; x.fill(); x.restore();
        x.strokeStyle = "rgba(255,255,255,.7)"; x.lineWidth = 1; x.beginPath();
        [[752, 1992], [Math.max(xe, 597), 1992], [xe, yT(xe)]].forEach(([X, Y], i) => { const [a, b] = M(X, Y, sd); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.stroke();
      }
      if (!reduced && e >= 1) {
        // scie bianche tra le linee: velocità
        lane.forEach(l => {
          l.t += l.v * dt; if (l.t > 1) l.t = 0;
          const p = l.t * l.t, q = Math.min(1, (l.t + .1) * (l.t + .1)), X0 = CX, Yo = 1950, Xt = CX + l.a * 1300, Yt = 3050;
          const a = ox + (X0 + (Xt - X0) * p) * kx, b = oy + (Yo + (Yt - Yo) * p - Y0) * ky, c = ox + (X0 + (Xt - X0) * q) * kx, d = oy + (Yo + (Yt - Yo) * q - Y0) * ky;
          x.strokeStyle = `rgba(255,255,255,${.16 * l.t})`; x.lineWidth = .8 + 1.6 * l.t; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke();
        });
        // lampi di luce che corrono sulle linee
        glints.forEach(gl => {
          gl.t += dt / 1.1; if (gl.t > 1) gl.t = -(.6 + Math.random() * 1.8); if (gl.t < 0) return;
          const k = Math.pow(gl.t, 1.7), X1 = 752 + (full - 752) * k, X2 = 752 + (full - 752) * Math.max(0, k - .07 - .1 * gl.t);
          const [a, b] = M(X2, (yT(X2) + yB(X2)) / 2, gl.sd), [c, d] = M(X1, (yT(X1) + yB(X1)) / 2, gl.sd), gg = x.createLinearGradient(a, b, c, d);
          gg.addColorStop(0, "rgba(255,255,255,0)"); gg.addColorStop(1, "rgba(255,255,255,.95)");
          x.save(); x.strokeStyle = gg; x.lineCap = "round"; x.lineWidth = Math.max(.5, (yB(X1) - yT(X1)) * ky * .45); x.shadowColor = "#fff"; x.shadowBlur = 10 * dpr;
          x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.restore();
        });
      }
      // scie di velocità dietro il logo mentre entra da sinistra
      if (!reduced && T > .8 && T < 1.4) {
        const p = Math.min(1, (T - .8) / .6), off = -.22 * hr.width * (1 - ease(p / .6));
        [[230, 1500], [420, 1100], [600, 1700], [780, 1250], [930, 900]].forEach(([Y, len], i) => {
          const [hx, hy] = M(820, Y), tl = hx - len * kx * (1 - p), gs = x.createLinearGradient(tl + off, 0, hx + off + .01, 0);
          gs.addColorStop(0, "rgba(255,255,255,0)"); gs.addColorStop(1, `rgba(255,255,255,${.65 * Math.pow(1 - p, 1.2)})`);
          x.strokeStyle = gs; x.lineWidth = 1 + i % 3; x.beginPath(); x.moveTo(tl + off, hy); x.lineTo(hx + off, hy); x.stroke();
        });
      }
      x.globalAlpha = 1;
      if (!reduced && fade > 0) raf = requestAnimationFrame(draw);
    }
    size(); window.addEventListener("resize", size);
    let ro = null;
    if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(() => { size(); if (reduced) draw(performance.now()); }); ro.observe(root); }
    raf = requestAnimationFrame(draw);
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", size); if (ro) ro.disconnect(); };
  }, [reduced]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className="bg" aria-hidden="true" />;
}
