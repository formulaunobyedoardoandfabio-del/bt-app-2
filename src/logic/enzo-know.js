// Cosa sa Enzo di Sector 4 (19/12): testi presi da quelli che l'app mostra già, senza aggiungere niente di inventato.
// Li usano il cervello di Enzo (src/logic/enzo-brain.js: fanta_help, app_help) e il server dell'AI (api/enzo-ai.js: blocco
// "Sector 4 / B&T" del CONTEXT). Prove: test/unit/enzo-brain.test.js, test/unit/enzo-ai-api.test.js.
const IG_HANDLE = "bt_formula1";   // lo stesso di serie di src/services/compat.js (il vero lo scrive l'admin in shared/bt-ig-config)

// Il Fanta come l'app lo descrive nei suoi commenti e nelle sue schede: 5 piloti, 2 scuderie, il 2X, budget da 100 M$ più i
// guadagni, prezzi che cambiano, leghe con codice BT-XXXX, +2 per sondaggio e pronostico meteo giusti, +1 per le previsioni.
const FANTA_HELP = "Nel Fanta F1 componi la squadra con 5 piloti e 2 scuderie e metti il 2X su uno dei tuoi. Parti con un budget di 100 milioni di dollari più quello che guadagni in stagione: ogni pilota e ogni scuderia ha un prezzo, che cambia dopo le gare. Con le leghe giochi contro gli amici: ne crei una e dai agli altri il codice, fatto così BT-AB12. In più ci sono i punti dei sondaggi e dei pronostici: +2 se indovini il sondaggio o il meteo di una sessione, +1 per ogni risposta giusta delle previsioni.";

// Le schede dell'app, in breve.
const TABS = "Home (le notizie), Garage (gli strumenti del weekend: degrado gomme, strategie, compagni, assetto, bluff), Fanta (FantaF1 e leghe tra amici), Race (telemetria e tempi, chat dei tifosi)";

// Blocco fisso del CONTEXT mandato all'AI.
const APP_INFO = `Sector 4 è l'app italiana di B&T Motorsport per i tifosi di Formula 1. Schede in basso: ${TABS}. Premium: toglie la pubblicità e sblocca funzioni avanzate. Instagram: @${IG_HANDLE}.`;

// Domande "dove trovo ..." a cui l'app risponde da sola (app_help). Nessuna rimanda a una pagina che non c'è.
const APP_HELP = [
  { key: "garage", re: /\bgarage\b|degrado|assetto|strategi|bluff|compagni di squadra/, text: "Il Garage è una delle quattro schede in basso. Ci sono gli strumenti del weekend: degrado gomme, strategie, compagni di squadra, assetto e bluff. Aprila e gioca lì, non da me." },
  { key: "instagram", re: /\binstagram\b|\binsta\b|\bsocial\b|\bseguirvi\b|\bseguirci\b/, text: h => `Su Instagram siamo @${h || IG_HANDLE}. Nell'app c'è il tasto per aprire il profilo. Seguici, così ci fai contenti e a me non chiedi altro.` },
  { key: "tabs", re: /\bschede\b|\bsezioni\b|\bmenu\b|\bbarra in basso\b|\bcosa c e nell app\b|\bcosa ce nell app\b/, text: `Le schede in basso sono quattro: ${TABS}.` },
];

module.exports = { IG_HANDLE, FANTA_HELP, TABS, APP_INFO, APP_HELP };
