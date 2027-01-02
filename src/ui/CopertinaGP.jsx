// Copertine dei GP 2026 (grafica "B&T: Copertine GP" di Edoardo), 1/12: nella schermata Gara, al posto della carta
// della prossima gara. Disegni, colori e animazioni identici alla grafica: entrata "montaggio + sfocato", simbolo che
// galleggia, bandiere che sventolano, contachilometri di Monza; un tocco rivede l'entrata. Gli SVG sono generati qui
// dal codice della grafica (nessun testo esterno), con id e classi prefissati "gpc-" per non scontrarsi col resto
// dell'app. Data, anno e stato "In diretta" vengono dalla gara vera; nome e luogo dalla grafica, tranne il GP del
// Bahrain 2026 che si corre a Sepang (dati dell'app). Con "Rimuovi animazioni" tutto fermo (CSS + via le <animate>).
import React, { useEffect, useRef, useState } from "react";

// ---------- helper (dalla grafica) ----------
const f1 = n => n.toFixed(1);
const st = (cx, cy, r, n = 5, f = "#fff", rot = 0, k = .42) => { let p = ""; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2 + rot * Math.PI / 180, rr = i % 2 ? r * k : r; p += (i ? "L" : "M") + f1(cx + Math.cos(a) * rr) + " " + f1(cy + Math.sin(a) * rr); } return `<path d="${p}z" fill="${f}"/>`; };
// Union Jack esatta (proporzioni 60x30, croce di S. Patrizio sfalsata)
const uj = (id, x, y, w, h, rot = 0, W = "#fff", R = "#C8102E", B = "#012169") => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${w / 60} ${h / 30})"><defs><clipPath id="u${id}"><path d="M0 0v30h60V0z"/></clipPath><clipPath id="t${id}"><path d="M30 15h30v15z v15h-30z h-30v-15z v-15h30z"/></clipPath></defs><g clip-path="url(#u${id})"><path d="M0 0v30h60V0z" fill="${B}"/><path d="M0 0l60 30m0-30L0 30" stroke="${W}" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#t${id})" stroke="${R}" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="${W}" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="${R}" stroke-width="6"/></g></g>`;
// bandiera che sventola: bordo alto a onda animato + ombre che scorrono (bandiera intera, nessuna cucitura)
const wave = (id, inner, amp = 6, x0 = 0) => { const P = ph => { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = -10 + 220 * t, k = Math.max(0, (x - x0) / (200 - x0)), a = amp * (.2 + .8 * k); pts.push(f1(x) + " " + f1(amp + a * Math.sin(t * Math.PI * 2.4 - ph))); } return "M" + pts.join("L") + "L210 170L-10 170Z"; }; const vals = [0, 1, 2, 3, 4].map(i => P(i * Math.PI / 2)).join(";"); return `<defs><clipPath id="w${id}"><path d="${P(0)}"><animate attributeName="d" dur="2.8s" repeatCount="indefinite" values="${vals}"/></path></clipPath><linearGradient id="g${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="84" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".3" stop-color="#fff" stop-opacity=".14"/><stop offset=".55" stop-color="#000" stop-opacity=".05"/><stop offset=".8" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity=".28"/><animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="84 0" dur="2.8s" repeatCount="indefinite"/></linearGradient></defs><g clip-path="url(#w${id})"><g transform="translate(0 ${amp})">${inner}</g><rect x="-10" width="220" height="170" fill="url(#g${id})"/></g>`; };
const ring = (cx, cy, r0, r1, t0, t1) => { const P = (r, t) => f1(cx + r * Math.cos(t)) + " " + f1(cy + r * Math.sin(t)); return `M${P(r0, t0)}L${P(r1, t0)}A${r1} ${r1} 0 0 1 ${P(r1, t1)}L${P(r0, t1)}A${r0} ${r0} 0 0 0 ${P(r0, t0)}z`; };

// ---------- motivi (dalla grafica) ----------
const AUS = [[142.5, -10.7], [143.5, -12.6], [143.8, -14], [145.3, -14.9], [145.4, -16.3], [146.3, -19], [148.7, -20.4], [149.5, -22.3], [151, -23.5], [152.4, -24.9], [153.2, -25.5], [153.1, -27], [153.6, -28.5], [153.1, -30.3], [152.5, -32], [151.3, -33.5], [150.8, -34.5], [150.1, -36], [149.9, -37.5], [147.5, -38], [146.3, -39.1], [145.5, -38.6], [144.7, -38.1], [143.5, -38.8], [142, -38.4], [140.6, -38], [139.8, -37.3], [139, -35.6], [138.5, -34.8], [137.6, -35.2], [137.8, -32.6], [136.6, -33.9], [135.6, -34.8], [134.2, -32.6], [131.2, -31.5], [129, -31.6], [126.5, -32.2], [124.5, -32.9], [123.5, -33.9], [120, -33.9], [118, -35], [116.5, -35], [115, -34.3], [115.7, -33.3], [115, -31.5], [115, -29.5], [114, -26.5], [113.6, -24.5], [113.8, -22.4], [114.2, -22], [116.7, -20.6], [119, -20], [121.5, -19], [122.5, -17.2], [124.3, -16.3], [126.6, -13.9], [128.2, -15], [129.5, -14.8], [130.2, -12.4], [131, -12.1], [133, -11.4], [136, -11.9], [136.8, -12.2], [135.9, -13.3], [136.5, -15.5], [137.8, -16.3], [139.5, -17.5], [140.8, -17.4], [141.6, -15], [141.5, -13]];
const TAS = [[144.6, -40.7], [148.3, -40.9], [148.3, -42.2], [147.6, -43.2], [146, -43.6], [145.2, -42.2]];
const pj = ([lo, la]) => f1(30 + (lo - 113.2) * 4.2) + " " + f1(4 + (-la - 10.7) * 4.2);
const AUSP = "M" + AUS.map(pj).join("L") + "zM" + TAS.map(pj).join("L") + "z";
// bandiera australiana adattata al riquadro del continente (x 60-196, y 8-119)
const AX = fx => 30 + fx / 10080 * 170, AY = fy => 4 + fy / 5040 * 138;
const SV = "M0 140L0 58L10 50L22 44L58 57L76 68L83 80L87 95L96 109L104 121L108 128L120 108L131 84L141 60L134 57L128 50L130 41L139 37L149 40L157 47L166 60L180 76L186 92L190 118L200 125L200 140Z";
const ROAD = "M0 150C40 138 90 130 112 120C132 110 134 96 124 86C116 77 122 64 140 58C160 52 182 48 205 42";
const UP = "M0 150C50 118 96 106 112 96C126 86 116 68 132 54C150 40 180 30 205 22L205 42C182 48 160 52 140 58C122 64 116 77 124 86C134 96 132 110 112 120C90 130 40 138 0 150Z";
const HP = "M240 34H125A35 35 0 0 0 125 104H240";
const M = {
  aus: () => `<defs><clipPath id="au"><path d="${AUSP}"/></clipPath><linearGradient id="aug" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A62C4"/><stop offset="1" stop-color="#0E2E78"/></linearGradient></defs><g class="float"><g clip-path="url(#au)"><rect x="25" y="0" width="180" height="150" fill="url(#aug)"/>${uj("au", 30, 4, 85, 69)}${st(AX(2520), AY(3780), 12.7, 7, "#fff", 0, .44)}${st(AX(7560), AY(840), 6.1, 7, "#fff", 0, .44)}${st(AX(7560), AY(4200), 6.1, 7, "#fff", 0, .44)}${st(AX(6300), AY(2205), 6.1, 7, "#fff", 0, .44)}${st(AX(8680), AY(1869), 6.1, 7, "#fff", 0, .44)}${st(AX(8064), AY(2730), 3.5, 5, "#fff", 0, .44)}</g></g>`,
  star: () => { const u = 10, bx = 110, by = 62; return `<g class="float">${st(bx, by, 3 * u, 5, "#FFDE00")}${[[5, -3], [7, -1], [7, 2], [5, 4]].map(([dx, dy]) => { const x = bx + dx * u, y = by + dy * u, a = Math.atan2(by - y, bx - x) * 180 / Math.PI + 90; return st(x, y, u, 5, "#FFDE00", a); }).join("")}</g>`; },
  sun: () => `<circle class="float" cx="135" cy="62" r="50" fill="#E8102E"/><path d="M40 0c30 20 70 30 88 70M90 30c10-6 22-6 30 0M110 50c4-12 16-18 26-16" stroke="#111" stroke-width="7" stroke-linecap="round" fill="none"/><g fill="#FFC3D3">${[[92, 28], [124, 30], [136, 34], [104, 46], [78, 16]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="3" ry="6" transform="rotate(${a}) translate(0 -5)"/>`).join("")}<circle r="2" fill="#E8102E"/></g>`).join("")}</g>`,
  sunset: () => `<defs><linearGradient id="su" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF4FD8"/><stop offset="1" stop-color="#FF9A3C"/></linearGradient></defs><circle class="float" cx="120" cy="62" r="50" fill="url(#su)"/>${[66, 78, 90, 102].map((y, i) => `<rect x="60" y="${y}" width="120" height="${3 + i}" fill="#3A0F6A"/>`).join("")}<path d="M168 140c0-40-4-70-10-92M158 48c-16-6-32 0-38 10M158 48c12-12 28-10 36-4M158 48c-2-16 6-26 16-28M158 48c-12-14-26-14-32-8" stroke="#150628" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M120 120c30-10 50-20 80-50M128 128c30-10 50-20 72-46" stroke="#3CF2FF" stroke-width="3" fill="none"/>`,
  leaf: () => wave("ca", `<rect width="200" height="140" fill="#fff"/><rect width="50" height="140" fill="#D80621"/><rect x="170" width="40" height="140" fill="#D80621"/><path d="M110 16l9 18 13-6-3 26 17-13 5 11 15-3-7 22 9 5-34 24 3 17-22-5v24h-7v-24l-22 5 3-17-34-24 9-5-7-22 15 3 5-11 17 13-3-26 13 6z" fill="#D80621"/>`, 7, 40),
  sail: () => `<path class="float" d="M120 10v110M120 14c40 30 60 70 66 100H120zM116 30c-24 30-40 60-46 84h46z" fill="#fff" stroke="#fff" stroke-width="2"/><path d="M120 14c40 30 60 70 66 100H120z" fill="#E8102E" clip-path="inset(0 0 50% 0)"/><path d="M60 128h140l-14 14H74z" fill="#E8102E"/>`,
  mosaic: () => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let t = ""; const C = ["#E8102E", "#FFC400", "#FF7A00", "#fff", "#B30F28", "#FFE066"]; for (let y = 0; y < 140; y += 14) for (let x = 40; x < 200; x += 14) { t += `<path d="M${f1(x + r() * 3)} ${f1(y + r() * 3)}l${f1(12 + r() * 3)} ${f1(r() * 3)}l${f1(r() * 3)} ${f1(12 + r() * 2)}l${f1(-12 - r() * 2)} ${f1(r() * 2)}z" fill="${C[Math.floor(r() * C.length)]}"/>`; } return `<defs><clipPath id="mo"><path d="M60 10c40-20 120-10 140 10v100c-30 20-70 30-110 10S40 50 60 10z"/></clipPath></defs><g clip-path="url(#mo)" class="float"><rect x="40" width="160" height="140" fill="#7A0A1A"/>${t}</g>`; },
  peaks: () => `<path d="M20 140L90 40l26 36 26-56 68 120z" fill="#E8102E"/><path d="M60 140l30-50 20 26z" fill="#9E0F23"/><path class="float" d="M90 40l14 20-14-6-12 10zM142 20l18 36-18-8-12 14z" fill="#fff"/>`,
  silverstone: () => `<defs><clipPath id="sv"><path d="${SV}"/></clipPath><linearGradient id="svs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs><g class="float"><path d="${SV}" fill="#16070F" stroke="#16070F" stroke-width="9" stroke-linejoin="round" transform="translate(2 3)"/><g clip-path="url(#sv)">${uj("gb", -40, -14, 300, 150, -10, "#F2EEE6", "#D3123A", "#1E2A6E")}<rect width="200" height="140" fill="url(#svs)"/></g><path d="${SV}" fill="none" stroke="#F2EEE6" stroke-width="4.5" stroke-linejoin="round"/></g>`,
  spa: () => `<path d="${ROAD}L205 150L0 150z" fill="#C8102E"/><path d="${UP}" fill="#E4BB3C"/><path d="${ROAD}" stroke="#0C0C12" stroke-width="13" fill="none"/><path d="${ROAD}" stroke="#2A2A33" stroke-width="1" fill="none" transform="translate(0 -5.5)"/><g transform="translate(-1.5 -7.5)" fill="none" stroke-width="3"><path d="${ROAD}" stroke="#F5D46A"/><path d="${ROAD}" stroke="#C8102E" stroke-dasharray="5 4"/></g>`,
  hairpin: () => `<g transform="rotate(-16 150 70)" fill="none"><path d="${HP}" stroke="#3A0816" stroke-width="46" transform="translate(5 10)"/><path d="${HP}" stroke="#2E8B57" stroke-width="46"/><path d="${HP}" stroke="#F3EAD7" stroke-width="37"/><path d="${HP}" stroke="rgba(255,255,255,.35)" stroke-width="28"/><path d="${HP}" stroke="#D2143A" stroke-width="26"/><path d="${HP}" stroke="#fff" stroke-width="2" stroke-dasharray="7 6" opacity=".9"/></g>`,
  tulip: () => wave("nl", `<rect width="200" height="34" fill="#AE1C28"/><rect y="34" width="200" height="33" fill="#fff"/><rect y="67" width="200" height="73" fill="#21468B"/>`, 6, 40) + `<g class="float"><path d="M110 10h56v54c0 26-14 40-28 48-14-8-28-22-28-48z" fill="#F08A00" stroke="#C86A00" stroke-width="3"/><path d="M128 30c6-6 14-4 16 2 4-2 8 2 6 6l-4 4 6 6-6 4c2 10-6 18-14 18-4 8-10 8-12 2 6-2 6-6 2-8l-4-14 6-4-4-6z" fill="#FFD23F"/></g>`,
  checker: () => wave("it", `<rect width="200" height="140" fill="#F4F5F0"/><rect width="94" height="140" fill="#009246"/><rect x="147" width="60" height="140" fill="#CE2B37"/>`, 7, 40) + (() => { const cx = 106, cy = 106, R = 50, A = v => (135 + 270 * v / 350) * Math.PI / 180, P = (r, v) => f1(cx + r * Math.cos(A(v))) + " " + f1(cy + r * Math.sin(A(v))), arc = (v0, v1, r) => `M${P(r, v0)}A${r} ${r} 0 ${(v1 - v0) * 270 / 350 > 180 ? 1 : 0} 1 ${P(r, v1)}`; let t = ""; for (let v = 0; v <= 350; v += 10) { const mj = v % 50 === 0; t += `<path d="M${P(R - 4, v)}L${P(mj ? R - 11 : R - 7, v)}" stroke="${v >= 300 ? "#FF4D5A" : "#fff"}" stroke-width="${mj ? 2 : 1}" stroke-linecap="round"/>`; if (v % 100 === 0) t += `<text x="${f1(cx + (R - 20) * Math.cos(A(v)))}" y="${f1(cy + (R - 20) * Math.sin(A(v)) + 3)}" font-size="9" font-weight="800" font-style="italic" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">${v}</text>`; } return `<g transform="rotate(-20 ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="${R + 5}" fill="#0E0F16" opacity=".94"/><circle cx="${cx}" cy="${cy}" r="${R + 5}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.5"/><path d="${arc(0, 120, R)}" stroke="#00A651" stroke-width="3" fill="none"/><path d="${arc(120, 240, R)}" stroke="#F4F5F0" stroke-width="3" fill="none"/><path d="${arc(240, 350, R)}" stroke="#E0303F" stroke-width="3" fill="none"/>${t}<text x="${cx}" y="${cy + 24}" font-size="8" font-weight="700" text-anchor="middle" fill="#A1A1AA" font-family="system-ui,sans-serif">km/h</text><g transform="rotate(37 ${cx} ${cy})"><animateTransform attributeName="transform" type="rotate" values="37 ${cx} ${cy};30 ${cx} ${cy};38 ${cx} ${cy};33 ${cx} ${cy};37 ${cx} ${cy}" dur="3s" repeatCount="indefinite"/><path d="M${cx - 7} ${cy - 1.6}L${cx + R - 6} ${cy}L${cx - 7} ${cy + 1.6}z" fill="#FF3B47"/></g><circle cx="${cx}" cy="${cy}" r="5" fill="#1A1B24" stroke="#fff" stroke-width="1.2"/></g>`; })(),
  fan: () => { const cx = 172, cy = 128, a0 = 186, a1 = 328, n = 24, T = d => d * Math.PI / 180; let leaf = "", rib = "", orn = ""; for (let i = 0; i < n; i++) { const t0 = T(a0 + (a1 - a0) * i / n), t1 = T(a0 + (a1 - a0) * (i + 1) / n), tm = (t0 + t1) / 2, lt = i % 2 === 0; leaf += `<path d="${ring(cx, cy, 50, 84, t0, t1)}" fill="${lt ? "#D9203F" : "#A8122D"}"/><path d="${ring(cx, cy, 84, 128, t0, t1)}" fill="${lt ? "#F5CB5C" : "#C9952E"}"/><path d="${ring(cx, cy, 128, 150, t0, t1)}" fill="${lt ? "#D9203F" : "#A8122D"}"/>`; orn += `<circle cx="${f1(cx + 106 * Math.cos(tm))}" cy="${f1(cy + 106 * Math.sin(tm))}" r="2.6" fill="none" stroke="#9C6A16" stroke-width="1"/><circle cx="${f1(cx + 140 * Math.cos(tm))}" cy="${f1(cy + 140 * Math.sin(tm))}" r="2.4" fill="#6E0A1C"/><circle cx="${f1(cx + 153 * Math.cos(tm))}" cy="${f1(cy + 153 * Math.sin(tm))}" r="4.2" fill="${lt ? "#D9203F" : "#A8122D"}"/>`; rib += `<path d="M${cx} ${cy}L${f1(cx + 52 * Math.cos(t0))} ${f1(cy + 52 * Math.sin(t0))}" stroke="#E2B24A" stroke-width="2.4" stroke-linecap="round"/>`; } return `<g class="float">${leaf}${orn}${rib}<path d="M${cx} ${cy}L${f1(cx + 52 * Math.cos(T(a1)))} ${f1(cy + 52 * Math.sin(T(a1)))}" stroke="#E2B24A" stroke-width="2.4"/><circle cx="${cx}" cy="${cy}" r="5" fill="#8A5A10" stroke="#E2B24A" stroke-width="1.5"/><path d="M${cx} ${cy + 5}v10" stroke="#E2B24A" stroke-width="1.5"/><path d="M${cx - 3} ${cy + 15}h6l2 12h-10z" fill="#E2B24A"/></g>`; },
  flame: () => `<g class="float"><path d="M70 140c0-50 20-80 40-120 8 40 10 80 0 120z" fill="#00B5E2"/><path d="M100 140c0-60 20-90 46-130 10 50 14 90 0 130z" fill="#EF3340"/><path d="M140 140c0-40 20-70 50-100 4 40 4 70-10 100z" fill="#509E2F"/><circle cx="126" cy="96" r="12" fill="#fff"/><circle cx="130" cy="94" r="10" fill="#EF3340"/>${st(140, 94, 5, 8)}</g>`,
  dunesW: () => `<path class="float" d="M40 120L70 60l20 30 30-60 30 50 20-30 30 70z" fill="#fff"/><path d="M40 140v-20l20-12 20 12 20-12 20 12 20-12 20 12 20-12 20 12v20z" fill="#CE1126"/><path d="M118 20a14 14 0 1 0 14 18 12 12 0 1 1-14-18z" fill="#FFCC00"/>${st(150, 24, 9, 14, "#FFCC00")}`,
  moon: () => `<g class="float"><circle cx="120" cy="70" r="46" fill="#fff"/><circle cx="138" cy="64" r="42" fill="#A8112C"/>${[[150, 44], [164, 56], [160, 74], [140, 74], [136, 56]].map(([x, y]) => st(x, y, 5)).join("")}</g>`,
  lone: () => wave("tx", `<rect width="200" height="50" fill="#fff"/><rect y="50" width="200" height="90" fill="#BF0A30"/><rect width="100" height="140" fill="#002868"/>${st(70, 50, 24)}`, 7, 40),
  picado: () => { const pat = `<path d="M0 0h40v44l-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6z" fill="#fff"/><g fill="#000">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="20" cy="22" rx="1.8" ry="4.2" transform="rotate(${a} 20 22) translate(0 -5.6)"/>`).join("")}<circle cx="20" cy="22" r="2.4"/>${[[20, 8], [20, 36], [8, 22], [32, 22]].map(([x, y]) => `<rect x="${x - 2}" y="${y - 2}" width="4" height="4" transform="rotate(45 ${x} ${y})"/>`).join("")}${[6, 10, 14, 18, 22, 26, 30, 34].map(x => `<circle cx="${x}" cy="41.5" r=".9"/>`).join("")}</g><g fill="none" stroke="#000" stroke-width="1.6"><path d="M4 9V4h5M36 9V4h-5M4 31v5h5M36 31v5h-5"/></g>`; const ban = (x, y, sc, c, rot, d) => `<g transform="translate(${x} ${y}) rotate(${rot} 20 0) scale(${sc})"><g class="float" style="animation-delay:${d}s"><path d="M0 0h40v44l-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6-2.5-6-2.5 6z" fill="${c}" mask="url(#pp)"/></g></g>`; const G = "#1E9E63", W = "#EFE6D2", R = "#D8174A"; return `<defs><mask id="pp" maskUnits="userSpaceOnUse" x="-2" y="-2" width="44" height="56">${pat}</mask></defs><path d="M30 1Q110 6 210 1" stroke="rgba(255,255,255,.35)" fill="none"/><path d="M50 72Q130 77 210 72" stroke="rgba(255,255,255,.35)" fill="none"/>${ban(40, -2, 1.28, G, -2, 0)}${ban(94, -1, 1.28, W, 1, .4)}${ban(148, -2, 1.28, R, -1, .8)}${ban(202, -1, 1.28, G, 2, 1.2)}${ban(60, 72, 1.12, R, 2, .2)}${ban(108, 73, 1.12, G, -1, .6)}${ban(156, 72, 1.12, W, 1, 1)}${ban(204, 73, 1.12, R, -2, 1.4)}`; },
  globe: () => wave("br", `<rect width="200" height="140" fill="#009C3B"/><path d="M50 70l75-52 75 52-75 52z" fill="#FFDF00"/><circle cx="125" cy="70" r="31" fill="#002776"/><path d="M95 64c20-8 44-6 60 8" stroke="#fff" stroke-width="5" fill="none"/>`, 6, 40),
  cards: () => `<g class="float"><g transform="rotate(-14 110 60)"><rect x="80" y="10" width="54" height="76" rx="6" fill="#fff"/><path d="M107 34c-10 10-14 18-6 22 3 1 5-1 6-3 1 2 3 4 6 3 8-4 4-12-6-22z" fill="#E8102E"/></g><g transform="rotate(10 150 60)"><rect x="120" y="16" width="54" height="76" rx="6" fill="#fff" stroke="#ddd"/><path d="M147 36c-12 12-14 20-6 22 3 0 5-2 6-4-1 6-2 8-4 10h8c-2-2-3-4-4-10 1 2 3 4 6 4 8-2 6-10-6-22z" fill="#111"/></g>${[[100, 108, "#E8102E"], [132, 116, "#2A5BD7"], [160, 106, "#E8102E"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="15" fill="${c}"/><circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="5 5"/><circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#fff" stroke-width="1.5"/>`).join("")}</g>`,
  qatar: () => wave("qa", `<rect width="200" height="140" fill="#8A1538"/><path d="M40 0h56${Array.from({ length: 9 }, () => `l-14 ${f1(140 / 18)}l14 ${f1(140 / 18)}`).join("")}H40z" fill="#fff"/>`, 6, 40),
  uae: () => wave("ae", `<rect width="200" height="34" fill="#00732F"/><rect y="34" width="200" height="33" fill="#fff"/><rect y="67" width="200" height="73" fill="#000"/><rect width="90" height="140" fill="#FF0000"/>`, 7, 40),
};

// skyline originale generata dal nome (dalla grafica)
export function cityPath(seed) { let s = 0; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0; const r = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296; let x = 0, d = "M0 70"; while (x < 400) { const w = 10 + r() * 26, h = 12 + r() * 44; d += `V${f1(70 - h)}H${f1(x + w)}`; if (r() > .85) d += `V${f1(70 - h - 16)}h3V${f1(70 - h)}`; x += w; } return d + "V70z"; }

// [circuitId, nome, luogo, colore, motivo, sfondo speciale] nell'ordine del calendario 2026 (data/f1-2026.js)
const GP = [
  ["au-1953", "Australian", "Melbourne, Australia", "#123C8C", "aus"],
  ["cn-2004", "Chinese", "Shanghai, Cina", "#B3122E", "star"],
  ["jp-1962", "Japan", "Suzuka, Giappone", "#9E0F2B", "sun"],
  ["us-2022", "Miami", "Miami, USA", "#6A1BB0", "sunset"],
  ["ca-1978", "Canadian", "Montréal, Canada", "#B3122E", "leaf"],
  ["mc-1929", "Monaco", "Monte Carlo, Monaco", "#B3122E", "sail"],
  ["es-1991", "Barcelona", "Barcellona, Spagna", "#B8650C", "mosaic"],
  ["at-1969", "Austrian", "Spielberg, Austria", "#A3112A", "peaks"],
  ["gb-1948", "British", "Silverstone, Regno Unito", "#B0103A", "silverstone", "linear-gradient(105deg,#13306E 0%,#5A1A55 45%,#C8103A 100%)"],
  ["be-1925", "Belgian", "Spa, Belgio", "#B8901E", "spa", "linear-gradient(100deg,#2A1E08 0%,#B98F1F 42%,#C8102E 100%)"],
  ["hu-1986", "Hungarian", "Budapest, Ungheria", "#9A0F2E", "hairpin"],
  ["nl-1948", "Dutch", "Zandvoort, Paesi Bassi", "#B85410", "tulip"],
  ["it-1922", "Italian", "Monza, Italia", "#0E6B35", "checker"],
  ["es-2026", "Spanish", "Madrid, Spagna", "#A50F2A", "fan"],
  ["az-2016", "Azerbaijan", "Baku, Azerbaigian", "#0E5E8A", "flame"],
  ["my-1999", "Bahrain", "Sepang, Malesia", "#14306E", "dunesW"],
  ["sg-2008", "Singapore", "Marina Bay, Singapore", "#B3122E", "moon"],
  ["us-2012", "United States", "Austin, USA", "#123A7A", "lone"],
  ["mx-1962", "Mexico City", "Città del Messico, Messico", "#0D6B3A", "picado"],
  ["br-1940", "São Paulo", "San Paolo, Brasile", "#0F7A36", "globe"],
  ["us-2023", "Las Vegas", "Las Vegas, USA", "#7A0FA8", "cards"],
  ["qa-2004", "Qatar", "Lusail, Qatar", "#7A1030", "qatar"],
  ["ae-2009", "Abu Dhabi", "Yas Island, Emirati Arabi", "#7A6A2A", "uae"],
];
const BY_CIRCUIT = {};
GP.forEach(([cid, name, place, color, motif, bg]) => { BY_CIRCUIT[cid] = { name, place, color, motif, bg }; });
export const hasCover = circuitId => !!BY_CIRCUIT[circuitId];

// id e classi prefissati: nello stesso documento ci sono altri SVG dell'app
const motifCache = {};
export function motifSvg(key) {
  if (!motifCache[key]) motifCache[key] = M[key]().replace(/id="([^"]+)"/g, 'id="gpc-$1"').replace(/url\(#([^)]+)\)/g, "url(#gpc-$1)").replace(/class="float"/g, 'class="gpc-float"');
  return motifCache[key];
}

const MESI = ["GEN", "FEB", "MAR", "APR", "MAG", "GIU", "LUG", "AGO", "SET", "OTT", "NOV", "DIC"];
export const coverDate = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? `${+m[3]} ${MESI[+m[2] - 1]}` : ""; };

const reduced = () => { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };

// race: { circuitId, name (italiano, per i lettori di schermo), date }; live: gara messa "In diretta"
export default function CopertinaGP({ race, live = false, total = 0 }) {
  const g = BY_CIRCUIT[race && race.circuitId];
  const [run, setRun] = useState(0);
  const motifRef = useRef(null);
  useEffect(() => { if (reduced() && motifRef.current) motifRef.current.querySelectorAll("animate,animateTransform").forEach(a => a.remove()); }, [run, race && race.circuitId]);
  if (!g) return null;
  const year = String(race.date || "").slice(0, 4) || "2026";
  const replay = () => setRun(n => n + 1);
  const label = `${live ? "In diretta" : "Prossima gara"}: ${race.name}, ${coverDate(race.date)}. Tocca per rivedere l'animazione`;
  return (
    <div className="gpc" data-gp-cover={race.circuitId} tabIndex={0} role="button" aria-label={label} onClick={replay}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); replay(); } }}>
      <span className="gpc-sr">{live ? "IN DIRETTA" : "PROSSIMA GARA"} · {race.name}{race.round && total ? ` · ROUND ${race.round}/${total}` : ""}</span>
      <div key={run} className="gpc-run">
        <div className="gpc-bg" style={{ background: g.bg || `linear-gradient(200deg,${g.color} 0%,${g.color}cc 22%,#0B0C14 72%)` }} />
        <svg ref={motifRef} className="gpc-motif" viewBox="0 0 200 140" preserveAspectRatio="xMaxYMin meet" aria-hidden="true" dangerouslySetInnerHTML={{ __html: motifSvg(g.motif) }} />
        <div className="gpc-fade" />
        <svg className="gpc-city" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true"><path d={cityPath(g.name)} /></svg>
        <div className="gpc-line" />
        <div className="gpc-txt" aria-hidden="true">
          <div className="gpc-yr">{year}</div>
          <div className="gpc-nm">{g.name}</div>
          <div className="gpc-gpx">GRAND PRIX</div>
          <div className="gpc-chips"><span className="gpc-chip">{g.place}</span>{live ? <span className="gpc-chip gpc-live">IN DIRETTA</span> : <span className="gpc-chip gpc-w">{coverDate(race.date)}</span>}</div>
        </div>
      </div>
    </div>
  );
}
