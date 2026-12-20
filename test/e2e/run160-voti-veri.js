// 19/12 (Edoardo: "con i voti veri non demo"): pilota e scuderia del giorno e pagelle della community con i voti veri,
// fuori dalla prova diretta. Gara vera di Baku da OpenF1 finto (come run40), somme in gptally/r15_RACE nel Firebase finto,
// server dei voti finto (api/gp-vote.js) che conta il voto e risponde con le somme nuove. Niente "demo", niente numeri
// inventati: sotto i 3 voti "Ancora pochi voti (N)".
// Uso: node test/build-test.js && node test/e2e/run160-voti-veri.js [filtro]
const { open, w, norm, inner, has, tapSel, goTab, login, assert, run } = require('./helpers');
const FX = require('../fixtures/openf1-baku-race.json');

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const BAKU_LIVE = { 'shared/bt-races': { __arr: [{ id: 'r15', name: "GP dell'Azerbaigian", circuit: 'Baku City Circuit', country: 'Azerbaigian', round: 15, date: '2026-09-26T15:00:00', status: 'LIVE', totalLaps: 51, circuitId: 'az-2016' }] } };
const TALLY = { d: { russell: 5, verstappen: 2, hamilton: 1 }, t: { mercedes: 1 }, r: { russell: { n: 4, pace: 36, aggr: 28, gomme: 32, fortuna: 24, strategia: 36 } }, voters: 8 };

function of1Routes() {
  const handler = async r => {
    const u = new URL(r.request().url());
    const path = u.pathname.replace(/^\/v1\//, ''), q = decodeURIComponent(u.search.slice(1));
    const json = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
    if (path === 'sessions') return /session_name=Race/.test(q) && !/session_key/.test(q) ? json(404, { detail: 'No results found.' }) : json(200, [FX.session]);
    const list = FX[path];
    return Array.isArray(list) && list.length ? json(200, list) : json(404, { detail: 'No results found.' });
  };
  return { 'https://api.openf1.org/v1/**': handler };
}
// Server dei voti finto: un voto per account (come api/gp-vote.js), somme che partono da start.
function fakeVotes(start) {
  const calls = [], tally = JSON.parse(JSON.stringify(start)), mine = {};
  const handler = async r => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS, body: '' });
    const b = JSON.parse(r.request().postData() || '{}'); calls.push(b);
    const m = mine[b.idToken + b.key] || (mine[b.idToken + b.key] = { r: {} });
    if (b.kind === 'dotd') {
      if (!m.d && !m.t) tally.voters++;
      if (b.driver && !m.d) { m.d = b.driver; tally.d[b.driver] = (tally.d[b.driver] || 0) + 1; }
      if (b.team && !m.t) { m.t = b.team; tally.t[b.team] = (tally.t[b.team] || 0) + 1; }
    } else if (b.kind === 'rate' && !m.r[b.driver]) {
      m.r[b.driver] = b.vals;
      const x = tally.r[b.driver] || (tally.r[b.driver] = { n: 0, pace: 0, aggr: 0, gomme: 0, fortuna: 0, strategia: 0 });
      x.n++; for (const k of Object.keys(b.vals)) x[k] += b.vals[k];
    }
    return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ ok: true, tally }) });
  };
  return { calls, routes: { 'https://bt-app-2.vercel.app/api/gp-vote': handler } };
}
const waitReplay = (p, ms = 15000) => p.waitForFunction(() => window.__btLive && window.__btLive.state().cars.length > 0 && window.__btLive.state().finished, null, { timeout: ms }).then(() => true, () => false);
async function openBaku(b, votes) {
  const { ctx, p, errs } = await open(b, { seed: { addDocs: { ...BAKU_LIVE, 'gptally/r15_RACE': TALLY }, pro: true }, routes: { ...of1Routes(), ...votes.routes } });
  await login(p); await goTab(p, 'RACE');
  const ok = await waitReplay(p); await w(p, 600);
  return { ctx, p, errs, ok };
}
const pcts = (p, kind) => p.evaluate(k => [...document.querySelectorAll(`[data-dotd] [data-vote-kind="${k}"] [data-vote-result]`)].map(e => +e.getAttribute('data-vote-result')), kind);
const attr = (p, sel, a) => p.evaluate(([s, x]) => { const e = document.querySelector(s); return e ? e.getAttribute(x) : null; }, [sel, a]);

run({
  async 'pilota e scuderia del giorno: voti veri contati dal server, percentuali vere e "Ancora pochi voti" sotto i 3'(b) {
    const votes = fakeVotes(TALLY);
    const { ctx, p, errs, ok } = await openBaku(b, votes);
    const card0 = norm(await inner(p, '[data-dotd]') || '');
    const demo0 = await has(p, '[data-dotd] [data-votes-demo]');
    await tapSel(p, '[data-dotd] [data-vote-kind="driver"] [data-vote-open]'); await w(p, 300);
    await tapSel(p, '[data-dotd] [data-vote-option="russell"]'); await w(p, 800);
    await tapSel(p, '[data-dotd] [data-vote-kind="team"] [data-vote-open]'); await w(p, 300);
    await tapSel(p, '[data-dotd] [data-vote-option="mercedes"]'); await w(p, 800);
    const drv = norm(await inner(p, '[data-dotd] [data-vote-kind="driver"]') || ''), team = norm(await inner(p, '[data-dotd] [data-vote-kind="team"]') || '');
    const dp = await pcts(p, 'driver'), tp = await pcts(p, 'team');
    const total = await attr(p, '[data-dotd] [data-vote-kind="driver"] [data-vote-total]', 'data-vote-total'), few = await attr(p, '[data-dotd] [data-vote-kind="team"] [data-vote-few]', 'data-vote-few');
    const again = await has(p, '[data-dotd] [data-vote-kind="driver"] [data-vote-open]');
    await ctx.close();
    assert(ok, 'la gara di Baku da OpenF1 non è arrivata alla fine');
    assert(card0 && !/demo/i.test(card0) && !demo0, 'fuori dalla prova diretta c\'è ancora "demo": ' + card0);
    assert(votes.calls.length === 2, 'voti mandati al server: ' + JSON.stringify(votes.calls));
    assert(JSON.stringify(votes.calls[0]) === JSON.stringify({ idToken: 'fake-id-uid-a', key: 'r15:RACE', kind: 'dotd', driver: 'russell' }), 'voto del pilota: ' + JSON.stringify(votes.calls[0]));
    assert(JSON.stringify(votes.calls[1]) === JSON.stringify({ idToken: 'fake-id-uid-a', key: 'r15:RACE', kind: 'dotd', team: 'mercedes' }), 'voto della scuderia: ' + JSON.stringify(votes.calls[1]));
    assert(/Hai votato George Russell/.test(drv) && /9 voti/.test(drv) && total === '9', 'pilota del giorno: ' + drv);
    assert(JSON.stringify(dp) === JSON.stringify([66.7, 22.2, 11.1]), 'percentuali del pilota (6, 2 e 1 voti su 9): ' + dp.join(','));
    assert(/Hai votato Mercedes/.test(team) && /Ancora pochi voti \(2\)/.test(team) && few === '2' && tp.length === 0, 'scuderia con 2 voti: ' + team + ' ' + tp.join(','));
    assert(!again, 'si può votare due volte');
    assert(!errs.length, errs.join(' | '));
  },
  async 'pagelle: media vera della community "su N voti" accanto al radar, sotto i 3 voti niente media'(b) {
    const votes = fakeVotes(TALLY);
    const { ctx, p, errs, ok } = await openBaku(b, votes);
    const card = await p.evaluate(() => { const c = document.querySelector('[data-ratings]'); if (!c) return null; const sel = c.querySelector('[data-rating-driver][aria-pressed="true"]');
      return { text: c.innerText.replace(/\s+/g, ' '), sel: sel && sel.getAttribute('data-rating-driver'), votes: c.querySelector('[data-rating-votes]').getAttribute('data-rating-votes'), poly: !!c.querySelector('[data-radar-community]'), demo: !!c.querySelector('[data-votes-demo]'),
        vals: [...c.querySelectorAll('[data-rating-param]')].map(e => e.getAttribute('data-rating-param') + '=' + e.getAttribute('data-value')).join(' ') }; });
    await tapSel(p, '[data-ratings] [data-rating-driver="norris"]'); await w(p, 300);
    const nor0 = await p.evaluate(() => { const c = document.querySelector('[data-ratings]'); return { text: c.innerText.replace(/\s+/g, ' '), poly: !!c.querySelector('[data-radar-community]'), few: !!c.querySelector('[data-rating-few]'), pace: c.querySelector('[data-rating-param="pace"]').getAttribute('data-value') }; });
    await tapSel(p, '[data-ratings] [data-rate-open]'); await w(p, 250);
    for (const k of ['pace', 'aggr', 'gomme', 'strategia']) { await tapSel(p, `[data-ratings] [data-rate-param="${k}"] [data-rate-value="9"]`); await w(p, 60); }
    await tapSel(p, '[data-ratings] [data-rate-param="fortuna"] [data-rate-value="1"]'); await w(p, 60);
    await tapSel(p, '[data-ratings] [data-rate-send]'); await w(p, 800);
    const nor1 = await p.evaluate(() => { const c = document.querySelector('[data-ratings]'); return { text: c.innerText.replace(/\s+/g, ' '), poly: !!c.querySelector('[data-radar-community]'), mine: !!c.querySelector('[data-radar-mine]'), votes: c.querySelector('[data-rating-votes]').getAttribute('data-rating-votes') }; });
    await ctx.close();
    assert(ok, 'la gara di Baku da OpenF1 non è arrivata alla fine');
    assert(card && card.sel === 'russell' && card.votes === '4' && card.poly && !card.demo, 'pagella di Russell: ' + JSON.stringify(card));
    assert(/Media della community · su 4 voti/.test(card.text) && !/demo/i.test(card.text), 'manca "su 4 voti" accanto al radar: ' + (card && card.text));
    assert(card.vals === 'pace=9 aggr=7 gomme=8 fortuna=6 strategia=9', 'medie vere di Russell (somme / 4): ' + card.vals);
    assert(!nor0.poly && nor0.few && /Ancora pochi voti \(0\)/.test(nor0.text) && nor0.pace === '', 'Norris senza voti: ' + JSON.stringify(nor0));
    const sent = votes.calls[0];
    assert(votes.calls.length === 1 && sent.key === 'r15:RACE' && sent.kind === 'rate' && sent.driver === 'norris' && ['pace', 'aggr', 'gomme', 'fortuna', 'strategia'].map(k => sent.vals[k]).join() === '9,9,9,1,9' && Object.keys(sent.vals).length === 5 && sent.idToken === 'fake-id-uid-a', 'voto mandato: ' + JSON.stringify(votes.calls));
    assert(nor1.mine && !nor1.poly && nor1.votes === '1' && /Ancora pochi voti \(1\)/.test(nor1.text) && /Il tuo voto/.test(nor1.text), 'dopo il voto (1 voto): ' + JSON.stringify(nor1));
    assert(!errs.length, errs.join(' | '));
  },
});
