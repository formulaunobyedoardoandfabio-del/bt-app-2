// 12/12 (Edoardo, design "Sector 4: Fanta Oscar 2026"): i premi di fine stagione di una lega FantaF1. Solo calcoli coi
// dati veri che la lega ha già: la storia della squadra di ognuno (log: { t, d, c, b }, fanta-season.js) e i risultati
// veri dei GP (Jolpica → rounds), con i punti FantaF1 di sempre (BtLogic.sessionPoints). Un premio senza dati non c'è.
// Prove in test/unit/fantaoscar.test.js.
// - Miglior acquisto: il pilota entrato in squadra (rispetto al weekend contato prima) che da quel GP, finché è rimasto,
//   ha portato più punti (punti del pilota, senza il 2X). I prezzi pagati non sono nella storia: niente "punti per milione".
// - Peggior scambio: il pilota venduto che dal GP dello scambio a fine stagione ha fatto più punti di quello preso al suo
//   posto (stesso posto in squadra; se il cambio è uno solo, quei due). Conta solo se la differenza è sopra zero.
// - Re del 2X: le volte col 2X sul pilota che in quel weekend ha fatto più punti della squadra.
// - Ultimo secondo: i cambi di squadra fatti a meno di 5 minuti dalla chiusura di un weekend.
// - Fedeltà assoluta: meno piloti e scuderie cambiati (tra chi ha giocato almeno metà dei GP del più presente).
// - Rimonta dell'anno: la risalita più grande nella classifica della lega coi punti dei GP (senza i bonus dei pronostici,
//   che non hanno un GP), da un GP fino all'ultimo.
const BtLogic = require("./bt-logic");
const FS = require("./fanta-season");
const FP = require("./fanta-prices");
const F1 = require("../data/f1-2026");

const SHORT = Object.fromEntries(F1.DRIVER_DATA.map(d => [d[0], d[1]]));
const shortName = id => SHORT[id] || String(id || "");
const lastName = id => shortName(id).replace(/^[A-Z]\.\s*/, "");
const LAST_MS = 5 * 60000;
const MINUS = "−";
const signed = n => (n > 0 ? "+" + n : n < 0 ? MINUS + Math.abs(n) : "0");
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

const AWARDS = {
  acquisto: { title: "Miglior acquisto", lines: ["MIGLIOR", "ACQUISTO"], desc: "Vince chi ha preso il pilota che poi gli ha portato più punti, dal GP dell'acquisto in poi.", unit: "punti" },
  scambio: { title: "Peggior scambio", lines: ["PEGGIOR", "SCAMBIO"], nick: "Premio Mani di burro", desc: "Il pilota venduto che da quel giorno ha fatto più punti di quello preso al suo posto.", unit: "punti rimpianti" },
  boost: { title: "Re del 2X", lines: ["RE DEL", "2X"], desc: "Chi ha messo più volte il 2X sul pilota che in quel weekend ha fatto più punti della sua squadra.", unit: "2X giusti" },
  ultimo: { title: "Ultimo secondo", lines: ["ULTIMO", "SECONDO"], desc: "Chi ha cambiato la squadra più volte negli ultimi 5 minuti prima della chiusura.", unit: "cambi" },
  fedelta: { title: "Fedeltà assoluta", lines: ["FEDELTÀ", "ASSOLUTA"], desc: "Chi ha cambiato meno piloti e scuderie in tutta la stagione.", unit: "cambi" },
  rimonta: { title: "Rimonta dell'anno", lines: ["RIMONTA", "DELL'ANNO"], desc: "La risalita più grande nella classifica della lega coi punti dei GP, da un GP fino all'ultimo.", unit: "" },
};
const ORDER = ["acquisto", "scambio", "boost", "ultimo", "fedelta", "rimonta"];

// Di ogni membro: i weekend contati (come seasonPoints: squadra completa al blocco e risultati) con la squadra bloccata.
function timeline(m, rounds, lockOf, teamOf) {
  const sp = FS.seasonPoints({ log: m.log, rounds, lockOf, teamOf });
  const counted = new Set(sp.rounds.map(r => r.round));
  const locked = rounds.filter(r => counted.has(r.round)).map(r => ({ round: r.round, sq: FS.squadAt(m.log, lockOf(r.round)) }));
  return { sp, locked, ptsBy: new Map(sp.rounds.map(r => [r.round, r.pts])) };
}

// Classifica a fine di ogni GP (1 + quanti hanno più punti): posizioni[i][aid].
function positions(members, tl, rounds) {
  const cum = Object.fromEntries(members.map(m => [m.aid, 0]));
  return rounds.map(r => {
    members.forEach(m => { cum[m.aid] += tl[m.aid].ptsBy.get(r.round) || 0; });
    const out = {};
    members.forEach(m => { out[m.aid] = 1 + members.filter(o => cum[o.aid] > cum[m.aid]).length; });
    return out;
  });
}

// members: [{ aid, name, color, log, bonus }]; rounds: risultati veri (fanta-season.roundsFromJolpica); lockOf(round) →
// ora del blocco. Restituisce { gps, teams, awards: [{ id, title, winner, mine, stat, unit, why, nominees, detail }] }.
function computeOscar({ members = [], rounds = [], lockOf, teamOf = FS.TEAM_OF, meAid = null } = {}) {
  const ms = (Array.isArray(members) ? members : []).filter(m => m && m.aid);
  const rs = (Array.isArray(rounds) ? rounds : []).filter(r => r && Number.isInteger(r.round)).slice().sort((a, b) => a.round - b.round);
  const lock = typeof lockOf === "function" ? lockOf : () => null;
  const rp = new Map(rs.map(r => [r.round, FP.roundPoints(r, teamOf).drivers]));
  const dp = (round, id) => (rp.get(round) || {})[id] || 0;
  const tl = Object.fromEntries(ms.map(m => [m.aid, timeline(m, rs, lock, teamOf)]));
  const total = m => tl[m.aid].sp.total + (Number(m.bonus) || 0);
  const standing = ms.slice().sort((a, b) => total(b) - total(a) || String(a.name).localeCompare(String(b.name)));
  const rank = new Map(standing.map((m, i) => [m.aid, i]));
  const who = m => ({ aid: m.aid, name: m.name, color: m.color || "#6B6B75" });
  // Il migliore di ogni membro, poi i membri in fila (a pari merito decide la classifica della lega).
  const podium = (best, better) => ms.map(m => ({ m, c: best(m) })).filter(x => x.c)
    .sort((x, y) => better(x.c, y.c) || rank.get(x.m.aid) - rank.get(y.m.aid));
  const awards = [];
  const add = (id, list, view) => {
    if (!list.length) return;
    const a = AWARDS[id], top = list[0], v = view(top.c, top.m);
    awards.push({ id, title: a.title, lines: a.lines, nick: a.nick || null, desc: a.desc, unit: a.unit, winner: who(top.m), mine: !!meAid && top.m.aid === meAid,
      stat: v.stat, tone: v.tone, why: v.why, detail: top.c,
      nominees: list.slice(0, 3).map(x => { const w = view(x.c, x.m); return { ...who(x.m), mine: !!meAid && x.m.aid === meAid, stat: w.stat, tone: w.tone, sub: w.sub, detail: x.c }; }) });
  };

  // Miglior acquisto
  add("acquisto", podium(m => {
    const L = tl[m.aid].locked;
    let best = null;
    for (let k = 1; k < L.length; k++) {
      L[k].sq.drivers.filter(id => !L[k - 1].sq.drivers.includes(id)).forEach(id => {
        let pts = 0, gps = 0;
        for (let j = k; j < L.length && L[j].sq.drivers.includes(id); j++) { pts += dp(L[j].round, id); gps++; }
        if (!best || pts > best.pts) best = { driver: id, round: L[k].round, pts, gps };
      });
    }
    return best && best.pts > 0 ? best : null;
  }, (a, b) => b.pts - a.pts), c => ({ stat: signed(c.pts), tone: "ok", sub: `${shortName(c.driver)} · preso al GP ${c.round}`, why: `${lastName(c.driver)} preso al GP ${c.round} → ${signed(c.pts)} punti` }));

  // Peggior scambio
  const lastRound = rs.length ? rs[rs.length - 1].round : 0;
  add("scambio", podium(m => {
    const L = tl[m.aid].locked;
    let worst = null;
    for (let k = 1; k < L.length; k++) {
      const prev = L[k - 1].sq.drivers, cur = L[k].sq.drivers;
      const out = prev.filter(id => !cur.includes(id)), inn = cur.filter(id => !prev.includes(id)), pairs = [];
      prev.forEach((a, i) => { if (out.includes(a) && inn.includes(cur[i])) pairs.push([a, cur[i]]); });
      const o2 = out.filter(a => !pairs.some(p => p[0] === a)), i2 = inn.filter(b => !pairs.some(p => p[1] === b));
      if (o2.length === 1 && i2.length === 1) pairs.push([o2[0], i2[0]]);
      const after = rs.filter(r => r.round >= L[k].round);
      pairs.forEach(([sold, bought]) => {
        const soldPts = sum(after, r => dp(r.round, sold)), boughtPts = sum(after, r => dp(r.round, bought)), regret = soldPts - boughtPts;
        if (regret > 0 && (!worst || regret > worst.regret)) worst = { sold, bought, round: L[k].round, soldPts, boughtPts, regret, gps: after.length, last: lastRound };
      });
    }
    return worst;
  }, (a, b) => b.regret - a.regret), c => ({ stat: signed(-c.regret), tone: "bad", sub: `${shortName(c.sold)} venduto al GP ${c.round}`, why: `Ha venduto ${lastName(c.sold)}: ${signed(-c.regret)} punti rimpianti` }));

  // Re del 2X
  add("boost", podium(m => {
    let hits = 0, of = 0;
    tl[m.aid].locked.forEach(({ round, sq }) => {
      if (!sq.boost || !sq.drivers.includes(sq.boost)) return;
      of++;
      if (dp(round, sq.boost) >= Math.max(...sq.drivers.map(id => dp(round, id)))) hits++;
    });
    return hits > 0 ? { hits, of } : null;
  }, (a, b) => b.hits - a.hits || a.of - b.of), c => ({ stat: `${c.hits}/${c.of}`, tone: "gold", sub: `2X giusto ${c.hits} volte su ${c.of}`, why: `2X sul pilota migliore ${c.hits} volte su ${c.of}` }));

  // Ultimo secondo
  const locks = rs.map(r => lock(r.round)).filter(Number.isFinite);
  add("ultimo", podium(m => {
    const log = FS.cleanLog(m.log);
    let count = 0;
    for (let k = 1; k < log.length; k++) {
      if (FS.sameSquad(log[k - 1], log[k])) continue;
      if (locks.some(L => L - log[k].t > 0 && L - log[k].t <= LAST_MS)) count++;
    }
    return count > 0 ? { count } : null;
  }, (a, b) => b.count - a.count), c => ({ stat: String(c.count), tone: "gold", sub: `${c.count} ${c.count === 1 ? "cambio" : "cambi"} all'ultimo`, why: `${c.count} ${c.count === 1 ? "cambio" : "cambi"} a meno di 5 minuti dalla chiusura` }));

  // Fedeltà assoluta
  const most = Math.max(0, ...ms.map(m => tl[m.aid].locked.length));
  const loyal = podium(m => {
    const L = tl[m.aid].locked;
    if (L.length < 2 || L.length < Math.ceil(most / 2)) return null;
    let changes = 0;
    for (let k = 1; k < L.length; k++) changes += BtLogic.transfers(L[k - 1].sq, L[k].sq, 0).used;
    return { changes, gps: L.length, from: L[0].round };
  }, (a, b) => a.changes - b.changes || b.gps - a.gps);
  if (loyal.length >= 2) add("fedelta", loyal, c => ({ stat: String(c.changes), tone: "gold", sub: c.changes ? `${c.changes} ${c.changes === 1 ? "cambio" : "cambi"} in ${c.gps} GP` : `zero cambi in ${c.gps} GP`, why: c.changes ? `Solo ${c.changes} ${c.changes === 1 ? "cambio" : "cambi"} in ${c.gps} GP` : `Stessa squadra dal GP ${c.from}, zero cambi` }));

  // Rimonta dell'anno
  // (classifica solo tra chi ha giocato almeno un GP: superare chi non ha mai fatto la squadra non è una rimonta)
  const players = ms.filter(m => tl[m.aid].locked.length > 0);
  if (players.length >= 3 && rs.length >= 2) {
    const pos = positions(players, tl, rs), last = rs.length - 1;
    add("rimonta", podium(m => {
      if (!players.includes(m)) return null;
      const first = rs.findIndex(r => tl[m.aid].ptsBy.has(r.round));
      if (first < 0) return null;
      let best = null;
      for (let i = first; i < last; i++) {
        const gain = pos[i][m.aid] - pos[last][m.aid];
        if (gain > 0 && (!best || gain >= best.gain)) best = { gain, from: pos[i][m.aid], to: pos[last][m.aid], gps: last - i, round: rs[i].round };
      }
      return best;
    }, (a, b) => b.gain - a.gain || a.gps - b.gps), c => ({ stat: `${c.from}°→${c.to}°`, tone: "ok", sub: `da ${c.from}° a ${c.to}° in ${c.gps} GP`, why: `Da ${c.from}° a ${c.to}° nella lega in ${c.gps} GP` }));
  }

  awards.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  return { gps: rs.length, teams: ms.length, awards };
}

// Il messaggio per la chat (link "oscar", compat.linkOf): titolo, riga sotto e una riga per premio.
function chatLink(oscar, leagueName, year) {
  const o = oscar || { awards: [] };
  return {
    t: "oscar",
    ti: `Fanta Oscar ${year} · ${String(leagueName || "Lega").slice(0, 40)}`,
    su: `${o.awards.length} ${o.awards.length === 1 ? "premio" : "premi"} · ${o.teams} squadre · ${o.gps} GP`,
    ln: o.awards.map(a => `${a.title}: ${a.winner.name} (${a.stat}${a.unit ? " " + a.unit : ""})`),
  };
}

module.exports = { computeOscar, chatLink, shortName, lastName, AWARDS, ORDER, LAST_MS };
