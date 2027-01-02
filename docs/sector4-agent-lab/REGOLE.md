# Regole per chi lavora su sector4-agent-lab (ChatGPT e altre AI)

Valgono solo su questo ramo. Dove sono diverse da `AGENTS.md`, qui vincono queste.

## Scopo
Il ramo parte da `tappa-3`, il ramo del sito vero, e ci aggiunge cose nuove. Gli altri rami devono continuare a
funzionare sia adesso sia se un giorno questo ramo viene unito.

## Vietato
- Scrivere, unire o forzare su altri rami: `main`, `tappa-3`, `apk-prova`, `tappa-1`, `backup/*`, `wip/*`.
  Su questo ramo niente `git push --force`.
- Spingere su `apk-prova`: farebbe partire l'APK di Edoardo. La riga di `AGENTS.md` sull'APK qui non vale.
- Lanciare i workflow di GitHub: quelli dei dati e dei social scrivono su `tappa-3` anche se partono da qui.
- Cambiare i file condivisi: `.github/`, `scripts/`, `public/data/`, `codemagic.yaml`, `vercel.json`,
  `capacitor.config.json`, `HANDOFF.md` e le regole di Firestore. Se serve, scrivilo in `docs/sector4-agent-lab/HANDOFF.md`
  e lascia decidere Edoardo.
- Cancellare, rinominare o spostare file e indirizzi `/api/...` che esistono già.
- Aggiungere un file in `api/`: le funzioni sono già 12 su 12. I servizi nuovi vanno in `api/_lib/`, ma la riga che
  li collega sta in `vercel.json`, quindi il collegamento lo decide Edoardo.
- Cambiare nome o formato dei dati già salvati in Firestore o sul telefono. Firebase potrebbe essere lo stesso
  dell'app vera: niente prove che scrivono o cancellano dati veri.

## Ogni volta
1. Leggi questo file, `AGENTS.md` e `docs/sector4-agent-lab/HANDOFF.md`.
2. Prendi le novità: `git fetch origin` e `git merge origin/tappa-3`. Se c'è un conflitto, tieni la versione di `tappa-3`.
3. Fai modifiche piccole. Le funzioni nuove stanno meglio in file nuovi, con pochi agganci in `src/App.jsx`.
4. Prima del commit:
   - `node tools/lab-guardia.js` deve finire con `GUARDIA OK`
   - `node tools/check.js src/App.jsx` → `SYNTAX OK`
   - `node tools/sem.js src/App.jsx` → `total unique 0`
   - le prove della parte toccata; prima di consegnare `node tools/sector4-agent-lab.js --unit --browser`
5. Aggiorna `docs/sector4-agent-lab/HANDOFF.md` (non quello principale) e fai il commit in italiano.

Se dal tuo ambiente non puoi eseguire i comandi, scrivi "non verificato" nell'handoff. Non scrivere mai che funziona.
