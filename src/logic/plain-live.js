// "Cosa succede adesso" (2/1/2027): la sessione in corso raccontata a parole per chi comincia (livello Primo giro).
// Solo dai dati della diretta (st): niente frasi se il dato manca. Al massimo 4 frasi.
const num = v => typeof v === "number" && Number.isFinite(v);
const sec = g => { const t = g.toFixed(1).replace(".", ","); return t === "1,0" ? "1 secondo" : t + " secondi"; };

// nameOf(id) → nome del pilota; favId → pilota preferito (o null).
function lines(st, { nameOf = id => id, favId = null } = {}) {
  if (!st || !Array.isArray(st.cars) || !st.cars.length) return [];
  const race = st.type === "RACE" || st.type === "SPRINT", quali = /^(QUALI|SQ)$/.test(String(st.type));
  const run = st.cars.filter(c => !c.dnf).slice().sort((a, b) => a.pos - b.pos);
  const p1 = run[0], p2 = run[1], out = [];
  if (!p1) return [];
  const fav = run.find(c => c.id === favId) || null;

  if (st.finished) {
    if (race) { out.push(`È finita: ha vinto ${nameOf(p1.id)}.`); if (fav && fav !== p1) out.push(`Il tuo pilota, ${nameOf(fav.id)}, è arrivato in posizione ${fav.pos}.`); return out; }
    if (p1.best) out.push(`È finita: il giro più veloce è di ${nameOf(p1.id)}.`);
    return out;
  }
  if (st.flag === "red") out.push("Bandiera rossa: la sessione è ferma e le macchine tornano ai box.");
  else if (st.flag === "sc") out.push("C'è la safety car: tutti in fila dietro, senza sorpassi.");
  else if (st.flag === "vsc") out.push("Virtual safety car: tutti devono rallentare.");
  else if (st.flag === "yellow") out.push("Bandiera gialla: c'è un pericolo in pista, in quel tratto si rallenta.");

  if (race) {
    out.push(`In testa c'è ${nameOf(p1.id)}.`);
    if (p2 && num(p2.interval) && !p2.lapsDown) out.push(p2.interval < 1
      ? `${nameOf(p2.id)} gli è vicinissimo: il distacco è meno di 1 secondo e può provare il sorpasso.`
      : `${nameOf(p2.id)} è secondo: il distacco è di ${sec(p2.interval)}.`);
    const box = run.filter(c => c.pit);
    if (box.length && st.flag !== "red") out.push(box.length === 1 ? `${nameOf(box[0].id)} è ai box per un pit stop.` : `Pit stop per ${box.length} piloti: sono ai box adesso.`);
  } else if (p1.best) {
    out.push(quali ? `Il più veloce finora è ${nameOf(p1.id)}: chi resta davanti fino alla fine prende la pole.` : `Sono prove: non danno punti. Il più veloce finora è ${nameOf(p1.id)}.`);
  } else out.push(quali ? "Qualifica: conta solo il giro più veloce di ognuno. Nessuno ha ancora un tempo." : "Sono prove: le squadre provano la macchina, non si vincono punti.");

  const four = out.slice(0, 4);
  if (fav && fav !== p1 && !(race && fav === p2) && (race || fav.best)) { if (four.length === 4) four.pop(); four.push(`Il tuo pilota, ${nameOf(fav.id)}, è in posizione ${fav.pos}.`); }
  return four;
}

module.exports = { lines };
