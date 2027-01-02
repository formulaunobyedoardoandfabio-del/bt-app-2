// Glossario al tocco (13/12): nelle notizie le parole difficili della F1 si toccano e si apre la spiegazione.
// Per chi comincia (tipo di tifoso "matricola" e "nuovo") accanto al termine compaiono anche le parole semplici.
// Solo fatti veri e stabili. Dal 2026 il DRS non c'è più: ci sono le ali attive e la spinta elettrica extra.
// Ogni voce: id, title (facoltativo, se no la prima parola), words (forme da riconoscere), simple (2-5 parole), text (1-2 frasi, max 220 caratteri).
const GLOSSARY = [
  { id: "pole", words: ["pole position", "pole"], simple: "primo posto in griglia", text: "Chi fa il giro più veloce in qualifica parte davanti a tutti, in prima posizione, il giorno della gara." },
  { id: "giro-veloce", words: ["giro veloce", "giro più veloce", "giro più rapido"], simple: "il giro più rapido", text: "Il giro più rapido fatto da un pilota in gara o in una sessione." },
  { id: "pit-stop", words: ["pit stop", "pit-stop", "pitstop", "sosta ai box"], simple: "sosta per cambiare gomme", text: "Una fermata ai box durante la gara, di solito per cambiare le gomme." },
  { id: "box", words: ["box"], simple: "garage della squadra", text: "Il garage della squadra. Durante la gara la macchina si ferma qui, davanti ai meccanici, per le soste." },
  { id: "undercut", words: ["undercut", "under-cut", "under cut"], simple: "cambio gomme in anticipo", text: "Ci si ferma ai box prima del rivale. Con le gomme nuove si va più forte e, dopo la sua sosta, ci si può ritrovare davanti." },
  { id: "overcut", words: ["overcut", "over-cut", "over cut"], simple: "cambio gomme in ritardo", text: "Si resta in pista più a lungo del rivale prima di fermarsi, sperando di girare forte mentre lui è ai box." },
  { id: "stint", words: ["stint"], simple: "tratto con le stesse gomme", text: "Il tratto di gara tra una sosta ai box e la successiva, fatto con lo stesso set di gomme." },
  { id: "degrado", words: ["degrado delle gomme", "degrado gomme", "degrado"], simple: "gomme che si consumano", text: "Giro dopo giro le gomme perdono aderenza e la macchina diventa più lenta." },
  { id: "mescola", words: ["mescola", "mescole"], simple: "tipo di gomma", text: "Il tipo di gomma. Più è morbida più aderisce, ma si consuma prima." },
  { id: "soft", words: ["gomme soft", "gomma soft", "soft"], simple: "gomma morbida", text: "Gomma morbida: dà tanta aderenza e velocità sul giro, ma dura poco." },
  { id: "medium", words: ["gomme medium", "gomma medium", "medium"], simple: "gomma media", text: "Gomma di durezza media: sta a metà tra la soft e la hard, tra velocità e durata." },
  { id: "hard", words: ["gomme hard", "gomma hard", "hard"], simple: "gomma dura", text: "Gomma dura: è più lenta sul giro, ma dura molto più delle altre." },
  { id: "intermedie", words: ["gomme intermedie", "gomma intermedia", "intermedie", "intermedia"], simple: "gomme per pista bagnata", text: "Gomme con scanalature per l'asfalto bagnato o umido, quando la pioggia non è fortissima." },
  { id: "full-wet", words: ["full wet", "full-wet", "gomme da bagnato"], simple: "gomme da pioggia forte", text: "Le gomme per la pioggia più forte: scaricano tanta acqua e si usano quando la pista è molto allagata." },
  { id: "safety-car", words: ["safety car", "safety-car"], simple: "auto che rallenta tutti", text: "Un'auto della direzione gara entra in pista e guida il gruppo a velocità ridotta, senza sorpassi, per lavorare in sicurezza." },
  { id: "vsc", words: ["virtual safety car", "vsc"], simple: "rallentare senza auto in pista", text: "Tutti i piloti devono rallentare fino a una velocità imposta, ma la safety car non entra in pista." },
  { id: "bandiera-rossa", words: ["bandiera rossa"], simple: "gara fermata", text: "La gara o la sessione è interrotta: le macchine tornano ai box e si aspetta di poter ripartire." },
  { id: "bandiera-gialla", words: ["bandiera gialla", "bandiere gialle"], simple: "pericolo in pista", text: "Avvisa di un pericolo sulla pista: bisogna rallentare e in quel tratto non si può sorpassare." },
  { id: "parco-chiuso", words: ["parco chiuso"], simple: "macchina da non modificare", text: "Dall'inizio delle qualifiche fino alla gara le macchine non si possono più cambiare, salvo poche eccezioni." },
  { id: "griglia", words: ["griglia di partenza", "griglia"], simple: "ordine di partenza", text: "Le file in cui le macchine si schierano per il via. L'ordine dipende dalle qualifiche, a meno di penalità." },
  { id: "giro-formazione", words: ["giro di formazione", "giro di ricognizione"], simple: "giro prima del via", text: "Il giro lento che le macchine fanno prima della partenza per scaldare gomme e freni e portarsi in griglia." },
  { id: "q1q2q3", title: "Q1, Q2 e Q3", words: ["q1", "q2", "q3"], simple: "fasi della qualifica", text: "La qualifica ha tre parti. A ogni parte i più lenti vengono eliminati e chi arriva in Q3 si gioca la pole." },
  { id: "sprint", words: ["gara sprint", "sprint race"], simple: "gara breve del sabato", text: "Una gara più corta di quella principale, nei weekend che la prevedono. Si corre di sabato." },
  { id: "penalita-5s", words: ["penalità di 5 secondi", "penalità di cinque secondi", "5 secondi di penalità", "cinque secondi di penalità"], simple: "cinque secondi in più", text: "Cinque secondi vengono aggiunti al tempo finale del pilota. Si possono scontare anche con una sosta ai box." },
  { id: "track-limits", words: ["track limits", "limiti della pista"], simple: "i bordi della pista", text: "Le linee bianche ai bordi della pista. Uscirne con tutte le ruote per guadagnare tempo può costare il giro o una penalità." },
  { id: "scia", words: ["scia"], simple: "stare al riparo dall'aria", text: "Stando molto vicino alla macchina davanti si trova meno resistenza dell'aria, quindi in rettilineo si va più veloci." },
  { id: "aria-sporca", words: ["aria sporca"], simple: "aria mossa davanti", text: "L'aria agitata lasciata dalla macchina davanti: chi segue ha meno carico in curva e fa più fatica a stare vicino." },
  { id: "carico-aerodinamico", words: ["carico aerodinamico", "downforce"], simple: "spinta verso terra", text: "La forza dell'aria che schiaccia la macchina sull'asfalto: più ce n'è, più si va forte in curva." },
  { id: "diffusore", words: ["diffusore"], simple: "parte sotto il retro", text: "La parte sagomata sotto il retro della macchina: aiuta a tenerla incollata alla pista." },
  { id: "power-unit", words: ["power unit", "power-unit"], simple: "motore completo", text: "Il motore completo della macchina: la parte a combustione più la parte elettrica che la aiuta." },
  { id: "drs", title: "DRS", words: ["drs"], simple: "ala mobile fino al 2025", text: "Era l'ala posteriore mobile che aiutava i sorpassi, usata fino al 2025. Dal 2026 non c'è più." },
  { id: "aero-attiva", words: ["aerodinamica attiva", "ali attive", "ala attiva"], simple: "ali che si muovono", text: "Dal 2026 le ali si regolano durante il giro: sui rettilinei c'è una modalità a bassa resistenza, in curva serve più carico." },
  { id: "manual-override", words: ["manual override"], simple: "spinta elettrica extra", text: "Dal 2026 è una spinta elettrica in più che il pilota può usare per attaccare chi gli sta davanti." },
  { id: "dnf", title: "DNF", words: ["dnf"], simple: "non ha finito", text: "Sigla inglese per «non ha finito»: il pilota si è ritirato prima della bandiera a scacchi." },
  { id: "sorpasso", words: ["sorpasso", "sorpassi", "sorpassare"], simple: "passare chi sta davanti", text: "Un pilota supera quello che gli sta davanti e si prende la sua posizione." },
  { id: "doppiaggio", words: ["doppiaggio", "doppiaggi", "doppiato", "doppiati", "doppiare"], simple: "chi è un giro indietro", text: "Il leader raggiunge una macchina più lenta e la supera: quella macchina ha ormai un giro in meno." },
  { id: "classifica-costruttori", words: ["classifica costruttori", "classifica dei costruttori", "mondiale costruttori", "campionato costruttori"], simple: "classifica delle squadre", text: "La classifica delle scuderie: si sommano i punti dei piloti di ogni squadra." },
  { id: "budget-cap", words: ["budget cap", "tetto di spesa"], simple: "limite di spesa", text: "Il limite a quanto le squadre possono spendere in una stagione, perché non vinca sempre chi ha più soldi." },
  { id: "porpoising", words: ["porpoising"], simple: "rimbalzi della macchina", text: "Rimbalzi rapidi della macchina sui rettilinei, causati dall'aria che la schiaccia e la solleva dal fondo." },
  { id: "chicane", words: ["chicane"], simple: "curva a zig zag", text: "Due curve ravvicinate, una a sinistra e una a destra, che obbligano a rallentare." },
  { id: "curva-gomito", words: ["curva a gomito", "tornante"], simple: "curva molto stretta", text: "Una curva molto stretta, quasi a U: si frena forte e si riparte lenti." },
  { id: "punto-corda", words: ["punto di corda"], simple: "punto interno della curva", text: "Il punto più vicino al bordo interno della curva, dove passa la traiettoria." },
  { id: "distacco", words: ["distacco", "distacchi"], simple: "secondi tra due piloti", text: "Quanto tempo separa due piloti in pista. Sotto il secondo chi segue può provare ad attaccare." },
  { id: "settori", words: ["settori", "minisettori", "primo settore", "secondo settore", "terzo settore"], simple: "parti del giro cronometrate", text: "Ogni giro è diviso in tre parti cronometrate, e ognuna in pezzi più piccoli: si vede dove un pilota guadagna o perde tempo." },
  { id: "telemetria", words: ["telemetria"], simple: "dati mandati dalla macchina", text: "I dati che la macchina manda mentre gira: velocità, acceleratore, freno e marcia in ogni punto della pista." },
  { id: "direzione-gara", words: ["direzione gara"], simple: "gli arbitri della gara", text: "Chi controlla la sessione: decide bandiere, safety car e interruzioni, e manda i messaggi a tutte le squadre." },
];

// 2/1/2027 (livelli, src/logic/level.js): parole tecniche, segnate anche al livello Pilota, e argomento di ogni parola
// (per le risposte simili di Allenamento, src/logic/term-quiz.js).
const HARD = new Set(["undercut", "overcut", "stint", "degrado", "mescola", "vsc", "parco-chiuso", "track-limits", "aria-sporca", "carico-aerodinamico", "diffusore", "power-unit", "drs", "aero-attiva", "manual-override", "budget-cap", "porpoising", "punto-corda", "telemetria", "settori", "scia", "chicane"]);
const GROUPS = {
  gomme: ["pit-stop", "box", "undercut", "overcut", "stint", "degrado", "mescola", "soft", "medium", "hard", "intermedie", "full-wet"],
  regole: ["safety-car", "vsc", "bandiera-rossa", "bandiera-gialla", "parco-chiuso", "penalita-5s", "track-limits", "budget-cap", "direzione-gara", "dnf"],
  aria: ["scia", "aria-sporca", "carico-aerodinamico", "diffusore", "power-unit", "drs", "aero-attiva", "manual-override", "porpoising", "telemetria"],
};
const isHard = id => HARD.has(id);
const groupOf = id => Object.keys(GROUPS).find(k => GROUPS[k].includes(id)) || "gara";
const titleOf = g => g.title || g.words[0];

const MAX_TERMS = 8;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Parole intere: prima e dopo non ci sono lettere o numeri (l'apostrofo va bene: "l'undercut"). Gli spazi interni
// valgono come uno o più spazi, mai a capo (un termine non attraversa i paragrafi).
const re = w => new RegExp("(?<![\\p{L}\\p{N}])" + w.split(/ +/).map(esc).join("[ \\u00a0]+") + "(?![\\p{L}\\p{N}])", "giu");
const PATTERNS = GLOSSARY.map(g => ({ id: g.id, max: Math.max(...g.words.map(w => w.length)), res: g.words.map(re) }))
  .sort((a, b) => b.max - a.max);

const byId = id => GLOSSARY.find(g => g.id === id) || null;

// Primo punto in cui compare ogni termine: [{ id, start, end }] in ordine di posizione, al massimo 8.
// Vince il termine più lungo ("virtual safety car" prima di "safety car"): due termini non si sovrappongono.
function findTerms(text) {
  const s = typeof text === "string" ? text : "";
  if (!s) return [];
  const taken = [];
  for (const p of PATTERNS) {
    let best = null;
    for (const r of p.res) {
      r.lastIndex = 0;
      let m;
      while ((m = r.exec(s))) {
        const start = m.index, end = start + m[0].length;
        if (!taken.some(t => start < t.end && end > t.start) && (!best || start < best.start)) { best = { id: p.id, start, end }; break; }
        if (m[0].length === 0) r.lastIndex++;
      }
    }
    if (best) taken.push(best);
  }
  return taken.sort((a, b) => a.start - b.start).slice(0, MAX_TERMS);
}

module.exports = { GLOSSARY, MAX_TERMS, findTerms, byId, isHard, groupOf, titleOf };
