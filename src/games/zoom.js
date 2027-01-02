// Zoom del tracciato a tutto schermo: { k, x, y } = ingrandimento e spostamento in pixel dal centro.
const BASE = { k: 1, x: 0, y: 0 }, MAX = 5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// size: [larghezza, altezza] del riquadro; il disegno non esce mai del tutto.
const fit = (z, size) => { const k = clamp(z.k, 1, MAX), mx = size[0] * (k - 1) / 2, my = size[1] * (k - 1) / 2; return { k, x: clamp(z.x, -mx, mx) || 0, y: clamp(z.y, -my, my) || 0 }; };
const pan = (z, dx, dy, size) => fit({ ...z, x: z.x + dx, y: z.y + dy }, size);
// Ingrandisce tenendo fermo il punto (cx, cy), misurato dal centro del riquadro.
const scale = (z, f, size, cx = 0, cy = 0) => { const k = clamp(z.k * f, 1, MAX), r = k / z.k; return fit({ k, x: cx - (cx - z.x) * r, y: cy - (cy - z.y) * r }, size); };
const moved = z => z.k !== 1 || z.x !== 0 || z.y !== 0;
module.exports = { BASE, MAX, fit, pan, scale, moved };
