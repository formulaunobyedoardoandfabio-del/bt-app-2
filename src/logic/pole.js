// Pole position dopo la qualifica (5/12, design "Sector 4: Pole position" di Edoardo). Solo dati veri, da OpenF1:
// - session_result: posizione e tempi di Q1, Q2 e Q3 (in qualifica "duration" è un elenco di tre tempi);
// - laps: i settori del giro della pole (il giro con quel tempo) e i migliori settori di tutta la qualifica, per
//   sapere se un settore della pole è davvero il più veloce di tutti (viola) o no;
// - drivers: nome, cognome e scuderia;
// - starting_grid (quando la FIA la pubblica): la griglia con le penalità (gridWithPenalties).
// Se session_result non c'è ancora la pagina non si apre (null): niente classifiche ricostruite a mano.
const isNum = v => typeof v === "number" && Number.isFinite(v) && v > 0;
const arr = v => (Array.isArray(v) ? v : []);
const r3 = v => Math.round(v * 1000) / 1000;

// 79.127 → "1:19.127"
function fmtLap(s) {
  if (!isNum(s)) return "";
  const m = Math.floor(s / 60), rest = s - m * 60;
  return `${m}:${rest.toFixed(3).padStart(6, "0")}`;
}
// 0.112 → "0.112"
const fmtGap = g => (isNum(g) || g === 0 ? g.toFixed(3) : "");

function qTimes(r) {
  const d = r && r.duration;
  if (Array.isArray(d)) return [0, 1, 2].map(i => (isNum(d[i]) ? d[i] : null));
  return [isNum(d) ? d : null, null, null];
}

// drivers: i piloti dell'app ({ id, code, color }): stessa sigla di OpenF1 = stesso pilota (colore della scuderia).
function poleFromSession(raw, { drivers = [] } = {}) {
  if (!raw || !raw.session) return null;
  const known = new Map(arr(drivers).map(d => [d.code, d]));
  const info = new Map(arr(raw.drivers).filter(d => d && d.driver_number != null).map(d => [d.driver_number, d]));
  const res = arr(raw.session_result)
    .filter(r => r && r.driver_number != null && Number.isInteger(r.position) && r.position > 0)
    .sort((a, b) => a.position - b.position);
  if (!res.length) return null;
  const rows = res.map(r => {
    const d = info.get(r.driver_number) || {}, code = d.name_acronym || "#" + r.driver_number, k = known.get(code);
    const color = k && k.color ? k.color : d.team_colour ? "#" + String(d.team_colour).replace(/^#/, "") : "#8A8A93";
    return { number: r.driver_number, code, id: k ? k.id : String(code).toLowerCase(), color, first: d.first_name || "", last: d.last_name || code, team: d.team_name || "", pos: r.position, q: qTimes(r) };
  });
  // Chi è arrivato in Q3 e in Q2: dai tempi (posizione più bassa con un tempo in quella parte) e almeno le soglie del
  // regolamento (10 in Q3; in Q2 16 con 22 auto, 15 con 20): chi in Q3 non fa il giro resta comunque fra i primi 10.
  const n = rows.length;
  const maxPos = i => rows.reduce((m, x) => (x.q[i] != null ? Math.max(m, x.pos) : m), 0);
  const n3 = Math.min(n, Math.max(maxPos(2), n >= 20 ? 10 : 0));
  const n2 = Math.min(n, Math.max(maxPos(1), n >= 22 ? 16 : n >= 20 ? 15 : 0, n3));
  rows.forEach(x => {
    x.stage = x.pos <= n3 ? 3 : x.pos <= n2 ? 2 : 1;
    x.time = x.q[x.stage - 1];
  });
  const pole = rows[0], lap = pole.q[2] || pole.q[1] || pole.q[0];
  rows.forEach(x => { x.gap = x.stage === 3 && x.q[2] != null && isNum(lap) ? r3(x.q[2] - lap) : null; });
  // Settori del giro della pole: il giro del poleman con quel tempo (al millesimo) e tre settori.
  const laps = arr(raw.laps);
  const sec = l => [1, 2, 3].map(k => l && l["duration_sector_" + k]);
  const poleLap = isNum(lap) ? laps.find(l => l && l.driver_number === pole.number && isNum(l.lap_duration) && Math.abs(l.lap_duration - lap) < 0.0015 && sec(l).every(isNum)) : null;
  let sectors = null;
  if (poleLap) {
    const best = [0, 1, 2].map(i => laps.reduce((m, l) => { const v = sec(l)[i]; return isNum(v) && v < m ? v : m; }, Infinity));
    sectors = sec(poleLap).map((t, i) => ({ t, best: t <= best[i] + 0.0005 }));
  }
  const second = rows[1] && rows[1].gap != null ? { code: rows[1].code, last: rows[1].last, gap: rows[1].gap } : null;
  // Il giro della pole è anche il più veloce di tutta la qualifica (Q1, Q2 e Q3 di tutti)? Allora è viola.
  const fastest = isNum(lap) && rows.every(x => x.q.every(v => v == null || v >= lap - 0.0005));
  const s = raw.session;
  return {
    sessionKey: s.session_key, meetingKey: s.meeting_key, sprint: /sprint/i.test(s.session_name || ""),
    end: Date.parse(s.date_end || "") || null, place: s.circuit_short_name || s.location || "",
    rows, n3, n2, pole: { ...pole, lap: isNum(lap) ? lap : null, sectors, fastest, lapNo: poleLap ? poleLap.lap_number : null }, second,
  };
}

// Griglia con le penalità: starting_grid (driver_number, position) sull'ordine della qualifica. delta: posti
// guadagnati (+) o persi (-) rispetto alla qualifica. Chi non c'è nella griglia ufficiale va in fondo, nell'ordine
// della qualifica. official false: la griglia non è ancora pubblicata (si vede solo l'ordine della qualifica).
function gridWithPenalties(pole, official = []) {
  if (!pole) return { official: false, changed: false, rows: [] };
  const O = new Map(arr(official).filter(r => r && r.driver_number != null && Number.isInteger(r.position) && r.position > 0).map(r => [r.driver_number, r.position]));
  const has = O.size > 0 && pole.rows.some(x => O.has(x.number));
  if (!has) return { official: false, changed: false, rows: pole.rows.map(x => ({ ...x, grid: x.pos, delta: null })) };
  const rows = pole.rows.map(x => ({ ...x, grid: O.has(x.number) ? O.get(x.number) : null }))
    .sort((a, b) => (a.grid == null ? 999 : a.grid) - (b.grid == null ? 999 : b.grid) || a.pos - b.pos);
  rows.forEach((x, i) => { if (x.grid == null) x.grid = i + 1; x.delta = x.pos - x.grid; });
  return { official: true, changed: rows.some(x => x.delta !== 0), rows };
}

// Le tre parti della griglia, con la stessa divisione nei due ordini (Edoardo: "usa anche per la griglia dopo le
// penalità la stessa divisione dell'ordine di qualifica"): i primi n3, poi fino a n2, poi il resto.
function gridParts(list, pole) {
  if (!pole) return [];
  return [list.slice(0, pole.n3), list.slice(pole.n3, pole.n2), list.slice(pole.n2)];
}

module.exports = { poleFromSession, gridWithPenalties, gridParts, fmtLap, fmtGap };
