// Zoom dei minigiochi (tracciato a tutto schermo e griglia del cruciverba): { k, x, y } = ingrandimento e spostamento in
// pixel dal centro del riquadro.
const BASE = { k: 1, x: 0, y: 0 }, MAX = 5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// size: [larghezza, altezza] del riquadro; inner: quanto è grande il disegno a ingrandimento 1 (di solito quanto il
// riquadro). Il disegno non esce mai del tutto.
const fit = (z, size, inner = size) => { const k = clamp(z.k, 1, MAX), m = i => Math.max(0, (inner[i] * k - size[i]) / 2); return { k, x: clamp(z.x, -m(0), m(0)) || 0, y: clamp(z.y, -m(1), m(1)) || 0 }; };
const pan = (z, dx, dy, size, inner) => fit({ ...z, x: z.x + dx, y: z.y + dy }, size, inner);
// Ingrandisce tenendo fermo il punto (cx, cy), misurato dal centro del riquadro.
const scale = (z, f, size, cx = 0, cy = 0, inner = size) => { const k = clamp(z.k * f, 1, MAX), r = k / z.k; return fit({ k, x: cx - (cx - z.x) * r, y: cy - (cy - z.y) * r }, size, inner); };
const moved = z => z.k !== 1 || z.x !== 0 || z.y !== 0;

// Griglia del cruciverba. Lato di una casella in pixel: CELL quello comodo da leggere e toccare; se la parola intera ci sta
// solo con caselle più piccole va bene fino a CELL_MIN, altrimenti si resta vicini e si segue la casella scelta.
const CELL = 46, CELL_MIN = 36;
const side = (size, cols, rows) => Math.min(size[0] / (cols + .1), size[1] / (rows + .1));
const grid = (size, cols, rows) => { const u = side(size, cols, rows); return [(cols + .1) * u, (rows + .1) * u]; };
// Porta a schermo la parola: cells = le sue caselle [riga, colonna], on = quella scelta, min = zoom scelto con le dita.
function toWord(size, cols, rows, cells, on, min = 1) {
  const u = side(size, cols, rows), r = cells.map(c => c[0]), c = cells.map(x => x[1]);
  const r0 = Math.min(...r), r1 = Math.max(...r), c0 = Math.min(...c), c1 = Math.max(...c), w = c1 - c0 + 1, h = r1 - r0 + 1;
  const whole = Math.min((size[0] - 8) / w, (size[1] - 8) / h);
  const k = clamp(Math.max(min, (whole >= CELL_MIN ? Math.min(CELL, whole) : CELL) / u), 1, MAX), s = u * k;
  const [y, x] = w * s <= size[0] && h * s <= size[1] ? [(r0 + r1) / 2, (c0 + c1) / 2] : on;
  return fit({ k, x: -(x + .5 - cols / 2) * s, y: -(y + .5 - rows / 2) * s }, size, grid(size, cols, rows));
}
// Scrivendo: se la casella scelta esce dal riquadro (o è sul bordo) ci si sposta il minimo; lo zoom resta quello.
function toCell(z, size, cols, rows, on) {
  if (z.k <= 1) return z;
  const s = side(size, cols, rows) * z.k, off = [(on[1] + .5 - cols / 2) * s + z.x, (on[0] + .5 - rows / 2) * s + z.y];
  const [dx, dy] = off.map((v, i) => { const m = Math.max(0, size[i] / 2 - s * 1.5); return clamp(v, -m, m) - v; });
  return dx || dy ? pan(z, dx, dy, size, grid(size, cols, rows)) : z;
}
module.exports = { BASE, MAX, CELL, CELL_MIN, fit, pan, scale, moved, side, grid, toWord, toCell };
