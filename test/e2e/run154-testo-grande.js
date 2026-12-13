// 13/12 (QA, Alta): sul telefono Android la WebView ingrandisce tutti i testi con la grandezza del carattere scelta nelle
// impostazioni (textZoom). L'APK la limita al 130% (scripts/prepare_android.py, onResume di MainActivity); qui si
// controlla che a 130% su un telefono largo 360 px niente si rompa.
// Come la WebView: dopo il caricamento ogni elemento prende la sua grandezza del carattere per 1,3 (nello stile
// dell'elemento); i riquadri restano come sono. Si rifà quando compaiono elementi nuovi (cambio di schermata).
// Controlli, in Home (con la barra in basso), Race (con la classifica Piloti e Costruttori), programma del weekend
// (pagina del circuito) e Profilo:
// - nessun testo visibile tagliato: per gli elementi con overflow hidden/clip che traboccano (scrollWidth >
//   clientWidth + 1 o scrollHeight > clientHeight + 1) nessun testo sta fuori dal riquadro; non contano i testi tagliati
//   apposta (puntini "…" e line-clamp), quelli nascosti ai lettori di schermo (aria-hidden) e chi scorre davvero;
// - nessun testo che esce dal suo tasto o dal riquadro colorato o bordato in cui sta;
// - nessun testo sopra un altro testo o coperto da un riquadro disegnato dopo (un tasto, un'icona);
// - niente scorrimento di lato della pagina (scrollWidth <= 361);
// - i nomi delle schede della barra in basso non si sovrappongono e restano nella barra.
// Schermate in test/logs/run154/. Uso: node test/build-test.js && node test/e2e/run154-testo-grande.js
const fs = require('fs');
const path = require('path');
const { open, w, tapSel, tapText, goTab, login, assert, run } = require('./helpers');

const OUT = path.join(__dirname, '..', 'logs', 'run154');
fs.mkdirSync(OUT, { recursive: true });
const W = 360;

// textZoom finto (prima dell'app). Ogni volta: si tolgono gli ingrandimenti messi prima, si leggono tutte le grandezze
// e si rimettono per 1,3. Solo dove la grandezza cambia rispetto al genitore: chi la eredita la prende già ingrandita
// (niente doppio ingrandimento). Una grandezza scritta con le misure del contenitore o dello schermo (es. "min(22px,
// 15cqw)") resta così, per 1,3, e segue il contenitore come nella WebView. Senza transizioni mentre lo fa.
function zoomInit() {
  const K = 1.3, done = new Map();
  let timer = 0, on = false;
  const zoom = () => {
    const off = document.createElement('style');
    off.textContent = '*,*::before,*::after{transition:none!important}';
    document.head.appendChild(off);
    for (const [e, o] of done) {
      if (!e.isConnected || e.style.getPropertyValue('font-size') !== o.set) { done.delete(e); continue; }
      e.style.setProperty('font-size', o.inline, o.prio);
      done.delete(e);
    }
    const all = [...document.querySelectorAll('body, body *')];
    const size = new Map(all.map(e => [e, parseFloat(getComputedStyle(e).fontSize)]));
    all.forEach(e => {
      const s = size.get(e);
      if (!(s > 0) || (e !== document.body && size.get(e.parentElement) === s)) return;
      const inline = e.style.getPropertyValue('font-size'), prio = e.style.getPropertyPriority('font-size');
      const rel = /\d(cq[wihb]|cqmin|cqmax|[sdl]?v[whib]|vmin|vmax)\b/.test(inline) && !/\d(r?em|%)/.test(inline);
      const set = rel ? `calc((${inline}) * ${K})` : (s * K).toFixed(2) + 'px';
      e.style.setProperty('font-size', set, 'important');
      done.set(e, { inline, prio, set: e.style.getPropertyValue('font-size') });
    });
    void document.body.offsetHeight;
    off.remove();
  };
  window.__btZoom = () => { on = true; zoom(); };
  addEventListener('load', () => {
    window.__btZoom();
    new MutationObserver(ms => {
      if (!on || !ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1))) return;
      clearTimeout(timer); timer = setTimeout(zoom, 80);
    }).observe(document.documentElement, { childList: true, subtree: true });
  });
}

// Tutti i problemi della schermata (elenco di stringhe leggibili)
const problems = (p, screen) => p.evaluate(({ screen, W }) => {
  const out = [];
  const vis = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const name = e => {
    const t = (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50);
    const a = [...e.attributes].find(x => x.name.startsWith('data-'));
    return `${e.tagName.toLowerCase()}${a ? '[' + a.name + ']' : ''} "${t}"`;
  };
  const clips = (cs, ax) => /hidden|clip/.test(ax === 'x' ? cs.overflowX : cs.overflowY);
  const scrolls = cs => /auto|scroll/.test(cs.overflowX + ' ' + cs.overflowY);
  // testi visibili dentro root. all = false: senza quelli dietro un altro elemento che taglia o scorre (contati da
  // quello), quelli tagliati apposta e quelli nascosti ai lettori di schermo; all = true: tutti quelli che si vedono.
  const texts = (root, all) => {
    const res = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.textContent.trim()) continue;
      const pe = n.parentElement;
      if (!pe || !vis(pe) || pe.closest('svg, input, textarea, select') || (!all && pe.closest('[aria-hidden="true"]'))) continue;
      let skip = false;
      for (let a = pe; !all && a && a !== root; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (scrolls(cs) || cs.position === 'fixed' || clips(cs, 'x') || clips(cs, 'y')) { skip = true; break; }
        if (cs.textOverflow === 'ellipsis' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none')) { skip = true; break; }
      }
      if (skip) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const rs = [...r.getClientRects()].filter(x => x.width > 0.5 && x.height > 0.5);
      if (rs.length) res.push({ n, rs });
    }
    return res;
  };
  // 1) testi tagliati
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    const hx = clips(cs, 'x'), hy = clips(cs, 'y');
    if (!hx && !hy) continue;
    if (!vis(e) || e.closest('[aria-hidden="true"]')) continue;
    const b = e.getBoundingClientRect();
    if (b.width < 4 || b.height < 4) continue;   // etichette solo per i lettori di schermo
    const ell = cs.textOverflow === 'ellipsis', clamp = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
    const ox = hx && !ell && !/auto|scroll/.test(cs.overflowY) && e.scrollWidth > e.clientWidth + 1;
    const oy = hy && !clamp && !/auto|scroll/.test(cs.overflowX) && e.scrollHeight > e.clientHeight + 1;
    if (!ox && !oy) continue;
    const L = b.left + e.clientLeft, T = b.top + e.clientTop, R = L + e.clientWidth, B = T + e.clientHeight;
    for (const { n, rs } of texts(e, false)) {
      const out1 = rs.some(r => (ox && (r.right > R + 1 || r.left < L - 1)) || (oy && (r.bottom > B + 1 || r.top < T - 1)));
      if (out1) { out.push(`${screen}: testo tagliato "${n.textContent.trim().slice(0, 40)}" in ${name(e)} (${ox ? 'largo ' + e.scrollWidth + '>' + e.clientWidth : ''}${oy ? ' alto ' + e.scrollHeight + '>' + e.clientHeight : ''})`); break; }
    }
  }
  // 2) testi che escono dal loro tasto
  for (const e of document.querySelectorAll('button, [role="button"]')) {
    if (!vis(e) || e.closest('[aria-hidden="true"], [data-bottom-nav]')) continue;
    const b = e.getBoundingClientRect();
    if (b.width < 4 || b.height < 4) continue;
    for (const { n, rs } of texts(e, false)) {
      if (rs.some(r => r.right > b.right + 1 || r.left < b.left - 1 || r.bottom > b.bottom + 1 || r.top < b.top - 1)) {
        out.push(`${screen}: testo fuori dal tasto "${n.textContent.trim().slice(0, 40)}" in ${name(e)} (${Math.round(b.width)}x${Math.round(b.height)})`);
        break;
      }
    }
  }
  // 3) pagina che scorre di lato
  const sw = document.documentElement.scrollWidth;
  if (sw > W + 1) out.push(`${screen}: la pagina scorre di lato (${sw} px)`);
  // 4) testi che si sovrappongono ad altri testi (la parte visibile: tagliata dai contenitori che tagliano o scorrono).
  // Non contano i pezzi di riga che si toccano appena.
  const seen = [];
  const alphaOf = c => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return 0; const v = m[1].split(/[ ,/]+/).filter(Boolean); return v.length > 3 ? parseFloat(v[3]) : 1; };
  const paints = (e, cs) => /^(IMG|svg|CANVAS|VIDEO)$/.test(e.tagName) || alphaOf(cs.backgroundColor) > 0.05 || cs.backgroundImage !== 'none'
    || ['Top', 'Right', 'Bottom', 'Left'].some(s => parseFloat(cs['border' + s + 'Width']) > 0 && alphaOf(cs['border' + s + 'Color']) > 0.05);
  // "Piano" di un elemento: il primo antenato che scorre (tutto quello che c'è dentro si vede scorrendo) o con position
  // fixed (un foglio, una pagina aperta sopra, un avviso), altrimenti la pagina. Si confronta solo nello stesso piano.
  // x: la parte del rettangolo r che non è tagliata dai contenitori che tagliano (overflow hidden/clip) nel piano.
  const seenRect = (e, r, self) => {
    let x = { l: r.left, t: r.top, r: r.right, b: r.bottom }, layer = document.body;
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      if (!self && a === e) continue;
      const cs = getComputedStyle(a);
      if (scrolls(cs)) { layer = a; break; }
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        const c = a.getBoundingClientRect();
        x = { l: Math.max(x.l, c.left), t: Math.max(x.t, c.top), r: Math.min(x.r, c.right), b: Math.min(x.b, c.bottom) };
      }
      if (cs.position === 'fixed') { layer = a; break; }
    }
    return { x, layer };
  };
  const painted = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg') && e.tagName !== 'svg') continue;
    const cs = getComputedStyle(e);
    if (!paints(e, cs) || !vis(e)) continue;
    const { x, layer } = seenRect(e, e.getBoundingClientRect(), false);
    if (x.r - x.l > 2 && x.b - x.t > 2) painted.push({ e, r: x, layer });
  }
  for (const { n, rs } of texts(document.body, true)) {
    const pe = n.parentElement;
    let r0 = null, layer = null;
    for (const r of rs) {
      const v = seenRect(pe, r, true);
      layer = v.layer;
      if (v.x.r - v.x.l > 1 && v.x.b - v.x.t > 1) (r0 = r0 || []).push(v.x);
    }
    if (!r0) continue;
    for (const o of seen) {
      if (o.layer !== layer || o.pe === pe || o.pe.contains(pe) || pe.contains(o.pe)) continue;
      const hit = r0.some(a => o.rs.some(c => {
        const iw = Math.min(a.r, c.r) - Math.max(a.l, c.l), ih = Math.min(a.b, c.b) - Math.max(a.t, c.t);
        return iw > 1 && ih > 0.4 * Math.min(a.b - a.t, c.b - c.t);
      }));
      if (hit) out.push(`${screen}: "${n.textContent.trim().slice(0, 30)}" sopra "${o.n.textContent.trim().slice(0, 30)}"`);
    }
    seen.push({ n, pe, rs: r0, layer });
    // 4c) testo che esce dal riquadro colorato o bordato in cui sta (la scheda, la pastiglia, il tasto)
    let box = null;
    for (let a = pe; a && a !== document.body && a !== layer && !box; a = a.parentElement) if (a.tagName !== 'svg' && paints(a, getComputedStyle(a))) box = a;
    if (box) {
      const c = box.getBoundingClientRect();
      if (r0.some(a => a.r > c.right + 1 || a.l < c.left - 1 || a.b > c.bottom + 1 || a.t < c.top - 1)) out.push(`${screen}: "${n.textContent.trim().slice(0, 30)}" esce da ${name(box)} (${Math.round(c.width)}x${Math.round(c.height)})`);
    }
    // 4b) testo coperto da un riquadro che viene dopo nella pagina (quindi disegnato sopra): un tasto, un'icona, una
    // pastiglia colorata (es. la scritta che finisce sotto il tasto accanto)
    for (const o of painted) {
      if (o.layer !== layer || o.e.contains(pe) || pe.contains(o.e) || !(pe.compareDocumentPosition(o.e) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
      const c = o.r;
      const hit = r0.some(a => Math.min(a.r, c.r) - Math.max(a.l, c.l) > 2 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 0.4 * (a.b - a.t));
      if (hit) { out.push(`${screen}: "${n.textContent.trim().slice(0, 30)}" coperto da ${name(o.e)}`); break; }
    }
  }
  // 5) nomi delle schede della barra in basso (anche quelli spenti: si accendono toccando la scheda)
  const nav = document.querySelector('[data-bottom-nav]');
  if (nav) {
    const nb = nav.getBoundingClientRect();
    const labs = [...nav.querySelectorAll('[data-nav-tab]')].map(t => {
      const tw = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); let rs = [];
      for (let n = tw.nextNode(); n; n = tw.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); rs = rs.concat([...r.getClientRects()]); }
      return { id: t.getAttribute('data-nav-tab'), rs: rs.filter(x => x.width > 0.5) };
    });
    for (const l of labs) {
      if (l.rs.some(r => r.left < nb.left - 1 || r.right > nb.right + 1 || r.bottom > nb.bottom + 1)) out.push(`${screen}: il nome della scheda "${l.id}" esce dalla barra`);
      if (l.rs.length > 1) out.push(`${screen}: il nome della scheda "${l.id}" va a capo`);
    }
    for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) {
      const hit = labs[i].rs.some(a => labs[j].rs.some(c => a.left < c.right - 0.5 && c.left < a.right - 0.5 && a.top < c.bottom - 0.5 && c.top < a.bottom - 0.5));
      if (hit) out.push(`${screen}: i nomi delle schede "${labs[i].id}" e "${labs[j].id}" si sovrappongono`);
    }
  }
  return out;
}, { screen, W });

// Il contenitore che scorre la schermata in vista: quello sotto il centro dello schermo (anche in una pagina aperta sopra)
const scroller = p => p.evaluate(() => {
  for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e; e = e.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 40) { window.__btScroller = e; return true; }
  }
  window.__btScroller = null;
  return false;
});

// Schermata intera: si fa scorrere il contenitore e si fotografa un pezzo alla volta (al massimo 4)
async function shots(p, file) {
  await scroller(p);
  const n = await p.evaluate(() => { const sc = window.__btScroller; if (sc) sc.scrollTop = 0; return sc ? Math.min(4, Math.ceil(sc.scrollHeight / (sc.clientHeight - 60))) : 1; });
  for (let i = 0; i < n; i++) {
    await p.evaluate(i => { const sc = window.__btScroller; if (sc) sc.scrollTop = i * (sc.clientHeight - 60); }, i);
    await w(p, 250);
    await p.screenshot({ path: path.join(OUT, `${file}-${i + 1}.png`) });
  }
  await p.evaluate(() => { const sc = window.__btScroller; if (sc) sc.scrollTop = 0; });
}

// Si scorre tutta la schermata e si torna su: così compaiono anche le parti che entrano scorrendo (dissolvenze)
async function reveal(p) {
  if (!await scroller(p)) return;
  for (let i = 0; i < 30; i++) {
    const more = await p.evaluate(() => {
      const sc = window.__btScroller, end = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2;
      sc.scrollTop = end ? 0 : sc.scrollTop + sc.clientHeight - 60;
      return !end;
    });
    await w(p, 150);
    if (!more) break;
  }
}
const still = p => p.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && isFinite(a.effect.getComputedTiming().endTime)), null, { timeout: 5000 }).catch(() => {});

async function check(p, screen, file, bad) {
  await w(p, 700);
  await p.evaluate(() => window.__btZoom());   // gli elementi appena comparsi
  await reveal(p);
  // si misura a cose ferme: finite le animazioni che finiscono (il podio che sale, le schede che entrano)
  await still(p);
  await w(p, 200);
  bad.push(...await problems(p, screen));
  await shots(p, file);
}

const Z = process.env.ZOOM !== '0';   // ZOOM=0: le stesse schermate al 100% (per confrontare)
async function tour(b, bad) {
  const { ctx, p, errs } = await open(b, { seed: { pro: true }, width: W, height: 780, init: Z ? zoomInit : undefined });
  if (!Z) await p.evaluate(() => { window.__btZoom = () => {}; });
  await login(p); await w(p, 900);
  await goTab(p, 'Home');
  await check(p, 'Home', 'home', bad);
  await goTab(p, 'Race');
  await check(p, 'Race', 'race', bad);
  if (await p.$('[data-race-tab="mondiale"]')) await tapSel(p, '[data-race-tab="mondiale"]');
  await tapText(p, 'Piloti', { exact: true });
  await check(p, 'Race/Piloti', 'race-piloti', bad);
  await tapText(p, 'Costruttori', { exact: true });
  await check(p, 'Race/Costruttori', 'race-costruttori', bad);
  await tapSel(p, '[data-circuit-cta]');
  await check(p, 'Circuito (programma del weekend)', 'circuito', bad);
  await p.evaluate(() => { const b = document.querySelector('[aria-label="Indietro"], [aria-label="Chiudi"]'); if (b) b.click(); });
  await w(p, 400);
  await tapSel(p, '[aria-label="Profilo"]');
  await check(p, 'Profilo', 'profilo', bad);
  await ctx.close();
  return errs;
}

run({
  async 'testo al 130% su un telefono largo 360 px: niente tagliato, niente sovrapposto, niente di lato'(b) {
    const bad = [];
    const errs = await tour(b, bad);
    if (bad.length) console.log(bad.map(x => '      · ' + x).join('\n'));
    assert(!bad.length, `${bad.length} problemi: ` + bad.slice(0, 6).join(' | '));
    assert(!errs.length, errs.join(' | '));
  },
});
