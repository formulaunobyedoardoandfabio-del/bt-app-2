// 30/12 (Edoardo): nel Ghost Lap la telemetria si ingrandisce con due dita sul grafico o coi tasti + e − sopra il
// riquadro; si vede un tratto del giro più da vicino e la lettura col dito resta dentro quel tratto.
// Uso: node test/build-test.js && node test/e2e/run174-ghost-zoom.js [filtro]
const { open, w, tapSel, goTab, login, assert, run } = require('./helpers');

const NOW_SEPANG = '2026-10-05T11:48:00Z';
async function openGhost(p) { await goTab(p, 'RACE'); await tapSel(p, '[data-ghost-open]'); await w(p, 600); }
const zoom = p => p.evaluate(() => Number(document.querySelector('[data-ghost-zoom]').getAttribute('data-ghost-zoom')));
const ticks = p => p.evaluate(() => document.querySelectorAll('[data-ghost-chart="speed"] line[y1="138"]').length);
// Due dita sul grafico della velocità: partono a 40 px di distanza e finiscono a 160 px.
const pinch = p => p.evaluate(() => {
  const el = document.querySelector('[data-ghost-chart="speed"]'), r = el.getBoundingClientRect(), cx = r.left + r.width / 2, y = r.top + r.height / 2;
  const ev = (type, id, x) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, buttons: type === 'pointerup' ? 0 : 1 }));
  ev('pointerdown', 1, cx - 20); ev('pointerdown', 2, cx + 20);
  for (let i = 1; i <= 6; i++) { ev('pointermove', 1, cx - 20 - i * 10); ev('pointermove', 2, cx + 20 + i * 10); }
  ev('pointerup', 1, cx - 80); ev('pointerup', 2, cx + 80);
});

run({
  async 'tasti + e − sopra la telemetria: ingrandisce fino a 8×, riduce fino a 1×'(b) {
    const { ctx, p, errs } = await open(b, { now: NOW_SEPANG }); await login(p); await openGhost(p);
    const z0 = await zoom(p), t0 = await ticks(p);
    const outOff = await p.evaluate(() => document.querySelector('[data-ghost-zoom-out]').disabled);
    await tapSel(p, '[data-ghost-zoom-in]'); await w(p, 200);
    const z1 = await zoom(p), t1 = await ticks(p);
    for (let i = 0; i < 4; i++) { await tapSel(p, '[data-ghost-zoom-in]'); await w(p, 120); }
    const z8 = await zoom(p), inOff = await p.evaluate(() => document.querySelector('[data-ghost-zoom-in]').disabled);
    for (let i = 0; i < 4; i++) { await tapSel(p, '[data-ghost-zoom-out]'); await w(p, 120); }
    const zb = await zoom(p);
    const above = await p.evaluate(() => { const b = document.querySelector('[data-ghost-zoom-in]').getBoundingClientRect(), c = document.querySelector('[data-ghost-chart="speed"]').getBoundingClientRect(); return b.bottom <= c.top + 1; });
    await ctx.close();
    assert(z0 === 1 && outOff, 'all\'inizio 1× e − spento: ' + z0 + ' ' + outOff);
    assert(z1 === 2 && t1 < t0, 'con + si vede metà giro (meno curve): ' + z1 + ' curve ' + t0 + '→' + t1);
    assert(z8 === 8 && inOff, 'massimo 8×: ' + z8);
    assert(zb === 1, 'tornando indietro 1×: ' + zb);
    assert(above, 'i tasti stanno sopra il riquadro della telemetria');
    assert(!errs.length, errs.join(' | '));
  },
  async 'due dita sul grafico: allargandole la telemetria si ingrandisce'(b) {
    const { ctx, p, errs } = await open(b, { now: NOW_SEPANG }); await login(p); await openGhost(p);
    await pinch(p); await w(p, 300);
    const z = await zoom(p);
    const read = await p.evaluate(() => { const e = document.querySelector('[data-ghost-readout]'); return e ? e.innerText : ''; });
    await ctx.close();
    assert(z > 2.5 && z <= 8, 'ingrandimento dopo le due dita: ' + z);
    assert(read.length > 0, 'la lettura c\'è ancora');
    assert(!errs.length, errs.join(' | '));
  },
});
