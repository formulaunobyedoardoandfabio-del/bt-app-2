// 27/12 (disegno "Ghost suggestion", per la chat di Enzo): il resto della domanda che stai scrivendo, in grigio.
// Niente AI e niente invenzioni: solo domande a cui Enzo sa rispondere (prove in test/unit/enzo-suggest.test.js: il
// cervello le capisce tutte), più quelle già fatte in questa chat. Si suggerisce solo se quello che hai scritto è
// l'inizio di una di queste (maiuscole e accenti non contano), da due lettere in su.
const QUESTIONS = [
  "Quando è la prossima gara?",
  "A che ora sono le qualifiche?",
  "Chi è primo nel mondiale?",
  "Chi ha vinto l'ultima gara?",
  "Classifica piloti",
  "Classifica costruttori",
  "Quanto budget mi resta al Fanta?",
  "Quanto vale la mia squadra?",
  "Quanti punti ha Leclerc?",
  "Quanti punti ha Hamilton?",
  "Quanti punti ha Antonelli?",
  "Come si gioca al Fanta?",
  "Crea una lega",
  "Portami alla telemetria",
  "Apri la chat dei tifosi",
  "Ultime notizie",
  "Cosa sai fare?",
  "Chi era Ayrton Senna?",
  "Chi era Michael Schumacher?",
  "Chi era Niki Lauda?",
  "Cos'è l'undercut?",
  "Cos'è il parco chiuso?",
];

// Una lettera sola alla volta, così la lunghezza non cambia ("è" → "e", "’" → "'").
const flat = s => Array.from(String(s || "")).map(c => (c === "’" ? "'" : c.normalize("NFD")[0].toLowerCase())).join("");

// text: quello che c'è nel campo; mine: le domande già fatte (dalla più recente). Risponde il pezzo che manca o "".
function suggest(text, mine = []) {
  const typed = String(text || ""), t = flat(typed);
  if (Array.from(typed.trim()).length < 2 || /^\s/.test(typed)) return "";
  const hit = [...mine, ...QUESTIONS].find(q => { const f = flat(q); return f.length > t.length && f.startsWith(t); });
  return hit ? Array.from(hit).slice(Array.from(typed).length).join("") : "";
}

module.exports = { QUESTIONS, suggest };
