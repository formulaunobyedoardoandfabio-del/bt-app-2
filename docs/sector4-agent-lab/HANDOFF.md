# Handoff del ramo sector4-agent-lab

## 2/1/2027: aggiornamento laboratorio e protezione ramo
- Allineato il laboratorio alle ultime modifiche di `tappa-3` con merge commit `4e7bc3d`. Il commit ha due genitori: il vecchio ramo laboratorio e l'attuale `tappa-3`; l'aggiornamento è rimasto solo su `sector4-agent-lab`.
- Aggiunto `tools/sector4-agent-personas.js`: 100 profili, 25 per gruppo, con 25 combinazioni di profilo distinte per gruppo, scenario, obiettivo e priorità di valutazione.
- I punteggi ora sono individuali e deterministici: medie pesate di segnali statici, non giudizi umani né 100 test autonomi. Il rapporto mostra focus e osservazione per ciascun profilo.
- Aggiunto `test/unit/sector4-agent-personas.test.js`: verificati localmente sintassi, 100 profili, 25 per gruppo, unicità dei profili, variazione dei punteggi, determinismo e riepilogo. Esito locale: PASS.
- Integrato il motore nel rapporto e aggiornato il README. Rimossi i vecchi calcoli di punteggio duplicati.
- Corretto il formato del nuovo modulo dopo il controllo remoto: ora è un normale file JavaScript multilinea, non testo con sequenze `\\n` letterali.
- Non eseguiti i test completi del repository, il browser, la build Android o workflow GitHub: non disponibili in questo ambiente. Stato generale dell'app: non verificato in questa sessione.

Aggiorna questo file (non l'HANDOFF.md principale) dopo ogni passo: fatto, non fatto, prossimo passo, comando verificato.

## 2/1/2027: ramo rimesso in ordine
- Unito `tappa-3` del 30/12 (commit 1b805d5). Il ramo era fermo al 25/12 e restava indietro di 45 commit.
- Il 25/12 il ramo cancellava `api/highlights.js` e `api/meteo.js` e li sostituiva con `api/public-data.js`.
  Nell'unione con `tappa-3` creava conflitti e avrebbe rotto `/api/meteo`, che ora passa da `api/servizi.js`.
  `api/` e `vercel.json` adesso sono identici a `tappa-3`: 12 funzioni, gli stessi indirizzi.
- Rimesso l'`HANDOFF.md` principale di `tappa-3`. La nota del 25/12 ora sta qui sotto.
- Nuovo `tools/lab-guardia.js` con la prova `test/unit/lab-guardia.test.js`. Blocca i file condivisi cambiati, i file
  cancellati, più di 12 funzioni, i conflitti con `tappa-3` e il lavoro fatto su un altro ramo.
- Nuovo `docs/sector4-agent-lab/REGOLE.md`: cosa può fare un'AI (ChatGPT compreso) su questo ramo.
  `AGENTS.md` ha una riga in cima che rimanda lì. Sugli altri rami quella riga dice di ignorarla.
- Corretto `tools/sector4-agent-lab.js`. Una prova fallita con un'uscita diversa da 1 (per esempio un timeout)
  veniva contata come "saltata". Prima ogni gruppo di personas aveva anche gli stessi scenari.
- Rispetto a `tappa-3` qui ci sono solo file nuovi, più una riga in `AGENTS.md`: se il ramo si unisce, l'app e il sito
  non cambiano.

## Già rotto su tappa-3 (non viene da questo ramo)
- `test/unit/weekend.test.js`, caso "degrado dalle prove libere: Messico FP2": `Cannot read properties of undefined
  (reading 'FP2')`. Fallisce uguale su `tappa-3` pulito.

## Verified (2/1/2027)
`node tools/lab-guardia.js && node tools/check.js src/App.jsx && node tools/sem.js src/App.jsx && node tools/sector4-agent-lab.js --unit --browser`
→ GUARDIA OK, SYNTAX OK, total unique 0. Lab: 123 prove, 122 passate; l'unica fallita è weekend.test.js (vedi sopra).

## Prima, 25/12 (ChatGPT)
- Aggiunti `tools/sector4-agent-lab.js` (100 personas simulate, punteggi euristici, rapporto in
  `test/logs/sector4-agent-lab-report.md`, opzioni `--unit` e `--browser`) e `README.md` in questa cartella.
- Il workflow Android di prova con l'emulatore era stato aggiunto e poi tolto: non c'è più.

## Prossimo passo
- Eseguire sul PC `node tools/lab-guardia.js`, poi `node test/unit/sector4-agent-personas.test.js` e `node tools/sector4-agent-lab.js --unit --browser`. Controllare eventuali FAIL prima di considerare il laboratorio verificato.
- Prima del prossimo intervento: `git fetch origin && git merge origin/tappa-3` solo dentro `sector4-agent-lab`, poi `node tools/lab-guardia.js`.
