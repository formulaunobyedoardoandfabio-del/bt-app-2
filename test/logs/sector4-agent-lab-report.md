# Sector 4 — Rapporto Agent Lab
Generato: 2027-01-02

> I 100 revisori sono profili simulati, non persone reali né agenti AI autonomi. Ogni scheda associa una prospettiva e uno scenario a un controllo statico verificabile. Nessuno ha navigato l'app o simulato una gara reale.

## Risultato generale
- Indicatori statici presenti: **20/20** (100%).
- Profili: **100** (25 per gruppo).
- File di test unitari: **120**.
- Script E2E numerati: **149**.
- Test automatici completi non eseguiti in questa sessione.

## Controlli per area
| Area | Presenti | Non rilevati | Copertura inventario |
|---|---:|---:|---:|
| UI/UX | 6/6 | 0 | 100% |
| F1 | 5/5 | 0 | 100% |
| Funzionalità | 5/5 | 0 | 100% |
| Utenti simulati | 4/4 | 0 | 100% |

## I 20 controlli
| ID | Area | Indicatore | Esito | Evidenza |
|---|---|---|---|---|
| UI-01 | UI/UX | Etichette accessibili | PRESENTE | src/App.jsx |
| UI-02 | UI/UX | Semantica e ruoli | PRESENTE | src/App.jsx |
| UI-03 | UI/UX | Attributi data-* nell’interfaccia | PRESENTE | src/App.jsx |
| UI-04 | UI/UX | Supporto movimento ridotto | PRESENTE | src/App.css |
| UI-05 | UI/UX | Layout responsive | PRESENTE | src/App.css |
| UI-06 | UI/UX | Focus tastiera | PRESENTE | src/App.css |
| F1-01 | F1 | Integrazione OpenF1 | PRESENTE | src/App.jsx |
| F1-02 | F1 | Integrazione Jolpica | PRESENTE | src/App.jsx |
| F1-03 | F1 | Gestione weekend/stagione | PRESENTE | src/App.jsx |
| F1-04 | F1 | Dati circuiti | PRESENTE | src/App.jsx |
| F1-05 | F1 | Disclaimer non ufficiale | PRESENTE | src/App.jsx |
| FN-01 | Funzionalità | Test unitari presenti | PRESENTE | test/unit/account.test.js, test/unit/ads.test.js, test/unit/advent-codes.test.js, test/unit/advent.test.js |
| FN-02 | Funzionalità | Test browser/E2E presenti | PRESENTE | test/e2e/frame.html, test/e2e/helpers.js, test/e2e/revisione-b.js, test/e2e/run10.js |
| FN-03 | Funzionalità | Script build definito | PRESENTE | package.json |
| FN-04 | Funzionalità | Test offline identificabile | PRESENTE | test/e2e/run113-offline.js |
| FN-05 | Funzionalità | Script di test E2E identificabili | PRESENTE | test/e2e/run10.js, test/e2e/run100-meta-gara.js, test/e2e/run101-tv.js, test/e2e/run102-premium.js |
| USR-01 | Utenti simulati | Accesso ospite esplicito | PRESENTE | src/App.jsx |
| USR-02 | Utenti simulati | Autenticazione/login | PRESENTE | src/App.jsx |
| USR-03 | Utenti simulati | Stato o gestione offline | PRESENTE | src/App.jsx |
| USR-04 | Utenti simulati | Navigazione principale | PRESENTE | src/App.jsx |

## Le 100 schede dei revisori
### UIUX-01 — Giulia (UI/UX)
- Profilo: minimalista; telefono compatto; poco esperto; vuole trovare subito la funzione principale.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Etichette accessibili (UI-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-02 — Marco (UI/UX)
- Profilo: attento ai dettagli; telefono compatto; esperto di interfacce; vuole controlli facili da raggiungere.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Semantica e ruoli (UI-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-03 — Sara (UI/UX)
- Profilo: lettore veloce; telefono compatto; naviga anche da tastiera; non vuole schermate affollate.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Attributi data-* nell’interfaccia (UI-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-04 — Luca (UI/UX)
- Profilo: utente mobile; telefono compatto; uso quotidiano di app; nota incoerenze visive.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Supporto movimento ridotto (UI-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-05 — Elena (UI/UX)
- Profilo: utente desktop; telefono compatto; usa spesso screen reader; cerca testi leggibili.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Layout responsive (UI-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-06 — Matteo (UI/UX)
- Profilo: minimalista; telefono grande; poco esperto; vuole trovare subito la funzione principale.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Focus tastiera (UI-06).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-07 — Chiara (UI/UX)
- Profilo: attento ai dettagli; telefono grande; esperto di interfacce; vuole controlli facili da raggiungere.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Etichette accessibili (UI-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-08 — Davide (UI/UX)
- Profilo: lettore veloce; telefono grande; naviga anche da tastiera; non vuole schermate affollate.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Semantica e ruoli (UI-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-09 — Alice (UI/UX)
- Profilo: utente mobile; telefono grande; uso quotidiano di app; nota incoerenze visive.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Attributi data-* nell’interfaccia (UI-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-10 — Tommaso (UI/UX)
- Profilo: utente desktop; telefono grande; usa spesso screen reader; cerca testi leggibili.
- Scenario: uso durante la gara.
- Controllo assegnato: Supporto movimento ridotto (UI-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-11 — Sofia (UI/UX)
- Profilo: minimalista; tablet; poco esperto; vuole trovare subito la funzione principale.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Layout responsive (UI-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-12 — Andrea (UI/UX)
- Profilo: attento ai dettagli; tablet; esperto di interfacce; vuole controlli facili da raggiungere.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Focus tastiera (UI-06).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-13 — Francesca (UI/UX)
- Profilo: lettore veloce; tablet; naviga anche da tastiera; non vuole schermate affollate.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Etichette accessibili (UI-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-14 — Gabriele (UI/UX)
- Profilo: utente mobile; tablet; uso quotidiano di app; nota incoerenze visive.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Semantica e ruoli (UI-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-15 — Martina (UI/UX)
- Profilo: utente desktop; tablet; usa spesso screen reader; cerca testi leggibili.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Attributi data-* nell’interfaccia (UI-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-16 — Riccardo (UI/UX)
- Profilo: minimalista; portatile; poco esperto; vuole trovare subito la funzione principale.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Supporto movimento ridotto (UI-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-17 — Beatrice (UI/UX)
- Profilo: attento ai dettagli; portatile; esperto di interfacce; vuole controlli facili da raggiungere.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Layout responsive (UI-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-18 — Nicolo (UI/UX)
- Profilo: lettore veloce; portatile; naviga anche da tastiera; non vuole schermate affollate.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Focus tastiera (UI-06).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-19 — Emma (UI/UX)
- Profilo: utente mobile; portatile; uso quotidiano di app; nota incoerenze visive.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Etichette accessibili (UI-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-20 — Federico (UI/UX)
- Profilo: utente desktop; portatile; usa spesso screen reader; cerca testi leggibili.
- Scenario: uso durante la gara.
- Controllo assegnato: Semantica e ruoli (UI-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-21 — Aurora (UI/UX)
- Profilo: minimalista; desktop; poco esperto; vuole trovare subito la funzione principale.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Attributi data-* nell’interfaccia (UI-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### UIUX-22 — Pietro (UI/UX)
- Profilo: attento ai dettagli; desktop; esperto di interfacce; vuole controlli facili da raggiungere.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Supporto movimento ridotto (UI-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-23 — Irene (UI/UX)
- Profilo: lettore veloce; desktop; naviga anche da tastiera; non vuole schermate affollate.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Layout responsive (UI-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-24 — Samuele (UI/UX)
- Profilo: utente mobile; desktop; uso quotidiano di app; nota incoerenze visive.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Focus tastiera (UI-06).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.css.

### UIUX-25 — Camilla (UI/UX)
- Profilo: utente desktop; desktop; usa spesso screen reader; cerca testi leggibili.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Etichette accessibili (UI-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-01 — Alessio (F1)
- Profilo: segue ogni GP; telefono durante la gara; segue solo i top team; cerca differenze tra piloti.
- Scenario: uso durante la gara.
- Controllo assegnato: Integrazione OpenF1 (F1-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-02 — Stefano (F1)
- Profilo: esperto di strategie; telefono durante la gara; ha iniziato da poco; verifica fonti e disclaimer.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Integrazione Jolpica (F1-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-03 — Michele (F1)
- Profilo: appassionato di storia; telefono durante la gara; conosce bene regolamento e strategie; controlla strategie e soste.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Gestione weekend/stagione (F1-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-04 — Filippo (F1)
- Profilo: fan occasionale; telefono durante la gara; segue tutte le sessioni; vuole dati F1 coerenti e aggiornati.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Dati circuiti (F1-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-05 — Giorgio (F1)
- Profilo: analista dati; telefono durante la gara; confronta dati e classifiche; vuole capire i dati senza gergo.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Disclaimer non ufficiale (F1-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-06 — Claudio (F1)
- Profilo: segue ogni GP; tablet sul divano; segue solo i top team; cerca differenze tra piloti.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Integrazione OpenF1 (F1-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-07 — Emanuele (F1)
- Profilo: esperto di strategie; tablet sul divano; ha iniziato da poco; verifica fonti e disclaimer.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Integrazione Jolpica (F1-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-08 — Simone (F1)
- Profilo: appassionato di storia; tablet sul divano; conosce bene regolamento e strategie; controlla strategie e soste.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Gestione weekend/stagione (F1-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-09 — Enrico (F1)
- Profilo: fan occasionale; tablet sul divano; segue tutte le sessioni; vuole dati F1 coerenti e aggiornati.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Dati circuiti (F1-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-10 — Vittorio (F1)
- Profilo: analista dati; tablet sul divano; confronta dati e classifiche; vuole capire i dati senza gergo.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Disclaimer non ufficiale (F1-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-11 — Massimo (F1)
- Profilo: segue ogni GP; portatile; segue solo i top team; cerca differenze tra piloti.
- Scenario: uso durante la gara.
- Controllo assegnato: Integrazione OpenF1 (F1-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-12 — Fabio (F1)
- Profilo: esperto di strategie; portatile; ha iniziato da poco; verifica fonti e disclaimer.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Integrazione Jolpica (F1-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-13 — Daniele (F1)
- Profilo: appassionato di storia; portatile; conosce bene regolamento e strategie; controlla strategie e soste.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Gestione weekend/stagione (F1-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-14 — Roberto (F1)
- Profilo: fan occasionale; portatile; segue tutte le sessioni; vuole dati F1 coerenti e aggiornati.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Dati circuiti (F1-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-15 — Paolo (F1)
- Profilo: analista dati; portatile; confronta dati e classifiche; vuole capire i dati senza gergo.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Disclaimer non ufficiale (F1-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-16 — Alberto (F1)
- Profilo: segue ogni GP; secondo schermo; segue solo i top team; cerca differenze tra piloti.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Integrazione OpenF1 (F1-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-17 — Cristian (F1)
- Profilo: esperto di strategie; secondo schermo; ha iniziato da poco; verifica fonti e disclaimer.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Integrazione Jolpica (F1-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-18 — Lorenzo (F1)
- Profilo: appassionato di storia; secondo schermo; conosce bene regolamento e strategie; controlla strategie e soste.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Gestione weekend/stagione (F1-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-19 — Dario (F1)
- Profilo: fan occasionale; secondo schermo; segue tutte le sessioni; vuole dati F1 coerenti e aggiornati.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Dati circuiti (F1-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-20 — Nicolò (F1)
- Profilo: analista dati; secondo schermo; confronta dati e classifiche; vuole capire i dati senza gergo.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Disclaimer non ufficiale (F1-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-21 — Giovanni (F1)
- Profilo: segue ogni GP; telefono con rete mobile; segue solo i top team; cerca differenze tra piloti.
- Scenario: uso durante la gara.
- Controllo assegnato: Integrazione OpenF1 (F1-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-22 — Raffaele (F1)
- Profilo: esperto di strategie; telefono con rete mobile; ha iniziato da poco; verifica fonti e disclaimer.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Integrazione Jolpica (F1-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-23 — Mirko (F1)
- Profilo: appassionato di storia; telefono con rete mobile; conosce bene regolamento e strategie; controlla strategie e soste.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Gestione weekend/stagione (F1-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-24 — Sergio (F1)
- Profilo: fan occasionale; telefono con rete mobile; segue tutte le sessioni; vuole dati F1 coerenti e aggiornati.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Dati circuiti (F1-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### F1-25 — Umberto (F1)
- Profilo: analista dati; telefono con rete mobile; confronta dati e classifiche; vuole capire i dati senza gergo.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Disclaimer non ufficiale (F1-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### FUNCTIONS-01 — Nadia (Funzionalità)
- Profilo: tester metodico; Android recente; controlla errori e recupero; controlla cosa succede offline.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Test unitari presenti (FN-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/unit/account.test.js, test/unit/ads.test.js, test/unit/advent-codes.test.js, test/unit/advent.test.js.

### FUNCTIONS-02 — Stefania (Funzionalità)
- Profilo: cerca casi limite; Android recente; verifica dati persistenti; vuole flussi senza blocchi.
- Scenario: uso durante la gara.
- Controllo assegnato: Test browser/E2E presenti (FN-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/frame.html, test/e2e/helpers.js, test/e2e/revisione-b.js, test/e2e/run10.js.

### FUNCTIONS-03 — Valentina (Funzionalità)
- Profilo: utente impaziente; Android recente; ripete azioni rapidamente; verifica che i dati restino coerenti.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Script build definito (FN-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: package.json.

### FUNCTIONS-04 — Marta (Funzionalità)
- Profilo: attento agli errori; Android recente; non conosce i dettagli tecnici; cerca errori di stato.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Test offline identificabile (FN-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run113-offline.js.

### FUNCTIONS-05 — Giorgia (Funzionalità)
- Profilo: utente poco tecnico; Android recente; prova ogni passaggio; controlla messaggi e recupero errori.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Script di test E2E identificabili (FN-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run10.js, test/e2e/run100-meta-gara.js, test/e2e/run101-tv.js, test/e2e/run102-premium.js.

### FUNCTIONS-06 — Noemi (Funzionalità)
- Profilo: tester metodico; Android meno recente; controlla errori e recupero; controlla cosa succede offline.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Test unitari presenti (FN-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/unit/account.test.js, test/unit/ads.test.js, test/unit/advent-codes.test.js, test/unit/advent.test.js.

### FUNCTIONS-07 — Arianna (Funzionalità)
- Profilo: cerca casi limite; Android meno recente; verifica dati persistenti; vuole flussi senza blocchi.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Test browser/E2E presenti (FN-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/frame.html, test/e2e/helpers.js, test/e2e/revisione-b.js, test/e2e/run10.js.

### FUNCTIONS-08 — Silvia (Funzionalità)
- Profilo: utente impaziente; Android meno recente; ripete azioni rapidamente; verifica che i dati restino coerenti.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Script build definito (FN-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: package.json.

### FUNCTIONS-09 — Claudia (Funzionalità)
- Profilo: attento agli errori; Android meno recente; non conosce i dettagli tecnici; cerca errori di stato.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Test offline identificabile (FN-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run113-offline.js.

### FUNCTIONS-10 — Veronica (Funzionalità)
- Profilo: utente poco tecnico; Android meno recente; prova ogni passaggio; controlla messaggi e recupero errori.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Script di test E2E identificabili (FN-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run10.js, test/e2e/run100-meta-gara.js, test/e2e/run101-tv.js, test/e2e/run102-premium.js.

### FUNCTIONS-11 — Teresa (Funzionalità)
- Profilo: tester metodico; browser mobile; controlla errori e recupero; controlla cosa succede offline.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Test unitari presenti (FN-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/unit/account.test.js, test/unit/ads.test.js, test/unit/advent-codes.test.js, test/unit/advent.test.js.

### FUNCTIONS-12 — Livia (Funzionalità)
- Profilo: cerca casi limite; browser mobile; verifica dati persistenti; vuole flussi senza blocchi.
- Scenario: uso durante la gara.
- Controllo assegnato: Test browser/E2E presenti (FN-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/frame.html, test/e2e/helpers.js, test/e2e/revisione-b.js, test/e2e/run10.js.

### FUNCTIONS-13 — Rebecca (Funzionalità)
- Profilo: utente impaziente; browser mobile; ripete azioni rapidamente; verifica che i dati restino coerenti.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Script build definito (FN-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: package.json.

### FUNCTIONS-14 — Serena (Funzionalità)
- Profilo: attento agli errori; browser mobile; non conosce i dettagli tecnici; cerca errori di stato.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Test offline identificabile (FN-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run113-offline.js.

### FUNCTIONS-15 — Eleonora (Funzionalità)
- Profilo: utente poco tecnico; browser mobile; prova ogni passaggio; controlla messaggi e recupero errori.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Script di test E2E identificabili (FN-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run10.js, test/e2e/run100-meta-gara.js, test/e2e/run101-tv.js, test/e2e/run102-premium.js.

### FUNCTIONS-16 — Greta (Funzionalità)
- Profilo: tester metodico; browser desktop; controlla errori e recupero; controlla cosa succede offline.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Test unitari presenti (FN-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/unit/account.test.js, test/unit/ads.test.js, test/unit/advent-codes.test.js, test/unit/advent.test.js.

### FUNCTIONS-17 — Ludovica (Funzionalità)
- Profilo: cerca casi limite; browser desktop; verifica dati persistenti; vuole flussi senza blocchi.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Test browser/E2E presenti (FN-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/frame.html, test/e2e/helpers.js, test/e2e/revisione-b.js, test/e2e/run10.js.

### FUNCTIONS-18 — Asia (Funzionalità)
- Profilo: utente impaziente; browser desktop; ripete azioni rapidamente; verifica che i dati restino coerenti.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Script build definito (FN-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: package.json.

### FUNCTIONS-19 — Viola (Funzionalità)
- Profilo: attento agli errori; browser desktop; non conosce i dettagli tecnici; cerca errori di stato.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Test offline identificabile (FN-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run113-offline.js.

### FUNCTIONS-20 — Melissa (Funzionalità)
- Profilo: utente poco tecnico; browser desktop; prova ogni passaggio; controlla messaggi e recupero errori.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Script di test E2E identificabili (FN-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run10.js, test/e2e/run100-meta-gara.js, test/e2e/run101-tv.js, test/e2e/run102-premium.js.

### FUNCTIONS-21 — Daniela (Funzionalità)
- Profilo: tester metodico; rete instabile; controlla errori e recupero; controlla cosa succede offline.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Test unitari presenti (FN-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/unit/account.test.js, test/unit/ads.test.js, test/unit/advent-codes.test.js, test/unit/advent.test.js.

### FUNCTIONS-22 — Cecilia (Funzionalità)
- Profilo: cerca casi limite; rete instabile; verifica dati persistenti; vuole flussi senza blocchi.
- Scenario: uso durante la gara.
- Controllo assegnato: Test browser/E2E presenti (FN-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/frame.html, test/e2e/helpers.js, test/e2e/revisione-b.js, test/e2e/run10.js.

### FUNCTIONS-23 — Rita (Funzionalità)
- Profilo: utente impaziente; rete instabile; ripete azioni rapidamente; verifica che i dati restino coerenti.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Script build definito (FN-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: package.json.

### FUNCTIONS-24 — Patrizia (Funzionalità)
- Profilo: attento agli errori; rete instabile; non conosce i dettagli tecnici; cerca errori di stato.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Test offline identificabile (FN-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run113-offline.js.

### FUNCTIONS-25 — Miriam (Funzionalità)
- Profilo: utente poco tecnico; rete instabile; prova ogni passaggio; controlla messaggi e recupero errori.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Script di test E2E identificabili (FN-05).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: test/e2e/run10.js, test/e2e/run100-meta-gara.js, test/e2e/run101-tv.js, test/e2e/run102-premium.js.

### USERS-01 — Ahmed (Utenti simulati)
- Profilo: nuovo utente; telefono economico; conosce poco la F1; non vuole termini complicati.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Navigazione principale (USR-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-02 — Yuki (Utenti simulati)
- Profilo: utente abituale; telefono economico; prima esperienza con Sector 4; cerca una funzione senza istruzioni.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Accesso ospite esplicito (USR-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-03 — Noah (Utenti simulati)
- Profilo: connessione lenta; telefono economico; usa app con poca banda; vuole tornare rapidamente alla home.
- Scenario: uso durante la gara.
- Controllo assegnato: Autenticazione/login (USR-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-04 — Mia (Utenti simulati)
- Profilo: schermo piccolo; telefono economico; usa molte app sportive; vuole usare l’app con poca rete.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Stato o gestione offline (USR-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-05 — Alex (Utenti simulati)
- Profilo: non esperto F1; telefono economico; torna ogni weekend GP; vuole capire da dove iniziare.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Navigazione principale (USR-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-06 — Sofia (Utenti simulati)
- Profilo: nuovo utente; telefono recente; conosce poco la F1; non vuole termini complicati.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Accesso ospite esplicito (USR-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-07 — Leo (Utenti simulati)
- Profilo: utente abituale; telefono recente; prima esperienza con Sector 4; cerca una funzione senza istruzioni.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Autenticazione/login (USR-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-08 — Maya (Utenti simulati)
- Profilo: connessione lenta; telefono recente; usa app con poca banda; vuole tornare rapidamente alla home.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Stato o gestione offline (USR-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-09 — Ethan (Utenti simulati)
- Profilo: schermo piccolo; telefono recente; usa molte app sportive; vuole usare l’app con poca rete.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Navigazione principale (USR-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-10 — Lina (Utenti simulati)
- Profilo: non esperto F1; telefono recente; torna ogni weekend GP; vuole capire da dove iniziare.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Accesso ospite esplicito (USR-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-11 — Adam (Utenti simulati)
- Profilo: nuovo utente; tablet condiviso; conosce poco la F1; non vuole termini complicati.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Autenticazione/login (USR-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-12 — Zoe (Utenti simulati)
- Profilo: utente abituale; tablet condiviso; prima esperienza con Sector 4; cerca una funzione senza istruzioni.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Stato o gestione offline (USR-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-13 — Ryan (Utenti simulati)
- Profilo: connessione lenta; tablet condiviso; usa app con poca banda; vuole tornare rapidamente alla home.
- Scenario: uso durante la gara.
- Controllo assegnato: Navigazione principale (USR-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-14 — Nina (Utenti simulati)
- Profilo: schermo piccolo; tablet condiviso; usa molte app sportive; vuole usare l’app con poca rete.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Accesso ospite esplicito (USR-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-15 — Omar (Utenti simulati)
- Profilo: non esperto F1; tablet condiviso; torna ogni weekend GP; vuole capire da dove iniziare.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Autenticazione/login (USR-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-16 — Eva (Utenti simulati)
- Profilo: nuovo utente; desktop; conosce poco la F1; non vuole termini complicati.
- Scenario: consultazione quotidiana.
- Controllo assegnato: Stato o gestione offline (USR-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-17 — Luis (Utenti simulati)
- Profilo: utente abituale; desktop; prima esperienza con Sector 4; cerca una funzione senza istruzioni.
- Scenario: consultazione durante le prove libere.
- Controllo assegnato: Navigazione principale (USR-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-18 — Ava (Utenti simulati)
- Profilo: connessione lenta; desktop; usa app con poca banda; vuole tornare rapidamente alla home.
- Scenario: navigazione tra le sezioni.
- Controllo assegnato: Accesso ospite esplicito (USR-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-19 — Kai (Utenti simulati)
- Profilo: schermo piccolo; desktop; usa molte app sportive; vuole usare l’app con poca rete.
- Scenario: connessione lenta o assente.
- Controllo assegnato: Autenticazione/login (USR-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-20 — Amir (Utenti simulati)
- Profilo: non esperto F1; desktop; torna ogni weekend GP; vuole capire da dove iniziare.
- Scenario: uso durante le qualifiche.
- Controllo assegnato: Stato o gestione offline (USR-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-21 — Iris (Utenti simulati)
- Profilo: nuovo utente; rete mobile limitata; conosce poco la F1; non vuole termini complicati.
- Scenario: lettura di dati e classifiche.
- Controllo assegnato: Navigazione principale (USR-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-22 — Theo (Utenti simulati)
- Profilo: utente abituale; rete mobile limitata; prima esperienza con Sector 4; cerca una funzione senza istruzioni.
- Scenario: ricerca di una notizia.
- Controllo assegnato: Accesso ospite esplicito (USR-01).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-23 — Luna (Utenti simulati)
- Profilo: connessione lenta; rete mobile limitata; usa app con poca banda; vuole tornare rapidamente alla home.
- Scenario: uso durante la gara.
- Controllo assegnato: Autenticazione/login (USR-02).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-24 — Milo (Utenti simulati)
- Profilo: schermo piccolo; rete mobile limitata; usa molte app sportive; vuole usare l’app con poca rete.
- Scenario: primo accesso e onboarding.
- Controllo assegnato: Stato o gestione offline (USR-03).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

### USERS-25 — Ana (Utenti simulati)
- Profilo: non esperto F1; rete mobile limitata; torna ogni weekend GP; vuole capire da dove iniziare.
- Scenario: salvataggio di un contenuto.
- Controllo assegnato: Navigazione principale (USR-04).
- Esito statico: **PRESENTE**. L'indicatore è presente nel codice; non prova il corretto funzionamento a runtime.
- Evidenza: src/App.jsx.

## Limiti e problemi da non ignorare
- Copertura 100% significa soltanto che i 20 indicatori scelti sono stati trovati. Non è un voto di qualità.
- Non sono stati verificati caricamento schermate, navigazione reale, tempi di risposta, accuratezza live OpenF1/Jolpica, autenticazione Firebase o pagamenti.
- Nel precedente test locale era già stata osservata una prova fallita in `test/unit/weekend.test.js` (caso Messico FP2: lettura di `FP2` da `undefined`); non è stata rieseguita ora.
- Prossimo livello necessario: eseguire suite unit/E2E e poi prove su browser/dispositivo con risultati PASS/FAIL per flusso.