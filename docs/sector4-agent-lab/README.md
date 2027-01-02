# Sector 4 Agent Lab (gratuito e locale)

## Obiettivo

Laboratorio di valutazione senza emulatori, servizi AI esterni, chiavi API, abbonamenti o infrastrutture cloud. Tutto gira sul computer di sviluppo usando Node.js e, solo se già installati, gli strumenti browser già previsti dal repository.

Le 100 personas sono simulazioni deterministiche: 25 UI/UX, 25 F1, 25 funzionalità e 25 utenti generali. Ogni profilo combina abitudini, dispositivo, esperienza, obiettivo e scenario; ogni tester dà priorità a segnali diversi, quindi i punteggi individuali possono variare. Non sono persone reali, agenti AI autonomi o test di usabilità: i voti sono indicatori euristici ricavati dal codice.

Prima di lavorare su questo ramo leggi `REGOLE.md`; lo stato del lavoro è in `HANDOFF.md`, in questa cartella.

## Avvio

Dalla cartella principale del repository:

```bash
node tools/sector4-agent-lab.js
```

Genera il rapporto in `test/logs/sector4-agent-lab-report.md`. La cartella dei log è ignorata da Git e il rapporto non viene pubblicato né caricato su servizi esterni.

## Prove facoltative

- Solo analisi statica e simulazione personas (predefinito): nessuna installazione e nessuna rete.
- `node tools/sector4-agent-lab.js --unit`: esegue i test unitari già presenti, uno alla volta.
- `node tools/sector4-agent-lab.js --browser`: costruisce la pagina locale di test ed esegue un piccolo gruppo di prove Playwright in sequenza. Richiede che TypeScript, Playwright e Chromium siano già disponibili nell'ambiente locale. Non li installa.
- `node tools/sector4-agent-lab.js --unit --browser`: esegue entrambe le categorie in sequenza.

Non usare `npm install`, non avviare emulatori e non lanciare workflow GitHub per questo laboratorio. Il comando predefinito è quello più leggero.

## Cosa misura

- UI/UX: presenza di etichette accessibili, ruoli, hook di test, media query e indicatori di supporto alle preferenze di movimento.
- F1: presenza dei moduli dati e dei servizi F1 già usati dal progetto.
- Funzionalità: inventario dei test unitari, browser e moduli API.
- Utenti: riconoscimento di flussi ospite/login, navigazione e stato offline.

I punteggi individuali sono medie pesate di segnali statici: descrivono priorità diverse, non 100 prove indipendenti. Lo scenario è assegnato al profilo, ma lo script non simula tap, navigazione o sessioni reali. I punteggi non provano che una funzione funzioni: sono una lettura statica del repository. Le prove browser esistenti usano un Firebase finto e non certificano i servizi live. La verifica con persone reali resta necessaria per misurare usabilità e soddisfazione.

## Costi e limiti

Il laboratorio non chiama API, non scarica dipendenze, non invia dati e non usa servizi a pagamento. L'esecuzione facoltativa dei test browser riusa esclusivamente strumenti già installati. Nessun workflow viene avviato dal comando.
