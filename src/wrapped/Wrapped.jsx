// 6/12, design "Sector 4: Wrapped" di Edoardo, coi dati veri (src/logic/wrapped.js). Storie a schermo intero: tocco a
// destra avanti, a sinistra indietro, tieni premuto = pausa, scorri su = Approfondisci. Ogni schermata si condivide o
// si scarica come immagine 1080×1920; dal riepilogo tutte le immagini e i dati (CSV, JSON) in uno ZIP.
// Il codice delle storie è quello del design (stringhe HTML dentro .wr), adattato: niente dati di esempio, niente
// "Prova i casi", testi legati a quello che c'è davvero. Sul telefono condividere e salvare passano dal menu di
// Android (Filesystem + Share di Capacitor), sul sito dal browser.
import React, { useEffect, useRef } from "react";
import { WR_CSS } from "./wrappedCss";
import { summaryTiles, csvRows } from "../logic/wrapped";

const n = (v, dd = 0) => { const [i, f] = (+v).toFixed(dd).split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (f ? "," + f : ""); };
const sum = a => a.reduce((x, y) => x + y, 0);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ad = s => (/^[aeiouAEIOU]/.test(String(s || "")) ? "ad " : "a ");

const TRACK = "M40 150 C40 110 60 100 90 100 L160 100 C190 100 200 80 200 60 C200 35 225 25 250 35 C275 45 275 80 255 95 L235 110 C220 122 230 150 260 155 C280 158 280 180 255 182 L70 182 C50 182 40 170 40 150 Z";
const SUN = (x, y, s, c = "var(--p-butter)") => `<svg style="position:absolute;left:${x};top:${y};width:${s}px;height:${s}px" viewBox="-65 -65 130 130" aria-hidden="true"><g class="sun">${[...Array(12)].map((_, i) => `<rect x="-3" y="-62" width="6" height="16" rx="3" fill="${c}" transform="rotate(${i * 30})"/>`).join("")}</g><circle r="40" fill="${c}"/></svg>`;
const WAVES = (a = .35, b = .6) => `<svg style="position:absolute;left:0;bottom:0;width:200%;height:90px" viewBox="0 0 800 90" preserveAspectRatio="none" aria-hidden="true"><g class="wave"><path d="M0 40 Q50 15 100 40 T200 40 T300 40 T400 40 T500 40 T600 40 T700 40 T800 40 T900 40 T1000 40 V90 H0Z" fill="rgba(255,255,255,${a})"/></g><g class="wave" style="animation-duration:4s"><path d="M0 60 Q50 40 100 60 T200 60 T300 60 T400 60 T500 60 T600 60 T700 60 T800 60 T900 60 T1000 60 V90 H0Z" fill="rgba(255,255,255,${b})"/></g></svg>`;
const HELMET = c => `<g class="helm"><clipPath id="wrHc"><path d="M30 108C26 60 68 18 124 18c46 0 72 34 69 76l-2 26c-1 12-10 18-22 18H72c-22 0-40-12-42-30z"/></clipPath><g clip-path="url(#wrHc)"><rect width="200" height="160" fill="${c}"/><path d="M20 40C70 18 150 14 210 34v14C150 30 70 34 20 56z" fill="#fff"/><path d="M20 124h190v20H20z" fill="#111"/></g>
 <path d="M38 80c8-20 40-28 84-26l30 4c6 1 8 8 4 14l-8 18c-2 5-7 8-13 8H52c-9 0-16-9-14-18z" fill="#1d1630"/><path d="M52 66c18-6 44-8 70-6" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round" fill="none"/>
 <path d="M30 108C26 60 68 18 124 18c46 0 72 34 69 76l-2 26c-1 12-10 18-22 18H72c-22 0-40-12-42-30z" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2"/></g>`;
const CUP = (x, y, on, i) => `<g transform="translate(${x} ${y})"><g class="cup" style="--i:${i}"><path d="M8 4h28v14a14 14 0 0 1-28 0z" fill="${on ? "var(--acc)" : "none"}" stroke="${on ? "var(--acc)" : "currentColor"}" stroke-opacity="${on ? 1 : .35}" stroke-width="3"/><path d="M8 8H2v4a8 8 0 0 0 8 8M36 8h6v4a8 8 0 0 1-8 8M22 32v8M13 44h18" fill="none" stroke="${on ? "var(--acc)" : "currentColor"}" stroke-opacity="${on ? 1 : .35}" stroke-width="3" stroke-linecap="round"/></g></g>`;
const ICON = {
  share: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13V3M6 6.5L10 3l4 3.5"/><path d="M4 11v4.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>',
  save: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v10M6 9.5l4 3.5 4-3.5"/><path d="M4 15.5h12"/></svg>',
  up: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l4-4 4 4"/></svg>',
};

// ---- piccoli grafici (come nel design)
const stats = a => `<div class="ds">${a.filter(x => x[1] != null && x[1] !== "").map(([l, v]) => `<div><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join("")}</div>`;
const note = t => `<p class="dn">${t}</p>`;
const hbars = (a, max) => `<div class="hb">${a.map(([l, v, t]) => `<div class="hr"><span>${esc(l)}</span><i><b style="--w:${Math.max(3, v / (max || 1) * 100)}%"></b></i><em>${esc(t)}</em></div>`).join("")}</div>`;
function vbars(v, lab, hi) {
  const W = 340, H = 130, bw = W / v.length, mx = Math.max(1, ...v), step = v.length > 12 ? 3 : 1;
  return `<svg class="vb" viewBox="0 0 ${W} ${H + 22}">${v.map((x, i) => { const h = Math.max(2, x / mx * H); return `<rect x="${i * bw + bw * .15}" y="${H - h}" width="${bw * .7}" height="${h}" rx="2" fill="var(--hl)" fill-opacity="${i === hi ? 1 : .4}"/>`; }).join("")}
 ${lab.map((l, i) => ((i % step === 0 && Math.abs(i - hi) > 1) || i === hi ? `<text x="${i * bw + bw / 2}" y="${H + 15}" text-anchor="middle" font-size="10" font-weight="${i === hi ? 900 : 600}" fill="${i === hi ? "#fff" : "#A1A1AA"}" font-family="Titillium Web">${esc(l)}</text>` : "")).join("")}</svg>`;
}
function heatSvg(m, c, cls) {
  const g = 2, ox = 18, oy = 4, W = ox + 24 * (c + g), H = oy + 7 * (c + g) + 16, days = "LMMGVSD";
  let s = "", mx = -1, pd = 0, ph = 0;
  m.forEach((r, dd) => r.forEach((v, h) => { if (v > mx) { mx = v; pd = dd; ph = h; } }));
  m.forEach((r, dd) => r.forEach((v, h) => { s += `<rect class="${cls}" style="--c:${h}" x="${ox + h * (c + g)}" y="${oy + dd * (c + g)}" width="${c}" height="${c}" rx="2.5" fill="${cls ? "var(--acc)" : "var(--hl)"}" fill-opacity="${(.08 + v * .92).toFixed(2)}"/>`; }));
  s += `<rect class="hot" x="${ox + ph * (c + g) - 1}" y="${oy + pd * (c + g) - 1}" width="${c + 2}" height="${c + 2}" rx="3" fill="none" stroke="${cls ? "var(--ink)" : "#fff"}" stroke-width="2"/>`;
  return `<svg class="vb" viewBox="0 0 ${W} ${H}" aria-hidden="${!!cls}">${s}${[...days].map((t, i) => `<text x="2" y="${oy + i * (c + g) + c - 2}" font-size="${c * .75}" font-weight="700" fill="currentColor" opacity=".7" font-family="Titillium Web">${t}</text>`).join("")}${[0, 6, 12, 18].map(h => `<text x="${ox + h * (c + g)}" y="${H - 2}" font-size="9" font-weight="700" fill="currentColor" opacity=".7" font-family="Titillium Web">${h}:00</text>`).join("")}</svg>`;
}
function calSvg(C, s0, len, anim) {
  const c = 6, g = 1.5, cols = Math.ceil(C.length / 7), half = Math.ceil(cols / 2), gap = 10, W = Math.max(1, half) * (c + g), H = 14 * (c + g) + gap;
  let s = "";
  C.forEach((v, i) => { const col0 = Math.floor(i / 7), b = col0 >= half ? 1 : 0, col = col0 - b * half, row = i % 7, inS = i >= s0 && i < s0 + len; s += `<rect class="${anim ? "cell" : ""}" style="--c:${col0 * .4}" x="${col * (c + g)}" y="${row * (c + g) + b * (7 * (c + g) + gap)}" width="${c}" height="${c}" rx="1.5" fill="${inS ? (anim ? "var(--acc)" : "var(--hl)") : "currentColor"}" fill-opacity="${inS ? 1 : v ? .45 : .07}"/>`; });
  return `<svg class="vb" viewBox="-2 -2 ${W + 4} ${H + 4}" aria-hidden="true">${s}</svg>`;
}
function eloSvg(e, anim) {
  const v = e.vals, W = 358, H = anim ? 220 : 150, mn = Math.min(...v) - 40, mx = Math.max(...v) + 40, X = i => i / (v.length - 1) * W, Y = y => H - (y - mn) / (mx - mn) * H, pk = v.indexOf(Math.max(...v)), c = anim ? "var(--acc)" : "var(--hl)";
  const line = "M" + v.map((y, i) => `${X(i).toFixed(1)},${Y(y).toFixed(1)}`).join(" L"), id = "wrEg" + (anim ? 1 : 0), L = e.labels;
  return `<svg class="${anim ? "" : "vb"}" viewBox="-8 -12 ${W + 16} ${H + 34}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
  ${[0, 1, 2, 3].map(i => `<line x1="0" x2="${W}" y1="${i * H / 3}" y2="${i * H / 3}" stroke="currentColor" stroke-opacity=".12"/>`).join("")}
  <path class="${anim ? "area" : ""}" d="${line} L${W},${H} L0,${H}Z" fill="url(#${id})"/><path class="${anim ? "ln" : ""}" pathLength="1" d="${line}" fill="none" stroke="${c}" stroke-width="${anim ? 4 : 3}" stroke-linejoin="round" stroke-linecap="round"/>
  <g class="${anim ? "pk" : ""}"><circle class="pulse" cx="${X(pk)}" cy="${Y(v[pk])}" r="6" fill="${c}"/><circle cx="${X(pk)}" cy="${Y(v[pk])}" r="6" fill="${c}" stroke="${anim ? "var(--bg)" : "#0F0F12"}" stroke-width="3"/></g>
  ${pk > 1 ? `<text x="0" y="${H + 22}" font-size="12" font-weight="700" fill="currentColor" opacity=".6" font-family="Titillium Web">${esc(L[0])}</text>` : ""}<text x="${X(pk)}" y="${H + 22}" text-anchor="${pk === v.length - 1 ? "end" : pk === 0 ? "start" : "middle"}" font-size="12" font-weight="900" fill="currentColor" font-family="Titillium Web">${esc(L[pk])}</text>${pk < v.length - 2 ? `<text x="${W}" y="${H + 22}" text-anchor="end" font-size="12" font-weight="700" fill="currentColor" opacity=".6" font-family="Titillium Web">${esc(L[v.length - 1])}</text>` : ""}</svg>`;
}

// ---- le schermate, coi dati veri (d: buildWrapped().d)
function screens(d, ED) {
  const st = ED === "st", Y = d.year;
  return {
    intro: { dur: 7000, txt: () => ({}),
      html: () => `<div class="lay"><div class="gantry">${[0, 1, 2, 3, 4].map(() => `<div class="pod"><i></i><i></i></div>`).join("")}</div>
   <h1 class="title">${st ? `<span style="--i:0">Il tuo</span><span class="w" style="--i:1">${Y}</span><span style="--i:2">in pista</span>` : `<span style="--i:0">La tua</span><span class="w" style="--i:1">estate</span><span style="--i:2">in pista</span>`}</h1>
   <p class="tap">${st ? "Semaforo spento. Vediamo com'è andata." : "Semaforo verde per le vacanze."}<br>Tocca a destra per andare avanti.</p></div>
   <div class="bgl">${st ? `<div class="kerb" style="bottom:56px"></div><div class="kerb" style="bottom:4px;animation-direction:reverse"></div>` : SUN("62%", "72%", 120) + WAVES()}</div><div class="flash"></div>` },
    laps: { dur: 12000, title: "Giri guardati",
      txt: () => ({ kick: st ? "Quest'anno su Sector 4 hai seguito" : "Prima della pausa su Sector 4 hai seguito", big: d.laps.total, unit: "giri di gara",
        sub: `Circa <b>${n(Math.round(d.laps.total * 5.2))} km</b>. Il GP più seguito: <b>${esc(d.laps.top.name)}</b>, ${d.laps.top.n} giri.`, est: "km stimati con 5,2 km a giro" }),
      vis: () => `<svg viewBox="25 20 265 172" aria-hidden="true"><path d="${TRACK}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="16" stroke-linejoin="round"/><path class="trk" pathLength="1" d="${TRACK}" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linejoin="round"/><path id="wrTk" d="${TRACK}" fill="none"/><g class="car"><circle r="8" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"><animateMotion dur="3.2s" repeatCount="indefinite"><mpath href="#wrTk"/></animateMotion></circle></g></svg>`,
      bg: () => (ED === "es" ? WAVES(.25, .4) : ""),
      det: () => { const L = d.laps.list, hi = L.indexOf(d.laps.top); return stats([["Giri", n(d.laps.total)], ["GP seguiti", d.laps.gps], ["Sessioni", d.laps.sessions]]) + `<h3 class="dh3">Giri seguiti, GP per GP</h3>` + vbars(L.map(x => x.n), L.map(x => x.short), hi) + note("Conta i giri delle gare e delle Sprint che avevi sullo schermo, in diretta o rivedendole. I km sono stimati con una pista media di 5,2 km."); } },
    night: { dur: 12000, title: "Di notte",
      txt: () => ({ kick: st ? "Per la Formula 1 sei rimasto sveglio di notte" : "Prima delle vacanze, di notte hai seguito", big: d.night.sessions, unit: d.night.sessions === 1 ? "sessione tra mezzanotte e le 7" : "sessioni tra mezzanotte e le 7",
        sub: d.night.first ? `La più presto alle <b>${esc(d.night.first)}</b>. Ne valeva la pena.` : "Ne valeva la pena." }),
      bg: () => [...Array(30)].map((_, i) => `<i class="star" style="left:${(i * 53) % 370 + 8}px;top:${(i * 97) % 760 + 60}px;animation-delay:${(i % 7) * .35}s"></i>`).join(""),
      vis: () => `<svg viewBox="0 0 300 190" aria-hidden="true"><circle cx="236" cy="48" r="34" fill="var(--acc)"/><circle cx="252" cy="36" r="30" fill="var(--bg)"/><text class="zz" x="196" y="96">z</text><text class="zz" x="210" y="88" style="animation-delay:1s">Z</text><text class="zz" x="188" y="104" style="animation-delay:2s">z</text>
   <g class="clock"><circle cx="70" cy="128" r="42" fill="#fff" stroke="currentColor" stroke-width="5"/><path d="M70 128V104M70 128l15 10" stroke="#000" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="86" r="12" fill="var(--acc)"/><circle cx="102" cy="86" r="12" fill="var(--acc)"/></g>
   ${d.night.first ? `<text x="130" y="146" font-family="Titillium Web" font-style="italic" font-weight="900" font-size="54" fill="var(--acc)">${esc(d.night.first)}</text>` : ""}</svg>`,
      det: () => stats([["Sessioni di notte", d.night.sessions], ["La più presto", d.night.first || ""]]) + `<h3 class="dh3">Dove hai fatto più notti</h3>` + hbars(d.night.list.map(([g, c]) => [g, c, String(c)]), Math.max(...d.night.list.map(x => x[1]))) + note("Conta le sessioni che avevi sullo schermo tra mezzanotte e le 7, ora del tuo telefono.") },
    words: { dur: 12000, title: "Parole lette",
      txt: () => ({ kick: st ? "Tra notizie e approfondimenti hai letto" : "Sotto l'ombrellone e non solo hai letto", big: d.words.words, unit: "parole",
        sub: `In <b>${n(d.words.reads)} notizie</b>. Più o meno <b>${n(d.words.words / 60000, 1)} romanzi</b>, solo di Formula 1.`, est: "contate dal testo delle notizie che hai letto" }),
      vis: () => { const W = ED === "st" ? ["UNDERCUT", "BOX BOX", "DRS", "SAFETY CAR", "POLE", "GIRO VELOCE", "PENALITÀ", "SORPASSO", "GOMME DURE", "BANDIERA ROSSA"] : ["GRANITA", "UNDERCUT", "OMBRELLONE", "DRS", "CREMA SOLARE", "POLE", "AMACA", "SORPASSO", "GELATO", "BOX BOX"];
        return `<div class="marq" aria-hidden="true">${[0, 1, 2, 3, 4].map(r => { const s = W.slice(r * 2).concat(W.slice(0, r * 2)).join(" · ") + " · "; return `<div class="row" style="animation-duration:${14 + r * 2}s">${s}${s}</div>`; }).join("")}</div>`; },
      det: () => { const M = d.words.months; return stats([["Parole", n(d.words.words)], ["Notizie lette", n(d.words.reads)], d.words.saved != null ? ["Salvate", n(d.words.saved)] : ["", ""]]) + (M.length > 1 ? `<h3 class="dh3">Parole lette ogni mese</h3>` + vbars(M.map(x => x[1]), M.map(x => x[0]), M.map(x => x[1]).indexOf(Math.max(...M.map(x => x[1])))) : "") + (d.words.cats.length ? `<h3 class="dh3">Cosa leggi di più</h3>` + hbars(d.words.cats.map(([c, p]) => [c, p, p + "%"]), Math.max(...d.words.cats.map(x => x[1]))) : "") + note(`La notizia più lunga che hai letto: ${n(d.words.longest)} parole.`); } },
    driver: { dur: 12000, title: "Pilota del cuore",
      txt: () => { const D = d.driver, bits = []; if (D.news) bits.push(`hai letto <b>${D.news} ${D.news === 1 ? "notizia" : "notizie"}</b> su di lui`); if (D.visits) bits.push(`aperto il suo profilo <b>${D.visits} ${D.visits === 1 ? "volta" : "volte"}</b>`); if (D.squad) bits.push(`l'hai avuto nel Fanta per <b>${D.squad} GP</b>`);
        const s = bits.length ? bits.join(", ").replace(/, ([^,]*)$/, " e $1") + "." : "L'hai scelto nel tuo profilo.";
        return { kick: D.chosen ? (st ? "Il tuo pilota del cuore" : "Il tuo amore dell'estate") : "Il pilota che hai seguito di più", big: String(D.last).toUpperCase(), word: 1, unit: [D.first, D.team].filter(Boolean).join(" · "), sub: s.charAt(0).toUpperCase() + s.slice(1) }; },
      vis: () => `<svg viewBox="0 0 220 170" aria-hidden="true"><text x="110" y="128" text-anchor="middle" font-family="Titillium Web" font-style="italic" font-weight="900" font-size="150" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2">${esc(d.driver.num)}</text><g transform="translate(14 6)">${HELMET(d.driver.color)}</g></svg>`,
      det: () => stats([["Notizie su di lui", d.driver.news], ["Visite al profilo", d.driver.visits], ["GP nella tua squadra", d.driver.squad]]) + (d.driver.others.length > 1 ? `<h3 class="dh3">I piloti che segui di più</h3>` + hbars(d.driver.others.map(([p, v]) => [p, v, n(v)]), d.driver.others[0][1]) + note("Punti: 1 per notizia letta, 2 per profilo aperto, 3 per GP nella tua squadra Fanta.") : "") },
    moment: { dur: 13000, title: "Il tuo momento",
      txt: () => ({ kick: st ? "L'ora in cui apri di più Sector 4" : "Anche d'estate, la tua ora preferita", big: `${d.moment.hour}:00`, unit: `di ${d.moment.day}`, sub: `Su <b>${n(d.moment.opens)} aperture</b> registrate su questo telefono.` }),
      vis: () => heatSvg(d.moment.heat, 11, "cell"),
      det: () => stats([["Ora preferita", `${d.moment.hour}:00`], ["Giorno", d.moment.day], ["Aperture", n(d.moment.opens)]]) + `<h3 class="dh3">Quando apri l'app</h3>` + heatSvg(d.moment.heat, 12, "") + note("Più il quadratino è acceso, più volte hai aperto l'app in quell'ora. Due aperture a meno di 45 minuti contano una volta.") },
    streak: { dur: 13000, title: "Giorni di fila",
      txt: () => ({ kick: st ? "La tua serie più lunga" : "La tua serie più lunga prima delle ferie", big: d.streak.max, unit: "giorni di fila", sub: `Dal <b>${esc(d.streak.from)}</b> al <b>${esc(d.streak.to)}</b>. Sector 4 aperto ${d.streak.active} giorni su ${d.streak.total}.` }),
      vis: () => calSvg(d.streak.cal, d.streak.sStart, d.streak.max, true),
      det: () => stats([["Serie più lunga", d.streak.max + " giorni"], ["Giorni con l'app", `${d.streak.active}/${d.streak.total}`], ["Serie di adesso", d.streak.current + " giorni"]]) + `<h3 class="dh3">Giorno per giorno</h3>` + calSvg(d.streak.cal, d.streak.sStart, d.streak.max, false) + note("Ogni quadratino è un giorno, dal primo in cui hai aperto l'app. Il colore acceso è la serie più lunga.") },
    ads: { dur: 12000, title: "Video guardati",
      txt: () => ({ kick: st ? "Per sbloccare dati e notizie hai guardato" : "Prima della pausa hai guardato", big: d.ads.n, unit: "video con premio", sub: "Grazie: così Sector 4 resta gratis per tutti." }),
      vis: () => `<div class="adwrap">${[0, 1, 2, 3, 4].map(i => `<div class="adc" style="top:${18 - i * 5}px;--i:${4 - i};--x:${(i % 2 ? 1 : -1) * (150 + i * 20)}px;--r:${(i % 2 ? 1 : -1) * (22 + i * 6)}deg;z-index:${i}"><div>VIDEO<small>con premio</small></div></div>`).join("")}
   <svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" fill="var(--p-white)" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/></svg></div>`,
      det: () => stats([["Video guardati", n(d.ads.n)]]) + (d.ads.months.length > 1 ? `<h3 class="dh3">Video ogni mese</h3>` + vbars(d.ads.months.map(x => x[1]), d.ads.months.map(x => x[0]), d.ads.months.map(x => x[1]).indexOf(Math.max(...d.ads.months.map(x => x[1])))) : "") + note("Conta i video con premio guardati fino in fondo su questo telefono.") },
    preds: { dur: 12000, title: "Pronostici",
      txt: () => { const p = Math.round(d.preds.hit / d.preds.made * 100); return { kick: st ? "Hai fatto" : "Pronostici più caldi di agosto:", big: d.preds.made, unit: `pronostici, ${d.preds.hit} azzeccati`, sub: `Precisione: <b>${p}%</b>. Previsioni, sondaggi e meteo coi risultati veri.` }; },
      vis: () => { const p = Math.round(d.preds.hit / d.preds.made * 100); return `<svg viewBox="0 0 120 140" aria-hidden="true"><g class="ring"><circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="11"/><circle class="arc" cx="60" cy="60" r="50" fill="none" stroke="var(--acc)" stroke-width="11" stroke-linecap="round" pathLength="100" style="--p:${p}"/></g>
   <circle cx="60" cy="60" r="32" fill="currentColor" fill-opacity=".1"/><circle cx="60" cy="60" r="18" fill="currentColor" fill-opacity=".15"/><circle cx="60" cy="60" r="6" fill="currentColor"/>
   ${[[57, 55, 0], [65, 63, 1], [51, 65, 2]].map(([x, y, i]) => `<g class="dart" style="--i:${i}"><path d="M${x} ${y}l14-14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M${x + 12} ${y - 16}l6-2-2 6z" fill="var(--acc)"/></g>`).join("")}
   <text x="60" y="134" text-anchor="middle" font-family="Titillium Web" font-style="italic" font-weight="900" font-size="12" fill="currentColor">${p}% di precisione</text></svg>`; },
      det: () => stats([["Fatti", d.preds.made], ["Azzeccati", d.preds.hit], ["Precisione", Math.round(d.preds.hit / d.preds.made * 100) + "%"]]) + (d.preds.byType.length ? `<h3 class="dh3">Per tipo di pronostico</h3>` + hbars(d.preds.byType.map(([t, a, h]) => [t, h / a * 100, `${h}/${a}`]), 100) : "") + note("Contano solo quelli già chiusi, con la risposta giusta pubblicata.") },
    fanta: { dur: 12000, title: "Fanta",
      txt: () => { const F = d.fanta, fav = F.fav ? `Il più preso: <b>${esc(F.fav[0])}</b>, in squadra per ${F.fav[1]} GP.` : "";
        return F.swaps ? { kick: st ? "Al Fanta hai cambiato pilota" : "Più indeciso che davanti al gelato: hai cambiato pilota", big: F.swaps, unit: F.swaps === 1 ? "volta" : "volte", sub: [fav, F.pts ? `${n(F.pts)} punti in tutto.` : ""].filter(Boolean).join(" ") }
          : { kick: st ? "Al Fanta hai fatto" : "Prima della pausa al Fanta hai fatto", big: F.pts, unit: "punti", sub: fav || (F.best ? `Il GP migliore: ${esc(F.best[0])}.` : "") }; },
      vis: () => { const C = ["LEC", "NOR", "VER", "HAM", "PIA", "RUS", "ANT", "ALO", "SAI", "GAS"], F = d.fanta, fin = [F.fav ? F.fav[0] : C[0], ...(F.last || []).slice(0, 2).map(s => s.inn)];
        while (fin.length < 3) fin.push(C[fin.length + 3]);
        return `<div class="slots" aria-hidden="true">${fin.map((f, i) => { const s = [...C.slice(i * 3), ...C.slice(0, i * 3), ...C, f]; return `<div class="reel"><div class="strip" style="--d:${1.6 + i * .45}s;--y:${-(s.length - 1) * 78 - 3}px">${s.map(c => `<b>${esc(c)}</b>`).join("")}</div></div>`; }).join("")}</div>`; },
      det: () => { const F = d.fanta; return stats([["Cambi pilota", F.swaps], ["Punti", n(F.pts)], ["GP migliore", F.best ? `${F.best[0]} (${F.best[1]})` : ""]]) + (F.last.length ? `<h3 class="dh3">Gli ultimi cambi</h3><div class="tl">${F.last.map(s => `<div><span>${esc(s.gp)}</span><b>${esc(s.out)} → ${esc(s.inn)}</b></div>`).join("")}</div>` : "") + note("Dalla storia della tua squadra e dai punti veri dei weekend."); } },
    elo: { dur: 14000, title: "ELO",
      txt: () => { const E = d.elo, dlt = E.now - 1200; return { kick: st ? "Il tuo ELO B&T a fine stagione" : "Il tuo ELO B&T a metà stagione", big: E.now, unit: `${dlt >= 0 ? "+" : ""}${dlt} da inizio stagione`, sub: `Il picco: <b>${n(E.peak)}</b> dopo il ${esc(E.peakName)}.` }; },
      vis: () => eloSvg(d.elo, true),
      det: () => { const E = d.elo; return stats([["Inizio", "1.200"], ["Picco", n(E.peak)], ["Adesso", n(E.now)]]) + `<h3 class="dh3">GP per GP</h3>` + eloSvg(E, false) + `<div class="tl" style="margin-top:8px"><div><span>Weekend migliore</span><b>${esc(E.best[0])} ${E.best[1] >= 0 ? "+" : ""}${E.best[1]}</b></div><div><span>Weekend peggiore</span><b>${esc(E.worst[0])} ${E.worst[1]}</b></div></div>`; } },
    chat: { dur: 12000, title: "Chat",
      txt: () => ({ kick: st ? "In chat con gli altri tifosi hai mandato" : "Neanche in vacanza hai smesso: hai mandato", big: d.chat.n, unit: "messaggi", sub: d.chat.gp.length ? `La gara più chiacchierata: <b>${esc(d.chat.gp[0][0])}</b>, ${d.chat.gp[0][1]} messaggi tuoi.` : "Con gli altri tifosi di Sector 4." }),
      vis: () => { const B = [[d.chat.word || "BOX BOX!", 0], [`${n(d.chat.n)} messaggi`, 1]].concat(d.chat.gp.length ? [[d.chat.gp[0][0], 0]] : []); return `<div class="bubs" aria-hidden="true">${B.map(([t, m], i) => `<div class="bub${m ? " me" : ""}" style="--i:${i}">${esc(t)}</div>`).join("")}</div>`; },
      det: () => stats([["Messaggi", n(d.chat.n)], ["Parola più usata", d.chat.word || ""]]) + (d.chat.gp.length ? `<h3 class="dh3">Le gare in cui hai scritto di più</h3>` + hbars(d.chat.gp.map(([g, v]) => [g, v, n(v)]), d.chat.gp[0][1]) : "") },
    trophies: { dur: 12000, title: "Bacheca",
      txt: () => ({ kick: st ? "Nella tua bacheca" : "In bacheca prima delle vacanze", big: d.trophies.n, unit: `trofei su ${d.trophies.tot}`, sub: d.trophies.n < d.trophies.tot ? "Gli altri sono ancora da vincere." : "Li hai vinti tutti." }),
      vis: () => `<svg viewBox="0 0 250 170" aria-hidden="true">${[...Array(12)].map((_, i) => CUP(14 + (i % 4) * 60, 10 + Math.floor(i / 4) * 54, i < Math.round(d.trophies.n / d.trophies.tot * 12), i)).join("")}</svg>`,
      det: () => stats([["Trofei", `${d.trophies.n}/${d.trophies.tot}`]]) + `<h3 class="dh3">I trofei</h3><div class="tg">${d.trophies.list.map(x => `<div class="${x.on ? "" : "off"}"><b>${esc(x.name)}</b>${esc(x.desc)}</div>`).join("")}</div>` },
    gp: { dur: 12000, title: st ? "GP dell'anno" : "GP dell'estate",
      txt: () => ({ kick: st ? "Il tuo GP dell'anno" : "Il tuo GP dell'estate", big: d.gp.big, word: 1, unit: d.gp.name, sub: "Dove hai guardato, scritto o fatto più punti." }),
      vis: () => `<div class="gpt">${d.gp.stats.map(([v, l], i) => `<div style="--i:${i}"><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join("")}</div>`,
      det: () => stats(d.gp.stats.map(([v, l]) => [l.charAt(0).toUpperCase() + l.slice(1), v])) + note("Somma i giri guardati, i messaggi in chat (contano doppio) e i punti Fanta di quel weekend.") },
    sum: { dur: 0, title: "Riepilogo", txt: () => ({}) },
  };
}

// ---- immagini da condividere (1080×1920) disegnate su canvas
function wrapText(x, t, X, Y, maxW, lh) { const w = String(t).replace(/<[^>]+>/g, "").split(" "); let line = "", y = Y; for (const k of w) { const tt = line ? line + " " + k : k; if (x.measureText(tt).width > maxW && line) { x.fillText(line, X, y); line = k; y += lh; } else line = tt; } x.fillText(line, X, y); return y + lh; }
const blobToB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(b); });
const native = () => { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } };
const plug = k => { try { return window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins[k] : null; } catch (e) { return null; } };

// Sul telefono: il file va nella cache dell'app e si apre il menu di Android (condividi o salva dove vuoi).
async function nativeShare(blob, name, title) {
  const FS = plug("Filesystem"), SH = plug("Share");
  if (!FS || !SH) throw new Error("plugin");
  const w = await FS.writeFile({ path: name, data: await blobToB64(blob), directory: "CACHE" });
  const uri = w && w.uri ? w.uri : (await FS.getUri({ path: name, directory: "CACHE" })).uri;
  await SH.share({ title, files: [uri], dialogTitle: title });
}

function mount(root, w, opts) {
  const RM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = s => root.querySelector(s), d = w.d, ED = w.ed, SL = screens(d, ED), FONT = '"Titillium Web"';
  const edTxt = ED === "st" ? `Wrapped ${w.year}` : "Wrapped d'estate";
  root.className = "wr " + ED;
  root.innerHTML = `<div class="stage"></div>
 <div class="top"><div class="bars"></div><div class="hdr"><span class="brand">SECTOR 4 <span>${edTxt}</span></span>
   <button class="ib" data-w="pause" aria-label="Metti in pausa"><svg data-w="pic" width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><rect x="3" y="2" width="4" height="14" rx="1"/><rect x="11" y="2" width="4" height="14" rx="1"/></svg></button>
   <button class="ib" data-w="close" data-wrapped-close="" aria-label="Chiudi"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div></div>
 <div class="scrim"></div>
 <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="wrDetT"><div class="grab"></div>
  <div class="shh"><h2 id="wrDetT"></h2><button class="ib" data-w="sclose" aria-label="Chiudi"><svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2l10 10M12 2L2 12"/></svg></button></div>
  <div class="shb"></div><div class="shf"><button data-w="dshare">Condividi</button><button class="pri" data-w="dsave">Salva immagine</button></div></div>
 <div class="wtoast" role="status" aria-live="polite"></div>`;
  const stage = $(".stage"), sheet = $(".sheet"), scrim = $(".scrim");
  const S = w.order.filter(k => SL[k]), M = S.map(k => SL[k].txt());
  const tiles = summaryTiles(d);
  SL.sum.html = () => `<div class="bgl">${ED === "es" ? WAVES(.2, .35) : ""}</div>
 <div class="lay"><div class="card" data-wrapped-summary=""><div class="chd"><small>${ED === "st" ? `Il mio ${w.year} su Sector 4` : `La mia estate ${w.year} su Sector 4`}</small><b>${edTxt}</b><em>Tipo di tifoso: ${esc(d.persona)}</em></div>
  <div class="tiles">${tiles.map(x => `<div class="tile"><small>${esc(x[0])}</small><b>${esc(typeof x[1] === "number" ? n(x[1]) : x[1])}</b></div>`).join("")}</div><div class="cft"><span>SECTOR 4</span><span>${esc(w.tag)}</span></div></div></div>
 <div class="sacts"><button class="pri" data-a="shareSum">${ICON.share}Condividi</button><button data-a="zip">${ICON.save}Scarica tutto</button><button data-a="csv">Dati (CSV)</button><button data-a="again">Rivedi</button></div>`;
  stage.innerHTML = S.map((k, i) => {
    const s = SL[k], t = M[i];
    if (s.html) return `<section class="sl k-${k}" data-wrapped-screen="${k}" aria-hidden="true">${s.html()}</section>`;
    return `<section class="sl k-${k}" data-wrapped-screen="${k}" aria-hidden="true"><div class="bgl">${s.bg ? s.bg() : ""}</div><div class="lay"><div class="txt"><p class="kick">${t.kick}</p><p class="big${t.word ? " word" : ""}" ${typeof t.big === "number" ? `data-n="${t.big}"` : ""}>${typeof t.big === "number" ? n(t.big) : esc(t.big)}</p><p class="unit">${esc(t.unit)}</p>${t.sub ? `<p class="sub">${t.sub}</p>` : ""}${t.est ? `<p class="est">${esc(t.est)}</p>` : ""}</div>
   <div class="vis">${s.vis()}</div></div><div class="act"><button class="det" data-a="det">${ICON.up}Approfondisci</button><button class="ic" data-a="share" aria-label="Condividi">${ICON.share}</button><button class="ic" data-a="save" aria-label="Salva l'immagine">${ICON.save}</button></div></section>`;
  }).join("");
  $(".bars").innerHTML = S.map(() => `<div class="bar"><i></i></div>`).join("");

  let cur = 0, prog = 0, paused = false, open = false, last = 0, tok = 0, raf = 0, alive = true, detIdx = 0;
  const timers = [];
  const later = (f, ms) => { const t = setTimeout(() => { if (alive) f(); }, ms); timers.push(t); return t; };
  function toast(t, ms = 2400) { const el = $(".wtoast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.h); toast.h = later(() => el.classList.remove("on"), ms); }
  function count(el, id) {
    const to = +el.dataset.n; if (RM) { el.textContent = n(to); return; }
    const t0 = performance.now() + 350; el.textContent = n(0);
    const f = now => { if (id !== tok || !alive) return; const p = Math.min(1, Math.max(0, (now - t0) / 1600)); el.textContent = n(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function lights(s, id) {
    const pods = s.querySelectorAll(".pod"); if (RM) { s.classList.add("go"); return; }
    pods.forEach((p, i) => later(() => { if (id === tok) p.classList.add("lit"); }, 300 + i * 380));
    later(() => { if (id !== tok) return; pods.forEach(p => { p.classList.remove("lit"); if (ED === "es") p.classList.add("green"); }); s.classList.add("go"); if (opts.onBuzz) opts.onBuzz(); }, 2700);
  }
  function go(i) {
    if (i < 0) i = 0; if (i > S.length - 1) i = S.length - 1; cur = i; prog = 0; const id = ++tok;
    [...stage.children].forEach((s, k) => { s.classList.remove("on", "go"); s.setAttribute("aria-hidden", k !== cur); });
    const s = stage.children[cur]; void s.offsetWidth; s.classList.add("on");
    [...$(".bars").children].forEach((b, k) => { b.firstChild.style.transform = `scaleX(${k < cur ? 1 : 0})`; });
    $(".top").style.color = getComputedStyle(s).color;
    s.querySelectorAll("[data-n]").forEach(el => count(el, id));
    s.querySelectorAll(".big.word").forEach(el => { el.style.fontSize = ""; let fs = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth + 1 && fs > 28) { fs -= 2; el.style.fontSize = fs + "px"; } });
    if (S[cur] === "intro") lights(s, id);
    root.setAttribute("data-wrapped-at", S[cur]);
  }
  function loop(now) {
    if (!alive) return;
    const dt = now - (last || now); last = now; const dur = SL[S[cur]] && SL[S[cur]].dur;
    if (!paused && !open && dur && !RM && !document.hidden) { prog += dt / dur; if (prog >= 1) { if (cur < S.length - 1) go(cur + 1); else prog = 1; } }
    const b = $(".bars").children[cur]; if (b) b.firstChild.style.transform = `scaleX(${dur ? Math.min(1, prog) : 1})`;
    raf = requestAnimationFrame(loop);
  }
  function setPause(p) { paused = p; root.classList.toggle("paused", p); const b = $('[data-w="pause"]'); b.setAttribute("aria-label", p ? "Riprendi" : "Metti in pausa"); $('[data-w="pic"]').innerHTML = p ? '<path d="M4 2.5v13l11-6.5z"/>' : '<rect x="3" y="2" width="4" height="14" rx="1"/><rect x="11" y="2" width="4" height="14" rx="1"/>'; }
  function openDet(i) { if (!SL[S[i]].det) return; detIdx = i; const cs = getComputedStyle(stage.children[i]); sheet.style.setProperty("--hl", cs.getPropertyValue("--hl")); $("#wrDetT").textContent = SL[S[i]].title; $(".shb").innerHTML = SL[S[i]].det(); $(".shb").scrollTop = 0; open = true; sheet.classList.add("on"); scrim.classList.add("on"); later(() => { const c = $('[data-w="sclose"]'); if (c) c.focus(); }, 50); }
  function closeSheet() { if (!open) return; sheet.classList.remove("on"); scrim.classList.remove("on"); open = false; }

  // immagini
  let fontsReady = null;
  const ready = () => fontsReady || (fontsReady = (document.fonts ? Promise.all([document.fonts.load(`italic 900 120px ${FONT}`), document.fonts.load(`700 40px ${FONT}`), document.fonts.load(`600 40px ${FONT}`)]) : Promise.resolve()).catch(() => {}));
  function pal(i) { const cs = getComputedStyle(stage.children[i]), g = k => cs.getPropertyValue(k).trim(); return { bg: g("--bg"), bg2: g("--bg2") || g("--bg"), ink: g("--ink"), acc: g("--acc"), sh: g("--sh"), hl: g("--hl") }; }
  async function cardBlob(i) {
    await ready(); const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d"), p = pal(i), k = S[i];
    const gr = x.createLinearGradient(0, 0, 1080, 1920); gr.addColorStop(0, p.bg); gr.addColorStop(1, p.bg2); x.fillStyle = gr; x.fillRect(0, 0, 1080, 1920);
    x.fillStyle = p.ink; x.font = `italic 900 44px ${FONT}`; x.fillText("SECTOR 4", 80, 130); x.font = `700 40px ${FONT}`; x.globalAlpha = .75; x.fillText(edTxt, 300, 130); x.globalAlpha = 1;
    if (k === "sum") {
      x.font = `italic 900 120px ${FONT}`; x.fillText(ED === "st" ? `Il mio ${w.year}` : "La mia estate", 80, 330); x.font = `700 50px ${FONT}`; x.fillText("su Sector 4 · Tipo di tifoso:", 80, 410); x.font = `italic 900 64px ${FONT}`; x.fillStyle = p.acc; x.fillText(d.persona, 80, 490);
      tiles.forEach(([l, v], j) => { const X = 80 + (j % 2) * 470, Yy = 600 + Math.floor(j / 2) * 230; x.fillStyle = p.ink; x.globalAlpha = .1; x.fillRect(X, Yy, 450, 200); x.globalAlpha = .75; x.font = `700 34px ${FONT}`; x.fillText(l, X + 28, Yy + 62); x.globalAlpha = 1; x.font = `italic 900 84px ${FONT}`; x.fillText(typeof v === "number" ? n(v) : String(v), X + 28, Yy + 160); });
    } else if (k === "intro") {
      x.font = `italic 900 200px ${FONT}`; (ED === "st" ? ["Il tuo", String(w.year), "in pista"] : ["La tua", "estate", "in pista"]).forEach((t, j) => { x.fillStyle = j === 1 ? p.acc : p.ink; x.fillText(t, 80, 700 + j * 200); });
    } else {
      const t = M[i]; x.fillStyle = p.ink; x.font = `700 56px ${FONT}`; let y = wrapText(x, t.kick, 80, 330, 920, 70);
      const big = typeof t.big === "number" ? n(t.big) : String(t.big); let fs = 330; x.font = `italic 900 ${fs}px ${FONT}`; while (x.measureText(big).width > 920 && fs > 80) { fs -= 10; x.font = `italic 900 ${fs}px ${FONT}`; }
      y += fs * .82; if (p.sh && p.sh !== "transparent") { x.fillStyle = p.sh; x.fillText(big, 94, y + 14); } x.fillStyle = p.acc; x.fillText(big, 80, y);
      x.fillStyle = p.ink; x.font = `italic 900 72px ${FONT}`; y = wrapText(x, t.unit, 80, y + 100, 920, 84); if (t.sub) { x.font = `600 46px ${FONT}`; wrapText(x, t.sub, 80, y + 20, 920, 62); }
    }
    x.fillStyle = p.ink; x.globalAlpha = .65; x.font = `700 34px ${FONT}`; x.fillText(`sector 4 · ${w.tag}`, 80, 1850); x.globalAlpha = 1;
    return new Promise(r => c.toBlob(r, "image/png"));
  }
  const fname = i => `sector4-wrapped-${String(i).padStart(2, "0")}-${S[i]}.png`;
  async function saveBlob(b, name, msg) {
    if (native()) { try { await nativeShare(b, name, "Salva il tuo Wrapped"); } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast("Non sono riuscito a salvarla"); } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); later(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); if (msg) toast(msg);
  }
  async function saveCard(i) { toast("Preparo l'immagine…"); const b = await cardBlob(i); if (b) saveBlob(b, fname(i), "Immagine scaricata"); }
  async function shareCard(i) {
    toast("Preparo l'immagine…"); const b = await cardBlob(i); if (!b) return;
    if (native()) { try { await nativeShare(b, fname(i), "Sector 4 Wrapped"); } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast("Non sono riuscito a condividere"); } return; }
    const f = typeof File === "function" ? new File([b], fname(i), { type: "image/png" }) : null;
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "Sector 4 Wrapped" }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    saveBlob(b, fname(i), "Da qui non si condividono immagini: l'ho scaricata");
  }
  const csv = () => "﻿" + csvRows(w).map(r => r.map(c => (/[",;\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(",")).join("\n");
  const CRC = (() => { const t = new Uint32Array(256); for (let k = 0; k < 256; k++) { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[k] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
  function zip(files) {
    const en = new TextEncoder(), parts = [], cen = []; let off = 0;
    for (const f of files) {
      const nm = en.encode(f.name), crc = CRC(f.data), sz = f.data.length, h = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, sz, 4], [22, sz, 4], [26, nm.length, 2], [28, 0, 2]].forEach(([o, v, l]) => (l === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true))); parts.push(new Uint8Array(h.buffer), nm, f.data);
      const c = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, sz, 4], [24, sz, 4], [28, nm.length, 2], [42, off, 4]].forEach(([o, v, l]) => (l === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true))); cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + sz;
    }
    const cs = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: "application/zip" });
  }
  async function zipAll() {
    const en = new TextEncoder(), files = [];
    for (let i = 1; i < S.length; i++) { toast(`Preparo le immagini… ${i}/${S.length - 1}`, 60000); const b = await cardBlob(i); if (!alive) return; if (b) files.push({ name: fname(i), data: new Uint8Array(await b.arrayBuffer()) }); }
    files.push({ name: "dati.csv", data: en.encode(csv()) }, { name: "dati.json", data: en.encode(JSON.stringify({ edizione: w.tag, dati: d }, null, 2)) });
    saveBlob(zip(files), `sector4-wrapped-${ED === "st" ? w.year : "estate-" + w.year}.zip`, `Scaricate ${S.length - 1} immagini e i dati`);
  }

  // tocchi: destra avanti, sinistra indietro, tieni premuto = pausa, scorri su = approfondisci
  let hold = 0, held = false, y0 = 0;
  const onDown = e => { if (e.target.closest("button")) return; held = false; y0 = e.clientY; hold = later(() => { held = true; setPause(true); }, 230); };
  const onUp = e => { if (e.target.closest("button")) return; clearTimeout(hold); if (held) { setPause(false); return; } if (y0 - e.clientY > 60 && SL[S[cur]].det) { openDet(cur); return; } const r = root.getBoundingClientRect(); if ((e.clientX - r.left) < r.width / 3) go(cur - 1); else go(cur + 1); };
  const onCancel = () => { clearTimeout(hold); if (held) setPause(false); };
  const onClick = e => {
    const b = e.target.closest("button[data-a],button[data-w]"); if (!b) return; const a = b.dataset.a || b.dataset.w;
    if (a === "det") openDet(cur); else if (a === "share" || a === "shareSum") shareCard(cur); else if (a === "save") saveCard(cur); else if (a === "zip") zipAll();
    else if (a === "csv") saveBlob(new Blob([csv()], { type: "text/csv" }), "sector4-wrapped-dati.csv", "Dati scaricati"); else if (a === "again") go(0);
    else if (a === "pause") setPause(!paused); else if (a === "close") { if (opts.onClose) opts.onClose(); } else if (a === "sclose") closeSheet();
    else if (a === "dshare") shareCard(detIdx); else if (a === "dsave") saveCard(detIdx);
  };
  const onKey = e => { if (open) { if (e.key === "Escape") closeSheet(); return; } if (e.key === "ArrowRight") go(cur + 1); else if (e.key === "ArrowLeft") go(cur - 1); else if (e.key === "ArrowUp" && SL[S[cur]].det) openDet(cur); else if (e.key === " ") { e.preventDefault(); setPause(!paused); } };
  stage.addEventListener("pointerdown", onDown); stage.addEventListener("pointerup", onUp); stage.addEventListener("pointercancel", onCancel);
  root.addEventListener("click", onClick); scrim.addEventListener("click", closeSheet); window.addEventListener("keydown", onKey);
  go(0); raf = requestAnimationFrame(loop);
  return {
    back: () => { if (open) { closeSheet(); return true; } return false; },
    destroy: () => { alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener("keydown", onKey); root.innerHTML = ""; },
  };
}

// w: buildWrapped(); onClose: si torna all'app. Il tasto indietro del telefono chiude prima il foglio Approfondisci.
export default function WrappedScreen({ w, onClose, onBuzz, backRef }) {
  const ref = useRef(null), api = useRef(null);
  useEffect(() => {
    if (!ref.current || !w) return undefined;
    api.current = mount(ref.current, w, { onClose, onBuzz });
    if (backRef) backRef.current = () => (api.current ? api.current.back() : false);
    return () => { if (backRef) backRef.current = null; if (api.current) api.current.destroy(); api.current = null; };
  }, [w]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 60, background: "#0A0A0A" }} data-wrapped={w ? w.ed : ""}>
      <style>{WR_CSS}</style>
      <div ref={ref} className="wr" />
    </div>
  );
}
