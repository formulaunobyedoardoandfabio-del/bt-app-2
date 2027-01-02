// Livello di spiegazione (2/1/2027, Edoardo: "la difficoltà deve cambiare regolarmente da solo o se si vuole cambiare").
// 0 Primo giro, 1 Pilota, 2 Ingegnere. Cambia quanto l'app spiega e quanto è difficile Allenamento: non nasconde niente.
// Si parte dal tipo di tifoso; poi contano solo cose vere, raccolte settimana per settimana (così vale anche senza gare):
// risposte giuste (Allenamento, domande di storia), parole toccate, giorni in cui si sono viste parole segnate.
//  - sale da solo: due settimane di fila con almeno 8 risposte e l'80% giuste; oppure 3 settimane di uso (2 giorni o più)
//    senza toccare parole, ma solo se in passato ne ha toccate (se no forse non sa che si toccano);
//  - scende solo con una proposta: in una settimana almeno 8 risposte e al massimo il 30% giuste, oppure 12 parole toccate;
//  - al massimo un cambio a settimana; dopo un "no" alla proposta si aspettano 4 settimane.
// Si salva nell'account (app2.lvl): { lv: null|0|1|2, auto, at, no, used, wk: { "<settimana>": { ok, tot, taps, days } } }.
const LEVELS = [
  { id: "giro", name: "Primo giro", sub: "Tutte le parole difficili segnate e la gara raccontata a parole" },
  { id: "pilota", name: "Pilota", sub: "Segnate solo le parole più tecniche" },
  { id: "ingegnere", name: "Ingegnere", sub: "Nessuna parola segnata; toccandole si aprono lo stesso" },
];
const DAY = 864e5, WEEK = 7 * DAY, KEEP = 6;
const MIN_ANSWERS = 8, UP_SHARE = .8, DOWN_SHARE = .3, DOWN_TAPS = 12, CALM_WEEKS = 3, CALM_DAYS = 2;
const INIT = { lv: null, auto: true, at: 0, no: 0, used: false, wk: {} };

const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const num = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const isLv = v => v === 0 || v === 1 || v === 2;
const weekOf = now => Math.floor((Math.floor(now / DAY) + 3) / 7);   // settimane da lunedì
const dayOf = now => Math.floor(now / DAY);

function clean(v) {
  if (!isObj(v)) return { ...INIT, wk: {} };
  const wk = {};
  Object.keys(isObj(v.wk) ? v.wk : {}).filter(k => /^\d+$/.test(k) && isObj(v.wk[k])).sort((a, b) => a - b).slice(-KEEP).forEach(k => {
    const w = v.wk[k], tot = num(w.tot);
    wk[k] = { ok: Math.min(num(w.ok), tot), tot, taps: num(w.taps), days: Array.isArray(w.days) ? w.days.filter(Number.isInteger).slice(0, 7) : [] };
  });
  return { lv: isLv(v.lv) ? v.lv : null, auto: v.auto !== false, at: num(v.at), no: num(v.no), used: v.used === true, wk };
}

const startOf = fan => (fan === "nuovo" || fan === "matricola" ? 0 : fan === "vivo" ? 2 : 1);
const current = (v, fan) => (isObj(v) && isLv(v.lv) ? v.lv : startOf(fan));

// Aggiunge quello che è successo: { ok, tot } risposte, taps parole toccate, seen parole segnate viste oggi.
function note(v, { ok = 0, tot = 0, taps = 0, seen = false }, now) {
  const s = clean(v), k = String(weekOf(now)), w = s.wk[k] || { ok: 0, tot: 0, taps: 0, days: [] }, d = dayOf(now);
  if (seen && !tot && !taps && w.days.includes(d)) return v;   // già segnato oggi: niente da salvare
  const next = { ok: w.ok + ok, tot: w.tot + tot, taps: w.taps + taps, days: seen && !w.days.includes(d) ? [...w.days, d] : w.days };
  return clean({ ...s, used: s.used || taps > 0, wk: { ...s.wk, [k]: next } });
}

// Cosa fare adesso: null, { to, kind: "up" } (si applica, con Annulla) o { to, kind: "down" } (si propone).
function decide(v, fan, now) {
  const s = clean(v), lv = current(s, fan), cur = weekOf(now);
  if (!s.auto || (s.at && now - s.at < WEEK)) return null;
  const w = n => s.wk[String(n)] || null;
  const good = x => !!x && x.tot >= MIN_ANSWERS && x.ok / x.tot >= UP_SHARE;
  const bad = x => !!x && ((x.tot >= MIN_ANSWERS && x.ok / x.tot <= DOWN_SHARE) || x.taps >= DOWN_TAPS);
  if (lv < 2) {
    if (good(w(cur)) && good(w(cur - 1))) return { to: lv + 1, kind: "up" };
    const calm = []; for (let i = 1; i <= CALM_WEEKS; i++) calm.push(w(cur - i));   // settimane finite
    const now0 = w(cur);
    if (s.used && !(now0 && now0.taps) && calm.every(x => x && x.taps === 0 && x.days.length >= CALM_DAYS)) return { to: lv + 1, kind: "up" };
  }
  if (lv > 0 && bad(w(cur)) && !(s.no && now - s.no < 4 * WEEK)) return { to: lv - 1, kind: "down" };
  return null;
}

// Cambio di livello (da solo, a mano o accettando la proposta): si riparte a contare da zero.
const move = (v, lv, now) => ({ ...clean(v), lv: isLv(lv) ? lv : 1, at: now, wk: {} });
const decline = (v, now) => ({ ...clean(v), no: now });

module.exports = { LEVELS, INIT, clean, startOf, current, note, decide, move, decline, weekOf };
