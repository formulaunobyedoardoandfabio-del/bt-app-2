# Handoff
Updated: 2027-01-02 by Claude (claude-opus-5-5)   Branch: tappa-3   (ultimo lavoro: "2/1/2027 pomeriggio" in State)

## Goal
Tappa 3 della 2.0: "fai prima tutti gli easter egg e le nuove grafiche, poi vedo l'apk di prova e poi ci sono altre
funzioni da aggiungere". In più (17/10): foto da Wikimedia Commons (piloti in viso, auto di lato, loghi delle
scuderie) e scorrere tra le schede trascinando il dito in qualsiasi punto della pagina.
17/10 ore 21:43: "l'unica nuova cosa interattiva che devi creare sono i trofei, tutto il resto no, solo UI, UX, nuovi
design e debug di cose".
Progetto: `docs/superpowers/specs/2026-10-11-tappa3-grafica-design.md` (G01-G31, G31 = trofei).
Piano (20 task): `docs/superpowers/plans/2026-10-17-tappa3-grafica.md`.

## State
- 2/1/2027 sera (19:31, Edoardo: "inverti nella bar sotto lo scorrimento delle pagine"): sulla barra c'è un gesto solo, in BottomNav
  (pointer events, touch-action none), nel verso del dito: a destra pallina e pagina di destra. Prima partiva insieme lo swipe delle
  pagine, al contrario. La pagina la muovono barSlide/barSlideEnd in App (slidePaint in comune con lo swipe). Sulla pagina lo swipe
  resta com'era (a sinistra = dopo). Prove: run175 (dito vero), run76.
- 2/1/2027 sera, ritocchi chiesti da Edoardo (18:21 e 18:56):
  - Cruciverba: zoom (src/games/useZoom.js, calcoli in zoom.js, lo stesso del tracciato di Circuit Challenge). Toccata una parola
    o cambiata con le frecce si ingrandisce (caselle 36-46 px), scrivendo segue la casella, due dita a mano, "Vedi tutto".
  - Il suggerimento è un secondo indizio (4° valore in crossword-bank.js, uno per parola), MAI una lettera: detto da Edoardo.
    Uno per ogni parola, senza limite a partita (`helped`; il limite di 3 tolto alle 19:38: sembrava a caso). `given` resta solo per le partite cominciate prima. Una parola nuova vuole anche
    l'aiuto: games.test lo controlla (niente risposta dentro, niente altre parole dello stesso tema).
  - Lights Out: il clic del dito che fermava il tempo premeva "Prossimo tentativo", comparso lì sotto. Ora conta solo una
    pressione nuova dopo 600 ms (Next in LightsOut.jsx). Per provarlo serve un tocco vero (touchscreen.tap), non un clic finto.
  - Circuit Challenge: scelta del circuito a tutta altezza con la ricerca in cima e sopra la tastiera (useKeyboard in ui.jsx).
  - Home: la notizia appena salvata diventa quella illuminata finché non si scorre di 48 px (focusNews in HomeScreen).
  - Senza rete: via le ultime notizie (restano le salvate), in cima i tre minigiochi; il pezzo "games" si scarica da solo dopo
    l'avvio. Il gioco aperto lo tiene App (offGame): se la rete torna la partita non si chiude.
  Prove: games.test, run179, run113, run181 (nuova). Ballerina anche prima: run66. Rossa da stamattina: run61 (la riga "pausa" non
  ha l'icona). Non provato: tastiera vera e due dita su un telefono vero.
- 2/1/2027 sera, avvisi automatici: notizia pubblicata (anche bozza resa pubblica) e sconto acceso partono dall'app dell'admin
  (autoNotif in App.jsx: bt-notifs + api/push); inizio festa da Vercel ogni mattina (crons in vercel.json → GET /api/push →
  holidays.holidayStart, primi 2 giorni, una volta l'anno). Restano: una notifica al giorno ai telefoni, mai 22-8.
- 2/1/2027 sera, Silly Season con dati veri (pubblicato alle 17:15): via la classifica coi tifosi simulati e il "Community: x%
  (demo)"; la scheda ora è "I tuoi punti". Mercato 2027 chiuso il 26/11/2026: src/data/silly-2027.js ha i 6 sedili che
  erano aperti (Câmara per Ocon). Un comunicato registrato dall'admin vale di più. Da rifare per il mercato 2028.
- 2/1/2027 sera, minigiochi nel Garage (sezione Giochi, src/games/, pezzo scaricato all'apertura; pubblicato alle 17:15). Dai video
  di Edoardo, rifatti con grafica, parole e indizi nostri; il cruciverba si chiama "Cruciverba", non "Pulse Crossword"
  (nome di un'altra app: abbiamo già la sospensione per Impersonation).
  - Logica pura e macchine a stati: circuit.js, crossword.js (schemi generati dalla settimana, parole in
    crossword-bank.js), lights.js, zoom.js.
  - Salvataggio: store.js scrive prima sul telefono, poi nell'account (chiave `games` di app2, al massimo ogni 4 secondi e
    uscendo dal gioco). sync.js unisce due telefoni, anche dentro la transazione di appdata.js (GROW_KEYS): risultati per
    id, tolti in `gone`, statistiche contate per telefono, partita più recente. Mai liste dentro liste (Firestore le
    rifiuta; il Firebase finto delle prove no). Ospite: solo telefono.
  - Campioni del cruciverba controllati su RacingNews365 (1950-2026).
  - Cruciverba: errore solo a parola piena e sbagliata; correggere lettera per lettera non conta. Lights Out: sotto 100 ms = falsa
    partenza; statistiche ricavate dai risultati salvati. Niente punti Fanta.
  Prove: test/unit/games.test.js, test/e2e/run179-minigiochi.js; run94 (27 piastrelle) e run70 (16 giochi) aggiornate.
  Rosse da prima, da sistemare a parte: run9 (manca: RACE), run50, run79 (Natale e Befana), run171 (foto piloti), weekend.test.
  run33 "dopo 5 accessi" passa a tratti (circa 6 su 8) anche sul codice di prima; run163 vuole più di 10 minuti.
- 2/1/2027 pomeriggio, livelli e parole segnate (pubblicato sul sito alle 14:24). Chi comincia = tipo di tifoso
  "nuovo" o "matricola". Gli altri sport NON si fanno (detto da Edoardo).
  - src/logic/level.js: 0 Primo giro, 1 Pilota, 2 Ingegnere. Parte dal tipo di tifoso, salvato in app2.lvl. Sale da solo
    con Annulla (2 settimane con 8+ risposte e 80% giuste, o 3 settimane di uso senza toccare parole), scende solo con una
    proposta; al massimo un cambio a settimana. A settimane e non a GP: così vale anche d'inverno. Le soglie sono stime,
    da tarare. Scelta a mano: LevelSheet (Profilo → Quanto ti spiego, Race, Allenamento).
  - Parole segnate fuori dalle Notizie: useGloss/Glossed e contesto Gloss in App.jsx (direzione gara, Insights, gomme,
    titoli del Second Screen, pronostici). Ogni parola una volta per blocco. Solo con l'app in italiano. Nelle Notizie le
    parole restano segnate a tutti, come prima. Non mettere Glossed dentro un bottone (le parole sono bottoni).
  - Race a Primo giro: PlainLiveCard (src/logic/plain-live.js). GLOSS_SEE = "Guardalo adesso".
  - Garage → Allenamento (src/garage/Allenamento.jsx, src/logic/term-quiz.js): domande dal glossario, niente punti. I
    pronostici e il Pit Stop restano uguali per tutti, perché contano nelle classifiche.
  - Promemoria semplici: ora dal livello 0, non più dal tipo di tifoso.
  Prove: level.test, run178; run94 aggiornata (24 piastrelle).
- 2/1/2027 tarda mattina, Diretta accanto e Onboard coi dati (Edoardo: "collegare F1 TV o Sky e scegliere cosa guardare della
  diretta... al posto della mappa o come una delle 4 funzioni... la telecamera Cockpit, helmet camera... più di una
  assieme"). Il video di F1 TV, Sky Go e NOW NON si può mettere in Sector 4 (DRM Widevine/PlayReady, condizioni F1 TV
  9.2(a) e 9.2(m), vedi claude/f1tv-e-schermo-pc.md e claude/diretta-accanto.md del progetto), quindi:
  - Diretta accanto: src/services/watch.js (PROVIDERS f1tv com.formulaone.production, skygo it.sky.anywhere, now solo
    sito nowtv.it; ordine: ultima scelta bt-watch-last, poi installate) + plugin nativo resources/android-watch/
    BtWatchPlugin.java (apps, open con FLAG_ACTIVITY_LAUNCH_ADJACENT), registrato da scripts/prepare_android.py dopo
    BtIcon con i due package in <queries>. WatchPanel in App.jsx: tasto "Diretta" nella scheda della diretta (Race) e
    nell'intestazione del Second Screen (dentro lo stage). Nel sito apre il loro sito in una scheda nuova.
    Il Java NON è compilato qui: si verifica solo con l'APK di prova.
  - Onboard coi dati (ObDataCard in App.jsx; NON chiamarla OnboardCard: esiste già, è la scheda dei primi passi):
    Race → Mappa | Box | Onboard (Premium come la telemetria: proGate("telemetry")), piloti in fila (di serie il
    preferito se corre, se no P1); Second Screen → grafiche Onboard 1-4 (SS_WIDGETS, prefs.ob[id], di serie P1..P4),
    in mezzo Mappa | Onboard (prefs.center, prefs.ob.center, tasto Scegli → picker "ob:center"), scheda a tutto schermo.
    Contagiri ha `now` (telemetria di adesso: solo DEMO; OpenF1 dà null e allora grafici dell'ultimo giro), `max`, `bare`.
  - tools/sem.js ora segnala anche due `function X` con lo stesso nome (TypeScript nei .js non lo fa).
  Prove: run177 5/0 (nuova), watch.test 3/0, run130 3/0, run131 1/0, run14 31/0, run16 12/0, run17 18/0, run18 9/0,
  run176 5/0, run85 7/0; run16/17/18 aggiornate: 14 grafiche invece di 10. run134 (collegamento PC) ballerina sotto
  carico anche sulla base (un caso diverso a ogni giro); da sola passa.
- 2/1/2027 (pubblicato il 2/1 alle 10:03 su tappa-3 e apk-prova; i promemoria li programma il telefono, quindi serve anche l'APK nuovo):
  notifiche per chi sa poco di F1 e meno insistenti. src/services/reminders.js: testi semplici se il tipo di tifoso è
  "matricola" o "nuovo" (simple); serie di Pit Swipe senza "in pericolo"; pronostico chiesto solo se manca quello di
  quella sessione (predsLeft per sessione); squadra del Fanta 2 ore prima della chiusura solo se iniziata e incompleta
  (parc); Bentornato dopo 7 giorni (back); primo GP una settimana prima (season: parte solo quando c'è il calendario
  2027); pausa di 7 giorni (prefs.pause, tace anche il tema "novita"); uno a settimana (prefs.freq "week"); niente giro
  di Pit Swipe a chi apre l'app da 3 giorni di fila (daily); inviti ignorati 3 volte spenti (judge, prefs.muted; solo
  deck, streak, half, pole, back: mai sessioni, squadra, primo GP). Registri sul telefono: bt-rem-log, bt-rem-taps,
  bt-rem-ign, bt-open-days. Permesso: mai all'avvio (lo era già); nuova proposta una volta sola alla squadra pronta o al
  primo pronostico vero ("Ti avviso un'ora prima di qualifiche e gara?"). Prove: reminders-gentle 10/0, run176 5/0,
  run85 7/0, run136 5/0, run99 6/0, run121 2/0, run175 3/0, run15 18/0, promemoria vecchi tutti verdi.
  NON fatte (serve il server): notifiche per pilota/scuderia, risultati, sfide, menzioni in chat. Telefono e server
  contano ancora separati: un tifoso può ricevere 1 promemoria + 1 notifica dell'admin nello stesso giorno.
- 30/12 notte (dopo le 19): (1) notifiche eliminabili con swipe a sinistra come le notizie nascoste: componente
  SwipeAway sopra NotificheScreen, id salvati sul telefono in localStorage "bt-notif-gone" (max 300), stesso cestino
  NewsBinFx con "Notifica eliminata · Annulla" (hideArticle ora ha kind "news"/"notif"); (2) BottomNav: il pallino
  della scheda attiva si trascina (dopo 12 px, --nav-drag) e al rilascio cambia scheda, senza aprire il menù;
  (3) tocco più facile: TAP_SLOP 12 px globale (installTapSlop, un clic nel vuoto a meno di 12 px da un bottone vale
  per il bottone) e .press che si schiaccia di più (scale .95, ritorno a molla). Prova nuova run175-gesti 3/0
  (pallino, tocco vicino, notifiche + Annulla + riavvio); run66 aggiornato alla direzione nuova dello swipe delle
  notizie (sinistra nasconde, destra salva) 8/0. Novità con 3 voci nuove. Verificato anche: run136 5/0, run121 2/0,
  run99 6/0, run56 3/0, run168 10/0, run62 3/0, run114 3/0, run159 4/0, run169 6/0, run173 3/0, unit lang 10/0.
  NOTA: test/unit/weekend.test.js "Messico FP2" fallisce già prima di questo lavoro: l'aggiornamento automatico dei
  dati (public/data/f1/weekend.json, "Dati F1 aggiornati da TracingInsights") non ha più la sessione FP2 di mx-1962.
  Da sistemare a parte (fixture fissa per la prova), non toccato.
- 30/12 sera (dopo il logo): fatte e pubblicate anche Qualifiche, Overtake Masters, Last Lap Heroes, Giant Killers,
  Underdog, Rain Masters, Tire Whisperers, Sandwich (al posto di Coppie perfette); dati gara per gara da
  /api/race-stats (api/_lib/race-stats.js, Jolpica + OpenF1, cache 30 giorni; dopo ogni pubblicazione si riscalda con
  tools/warm-race-stats.sh). Manca solo Pit Stop Kings. Swipe delle notizie invertito, "Rivedi" della scheda pilota
  apre il replay dell'ultima gara già in riproduzione.
- 30/12 sera: logo B&T bianco (BT_LOGO_W, base64 44x48, 18 px a schermo, ombra sottile per i temi chiari) al posto
  della scritta "B&T" nella scelta Mondiale (aria-label "Classifica B&T"); run173 3/0 controlla il logo.
  Fatte dopo: Classifica della costanza e Coppie perfette (D.consistency, D.partnership; riquadri data-dp-cons e
  data-dp-pairs sotto il grafico), con prova unitaria e run173. NON fatte (budget): qualifiche, Overtake/Rain Masters,
  Underdog, Pit Stop Kings, Last Lap Heroes, Tire Whisperers, Giant Killers. Prima di farle: verificare
  quali dati veri OpenF1/FastF1 danno per ciascuna (pioggia, stint, pit, posizioni giro per giro).
- 30/12 pomeriggio: Novità del Profilo (CHANGELOG in App.jsx) rifatte con le funzioni dal 19/12 al 30/12, tolte le
  vecchie di novembre. run121 usa le voci nuove (Scarica i miei dati, Recesso dal Premium). Verificato: run121 2/0,
  run116 4/0, run101 2/0, check e sem puliti. Il copione di Dot ed Enzo (bottone Novità in Home) non è stato toccato.
- Done: Task 1-19 (commit 4fd7f86 … Task 19): colori e rosso LED, suoni e vibrazioni, icone Tabler e testi,
  avvio Pit Exit Launch, partenza abortita e cordoli, filtri a gomma e Pit Lane, swipe sulle notizie, barra ERS e
  Team Radio, tira giù per aggiornare, casco del profilo, contachilometri e manettino, Centro Notifiche e interruttori
  a capsula, podio a sollevatore e frecce, Parc fermé, zone Q1/Q2 e carte 3D, Shift Light, LED del logo ed easter
  egg dei tre tocchi, Pit Board e gomma che si rovina, swipe tra le schede (G29), foto di Wikimedia Commons (G30),
  trofei con bacheca nel Profilo e medaglia in chat (G31).
- In progress: nessuno.
- Not started: Task 20 (prove complete, revisione di un revisore nuovo, push su tappa-3 e apk-prova, APK).

## Richieste del 18/10 (ore 16:08), in corso
Token di Edoardo al 75%: prima le cose importanti e veloci.
- Fatto: pacchetto `com.bt.app` (Play Console); account: niente disconnessione dopo tanto offline (ultimo account
  ricordato, `bt-last-account`); creazione account: si riprova il salvataggio del profilo e "Errore di connessione"
  mostra il codice vero (Edoardo vede "Errore di connessione, riprova tra poco" creando l'account: causa vera ancora
  da vedere col codice).
- Fatto (da provare tutto insieme): Home senza LIVE RACE/FANTA F1; ricerca `#soggetto`; Race senza sessione: di serie il
  Mondiale, "Ultima gara" in una scheda; Ghost Lap solo dopo le qualifiche di quel GP (GP delle ultime qualifiche con
  dati: ora Sepang/Baku, dopo Singapore nessuno); Premium: gratis tempi, gomme, radio, pit stop, Second Screen, avvisi,
  sondaggi; prova per un GP; 6 € a stagione (1 € in meno ogni stagione, fino a 1 €); "Offrici un caffè" (link da
  mettere in `COFFEE_URL`); giochi "In arrivo" nel Garage; finita la scivolata tra le schede niente transform.
- Da fare: pubblicità native tra le notizie e con premio (servono codice nativo e le unità AdMob di Edoardo); accesso
  con Google (Firebase: provider Google, SHA-1/SHA-256 delle chiavi, google-services.json per com.bt.app); Apple no
  (serve l'Apple Developer Program a pagamento). Revisione finale con un revisore nuovo: rimandata (token).

## Richieste del 18/10 sera (22:20), NON iniziate (token di Edoardo al 93%: niente codice a metà)
Ordine consigliato per la prossima sessione:
1. Registrazione: togliere la casella "Ho almeno 14 anni"; manettino dell'anno che funzioni meglio e parta dall'anno
   minimo consentito (anno di oggi meno 14); il controllo dell'età resta sull'anno scelto.
2. Mostra/nascondi password "in stile F1" (es. visiera del casco che si alza).
3. Feedback tattili (vibrazioni) dove mancano.
4. Ogni pagina: stati di caricamento, riuscito, errore e vuoto (controllo pagina per pagina).
5. Grafiche come nella foto di Edoardo (la foto non è arrivata: va rimandata).
6. "Non scollegarti offline": già fatto nell'APK del 18/10 alle 17:40 (ultimo account ricordato); se succede ancora
   servono i passi esatti.

## Next action
Task 20: `JOBS=1 bash test/all.sh` in una copia separata (`/home/claude/bt-t3-suite`), screenshot delle pagine nuove,
revisione dell'intero ramo con un revisore nuovo (pacchetto con review-package), una sola passata di correzioni,
poi push di tappa-3 e di `tappa-3:refs/heads/apk-prova` e controllo della build su GitHub.

## Decisions (and why)
- Anni da tifoso esatti in `about.years` più la fascia di oggi in `about.follow`: l'app di oggi legge ancora la fascia.
- Frecce del mondiale: `prevPosition` in shared/bt-piloti e bt-costruttori, la salva l'admin quando cambiano i punti;
  senza, niente frecce (mai frecce inventate).
- Carte FantaF1: toccando si girano; "Cambia" è sul retro.
- "Pit Wall non raggiungibile" = telefono senza rete o Firebase che non ha risposto all'avvio.
- Nessun gioco o strumento nuovo (richiesta del 17/10): solo trofei, grafica, UX e correzioni.
- Medaglia dei trofei nei messaggi della chat (`medal`): le regole di Firebase della Tappa 1 (Task 19) devono
  lasciarla passare.
- Foto di Commons: le candidate in `src/data/commons-candidates.js` sono titoli trovati con la ricerca (da qui le
  pagine di Commons non si aprono): licenza, autore e immagine li legge l'app e mostra solo CC0, pubblico dominio,
  CC BY, CC BY-SA; Edoardo sceglie dal Pannello Admin → FOTO. Mancano Lindblad, le auto di Williams e Audi e il logo
  della Racing Bulls. Crediti di tutte le foto mostrate in "Info su B&T". `SHOW_TEAM_LOGOS` a false per il Play Store.
- Trofei (G31): `src/logic/trophies.js` (15 trofei, medalOf 1/5/10); si vincono solo con un account e i suoi dati
  letti; la squadra del FantaF1 conta solo se non è quella di partenza; previsioni, meteo e sondaggi giusti sono gli
  stessi dei punti bonus del FantaF1 (la DEMO non conta). Avviso in alto che non copre i tocchi. Il trofeo segreto è
  "Sgasata" (tre tocchi sul logo).
- Le decisioni minute di ogni task sono nel registro locale `.superpowers/sdd/2026-10-17-tappa3-grafica/progress.md`
  (non è nel repository).

## Tried and failed (don't repeat)
- Scaricare file da raw.githubusercontent o con `gh api` (Tabler): bloccato; `git clone --sparse` funziona.
- `bash -c '…'` intorno alle prove: bloccato dal controllo di sicurezza; usare un file di script.
- `pkill -f "<comando>"` dentro lo stesso comando: uccide anche la shell che lo lancia.
- `pip install graphifyy`: PyPI non raggiungibile da qui.
- Aprire commons.wikimedia.org (WebFetch, curl): bloccato da qui; nelle prove Commons è finto (routes) e di serie
  non risponde (helpers.js).

## Verified
`JOBS=2 bash test/all.sh` a 4a4113d (30/11): 200 file verdi, 4 rossi che lo erano già prima della modifica (provati
senza e con, stesso risultato): weekend.test (Messico FP2 non nei dati), run103-push (iscrizione novità all'avvio),
run50-colori (tondo del profilo col colore della scuderia, dopo il profilo nuovo), run66-schede (swipe da RACE).
Da sistemare a parte.

## Open questions for the user
- Nessuna per ora.

## 18/10 sera: AAB per il test chiuso
- codemagic.yaml, workflow play-store: prima della build mette SHOW_TEAM_LOGOS a false. I loghi delle scuderie restano solo nelle versioni di prova (APK).
- Test chiuso: Edoardo compila l'AAB da Codemagic ("B&T - Play Store (AAB firmato)", ramo tappa-3).
- OpenF1: tutti e due i piani (gratis e sponsor) dicono "personal use". Edoardo chiede a OpenF1 (Contact, "Custom projects") se va bene per l'app pubblica con pubblicità e Premium. Finché non rispondono, niente diretta a pagamento nell'app. Le credenziali solo nelle variabili di Vercel, mai nel codice.
- Prima della produzione: audio team radio e Premium (Google Play Billing) da sistemare.
- 23:11: la Play Console vuole il pacchetto com.bt.formula1 (com.bt.app è di un altro sviluppatore: autorità androidx-startup e fileprovider già in uso). appId tornato com.bt.formula1, anche per il futuro google-services.json. AAB del Play Store: versionCode = minuti dal 1/1/2020 (cresce sempre, più alto delle build vecchie); APK di prova invariati.

## 19/10: unità pubblicitarie AdMob (da Edoardo; dal 24/10 banner e interstitial sono nel codice, vedi sotto)
App ID: ca-app-pub-5787516371588469~8054706643 (già nel manifest).
- Banner nelle News (Banner): ca-app-pub-5787516371588469/2997561321
- Pubblicità Banner (Banner): ca-app-pub-5787516371588469/3821223256
- Pubblicità tra le News (Interstitial): ca-app-pub-5787516371588469/9706030785
- Pubblicità in fondo alla classifica (Interstitial): ca-app-pub-5787516371588469/2087570220
- Premium (Con premio): ca-app-pub-5787516371588469/5624901693, /6784763097, /9675827346
- Pubblicità (Con premio): ca-app-pub-5787516371588469/6456990840
- Personalizzabile, Pubblicità personalizzabile (Nativo avanzato): /9774488555, /5590821687 (il plugin @capacitor-community/admob non fa i nativi)
Da fare in una sessione con token, su un ramo a parte: consenso UE (UMP, messaggio GDPR da creare in AdMob > Privacy e messaggi), interstitial con limite di frequenza, banner che non copre la barra delle schede, con premio; prove. Nel test chiuso niente annunci veri (amici che cliccano = rischio per l'account AdMob).

## 19/10: sito su Vercel (bt-app-2.vercel.app)
- Il 404 veniva dal ramo main, che contiene solo il README. Edoardo ha impostato su Vercel il ramo di produzione `tappa-3`: ogni push su tappa-3 aggiorna il sito.

## 24/10: le 5 richieste di Edoardo ("niente ad, niente live, icone nuove, Premium che sparisce, dati gratis")
- Premium: si salva nell'account (`app2.premium = { sub, trial }`), resta chiudendo l'app; la prova finisce da sola.
- Diretta: lo stato della gara segue gli orari ufficiali (`CIRCUIT_INFO.weekend`, `compat.raceStatusesAt`): LIVE da 30
  min prima delle FP1 a 4 h dopo la partenza, poi CONCLUSA, ricalcolato ogni 20 s con l'app aperta. Causa: in Firebase
  `shared/bt-races` non esiste, quindi nessuna gara era mai LIVE. LIVE salvato dall'admin vale da 3 giorni prima a 6 ore
  dopo; CONCLUSA chiude prima; IN ARRIVO salvato non conta; una sola gara LIVE. `weekendRace()` per Fanta e strumenti.
- Durante una sessione OpenF1 gratis risponde 401 ("Live F1 session in progress"): non c'è una fonte gratuita e legale
  del cronometraggio in tempo reale. L'app dice "SESSIONE IN CORSO" e mostra i dati veri a fine sessione.
- Classifiche: Jolpica F1 (`src/services/jolpica.js`, cache 30 min, frecce dal round prima), usate se non più vecchie di
  quelle dell'admin (round nella nota). Jolpica è pensato per uso non commerciale: prima dell'uscita pubblica con la
  pubblicità chiedere il permesso (admin@jolpi.ca) o mettere `JOLPICA_ON = false` in `src/App.jsx`.
- Meteo: MET Norway (gratis anche commerciale, CC BY 4.0, attribuzione nel riquadro) tramite la funzione Vercel
  `api/meteo.js` (MET vuole un server proprio, User-Agent "Sector4/2.0 …" e la cache fino a Expires). Riquadro
  "PREVISIONI DEL WEEKEND" in Race → Meteo, solo se la previsione arriva.
- SerpApi: non usato (250 ricerche al mese gratis, chiave solo su un server, dati di Google meno precisi per classifiche
  e meteo). Se serve per altro, la chiave va nelle variabili di Vercel, mai nell'app.
- Garage: icone nuove (disegno "Icone del Garage") per gli 11 giochi e i 10 in arrivo (`GARAGE_GLYPHS`, `GarageIcon`).
- Pubblicità (`src/services/ads.js`): consenso UE (UMP) prima di tutto; banner adattivo in Home (2997561321) e Race
  (3821223256) in fondo, sopra la barra di sistema, con le schede alzate di altezza + 10 (`data-ad-space`); si toglie con
  ogni finestra aperta, nel resto dell'app e con il Premium. Interstitial tra le notizie (9706030785): dopo 3 notizie,
  max 1 ogni 4 minuti, mai nel primo minuto. "Preferenze privacy annunci" nel Profilo quando Google lo chiede. Tolto il
  riquadro finto "ADV · Spazio pubblicitario". Non usate: interstitial classifica, unità con premio (manca la decisione
  su cosa regalare), nativi (il plugin non li fa).
- Annunci di prova (BT_ADMOB_TEST=1) anche nel workflow play-store per il test chiuso: **all'uscita pubblica togliere
  le righe `vars: BT_ADMOB_TEST` dal workflow play-store di codemagic.yaml**. Serve anche il messaggio GDPR in AdMob
  (Privacy e messaggi) per il consenso nell'UE.
- 25/10, dati F1 che si aggiornano da soli (Ghost Lap, Scanner, Degrado, Strategie, Compagni, Bluff, zone Q):
  `.github/workflows/dati-f1.yml` (su tappa-3 e su main: i workflow a orario partono solo dal ramo principale), ogni ora
  ven-sab-dom e ogni 4 ore lun e gio: se TracingInsights/2026 ha un commit nuovo esegue `tools/make_live_data.py` e fa il
  commit di `public/data/f1` su tappa-3 (autore B&T); Vercel pubblica `/data/f1/*.json` (CORS in vercel.json). L'app
  (`src/services/f1data.js`) scarica l'indice ogni 15 min e solo i file cambiati, li salva e li mette sul posto in
  BtWeekend, BtRealData e GHOST_SESSIONS; senza rete restano quelli dell'APK. Restano a mano: notizie, Fanta, risposte
  delle previsioni, highlights. Nelle prove tutto `https://bt-app-2.vercel.app/**` di serie non risponde.
  Il workflow fa commit su tappa-3 da solo: prima di lavorare e prima di ogni push, `git pull --rebase origin tappa-3`.
  Lunedì 12:41 UTC `tools/check_live_data.py`: se manca un GP già corso (o il calendario 2026 è finito da 75 giorni) il
  workflow fallisce e GitHub manda un'email a Edoardo. Per il 2027: nuovo calendario, EVENTS/CIRCUIT_IDS e repo TI 2027.
- Prove: `test/e2e/run70-sistemazioni.js` (Premium, diretta, classifiche, meteo, icone, pubblicità con AdMob finto),
  `test/unit/{compat,jolpica,meteo,ads}.test.js`. Nelle prove Jolpica e la funzione meteo di serie non rispondono.

## 25/10 pomeriggio: animazioni delle schede (Edoardo: "migliora le animazioni di spostamento di schede")
- Barra in basso, col tocco e con lo swipe: le due schede scorrono attaccate come un nastro, 300 ms, stessa curva: la
  vecchia esce tutta (`.tab-leave`, `data-tab-leave`, `inert`, tenuta montata da `tabLeave` in App fino ad
  animationend), la nuova entra attaccata (`.tab-enter-left/right`, `--tab-in`). Scartata la prima versione con le
  dissolvenze: a metà passaggio lo schermo restava quasi nero per qualche fotogramma. Le schede montate sono sempre
  nell'ordine della barra (`tabPages()`): React non sposta i nodi e lo scroll della vecchia resta fermo mentre esce.
- Col dito la pagina segue lo swipe (`dragFollow` in `src/logic/gesture.js`: 60% del dito, elastico ai lati), la
  scheda accanto (`TabPeek`) entra attaccata al bordo della pagina e diventa rossa quando lasciando si cambia, la
  pillola rossa segue il dito; se lo swipe è corto la pagina torna a posto (`.tab-back`). Durante il gesto lo stile si
  scrive sugli elementi (niente stato React a ogni movimento).
- Fotogrammi veri a velocità normale: CDP `Page.startScreencast` (le schermate con le animazioni rallentate da
  `Animation.setPlaybackRate` non mostrano la scheda che esce: non servono per giudicare).
- Pillola rossa della barra: una sola, scivola sotto la scheda attiva (`[data-nav-pill]`, `--nav-i`, `--nav-drag`).
- Sottoschede della pagina RACE: il contenuto entra dalla parte della sottoscheda toccata (`useSlideFrom`,
  `[data-race-pane]`, `.sub-enter-left/right`).
- Con "Rimuovi animazioni" (prefers-reduced-motion): niente scivolate, la pagina non segue il dito, lo swipe cambia
  scheda lo stesso.
- Prove: `test/e2e/run71-animazioni-schede.js` (10), `test/unit/gesture.test.js` (dragFollow, dragProgress, leaveTo).
  Col mouse un trascinamento seleziona il testo e il successivo lo trascinerebbe (pointercancel): nella prova si toglie
  la selezione; sul telefono (touch) non succede.
- Verificato il 25/10: `JOBS=2 bash test/all.sh` a e882fa6 → tutto verde tranne run50-colori, che cercava la pillola
  dentro il tasto (`[data-nav-tab] > div`): ora `[data-nav-pill] > *`, 6/6. Dopo l'ultimo ritocco (scheda accanto col
  colore dei tasti, `--peek-on`) run71 10/10, run50 6/6, run66 8/8.

## 25/10 sera: trofei da Firebase, chat (profilo veloce, reazioni), Instagram nuova, caricamento
Edoardo: "usa questo design (canvas "Profili tifosi e Instagram", con le sue modifiche), logo B&T ritagliato e
trasparente, solo la schermata di caricamento, trofei modificabili in Firebase (Pit stop in 2,30), profilo degli altri
toccando il nome in chat (tifo, casco, trofei, segnalazione), reazioni con le emoji come WhatsApp".
- Trofei: `shared/bt-trophies` = `{ <id>: { name, how, goal, off } }` (`src/logic/trophies.js`: `cleanTrophyConfig`,
  `trophyDefs`, `trophyConfigDefaults`). Se manca lo crea l'app di un admin coi valori di serie
  (`AppData.ensureTrophyDoc`); si cambia dalla console di Firebase. Obiettivi: conteggi interi 1-100, tempi del Pit
  Stop 1-5 s; `off: true` toglie il trofeo. Pit crew in 2,30 s o meno (prima sotto 2,5), Pit stop perfetto 2,00.
  Trofei che "non risultavano": il pilota del giorno e le pagelle votati nella prova DEMO finivano in `demoVotes` e
  non contavano; ora contano.
- Chat, profilo veloce (`ChatProfileSheet`): toccando il nome di un messaggio, tifo (scuderia, pilota del cuore, tipo di
  tifoso), casco, trofei vinti e "Segnala". Viaggia nei messaggi (`p` = `{t, d, f, h, w}`, `compat.profOf`), solo
  quando cambia o dopo 7 giorni, per stanza (`bt-chat-p-<stanza>` sul telefono): niente uid in giro e nessuna regola di
  Firebase cambiata. Chi non ha ancora scritto dopo l'aggiornamento: "si vede dal suo prossimo messaggio". Il trofeo
  segreto di un altro si vede come "Trofeo segreto" se non l'hai trovato anche tu.
- Reazioni come WhatsApp (👍 ❤️ 😂 😮 😢 🙏): voci della stanza `{id, user, aid, re, e, t}` (arrayUnion come i
  messaggi), una per persona e messaggio, vale l'ultima (`Chat.react`, `compat.applyReaction` per lo schermo subito).
  Si aprono tenendo premuto il messaggio (450 ms), col tasto ⋯ o toccando le reazioni sotto il messaggio; la stessa
  emoji la toglie. L'admin che elimina un messaggio toglie anche le sue reazioni. ATTENZIONE: l'app di oggi
  (bt-app-flutter) legge le stesse stanze e mostrerebbe le reazioni come messaggi vuoti.
- Instagram (`InstagramScreen`, `src/logic/instagram.js`): come la grafica, col logo nuovo nel cerchio del profilo
  (`src/data/logo.js`: PNG 384x384 bianco su trasparente, dal file caricato da Edoardo; il vecchio logo.js non era più
  usato). Nel Pannello Admin ogni reel ha anche descrizione breve (40 caratteri, sulla copertina) e data di uscita (di
  serie oggi). Ultimo reel = data più recente (senza date l'ultimo aggiunto); "NUOVO" per 7 giorni; "PIÙ VISTI DEL
  MESE" se almeno 2 reel degli ultimi 30 giorni, altrimenti "PIÙ VISTI" di tutti; senza visualizzazioni "ALTRI REEL".
  Numeri come li scrive l'admin ("12,3K", "1.200"). FOLLOWER resta il numero dell'admin: nella grafica Edoardo ha
  scritto "FOLLOWER (live)", ma senza la Graph API di Instagram (account Business + app Meta + token) non è vero.
  La HomeBanner della grafica Edoardo l'ha cancellata: non fatta.
- Avvio: via il Pit Exit Launch (15 LED del volante, "PIT EXIT OPEN", zoom). Dagli avvii dopo il primo solo
  `LoadingScreen`: la luce posteriore a LED in sequenza e "Caricamento…" (la schermata che prima si vedeva solo coi
  dati lenti), almeno 840 ms, poi l'app. Primo avvio in assoluto: i video, come prima. Una prima versione con una
  schermata nuova di 6 LED Edoardo non la voleva: "non devi creare una nuova schermata, solo togliere quella".
- Prove: `test/e2e/run72-trofei-chat.js` (9), `run73-instagram.js` (5), `run53-avvio.js` (4, riscritta per il
  caricamento), `run33-playstore.js` (splash senza i video), `test/unit/{trophies,appdata,compat,chat,instagram}.test.js`.
- Verificato il 25/10 sera: `JOBS=2 bash test/all.sh` a c6a9626 → TUTTO VERDE (77 file).
- Dopo (Edoardo, 21:28 e 21:36): nel tasto rosso in alto a sinistra solo il logo B&T (`[data-logo-img]`), via la
  scritta e i LED 2x4 (il "in alto a destra" era quello); i tre tocchi fanno lampeggiare il logo (`.logo-flash3`,
  run64 aggiornata); trofei in Firebase con `attivo: true/false` per ognuno (prima `off`; dentro l'app
  resta `off`, `cleanTrophyConfig` si può rifare due volte). Il documento lo crea l'app di un admin al primo avvio.
  Prove: run72 9/9, run64 5/5, run20 13/13, trophies.test 6/6, appdata.test 23/23.
- Link dell'app in chat (Edoardo, 21:40): messaggio con `k` = `{ t, id, ti, su, ln, s/a/b/n, u }` (`compat.linkOf`; solo
  testo e id, le foto le prende ogni telefono dai suoi dati; audio solo da livetiming.formula1.com). Tipi: notizia,
  gara, curva del Ghost Lap, team radio (solo quelli veri di OpenF1), pilota, scuderia, profilo, squadra FantaF1,
  traguardi del Garage, domanda del Fanta. Si allegano scrivendo @ o col tasto del link nel campo (`ChatLinkPicker`,
  categorie e ricerca), oppure con "Invia in chat" (`ShareChatBtn`: Chat B&T nella scheda Condividi della notizia,
  tasto in alto nella pagina della gara, sotto la curva scelta nel Ghost Lap) che chiede la stanza (`ChatRoomPicker`).
  Toccando la miniatura: notizia, gara e Ghost Lap aprono la pagina (Indietro torna in chat, `linkFrom`), il pilota la
  sua scheda, la domanda la pagina FANTA, il profilo il profilo veloce; scuderia, squadra, traguardi e team radio la
  scheda coi dettagli (`ChatLinkSheet`). Senza testo, `txt` = titolo del link (l'app di oggi vede solo quello).
  Prove: `test/e2e/run74-chat-link.js` (3), compat.test e chat.test.

## 29/10 (Edoardo, uso al 95%: lavoro fermato a metà e salvato)
Fatto (prove unitarie verdi; e2e nuove ancora da scrivere): Pit crew 2,35 s (`ensureTrophyDoc` aggiorna il documento
rimasto coi 2,30 di serie); swipe anche sulla barra in basso (`data-nav-swipe`); password col casco (`PwEye`: visiera
alzata = visibile, cifre oro); Pro con annuncio con premio fino a chiusura dell'app o schermo spento (`Ads.showRewarded`,
UNITS.rewarded in ordine se una non ha annunci, `adPro` solo in memoria, `visibilitychange`, tasto nel PremiumModal);
interstitial in fondo alla classifica (`Ads.standingsEnd`, `EndSpy`); profilo in chat anche senza scrivere
(`Chat.announce`: voce {pe:1, p} nella stanza; ogni messaggio mostra l'ultimo profilo dell'autore).
Da fare:
- e2e: swipe sulla barra, PwEye, adPro (AdMob finto di run70 + prepareRewardVideoAd/showRewardVideoAd), announce.
- Classifiche Fanta vere: leghe in `fanta/lega-<CODICE>` (regole: gli utenti autenticati leggono e scrivono), members[aid]
  = {name, team, hist:[{t, d, c, b}]} (squadra pubblicata a ogni cambio); i punti li calcola ogni telefono coi risultati
  veri di Jolpica (results, qualifying, sprint per round, in cache) con BtLogic.sessionPoints/squadScore/transfers e la
  squadra all'ora di blocco del weekend; togliere LEAGUE e LEAGUES_INIT finti; codici delle leghe nell'account.
- Disegni geometrici al posto delle foto di Commons (piloti, auto, loghi); le foto delle notizie restano.
- Suoni e vibrazioni F1 in fx.js (semaforo, radio, DRS, cambio marcia, bandiera a scacchi).
- 30/10 (Edoardo): notizie protette. Con una notizia aperta (view "article") l'app accende FLAG_SECURE col plugin
  nativo SecureScreen (`set({ on })`), che `scripts/prepare_android.py` scrive in SecureScreenPlugin.java e registra in
  MainActivity: screenshot, registrazioni e "Cerchia e cerca" danno nero; uscendo si spegne. Prova: run75. Attenzione:
  l'useEffect sta prima dei return anticipati dell'App (messo dopo, la pagina dopo l'accesso andava in errore).
  Le prove e2e cercano Chromium in /opt/pw-browsers/chromium-1194 solo se c'è (altrimenti quello di Playwright).
  Verificato il 30/10: `JOBS=2 bash test/all.sh` a c3e135d → tutto verde tranne 3 file, ora sistemati: f1data.test (legge
  quanti GP ci sono dal file vero), revisione-b e run72 (nella stanza c.è anche la voce del profilo).

## 31/10: FantaF1 vero (leghe e punti veri)
- Punti dei GP veri: risultati della stagione da Jolpica (results, qualifying, sprint, a pagine da 100, cache 3 ore sul
  telefono, senza rete gli ultimi letti) → `src/logic/fanta-season.js` (roundsFromJolpica, seasonPoints) con le regole
  di sempre (BtLogic.sessionPoints/squadScore/transfers/nextFree) e la squadra che c'era al blocco del weekend
  (teamLock: inizio delle qualifiche o delle Qualifiche Sprint, da CIRCUIT_INFO[...].weekend).
- Storia della squadra nell'account (`squadLog`: {t, d, c, b, n}, una voce a ogni cambio della squadra completa, dopo
  che i dati dell'account sono arrivati; max 80). I punti contano dai weekend da quando si ha la storia: i GP prima
  non hanno la squadra di allora (niente numeri inventati).
- Leghe vere su Firebase: `fanta/lega-<CODICE>` {name, owner, created, members: {aid: {name, team, color, log, bonus,
  gone}}} (`src/services/fantaleague.js`); codici delle mie leghe nell'account (`leagues`). Si crea una lega (Premium,
  come prima), si entra col codice, si invita (condivisione del telefono o copia), chi l'ha creata la rinomina, si esce
  (gone). Ognuno scrive solo il proprio membro: storia della squadra e bonus dei pronostici; i punti li calcola ogni
  telefono, uguali per tutti. Classifica di lega = punti dei GP + bonus. Eliminando l'account il membro resta "uscito"
  senza nome né storia. Tolte le leghe finte (LEAGUE, LEAGUES_INIT, MY_SEASON_PTS).
- Regole di Firestore: `fanta/{doc}` già leggibile e scrivibile dagli utenti con l'accesso (docs/firestore.rules), quindi
  nessun cambio. Limite noto: un utente potrebbe scrivere anche i membri degli altri (servirebbe una regola per campo).
- Prove: `test/unit/{fanta-season,fantaleague}.test.js`, e2e aggiornate sulle leghe vere (run14, run15, run63 con
  `test/fake/leagues.js`).
- Restano: disegni geometrici al posto delle foto di Commons (piloti, auto, loghi); suoni e vibrazioni F1 in fx.js.
- Disegni geometrici (31/10): `GEO_ONLY` in App.jsx spegne le foto di Commons (piloti, monoposto, loghi; le foto delle
  notizie restano). Pilota = casco geometrico nel colore della scuderia (`driverHelmet`: grafica e visiera diverse per
  pilota) + sigla se c'è spazio (Headshot "disegno"); scuderia = scudo `TeamMark` con banda e sigla; scheda pilota =
  casco grande. run67 riaccende Commons con `window.__btCommons = true`.
- Suoni e vibrazioni F1 (31/10, `src/services/fx.js`): suoni nuovi creati dal telefono `light` (luce rossa del
  semaforo), `go` (luci spente e motore), `gun` (pistola delle gomme), `drs` (scatto dell'ala e soffio), `flag` (bandiera
  a scacchi); vibrazioni nuove `lights`, `go`, `gun`, `drs`, `flag` (nel browser schemi di navigator.vibrate, nell'APK
  più colpi di Haptics in sequenza con `later`; spegnendo Vibrazioni i colpi rimasti non partono). Dove: Pit Stop
  Challenge (3 luci, via, pistola su svita/avvita, scatto sugli altri passi, partenza anticipata = abort, bandiera a
  fine), swipe tra le pagine = DRS, trofeo sbloccato = bandiera, messaggio in chat inviato = bip del Team Radio.
- Prove delle richieste del 29/10: `test/e2e/run76-richieste-29-10.js` (swipe sulla barra, casco della password, Pro
  con la pubblicità e spegnimento dello schermo, pubblicità chiusa prima, profilo in chat una voce sola, vibrazioni F1)
  e `test/unit/fx.test.js` (suoni nuovi, sequenze nell'APK).
- Verificato il 31/10: `JOBS=2 bash test/all.sh` a 5763965 → tutto verde tranne run66 e run68, che aspettavano i suoni
  di prima (tic sullo swipe, Shift Light sul trofeo): aggiornate a DRS e bandiera a scacchi, ora 8/8 e 5/5.

## 31/10 sera: richieste dopo la prova dell'APK
- Vibrazioni: nell'APK ora `Haptics.vibrate({duration})` con gli schemi di BUZZ (colpi da almeno 15 ms, sequenze con
  `later`). Prima impact/selection/notification: seguono "Vibrazione al tocco" di Android, spesso spenta, ed Edoardo
  non sentiva niente. Volume dei suoni 1,4 (era 0,8). Non provato su un telefono vero da qui.
- Password: via il casco, etichetta MOSTRA / NASCONDI con l'occhio disegnato (oro quando si vede). run76.
- Profilo pubblico: `src/services/profiles.js` → `fanta/profilo-<aid>` {name, aid, p, medal, t, gone}; ognuno lo
  salva entrando nell'app (solo se cambia o una volta al giorno), il profilo veloce della chat lo legge (vince il più
  recente tra profilo pubblico e messaggi). Scheda sempre completa: "Messaggi qui" e "In chat dal" (dati veri della
  stanza); senza profilo "non ha ancora condiviso casco e trofei". Eliminando l'account il profilo si svuota.
  Regole di Firestore invariate (fanta/* già aperto a chi ha l'accesso; stesso limite noto delle leghe).
  Prove: test/unit/profiles.test.js, run76 (profilo pubblico), run72 aggiornata.
- Bandiera a scacchi: sfondo e scritta solo se la sessione si è vista mentre era in corso (`liveSeen`, sul telefono
  `bt-live-seen`, ultime 30); la sessione di OpenF1 aperta già finita non li mostra più (il podio resta). run40.
- Previsioni e sondaggi del Fanta: finita la gara (stato CONCLUSA) quelli di quel weekend spariscono da FANTA e dai
  link della chat (`predictionsOpen`); restano in shared/bt-predictions, così i punti presi non si perdono. run63.
- Scroll ricordato: nell'App (prima dei return anticipati) la colonna che scorre (.scrollcol) della pagina visibile
  ricorda la sua posizione per scheda/pagina + titolo della pagina interna (tasto Indietro: i giochi del Garage hanno
  la loro); tornando si rimette lì. La chat no (va in fondo). Si riaggancia anche dopo l'accesso (deps: appShown).
  Prove: test/e2e/run77-scroll.js.
- Ghost Lap e Degrado gomme nel weekend in corso: la catena dei dati funzionava già (workflow ogni ora nel weekend,
  sito aggiornato, app che riscarica ogni 30 minuti), ma il Ghost Lap usava solo le qualifiche e il Degrado solo le
  gare: durante il weekend si vedeva il GP prima. Ora:
  - tools/make_live_data.py: se l'ultimo weekend ha prove libere ma non ancora le qualifiche, il Ghost Lap è quello
    dell'ultima sessione di prove (FP3, poi FP2, poi FP1), id `<circuito>-2026-fp2`, nome "… · Prove Libere 2"; poi le
    ultime qualifiche (sempre 2 Ghost Lap in tutto). Rigenerato il 31/10 da TracingInsights 0d9f163: Messico FP2 + Austin.
  - App: card della Race ed elenco del Garage dicono "prove libere N" o "qualifiche" (`ghostSessLabel`); la card del
    Ghost Lap di prove c'è dall'inizio del weekend; il Garage mostra il weekend già iniziato (ghostForNow).
  - Degrado gomme: sorgente "Prove libere" (di serie se l'ultimo weekend non ha ancora la gara nei dati) con FP1/FP2/FP3:
    `BtWk.practiceRace` trasforma la sessione in stint (numero di stint, mescola, giri delle gomme) e `raceDeg` la
    calcola senza confronto col gruppo (giri non allineati) e contando dal primo giro.
  - test/unit/f1data.test.js ora legge le attese da index.json (prima scritte a mano: si rompeva a ogni weekend).
  Prove: test/unit/weekend.test.js (Messico FP2), run76 (Degrado nel weekend del Messico), run70 ok.
- Figure dei piloti: `DriverFace` (SVG) al posto del casco negli avatar dei piloti (Headshot "disegno") e nella
  scheda del pilota: pelle, colore e taglio dei capelli, barba/baffi da `DRIVER_LOOKS` (tratti noti, da correggere lì
  se Edoardo vede qualcosa di sbagliato), tuta nel colore della scuderia; piloti non in tabella: 3 figure di riserva.
  run67 (figure di serie, Hamilton e Bottas, almeno 10 diverse).
- Verificato il 31/10 sera: `JOBS=2 bash test/all.sh` a 31968a3 → TUTTO VERDE (84 file).

## 31/10 pomeriggio
- Admin (admins/<email>): Premium e tutti i trofei gratis (`isAdminNow`; i trofei mancanti si segnano coi dati
  dell'account arrivati). Nelle prove a@b.it è admin: `__btSeed.noAdmin` lo rende utente normale. run78.
- Fanta: i nuovi utenti partono senza squadra (5 piloti e 2 scuderie da scegliere, squadBase null = la prima squadra
  non conta come cambi); chi aveva ancora la vecchia squadra di serie (FANTA_OLD_DEFAULT) la ritrova vuota, senza le
  voci della storia di quella squadra. Nelle carte dei piloti la figura (DriverFace). run78.
- Chat: la prova di togliere il profilo dai messaggi e dalle stanze è stata ANNULLATA su richiesta di Edoardo (2ac243c):
  la chat è com'era.
- Profili users/<email>, un campo per cosa (Edoardo: "ci sono molte volte l'utente premium"): via nick (= name),
  isPremium/premium/plan (il Premium sta in app2.premium.sub), notif (mai usati). Entrando il profilo si sistema da
  solo (account.js tidyProfile); un isPremium: true dato a mano passa in app2.premium.sub; i nuovi account nascono
  puliti. compat.profileFromStore: isPremium = isPremium vecchio o app2.premium.sub. test/unit/account.test.js.
  Nota: per dare il Premium a mano da Firebase ora si mette app2 → premium → sub = true.
  Con un abbonamento Stripe dell'app di prima (stripeSubscriptionId) isPremium e plan restano: li scrive il suo server.
- Prove: a@b.it non è più admin di serie (seed.admin per averlo); openAdmin() lo rende admin e l'app rilegge
  admins/<email> toccando il Profilo (Account.refreshAdmin, account nuovo così si ridisegna). Il tester ha una squadra
  Fanta sua (fake-firebase).

## 31/10 notte: temi delle feste e OpenF1 in tempo reale
- Temi delle feste (`src/logic/holidays.js`, date di Roma): Halloween 30/10-1/11 (#FF7A1A), Natale 1/12-26/12
  (#D7263D), Befana 5-6/1 (#F2A541), Monza dal giovedì al lunedì del GP del circuito it-1922 (#CE2B37).
  Cambiano colore dei tasti, caricamento (HolidayLoader), splash, segno nella testata, alcuni suoni (fx.setHoliday:
  es. a Halloween lo swipe fa "howl"). Card della festa in Home (HOLIDAY_STORY: la stagione raccontata coi dati veri).
  Interruttore "Temi delle feste" nel Profilo (users app2.holidays, sul telefono bt-holidays-on); movimento ridotto
  rispettato. Admin: scheda TEMI del Pannello → shared/bt-holidays {force, off} (forzare una festa o spegnerne una).
  Progetto grafico: docs/design/temi-feste.html.
- Halloween fatto tutto: zucche che compaiono ogni 2 cambi di scheda (al massimo 3 al giorno, bt-pumpkins), scherzo
  con la bandiera gialla, trofeo "Zucche" (events.pumpkins >= 3). Trofei nuovi anche avvento, calza, monza (segreto):
  19 in tutto.
- Da fare (task #21-#24): Natale = calendario dell'Avvento (logica pronta in `src/logic/advent.js`, manca la UI e la
  chiave "advent" tra i dati dell'utente), regalo del 25/12, cartolina da condividere; Befana = calza (finitura
  carbone); Monza = invasione di pista + trofeo "Ero a Monza" + VMAX solo con dati veri; holidayOpen per Natale e
  Befana (ora null). Poi prove e APK.
- OpenF1 in tempo reale: Edoardo ha il piano Sponsor (9,90 euro/mese, uso commerciale piccolo, 6 richieste/s e
  60/min; Bruno di OpenF1 chiede una sola connessione dal server e gradisce la citazione). `api/live.js` su Vercel
  (progetto bt-app-2): prende il token con OPENF1_USERNAME / OPENF1_PASSWORD (SOLO nelle variabili di Vercel, mai
  nel codice né in chat), lo tiene per l'ora di validità, cache 10 s in memoria e s-maxage 10 sul CDN, solo gli
  endpoint dell'elenco ALLOWED; `?check=1` dice se le credenziali vanno ({"ok":true} il 31/10).
  App: durante una sessione l'API gratis è bloccata → `OF1.loadSession(key, {live: true})` passa da api/live, ogni
  15 s; "Aggiorna" forza subito (tick(true)); `ongoing` = sessione non ancora finita → niente bandiera a scacchi.
  Provato il 31/10 con le FP3 del Messico: 22 auto, posizioni, stint e meteo (giri ancora vuoti in quel momento).
  Crediti in "Informazioni": OpenF1, Jolpica F1, TracingInsights, MET Norway.
  Attenzione: l'abbonamento OpenF1 finisce il 18/11 se Edoardo non preme "Non annullare l'abbonamento"; il piano
  Hobby di Vercel potrebbe non essere per uso commerciale (Pro o Cloudflare se serve).
  Prove: test/unit/live-api.test.js, test/unit/openf1.test.js (diretta).
- Prove: test/unit/holidays.test.js, advent.test.js, trophies (19), appdata (26 chiavi); e2e run79-feste (6).
  a@b.it nelle prove non è admin: `seed: { admin: true }` dove serve dall'avvio (revisione-b C1, run34 DEMO, run72).
  La prova DEMO di "Voce del paddock" ora controlla che il voto resti sul telefono (l'admin ha già tutti i trofei).
- Verificato il 31/10 notte: JOBS=2 bash test/all.sh a 3aa5db3 → 87 file su 89 verdi; run68 (totale dei trofei scritto a mano) ora prende il numero da logic/trophies ed è verde; run33 "caricamento lento" è rossa solo con 2 prove alla volta (da sola 22/22: questione di tempi). APK di prova da 3aa5db3: GitHub run 41232720813 riuscito.

## 31/10 tarda sera: rivedere tutte le sessioni del weekend, mini Pit Board
- Edoardo: "quando voglio rivedere le prove libere o le qualifiche non fa vedere niente". Causa: l'app mostrava solo
  l'ultima sessione di OpenF1, e le PL3 del Messico (finite da 2 ore) su OpenF1 avevano la classifica ma 0 giri e una
  sola posizione a testa: sessione vuota, tutti "–". Ora:
  - Tasti delle sessioni del weekend già cominciate (PL1, PL2, PL3, Q SPRINT, SPRINT, QUALIFICHE, GARA) sopra la diretta
    della Race (SessionPicker, data-session-pick); di serie l'ultima; quando comincia una sessione nuova si torna lì.
    `OF1.weekendSessions(meeting_key, {before})` (1 richiesta quando cambia l'ultima sessione), `replayTarget`,
    `sessionShort` in src/services/openf1.js. Sessioni finite già caricate in memoria (al massimo 4): tornandoci niente
    richieste (OpenF1 gratis: 30 al minuto, ~11 a sessione).
  - Prove e qualifiche senza giri ma con la classifica: `buildReplay` prende posizione e miglior giro da session_result
    (duration; in qualifica il più veloce di Q1/Q2/Q3), con la scritta "I tempi giro per giro non sono ancora su OpenF1".
  - Sessione senza giri né classifica: "Dati non ancora disponibili" (prima una sessione vuota), si riprova ogni 5 minuti,
    i tasti restano per scegliere le altre.
  - Una sessione passata presa da api/live (OpenF1 gratis bloccato da quella in corso) non si ricarica ogni 15 s
    (liveMode solo per l'ultima): niente spreco del limite di 60 richieste al minuto.
  - Prove: test/unit/openf1.test.js (weekendSessions, replayTarget, sessionShort, prove senza giri), test/e2e/run80-sessioni.js.
- Mini Pit Board (Edoardo: "il tuo pilota, tempo sul giro, posizione… che ti segue per tutta l'app in piccolo e che si
  possa togliere"): `MiniPitBoard` sopra la barra in basso (e in fondo alle altre pagine) durante una sessione in corso
  o rivista mentre scorre: sigla col colore della scuderia, posizione, tempo sul giro (l'ultimo in gara, il migliore nelle
  altre), distacco, giro/tempo. Non nella Race (ha la Pit Board grande), non nella chat aperta né nel Pannello Admin.
  Toccandola si va alla Race; la X la chiude per quella sessione (torna con la sessione dopo); interruttore "Pit Board in
  tutta l'app" nel Profilo (sul telefono: bt-minipit-on). Prove: test/e2e/run81-minipit.js.
- Verificato il 31/10 tarda sera: JOBS=2 bash test/all.sh a 7f9f129 → TUTTO VERDE (91 file).

## 1/11 notte: diretta che non arrivava durante le qualifiche del Messico, Ghost Lap solo qualifiche
- Edoardo, durante le qualifiche: solo un messaggio tipo "riprova / connessione", caricato solo dopo la fine. Causa:
  in diretta OpenF1 gratis è bloccato per TUTTO, anche `sessions?session_key=latest`; l'app chiedeva l'ultima sessione
  solo lì, quindi non arrivava mai ad api/live (provato prima solo con uno script che conosceva già la session_key).
  Ora: se OpenF1 gratis non risponde (bloccato, irraggiungibile, occupato) ultima sessione, sessioni del weekend e dati
  arrivano da api/live (`OF1.latestSession({live: true})`); se anche api/live non risponde resta "SESSIONE IN CORSO".
  Ricarica ogni 15 s solo con la sessione in corso (ongoing). Prova: test/e2e/run82-diretta.js (OpenF1 gratis bloccato
  per tutto, api/live finta; e api/live giù).
- api/live: cache 15 s (era 10): l'app chiede ~12 indirizzi ogni 15 s, con 10 s OpenF1 poteva riceverne fino a 72 al
  minuto (limite del piano 60). test/unit/live-api.test.js.
- Ghost Lap: solo qualifiche (Edoardo). Tolto il Ghost Lap dalle prove libere di 2009f67 (tools/make_live_data.py,
  ghostSessLabel, ghostForNow dall'inizio del weekend); la card del Garage resta sul GP delle ultime qualifiche già corse
  (ghostForNow). Dati rigenerati da TracingInsights 2b8da62: Ghost Lap Messico Q + Austin Q. Il Degrado gomme dalle
  prove libere resta (run76 ora legge le sessioni attese da weekend.json).
- Verificato il 1/11 notte: JOBS=2 bash test/all.sh a 54396d4 → TUTTO VERDE (92 file). APK di prova da 54396d4 (GitHub, 00:30).

## 1/11 mattina: Pit Swipe, easter egg, stile Duolingo (niente leghe a livelli: Edoardo "non fare le robe della F3-2")
- Pit Swipe (design docs/design/pit-swipe.html; logica src/logic/pitswipe.js, test/unit/pitswipe.test.js): riquadro in
  Home AL POSTO di quello di Instagram (Instagram resta nel Profilo), vista "pitswipe". Mazzo del giorno (chiave: giorno
  dalle 8:00 di Roma + sessioni del weekend finite): 6 notizie (gusti o per data), 2 opinioni accese non votate, 1 vero o
  falso (makeFacts: titoli e città di nascita dei piloti, lunghezza/curve/giri/primo GP/record dei circuiti), 1 carta del
  pilota del cuore (ultima gara e mondiale veri). Gesti: destra BOX BOX (salva), sinistra STAY OUT, su RADIO (in chat,
  solo notizie), GIRO VELOCE (1 per giro, vota "f"), BANDIERA ROSSA (indietro). Tutto nei dati dell'account app2.swipe:
  { w gusti, mode, deck { key, cards [{k,id}], i, acts, hist, seen, fast, done, ok }, tot { decks, box, votes, tfOk, radio,
  fast, pit, pred, missions }, week { key, c }, streak { n, last, pits, decks }, tf { run, best }, eggs [], onb }.
- Voti veri: fanta/pitswipe-voti (__arr con arrayUnion, firebase.docAppend; src/services/swipevotes.js); conta l'ultimo
  voto per account; percentuale solo da 20 voti ("Sei tra i primi a votare"). Opinioni: shared/bt-takes, scheda OPINIONI
  del Pannello Admin (KINDS.takes in appdata.js).
- Serie per GP (roundOf: dal martedì dopo un GP al lunedì dopo il successivo), pit stop salva-serie ogni 5 giri (max 2);
  missioni della settimana (3 su 8, settimana ISO di Roma; anche Pit Stop e pronostici le fanno avanzare); livello del
  tifoso (Kart, Rookie, Pilota titolare, Caposquadra, Leggenda del paddock, Campione del mondo) da giri, risposte, voti,
  box, missioni e trofei: in Home, a fine giro e nel Profilo (FanLevelCard).
- Easter egg (swipe.eggs; toast "Easter egg trovato: X (k/6)"): Donuts (carta girata in tondo), Limiti della pista (carta
  lanciata troppo veloce; 3 volte = 5 s di penalità), Pioggia vera (meteo vero MET Norway del circuito nel weekend,
  rainingNow), Launch control (logo premuto 3 s; prima "Anti-stallo"), Radio in chat ("box box"), Il muretto risponde
  (5 tocchi sulla mini Pit Board: PUSH PUSH o BOX se il pilota è ai box). Trofei nuovi: boxbox (100), opinionista (50),
  giroperfetto (10 di fila), ingegnere (segreto, tutti e sei): 23 trofei.
- Stile Duolingo: primi passi in Home (pilota del cuore, squadra Fanta, primo giro; "Nascondi" = swipe.onb "off");
  Bentornato dopo 7 giorni (bt-last-seen sul telefono); promemoria sul telefono con @capacitor/local-notifications
  (src/services/reminders.js: giro di domani alle 8:30, qualifiche/sprint/gara un'ora prima, serie in pericolo la domenica
  alle 18; mai 22-8; permesso chiesto solo dopo il primo giro; interruttore "Promemoria sul telefono" = notifPrefs.reminders;
  scripts/prepare_android.py aggiunge POST_NOTIFICATIONS); "Stessa strategia" a fine giro con l'amico della lega (almeno 3
  opinioni in comune, 60% uguali) e sfida 1 contro 1 al Pit Stop col proprio miglior tempo (src/services/duels.js,
  fanta/pitswipe-sfide: un tentativo, conta il primo; scade in 7 giorni; riquadro "Sfide al Pit Stop" in Home).
- Non fatto: leghe a livelli (Edoardo no); notifiche mandate dal server (servono Firebase Cloud Messaging e il file
  google-services.json dalla console di Firebase: lo deve scaricare Edoardo).
- Prove: test/unit/pitswipe.test.js, test/unit/swipe-services.test.js, trophies (23), appdata (27 chiavi);
  e2e run83-pitswipe, run84-easter, run85-duolingo.
- Verificato 1/11: suite completa, 4 file rotti dal riquadro Instagram spostato e dal numero dei trofei (run20, run34-admin, run72, run73) sistemati e rilanciati verdi.

## 1/11 pomeriggio: pubblicità vere, funzioni Pro col video, notizie Premium, suoni nuovi, Google Play e Stripe
- Suoni: i 5 file di Edoardo (Pixabay, licenza libera) in public/sounds (tap, click, nav, swipe, radio: silenzio tolto,
  mono, volume pareggiato con ffmpeg); src/services/fx.js li carica al primo tocco (Web Audio, buffer) e ogni nome dell'app
  (tick, clack, shift, swoosh, radio, done, abort, light, go, gun, drs, flag, rev, howl, bell) usa un file con velocità e
  volume (SOUND_MAP). Niente più sintetizzatori. Le carte di Pit Swipe suonano swoosh.
- Pubblicità vere: tolto BT_ADMOB_TEST da .github/workflows/apk-prova.yml e da codemagic.yaml (APK di prova e Play Store);
  ads.js accetta test come funzione: agli admin unità di prova (adsTestForAdmin), ma gli admin sono Premium e di fatto non
  vedono annunci. Rischio: chi tocca apposta gli annunci veri mette a rischio l'account AdMob.
- Funzioni Pro (Edoardo): Second Screen, telemetria, tempi sul giro, radio e gomme della diretta. Senza Premium: foglio
  "Funzione Pro" (ProGateSheet, data-pro-gate) o scheda bloccata (ProLockCard, data-pro-lock) con GUARDA UN VIDEO
  (data-pro-ad, solo nell'APK) e PASSA A PREMIUM. Un video le sblocca TUTTE finché non chiudi l'app (adPro, come prima);
  se Google non ha annunci ("unavailable", per esempio finché AdMob non approva l'app) si sblocca lo stesso.
  isPaid = Premium vero (account.paidPremium dal server, app2.premium.sub, prova, admin): toglie banner e interstitial e
  apre le notizie Premium; isPremium = isPaid || adPro (funzioni Pro). Il video NON toglie più i banner.
- Notizie Premium: un video per notizia (data-article-ad), resta sbloccata sul telefono (bt-ad-news, ultime 200). Admin:
  interruttore SOLO PREMIUM (data-news-premium) per qualsiasi categoria.
- Pagamenti veri (PAYMENTS_ENABLED = true, src/services/billing.js): nell'APK SOLO Google Play (regole del Play Store:
  niente Stripe, link o schede del browser verso pagamenti esterni), plugin @capgo/native-purchases (NativePurchases).
  Prodotti da creare nella Play Console (nomi fissi): abbonamento premium_stagione con piano base stagione (annuale,
  6 euro); prodotto singolo caffe (si consuma, si può offrire di nuovo). Pagato con Google Play: app2.premium = { sub: true,
  src: "play", at } (vale anche sul sito); all'apertura dell'APK, se Google Play non vede più l'abbonamento, sub torna false
  (solo per src "play"). Il prezzo vero di Google Play compare nel foglio Premium e accanto a "Offrici un caffè".
- Sul sito Stripe: api/stripe-checkout.js (pagina di pagamento; torna a ?pagamento=ok&cosa=premium|coffee o
  ?pagamento=annullato, avviso dopo l'accesso) e api/stripe-webhook.js (firma controllata; scrive in users/<email> solo
  isPremium, plan, premiumSource, premiumUntil, stripeSubscriptionId, stripeCustomerId; mai account nuovi); api/_lib/pay.js
  senza librerie (fetch e crypto). Variabili da mettere su Vercel (le scrive Edoardo): STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_PREMIUM, STRIPE_PRICE_COFFEE, FIREBASE_SERVICE_ACCOUNT. Webhook in Stripe:
  https://bt-app-2.vercel.app/api/stripe-webhook con checkout.session.completed, customer.subscription.updated/deleted.
- Da sapere: Vercel gratis (Hobby) è solo per uso non commerciale: coi pagamenti serve Vercel Pro o spostare le due
  funzioni altrove. Il Premium di Google Play per ora lo decide il telefono (nessun controllo dal server con l'API di Google
  Play) e le regole di Firestore lasciano scrivere all'utente il suo documento: chi sa programmare potrebbe darsi il
  Premium. Prossimo passo: controllo dal server e regole che proteggono i campi del Premium.
- Prove: test/unit/billing.test.js, test/unit/payments-api.test.js, fx (12), ads (10), compat (paidPremium);
  e2e run86-pro-pagamenti (7); aggiornate run14, run40 (seed pro), run69, run76; seed.pro nel Firebase finto.

## 1/11 sera, dopo: pagamenti di nuovo accesi
- Edoardo: "no, perché li hai tolti, ci sono tante altre possibilità, fai tornare tutto come prima". Annullato il commit
  9126781 (pagamenti spenti): tornano Google Play Billing nell'app (@capgo/native-purchases), Stripe sul sito, i prezzi e
  "Abbonati" nel foglio Premium, la §4 dei Termini coi pagamenti. Vale la sezione "1/11 pomeriggio".

## 1/11 notte: gara in diretta (piano nel progetto: claude/piano-gara-live.md) e sconti delle feste
- Edoardo: "fai il più possibile anche se lascia il codice a metà" (token settimanali all'85%).
- Telemetria del giro in diretta: openf1.carData(…, { live }) passa da api/live (l'API gratuita in gara è bloccata);
  buildReplay riceve live.
- Mappa fluida in diretta: con la sessione in corso (of1Live.ongoing) si guarda LIVE_LAG_S = 20 s dietro gli ultimi
  dati e il tempo scorre da solo nell'intervallo da 250 ms (prima restava fermo 15 s e poi saltava). Non ancora fatto:
  coordinate vere (location di OpenF1) nella mappa.
- Ritiri in diretta (openf1.js): un'auto che non chiude il giro da più di 3 giri tipici, non ai box e non con la rossa,
  è ritirata in quel giro (RIT in classifica).
- Bandiera rossa: pagina Race rossa (data-red-screen, RED_SCREEN_BG) con la scritta "BANDIERA ROSSA · SESSIONE
  SOSPESA" e, nella Classifica di gara, la nuova griglia vista dall'alto (RedFlagGrid, data-red-grid: auto due a due
  sfalsate, posizioni guadagnate o perse rispetto a c.grid).
- Team radio (RadioPlay): tasto grande Ascolta/Pausa, un audio alla volta, le 3 più recenti caricate in anticipo;
  interruttore "Ascolta i team radio" (bt-radio-auto) fa partire da sole quelle nuove. Solo in RadioList (pagina Race).
- Garage "In arrivo": Telecronaca AI.
- Feste: Black Friday (src/logic/holidays.js: dal venerdì dopo il quarto giovedì di novembre al lunedì; oro, suono
  "gun"); sconti sale: Black Friday 50, Natale 30, Befana 20, Monza 25 (saleOf). Lo sconto si vede nel foglio Premium
  (data-sale) solo col prezzo vero dell'offerta di Google Play con lo stesso nome (blackfriday, natale, befana, monza:
  da creare nella Play Console) e l'acquisto usa quell'offerta; sul sito api/stripe-checkout mette il coupon
  STRIPE_COUPON_<NOME> se c'è su Vercel.
- Chat: le stanze diverse da Generale e FantaF1 Talk mostrano solo i messaggi dopo la fine dell'ultimo GP (chatSince,
  partenza della gara + 4 ore): i vecchi non si cancellano. Da fare: anche anteprima e non letti della lista delle chat.
- Da fare (piano): mappa con location vera, B&T Highlights (pit più
  veloce, rientro dopo il pit), telecronaca scritta, avvisi ogni 20 giri / SC / rossa / penalità, notifiche push.
- Prove: holidays (Black Friday e sconti), billing (offerta della festa), payments-api (coupon).
- 1/11 23:00 (Edoardo durante il GP del Messico): giri totali dal circuito (CIRCUIT_INFO.laps, buildReplay laps: in
  Messico 71, non i giri fatti); bandiera rossa con "RIPARTENZA TRA m:ss" dal messaggio della direzione gara
  (resumeAt: "... RESUME AT 15:05", ora del circuito); interruttore "Ascolta i team radio" anche prima delle radio;
  scheda Gomme: tasto "N PIT" per pilota, toccando gli stint veri (sim.stints: mescola, giri, usata). Non provati con
  la suite (Edoardo ha fermato le prove). Da capire: punti sulla mappa spariti con la rossa (le auto sono in pit lane) e
  telemetria del giro che ancora non arriva in diretta.
- 1/11 23:20: punti dei piloti spariti dalla mappa in diretta (Edoardo) → tolto il ritardo di 20 s (LIVE_LAG_S = 0, come
  prima delle 22:44); la mappa fluida va fatta con location di OpenF1. Pagina Race: trascina in giù per aggiornare
  (usePullRefresh con onOf1Refresh, data-race-pull).
- 1/11 23:40: grafico del degrado delle gomme (TyreDegChart, data-deg-chart) aprendo "N PIT" nella scheda Gomme: tempi
  veri per stint (senza giri di uscita, bandiere, neutralizzazioni e oltre il 107% della mediana), retta e s/giro.
  Verificato con la gara vera di Baku a metà gara: grafico visibile; 20 punti distinti sulla mappa.
- 1/11 23:50, punti dei piloti (causa trovata): in diretta OpenF1 scrive il giro solo quando è chiuso, così dopo l'ultimo
  giro chiuso tutte le auto finivano sulla linea del traguardo, una sopra l'altra. openf1.js carAt: giro in corso
  stimato dalla fine dell'ultimo (ghost, giro tipico, max 2 giri; mai ai box, ritirata o a gara finita); in diretta il
  tempo scorre da solo fino a 90 s oltre gli ultimi dati (LIVE_AHEAD_S) e coi dati nuovi si riparte da dove si era
  (lastOf1Sim). Prova: test/unit/openf1.test.js "diretta senza il giro in corso".

## 2/11 mattina: progetto grafico "Campione del mondo" (esempio Kimi Antonelli)
- docs/design/campione-del-mondo.html e .png: 1) match point (vantaggio contro punti in palio, cosa serve), 2) schermata
  del titolo a tutto schermo una volta sola, 3) storia Instagram 9:16, 4) dopo: trofeo segreto "Ci credevo", tema della
  squadra 48 ore, bonus FantaF1 del pronostico. Numeri d'esempio. Non ancora nel codice.
- Animazione del titolo (docs/design/campione-animazione.html e .mp4, ~7 s, solo transform e opacity): ultimo giro →
  bandiera a scacchi → lampo turchese e "KIMI È CAMPIONE!" sulla pagina Race → "1" d'oro → casco → nome e titolo →
  numeri della stagione e coriandoli → tasti. Con "Rimuovi animazioni" solo l'ultima schermata.
- Il campione nelle pagine (docs/design/campione-pagine.html e .png), per 48 ore: Home (riquadro col "1" d'oro che
  rivede l'animazione, notizie e mazzo Pit Swipe del titolo), Race (riga d'oro "CAMPIONE" nel Mondiale fino alla nuova
  stagione, grafico della corsa al titolo), Fanta (bonus del pronostico, lega, punti doppi al campione nel GP del
  titolo), Chat (messaggio dell'app con reazioni), Notifiche e Profilo (avviso, trofeo, distintivo). Non ancora nel codice.
- Campione del mondo nel codice (versione ridotta, token quasi finiti): champOf (vantaggio > punti ancora in palio,
  25 a GP + 8 a Sprint, solo classifica vera) → ChampionTakeover a schermo intero una volta per telefono
  (bt-champ-<anno>-<pilota>), animazioni in App.css (solo transform/opacity, reduced-motion), riga d'oro
  "CAMPIONE DEL MONDO" sopra al podio del Mondiale + etichetta nella lista. Test: test/e2e/run87-campione.js.
  Da fare: match point, storia da condividere, trofeo "Ci credevo", bonus FantaF1, messaggio in chat, tema 48 ore, Home.

## 3/11: via immagini e Pit Swipe (versione ridotta, token al 2%)
- Niente immagini di piloti, scuderie e loghi: useCommonsPhoto restituisce sempre null, Headshot solo disegno,
  podio/scheda/pagina pilota senza foto, scheda FOTO tolta dall'admin (AdminPhotosTab resta nel codice, spento).
- Pit Swipe tolto dalla Home (PitSwipeCard non più mostrata; il codice resta).
- Highlights: se manca la copertina, usa quella del video YouTube (ytThumb, i.ytimg.com/vi/<id>/hqdefault.jpg).
- Passaggio tra schede più rapido (.24s, ease) con will-change.
- Prove su foto/caschi/Pit Swipe dalla Home ora possono fallire: aggiornarle (non cancellarle).
- Da fare: archivio storico GP modificabile dall'admin (aggiungi/modifica/togli), magari dati FastF1 da script.

## 4/11: micro-animazioni dal video di Edoardo (token all'1%)
- Fatto: "Bookmark Save" nell'articolo (segnalibro che si allunga quando salvi: .bm-pop in App.css, data-bm-pop).
- Da fare dallo stesso video (catalogo di 12 UI): Skeleton Pulse nei caricamenti, Segmented a molla (Mensile/Stagione
  nel Premium con "-20%"), Flip Knob negli interruttori, 3D Push Button, Shine Sweep su "Passa a Premium", Review Bars
  e Score Wheel nei sondaggi/voti, Flip Down per gli avvisi di aggiornamento, Warning Pulse per bandiera rossa,
  Card Declined per pagamento rifiutato. Blur-up scartato (filter: regola solo transform/opacity).
- 4/11 pomeriggio, fatte le altre dal video (solo transform/opacity, ferme con reduced-motion):
  Score Wheel (RollNumber, cifre a tamburo: punti nella schermata del campione), Review Bars (barre del sondaggio che
  crescono una dopo l'altra, data-poll-bar), Flip Knob (faccia del pomello di Toggle che gira, il pomello resta uguale),
  Segmented a molla (Mondiale Piloti/Costruttori, data-champ-seg), Shine Sweep (cta-shine sui tasti Premium),
  Warning Pulse (WarnPulse nel banner della bandiera rossa), Skeleton Pulse (dati della sessione in caricamento),
  3D Push Button (PushToggle per "Ascolta i team radio"), Card Declined (PayFailCard se il pagamento non va),
  Flip Down (toast che scende ruotando dal bordo alto). Blur-up scartato (filter).
  Verificato: check/sem, run61, run87, run15, run62, run14, run69, run40, run86 verdi.

## 7/11: micro-animazioni rifatte nei posti giusti + data di nascita
- Edoardo: "la carta parte quando scrollo nella Home". Nel browser di prova scorrendo la Home non compare nulla
  (sonda /tmp/bt/probe_home_0711.js); resi più stretti i due candidati: la carta del pagamento rifiutato (PayFailCard)
  ora parte solo con reason "failed" (non con Google Play assente, prodotto non configurato o annullato) e le barre
  del sondaggio crescono solo subito dopo il voto (prima a ogni apertura della scheda). Se lo rivede: chiedere uno screenshot.
- RollNumber rifatto: il testo resta il numero vero, le cifre salgono dal basso (.roll-in) e girano solo quelle cambiate.
  Usato in: schermata del campione, conto alla rovescia "Chiusura squadra" del FantaF1, punti totali FantaF1,
  percentuali del sondaggio dopo il voto.
- WarnPulse anche in FlagBanner per safety car, virtual safety car e bandiera rossa (colori della bandiera).
- Skeleton (componente) nei dati della sessione e nella telemetria in caricamento.
- Luccichio (cta-shine) su tutti gli inviti "Passa a Premium" (non sul tasto piccolo dell'intestazione).
- Data di nascita in registrazione: BirthDateField (GG/MM/AAAA con le barre automatiche, oppure calendario sotto al campo
  con rotella dell'anno a scorrimento, frecce e mesi). Salva about.birth (anno) + about.birthDate "AAAA-MM-GG";
  account.js controlla l'età esatta con la data (tooYoung), compat.js passa birthDate al profilo. Il profilo mostra la
  data; se si cambia l'anno col manettino del profilo la data intera diventa null.
- Prove: run88-nascita (nuova), run31 aggiornata (la data si scrive), unit account/compat con casi nuovi.
  Verificato: check/sem, unit account e compat, run31, run88, run87, run14, run69, run40, run86, run16, run15 verdi.

## 7/11 pomeriggio: notifiche, notizie, ELO, swipe come WhatsApp, Premium e trofei, Pit Swipe dall'admin
- Notifiche (video del 4/11): "Flip Down" sugli avvisi in alto (.live-notice: giro veloce, ritiro, trofeo; in Diretta il
  posto usa translate, il transform è dell'animazione) e "Gooey Drop" (DropNotice) per una notifica nuova arrivata dopo
  l'apertura dell'app (data > appOpenedAt): goccia → pillola in alto, tocco = Notifiche, sparisce in 5,2 s.
- Notizie (Home), rifatte su richiesta di Edoardo (prompt corretto + video di riferimento): elenco verticale con le
  schede orizzontali di sempre (niente griglia, niente pizzico: tolti), "ULTIM'ORA" sulla notizia in evidenza se ha meno
  di 3 ore, dietro al feed una luce del colore della notizia che stai guardando (colore del primo hashtag, due strati
  .news-amb che si danno il cambio con l'opacità, data-news-ambient), schede che entrano salendo mentre arrivano dal basso
  (IntersectionObserver → .news-in, con translate/scale così il transform resta dello swipe della riga), articolo che
  entra salendo (.article-in).
- FantaF1: ELO come negli scacchi (src/logic/elo.js, regola nel commento e nell'app con "Come si calcola"): parte da 1200,
  ogni GP confronti a coppie coi membri delle mie leghe, K 40/24/16, fasce Esordiente → Leggenda. FantaEloCard nel Fanta,
  "ELO n" nella classifica della lega. Solo punti veri dei GP (Jolpica), niente bonus dei pronostici.
- Swipe tra le schede come WhatsApp: la pagina segue il dito 1:1, accanto la scheda vera (data-tab-neighbor, montata
  quando si capisce la direzione, stessa key: lasciato il dito diventa la scheda attiva senza rimontarla), pillola che
  scorre insieme, fine corsa con la velocità del dito; elastico ai bordi. Tocco sulla barra: entrata e uscita con lo
  stesso passo (.28s). Via le icone ai lati (TabPeek resta nel codice, non usata). tabBodyFor(tab) dà il corpo di una scheda.
- Funzioni Pro coi trofei (src/logic/trophypro.js): tempi sul giro 3 trofei + "Pit crew", gomme 5 + "Griglia completa",
  radio 8 + "Radio aperta", telemetria 11 + "Oracolo", Second Screen 14 + "Pit stop perfetto". proGate e RaceScreen
  (proUnlocked) le aprono; il lucchetto dice cosa manca (proHint); nel Profilo "FUNZIONI PRO COI TROFEI".
- Premium rifatto (regole di Edoardo): titolo sul risultato, griglia della stagione (SeasonGrid), 3 icone con 2 parole,
  Stagione già scelta con "RISPARMI x%" e prezzo al mese, Mensile come alternativa (MONTH_PRICE 0,99 €), cosa succede
  dopo la prova, un solo colore. Mensile vero: piano base "mese" dell'abbonamento premium_stagione nella Play Console
  (se manca, nell'APK il Mensile non si vede) e STRIPE_PRICE_PREMIUM_MONTH su Vercel per il sito (se manca: "config").
- Pit Swipe spento di serie: interruttore in Admin → FUNZIONI (shared/bt-flags { pitSwipe }); spento non c'è la scheda
  in Home, né il passo dei primi passi, né il giro nel "Bentornato". Prove di Pit Swipe lo accendono nel seed.
- Prove: run88-nascita (Pit Swipe admin, goccia, notizie, ELO/trofei/Premium), run71 aggiornata allo swipe nuovo, run60
  (manettino provato in "Su di te", la registrazione ha la data),
  run20/83/84/85 col Pit Swipe acceso, run86 col titolo nuovo, unit elo, trophypro, billing (Mensile), payments-api.
- Verificato il 7/11: check/sem, unit elo, trophypro, billing, payments-api, appdata; run71 (10/10), run88 (notizie e
  le altre), run20/83/84/85 col Pit Swipe acceso. Il giro completo (all.sh) è stato fermato da Edoardo a 77 file su 104:
  fino lì falliva solo run60 (aggiornata dopo, non rigirata). Da rifare: JOBS=2 bash test/all.sh.
- 7/11 tarda mattinata (prompt "vertical snap" di Edoardo, come funzione dell'app): la Home scorre a scatti
  (scroll-snap-type y mandatory su [data-home]); punti di arresto: testa con ricerca e filtri (start), notizia in evidenza
  e ogni notizia (center), coda dei contenuti Premium (start). La scheda al centro è a fuoco, quelle sopra e sotto si
  vedono più piccole e spente ai bordi (paintFocus: scale e opacity sulla riga, il transform resta dello swipe). Luce del
  colore della notizia al centro. Schede orizzontali di sempre, barra in basso ferma. Prove: run88 (notizie), run77.
- 7/11 fine mattinata, prove finite: il giro completo è stato completato a pezzi (77 file prima, 26 dopo) e poi le
  prove delle notizie rifatte dopo la Home a scatti. Aggiornate 5 prove rimaste indietro: run66 (swipe nuovo), run67
  (le foto di piloti/scuderie/loghi sono tolte dal 3/11: ora controlla che non tornino e che l'admin non abbia FOTO),
  run69 (Premium con 3 icone), run70 (fra i giochi in arrivo la telecronaca AI, ora col suo disegno in GARAGE_GLYPHS),
  run76 (usa l'ultimo weekend con prove libere nel file che si aggiorna da solo). Verdi: run60, 66, 67, 69, 70, 76,
  run10, 14, 17, 20, 33, 34, 55, 56, 57, 58, 88.

## 8/11 (dal 7/11 sera): correzioni dopo la prova di Edoardo sull'APK
- Swipe: la scheda accanto si vede già dal punto dove l'avevi lasciata (useLayoutEffect su nb + scrollMem e scrollSig,
  ora a livello di file), così arrivandoci non salta; niente suono passando da una scheda all'altra (resta la vibrazione).
- Home: niente JavaScript a ogni movimento (via paintFocus, via l'entrata delle schede). Fuoco sulla notizia al centro
  fatto dal browser (CSS animation-timeline: view(), .news-focus e [data-news-row] dentro [data-home]; dove non c'è,
  niente effetto): al centro misura piena, sopra e sotto 0,88 e spente. Scatto "proximity" (aiuta, non frena chi scorre
  veloce) e overflowX hidden (l'ingrandimento faceva scorrere la Home di lato e bloccava lo swipe). Luce del colore con
  IntersectionObserver sulla riga a metà schermo.
- Profilo: via "Livello del tifoso" dal mio profilo; il livello (nome e punti) va nel profilo pubblico (profiles.js lv,
  xp) e si vede nel profilo veloce della chat (data-chat-profile-level). Via "Funzioni Pro coi trofei".
- Premium coi trofei, regola nuova di Edoardo: solo chi vince tutti i trofei ha il Premium (trophypro.js allDone; senza
  Pit Swipe acceso i suoi due trofei non contano). È in isPaid, come il Premium pagato. Il lucchetto dice quanti mancano.
- Profilo: Colori dell'app, Suoni, Vibrazioni, Temi delle feste, Pit Board e Promemoria dentro una sola voce che si apre,
  "Personalizza l'app" (data-settings-group). helpers.js la apre da solo se una prova cerca una di quelle voci.
- Registrazione: via la casella "Ho almeno 14 anni": serve la data di nascita e l'età si calcola da lì (account.js
  need-birth; adult true resta valido per le app vecchie senza data).
- Prove: unit account, profiles, trophypro; run10, 16, 31, 32, 33, 50, 51, 60, 66, 71, 77, 79, 81, 85, 86, 88 verdi.
- 8/11 pomeriggio (screenshot di Edoardo: Home tutta spenta; "se vado al fondo di una pagina porta al fondo anche le altre"):
  - Scroll delle schede: la memoria dello scroll prendeva la prima pagina non in uscita, che durante lo swipe poteva
    essere la scheda accanto, e subito dopo il cambio la nuova scheda con la chiave della vecchia (la portava in fondo).
    Ora scope() prende solo [data-tab-page="<scheda>"] senza data-tab-leave e data-tab-neighbor. Prova in run88.
  - Fuoco della Home: sul telefono animation-timeline: view() lasciava tutte le notizie spente. Ora è una classe:
    l'IntersectionObserver mette news-center alla notizia che passa per il centro e focus-on su [data-home]; CSS con
    transizione (scale .93 / opacity .5 le altre). Mai tutto spento: senza focus-on niente effetto.
  - Verificato: screenshot della Home (in cima e con una notizia al centro), run88, run77, run71, run66 verdi.

## 8/11 sera: nuovo accesso (design "Accesso e Registrazione") e orbita per la rete lenta
- Disegni di Claude Design mandati da Edoardo: tools/disegni2jsx.py li converte in src/benvenuto/disegni.jsx e
  disegni.css (generati: per cambiarli si rigenera, non si toccano a mano). Componenti in src/benvenuto/Benvenuto.jsx.
- Prima dell'accesso (App, entryView): "slides" = 6 schede (barre come le storie, Salta, Avanti, swipe) e poi
  l'Entrata ("Il paddock è aperto": Entra come ospite, Crea il tuo account, Ho già un account); "door" = l'Entrata;
  "form" = LoginScreen. local bt-entry lo ricorda: "door" dopo le schede, "form" dopo un accesso (anche con la sessione
  salvata). LoginScreen rifatta col design (Manrope, fondo #0B0B0C, tasto bianco), stessi campi e stesse funzioni;
  initialMode "register", onDoor = freccia e tasto indietro verso l'Entrata. "ENTRA SENZA ACCOUNT" ora "ENTRA COME OSPITE".
- Ospite dall'Entrata: GuestTour, 5 passi sulle parti vere (notizie, RACE, FANTA, GARAGE, Profilo) misurate con
  getBoundingClientRect; una volta per telefono (local bt-guest-tour). Il testo del design parlava di tab Live e Chat che
  l'app non ha: adattato alle schede vere (la chat dei tifosi è in RACE).
- Rete lenta: OrbitLoader (icone F1 in orbita) con SlowSwap dopo SLOW_LOAD_MS (2,5 s) al posto dei LED nel
  caricamento d'avvio e nell'attesa di Authentication, dello scheletro nella scheda della sessione (RACE) e nella
  telemetria. Le feste restano col loro caricamento.
- Font: src/fonts/Manrope-var-latin.woff2 (OFL, src/fonts/OFL-Manrope.txt), citato nelle info dell'app.
- Prove: helpers.open di serie mette bt-entry "form" (chi non è entrato vede Accedi come prima); opzione welcome:true
  per il telefono nuovo. Le prove vecchie con il loro newContext hanno la stessa riga. run89-accesso nuova (8 prove).

## 7/11 sera: bandiera rossa in qualifica e post ufficiali di Instagram e X
- Bug (Edoardo, qualifiche di Interlagos in diretta: "con la bandiera rossa si ferma come fossero finite"). Causa nei
  dati veri (test/fixtures/openf1-interlagos-q1-redflag.json): RED FLAG al minuto 2, poi TRACK CLEAR. TRACK CLEAR
  toglieva la rossa; poi i dati fermi davano finished (at >= duration) e lo sfondo a scacchi, e closeSession poteva dare
  i punti FantaF1 delle qualifiche a metà. Ora (src/services/openf1.js): la rossa la tolgono solo il verde, le scacchi o
  SESSION RESUMED/STARTED (SESSION ABORTED = rossa); in qualifica e Sprint Qualifying conta solo la bandiera a scacchi
  di Q3 (qualifying_phase); in diretta senza scacchi finali non è finita; sim.ended dice se ci sono. In App la diretta
  resta "ongoing" fino a OF1_OVERTIME_MS (3 ore) oltre la fine prevista finché non c'è sim.ended. Prove: 3 in
  test/unit/openf1.test.js.
- Post ufficiali (Edoardo ha scelto B: link a mano + Instagram automatico; X automatico no, è a pagamento):
  src/logic/social.js (parseSocial, cleanPosts, mergePosts), src/services/social.js (scarica
  bt-app-2.vercel.app/data/social.json ogni 15 minuti al massimo), SocialEmbed/SocialStrip/SocialSheet in App.jsx.
  Admin NEWS: campo "POST UFFICIALE" (#adSocial), si salva social: link pulito. Il post si carica solo dopo il tocco
  (privacy, sentenza Fashion ID); "Mostra sempre i post dei social" lo ricorda (local bt-social-auto). Instagram:
  iframe /p/CODICE/embed/; X: widgets.js e twttr.widgets.createTweet.
- Automatico: .github/workflows/social.yml (ogni 2 ore, anche su main) lancia tools/social_sync.js, che con i segreti
  IG_USER_ID e IG_TOKEN (Business Discovery della Graph API di Meta) scrive public/data/social.json; X solo con
  X_BEARER e profili in tools/social-accounts.json (oggi vuoto). Senza segreti non fa niente. Il token di Instagram
  scade (circa 60 giorni): il lavoro fallisce e GitHub manda un'email.
- Privacy aggiornata nel sito (bt-app-flutter/docs/privacy.html, 7 novembre 2026). Prove: test/unit/social.test.js
  (10), test/e2e/run90-social.js (5).

## 7/11 notte: Home pulita, anteprime, contagiri, team radio automatiche, pioggia a vetro liquido
- Home: tolte la Pit Lane e le gomme (filtri G09/G10: componenti e filterNews restano, di serie non filtrano). run55
  aggiornata (le due prove ora controllano che non ci siano). Prima scheda di benvenuto e giro guidato non parlano più
  del filtro a gomma (testo cambiato in Benvenuto.jsx, non nel file generato).
- Fuoco delle notizie: in cima la prima e in fondo l'ultima prendono il fuoco (prima, tornando su, restava spenta).
- Anteprime: src/logic/words.js (cutWords, fixCut) e WordClamp in App.jsx: tre puntini dopo l'ultima parola intera.
  L'admin salva il riassunto con cutWords (prima slice(0, 140) a metà parola); quelli vecchi si sistemano con fixCut.
- Tira per aggiornare: durante l'aggiornamento niente scatto della pagina (scrollSnapType none: prima la pagina
  saltava giù e il contagiri spariva), le notizie scendono di PULL_BUSY (78 px) e il contagiri si vede intero; in RACE
  sta sopra a tutto (overlay). Il clic col mouse dopo una tirata non apre la notizia.
- Team radio automatiche: lettore unico RadioBus e useRadioAuto nell'App: partono anche con l'elenco chiuso e da altre
  schede; tornando indietro nella sessione rivista ripartono; il tocco sull'interruttore sblocca l'audio.
- Pioggia: src/pioggia/ (RainGlass, lente con backdrop-filter e filtro SVG feDisplacementMap) e src/logic/rain.js
  (al massimo 15, da zero, punto a caso, vicine solo nell'8% dei casi, ferme 1,8-6 s, poi giù a ~1100 px/s).
  Piove se: in diretta il meteo di OpenF1 (rainfall); se no, nel weekend del GP, MET Norway adesso (rainingNow).
  Con "Rimuovi animazioni" niente gocce. Prove: test/unit/rain.test.js, words.test.js, run91-pioggia (6), run40 (radio).

## 7/11 sera: classifica completa della lega FantaF1
- Pagina a parte (src/fanta/ClassificaLega.jsx e .css), dal design "BT_FantaF1_nuovo_design.html" → "4 Lega" (solo
  quella pagina: Edoardo ha detto di usare quel file al posto del .txt tagliato). Si apre solo toccando "Vedi la
  classifica completa" in fondo alla tabella o il titolo CLASSIFICA LEGA; Indietro (anche quello del telefono) torna.
- Questo GP / Stagione: FantaL.standings ora dà anche gp (punti dell'ultimo GP con i risultati, null se per quella
  squadra non ha contato) e gpRound. Si parte da Questo GP se c'è un GP contato. Freccia su/giù = posizione in
  stagione prima e dopo l'ultimo GP (punti meno gp contro punti). Zone Q1/Q2 con la barretta colorata a sinistra.
  Sigle di due lettere tutte diverse (Marco MA, Matteo MT). Podio: i gradini salgono (transform), frecce che oscillano.
- Prove: test/unit/fantaleague.test.js (+1), test/e2e/run92-classifica.js (1).

## 7/11 sera: pagina "I miei trofei" (Profilo)
- Dal design "BT_Profilo_nuovo_design.html" solo "3 Trofei": src/profilo/TrofeiPage.jsx e .css. Si apre solo dal
  bottone "Apri la bacheca" della scheda dei trofei nel Profilo (prima la bacheca si apriva sotto). trophyItems() in
  App.jsx prepara nome, come si vince, data, quanto manca e barra. Vinti / Da vincere; tra i vinti, larga in fondo,
  quella da vincere più vicina. Data senza anno se è quest'anno (come nel design). Segreti nascosti finché non vinti.
- Prove: test/e2e/run93-trofei-pagina.js (1); run68 e run72 aggiornate (leggono le righe in tutte e due le viste).

## 7/11 sera: Garage a piastrelle (video)
- GarageScreen: piastrelle quadrate a mattoncino (4 colonne, righe dispari spostate di mezza piastrella), colori per
  sezione (GARAGE_SECTIONS: giochi arancio, weekend rosso, tracciati verde, analisi viola, in arrivo scure tratteggiate),
  da trascinare nei due versi (scroll vero del telefono, data-garage-canvas). Bottoni in alto per sezione (con quante
  piastrelle) che portano lì; la sezione accesa segue quello che si vede. Dentro il Garage lo swipe di lato tra le
  schede non c'è più (ownGesture: la griglia scorre di lato); si cambia scheda dalla barra in basso.
- La memoria dello scroll (scrollMem in App) ora ricorda anche scrollLeft.
- Prove: test/e2e/run94-garage-griglia.js (1); run77 aggiornata (giù e di lato).

## 8/11 notte: barra in basso "Floating Notch" (video di Edoardo)
- BottomNav: barra sospesa con angoli tondi; palla col colore dei tasti (C.accent) con l'icona della scheda attiva,
  dentro un incavo del bordo (cerchio nero che scivola, [data-nav-notch]). Toccando: la palla scivola e fa un balzo
  (.nav-hop), icona spenta in volo, onda sull'icona toccata (.nav-ripple), nome che compare sotto (.nav-label).
  Nomi delle schede ora "Home", "Garage", "Fanta", "Race" (nel cartello dello swipe in maiuscolo).
- pillRef (--nav-drag e classe "dragging" dello swipe) ora è sul <nav>: palla e incavo leggono --nav-drag.
- Prove: tapText (helpers e le copie vecchie in run8-run23) trova la scheda anche scritta in maiuscolo ('FANTA');
  run50 e run71 guardano [data-nav-ball]. run50 "riavvio" a volte fallisce sotto carico (splash), da sola passa.

## 8/11 notte: logica dei B&T Trophies del GP
- src/logic/gp-trophies.js: computeGpTrophies(raw, { type }) → { headline, list, all }. Gara: Maestro della difesa,
  Re del bagnato, La Fenice, Partenza razzo, Ripartenza fulminea, Il Mastino, Metronomo, Gomma eterna, Pit crew d'oro,
  Missile, Re dei minisettori, Pittore di cordoli, L'Eremita; qualifica: Giro della vita + Missile, minisettori,
  cordoli. Senza il dato vero il trofeo non c'è (griglia solo da posizioni prima del via, pit crew solo con
  stop_duration). t = secondi dalla partenza della sessione (come sim.jumpTo).
- UI (src/gara/Trophies.jsx e .css, dal design "B&T Trophies e pause di gara"): in RACE a sessione finita la scheda
  [data-tr-card] col trofeo della sessione → pagina [data-tr-screen] (trofeo grande + "Gli altri trofei") →
  dettaglio [data-tr-detail] con numeri, grafico, "Come si vince". "Rivedi sulla mappa" = replayAt(t) in App (salta
  in quel punto e fa partire la sessione rivista); "Manda in chat" = link "race" del circuito col nome del trofeo.
  gpTrophies (useMemo in App) sta PRIMA delle pagine di accesso (che fanno return prima): non spostarlo sotto.
- Prove: test/unit/gp-trophies.test.js (12), test/e2e/run95-trophies.js (1).

## 8/11 notte: notifiche e schermata del campione
- Permesso delle notifiche (promemoria) solo dopo un gesto in questo avvio: finire un giro di Pit Swipe adesso o
  accendere "Promemoria sul telefono" (remAskRef). Prima, reinstallando con giri vecchi nell'account, si chiedeva
  subito all'accesso. Prova nuova in run85 ("dopo una reinstallazione").
- ChampionTakeover solo quando si apre il profilo del campione (selectedDriver = campione), sempre una volta sola.
  run87 aggiornata (apre il profilo dal podio del Mondiale).
- Da sapere [Guessing]: se Android chiedesse le notifiche all'installazione per un altro motivo (non dal codice dei
  promemoria) va visto sul telefono: nel codice non c'è altra richiesta.

## 8/11 notte: griglia di partenza dopo la qualifica
- StartGrid in RACE (qualifica o Sprint Qualifying finita): auto due a due sfalsate come la griglia della rossa.
  Prima l'ordine della qualifica (+ etichette delle penalità scritte dalla direzione gara: posti, in fondo, pit lane);
  quando OpenF1 ha starting_grid la griglia ufficiale con ▲▼ e il tasto per tornare all'ordine della qualifica.
- OF1.startingGrid(meeting, qualiKey, { sprint }): chiave della gara (o Sprint) del weekend, poi quella della
  qualifica; sito pubblico e, se "bloccato", api/live (che già permette starting_grid). Riletta ogni 10 minuti.
- Logica: src/logic/start-grid.js. Prove: test/unit/start-grid.test.js (5), test/e2e/run96-griglia-qualifica.js (2).
- [Guessing] Non so con quale session_key OpenF1 pubblica starting_grid (gara o qualifica): si provano tutte e due.

## 8/11 notte: calcolatrice del Mondiale
- Race → Mondiale: tasto "Calcolatrice" (data-calc-open) accanto a Piloti/Costruttori, solo se restano GP o Sprint
  (calcEvents in App.jsx: gare non finite dal calendario; la Sprint conta solo se la sessione SPRINT non è passata).
- Pagina src/mondiale/Calcolatrice.jsx: punti in palio (25 a GP e 8 a Sprint; squadre 43 e 15), chi può ancora vincere
  (In corsa / Fuori), scenario fra due piloti con gli arrivi per ogni evento (il posto preso dall'altro è disattivato).
  Deciso = chi insegue non recupera nemmeno con il massimo che gli resta; se restano in corsa solo quei due, "campione".
- Conti: src/logic/champ-calc.js. Prove: test/unit/champ-calc.test.js (7), test/e2e/run97-calcolatrice.js (2).
- A pari punti decidono le vittorie: la calcolatrice non le conosce e lo scrive sotto la lista.
- .gitignore ha righe di Skipper (un plugin), non mie: lasciate fuori dal commit.

## 8/11 notte: Muretto dei tifosi (Safety Car e bandiera rossa)
- Design "B&T Trophies e pause di gara" (SafetyCar, Rossa, Esito), solo sessioni OpenF1, scheda Tempi della pagina Race.
- Safety Car / VSC in gara: "Box o fuori?" per i primi 8 quando entra (gomma ed età dagli stint), "Ha fermato" per chi
  è già ai box, "Pit stop regalato" con la gomma nuova; Fatto salva. A pausa finita (+20 s) la scheda "com'è andata"
  apre la pagina con Tu / Squadra / Esito: box = ha fermato fra l'ingresso della Safety Car e 20 s dopo la fine.
- Bandiera rossa (anche in qualifica): cosa è successo (messaggi della direzione gara poco prima, in italiano se noti),
  "Rivedi gli ultimi 60 s" (replayAt), "Quanto dura la rossa?" (5-90 min), gomma della ripartenza del pilota preferito
  (o di chi è primo), chat, Gioca. Risultato: minuti veri e gomma al primo giro dopo la ripresa.
- Finestre con le stesse regole della bandiera dell'app (openf1.js). Giocate in localStorage "bt-pitwall" (ultime 12).
- Logica: src/logic/pit-wall.js; aspetto: src/gara/PitWall.jsx. Prove: test/unit/pit-wall.test.js (6, Safety Car vere
  di Baku e rossa vera di Interlagos), test/e2e/run98-muretto.js (2).
- Prove sistemate dopo la serie completa dell'8/11 (nessuna cancellata): run8 e run64 cercavano "HOME" maiuscolo (la
  barra Floating Notch scrive "Home"); run88 voleva 300 px di scorrimento nel Garage (ora a piastrelle ne ha circa 140);
  run70 Ghost Lap era fissa su Austin, che il sito non ha più (TracingInsights tiene gli ultimi due): ora legge l'ultimo
  Ghost dall'indice vero. Instabili sotto carico (passano da sole, 2 volte su 2): run70 "Premium ... riaperto l'app".
- 8/11 mattina: gocce della pioggia solo con qualifica o gara in corso (anche Sprint e qualifica Sprint): in diretta
  OpenF1 conta live.type, se no gli orari del calendario (src/logic/rain.js rainSessionNow: Q 90 min, SQ 75, Sprint 90,
  gara 180); mai nelle prove libere. Prove: test/unit/rain.test.js (+2), run91 (orario spostato in qualifica, +1).
- 8/11 mattina: calcolatrice, riquadro "Per vincere il Mondiale" in cima (colori della squadra del primo, parole che
  entrano una alla volta, riflesso che passa): quando il primo può chiudere il titolo e, per ogni rivale in corsa, i punti
  di vantaggio che servono e gli arrivi minimi (titleWatch in champ-calc.js). Prove: champ-calc (+4), run97 (+controlli).
- Non fatto (di proposito): XP da tifoso del design (l'app non ha un contatore XP per questi giochi: niente numeri
  inventati), mappa col punto dell'incidente (OpenF1 non dice dove; c'è il testo della direzione gara).

## 8/11 mattina: controllo degli automatismi e i quattro che mancavano
- Già da soli: stato delle gare (orari del calendario), classifiche (Jolpica), punti FantaF1 e leghe (Jolpica), Ghost
  Lap e dati del weekend (workflow dati-f1, TracingInsights), trofei, griglia di partenza, sondaggi tolti dopo la gara.
- Non attivo: post di Instagram (workflow social): mancano i segreti IG_USER_ID e IG_TOKEN su GitHub (li mette Edoardo).
  Non controllabile da qui: le variabili di Vercel (accesso al team negato all'MCP).
- Previsioni automatiche (src/logic/auto-predictions.js): per la gara del weekend pole, Sprint (se c'è), vincitore,
  scuderia, giro veloce, quanti non arrivano; id fissi "auto:<gara>:<chiave>", si chiudono all'inizio della sessione,
  risposte dai risultati di Jolpica (FantaL.results ora si legge anche all'avvio). Risposte trovate salvate in
  bt_bt-auto-answers; il bonus va nelle leghe solo dopo il primo tentativo di lettura dei risultati (roundsTried).
- Notizie automatiche (src/logic/auto-news.js): qualifica, Sprint e gara dell'ultimo weekend + gara di quello prima,
  scritte dall'app (categoria GARA, gratis), accanto a quelle dell'admin (newsAll); paragrafi con a capo (pre-line).
- Prezzi FantaF1 automatici (src/logic/fanta-prices.js): dal listino con asOf (di serie F1 Fantasy dopo il round 15),
  ogni GP coi risultati sposta i prezzi per quarti dei punti del weekend (±0,3/±0,1; scuderie ±0,6/±0,2; minimo 3,0).
  Un listino salvato dall'admin senza asOf resta a mano finché l'admin non lo risalva (ora si salva asOf).
  [Guessing] I punti della stagione sono quelli di F1 Fantasy fino al round 15 più i nostri dopo: regole simili, non
  identiche.
- Highlights ufficiali F1 (api/highlights.js + src/services/highlights.js): feed YouTube del canale FORMULA 1, solo i
  video "Highlights", titoli in italiano, card gratis in Home fuori dai contenuti Premium; si aprono su YouTube.
  [Guessing] id del canale UCB_qr75-ydFVKSF9Dmo6izg: se il feed non risponde la funzione lo ricava da youtube.com/@formula1
  (variabile F1_YT_CHANNEL per cambiarlo). Non provata sul feed vero (la rete di qui non arriva a YouTube).
  I "Video highlights esclusivi" del Premium restano di B&T (dall'admin): sono contenuti propri, non si automatizzano.
- Prove: test/unit/{auto-predictions,auto-news,fanta-prices,highlights}.test.js, test/e2e/run99-automatici.js (4).

## 8/11 giorno: metà gara, schermo acceso nel Second Screen, Premium nuovo (design "B&T Premium, nuovo design 2")
- Metà gara (src/logic/halfway.js, src/services/reminders.js): partenza vista = app aperta sulla gara nei primi 15 minuti
  (bt-start-seen). Se non l'hai vista: notifica del telefono programmata a +50' dal via (id 120, testo generico: ad app
  chiusa il telefono non sa chi è in testa) e, se a metà gara l'app è aperta o in sottofondo, notifica vera subito coi
  dati veri (id 121: "Metà gara · Giro 26/51", "GP …: ANT davanti a RUS (+2,3 s) e LEC (+5,1 s)") più l'avviso in app;
  la generica si toglie e non si riprogramma (bt-half-done). Interruttore "Avviso a metà gara" nel Profilo.
  Dati veri anche ad app chiusa = notifiche dal server (Firebase Cloud Messaging): NON fatto, serve il sì di Edoardo.
- Second Screen (Edoardo 11:36: "modalità TV = solo che non si spegne mai lo schermo"): finché è aperto lo schermo
  resta acceso (useKeepAwake: plugin @capacitor-community/keep-awake nell'APK, aggiunto a package.json; Wake Lock nel
  browser, ripreso al ritorno). Tolti i due pannelli della prima versione. Unica cosa in più: spostamento di 1-3 px al
  minuto contro il burn-in OLED (src/logic/oled.js, proprietà CSS translate sullo stage). dimFor/wakes restano in
  oled.js con le loro prove ma l'app non li usa più.
- Premium (src/premium/Premium.jsx + .css): pagina a schermo intero, schermate Premium, Gratis o Premium, Sblocca senza
  pagare (video + tutti i trofei), Prova attiva (giorni rimasti), Sei Premium (numeri veri), Conferma, Attivazione,
  Premium attivo, Ricevuta. Tolte le schermate della carta (6b, 6c): nell'APK paga Google Play con la sua finestra.
  Prova: 14 giorni, una volta per account, FINISCE DA SOLA (scelta di Edoardo; prima durava un GP). Avviso 2 giorni
  prima alle 18 (id 130, anche coi promemoria spenti: è la promessa della Conferma). "Oppure abbonati subito" per chi
  non vuole la prova. Il chip PREMIUM in alto ora apre la pagina anche da Premium.
- Ricevuta (src/premium/receipt-pdf.js): con Google Play si salva nell'account premium.receipt {orderId, at, plan,
  price} (cleanReceipt) e premium.plan. PDF fatto a mano (Helvetica, euro), codice a barre Code 128 vero del numero
  d'ordine (letto davvero: tools/scan-receipt.py con zxing-cpp; a schermo si legge da densità 2x in su, cioè ogni
  telefono di oggi). "Problemi col Premium?" apre Condividi col PDF allegato e il testo con numero d'ordine e account
  (Per: bt.formula1@gmail.com); sul sito scarica il PDF e apre la mail.
  La prova vera è il numero d'ordine: Edoardo lo cerca nella Play Console → Gestione ordini. Il PDF da solo si può
  falsificare, il numero d'ordine no.
  [Likely] orderId arriva da @capgo/native-purchases su Android (tx.orderId); se mancasse, niente ricevuta (mai finta).
- Prove: test/unit/{halfway,half-notify,oled,trial-reminder,receipt-pdf}.test.js, test/e2e/run100-meta-gara.js,
  run101-tv.js (ora: schermo acceso), run102-premium.js (3). Aggiornate al nuovo Premium: run8, run13, run14, run16-22,
  run69, run70, run76, run86, run88.
- Verificato 8/11 15:52: `JOBS=2 bash test/all.sh` → 129 file verdi su 134; i 5 rossi (revisione-b C2, run31 riaperta
  senza rete, run32 messaggio dopo ricarica, run34 foto dopo ricarica, run56 nascoste dopo riavvio) sono prove con
  ricarica della pagina sotto carico: rifatte da sole sono verdi. Codice a barre letto davvero dal PDF (zxing-cpp).

## 8/11 pomeriggio: ultime sistemazioni (uso di Edoardo al 96%: prove da aggiornare NON fatte)
- RACE: senza sessione in corso solo le schede Mondiale e Meteo (pronostico meteo), scelta di Edoardo; con la sessione
  tutte come prima. Via "Ultima gara" (podio, classifica, pagelle) senza sessione. Podio di fine gara, B&T Trophies e
  griglia di partenza ora subito prima della riga delle schede (non più in cima).
- B&T Trophies nascondibili: X sulla scheda (data-tr-hide) + interruttore in Profilo → Personalizza l'app (bt-trophies-off,
  solo su questo telefono).
- Garage: interruttore piastrelle/lista (data-garage-view, bt-garage-view); piastrelle solo icone (nome in aria-label);
  tolti i bottoni delle sezioni (data-garage-sec); la lista è quella di prima (data-garage-row).
- Feedback: faccina animata (src/feedback/FaceRating.jsx + .css) al posto delle stelline; data-feedback-star resta.
- Profilo: "Su di te" e "I miei preferiti" non più nel proprio profilo; voce "Profilo pubblico" (data-profile-public) che
  apre la pagina per cambiarli. Gli altri li vedono come prima.
- DA FARE (prove rotte dai cambi voluti, da aggiornare, non cancellare): revisione-b (Su di te: entrare da Profilo
  pubblico), run15 (ultima gara x2 → niente scheda; mondiale/meteo ok col tab Meteo rimesso, rifare), run16 (ultima gara,
  Su di te), run17 ritiri ultima gara, run19 pagelle ultima gara, run20 garage sezioni, run31 Su di te, run34 ultima gara,
  run40 (gomme/classifica senza sessione, ultima gara, Degrado gomme), run60 Su di te; poi run62, run66, run67, run69-71,
  run81, run84, run87, run94, run95 da far girare. run33 rosse = ricarica sotto carico (verificare da sole).
- Verificato: check.js SYNTAX OK, sem.js total unique 0, schermate guardate (Garage griglia/lista, feedback, Profilo,
  RACE senza sessione). Suite NON rifatta.
- 8/11 sera: prove aggiornate. Verdi da sole: run15, run16, run17, run19, run20, run31, run34, run40, run52, run60, run62,
  run66, run67, run69, run71, run81, run84, run87, run94 (prova nuova: piastrelle solo icone + lista che resta), run95.
  Saltate col prefisso SKIP (cose tolte da Edoardo, non cancellate): ultima gara (run15 x2, run16, run17, run19, run34,
  run40 x3, run69), sottoschede RACE (run71), bottoni delle sezioni del Garage (run94).
  Ancora ballerine: revisione-b (C1/C2/I1/I3 a giro, "Profilo" non trovato dopo la riapertura) e run33 (campanella dopo
  la ricarica): a volte verdi, a volte no, anche prima di oggi sotto carico. Da indagare: cosa copre l'intestazione
  dopo la ricarica.

## 8/11 18:54: richieste di Edoardo NON iniziate (uso al 97%)
1. Fanta: "tutte le cose di storia si tolgono dopo ogni GP e si mettono in automatico (magari un po' meno)". Da capire
   cosa intende con "cose di storia": nel codice del Fanta non c'è niente che si chiami "storie" (forse sondaggi o
   previsioni del Fanta?). Chiedere prima di fare.
2. Mappa coi puntini (LiveMap): i primi passando dal via si fermano ad aspettare gli altri; gruppi di 4-7 puntini si
   teletrasportano. Probabile causa da verificare: interpolazione della posizione fatta per giro/distanza invece che col
   tempo vero (location di OpenF1), o puntini agganciati al leader al cambio giro.
3. Radar meteo sulla mappa vera come nelle grafiche F1 (oggi c'è un radar DEMO solo nel Second Screen: RadarOverlay).
   Solo dati veri: serve una fonte di pioggia vera (es. RainViewer o Open-Meteo); niente radar finto in diretta.
4. (18:56) Fanta = domande di STORIA delle previsioni (kind "history"): togliere dopo ogni GP e crearne in automatico
   prima di ogni GP, un po' meno di oggi. Solo dati veri: domande fatte da Jolpica (vincitore qui l'anno scorso, pole
   dell'anno scorso, chi ha vinto più volte su questa pista), risposte corrette in automatico, in
   src/logic/auto-predictions.js accanto alle previsioni del weekend. Non iniziato (uso al 98%).
5. (19:02) Penalità dei piloti: non solo notifica ma segno nella tabella dei tempi (es. "+5 s" accanto al pilota) che
   resta finché quel pilota non fa il pit stop (penalità scontata). Dati veri: messaggi race_control di OpenF1
   ("5 SECOND TIME PENALTY FOR CAR 44") + pit di OpenF1 dopo l'ora del messaggio. Non iniziato (uso al 98%).
6. (19:14) Altre richieste per la prossima volta:
   - prima della gara, al posto dei B&T Highlights, collegamento al Tire Strategy Predictor;
   - app tradotta in tutte le lingue (prima le principali, testi in un file per lingua);
   - icona dell'app modificabile (icone alternative di Android, scelte nel Profilo);
   - animazione della classifica (posizioni che scorrono) e animazione del pit quando il pilota passa dai box;
   - B&T Highlights: miglior pit stop della gara; rendere funzionanti le altre grafiche;
   - Fanta: scelta dei piloti come su Chess.com (presentazione del pilota, carta, ecc.);
   - codice admin: schermata in stile "hacker" (terminale verde, righe che scorrono) invece di quella bella;
   - BUG: nel Fanta l'admin vede ancora le previsioni dei vecchi GP (agli altri non si vedono più): pulirle anche per
     l'admin (o mostrarle solo in un archivio).
   - Idee già mandate da Edoardo sul Fanta e sulle funzioni nuove: nei documenti del progetto claude/idee-nuove.md,
     claude/piano-generale.md, claude/piano-gara-live.md, claude/piano-play-store-e-utenti-attivi.md e nella memoria
     (areas/idee-future.md). Rileggerli all'inizio della prossima sessione.

## 13/11: notifiche del team vere (push) e aspetto delle notifiche
- Causa (Edoardo: "le notifiche che scrivo nell'app non appaiono nella schermata di blocco"): le notifiche dell'admin
  stavano solo in shared/bt-notifs (campanella dentro l'app); nessun canale push. I promemoria (Pit Swipe) funzionano
  perché li programma il telefono (LocalNotifications).
- Fatto: plugin @capacitor-firebase/messaging ^8.6.0 (package.json); src/services/push.js (sync: canale "bt-novita" +
  tema "novita"; announce: POST api/push); api/push.js (legge shared/bt-notifs col FIREBASE_SERVICE_ACCOUNT, manda solo
  le notifiche degli ultimi 15 minuti, una volta sola con pushlog/<id>; non accetta testi da chi chiama);
  api/_lib/pay.js (getShared, claim, release, fcm; scope anche firebase.messaging); App.jsx (sendNotif chiama announce
  e l'admin vede l'esito; iscrizione all'avvio; interruttore "Novità da B&T sul telefono" in Personalizza l'app;
  riga nell'informativa). scripts/prepare_android.py: icona bianca ic_stat_bt, colore #FF1801, logo grande bt_logo,
  valori di serie di FCM nel manifest, copia resources/google-services.json solo se è di com.bt.formula1.
  capacitor.config.json: LocalNotifications smallIcon/iconColor. reminders.js: look() su tutte le notifiche locali.
- PASSI DI EDOARDO (senza, le push NON partono; l'app funziona lo stesso):
  1. Firebase → Impostazioni progetto → Le tue app → Aggiungi app Android, pacchetto com.bt.formula1 → scarica
     google-services.json → caricarlo nel repo in resources/google-services.json.
  2. Vercel → progetto bt-app-2 → Settings → Environment Variables → FIREBASE_SERVICE_ACCOUNT (JSON dell'account di
     servizio: Firebase → Impostazioni progetto → Account di servizio → Genera nuova chiave privata) → Redeploy.
  3. Aggiornare la Privacy Policy sul sito (PRIVACY_URL) con Firebase Cloud Messaging.
  4. Nuovo APK/AAB (il plugin è codice nativo: serve una build nuova).
- [Likely] non verificato su un telefono vero: la build Android col plugin, l'arrivo della push, l'icona.
- Prove: test/unit/push-api.test.js (6), push-client.test.js (3), test/e2e/run103-push.js (3); prova a secco di
  prepare_android.py su un progetto finto (senza file, file giusto, file di un'altra app).


## 13/11: Fanta, budget sul prezzo pagato (bug del tester: "non riesco più a scegliere la scuderia")

- Causa: il budget libero era `FANTA_BUDGET − valore di oggi della squadra`. Quando i prezzi salgono (in automatico dopo un GP o a mano dall'admin) chi aveva i più forti andava sotto zero e una scuderia tolta, anche la stessa, non si poteva più rimettere ("Budget insufficiente"). Non era un legame piloti → scuderia.
- Ora come F1 Fantasy: conta il prezzo pagato. `squad.paid[kind][id]` + `squad.gain` (guadagni delle vendite). Funzioni in `src/logic/bt-logic.js`: `bank`, `place`, `withPaid`, `clearSquad`; `canAfford` e `autoFill` prendono anche `listing`.
- `src/App.jsx`: `FantaPicker` e `FantaSquadCard` usano `bank`/`place`; chi non entra nel budget dice quanto manca ("ti mancano $X") e sopra la lista c'è una riga che spiega come liberare soldi. Le squadre già salvate prendono `paid` dal listino alla prima apertura (`withPaid`).
- `src/services/appdata.js`: il listino di serie ha `asOf: 15` anche prima che arrivi Firestore (prima i prezzi automatici partivano solo dopo).
- Da sapere: un listino salvato dall'admin SENZA `asOf` resta a mano (prezzi automatici spenti). Basta un "Salva" nella scheda admin del Fanta per riaccenderli. Non verificato sul Firestore vero.
- Prove: `test/unit/fanta-budget.test.js` (6), `test/e2e/run104-fanta-budget.js` (1), più run14-18, run62, run78, run99 verdi.


## 14/11: accesso più svelto (tester: "accesso lento, a un certo punto si blocca")

- Causa (dal codice): dopo Authentication c'erano tre letture di Firestore una dopo l'altra (`users/<email>`, poi `admins/<email>`, poi di nuovo `users/<email>` per i dati personali); all'iscrizione cinque giri (controllo, scrittura, rilettura del profilo appena scritto, admin, dati personali). A ogni accesso si rileggeva anche tutta la chat Generale (`migrateLegacy`).
- `src/services/account.js`: `loadProfile` legge profilo e admin insieme; dopo l'iscrizione il profilo appena scritto non si rilegge (`loadProfile(em, uid, profile)`). Profilo perso: la scrittura si aspetta al massimo 4 s.
- `src/services/appdata.js`: `userDataOf(app2)`; `src/App.jsx`: `enterAccount(email, seed)` prende i dati personali dal profilo appena letto (`account.app2`), senza rileggere. Dopo: 2 letture in parallelo invece di 3 in fila.
- `src/services/chat.js`: `migrateLegacy` una volta per telefono (`bt_bt-chat-migrated`).
- `src/App.jsx`: la chat non si rilegge con l'app non in vista (`document.hidden`), tornando in vista si rilegge subito; due tocchi insieme su ACCEDI non fanno due accessi (`sending` ref).
- `public/index.html`: `preconnect` ai server di Firebase.
- Non fatto (da decidere con Edoardo): la chat rilegge tutta la stanza ogni 4 s per ogni telefono (lista chat: 5 stanze ogni 6 s). Col piano gratis di Firestore (50.000 letture al giorno) bastano poche decine di persone in chat durante una gara per finire le letture: dopo, accessi e dati falliscono per tutti fino al giorno dopo. Rimedio vero: ascolto in tempo reale (`onSnapshot`) o una lettura sola che dice "c'è del nuovo". Altro: l'SDK di Firebase si scarica da gstatic a ogni primo avvio (meglio dentro l'APK).
- Prove: `test/unit/account.test.js` (+3), `appdata.test.js` (+1), `chat.test.js` (+1), `test/e2e/run105-accesso-svelto.js` (3). Il finto Firestore segna le letture (`__fake.reads`).
- Prove vecchie aggiornate (fallivano già dall'8/11, non per questo lavoro): `run50-colori.js` e `run10.js` (i preferiti ora stanno in "Profilo pubblico"), `run88-nascita.js` (il Garage a icone scorre meno).
- Prove "ballerine" dopo un ricarico (run33, revisione-b, run53): trovata la causa. Nel browser delle prove (pagine `file://`) ricaricando la pagina il localStorage a volte torna vuoto senza che l'app cancelli niente (sessione persa → schermata di accesso). `test/e2e/helpers.js`: `p.reload()` mette da parte il localStorage in `window.name` e uno script lo rimette se la pagina nuova lo trova vuoto. Dopo: run53 6 su 6, run33 e revisione-b verdi. Da guardare sul telefono (non verificabile da qui): chiudere e riaprire l'app subito dopo i video del primo avvio non deve farli rivedere.


## 14/11: Fanta, domande di storia del weekend (automatiche) con animazione; admin

- `src/logic/history-quiz.js` (nuovo): tre domande per weekend dai dati veri di `src/data/circuit-info.json` (primo GP o anno di nascita; record sul giro: chi o che anno; curve o giri), una per gruppo, a rotazione col round. Id `auto:<gara>:h-<tipo>`: restano legate alla gara come le previsioni automatiche (i punti di chi ha risposto restano). Dato mancante → niente domanda.
- `src/App.jsx`: `histQs` dentro `allPredictions`; in lista nel Fanta solo quelle del GP non concluso, non tolte dall'admin (`flags.hiddenQs`) e non `off`. Anche le domande di storia scritte dall'admin ora hanno `raceId` e escono col loro GP.
- Animazione della risposta (`PredictionCard`, classi `.quiz-*` in `src/App.css`): giusta = cinque luci verdi in fila, bandiera a scacchi, coriandoli, "+1"; sbagliata = cinque luci rosse che lampeggiano, scossa, velo rosso, pulsa la giusta. Solo transform e opacità; con "Rimuovi animazioni" resta l'esito fermo. Parte solo se la risposta è stata appena toccata.
- Admin, scheda PREVISIONI: le previsioni dei GP conclusi non sono più in lista (riga "N di GP conclusi" + Mostra; restano salvate, valgono i punti); nuova parte "DOMANDE DI STORIA": le automatiche del weekend con TOGLI/RIMETTI (salvato in `shared/bt-flags.hiddenQs`, nessuna lettura in più), quelle scritte a mano con TOGLI (`off: true`, non si cancellano). Una previsione salvata senza `about` non rompe più la scheda.
- `src/services/appdata.js`: `cleanFlags` tiene `hiddenQs`.
- Prove: `test/unit/history-quiz.test.js` (6), `test/e2e/run106-storia-weekend.js` (5).
- Da sapere: i dati del circuito sono quelli già mostrati nell'app; se un record cambia va aggiornato `circuit-info.json`.


## 14/11 (pomeriggio): avvio senza aspettare Firebase, fluidità, bug del Fanta trovati con la scimmia

Misure prima del lavoro (pagina di prova, CPU rallentata 4x come un telefono medio): da fermi Home, Fanta e Race facevano circa 340 impaginazioni ogni 10 secondi (il riflesso dei tasti animava `left`); al secondo avvio lo splash aspettava Firebase (18 documenti + profilo) fino a 15 secondi con la rete lenta.

- Avvio: `src/services/appdata.js` mette da parte sul telefono i documenti condivisi letti (`bt_bt-sc:<doc>`, il documento com'è su Firebase; più di 200.000 caratteri no, in tutto al massimo 1,2 milioni) e `sharedCached()` li ridà all'avvio dopo, passando dagli stessi controlli di una lettura vera. `src/App.jsx`: lo stato parte da quelli, lo splash non aspetta Firebase se ci sono tutti (`bootCache.complete`), nello stato entrano solo i contenuti letti davvero (`r.fresh`), niente riga "Sei offline" mentre Firebase sta ancora rispondendo con la copia a schermo.
- Avvio, utente entrato: `src/services/account.js` tiene sul telefono l'ultimo profilo (`bt_bt-last-profile`: nome, nick, "su di te", Premium; mai i dati personali né la password). `start()` risponde subito con quello (`loaded: false, quick: true`, admin no) e il profilo vero arriva dopo con la stessa lettura (`retry()` la riusa). L'app (`enterAccount(..., wait)`) prende i dati personali dal profilo vero appena arriva: una lettura sola. Senza rete resta il nome dell'ultima volta (mai preso dall'email). "Esci" ed "Elimina account" lo dimenticano.
- Fluidità: `.cta-shine` si sposta con `transform` (stesso percorso) invece di `left`: da fermi niente impaginazioni. Formattatori delle date creati una volta (`memoFmt` in App.jsx, `romeParts` in `holidays.js` e `pitswipe.js`).
- Bug del Fanta trovati con `test/e2e/run108-fanta-scimmia.js` (50 mosse a caso, regole che devono valere sempre; prima 31 problemi su 70 mosse, ora 0 con due semi):
  1. Dopo "Svuota" il 2X restava spento anche coi piloti rimessi (`drivers.includes(boost)` è vero con un posto vuoto). Nuovo `BtLogic.fixBoost`, usato da cambio pilota e "Completa".
  2. I dati personali si salvavano con `set({app2}, {merge: true})`: Firestore fonde le mappe in profondità, quindi una chiave tolta (un pilota venduto in `squad.paid`) non spariva mai. Ora `dbSet(..., { fields: ["app2.<chiave>"] })` → `mergeFields`: ogni chiave salvata si scrive intera, le altre restano. Vale per tutti i dati personali (anche quelli che non sono del Fanta). I documenti già sporchi si puliscono al primo salvataggio.
- Prove: `test/e2e/run107-fluidita.js` (3), `run108-fanta-scimmia.js` (1), `test/unit/perf-intl.test.js` (2), `account.test.js` (+4, 2 aggiornate: start() ora risponde col profilo dell'ultima volta), `appdata.test.js` (+5), `fake-firebase.test.js` (+1, il finto Firestore ora conosce `mergeFields`), `fanta-budget.test.js` (+1). `revisione-b.js`: le due prove "rete lentissima al primo avvio" tolgono le copie dal telefono prima di riaprire.
- Da provare sul telefono: secondo avvio in aereo/rete lenta (deve aprirsi subito coi contenuti di ieri); primo avvio dopo l'aggiornamento è come prima (la copia non c'è ancora).
- Rischio da sapere [Likely]: se un admin cambia un contenuto, chi apre l'app vede per un attimo quello vecchio finché Firebase risponde (secondi). Il Premium mostrato all'avvio è quello dell'ultima volta finché arriva il profilo.
- Chat (14/11 sera): niente più giro fisso. `nextPollDelay` in `src/services/chat.js`: se una lettura non porta niente di nuovo, il giro dopo è una volta e mezza più lungo (stanza: 4 → 6 → 9 → 13,5 → 15 s; elenco: da 6 fino a 30 s); un messaggio nuovo, un invio (`setChatTick` in `postChat`) o il ritorno in vista riportano subito al giro di base. Una stanza viva resta a 4 s; una ferma costa circa un terzo delle letture. Un messaggio in una stanza ferma si vede al massimo dopo 15 s. Prove: `chat.test.js` (+1), `run107-fluidita.js` (stanza ferma 32 s → 3-5 letture invece di 8; messaggio nuovo visto entro 15 s e poi di nuovo ogni 4 s). `run105`: la prova "in vista si rilegge" ora chiede almeno una lettura in 9 s.
- Suite completa (14/11, prima del cambio della chat): 139 file ok, 6 con prove fallite. Tre erano vecchie (Garage a icone dell'8/11: `run22`, `run23` ora guardano i gruppi nella vista a lista; `run30-dati`: i preferiti in "Profilo pubblico"). Tre falliscono uguali anche sull'ultimo commit (b0fdc21), quindi non per questo lavoro, e restano DA FARE: `run66-schede` (da RACE uno swipe a destra non porta a FANTA), `run70-sistemazioni` (2: il Ghost Lap nel Garage non si trova più, probabilmente il Garage a icone), `run76-richieste-29-10` (degrado gomme: prove libere del weekend in corso).
- Misure dopo (CPU 4x): da fermi 10 s → Home 1 impaginazione, Fanta 0, Race 0, Garage 0 (prima circa 340). Due cambi di scheda costano ancora circa 600 ms di script a CPU 4x (circa 150 ms su un telefono veloce): prossimo punto da guardare.


## 14/11 (sera): terminale del box per l'admin, annunci ai minori, Prompt 1

- Richiesta di Edoardo: bottone ADMIN visibile a tutti in fondo al Profilo, prima di Esci ed Elimina account; aperto deve sembrare un terminale "da hacker"; col solito codice si apre il pannello admin, con altri codici si sbloccano cose diverse.
- `src/logic/secret-codes.js` (nuovo): `check(codice, { adminCode, isAdmin, guard, now })` → admin | unlock | denied | locked | empty. Il codice admin lo passa l'app (`ADMIN_CODE` in App.jsx, non nel modulo). Su un account NON admin il codice admin risponde come un codice sbagliato (il terminale non conferma mai che era giusto). 5 codici sbagliati di fila → firewall 30 s, salvato sul telefono (`bt_bt-hack-guard`), resta anche riaprendo l'app.
- Sblocchi scelti da me (cambiabili in `UNLOCKS`): `PITWALL` Pit Swipe acceso solo su questo telefono (non cambia la regola Premium dei trofei); `TELEMETRIA` dati veri del telefono nel terminale (versione, rete, account, Premium, copia sul telefono, ora di Roma); `1950` app in bianco e nero (`[data-retro]`). Ridigitato un codice si spegne. Sblocchi in `bt_bt-unlocks`, solo sul telefono. Riga "gli indizi escono sulle storie Instagram di B&T" che apre la pagina Instagram.
- `src/App.jsx`: `HackTerminal` al posto di `AdminKeypad` (righe di avvio, linee del vecchio monitor, banda di luce che scende, scossa e lampo rosso sul codice sbagliato, barra verde sull'accesso consentito; codici mostrati come asterischi). Bottone `[data-hack-open]` nel Profilo per tutti (anche ospite). La riga "Pannello Admin" degli admin apre lo stesso terminale. CSS `.hack-*` in `src/App.css` con fermo per "Rimuovi animazioni".
- Sicurezza da sapere: il codice sta nell'APK (chi lo smonta lo legge). Il pannello resta protetto da Firestore (`admins/<email>`): senza quello il codice giusto non apre niente.
- Annunci e minori (dal controllo del Prompt 1): `src/services/ads.js` `createAds({ minor })` + `under18(about, now)`: chi ha meno di 18 anni secondo "Su di te" riceve solo annunci non personalizzati (`npa: true` su banner, interstitial e video premio). Con solo l'anno di nascita, chi compie 18 anni quest'anno conta ancora come minore. Ospite: età non nota.
- Prompt 1: prompt di produzione per lavorare su Sector 4 con qualsiasi AI + tabella di conformità, nel progetto claude.ai: `claude/prompt-1-sector4.md`. Da fare a mano (Edoardo): pagina web per chiedere la cancellazione dell'account senza l'app (Play la chiede); Privacy Policy aggiornata (notifiche FCM, copia sul telefono, feedback).
- Prove: `test/unit/secret-codes.test.js` (6), `ads.test.js` (+2), `test/e2e/run109-terminale.js` (5). `test/e2e/helpers.js`: `enterAdminCode(p)` scrive il codice nel terminale (o nel tastierino se tornasse); `openAdmin` lo usa e le 14 prove vecchie che premevano le cifre da sole ora lo chiamano. Il codice nelle prove si legge da App.jsx.


## 14/11 (notte): un solo bottone admin, lega B&T per tutti, terminale 01/02, salvati a piastrelle, foto veloci, modalità senza rete, ELO B&T, archivio storico da FastF1

- Richiesta di Edoardo (22:48): via il secondo bottone admin; senza rete una schermata con quello che l'app fa offline e "Riprova"; tutti nella lega B&T (BT-M7AS); nuovo ELO; salvati come il Garage; archivio storico da FastF1 e gara da riguardare dalla RACE; nel terminale "01" il video di presentazione e "02" il giro guidato; foto delle news più veloci.
- Admin: tolta la riga "Pannello Admin · Pubblica notizia" dal Profilo; resta solo ADMIN (terminale). Admin già sbloccato: nel terminale il bottone `[data-hack-panel]` apre il pannello.
- Lega B&T: `BT_LEAGUE` in App.jsx; ogni account (profilo vero letto) entra da solo una volta (`autoLeagues` nei dati personali, `appdata.js` USER_KEYS 28). Rischio: tutti i membri stanno in un documento `fanta/lega-BT-M7AS`: oltre circa 200 iscritti si avvicina al limite di 1 MB di Firestore (da dividere per membro, prima di allora).
- Terminale: `secret-codes.js` `ACTIONS` (01 video, 02 giro guidato). Video in `public/videos/presentazione.mp4` (720x1280, 1,5 MB) + `presentazione.jpg`. Giro guidato per chi ha l'account: `TOUR_MEMBER` in `Benvenuto.jsx`.
- Foto: `src/services/imgstore.js` (nuovo): le foto `fsimg:` restano sul telefono (IndexedDB "bt-img", al massimo 80, esce la meno vista); `firebase.js` `loadImage` guarda prima il telefono. In Home la foto in evidenza `fetchpriority="high"`, quelle in elenco `loading="lazy"`.
- Salvati: `SavedTiles` (mattoncino del Garage, foto + titolo); interruttore griglia/lista `[data-saved-view]` ricordato in `bt-saved-view`.
- Senza rete: `OfflineScreen` al posto delle schede quando il telefono dice offline (niente barra in basso): notizie scaricate, salvati, classifica dell'ultima copia, 4 strumenti del Garage che non scaricano niente (Pit Stop, Drag vs Downforce, Guida 2D, Spec Clash). "Riprova a collegarti" rilegge Firebase (`refreshShared` ora restituisce il risultato). Rete che c'è ma non risponde: la riga "Sei offline" ha "Cosa puoi fare senza rete" (schermata chiudibile).
- ELO B&T: `btElo` in `src/logic/elo.js` (il vecchio `fantaElo` resta con le sue prove). Un'unica classifica coi membri della lega B&T: 85% posizione nel GP + 15% vicinanza al migliore, atteso contro la media degli altri, K 48/32/20 (16 da 1700). Non provato in e2e con punti veri (servono risultati di GP e squadre di più persone): solo prove unitarie.
- Archivio storico: `tools/fastf1_archivio.py` (FastF1 → `public/data/archivio/<anno>.json` + `index.json`, stesso formato di weekend.json con `p` posizioni e `f` bandiere), prove `tools/fastf1_archivio_test.py`; workflow `.github/workflows/archivio-f1.yml` (a mano, anni dal 2018). App: `src/services/archive.js`, `src/logic/replay.js` (posizioni giro per giro; controllato sulle 20 gare 2026: tutte finiscono nell'ordine ufficiale), `ArchiveScreen` + `RaceReplay` (vista "archivio"), da Home (Contenuti Premium, al posto dei 4 riquadri "(demo)") e da RACE (`[data-race-archive]`). Premium come prima: senza Premium si apre la finestra Premium.
- NON verificato da qui: FastF1 vero (la rete di questa macchina non arriva al live timing). Finché il workflow non gira, l'archivio ha solo il 2026 e lo dice.
- Prove nuove: unit `imgstore` (4), `replay` (7), `archive` (3), `elo` (+7), `secret-codes` (+1); e2e `run110-lega-bt` (3), `run111-foto-veloci` (2), `run112-salvati` (3), `run113-offline` (3), `run114-archivio` (3); `run109-terminale` (+2). Aggiornate (non cancellate): `run88-nascita` (regola ELO: K 48, lega B&T), `run31-account`, `revisione-b` C1, 14 vecchie prove che aprono l'admin dal terminale.
- Da fare a mano (Edoardo): copiare `.github/workflows/archivio-f1.yml` anche su main e lanciarlo una volta (Actions → "Archivio storico F1", anni 2018-2025).


## 15/11: replay sulla mappa delle gare finite (come il sito di imcarto), nel bottone "Riguarda la gara"

- Richiesta di Edoardo: copiare mia.imcarto.com/gis/f1-track (replay da un file statico per gara: metri lungo la pista a ogni secondo, mappa con le auto, classifica, gomme, distacchi), solo per le gare finite, nel bottone "Riguarda la gara". La diretta non si tocca.
- Dati: `tools/openf1_replay.py` (OpenF1, dati storici gratis dal 2023, nessuna chiave): per ogni gara il tracciato dal giro più veloce del vincitore, le posizioni (x, y) di ogni pilota proiettate sulla linea → metri dal traguardo a ogni secondo, scritti come differenze; gomme (stints), pit, stato della pista (race_control: SC, VSC, rossa), classifica finale. File `public/data/replay/<session_key>.json` (São Paulo 2026: 376 KB, 116 KB compressi) + `index.json`. Prove: `tools/openf1_replay_test.py` (6).
- Controllato sui dati veri di São Paulo 2026: pista 4.230 m (ufficiale 4.309), giri ricostruiti uguali a quelli ufficiali per tutti i 22, ordine alla bandiera a scacchi uguale all'ufficiale tranne LEC/LAW (penalità o arrivo al fotofinish), nessuna SC in quella gara (vero: nei 212 messaggi della direzione gara solo GREEN e CHEQUERED).
- App: `src/logic/track-replay.js` (decode, posizione sulla linea, ordine, giro, distacco dal primo e da chi sta davanti, doppiati, gomma, box, bandiera, arrivo e ordine ufficiale a fine gara; prove `test/unit/track-replay.test.js`, 7). `src/services/archive.js`: `replays()`, `replay(key)`, `findReplay(lista, data)` (gara trovata dalla data, un giorno di tolleranza; le 23 gare del calendario 2026 si abbinano tutte con OpenF1). `MapReplay` in App.jsx: tracciato SVG, auto che si muovono a ogni fotogramma (solo transform), classifica a righe che scorrono con gomme e distacchi, play, velocità ×1/×10/×30/×60, barra del tempo con le fasce di SC, VSC e rossa, tocchi un pilota e si evidenzia. In `ArchiveScreen`: "Riguarda la gara sulla mappa" quando il sito ha il file, se no il giro per giro di prima; file che non arriva: messaggio e "Guarda il giro per giro".
- Grafica: stessa struttura del sito (mappa, classifica, barra del tempo) con i colori B&T; la grafica del sito non l'ho vista (solo l'analisi a testo di Edoardo).
- APK: `public/data/replay` e `public/data/archivio` tolti dall'APK (`codemagic.yaml`, `apk-prova.yml`: `rm -rf build/data/replay build/data/archivio`); l'app li scarica dal sito.
- Workflow `.github/workflows/replay-f1.yml`: lunedì e martedì mattina aggiunge le gare nuove; a mano per gli anni 2023-2025. Deve stare anche su main.
- Prova e2e `test/e2e/run115-replay-mappa.js` (2) col file vero di São Paulo.
- Da fare a mano (Edoardo): copiare `replay-f1.yml` su main; lanciarlo una volta con anni 2023-2025 se si vogliono anche gli anni passati.


## 15/11 (mattina): terminale a blocco di codice, Novità nel Profilo, password in particelle, pallino guida e pallino rosso

- Richiesta di Edoardo (10:12): 4 componenti presi da siti di esempio, rifatti a mano senza librerie in `src/ui/effetti.jsx` (React puro, solo transform/opacity/canvas, fermi con "Rimuovi animazioni").
- Terminale (`HackTerminal`): blocco di codice con titolo `box-bt/terminale.sh`, righe numerate, la riga nuova si scrive da sola col cursore (`TypeText`: il testo intero c'è già, la parte non scritta è trasparente, quindi le prove e i lettori di schermo lo leggono subito), righe evidenziate (verde accesso, rosso negato), bottoni "Vai a capo" e "Copia il terminale".
- Profilo: `ChangelogCard` "Novità" sopra il bottone ADMIN, coi bordi che sfumano quando si scorre. Dati veri: `CHANGELOG` in App.jsx, presi dai commit (date e titoli). Va aggiornato a mano a ogni versione.
- Accesso: premendo Accedi/Registrati la password si sbriciola in particelle (`VanishCanvas`, come "Devouring details sign in" di Skiper UI, che è un campo che si dissolve all'Invio); il valore resta (se l'accesso fallisce la password è ancora lì).
- Pallino (`LiveOrb`, dalla descrizione di "Live Orb": sfera con due occhi a capsula che seguono il dito e sbattono le palpebre; il codice originale non era pubblico): variante Auto (nera sul riquadro chiaro del giro guidato, bianca su sfondo scuro) nel giro guidato; rosso con tre tocchi sulla scheda dove sei già (`BottomNav` `onTriple`), si chiude toccandolo.
- Cosa devono fare il pallino rosso e quello normale: da chiedere a Edoardo (l'ha chiesto lui).
- Prova e2e `test/e2e/run116-effetti.js` (4); vista fallire sulla versione di prima.


## 15/11 (tarda mattina): Enzo, giro guidato a tappe col pallino che vola, replay 2026 col controllo di qualità

- Enzo (richiesta di Edoardo, copione suo parola per parola in `src/logic/enzo.js`, prove `test/unit/enzo.test.js`): tre tocchi sulla scheda dove sei già → foglio di Enzo (`EnzoChat` in `src/ui/guida.jsx`) col pallino rosso. Saluto A/B se c'è un weekend di gara, C se no; risposte su Live Telemetry, Fanta F1, News, Community: mentre parla l'app va nella scheda (`DEMO`) e il pezzo si illumina (se il pezzo sta in basso il foglio va in alto); fuori tema, bug (anche da solo se l'app è offline), chi insiste o scrive troppo; chiudendo dice una frase di congedo. Testo che si scrive veloce (`TypeText`). Risposte dal copione, non da un'AI: niente costi e funziona senza rete.
- Giro guidato nuovo (`AppGuide` in `src/ui/guida.jsx`, tappe `APP_TOUR` in App.jsx, 19): Home, Fanta, Race, Garage, Profilo, Enzo. Ogni tappa apre la sua scheda, il pezzo si illumina, il testo si scrive, il pallino (bianco sul fondo scuro) vola vicino al pezzo e lo guarda (`LiveOrb lookAt`). Le tappe col pezzo che non c'è (es. ospite) si saltano; il riquadro del testo compare solo quando il pezzo è trovato. Tappe Race senza sessione vera: parte la prova diretta (DEMO) e si spegne alla fine (`tourGo`/`tourDone`). Ospite: ultimo passo "Continua a guardare" o "Registrati". Il vecchio `GuestTour` di Benvenuto non si usa più nell'app.
- Prove: `test/e2e/run117-enzo-giro.js` (2); aggiornate (non cancellate) `run89-accesso`, `run109-terminale`, `run116-effetti` al giro nuovo e a Enzo.
- Replay 2026: 13 gare su 20 pubblicate. `tools/openf1_replay.py` `quality()` (prove +3): si pubblica solo se i giri di ognuno tornano (80%) e l'arrivo dai dati è come quello ufficiale (al massimo 25% diverso). Tolte: Ungheria (tracciato sbagliato, giri 0/22), Gran Bretagna, Olanda, Azerbaigian, Città del Messico, Bahrein (arrivo troppo diverso); Monaco non convertita (errore); 2 gare senza giri (mai corse). Per quelle resta il giro per giro.
- Da capire (prossimo passo): perché in quelle gare l'ordine non torna (probabile proiezione sulla pista sbagliata in alcuni punti, es. corsia box o curve vicine).


## 15/11 (12:00): giro guidato che si tocca, ospite col giro, tappe nuove, "03" gara demo

- Richiesta di Edoardo (11:35), prima parte. `AppGuide` (src/ui/guida.jsx): il pezzo acceso si può toccare (fuori dal pezzo i tocchi si fermano con 4 bordi trasparenti); toccandolo resta solo il pallino che galleggia (`data-tour-float`, su e giù piano) e guarda i tocchi, col bottone "Torna al giro"; quando si torna dove si era (vista e scheda, prop `where`) torna il riquadro della stessa tappa.
- Testo che si scrive più piano: giro guidato 45 caratteri al secondo, Enzo 50; Enzo prima di andare via aspetta il tempo di leggere il congedo (fino a 6,5 s).
- Ospite: da Accedi e dall'Entrata parte il giro col pallino (una volta per telefono). Cambiata la vecchia regola (prima solo dall'Entrata): aggiornata `run89-accesso`.
- Tappe nuove in `APP_TOUR` (22): "Il tuo Profilo" (bottone in alto, anche per l'ospite), "Second Screen" (con la gara demo), "B&T Trophies" (nel Profilo).
- Terminale "03" (`secret-codes.js` ACTIONS): gara demo dal 5° giro a 30x (`demoFromLap5`: `startLive` ora restituisce la simulazione; avanti finché il primo è al 5° giro; `setLiveSpeed(30)`; scheda Race). `data-live-lap` sulla scheda della diretta (giro del primo: `st.lap` è vuoto quando la sessione non sa i giri totali).
- Prove: unit `secret-codes` (+03); e2e `run118-giro-tocchi.js` (3); aggiornate `run89-accesso`, `run117-enzo-giro` (tempi).
- Da fare (stessa richiesta): Enzo come palla che galleggia con accanto il testo, che nasce dalla barra in basso; bottone Novità in Home con Dot e Enzo che presentano le novità; codici del terminale aggiunti dall'admin.


## 15/11 (12:30): Enzo è una palla che galleggia, nata dalla barra in basso

- Richiesta di Edoardo (11:35), seconda parte. `EnzoChat` (src/ui/guida.jsx): Enzo è una palla rossa che galleggia (`data-enzo-ball`, 58 px, in basso a sinistra; in alto quando il pezzo da mostrare è nella metà bassa) con accanto il riquadro del testo (`data-enzo`, angolo verso la palla). Attributi di prima tenuti: `data-red-orb`, `data-enzo-dock`, chip, campo, Chiudi.
- Animazione `BarMorph`: al terzo tocco la barra in basso si stacca (i due tappi tondi vanno al centro, il pezzo in mezzo si stringe), diventa un cerchio rosso e vola dove sta la palla (520 ms, solo transform/opacity; niente con riduzione movimento). Al congedo lo stesso al contrario e la barra torna. Mentre c'è Enzo la barra è nascosta (`BottomNav` prop `hidden`). App passa a `EnzoChat` la posizione della barra (`fromRect`) e il colore (`barColor`).
- Prove aggiornate: `run117-enzo-giro` (attese, palla rossa e barra nascosta, barra che torna), `run116-effetti` (attese).
- Da fare (stessa richiesta): bottone Novità in Home con Dot ed Enzo; codici del terminale aggiunti dall'admin.


## 15/11 (13:30): bottone Novità con Dot ed Enzo; codici del terminale dall'admin

- Richiesta di Edoardo (11:35), terza parte. Home: chip "Novità" accanto a Salvati (`data-novita-open`, acceso con
  `data-novita-new` finché non hai aperto l'ultima novità del registro: `NOVITA_KEY` sul telefono, versione = prima
  voce di `CHANGELOG`). Apre `DuoGuide` (src/ui/guida.jsx): Dot (bianco) ed Enzo (rosso) si alternano (`NOVITA_DUO`,
  20 battute con qualche battuta e litigata), ogni battuta apre la sua scheda (`tourGo`) e illumina il pezzo; chi parla
  è più grande e guarda il pezzo, l'altro guarda chi parla; un pezzo che non c'è: si parla lo stesso. Salta, Indietro,
  Avanti, Fine. Solo funzioni vere (le stesse del registro). Nuove voci del registro: Novità con Dot ed Enzo, Enzo,
  giro guidato nuovo.
- Admin, scheda nuova TERMINALE (`AdminTerminalTab`): codice, titolo, messaggio, azione (solo messaggio, video, giro
  guidato, gara demo). Salvati in `shared/bt-terminal-codes` (le regole di Firestore ci sono già: scrivono solo gli
  admin, leggono tutti). `secret-codes.js`: `cleanCustom` (al massimo 30, codice 2-16 lettere/numeri, niente doppioni,
  niente codici di serie), `takenWhy` (dice "c'è già" senza dire quale codice di serie, così il codice admin non si
  scopre), `check(..., { custom })` → `{ kind: "custom", title, say, action }`; i codici di serie e il codice admin
  vincono sempre. I codici dell'admin non sbloccano niente a pagamento. `appdata.js`: tipo `termCodes`.
- Prove: unit `secret-codes` (+3), `appdata` (+1); e2e `run119-novita-codici.js` (4).


## 15/11 (15:00): domande di storia dell'admin aperte, scelta piloti stile chess.com, novità che portano alle funzioni

- Bug grave (Edoardo: "nei sondaggi storici che ho fatto io dice che è chiuso il voto"). Causa, dal documento vero
  `shared/bt-predictions`: la sua domanda era di tipo Scuderia con la risposta già segnata (pitstop più veloce a Las
  Vegas 2023, Red Bull) per la gara di sabato prossimo; una domanda con la risposta segnata risultava chiusa ("Il
  risultato lo segna l'admin") e nessuno poteva rispondere. Ora `BtLogic.predKnown`: risposta segnata prima che la
  sessione cominci (o `hist: true`) = domanda di storia: un tentativo, si vede subito se è giusta, +1 se giusta, badge
  STORIA. A sessione cominciata torna un pronostico chiuso come prima. Spiegato anche nel Pannello (PREVISIONI).
  Prove: unit `logic` (+1), e2e `run120-storia-admin.js` (2; rossa sul codice di prima).
- Scelta del pilota nel Fanta "come su chess.com" (`ChessDriverPicker`): in alto il pilota scelto con la sua frase nel
  fumetto (`src/data/driver-lines.js`, testo di Edoardo, 2 frasi per pilota; toccandolo di nuovo dice l'altra), sotto i
  22 piloti a gruppi per scuderia (11), in fondo "Prendi <pilota> · prezzo". Chi non entra nel budget o è già in
  squadra si guarda (e parla) ma non si prende (`data-pick-off`, lucchetto o spunta sul volto, motivo sopra il
  bottone). Le scuderie restano con la lista di prima (`FantaPicker`). Nelle prove il pilota si prende con
  `pickDriver(p, id)` (helpers): aggiornate run14, run15, run108 (tocco + Prendi; "non si prende" = data-pick-off).
  Prove: unit `driver-lines` (3), e2e `run122-scelta-chess.js` (2).
- Registro delle novità (Profilo): le voci con un posto nell'app sono bottoni (`go` in `CHANGELOG`): aprono la scheda e
  indicano il pezzo per un attimo (`FlashSpot`, anello che si accende quando il pezzo ha smesso di scorrere), o fanno
  partire la funzione (Novità con Dot ed Enzo, giro guidato, Enzo, Archivio, Premium). Prova: `run121-novita-vai.js`.

- Foto più leggere (Edoardo: "le immagini scaricate in qualità inferiore o normale a seconda della dimensione che devono
  ricoprire"). Ogni foto ha due copie leggere: "s" (lato lungo 400 px: miniature della lista, Salvati, chat, copertine
  piccole) e "m" (800 px: ultima notizia in grande, copertina grande Instagram); la foto intera (1080 px) solo nella
  notizia aperta e nell'immagine da condividere. `src/services/imgstore.js`: `IMG_LEVELS`, `imgLevel(larghezza)`,
  `shrinkSize`; `firebase.js`: `loadImage(ref, larghezza)` (telefono → memoria → `shared/img-<id>-s|m` → per le foto di
  prima la copia si fa sul telefono dalla foto intera, una volta, e resta in IndexedDB, ora fino a 200 voci);
  `uploadImage` carica anche le copie; `dropImage` cancella anche quelle. App: `useImageSrc(src, w)`, prop `w` di
  `StoredImg`/`StoredBg`. Le notizie vere hanno tutte foto `fsimg:` (controllato sul documento pubblico).
  Prove: unit `imgstore` (+3), e2e `run123-foto-leggere.js` (2, rossa sul codice di prima), aggiornata `run34-admin`
  (con la foto ci sono anche le due copie).


## 15/11 (16:00): Avanti del giro guidato, modalità TV, giro dopo la registrazione, codici 04-08, manutenzione

- Giro guidato (Edoardo: "se schiacci l'evidenziato, torni indietro e schiacci Avanti, il bottone scompare"). Causa:
  quando il riquadro del testo sta sopra il pezzo acceso, il tocco su Avanti cadeva "dentro il pezzo" e il giro passava
  a esplorare. Ora i tocchi sul riquadro non contano mai come pezzo; mentre si esplora il tasto indietro del telefono
  torna indietro nell'app invece di chiudere il giro. Prova: run118 (+1, rossa sul codice di prima).
- Modalità TV (Profilo, Impostazioni: "Modalità TV: schermo sempre acceso", `bt-tv` sul telefono): lo schermo non si
  spegne finché l'app è aperta. `useKeepAwake` conta chi lo chiede (Second Screen + modalità TV): chiudendo il Second
  Screen lo schermo non si spegne più se la modalità TV è attiva. Prova: run101 (+1).
- Account appena creato = giro guidato, anche se visto da ospite (`tourAfterSignup`). Le prove che registrano un account
  e poi fanno altro saltano il giro con `skipTour(p)` (helpers; bottone Salta = `data-tour-skip`): run10, run16, run31,
  run32, run33, run60. Prova: run31 (+1).
- Codici del terminale (numerazione scelta da Edoardo, nella sua lista c'erano due 06): 04 pubblicazione rapida (apre il
  Pannello sul modulo NEWS), 05 reset forzato (toglie la copia dei dati `bt-sc:*` e le foto in IndexedDB, poi ricarica),
  06 errori dell'app (`src/services/errlog.js`: console.error, errori non presi, rete senza risposta o 5xx, letture e
  salvataggi Firebase non riusciti; ultimi 40 sul telefono), 07 prova notifiche (LocalNotifications tra 3 s; nel browser
  Notification o avviso), 08 interruttore d'emergenza (`shared/bt-flags.maintenance`: chi non è admin vede solo la
  schermata "Box, box: manutenzione", con "Accedi (solo admin)"). 04, 06, 08 solo admin (`admin-only`: "codice
  riservato"). Scheda TERMINALE del Pannello: solo l'elenco dei codici (azioni, codici segreti delle storie, quelli
  aggiunti prima su Firebase che funzionano ancora); il modulo per aggiungerli è tolto. Prove: unit secret-codes (+1),
  errlog (2), appdata (+1); e2e run124 (4), aggiornata run119 (scheda TERMINALE = elenco).
- Lingue (tutta l'app in qualsiasi lingua): rimandate con Edoardo a una sessione nuova con un piano (app da 13.600 righe
  tutte in italiano).
- Trofei (Edoardo: "se clicchi su quelli ottenuti: descrizione e come lo hai ottenuto; animazione più festiva"): nella
  pagina "I miei trofei" le piastrelle si toccano e aprono la scheda del trofeo: vinto = "Vinto il <data>" e "Come
  l'hai vinto: <regola>", coriandoli grandi; da vincere = "Come si vince" e quanto manca, coriandoli piccoli
  (`TpConfetti` in src/profilo/TrofeiPage.jsx, solo transform/opacity, niente con "Rimuovi animazioni"). Anche l'avviso
  "Trofeo sbloccato" ha i coriandoli e la coppa che salta. Prova: run93 (+1).
- `#madebyhuman` in fondo alle scritte piccole (avviso F1 in Home e Profilo, fonte dei prezzi del Fanta): scelta di
  Edoardo, dopo avergli detto che l'app è scritta in gran parte con l'IA (`MADE_TAG`, `madeTag()`).


## 16/11 (11:30): scritta Sector 4 in alto, schede dei feedback veri

- In alto, al posto del logo B&T: la scritta "SECTOR 4" che si rivela (`RevealText` in src/ui/effetti.jsx, ricreato
  dal RevealText di 21st.dev: lettere che salgono una dopo l'altra, poi una copia nel colore dell'app che passa sopra;
  col dito ripassa; solo transform/opacity, ferma con "Rimuovi animazioni"). Restano i tre tocchi (lampeggia) e il dito
  tenuto premuto (Launch control); il colore delle feste è quello della copia che passa (Halloween arancio).
- Scheda Feedback: in cima scorrono in 3D (tre colonne inclinate, ferme col dito sopra) i feedback veri dei tifosi che
  hanno spuntato "Si può mostrare agli altri tifosi" (`public: true`, `name` = nickname, mai l'email). `Feedback.
  listPublic()` (testo di almeno 8 lettere, non nascosti, i più nuovi prima, al massimo 18), `Feedback.hide(id)`
  (admin: "Nascondi" nell'elenco "Feedback mostrati", il feedback resta su Firebase). Con meno di 3 feedback da mostrare
  le schede non ci sono: all'inizio sono vuote, si riempiono man mano che i tifosi dicono sì.
- Prove: unit `feedback` (+2), e2e `run125-feedback-sector4.js` (3); aggiornate run64 (scritta al posto del logo) e
  run79 (colore della festa sulla scritta).

- 16/11 "l'app dice che è chiusa ma non lo è": non era un errore del codice. Su Firebase vero `shared/bt-flags.maintenance`
  era `true` dal 15/11 17:02 (codice 08 scritto da un admin): chi non è admin vedeva la schermata di manutenzione,
  l'admin no (entra lo stesso) e quindi non se ne accorgeva. Ora l'admin vede una striscia rossa in alto ("Manutenzione
  accesa: scrivi 08 nel terminale per spegnerla"). Da fare a mano: scrivere 08 nel terminale da admin (o mettere
  maintenance a false nella console di Firebase). Prova: run124 (+1 controllo).
- Prossimo lavoro consigliato (sessione nuova): accesso con Google nel Registrati (serve la SHA-1 del keystore in
  Firebase e il plugin nativo; passi di Edoardo nella console) prima del caricamento a pezzi (senza misure dei tempi
  sarebbe a occhio).

- 16/11 piano velocità (Edoardo: "app molto più veloce"), non iniziato per fine uso: 1) misurare prima (tempo al primo
  disegno e al primo tocco sul bundle di build, Playwright con CPU rallentata 4x; peso dei pezzi con source-map-explorer);
  2) caricare a pezzi le schermate pesanti con React.lazy (Archivio e mappa del replay, Second Screen, pagina Trofei,
  Pannello admin, terminale), così all'avvio arriva solo Home; 3) rimandare dopo il primo disegno le letture Firebase
  che la Home non usa; 4) rimisurare e tenere solo ciò che fa guadagnare davvero.

## 16/11 pomeriggio: parola che rotola in alto (al posto di SECTOR 4)
- Edoardo: "usa questo codice (RollingText di animate-ui) per la parola sector 4 e fai che cambia". Rifatto senza
  librerie in `src/ui/effetti.jsx` (`RollingText`): ogni lettera vecchia gira in su, la nuova arriva da sotto, una dopo
  l'altra; prima di fermarsi mostra caratteri a caso nel colore accent (per le feste è il colore della festa).
  `ghosts` = tutte le parole invisibili una sull'altra: la scritta occupa sempre lo stesso spazio.
- Parole in `src/logic/header-words.js` (prove: `test/unit/header-words.test.js`): all'apertura giorno di gara
  (RACE DAY / BOX NOW! / RED LIGHT), giorno di qualifica (FULL GAS / POLE POS / TIME ATT), notte 00-05 (NIGHT SHI /
  ROUGH MAP), altrimenti DEEP TECH / ANALYZE / COLD LAP. Giorni dagli orari veri di `circuit-info.json` (weekend) con
  l'ora del telefono; senza orari il giorno della data è gara e quello prima qualifica. Il weekend vince sulla notte.
  Tocco: una motivazionale a caso (LEVEL UP ... PUSH NOW), mai la stessa. Restano tre tocchi e Launch control.
  La parola resta per tutta la sessione (`headerWordNow` in App.jsx): l'intestazione si smonta quando si apre il
  Profilo o una pagina, e tornando non deve cambiare parola.
- Intestazione: la scritta prende lo spazio che resta (`flex 1000 1 0`, max 170 px, `container-type: inline-size`,
  font `min(22px, 15cqw)`); Premium, campanella e profilo non si schiacciano più (prima a 360 px la campanella era
  ovale). Con il badge IN PISTA il Premium mostra solo la stella (aria-label resta).
- Prove: nuova `test/e2e/run126-rolling-word.js` (6); aggiornate run125, run64, run79 (leggevano SECTOR 4 / `.rt-o`).
- Suite completa (16/11, JOBS=2): 172 file, 169 verdi. Le 3 rosse erano prove vecchie, ora verdi da sole:
  `run50-colori` (da ospite parte il giro guidato, che dal 15/11 riprende dopo l'accesso e porta in Home: la prova lo
  salta con skipTour), `run70-sistemazioni` (Garage a icone dall'8/11: i nomi si leggono nella vista lista, come
  run20/22/23/69), `run76-richieste-29-10` (il file del sito ha già la gara del weekend; la prova è al sabato e ora le
  dà il file senza quella gara). Le due "DA FARE" del 14/11 sono chiuse.
- Da sapere: in Firestore `shared/bt-flags.maintenance` è ancora `true` (dal 15/11 17:02): sul sito e nell'app chi non
  è admin vede "BOX, BOX: MANUTENZIONE". Va spenta (codice 08 da admin) prima di mandare l'AAB in revisione su Google Play.

## 21/11: blocco app (codice 08) che si sbloccava solo su quel telefono; SECTOR 4 di serie
- Bug (Edoardo: "se viene sbloccata è solo momentanea su quel telefono"): `shared/` si scrive con `{merge:true}` e
  `cleanFlags` toglieva `maintenance` quando era spenta, quindi spegnendo con 08 su Firebase restava `true`; il telefono
  dell'admin la vedeva spenta fino al riavvio. Ora `KINDS.flags.to` scrive sempre `maintenance: true|false`
  (`src/services/appdata.js`). Prove: unit appdata (codice 08 spento) e `run124` (08 con manutenzione accesa la spegne
  su Firebase, un altro telefono vede l'app aperta), rossa prima della correzione.
- Su Firebase oggi `shared/bt-flags.maintenance` è ancora `true` (dal 15/11): con la versione nuova (sito o APK nuovo)
  basta scrivere 08 da admin una volta. Le versioni vecchie leggono soltanto il valore, quindi si aprono anche loro.
- Scritta in alto (Edoardo: "le scritte devono comparire solo quando si clicca su Sector 4, e dopo poco tornare a
  Sector 4 con la stessa animazione"): di serie SECTOR 4; il tocco fa rotolare una parola a caso tra quelle del momento
  (gara, qualifica, notte, giorno normale) e le motivazionali; dopo `SHOW_MS` (3 s) torna SECTOR 4 rotolando; ogni tocco
  fa ripartire il tempo. Tolta la parola fissa per la sessione del 16/11 (`headerWordNow`). Prove: unit header-words,
  `run126` (7), run125 e run64 di nuovo su SECTOR 4.

## 21/11: codici promo da 6 cifre
- Edoardo: codici promo con l'animazione del video "Digit Spin" e tempi "Smooth" (stagger 65 ms, 260 ms ease-out,
  scheda a molla ω0 16 ζ 0.62); l'admin li scrive su Firebase. Premio (sua risposta): Funzioni Pro per X giorni + un
  trofeo, codice valido solo per un account. Il Premium vero non si regala coi codici (regole Play, prompt-1-sector4).
- Logica `src/logic/promo.js` (prove `test/unit/promo.test.js`): SHA-256 in JS, `emailKey`, `cleanPromo`, `redeem`
  (formato / ospite / nessuno / altro / usato), `newCode` (6 cifre, non comincia con 0), `addCode`, `dropCode`.
- Firebase: `shared/bt-promo` = `{ codes: [{ code, to: sha256(email), days, at }] }` (KINDS.promo, `lazy`: non si legge
  all'avvio, solo quando si scrive un codice o l'admin apre PROMO; `eagerKinds` in appdata). Nell'account
  `app2.promo = { until, used }`. `isPremium` (= Funzioni Pro) ora è `isPaid || adPro || promoPro`.
- Trofeo nuovo "Codice scritto" (id `codice`, dopo "Il mio casco", evento `promo`); non conta per "tutti i trofei =
  Premium" (`NOT_FOR_ALL` in trophypro). Interpretazione mia di "+ al trofeo Il mio casco codice scritto".
- Interfaccia: `src/ui/promo-code.jsx` (PromoCodeInput), `PromoSheet` in App.jsx (Profilo → Codice promo, con
  "Pro fino al ..." quando attivo), Pannello Admin → PROMO (`AdminPromoTab`: email, giorni, codice proposto, CREA,
  lista, cancella; a chi è ogni codice lo ricorda solo il telefono dell'admin, `bt-promo-notes`).
- Corretto anche: tasto in alto e scheda Premium del Profilo ora usano `isPaid`: col video o col codice non dicono più
  "Sei B&T Premium" (prima col video sì).
- Prove: nuova `run127-codici-promo` (5), unit promo, trofei, trophypro, appdata. `data-pro="on|off"` sul contenitore
  dell'app (invisibile) dice se le Funzioni Pro sono attive: lo leggono run76 (video) e run127 (codice), visto che il
  tasto in alto non lo dice più.
- Suite completa 21/11 (JOBS=2): 174 file, 171 verdi; run33 e run71 rossi solo sotto carico (da soli verdi: 22/22 e
  9/9), run76 aggiornata per il tasto in alto e verde (8/8).
- Per Edoardo: Privacy Policy da aggiornare (codici promo: impronta dell'email nel documento dei codici, codici usati
  nell'account). Regole di Firestore: `shared/bt-promo` deve essere scrivibile solo dagli admin, come gli altri shared.

## 21/11: Trackside di I Built Things dentro l'app
- Edoardo: "come integrare e rendere parte dell'app https://ibuiltthings.com/trackside", poi il video del sito e
  "ho tutti i permessi da I Built Things". Il sito (di Riska) è un'app 3D del solo GP di Singapore: mappa notturna con
  le tribune e i prezzi, settori, fila e sedile, vista in prima persona dal posto, link ai biglietti ufficiali.
  Nessun codice pubblico: da qui il sito non si raggiunge (filtro di rete), si è capito dal video.
- Fatto: `TracksideScreen` (App.jsx, accanto a CircuitScreen): il sito in un iframe a tutto schermo, SubHeader col
  nostro Indietro, credito "Trackside è di I Built Things (Riska), nell'app con il suo permesso", "APRI FUORI"
  (`openUrl`: browser dell'app su Android). Si apre dal Garage (Tracciati, piastrella `trackside` con icona nuova) e
  dalla pagina del circuito di Marina Bay (`TRACKSIDE_CIRCUIT = "sg-2008"`).
- Prove: nuova `run128-trackside` (2, col sito sostituito da una pagina finta); run70 conta 12 giochi.
- Da provare sul telefono (non si può da qui): che il sito si veda nel riquadro (se il sito vieta i riquadri, resta
  vuoto: allora "APRI FUORI", o chiedere a Riska di permetterlo), la grafica 3D e il link "Buy on the official site".
- Per Edoardo: Privacy Policy, contenuto di un sito terzo dentro l'app (Trackside).
- Più avanti, se Riska dà il codice o i modelli 3D: rifarlo dentro l'app (senza riquadro) e collegarlo al resto
  (salvare il proprio posto, vista dal posto nel replay).

### 21/11: Quadrante dei box nel Replay (piano claude/multiviewer-in-sector4.md, passi 1-3)
- `src/logic/pit-dial.js` (prove `test/unit/pit-dial.test.js`, 12): tempo perso ai box misurato sui pit veri della
  gara (crescita del distacco dai rivali vicini che non si fermano), stima del rientro (posizione, davanti/dietro,
  aria libera > 2 s), quadrante (auto sul giro in tempo), stima principale che segue la bandiera (SC → tempo perso
  con la SC; rossa → niente), prova sui pit veri `node tools/pit-dial-backtest.js [lead] [chiave]`.
- Risultato sui 417 pit 2026 (394 normali + 23 di massa a parte, Monza giro 3): rientro esatto 56%, ±1 78%;
  da solo ai box 80% / 96%; con altri ai box nello stesso momento 41% / 67%. "Resta dov'è" indovina il 23%.
- Con la SC misurato 0,87-0,89 del tempo normale (Spa, Suzuka, Shanghai): SC_FACTOR 0,88 (era 0,5 a stima, sbagliato).
- Scoperto: nei file il tempo del pit (date di OpenF1) è l'USCITA dalla corsia. Il badge BOX del Replay si accendeva
  dopo l'uscita: ora da t - durata a t (`track-replay.js`, prova aggiornata in track-replay.test.js).
- App: nel Replay sulla mappa interruttore Mappa | Box (`PitDialView`, `dialPlace`); cartello della bandiera sopra la
  mappa. Prova `test/e2e/run129-quadrante-box.js` (3, São Paulo e Suzuka veri).

### 21/11: Contagiri nel Ghost Lap (piano claude/multiviewer-in-sector4.md)
- `src/logic/contagiri.js` (prove `test/unit/contagiri.test.js`, 5): lettura (velocità, gas, freno 0/1, marcia),
  angoli 0-360 km/h su 270°, archi SVG, archi dei pedali, compatto sotto i 140 px.
- App: `Contagiri` (misura il suo riquadro con ResizeObserver) sotto la lettura del grafico della velocità e nel
  replay 2D della curva, per il pilota A e B. Niente giri motore né DRS (il dato non c'è). Prova
  `test/e2e/run130-contagiri.js` (3): numeri uguali alla lettura e alle etichette delle macchine, compatto a 320 px.

### 21/11: Quadrante dei box anche nella gara in diretta (Edoardo: "falli anche e soprattutto per la live gara")
- `src/logic/pit-dial.js`: `liveLosses` (tempo perso ai pit della gara in corso dai distacchi di OpenF1, come nel
  Replay: crescita del distacco dai rivali che non si fermano, solo quando il pilota è fuori da 15 s), `liveModel`
  (gara → pista nei replay 2026 → mediana 2026 22,7 s scritta come stima; tabella da `node tools/pit-loss-table.js`),
  `liveDial` (posizione sul giro dai metri della diretta, rientro tra chi è a pieni giri), `rejoinFor` in comune col
  Replay. Prove `test/unit/pit-dial-live.test.js` (4).
- `services/openf1.js` espone `tOf` e `flagAt` della sessione.
- App: nella scheda della diretta (solo gara e sprint) interruttore Mappa | Box; `LivePitDial` con la fila di sigle per
  scegliere il pilota (44 px). Nel Replay resta Mappa | Box per tornare alla mappa. Sigle in pila sul cerchio (sotto
  10° l'una dall'altra la seconda va fuori). Prova `test/e2e/run131-quadrante-diretta.js` (Baku 2026 vera).
- Da sapere: nella fixture di Baku i distacchi sono a campione (ogni ~2 min), troppo radi per misurare i pit: lì vale la
  mediana 2026. In diretta vera OpenF1 li manda ogni ~4 s.
- Non fatto: il quadrante nella mappa a tutto schermo (Ingrandisci).

### 21/11: Pioggia a breve in Race → Meteo (piano claude/multiviewer-in-sector4.md, al posto del radar)
- `src/services/meteo.js`: `shapeForecast` tiene la direzione del vento (`dir`, anche nella funzione su Vercel
  `api/meteo.js` al prossimo deploy); `shortTerm` = prossime 6 ore (voci di un'ora), freccia verso dove soffia il
  vento, riga dell'ora in cui parte una sessione, visibile solo nei giorni della gara (sessione entro 24 ore o
  iniziata da meno di 3). Prove in `test/unit/meteo.test.js` (prova dell'ora intera aggiornata con `dir`).
- App: riquadro "PIOGGIA A BREVE · PROSSIME 6 ORE" sopra le previsioni del weekend. Niente probabilità di pioggia (il
  formato compact di MET non la dà). Prova `test/e2e/run132-pioggia-breve.js` (2).

### 21/11: Race Trace nel Replay (piano claude/multiviewer-in-sector4.md)
- `src/logic/race-trace.js` (prove `test/unit/race-trace.test.js`, 3): distacco dal primo a ogni traguardo, una linea
  per pilota, fino all'istante del replay; giri del pit. Tabella calcolata una volta per gara.
- App: nel Replay sulla mappa l'interruttore è Mappa | Box | Distacchi; `RaceTraceView` con scala fino al distacco del
  10° (o del pilota scelto) tra 20 e 150 s, linee oltre la scala tagliate in basso, pallino ai pit, pilota scelto in
  evidenza. Prova nuova in `test/e2e/run129-quadrante-box.js` (punti uguali al calcolo).

### 21/11 pomeriggio: Codice promo sotto "Offrici un caffè" e a-capo brutti
- Profilo: la riga "Codice promo" subito sotto "Offrici un caffè" (righe con `data-profile-row`, prova in run127).
- A-capo: regola generale in `App.css` (`text-wrap: pretty` sui testi, `balance` su titoli e bottoni, su tutto `body`
  perché la pagina Premium sta fuori da `#root`). Una riga sola per: punti delle classifiche ("186 pt"), conto alla
  rovescia della squadra Fanta, "SEGUICI SU INSTAGRAM" ed "ESPLORA IL CIRCUITO" (testo che si adatta al bottone),
  intestazioni del Fanta, "Settori stimati", numeri corti delle caselle del circuito. Righe del Profilo: il nome resta
  intero, la scritta grigia si accorcia coi puntini. Premium: "funzioni Pro" invece di "funzioni Pro accese".
- Strumento `node tools/wrap-scan.js` (320/360/390 px, elenco in /tmp/bt/wrap-scan.json) e prova fissa
  `test/e2e/run133-a-capo.js` (360 e 390 px: zero a-capo brutti), misura comune in `test/e2e/wrap-lib.js` (esclusa
  dalla suite in test/all.sh). A 320 px restano 5 etichette di 2-3 parole su 2 righe bilanciate.

### 21/11 sera: ritocchi a-capo
- Fanta: conto alla rovescia "Chiusura squadra" e intestazioni ("PREVISIONI AVANZATE") tornati com'erano (Edoardo:
  "quella nel Fanta era messa bene").
- Accesso: "Bentornato su Sector 4" con "Sector 4" sempre insieme (prima il "4" finiva da solo sotto); idem nei Termini.

### 21/11 notte: Collega PC (schermo grande col QR) e PC + telefono insieme
- Grafiche di Edoardo: "B&T: Collega PC" (QR, codice, telecomando, scaduto) e "B&T: Second Screen PC" (pannelli).
- PC: `bt-app-2.vercel.app/schermo` (rewrite in `vercel.json`) o `/?schermo` → QR + 6 cifre, codice nuovo ogni 2
  minuti (`PcWaitScreen`, QR senza librerie in `src/logic/qr.js`, uguale a python qrcode: `test/unit/qr.test.js`,
  dati in `test/fixtures/qr-python.json` da `tools/qr-fixture.py`). Collegato: `PcDashboard`, pannelli in 3 colonne
  (mappa, classifica, quadrante dei box, telemetria, meteo, radio, gomme, chat, B&T Trophies, direzione; si possono
  aggiungere settori, insights, voto) con i dati veri del Second Screen; grafiche pensate a 960 px e ingrandite con la
  finestra (`zoom`). Sul PC: "Modifica" accende/spegne/sposta i pannelli e sceglie il pilota della telemetria, un clic
  su un pannello lo ingrandisce. Se il Pro del telefono non c'è: `PcProScreen`.
- Telefono: Profilo → "Collega PC" (`PcLinkSheet`): presentazione, lettore QR di Google (plugin
  `@capacitor-mlkit/barcode-scanning`, nessun permesso della fotocamera, `barcode_ui` nel manifest da
  `scripts/prepare_android.py`) o tastierino delle 6 cifre; "Codice scaduto" se il PC non risponde in 15 s;
  telecomando: stato del PC, pilota in primo piano, pannelli accesi in ordine (frecce) e spenti, Scollega. Funzione Pro
  (`proGate("ss")`). Dal sito con `?collega=<cifre>` collega subito.
- Collegamento in `pair/<cifre>` (`src/logic/pair.js`, prove `test/unit/pair.test.js`, 11): il telefono scrive
  proprietario, Pro, nome, pannelli, scelte, orologio del Replay; il PC legge ogni 2,5 s e risponde con
  `pc = { seen, n, ua }` (niente confronti tra gli orologi dei due); il telefono legge ogni 4-6 s (solo a schermo
  acceso) e prende le scelte fatte sul PC se nei 6 s prima non ha cambiato niente lui. Replay: il PC segue punto e
  velocità della sessione rivista sul telefono.
- Prova `test/e2e/run134-schermo-pc.js` (7): attesa e QR, collegamento col tastierino, pannelli scelti dal telefono,
  uso insieme (Modifica sul PC arriva al telefono, pannello grande), QR col plugin, QR di un altro sito, codice che
  nessun PC mostra, senza Pro. Le pagine che aspettano vanno in primo piano (Chrome rallenta i timer delle schede dietro).
- DA FARE A MANO (Edoardo): pubblicare in Firebase le regole nuove di `docs/firestore.rules` (blocco 8, `pair/`),
  sennò il collegamento dà "permessi mancanti".

### 22/11 notte: lettore QR dentro l'app, PC che resta collegato, NFC e inviti in lega
- Richiesta di Edoardo: lettore QR dentro l'APK con la grafica "Scansiona" e il consenso alla fotocamera; il PC resta
  collegato se si chiude la pagina; collegamento anche con l'NFC, anche per far entrare gli amici nella propria lega
  (grafiche N1-N8 in "B&T: Collega PC").
- Lettore QR: `CamScan` (passi avvio, consenso, negato, scan, ok, niente) col plugin
  `@capacitor-mlkit/barcode-scanning` (`startScan` con la fotocamera dietro la pagina trasparente, classe `bt-cam`),
  permesso CAMERA nel manifest; senza `startScan` usa il lettore di Google, sul sito `getUserMedia` + BarcodeDetector.
  Lo usano "Collega PC" e gli inviti.
- PC: `local` `bt-pc-screen` col codice; riaprendo la pagina "RICOLLEGO IL TELEFONO…" e torna collegato
  (`usePcScreen`, stato "riprendo"). Prova in `run134` (ricarico).
- Inviti in lega: link `https://bt-app-2.vercel.app/?lega=BT-XXXX&n=<nome>&da=<chi invita>` (`src/logic/invite.js`,
  `test/unit/invite.test.js`, 3). `LegaNfcSheet`: hub NFC (N1, Profilo → "NFC: avvicina e fai", solo nell'APK),
  "Entra in una lega" (N2, lettura NFC), "Inquadra l'invito" (lettore QR), "Invita in lega" (N4, da FANTA → Invita amici:
  scheda della lega, il telefono fa da NFC col link, Condividi il link, Mostra il QR), invito (N5, "INVITO DA …",
  Entra nella lega / Non ora), "Sei nella lega" (N6). FANTA → "Entra con un codice" mostra anche "Avvicina i telefoni
  (NFC)" e "Inquadra il QR". Il sito aperto da un invito senza account tiene l'invito (`bt-inv`) e lo riapre dopo
  l'accesso (le leghe si leggono solo con l'accesso).
- NFC nativo: plugin `BtNfc` scritto da noi (`resources/android-nfc/`: `BtNfcPlugin.java`, `BtHceService.java`
  emulazione di un tag NFC Forum Type 4 col link, `apduservice.xml`), messo da `scripts/prepare_android.py` (copia
  col package giusto, `registerPlugin`, permesso NFC, servizio, filtro NDEF_DISCOVERED per i link del sito: toccando
  un telefono che presta l'invito, Android apre l'app). Il link si toglie dall'NFC quando l'app va in pausa.
- Non fatti (deciso): PC con l'NFC (nei browser del PC l'NFC non c'è: Web NFC solo Chrome per Android; il PC resta
  col QR e le cifre); N7 "Aggiungi un tifoso" (non c'è un sistema di amici).
- Prova `test/e2e/run135-nfc-lega.js` (8, BtNfc e BarcodeScanner finti): Invita amici (NFC col link, QR uguale al
  link), entra col tocco, link sul sito senza account, QR con consenso, fotocamera negata, senza NFC o NFC spento,
  app aperta da Android col link, sul sito niente NFC.
- DA PROVARE A MANO (Edoardo, due telefoni Android con l'APK nuovo): NFC acceso su tutti e due; uno apre FANTA →
  Invita amici, l'altro Profilo → NFC → Entra in una lega, schiena contro schiena. L'NFC qui non si prova: solo la
  compilazione su GitHub.
- Verificato 22/11 mattina: unit pair 11, qr 5, invite 3; e2e run135 8/8, run134 7/7, run14 31/31, run17 18/18,
  run101-tv 2/2, run118 4/4, run127 5/5, run133 2/2. APK di prova d066316 costruito senza errori. run134 "scrive le
  6 cifre" è fallito 2 volte su 5 (il telefono va su "Codice scaduto"), da solo passa: in caso di errore ora stampa
  il documento `pair/` e gli errori delle pagine.
- Revisione del plugin NFC (a occhi nuovi): nessun errore di compilazione; corretti: NDEF già letto da Android preso
  subito (telefoni che si staccano in fretta), vecchio invito non riaperto dalle app Recenti, servizio NFC preferito
  mentre si presta il link (niente scelta dell'app), limite sui byte veri del link (accenti ed emoji), MLe del CC nei
  tag veri; nell'app lo stato dell'NFC si rilegge tornando dalle impostazioni. Non fatto: record AAR (manderebbe chi
  non ha l'app al Play Store invece che al sito).

### 22/11 mattina: idee proposte (non ancora decise da Edoardo)
- Processo alle idee nel documento di progetto `claude/prossime-idee.md` (claude.ai, progetto "B&T App"). In ordine:
  riepilogo personale "La tua stagione 2026" da condividere su Instagram prima dell'ultimo GP (6/12); misure d'uso con
  Firebase Analytics (oggi nell'app non ce ne sono); widget Android "Prossimo GP"; modalità fuori stagione. Traduzione:
  solo inglese e solo se le misure mostrano utenti stranieri.
- Prossima azione: aspettare la scelta di Edoardo. NFC ancora da provare da lui con due telefoni.

### 22/11 pomeriggio: schermo sempre attivo, Notifiche, Profilo pubblico e casco coi design nuovi
- Second Screen: icona del sole (senza scritta) per "Schermo sempre attivo"; la prima volta si apre `AwakeInfo`
  (cos'è, cosa fa, "Nessun rischio..." in piccolo), in orizzontale come lo stage del Second Screen. Prima lo schermo
  restava acceso da solo: ora solo con l'icona (`local` `bt-ss-awake`, `bt-ss-awake-seen`).
- Profilo: "Collega PC" subito sopra "Codice promo"; `ScrollFadeCol` (sfumatura sopra e sotto solo quando c'è altro,
  righe `[data-sf]` che al bordo si rimpiccioliscono e sbiadiscono; niente blur per la regola delle animazioni).
- Notifiche col design "B&T: Notifiche": titolo grande, filtri per i tipi veri (B&T, Preferiti, Feedback), Oggi /
  Ieri / Prima, pallino rosso, vuoto "Tutto tranquillo", impostazioni con notizie su scuderia e pilota + Promemoria,
  Novità da B&T e Avviso a metà gara (spostati dal Profilo), ore di silenzio 22-08 (vere, dei promemoria). Senza
  rete la pagina Notifiche mostra solo SENZA RETE. Non fatti: scorri per silenziare, ore di silenzio modificabili,
  "al massimo una al giorno", tipi Lega e Amici (l'app non li manda).
- Profilo pubblico col design: casco nel cerchio coi colori della scuderia, #scuderia #pilota, Segue F1 e Tipo fan
  (toccandoli si apre "Su di te"), preferiti grandi, salvati "Solo tu", nascita "Non lo vede nessuno". "Modifica
  profilo": visibile o nascosto per Segue F1, Tipo fan, Scuderia, Pilota (`pubHide` nei dati dell'account, nuova
  chiave in `USER_KEYS`); i campi nascosti non partono col profilo della chat, "Segue F1" sì (`p.y`, compat.profOf).
  Scheda di chi apri dalla chat: stessa grafica, "Trofei ottenuti" a piastrelle, "Tutti i N trofei".
- Casco col design "B&T: Modifica casco": schede Colori (Base, Disegno 1, Disegno 2), Disegno (piastrelle e numero),
  Visiera e finitura; poi la pagina "Casco salvato" (Fatto, Modifica ancora).
- Prove aggiornate (non tolte): run59, run61, run69, run85, run88, run101-tv, run103, run127, run72, run76;
  nuova run136 (6). Verificato: unit appdata 35; run136 6/6, run59 4/4, run61 3/3, run69 6+1 saltata, run85, run88
  7/7, run101 2/2, run103 3/3, run127 5/5, run72 9/9, run76 8/8, run16 12/12, run31 12/12, run60 3/3, run10 8/8,
  run50 6/6, run30 5/5, run112 3/3, run134 7/7 (una volta "lettore di Google" fallito, da solo passa).

## 22/11 pomeriggio: ore di silenzio col righello, Schermata Feedback, ELO e trofei veri, avatar nel profilo
- Ore di silenzio: la riga in Notifiche > impostazioni si tocca (data-quiet-open) e apre QuietSheet: prima l'inizio,
  poi la fine, col righello RulerSlider (passi di 15 minuti, trascina con slancio, tastiera). Si salva in
  notifPrefs.quiet {from, to} (minuti, ora di Roma); src/services/reminders.js usa quietOf (inizio = fine: nessun
  silenzio; valori strani: 22-8). Prove: test/unit/quiet-hours.test.js, run137.
- Feedback (grafica "B&T: Schermata Feedback"): pagina intera FeedbackModal con Scrivi (Idea, Problema col "dove",
  Complimento con le faccine e "Mostra nelle recensioni", Altro; screenshot rimpicciolito nel documento, max 350 KB;
  info del telefono facoltative), Ricevuto (Inviato, Arrivato: fatto; Letto dal team: in attesa), Le tue segnalazioni
  (Feedback.listMine: con l'account per email, da ospite gli id salvati in bt-fb-mine; stato ricevuto/lavoro/letto
  solo se l'admin scrive status nel documento: non c'è ancora una schermata admin per farlo) e Recensioni con 4 colonne
  che scorrono in 3D (codice di Edoardo). Dalla notifica "Dicci cosa ne pensi" si apre su Complimento.
  Categorie vecchie (generale, bug, live, design) restano per leggere i feedback di prima.
- Profilo pubblico mio: tolti #scuderia #pilota; avatar TeamBadge e Headshot del Fanta (data-pub-avatar).
- Profilo veloce della chat: data di ogni trofeo (p.wa) e card "ELO FantaF1" (fantaElo dell'utente, in
  fanta/profilo-<aid>.elo, solo se ha almeno un GP).
- Prove: run137 (nuova, 4), run33/run52/run125 aggiornate alla nuova schermata (nessuna tolta), unit feedback 10,
  profiles 6. run33 "dopo 5 accessi" è a tratti rossa anche su HEAD prima di queste modifiche (da guardare).

## 22/11 sera: entrando in una lega si vede subito (niente uscire e rientrare)
- Causa (riprodotta in run138): entrando nel FANTA le leghe si rileggono; se quella risposta arrivava dopo l'ingresso in
  una lega, rimetteva l'elenco vecchio e la lega nuova spariva fino al riavvio. Ora vale solo l'ultima rilettura
  (leaguesSeq in App.jsx; entrare o uscire da una lega fa scadere quelle in corso).
- "Vai alla classifica della lega" dopo l'invito (NFC, QR, link) apre quella lega (FantaScreen focusLeague), non la prima.
- Prove: test/e2e/run138-nfc-lega-dati.js (3: lettura NFC, codice con risposta lenta, app aperta da Android col link);
  test/fake/fake-firebase.js: fake.slowOnce rallenta la prima lettura di un documento. Leghe: run135, run14, run15,
  run63, run92, unit fantaleague verdi.
- NFC "non riesco a leggerlo" (telefono dell'amico che invita, il mio che legge): non visto qui, solo sul telefono.
  Edoardo dice che poi ha funzionato; se torna, leggere il messaggio vero del plugin (nfcError.message).

## 22/11 sera (2): niente NFC nel Profilo, recensioni 3D anche con una sola
- Tolta la riga "NFC: avvicina e fai" dal Profilo (Edoardo). La lettura NFC resta da FANTA > Entra con un codice >
  Avvicina i telefoni (NFC); invitare da "Invita amici". La vista "hub" di LegaNfcSheet non ha più un ingresso.
- Recensioni 3D: prima il muro compariva solo con almeno 3 recensioni mostrabili (per questo "non si vedevano"); ora
  basta una (si ripete). La propria, appena mandata con "Mostra nelle recensioni", compare subito. Con testo sotto 8
  caratteri non si mostra (MSG_MIN in feedback.js): ora lo dice sotto l'interruttore.
- Prove: run137 (5), run135 (8, aprono la lettura da FANTA), run138 (3), run125 (3, admin aggiornata) verdi.

## 22/11 sera (3): Colori, icona e avvio (grafica "B&T: Colori, icona e avvio")
- Profilo > Personalizza l'app > "Colori, icona e avvio" apre LookScreen (al posto di ThemeSheet): Colori (ANTEPRIMA
  solo dopo aver cambiato colore), Icona dell'app (anteprima e "Applica icona" solo se la scelta è cambiata), Animazione
  d'avvio ("Vedi anteprima" solo se la scelta è cambiata), anteprima a tutto schermo.
- look = { icon, boot } sul telefono (bt-look) e nell'account (USER_KEYS "look", anche PHONE_KEYS).
- Icone: classica (quella di sempre, resources/icons), logo, light, auto, d3, track, e "Scuderia del cuore" = l'icona
  della scuderia preferita (racingbulls ... ferrari). Immagini di Edoardo in tools/icon/alt, risorse con
  tools/icon/make-alt-icons.py in resources/app-icons e public/app-icons. Android: ogni icona è un activity-alias
  "<package>.BtIcon_<id>" (scripts/prepare_android.py toglie LAUNCHER da MainActivity), plugin BtIcon
  (resources/android-icon/BtIconPlugin.java): available(), set({ id, now }). "Applica" cambia subito; scuderia nuova o
  8 agosto: al prossimo passaggio in secondo piano. Icona 17 (8 agosto, id "agosto"): manca l'immagine, basta metterla in
  tools/icon/alt/agosto.png e rifare le risorse. Prova: test/unit/prepare-android-icons.test.js (progetto finto).
- Avvii (dal secondo avvio): pit (il caricamento di sempre), mercurio, trasparente, liquid (su bianco con l'icona
  Light: video al negativo con hue-rotate), sunshine. Video di Edoardo in public/splash/anim-<id>.webm (+ .jpg). AnimSplash:
  il video una volta, se l'app è pronta va via (tocco per saltare), altrimenti il caricamento di sempre. Manca l'avvio "N"
  collegato all'icona 3 (Edoardo lo manda).
- Da provare sul telefono: cambio icona (alcuni launcher chiudono l'app; con l'aggiornamento l'icona sulla home può
  sparire e va rimessa dal cassetto delle app, perché MainActivity non è più l'attività del launcher).
- Prove: run139 (7), run50 aggiornata (6), unit appdata (35), prepare-android-icons (5).

## 22/11 sera (4): avvio "Motore", "Attuale" al posto di Pit Exit Launch, muro recensioni a tutta pagina
- BOOT_ANIMS: "pit" ora si chiama "Attuale" (le 6 luci, il caricamento di sempre); nuova "motore" (public/splash/anim-motore.webm, video di Edoardo).
- Recensioni: il muro 3D riempie lo spazio fino a "Scrivi la tua recensione" (height "fill").
- Audit 6 trappole (prompt di Edoardo): font esterni nessuno; analytics nessuno; marketing: le "novità da B&T" vanno
  verificate come scelta esplicita; età: c'è la data di nascita (minori: annunci non personalizzati) ma manca il
  consenso del genitore sotto i 14 anni; recesso: c'è "Gestisci abbonamento" (Google Play) nel Premium; foto: solo admin
  e screenshot dei feedback (non pubblici). Da far vedere a un avvocato.
- Prova completa (test/all.sh) fermata a metà per i token: da rifare. Verdi: run139 (7), run137 (5), run125 (3), run50 (6).
- Da fare: immagine dell'icona 17 (8 agosto) e avvio "N" collegato all'icona 3 (li manda Edoardo).

## 22/11 notte: risultati come notifiche (non notizie), permesso notifiche solo col tocco
- Edoardo: le notizie automatiche coi risultati (8/11) "non come news": ora sono notifiche (src/logic/auto-news.js
  resultNotifs; App: resNotifs, calcolate sul telefono, niente su Firebase). Qualifica → tocco: pagina Race, scorre alla
  griglia di partenza ([data-start-grid], c'è solo dopo la qualifica). Sprint → pagina Race. Gara → Replay di quella gara
  (archivio, Premium; ArchiveScreen initRound apre la gara e subito il replay, mappa se c'è il file, se no giro per giro;
  se i dati di quella gara non sono ancora nell'app si apre l'elenco). Lette dopo "Segna tutte come lette" o al tocco
  (bt-res-read sul telefono). Dalle Notizie le notizie automatiche sono sparite (autoNews resta, la usa resultNotifs).
- Permesso notifiche: finire un giro di Pit Swipe non chiede più niente da solo (Edoardo: "solo quando ce n'è bisogno");
  a fine giro c'è "Avvisami quando c'è il prossimo mazzo" (data-ps-remind): chiede il permesso e programma i promemoria.
  Restano: accendere i promemoria nelle impostazioni delle notifiche, la prova Premium. I plugin (LocalNotifications,
  FirebaseMessaging) non chiedono niente da soli (controllato anche il sorgente del plugin FCM).
- Prove: unit auto-news (6), run99 (5), run85 promemoria (2, aggiornate al tocco), run100, run102, run103, run136,
  run137, run10-run19 verdi. La prova completa non è stata rifatta.

## 22/11 notte (2): replay anche la domenica sera
- Replay delle gare: è già automatico per tutte le gare dell'anno finite (tools/openf1_replay.py prende da OpenF1 ogni
  gara con date_end passata). Las Vegas mancava solo perché il workflow girava lunedì e martedì alle 6:17 UTC: aggiunta
  la corsa della domenica alle 21:17 UTC (.github/workflows/replay-f1.yml) e lanciato a mano il 22/11.
- 22/11 notte, TROVATO: GitHub fa partire da soli (cron e "Run workflow") solo i workflow che sono sul ramo principale
  (main). Su main ci sono apk-prova, dati-f1 e social; replay-f1.yml e archivio-f1.yml no.
- 29/11: la lista "da fare più avanti" del 22/11 (box in diretta, funzioni per le gare appena corse, ordine degli
  elementi delle pagine, workflow su main) cancellata su richiesta di Edoardo.

## 22/11 notte (3): suoni delle notifiche
- Suoni di Edoardo in resources/sounds (copiati in res/raw da scripts/prepare_android.py): bt_news.ogg (fruscio F1, 3 s)
  per le notizie in generale, bt_gara.ogg (avvitatore del pit) per inizio e metà gara.
- Canali Android nuovi col suono (src/services/reminders.js CHANNELS, ensureChannels con LocalNotifications):
  "bt-news" (push del team, giro di Pit Swipe, prova Premium) e "bt-gara" (sessioni che partono, metà gara). Push:
  api/push.js manda su "bt-news"; push.js non crea più il canale (senza suono). Il vecchio canale "bt-novita" resta nelle
  impostazioni del telefono finché non si reinstalla.
- Da controllare: licenza dei due suoni (nomi da Freesound: se CC-BY serve citare l'autore nei crediti).
- Prove: unit notif-sounds (4), push-api (6), push-client (3), half-notify, halfway, trial-reminder, quiet-hours.

## 22/11 notte (4): suoni invertiti
- Edoardo: "dovevi fare il contrario". Ora bt_news.ogg = avvitatore del pit (1,27 s) per le notizie in generale,
  bt_gara.ogg = fruscio F1 (3 s con sfumata) per inizio e metà gara. Nomi dei file e canali uguali: chi ha già
  installato l'APK di prima sente subito i suoni giusti (il canale punta al file per nome).
- Prova unit notif-sounds controlla anche le durate (avvitatore corto, fruscio lungo).

## 22/11 notte (5): crediti dei suoni
- Profilo → Info su B&T (ABOUT_TEXT in src/App.jsx): "Suoni delle notifiche da Freesound.org, licenza CC BY:
  avvitatore del pit “air impact wrench” di sevenbsb, fruscio F1 “formula 1 whoosh zip flyby 6” di Geoff-Bremner-Audio."
- Autori presi dai nomi dei file di Freesound (745819__geoff-bremner-audio__formula-1-whoosh..., 349398-sevenbsb-air-
  impact-wrench). Edoardo li aveva scritti al contrario: da controllare sulle due pagine di Freesound, con la versione
  della licenza (3.0 o 4.0), che da qui non si aprono.
- Prova: unit sound-credits (1).

## 24/11: Play Console "android.hardware.screen.portrait" obbligatorio
- Il lettore QR (@capacitor-mlkit/barcode-scanning → GmsBarcodeScanningDelegateActivity di Google) è bloccato in
  verticale: Play ne deduce lo schermo verticale obbligatorio e toglie tablet, Chromebook e Android XR.
- scripts/prepare_android.py aggiunge `<uses-feature android:name="android.hardware.screen.portrait"
  android:required="false" />` (vale per l'APK di prova e per l'AAB di Codemagic "B&T - Play Store").
- Da fare: Edoardo rifà l'AAB su Codemagic, lo carica in una release nuova (versionCode più alto) e Play non dà più
  l'avviso. Prova: unit prepare-android-icons (5).

## 29/11: F1 Pass e codice promo dei nuovi account (parte 1: server, logica, servizio)
- Richiesta di Edoardo (25/11): codice promo 123456 solo per i nuovi account, una volta per account e una per
  telefono; casella "Mantieni il mio F1 Pass" che tiene dentro dopo una reinstallazione; prezzo e sconti facili da
  cambiare da Firebase e visibili nell'app (-50%).
- Nota: il lavoro del 25/11 non era salvato su git ed è andato perso col cambio di ambiente: rifatto da capo.
- ID del telefono: BtIconPlugin.deviceId() (ANDROID_ID: uguale dopo una reinstallazione con la stessa firma).
- api/f1pass.js (save/login/drop) e api/promo.js (codici "nuovi"): Firestore f1pass/, promouse/, promodev/ scritti
  solo dal server; l'ID del telefono solo come impronta segreta (HMAC con la chiave dell'account di servizio).
  api/_lib/pay.js: getDoc/putDoc/createDoc/delDoc, lookup su Identity Toolkit (scope identitytoolkit), gettone
  personalizzato (RS256). Se si cambia la chiave dell'account di servizio, gli F1 Pass vecchi non valgono più.
- src/logic/promo.js: to "nuovi" + fresh (età massima dell'account), addOpenCode, redeem({ created, native }).
- src/services/f1pass.js + account.js: keepPass(on), passLogin all'avvio (una prova sola se il telefono non ha un F1
  Pass: bt-f1pass-none), "Esci" ed "Elimina account" tolgono il legame (bt-f1pass-drop se manca la rete).
- Prove: unit f1pass-promo (8), promo (10), account (34), push-api (6).
- Manca (parte 2): casella nella schermata di accesso, uso del codice nell'app e nel terminale, pannello admin,
  sconto da Firebase.

## 29/11: F1 Pass, codice dei nuovi account e sconto da Firebase (parte 2: app)
- Accesso e iscrizione (LoginScreen): casella "Mantieni il mio F1 Pass" (accesa di serie, solo nell'APK,
  data-f1pass); dopo l'accesso Account.keepPass(on) senza far aspettare.
- Codice promo: Profilo → Codice promo e anche il terminale (6 cifre che non sono un codice del terminale →
  redeemPromo; "nessuno" conta come tentativo sbagliato). I codici "nuovi" chiedono prima il sì a api/promo.js.
  Messaggi nuovi in PROMO_WHY: vecchio, dispositivo, app, auth.
- Pannello admin → PROMO: scelta "UN ACCOUNT / TUTTI I NUOVI ACCOUNT" (età massima dell'account in giorni).
  Per il 123456: TUTTI I NUOVI ACCOUNT, codice 123456, giorni di Funzioni Pro, età massima.
- Sconto: shared/bt-sconto (src/logic/sale.js, kind "sale" in appdata), box "SCONTO DEL PREMIUM" in PROMO (id
  dell'offerta di Play Console, nome, %, fine). Vale prima dello sconto delle feste; premSale solo se Play dà il
  prezzo dell'offerta, e la % si ricalcola dai due prezzi veri. Il prezzo pieno si cambia solo in Play Console.
  Premium.jsx: "Sconto" + nome se c'è + " −N%".
- Prove: unit sale (4), f1pass-promo (8), promo (10), account (34), appdata (35).

## 29/11: prove nel browser di F1 Pass, codice dei nuovi account e sconto
- test/e2e/run140-f1pass-promo-sconto.js (7): casella solo nell'APK e salvataggio sul server, rientro da soli dopo
  una reinstallazione, 123456 nel terminale (sì e "già usato su questo telefono"), pannello admin (codice per tutti i
  nuovi account e sconto su Firebase), Premium con "Sconto di Natale −50%" dal prezzo vero di Play, nessuno sconto se
  Play non ha l'offerta.
- test/fake/fake-firebase.js: getIdToken, metadata.creationTime (users[email].created), signInWithCustomToken.
- Verificato: run140 (7), run102 (3), run119 (4), run127 (5); unit billing, holidays, payments-api, sale,
  f1pass-promo, promo, account, appdata.
- Da fare da Edoardo: in Play Console (Contenuti dell'app → Sicurezza dei dati) dichiarare "ID del dispositivo o
  altri ID" usati per la gestione dell'account (F1 Pass), e aggiornare l'informativa sulla privacy.

## 29/11 sera: pubblicità vere e pagamenti (stato e passi di Edoardo)
- Codice già pronto: unità AdMob vere (src/services/ads.js), app-ads.txt online su
  https://formulaunobyedoardoandfabio-del.github.io/app-ads.txt (controllato: 200, testo giusto), Google Play Billing
  con @capgo/native-purchases (conferma gli acquisti da solo: autoAcknowledgePurchases di serie true).
- scripts/prepare_android.py: permessi BILLING e AD_ID scritti nel manifest anche da noi (non solo dalle librerie).
- AdMob "Pubblicazione annunci limitata / verifica app": servono (1) app pubblica sul Play Store (produzione o test
  aperto: un'app privata non si collega), (2) nella Play Console, Presenza nello Store → Impostazioni dello Store →
  Sito web: https://formulaunobyedoardoandfabio-del.github.io, (3) aspettare fino a 24 ore e poi "Verifica app" in
  AdMob, (4) account AdMob verificato coi dati di pagamento.
- Pagamenti: account commerciante nella Play Console, poi Monetizza → abbonamento premium_stagione (piani base
  stagione e mese) e prodotto caffe; prova con Test delle licenze e app installata dal Play Store.
- Prossimo passo di codice possibile: controllo degli acquisti dal server (Google Play Developer API con l'account di
  servizio) e regole di Firestore che proteggono il Premium.

## 29/11 sera: notizie 10 alla volta con "Carica altre"
- Edoardo: la lista del 22/11 non serve più (box in diretta già c'è, funzioni delle gare nuove vanno bene così,
  ordine delle pagine scartato).
- Home (HomeScreen): 10 notizie alla volta contando quella in grande (NEWS_PAGE); tasto "Carica altre 10 notizie"
  (data-news-more, dice quante ne restano se meno di 10). Con un filtro o una ricerca nuova si riparte da 10.
- Le notizie appena caricate entrano "a carosello": da lontano e sfocate, si mettono a fuoco venendo avanti, una dopo
  l'altra ogni 90 ms (.news-in in App.css; il blur lo ha chiesto Edoardo, 0,6 s solo su quelle nuove). Ferme con
  Rimuovi animazioni. L'IntersectionObserver del fuoco guarda anche le nuove (moreTick).
- Prove: run141 (2) nuova; run112, run123, run17, run55, run56, run77, run66, run88 (aggiornata: "Colori, icona e
  avvio"), run91, run99 verdi.

## 29/11 sera: notifiche dei risultati, qualifica → Ghost Lap
- Tocco sulla notifica della qualifica: Ghost Lap di quelle qualifiche (sessione di src/services/f1data.js col
  circuito della gara, GHOST_CIRCUIT); se i giri non ci sono ancora, la griglia nella pagina Race come prima. Gara: come
  prima, Riguarda una gara (archivio) che apre il replay di quel round. Testi: "Tocca per vedere il Ghost Lap delle
  qualifiche." e "Tocca per rivedere la gara in Riguarda una gara."
- ATTENZIONE: public/data/replay/index.json arriva solo fino a San Paolo (8/11): Las Vegas e Qatar mancano perché
  replay-f1.yml non è su main (GitHub fa partire da soli solo i workflow di main). Senza, la notifica della gara apre
  l'elenco delle gare, non il replay. Serve il sì di Edoardo per copiare replay-f1.yml (e archivio-f1.yml) su main.
- Prove: unit auto-news (6), run99 (6, una nuova col Ghost Lap di Sepang), run96 (2).

## 29/11 notte: Profilo col design "B&T: Nuovo Profilo"
- ProfiloScreen: fondo nero, intestazione col tasto tondo, casco grande sul piedistallo con la luce dall'alto (proporzioni
  della schermata "1 Piedistallo" all'85%), nome più piccolo e non tutto maiuscolo con la matita accanto (Modifica
  profilo, cambia il nome come prima), email, "Modifica casco" (apre l'editor del casco di prima, onHelmet).
- Animazione del casco da "Modifica casco: animazione": cade sul piedistallo, rimbalza, la visiera si chiude, due anelli
  col colore del casco e un lampo, poi galleggia (PF_CSS: pfDrop, pfVisor, pfRing, pfBurst, pfFloat). Parte quando si
  apre il Profilo e quando si tocca la matita (dropKey). Con "Rimuovi animazioni" tutto fermo.
- Edoardo: NIENTE riga di medaglie sotto il nome; trofei (TrophyCase) e bottone Premium (cta-shine) con la grafica di
  prima, uguali.
- Voci in gruppi (PfRow, stessi data-profile-row / data-settings-group / data-settings-sub / toggle): Il tuo account
  (Profilo pubblico, Notifiche, Personalizza l'app e le sue voci), Collega e sblocca (Collega PC, Codice promo), Aiuto e
  community (Assistenza, Invia feedback, Seguici su Instagram con data-ig-big, Offrici un caffè), Informazioni. Poi
  Utenti bloccati, Novità, ADMIN verde, Esci, Elimina account rosso, avviso F1.
- Prove: run127 aggiornata (Collega PC e Codice promo nel gruppo "Collega e sblocca"); verdi run59, run68, run127,
  run14, run9, run13, run8, run20, run73, run93, run119, run136, run88. run15-19 e run21-23 girate dopo il commit.

## 29/11 notte: diretta, i pallini non si fermano più sul traguardo
- Edoardo: "ogni giro i primi che attraversano il traguardo si bloccano lì finché altri 4 pallini non sono lì, poi si
  teletrasportano". Causa: in src/services/openf1.js (carAt) il giro stimato (ghost) si fermava al 98% aspettando il
  giro vero, che OpenF1 scrive in ritardo; i giri arrivano a gruppi, quindi più auto scattavano insieme.
- Ora: passo dell'ultimo giro del pilota (tra 0,92 e 1,5 volte il suo giro tipico), il pallino passa la linea e continua
  nel giro dopo (fino a quasi 2 giri senza dati, poi si ferma come prima); stessa cosa per un giro con inizio ma senza
  durata. Con il dato vero la posizione si corregge di poco.
- Prova nuova: unit openf1 "diretta: sul traguardo le auto non si fermano ad aspettare il giro vero" (Baku tagliata a 50
  minuti, 90 s senza dati: prima auto ferme fino a 48 s, ora nessuna). Unit openf1 (26), live-api, pit-wall verdi.

## 29/11 notte: prove e qualifiche in diretta, niente blocco e niente scacchi in anticipo
- Edoardo: "nelle prove libere o in qualifica si blocca e c'è la bandiera a scacchi anche se la sessione non è finita".
- Blocco: in diretta il tempo arrivava al massimo 90 s oltre gli ultimi dati (LIVE_AHEAD_S); nelle prove e in
  qualifica (auto ai box, rossa) per minuti non arriva un giro e orologio e mappa restavano fermi. Ora buildReplay
  riceve now (App: now: nowMs) e fuori dalla gara il tempo segue l'ora vera, mai oltre (maxT in src/services/openf1.js).
  In gara resta come prima (90 s).
- Scacchi: in diretta i messaggi possono arrivare senza qualifying_phase e le scacchi di Q1 chiudevano la qualifica.
  Ora in diretta (prove comprese, se la fase non c'è) chiude solo una bandiera a scacchi negli ultimi 12 minuti
  dell'orario previsto o dopo, oppure in qualifica la terza. Sessione finita e rivista: come prima.
- Prove nuove (unit openf1, 28 verdi): "qualifiche in diretta senza la fase nei messaggi..." e "diretta: senza giri
  nuovi il tempo della sessione segue l'orologio...". Verdi anche live-api, pit-wall, gp-trophies, archive, track-replay.

## 30/11: accesso con Google e GitHub
- Edoardo: "metti la possibilità di accedere con Google, con GitHub".
- src/services/oauth-login.js (createOAuth): nell'APK il plugin nativo @capacitor-firebase/authentication
  (skipNativeAuth: true in capacitor.config.json) dà il gettone e si entra nell'SDK compat con signInWithCredential; sul
  sito signInWithPopup. (Il nome createSocial era già del feed Instagram, services/social.js.)
- account.js: loginWith(provider), completeSocial({name, about}), cancelSocial(), signInMethod(). Il profilo resta
  users/<email>: stessa email = stesso profilo. Prima volta: "Ultimo passo" (nome, data di nascita obbligatoria per i 14
  anni, anni da tifoso, che tifoso sei, F1 Pass). Iscrizione lasciata a metà: alla riapertura si esce, niente profilo
  minimo. GitHub senza email: non si entra (messaggio). GitHub con l'email di un account con password: messaggio
  "social-exists". Eliminazione dell'account: chi entra solo con Google/GitHub conferma con quello (niente password).
- Firebase vero: Google sopra un account con password e email non verificata toglie la password (il profilo resta;
  con "Password dimenticata?" se ne sceglie una nuova).
- LoginScreen: tasti Google (bianco) e GitHub sotto ACCEDI / CREA ACCOUNT, con i segni ufficiali (solo lì).
- prepare_android.py: con resources/google-services.json mette rgcfaIncludeGoogle = true in variables.gradle; senza il
  file toglie il plugin dal progetto Android (altrimenti l'app si chiuderebbe all'avvio) e i tasti non compaiono.
- DA FARE (Edoardo, in Firebase/GitHub): attivare Google e GitHub in Authentication; app OAuth su GitHub col ritorno di
  Firebase; impronte SHA-1 e SHA-256 (firma del Play Store + caricamento + debug) nell'app Android di Firebase;
  scaricare google-services.json e metterlo in resources/ (non è un segreto); dominio del sito nei domini autorizzati.
- Prove: unit oauth-login (9), account (34), f1pass-promo (8); e2e run142-google-github (5).

## 30/11: google-services.json nel repository
- resources/google-services.json (app Android com.bt.formula1, con l'impronta SHA-1 della chiave di debug delle APK di
  prova, resources/debug.keystore). Con il file partono nell'APK l'accesso con Google e GitHub (plugin nativo) e le
  notifiche push. Firebase: Google e GitHub attivi in Authentication (30/11), app OAuth GitHub "Sector 4".
- La chiave API dentro il file è quella dell'app Android: finisce comunque in ogni APK, non è un segreto.
- DA FARE dopo il ricorso al Play Store: impronte SHA-1/SHA-256 della firma del Play Store e della chiave di caricamento
  (Play Console → Integrità dell'app, ora bloccata dalla sospensione), poi riscaricare il file.

## 30/11: app più veloce (skill instant-app)
- Misura: Playwright sul sito vero, 4G lento di Lighthouse (150 ms, 1,6 Mbit/s), CPU 4x, 390x844 (script in /tmp, da rifare).
- Prima (main.495ef033): main.js 2,78 MB (885 KB brotli); prima schermata 5,4-6,8 s la prima volta, 1,1-1,4 s le altre.
- Fatto: real-data.js e real-weekend.js (circa 1 MB, 310 KB compressi) fuori dal file principale, pezzo `bt-data` caricato
  dopo il primo disegno (loadBtData in App.jsx); le 8 schermate che leggono i dati nel primo useState (CircuitGuide,
  SpecClash, SetupScanner, StrategyPredictor, TyreDegTool, TeammatesTool, GhostLap, ArchiveScreen) passano da
  withBtData e aspettano con "Carico i dati…". I dati nuovi di F1Data si applicano dopo quelli di base.
  vercel.json: /static/* con cache del browser di 1 anno (prima solo s-maxage, il browser ricontrollava).
- Dopo (main.27e6ba74): main.js 1,84 MB (565 KB brotli); prima schermata 3,6-3,7 s la prima volta, 0,7-0,8 s le altre.
- 502968e: la schermata di caricamento a LED è già in public/index.html (dentro #root, React la sostituisce con la sua
  uguale). Sul sito vero: primo disegno la prima volta 0,52-0,56 s (prima 3,6 s); app usabile sempre 3,8-4,4 s (rete).
  Nei giorni di festa l'app mostra il suo caricamento a tema, quindi lì il cambio si vede.
- 30/11 sera, App.jsx spezzata (React.lazy, export in fondo ad App.jsx per i file a parte): second/SecondScreen.jsx,
  archivio/Archivio.jsx (replay; passa da withBtData), profilo/Profilo.jsx, fanta/Fanta.jsx, garage/Garage.jsx.
  prefetchLazy() li scarica da soli dopo i dati di base (requestIdleCallback), così i tab si aprono subito.
  main.js 87328289: 1,58 MB, 498 KB brotli (era 885 a inizio giornata). Avvio a freddo con 4G lento ~3,8 s.
  ATTENZIONE: un nome esportato due volte in App.jsx ferma il build di Vercel ("Duplicate export") ma non le prove:
  è successo con 6ad9a0e. Controllo: script in /tmp/bt (dupexp.js, expcheck.js) da rifare in tools/ se serve.
  Suite completa a 87450bc (JOBS=3): verdi tranne i 4 rossi di prima + run134 (codice PC che scade, ballerina:
  da sola passa).
- Prossimi pezzi possibili (KB di sorgente): Chat 38, PcDashboard 33, Feedback 26, Notifiche 25, PitSwipe 25,
  GhostLap 25, LookScreen 17, PcLinkSheet 17, LegaNfcSheet 17, HackTerminal 16. Ognuno vale 1-2%.
- Prossimo passo (grosso): spezzare App.jsx (1,5 MB in un file) spostando in file a parte con React.lazy le schermate
  pesanti (Archivio e replay, Second Screen, Trofei, admin, terminale). Obiettivo: main sotto 300 KB compressi.

## 5/12: diretta su PC col design nuovo e mappe Mapbox
Richiesta di Edoardo: "metti questo design (Sector 4: Diretta su PC, artifact DN8V2d5LxFNqTTy7pkJUYc) nella diretta pc e
usa Mapbox per tutto quello legato al calendario e dove serve avere una mappa". Scelte sue: tutti i 14 riquadri nel
design nuovo (non solo i 7 del design); mappa nell'app solo al tocco.
- src/pc/DirettaPc.jsx (React.lazy, solo sul PC collegato) + src/pc/pcStyle.js (CSS del design dentro .s4); la vecchia
  PcDashboard/PcCard/PcSsHead è tolta da App.jsx.
  Diretta: 3 colonne, disposizioni Classica/Mappa/Telemetria (classifica sempre a sinistra, riquadro della
  disposizione in cima al centro, gli altri nell'ordine del telefono: splitCols). Riquadri trascinati dalla maniglia:
  cambiano l'ordine del telefono (PairLogic.placePanel). Classifica col trascinamento delle intestazioni (ordine in
  localStorage bt-pc-cols; se stretta nasconde settori, intervallo, box); senza sessione il mondiale piloti.
  Telemetria e Pilota in primo piano (riquadro nuovo "pilota", in fondo a PANELS): car_data vero del giro
  (telemetryAsync, punto trovato con la distanza nel giro); in diretta il giro prima, detto. Duelli "lo prendi in ~N
  giri" da intervallo e ultimi giri veri. Niente energia ERS (OpenF1 non la dà). Radio: audio veri, senza testo.
  FitBox: i riquadri presi dal telefono (meteo, settori, insights...) si rimpiccioliscono per entrare interi
  (Edoardo: "grafiche tagliate a metà, tipo il quadrante dei box"); sotto il 55% scorrono. Poi Edoardo: "togli tutto
  il quadrante box": "quadrante" tolto da PairLogic.PANELS (sul PC non c'è più; quello della gara sul telefono resta).
  Pubblicato in 10fb274 (Vercel bt-app-2: success).
  Replay (solo sessioni finite di OpenF1): marcatori da messagesAll(), Bandiere da flagPeriods() (openf1.js nuovi),
  velocità 1/5/10/30/60x. Comanda anche il telefono: pair/<codice>.pcCmd {key,t,playing,speed,n}; il telefono lo
  applica nel suo look() (applyPcCmd; il primo che trova lo ricorda senza eseguirlo) e il PC ignora per 9 s il clock
  del telefono dopo un suo comando. PairLogic.cleanCmd/speedOk. Sul PC liveShown è sempre vero (il replay si muove).
  Analisi: risultati veri Jolpica (FantaL.results), punti coi punteggi del regolamento e la squadra di oggi del pilota.
  Calendario: MappaGP + scheda del GP + striscia dei round.
- Mapbox: src/services/mapbox.js carica Mapbox GL JS 3.36.1 dal sito di Mapbox solo quando si apre una mappa (niente
  libreria nel pacchetto). Chiave pubblica: Firebase shared/bt-mappe { token: "pk..." } (appdata, contenuto lazy
  "mappe"; le chiavi segrete sk. non passano) o REACT_APP_MAPBOX_TOKEN nel build. Senza chiave: "manca la chiave".
  src/mappe/MappaGP.jsx (globo scuro, satellite da zoom 4-7,5 sotto le scritte, linee tra i GP) e MappaSheet.jsx (a
  tutto schermo nell'app: "Mappa della stagione" nella Race, "Vedi sulla mappa" nella scheda del circuito).
  Coordinate vere: src/data/circuit-geo.json da Jolpica (tools/make-circuit-geo.js <circuits.json scaricato>).
- DA FARE (Edoardo): account Mapbox, chiave pubblica di serie, poi Firebase → shared/bt-mappe campo token.
- Prove: run146-diretta-pc.js, run147-mappa-app.js, unit mapbox.test.js, nuove in pair e openf1; run134 aggiornata
  (ordine dei riquadri da data-pc-order, niente zoom). weekend.test (Messico FP2) rossa da prima: public/data/f1/
  weekend.json aggiornato dal bot non ha più il Messico.

## 5/12 sera: design nuovi (Garage a lente, Avvento, pistola dei box, Fanta a schede, Lettera, Login, Pole position)
Richieste di Edoardo: "usa questi design per l'app" (Garage a lente, Fanta più corta: solo la divisione delle pagine coi
dati veri, Salva con la pistola dei box, Griglia dell'Avvento, Login nuovo, Lettera a Babbo Natale: pagina nuova coi
testi nuovi e lettere su Firebase); poi "aggiungi Pole position, con l'animazione iniziale appena si apre l'app o
quando si tocca la notifica, e la griglia dopo le penalità con la stessa divisione dell'ordine di qualifica".
- Commit: a3aed5a (Garage a lente, Avvento, pistola, Fanta), 4536952 (Fanta a schede), 7e351ce (Lettera),
  2f883b6 (Login nuovo), 3526e8e (Pole position).
- Garage: src/garage/GarageLente.jsx (lente trascinabile, vista elenco, foglio con "Gioca"); il "respiro" iniziale si
  ferma se si tocca prima (s.user). Le prove dei giochi toccano [data-garage-go] dopo la piastrella.
- Login: src/ui/loginArt.jsx (canvas con le linee della pista) + public/login/*.webp (livelli dell'icona B&T). Due
  viste nel pannello: scelte rapide e modulo email (data-login-view start|mail|social). test/e2e/helpers.js cambia il
  fill di Playwright: per #authEmail, #authPw, #regName... apre prima "Continua con email" (le prove con un loro
  open() hanno require('./helpers') in cima per questo).
- Pole position: src/logic/pole.js (session_result di OpenF1: Q1/Q2/Q3, settori del giro della pole, viola solo se
  migliori di tutti; gridWithPenalties, gridParts), src/pole/Pole.jsx (React.lazy), App: poleData da live (qualifica
  finita), view "pole", apertura automatica una volta per qualifica (bt-pole-seen) fino alla gara, notifica
  Reminders.ID.pole (140) 70 minuti dopo l'inizio della qualifica, tocco gestito con localNotificationActionPerformed,
  tasto [data-pole-open] nella pagina RACE. Fixture vera: test/fixtures/openf1-qatar-quali.json (tempi del Qatar).
- Prove nuove: unit pole, lettera; e2e run148-lettera, run149-pole. Aggiornate: run8-23 (fill), run20/22/23 (garage),
  run31, run50, run51, run63, run77, run88, run89, run94, run99, run110, run143, run145.
- Rosse da prima (non di oggi): run50 "tondo del profilo" (il casco ha preso il posto del tondo), run103 canale
  bt-novita all'avvio, run76 "degrado gomme Messico" (dati del bot), run76 "Pro con una pubblicità" (ballerina).
- Non fatto: "Avvisami quando arriva" dei giochi in arrivo (c'è una nota al suo posto); APK non rifatto.

## 6/12 mattina: Garage al tocco, RACE nel weekend, Pole al posto della griglia
Richiesta di Edoardo (con screenshot del foglio "Gioca"): "i giochi del Garage si aprono subito, tenendo premuto esce
quel pannello; togli Mappa della stagione e Riguarda una gara durante un weekend di gara fin dalle prove libere; la pole
non un bottone ma al posto della sezione (griglia)". Scelta sua: la Pole al posto della vecchia Griglia di partenza.
- Garage: useHold (src/garage/GarageLente.jsx): tocco = apre il gioco subito (quelli in arrivo: il foglio), pressione
  lunga 0,45 s col dito fermo, tasto destro o Maiusc+Invio = il foglio. La lente resta dov'era aprendo un gioco.
- RACE: raceWeekendOn (dalle prime prove libere a 3 ore dal via, da CIRCUIT_INFO[...].weekend) nasconde Mappa della
  stagione e Riguarda una gara. Qualifica della gara finita con poleData: PoleSection (src/pole/Pole.jsx) al posto di
  StartGrid; il tasto in alto a destra della sezione apre l'intro a tutto schermo. Sprint: resta StartGrid.
- Le schede Classifica/Gomme/Radio restano anche in diretta (senza "Rivedi dall'inizio"): toglierle avrebbe tolto i
  tempi durante la gara. Podio, Trophies e Pole si vedevano già solo a sessione finita.

## 6/12: Instagram diretto, griglia senza bollini, schede solo in diretta, Wrapped vero
Richiesta di Edoardo (09:11): "elimina la schermata Instagram (il bottone apre l'app Instagram sul nostro account);
togli la bolla FUORI Q1 e FUORI Q2 dalla griglia; togli Tempi Radio Meteo Gomme Direzione gara Mondiale se non c'è
Rivedi dall'inizio o non è in diretta; il Wrapped (artifact XuE5MPvaafKtFhjXMjX1Ay) vero, anche quello di metà stagione".
- 4eb4d4a: openInstagram (src/App.jsx) apre l'URL del profilo con location.href nell'APK (Android lo passa all'app
  Instagram se c'è, se no al browser), window.open sul sito. Via InstagramView/InstagramScreen e la vista "instagram".
  Schede della RACE: replayCtl.started (sessione rivista dall'inizio); senza sessione restano solo Mondiale e Meteo
  (fuori dal weekend la pagina non è vuota). Prova: helpers.rivedi().
- c60b281: Wrapped. src/services/wrapped-track.js = registro sul telefono (localStorage bt-wrapped, scrive in background
  o ogni 15 s): aperture (45 min di pausa), notizie lette (8 s aperte e sbloccate, parole contate), profili piloti,
  messaggi in chat (GP del weekend in corso), giri di gara e Sprint seguiti in diretta o rivisti (prove e qualifiche
  contano solo la sessione, per "di notte"), video con premio guardati fino in fondo. src/logic/wrapped.js = edizione
  (editionNow: "st" da 3 ore dopo il via dell'ultima gara, "es" nella pausa estiva di 21-45 giorni a luglio/agosto,
  solo coi dati fino al via dell'ultima gara prima della pausa) e schermate con le soglie (LIMITS); src/wrapped/
  Wrapped.jsx + wrappedCss.js = il design di Edoardo (storie, Approfondisci, immagini 1080x1920, ZIP, CSV). Nell'APK
  condividi/salva passano da Filesystem + Share di Capacitor. Card in Home finché non lo si apre (bt-wrapped-seen),
  riga nel Profilo ("Il tuo account"); si vede solo con almeno 2 schermate di dati.
- Tolto rispetto al design: "più tifoso del X%" (servirebbe un server con tutti gli utenti) e "ore di sonno" (diventate
  "sessioni tra mezzanotte e le 7").
- ATTENZIONE: i ganci di React in App vanno messi PRIMA dei "return" anticipati (if (PAGE.pc), attesa dell'accesso,
  login, ~riga 13818): uno messo dopo ha fatto "Rendered more hooks" e la Home bianca. wrapLiveRef si riempie dopo
  liveSt e l'effetto (senza dipendenze) è sopra i return.
- Verificato: check.js SYNTAX OK, sem.js 0, test/unit/wrapped.test.js 3/3, run150-wrapped 3/3, e senza regressioni
  run17, run19, run20, run40, run41, run62, run66, run73, run84, run86, run149.
- Da sapere: per il 2026 il registro sul telefono parte adesso, quindi il Wrapped di quest'anno ha soprattutto i dati
  dell'account (Fanta, ELO, pronostici, trofei, chat caricate). L'APK va ricompilato per avere Instagram diretto e il
  registro.

## 6/12 pomeriggio: griglia dell'Avvento con piloti, regali e codici (7a52e2f)
Richiesta di Edoardo: la griglia "dice solo pole e vittoria"; fatti da 10 secondi (Curioso Rapido), piccoli sblocchi
(Cacciatore di Ricompense), il 24 un codice promo, due caselle libere a caso con codici che chi li trova non può usare,
caselle col numero di un pilota (14 Alonso, 3 Verstappen) con storie e curiosità vere.
- src/logic/advent.js: DRIVER_BOXES (1, 3, 5, 6, 10, 11, 12, 14, 16, 18, 23), HELMET_BOX 8, CODE_BOX 24, giftBoxes(seed,
  anno) con FNV-1a + mulberry32 (seed = email minuscola, "ospite" senza account: stesse caselle sul telefono e sul
  server), boxPlan, seasonFacts (record della stagione dai dati, al posto dell'albo d'oro GP per GP). adventFacts resta.
- src/feste/avvento-testi.js: PILOTI (storia + "Lo sapevi?") e STORIA (10 fatti). Controllati il 6/12 su formula1.com,
  ESPN, Motorsport.com, Guinness, Red Bull. Se cambiano i numeri dei piloti nel 2027 va aggiornato DRIVER_BOXES.
- api/promo.js: azioni "avvento" (codice della casella, solo dal giorno giusto, sempre lo stesso: avvento/<anno>_<uid>_
  <casella>, advcode/<codice>) e "riscatta" (self: solo chi l'ha trovato; regalo: tutti tranne chi l'ha trovato, una
  volta: advuse/<codice>). Giorni: AV.DAYS (7 e 7). Serve FIREBASE_SERVICE_ACCOUNT su Vercel (c'è già per i codici
  dei nuovi account). src/services/f1pass.js: advent, adventRedeem (senza ID del telefono, anche sul sito).
- App: redeemPromo prova il server se il codice non è dell'admin; server giù = messaggio "forse" (non "non esiste").
  XMAS_HELMET dalla casella 8. Avvento: seed, guest, onLogin, onCode, onRedeem, onWearHelmet.
- Verificato: check/sem ok; unit advent 5/5, advent-codes 5/5, promo 10/10, f1pass-promo 8/8; e2e run145 4/4 (con
  server finto), run127 5/5 (route che risponde "nessuno"), run13, run16, run20, run109, run119, run124, run136, run140,
  run150 verdi. Screenshot delle caselle (Alonso, casco, regalo, griglia) guardati a 390 px.

## 6/12 sera: prova di sicurezza (rapporto privato, fuori da git)
Richiesta di Edoardo: test di sicurezza, giro completo; codice + richieste innocue al sito vero; correggere i gravi.
- Il rapporto completo è in security-self-test/ (report-2026-12-06.md, findings.csv), escluso da git con
  .git/info/exclude perché il repository è PUBBLICO: non va mai committato. Chiederlo a Edoardo se serve.
- Corretto: docs/firestore.rules (admin solo da admins/<email>, profili letti solo dal proprietario o dall'admin, campi
  dei pagamenti Stripe e isAdmin non scrivibili dall'app) e header di sicurezza in vercel.json.
- Regole pubblicate da Edoardo nella console il 6/12 alle 15:51 (versione corta, stessa logica di docs/firestore.rules).
  Verificato dal vivo: un profilo senza account ora risponde 403 (prima 404).
- Prova delle regole nell'emulatore: test/security/firestore-rules.test.js (istruzioni in testa al file; servono Java e
  firebase-tools in una cartella a parte, mai il database vero). 17 su 17 con le regole nuove.
- Aperti (dettagli nel rapporto): Premium e codici dell'admin da verificare sul server; chat e leghe Fanta con
  scritture troppo larghe; F1 Pass senza scadenza; limiti di richieste sulle API; variabili mancanti su Vercel
  (FIREBASE_SERVICE_ACCOUNT, STRIPE_WEBHOOK_SECRET: /api/promo, /api/f1pass e /api/stripe-webhook rispondono config).


## 6/12 sera: modalità fine stagione (prima parte)
Richiesta 16:30 (design "Fine stagione" PdSh3h9VJMNVqoADPJxV4a, scelta: prima la modalità fine stagione).
- `src/logic/offseason.js` (+ `test/unit/offseason.test.js`): `seasonOver` (3 ore dopo il via dell'ultima gara),
  `champion` (classifica + vittorie/podi/pole dai weekend veri), `finalTable`, `daysTo`. `advent.js` esporta `podiumOf`.
- `src/stagione/FineStagione.jsx` (pezzo a parte "stagione"): Campione del mondo, Classifiche finali (Piloti/Squadre),
  La tua stagione (solo dati veri: pilota del cuore, pronostici, ELO, trofei; Fanta ancora null), Pausa invernale
  (date "da confermare"). Condividi: foglio del telefono, altrimenti copia.
- App: il campione si apre una volta sola in Home (`bt-fs-champ-<anno>` nel telefono); in Home "Classifica finale";
  in RACE `SeasonEndCard` al posto della prossima gara con "Nessuna sessione fino ai test · da confermare".
- Prove: run151-fine-stagione (nuova); run145 e run150 segnano il campione come già visto (CHAMP_SEEN).
- run146-diretta-pc fallisce ("Baku non arrivata in 60 s") anche SENZA queste modifiche (provato con git stash): da guardare a parte.
- Da fare (lista di Edoardo): Archivio 2026 nel Replay, calendario chiuso con mini podi e 2027 da confermare, stagione
  in numeri, niente meteo, chat archiviata + stanza d'inverno, notifiche "partono i test", Fanta finale + bonus campione
  + Parc fermé, Pronostici mondiale 2027, Garage d'inverno + Silly Season, Pit Swipe. Poi: notifiche vere sul blocco
  schermo (+ lista da automatizzare), podio ultima gara, pilota/scuderia del giorno votati dai tifosi, pagelle vere,
  strategia gomme, "Box o fuori".
Verified: `node test/build-test.js && JOBS=3 bash test/logs/run-some.sh run151-fine-stagione offseason run150-wrapped run145-avvento`

## 6/12 sera: tempo massimo sulle chiamate del server
- `api/_lib/net.js` `fetchT` (10 s, AbortSignal.timeout): usato da tutte le funzioni in `api/` (Google, Stripe, OpenF1,
  MET Norway, YouTube) al posto di `fetch`. Prova: `node test/unit/net-timeout.test.js` (+ prove delle API invariate, passate).

## 6/12 sera: errore dell'accesso subito e che trema
- Il riquadro `.btl .err` ereditava l'entrata a cascata della pagina (`.asm>*`, ritardo 1 s+): l'errore compariva dopo
  più di un secondo. Ora `.btl .err,.btl.run .asm>.err{animation:btlNo 380ms … 0s both}`: subito e trema (Exaggeration),
  ritrema a ogni tentativo; fermo con "Rimuovi animazioni". Prova: run152-movimento.
- Già presenti prima: tremolio del codice promo sbagliato (src/ui/promo-code.jsx pcShake), entrata a cascata del login.
- Lista principi di Edoardo non ancora applicata (per budget): rubber banding, follow-through, interruptible, secondary
  action al like, frequency of use; lato server: retry con backoff, feature flag, paginazione, load test.

## 6/12 sera: casco senza pagina "Casco salvato"
- HelmetEditor: "Salva il casco" → salva e chiude (dopo i 520 ms della visiera), niente pagina di conferma. run59 aggiornata.
- Crediti Commons in "Info": già spenti (COMMONS_PHOTOS_SHOWN = false). Edoardo li vede ancora perché l'APK di prova
  (ramo apk-prova) è fermo al 30/11.

## 6/12 notte: pista esaltata sulla mappa (punto 1 di 2)
- `src/data/circuit-lines.json`: tracciati veri dei 23 circuiti (bacinger/f1-circuits, MIT, nota "_fonte" nel file).
- `src/mappe/MappaGP.jsx`: da zoom 8 tracciato rosso luminoso (3 linee: alone, rossa, anima bianca); satellite più scuro e
  quasi grigio vicino al circuito; verso un circuito vista inclinata 55° con tutto il tracciato in vista e giro lento
  (3°/s) che si ferma al primo tocco, allontanandosi o con "Rimuovi animazioni". I punti hanno `circuit` (MappaSheet, DirettaPc).
- run147 aggiornata (finto Mapbox: cameraForBounds/once). Non verificato a schermo con Mapbox vero: qui le tessere vengono
  interrotte (ERR_ABORTED) nel browser di prova. Da guardare su bt-app-2.vercel.app.
- NON fatti (per ora): numeri delle curve, settori, rettilineo dei box (servono dati veri che il file non ha).
- Punto 2 (onboard virtuale coi replay) NON iniziato: posizioni OpenF1 in coordinate della pista da allineare al
  tracciato (adattamento affine sul giro), telecamera che segue il pilota, velocità/marcia/distacco. Lavoro grande.

## 6/12 notte: presentazione del circuito nella Mappa della stagione
- `src/logic/flyover.js` (+ `test/unit/flyover.test.js`): percorso ad anello sul tracciato vero, velocità con partenza e
  frenata dolci, direzione della telecamera lisciata, numeri veri da `circuit-info.json` (lunghezza, curve, giri, giro
  record, primo GP).
- MappaGP prop `tour`/`onTour`: volo inclinato (62°) verso la pista (3,2 s), poi giro di pista in 38 s con la telecamera
  che segue il tracciato, alla fine vista intera che gira. Un tocco sulla mappa ferma. Rimuovi animazioni: niente volo.
- MappaSheet: tasto "Presentazione del circuito" (stagione e scheda del circuito), riquadro col nome e i colori della
  bandiera, numero che cambia durante il giro, barra, Esci; alla fine riepilogo con Rivedi/Chiudi. run147: 3 su 3.
- Non è una copia della grafica TV (i video non si possono vedere da qui e la grafica è loro): stile Sector 4.
- Onboard in diretta: ancora da fare (vedi punto 2 sopra).

## Prossima sessione (piano deciso con Edoardo, 6/12 22:40)
Presentazione "come in TV" (concetto, non copia) + onboard virtuale: stessa base tecnica.
1. Dati: `api.multiviewer.app/api/v1/circuits/<key>/<anno>` (raggiungibile da qui) dà curve numerate con posizione e
   angolo, contorno della pista (x, y) e settori dei commissari, nelle coordinate della pista di F1 (le stesse di OpenF1
   /location). È un servizio non ufficiale: verificare se si può usare in un'app pubblicata, altrimenti FastF1.
2. Allineamento: adattamento affine (o di similitudine) tra il contorno x,y e `circuit-lines.json` → ogni punto F1 va
   in latitudine/longitudine. Modulo puro in `src/logic/`, con prova sulla distanza media dal tracciato.
3. Presentazione: numeri delle curve come etichette "in piedi" sulla mappa (Marker o symbol-layer con pitch-alignment
   viewport), la telecamera si ferma sulle curve principali, settori 1/2/3 colorati uno alla volta (confini veri dai
   tempi dei settori di OpenF1 /laps + posizione dell'auto in quell'istante), testi che entrano in 3D legati al punto.
4. Onboard virtuale: dai replay (OpenF1 /location, gratis per le gare finite) la telecamera segue il pilota scelto,
   con velocità, marcia e distacco; in diretta solo se i dati live di OpenF1 sono disponibili.

## 6/12 23:10: presentazione, dopo il video di Edoardo
- Via il riquadro grande in basso ("barra schifosa"). Il numero del momento ora è un cartello "in piedi" sulla pista
  (Marker Mapbox con asta e punto sul tracciato, 160 m davanti alla telecamera) che entra a ogni numero nuovo.
- Riquadro in alto con X (44 px) e linea sottile del giro. Satellite meno scuro (luminosità 0,8, saturazione -0,35).
- Ancora da fare (dati che servono, vedi piano): numeri delle curve e settori sulla pista, soste sulle curve.

## 6/12 23:50: presentazione rifatta sulla scaletta delle grafiche TV (video F1 2024 Bahrain di Edoardo)
Scaletta ufficiale vista nei fotogrammi: titolo GP → globo col calendario e cartello "Round N" → ripresa aerea →
pista 3D neon su fondo blu notte con pannello numeri a sinistra (lunghezza km/miglia, full throttle, record) →
settori 1/2/3 colorati con etichette → zone DRS → velocità max, curve, dislivello → numeri delle curve → gomme Pirelli.
Fatto (dati veri, stile nostro): titolo con stagione, globo + cartello round, satellite inclinato che gira, fondo notte
+ pista alzata in 3D (fill-extrusion, nastro da `Fly.ribbon`), pannello a sinistra in 2 pagine (lunghezza km e miglia,
curve | record, giri e km, primo GP), schermo intero senza intestazione né striscia dei GP, X sempre in alto a destra.
Tempi in `Fly.T`. run147 3 su 3. NON fatti per mancanza di dati: settori, DRS, numeri delle curve sulla pista
(MultiViewer + allineamento, vedi piano), full throttle, velocità max, dislivello, gomme (dati Pirelli da inserire).

## 12/12 Job 18: "Elimina account" toglie tutto, e con la stessa email si riparte da zero
Prima l'app cancellava da sé solo profilo, resets, chat, feedback, lettere, leghe e profilo pubblico: restavano codici,
voti, sfide, collegamenti, Avvento e l'abbonamento Stripe continuava ad addebitare. Ora:
- `api/delete-account.js` (nuova, POST con `Authorization: Bearer <gettone di Firebase>`): con l'account di servizio
  toglie tutto quello dell'inventario qui sotto, annulla l'abbonamento Stripe (`DELETE /v1/subscriptions/<id>`) prima di
  cancellare il profilo, e per ultimo cancella l'account di Authentication (`accounts:delete`). Si può chiamare due
  volte (ciò che non c'è più si salta). Risposte: `{ ok: true, removed: {...}, stripe: "none" | "cancelled" | "pending" }`,
  401 senza gettone valido, 503 senza `FIREBASE_SERVICE_ACCOUNT`, 502 se un passo non riesce (Stripe compreso: in quel
  caso non si cancella niente e si riprova). Aiuti nuovi in `api/_lib/pay.js`: `queryDocs`, `pullFromArray` (toglie
  da un elenco con `removeAllFromArray`, senza perdere ciò che altri aggiungono intanto), `patchDoc`, `deleteAuthUser`.
- `src/services/account.js` `deleteAccount`: prima la conferma (password o Google/GitHub, messaggi di sempre), poi il
  server (`createDeleteServer`, collegato in App.jsx). Se il server non risponde, risponde 503 o non è la funzione
  (per esempio non ancora pubblicata su Vercel), l'app cancella da sé come prima; se poi Authentication chiede un accesso
  più recente, riconferma e riprova una volta (prima restava un account senza profilo: "Email già registrata").
  App.jsx butta i salvataggi in attesa anche prima di cancellare (non ricreano il profilo mentre il server lavora).

Inventario (chiave → cosa si fa):
| Dove | Chiave | Cosa |
|---|---|---|
| users/<email> (profilo, app2: squadra FantaF1, previsioni, leghe, ELO, trofei; campi Stripe) | email | cancellato (per ultimo, dopo le pulizie che lo leggono) |
| users/<uid> (profilo della 1.0) | uid | cancellato |
| resets/<email> | email | cancellato |
| admins/<email> | email | cancellato: chi si iscrive di nuovo con quell'email (non verificata) non è admin |
| shared/bt-feedback-*, shared/bt-lettera-* con user == email | email | cancellati |
| shared/bt-promo: codici personali (to = impronta SHA-256 dell'email) | email | tolti: gli usati stavano nel profilo, un account nuovo li riuserebbe |
| fanta/profilo-<aid> (profilo pubblico, ELO) | aid = impronta dell'email | cancellato |
| shared/bt-chat-* (5 stanze) e bt-chat: messaggi, reazioni, profili col suo aid | aid | tolti (i vecchi senza aid restano: col solo nome potrebbero essere di un altro) |
| shared/bt-chat-reports: fatte da lui o sui suoi messaggi | aid | tolte |
| fanta/lega-<codice> (quelle di app2.leagues e quelle dove ha ancora un posto, anche lasciate prima: query `members.<aid>.gone` IN [true, false]) | aid | anonimizzato: posto vuoto (gone, niente nome, squadra, storia) solo dove il posto c'era, creatore tolto se era lui |
| fanta/pitswipe-voti | aid | tolti i suoi voti |
| fanta/pitswipe-sfide | aid | tolte le sfide fatte e ricevute, con le risposte |
| pair/<codice> (Collega PC) con owner == uid | uid | cancellati |
| f1pass/<impronta del telefono> con uid | uid | cancellati |
| promouse/<codice>_<uid> (codici dei nuovi account): con `uid` nel documento (api/promo.js lo scrive dal 12/12) o di un codice ancora in bt-promo | uid | cancellati |
| playPurchases/<impronta del token di Google Play> con email == la sua | email | cancellati |
| avvento/<anno>_<uid>_<casella> | uid | cancellati |
| advcode/<codice> con uid | uid | "self" cancellato; "regalo" resta valido per l'amico, senza uid |
| advuse/<codice> con uid | uid | resta "usato" (niente doppio uso), senza uid |
| Abbonamento Stripe (users/<email>.stripeSubscriptionId) | email | annullato; già finito conta come annullato; senza chiave o sconosciuto a Stripe (404) "pending" con l'ID nel log di Vercel |
| Account di Authentication | uid | cancellato per ultimo |
| Telefono: ultimo account, profilo, bloccati, chat lette, F1 Pass, bt-pubprof-<aid> | | cancellati (come prima, più bt-pubprof) |

Restano, di proposito: shared/bt-chat-banned (sospensioni della moderazione: chi è sospeso non si "pulisce"
eliminando l'account), promodev (impronta del telefono, non dell'account: un codice resta una volta per telefono),
pushlog e notifiche (dell'admin), bt-bluff `by` (nome dell'admin che ha scritto il tag). Le notifiche push non salvano
nessun codice del telefono nel database (tema "novita" di Google). Il cliente Stripe e i pagamenti restano in Stripe
(ricevute). Un abbonamento di Google Play lo annulla l'utente dal Play Store.

Cosa deve fare Edoardo:
- Su Vercel ci sono già `FIREBASE_SERVICE_ACCOUNT` e `STRIPE_SECRET_KEY`: niente di nuovo. Se manca `STRIPE_SECRET_KEY`
  l'eliminazione va lo stesso e risponde `stripe: "pending"`: l'abbonamento va annullato a mano da Stripe. L'ID
  (`sub_...`) è nei log della funzione su Vercel: "delete-account: abbonamento Stripe da annullare a mano: sub_...".
- L'account di servizio deve poter cancellare utenti di Authentication: quello "firebase-adminsdk" scaricato dalla
  console di Firebase lo può già. Se è un altro, in Google Cloud → IAM gli serve il ruolo "Firebase Authentication Admin".
- Regole di Firestore: nessun cambio.

Prove: `test/unit/delete-account.test.js` (nuova, 10), `test/unit/account.test.js` (+4). run9 fallisce anche senza
queste modifiche ("giro completo: manca: RACE"), da guardare a parte.

Revisione (12/12, dopo la rilettura del Job 18):
- Email non verificata: il gettone prova solo l'uid, e chiunque può creare un account di Authentication con l'email di un
  altro. Il server tocca i dati dell'email e dell'aid solo se users/<email> ha `uid` uguale a quello del gettone e non
  ha più `pw`; profilo di un altro uid, senza uid o con pw: 403 `not-owner` e niente cancellato (l'app scrive "Questo
  profilo non risulta collegato al tuo accesso..."). Profilo che non c'è: solo dati dell'uid e Authentication.
- Accesso recente anche sul server: `auth_time` del gettone entro 5 minuti, altrimenti 401 `recent-login` (l'app conferma
  la password, o Google/GitHub, subito prima).
- Il profilo non si ricrea più durante l'eliminazione: `AppData.freezeUserData(email)` (src/services/appdata.js) butta i
  salvataggi in attesa, i nuovi e quelli di `flushUserData` (timer della rete, nuova conferma), e aspetta quello già
  partito; lo toglie `resetUser` in App.jsx o l'eliminazione non riuscita.
- Eliminazione fatta dall'app (server assente) con `stripeSubscriptionId` nel profilo: si ferma prima di cancellare
  ("Hai un abbonamento attivo: riprova più tardi, il server non risponde"), perché solo il server annulla Stripe.
- `createDeleteServer`: i 25 secondi valgono anche per leggere la risposta; scaduti, la richiesta si interrompe
  (AbortController) e l'app NON cancella da sé (il server potrebbe star ancora lavorando): "riprova". Cancella da sé solo
  se la richiesta non parte (niente rete), con 503 o con una risposta che non è della funzione.
- Leghe: anche quelle lasciate prima (trovate per membro), mai un posto "uscito" creato dove non c'era; `FantaL.leaveLeague`
  ora toglie anche nome, squadra e storia. Chat: niente più pulizia "per nome" dei messaggi senza aid. Stripe 404 =
  "pending" (non "annullato"). Inventario: + playPurchases; promouse anche per uid (api/promo.js scrive ora `uid`).
- Lacune note: (1) promouse/<codice>_<uid> scritti prima di oggi per codici già tolti da bt-promo non hanno l'uid nel
  documento: si trovano solo leggendo tutta la raccolta, non lo fa (contengono solo l'ora d'uso). (2) La vecchia raccolta
  `chat/**` (regola ancora in docs/firestore.rules) non la scrive nessuna versione dell'app di oggi né della 2.0: forma dei
  documenti sconosciuta, non si tocca; se Edoardo vede documenti lì dentro nella console, vanno guardati a mano.
  (3) Le regole di Firestore permettono ancora a chi ha un account con l'email di un altro di leggere e cancellare
  users/<quell'email> dal telefono (non controllano `email_verified`): da sistemare a parte.
- Edoardo: niente di nuovo da configurare.
Verified: `node test/unit/delete-account.test.js && node test/unit/account.test.js && node test/unit/play-verify.test.js && node test/unit/appdata.test.js && node test/unit/fantaleague.test.js && node test/build-test.js && JOBS=2 timeout 590 bash test/logs/run-some.sh run31-account run32-chat run33-playstore run142-google-github run10 run8`

## 12/12 Job 1: pagamenti che reggono (Stripe in ordine, Google Play controllato dal server)
Problemi trovati: un avviso di Stripe doppio o arrivato in ritardo (un `customer.subscription.deleted` vecchio dopo un
`updated` più nuovo) poteva spegnere il Premium di chi paga; nell'APK il Premium di Google Play lo dava l'app da sola
(`app2.premium`, src "play", senza controllo) e un acquisto rimasto a metà (indietro, app chiusa, rete persa) non si
recuperava mai. Ora:
- `api/stripe-webhook.js`: la firma si controlla come prima. Ogni avviso applicato si segna in `stripeEvents/<id>` (solo
  server): lo stesso avviso di nuovo → 200 e niente. Ordine: nell'account `stripeEventAt` (ms, quando Stripe ha creato
  l'ultimo avviso applicato); un avviso più vecchio si ignora, e uno che toglie il Premium si ignora se è di un altro
  abbonamento (non quello salvato). La scrittura vale solo se l'account è ancora quello letto (`updateTime`), altrimenti
  si rilegge (3 volte, poi 500 e Stripe riprova). Scrittura non riuscita → 500 e avviso non segnato.
- `api/play-verify.js` (nuova, POST `{ idToken, purchaseToken, productId }`): controlla l'acquisto con l'API Google Play
  Developer (`purchases.subscriptionsv2.get` per `premium_stagione`, `purchases.products.get` per `caffe`; pacchetto
  `com.bt.formula1` da capacitor.config.json), lo conferma a Google (acknowledge) se non lo era e solo dopo scrive in
  `users/<email del gettone>`: `isPremium`, `plan` ("stagione"/"mese"), `premiumSource: "play"`, `premiumUntil` (scadenza
  di Google). Vale con abbonamento attivo, nel periodo di tolleranza o disdetto ma non scaduto. Un acquisto, un account:
  `playPurchases/<SHA-256 del token>` = { email } (solo server; lo stesso token da un altro account → 409). Il caffè si
  conferma e basta. 401 senza gettone, 503 senza `FIREBASE_SERVICE_ACCOUNT` o se l'account di servizio non ha i permessi
  nella Play Console (`play-access`). `api/_lib/pay.js`: pass di Google anche per androidpublisher (`token("play")`),
  `playApi`, `getDocMeta`, `patchUser(..., { updateTime })`.
- App: l'acquisto Premium si fa con `autoAcknowledgePurchases: false` (conferma solo dal server: se il server non lo
  conferma entro 3 giorni Google rimborsa), poi va al server; "Premium attivo" solo col suo sì, dopo aver riletto il
  profilo (`Account.reload`). Senza risposta: "Pagamento ricevuto da Google Play: il Premium si attiva appena lo
  confermiamo...". A ogni apertura (solo APK) `Billing.sync` manda al server gli acquisti che Google Play vede sul
  telefono (così si recuperano quelli rimasti a metà o in attesa) e consuma un caffè rimasto da consumare. Il vecchio
  `app2.premium` con src "play" non vale più e si spegne all'apertura. Premium di Google Play scaduto (`premiumUntil`
  passato) non vale finché l'app non lo riconferma. `account.js` non sposta più in app2 un `isPremium` scritto dal server.
- Regole: `stripeEventAt` tra i campi che scrive solo il server (da incollare nella console di Firebase).

Cosa deve fare Edoardo (l'account Play è sospeso: la prova vera solo dopo la riattivazione, con un tester di licenza):
1. Google Cloud console, progetto del progetto Firebase dell'app: API e servizi → Libreria → "Google Play Android
   Developer API" → Abilita.
2. Play Console → Utenti e autorizzazioni → Invita nuovi utenti → l'email dell'account di servizio (il `client_email`
   del JSON messo in `FIREBASE_SERVICE_ACCOUNT`) → Autorizzazioni dell'account (o dell'app Sector 4): "Visualizza dati
   finanziari, ordini e risposte ai sondaggi sulla cancellazione" e "Gestisci ordini e abbonamenti" (serve per la
   conferma) → Invita. Google può metterci fino a 24-36 ore a far valere i permessi: prima la funzione risponde 503.
3. Vercel: nessuna variabile nuova. Servono quelle che ci sono già: `FIREBASE_SERVICE_ACCOUNT` (Google Play e
   Firestore) e, per Stripe, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PREMIUM`.
4. Firebase console → Firestore → Regole: incollare `docs/firestore.rules`.
5. Play Console: i prodotti restano `premium_stagione` (piani base `stagione`, `mese`) e `caffe`.

Prove: `test/unit/play-verify.test.js` (nuova, 9), `test/unit/stripe-webhook-order.test.js` (nuova, 7, falliscono 6
senza la modifica del webhook), `test/unit/billing.test.js` (+2, 1 aggiornata: ora il Premium solo col sì del server),
run86 (+1: senza server niente Premium, alla riapertura si recupera; fallisce col codice di prima), run70 e run102 col
server finto (`fakePlayVerify` in test/e2e/helpers.js), regole +4. run76 "degrado gomme nel weekend del Messico"
fallisce anche senza queste modifiche: da guardare a parte.
Verified: `node test/unit/play-verify.test.js && node test/unit/stripe-webhook-order.test.js && node test/build-test.js && JOBS=2 bash test/logs/run-some.sh payments-api billing account compat delete-account run86-pro-pagamenti run102-premium run70-sistemazioni run33-playstore run140-f1pass-promo-sconto`

## 12/12 Job 1, revisione A (server)
Problemi trovati dalla revisione di feb600d: Stripe e Google Play scrivevano gli stessi campi (isPremium, premiumSource,
premiumUntil) e si cancellavano a vicenda (un `deleted` di Stripe spegneva il Premium di Google Play, e il "deleted"
in ritardo di un abbonamento vecchio quello nuovo); due avvisi di Stripe dello stesso secondo valevano nell'ordine di
arrivo; un avviso per un account che non c'è si segnava come applicato (un "Resend" poi non valeva); ogni 400 di
Firestore si leggeva come "documento cambiato"; Google Play: scaduto o rimborsato non toglieva mai il Premium, nessun
modo di ricontrollare dal sito, acquisto non legato all'account, conferma a Google prima di sapere se l'account c'è.
Ora (solo server: api/_lib/pay.js, api/stripe-webhook.js, api/play-verify.js):
- Campi nuovi in `users/<email>`, scritti solo dal server:
  `stripe: { subs: { <id abbonamento>: { status, until, plan, at } }, customerId }` (al massimo 5 abbonamenti) e
  `play: { status: "active"|"inactive", until, plan, productId, key, checkedAt }` (riassunto di tutti i suoi
  `playPurchases`). `isPremium`, `premiumSource`, `premiumUntil`, `plan` (quelli che legge l'app) si ricalcolano da
  tutte le fonti a ogni scrittura del server (`writePremium`/`premiumOf` in pay.js): Premium se almeno una fonte è
  attiva, `premiumUntil` la scadenza più lontana. Restano `stripeSubscriptionId` (l'abbonamento attivo più lungo, se no
  l'ultimo: lo usa api/delete-account.js), `stripeCustomerId`, `stripeEventAt`. Gli account scritti prima si leggono dai
  campi di prima.
- Stripe: con `STRIPE_SECRET_KEY` il webhook chiede a Stripe lo stato di adesso dell'abbonamento
  (GET /v1/subscriptions/<id>) e scrive quello, così l'ordine di arrivo non conta; se Stripe non risponde 500 e
  l'avviso non si segna (Stripe riprova). Restano `stripeEvents/<id>` (doppioni) e il filtro sugli avvisi più vecchi,
  ora per abbonamento. `stripeEvents/<id>` ha `expireAt` (fra 90 giorni). Account che non c'è: 200 ma avviso non segnato.
  Mensile riconosciuto dal prezzo `STRIPE_PRICE_PREMIUM_MONTH` (o dal metadata della sessione di checkout).
- `patchUser`: rilegge solo con FAILED_PRECONDITION; ogni altro errore → 500 (Stripe riprova).
- Google Play: prima si guarda che l'account esista (se no 404, niente conferma a Google); se Google dà
  `obfuscatedExternalAccountId` (l'`appAccountToken` dell'app = aid) deve essere l'aid dell'email del gettone, se no
  409 `owned` ("il primo che lo manda" solo per gli acquisti senza). Attivo = ACTIVE, IN_GRACE_PERIOD o CANCELED con
  scadenza futura; scaduto, sospeso, in pausa, rimborsato → `play.status: "inactive"` e Premium ricalcolato (resta se
  Stripe è attivo). `playPurchases/<SHA-256 del token>` ora tiene anche `productId`, `token` (serve per ricontrollare;
  solo server), `status`, `state`, `until`, `plan`, `checkedAt`. Conferma che non riesce ma Google dice già confermato
  (o Premium di quell'acquisto già scritto) → va bene. Nuovo: POST /api/play-verify `{ idToken, refresh: true }`
  ricontrolla con Google tutti gli acquisti dell'email e riscrive i campi (per il sito dopo un rinnovo).

Cosa deve fare Edoardo:
1. Vercel: `STRIPE_SECRET_KEY` adesso serve anche al webhook (c'è già per il checkout: controllare che sia la chiave
   dello stesso modo, test o live, del segreto del webhook). Se manca il webhook usa lo stato scritto nell'avviso, con
   il filtro sugli avvisi vecchi, come prima, e scrive "manca STRIPE_SECRET_KEY" nei log di Vercel.
2. Facoltativo: Firebase console → Firestore → TTL → regola sulla raccolta `stripeEvents`, campo `expireAt`: gli avvisi
   vecchi di 90 giorni si cancellano da soli.
3. Regole: i campi `stripe` e `play` vanno protetti come gli altri del server; lo fa il prossimo job (regole + app).

Prove: stripe-webhook-order (+7: Stripe e Google Play insieme, due abbonamenti, stesso secondo, Stripe che non
risponde, senza chiave, 400 non FAILED_PRECONDITION, expireAt; account che non c'è non segnato), play-verify (+6:
tolleranza, scaduto → isPremium false, scaduto con Stripe attivo, refresh, legame di Google 409, conferma già fatta;
account che non c'è: niente conferma), payments-api (+2). Le tre prove "insieme" falliscono col server di prima.
Verified: `node test/unit/stripe-webhook-order.test.js && node test/unit/play-verify.test.js && node test/unit/payments-api.test.js && node test/unit/delete-account.test.js`

## 12/12: Fanta Oscar 2026 (design "Sector 4: Fanta Oscar 2026")
A stagione finita (`seasonOver`, 3 ore dopo il via dell'ultima gara) la pagina FANTA mette in cima la classifica finale
della lega (i primi 3 e tu) con l'ingresso "FANTA OSCAR 2026"; la squadra 2026 resta da guardare (striscia PARC FERMÉ,
niente cambi, nome bloccato). Ospiti e chi non ha una lega: niente di nuovo (solo il parc fermé). In piena stagione nulla.
- Pagine (pezzo a parte `src/oscar/FantaOscar.jsx`, React.lazy come FineStagione): la serata (sipario), candidati con
  la busta da aprire, vincitore, peggior scambio (senza busta, come nel design), tutti i premi. Testi e struttura del
  design, stile dell'app; animazioni solo transform/opacity, ferme con "Rimuovi animazioni".
- Premi (`src/logic/fantaoscar.js`, solo dati veri della lega: storia delle squadre + risultati di Jolpica; un premio
  senza dati non c'è): Miglior acquisto (pilota entrato in squadra che da quel GP, finché è rimasto, ha fatto più punti;
  senza "punti per milione": i prezzi pagati non sono nella storia), Peggior scambio (venduto che da quel GP a fine
  stagione ha fatto più punti di chi è entrato al suo posto), Re del 2X, Ultimo secondo (cambi a meno di 5 minuti dalla
  chiusura), Fedeltà assoluta (meno cambi, tra chi ha giocato almeno metà dei GP), Rimonta dell'anno (classifica coi
  punti dei GP, senza bonus, solo tra chi ha giocato). Niente voti: i vincitori escono dai numeri. Contano i weekend con
  gli orari delle sessioni (oggi dal GP 16), come i punti delle leghe.
- Non fatti perché mancano dati o funzioni: badge "Mani di burro" nel profilo, premi in "Bacheca › Trofei".
- Card per la chat: nuovo tipo di link "oscar" (compat.js `LINK_TYPES`, App `LINK_KINDS`/`LINK_SHEET`): si sceglie la
  stanza e in chat la card si apre con una riga per premio. Le app vecchie vedono solo il testo.
- Storia Instagram: immagine 1080×1920 su canvas; sul telefono menu di Android (Filesystem + Share), sul sito
  condivisione del browser o download. Gli aiuti di condivisione sono passati da Wrapped.jsx a `src/ui/share-image.js`.
Cosa deve fare Edoardo: niente (nessuna chiave, nessuna console). In fondo alla storia c'è il profilo Instagram di Admin.
Verified: `node test/unit/fantaoscar.test.js && node test/build-test.js && JOBS=2 bash test/logs/run-some.sh run153-fanta-oscar run151-fine-stagione run150-wrapped run63-fanta run110-lega-bt run74-chat-link`

## 12/12 Job 1, revisione B (regole e app)
Il Premium vale solo se lo scrive il server; l'utente non può più darselo da solo.
- Regole (`docs/firestore.rules`): l'utente non mette, non cambia e non TOGLIE i campi del server (isPremium, plan,
  premiumSource, premiumUntil, stripe, play, legacyPremium, stripeSubscriptionId, stripeCustomerId, stripeEventAt,
  isAdmin). Prima poteva toglierli: togliendo premiumSource e premiumUntil restava isPremium senza scadenza (Premium per
  sempre). Cancellare tutto il profilo (Elimina account) resta permesso; stripeEvents e playPurchases restano chiuse.
  Per questo entrando l'app non toglie più isPremium e plan dei profili della 1.0 (`src/services/account.js`): il
  salvataggio sarebbe fallito tutto.
- App (`src/App.jsx`): `app2.premium.sub` (scrivibile dall'utente) non dà più il Premium. La prova gratuita resta com'era.
  Il vecchio Premium di Google Play (src "play", scritto dall'app prima del 12/12) si toglie solo con una risposta certa
  (abbonamento attivo, scaduto, non valido, di un altro account, o Google Play non ne vede nessuno); senza rete, con 503
  o a tempo scaduto (15 s) resta, al massimo 7 giorni dal primo tentativo (salvato sul telefono, `bt-legacy-play`).
- Rinnovi: Premium di Google Play con 3 giorni di tolleranza dopo premiumUntil; all'apertura (anche sul sito), se è
  scaduto, una volta per sessione `play-verify` con `refresh: true`, poi si rilegge il profilo.
- Acquisto con l'app aperta: il plugin (@capgo/native-purchases 8.9.6) ha l'avviso degli acquisti solo su iOS, quindi la
  sync riparte quando l'app torna davanti (al massimo una volta al minuto). Acquisto e sync uno alla volta
  (`src/services/billing.js`).
- Premium della 1.0: `api/premium-migrate.js` (solo admin, admins/<email>): chi ha app2.premium.sub (non Google Play) o
  isPremium senza fonte e senza Premium del server riceve legacyPremium e premiumSource "legacy", isPremium true,
  premiumUntil null (senza scadenza; `premiumOf` in `api/_lib/pay.js`). Tasto "Sposta i Premium vecchi" nel Pannello
  Admin, scheda PROMO; si può ripremere (chi è già spostato si salta; se dice "Ne restano", premere di nuovo).
- Elimina account (`api/delete-account.js`): annulla tutti gli abbonamenti di `stripe.subs` non finiti, non solo
  stripeSubscriptionId.
Cosa deve fare Edoardo: 1) incollare `docs/firestore.rules` nella console di Firebase (Firestore, Regole, Pubblica);
2) dopo aver pubblicato su Vercel e aggiornato l'app, aprire il Pannello Admin, PROMO, e premere una volta "Sposta i
Premium vecchi" (subito: finché non lo premi chi aveva il Premium della 1.0 non lo vede). Serve FIREBASE_SERVICE_ACCOUNT
su Vercel (c'è già per i pagamenti).
Verified: `node test/unit/billing.test.js && node test/unit/play-verify.test.js && node test/unit/delete-account.test.js && node test/unit/payments-api.test.js && node test/unit/premium-migrate.test.js && node test/unit/account.test.js && node test/build-test.js && JOBS=2 bash test/logs/run-some.sh run86-pro-pagamenti run102-premium run70-sistemazioni run33-playstore run153-fanta-oscar run31-account` e le regole con l'emulatore (COMMON: RULES_OLD = regole del commit 8e9e1a3)

## 13/12 Job 3: messaggi della chat al massimo di 500 caratteri (QA, Alta)
Prima un messaggio non aveva limiti: uno enorme (fino a 1 MB) arrivava a tutti, rallentava la chat e poteva riempire
il documento della stanza, così nessuno scriveva più.
- App: il campo del messaggio accetta al massimo 500 caratteri; `Chat.send` (`src/services/chat.js`) rifiuta un testo
  più lungo con "Messaggio troppo lungo: al massimo 500 caratteri." (codice `too-long`, anche come avviso). Il titolo
  di un link mandato senza testo si taglia a 500, non si rifiuta. Una segnalazione porta al massimo i primi 500
  caratteri del messaggio (`reportToStore` in `src/services/compat.js`), così si segnalano anche i messaggi vecchi lunghi.
- Regole (`docs/firestore.rules`, shared/bt-chat-* e bt-chat-reports): il documento ha solo `__arr` (una lista); ogni
  scrittura dell'utente aggiunge al massimo un elemento, una mappa con `txt` di al massimo 500 caratteri e `user` di al
  massimo 60. Togliere elementi resta permesso; cancellare tutto il documento di una stanza ora lo fa solo l'admin
  (nessuna delle due app lo faceva da utente). L'admin scrive come prima; i feedback (bt-feedback-*) come prima.
  Con queste regole la 1.0 non riesce a mandare un messaggio di più di 500 caratteri (le dice "Messaggio non inviato").
- Bolle: le parole lunghissime vanno a capo; un messaggio più alto di 8 righe (o più lungo di 600 caratteri, i vecchi)
  si vede in 8 righe con "Mostra tutto" (tasto vero, aria-expanded) che lo apre e "Mostra meno" che lo richiude
  (line-clamp, nessuna animazione).
Cosa deve fare Edoardo: incollare `docs/firestore.rules` nella console di Firebase (Firestore, Regole, Pubblica).
Verified: `node test/unit/chat.test.js && node test/unit/compat.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run32-chat run72-trofei-chat run74-chat-link run34-admin` e le regole con l'emulatore (COMMON: RULES_OLD = regole del commit c87b48e)

## 13/12: prove del Premium di nuovo verdi (dati di prova)
Dopo la revisione B dei pagamenti (12/12) il Premium vale solo coi campi scritti dal server; il Firestore finto delle
prove (`test/fake/fake-firebase.js`, seed `pro`) metteva solo `app2.premium.sub`, quindi 9 prove del Premium fallivano
(archivio, replay, Box, Second Screen, radio, notifica che apre il Replay). Ora il seed `pro` scrive anche
`isPremium: true, plan: 'stagione', premiumSource: 'stripe'`, come un abbonato vero. Nessuna modifica all'app.
Confronto col commit 5ddf791 (prima di 18, 1 e Fanta Oscar): queste falliscono uguali anche lì, quindi erano già rotte:
weekend, run103-push, run11, run117-enzo-giro, run134-schermo-pc, run50-colori, run76, run79-feste, run80-sessioni, run9,
run97-calcolatrice, smoke (es. smoke cerca ancora "ACCEDI", il login nuovo del 5/12 dice "Continua con email"). Da
sistemare in un lavoro a parte. run146-diretta-pc fallisce solo con la macchina carica (da sola 3/3).
Verified: `node test/build-test.js && JOBS=2 bash test/logs/run-some.sh run114-archivio run99-automatici run101-tv run14 run115-replay-mappa run129-quadrante-box run133-a-capo run40-openf1` (tutte ok)

## 13/12 Job 6: testo grande del telefono (QA, Alta)
Su Android la WebView ingrandisce tutti i testi con la grandezza del carattere del telefono: al 150-200% tasti, barra
in basso e numeri grandi si sovrapponevano.
- APK (`scripts/prepare_android.py`, sezione "13/12 TESTO GRANDE"): MainActivity ha un `onResume` che rimette textZoom
  tra 85 e 130 (fontScale x 100), ogni volta che l'app torna davanti. Chi usa il testo grande lo ha fino al 130%, mai
  di più. Se MainActivity non ha l'onCreate atteso lo script si ferma con un ERRORE. Prova sul progetto Android finto:
  `test/unit/prepare-android-icons.test.js` (onResume una volta sola, anche rifacendo lo script).
- App, a 130% su 360 px: il gradino del podio (classifiche Piloti e Costruttori) ha un'altezza minima e non più fissa
  (il numero del 3° si tagliava); il titolo "ESPLORA IL CIRCUITO" può andare a capo (finiva sotto la freccia); nel
  Circuit Spec Clash le colonne dei numeri si allargano se serve ("342 km/h" usciva dalla scheda). Al 100% non cambia
  niente a 360 e 390 px (schermate prima e dopo uguali); a 320 px il titolo rosso va su 2 righe invece di uscire di
  qualche px dal suo spazio.
- Prova nuova `test/e2e/run154-testo-grande.js`: testo per 1,3 come la WebView (anche le grandezze in cqw), controlla
  Home con la barra in basso, Race con le classifiche, pagina del circuito (programma del weekend) e Profilo: niente
  testo tagliato, fuori dal suo tasto o riquadro, coperto o sovrapposto, niente pagina che scorre di lato, nomi delle
  schede separati. Schermate in `test/logs/run154/`; `ZOOM=0` le rifà al 100%. Sul codice di prima trovava 8 problemi.
- Da fare a parte: nel Fanta (squadra) a 130% il prezzo e la variazione delle carte dei piloti ("$0.3M") e il tasto
  "Riempi" si tagliano; il Fanta e il Wrapped non sono ancora nella prova.
Cosa deve fare Edoardo: niente da configurare; il limite al 130% vale dal prossimo APK.
Verified: `python3 -m py_compile scripts/prepare_android.py && node test/unit/prepare-android-icons.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run154-testo-grande run62-podio run128-trackside run144-copertine-gp run147-mappa-app run15 run22 run87-campione run133-a-capo`

## 13/12 Job 4 + 19: invii senza rete e lo stesso account su due telefoni (QA, Media)
- Senza rete (4): Firestore tiene una scrittura in coda e la manda quando la rete torna, anche dopo i 20 secondi in cui
  l'app smette di aspettare. Dove rimandare non raddoppia niente, il tempo scaduto (codice "timeout") ora dice la verità:
  chat "Senza rete: il messaggio parte appena torna la connessione. Se non lo vedi, rimandalo." (CHAT_MSG.queued),
  Lettera a Babbo Natale (LETTERA_MSG.queued: rispedendo dallo schermo resta lo stesso id) e notifica dell'admin
  (NOTIF_QUEUED in App.jsx). Rifiutato dalle regole o senza Firebase caricato resta il testo di prima ("Messaggio non
  inviato: controlla la connessione e riprova."). Restano col testo di prima anche segnalazioni e reazioni della chat,
  feedback (id nuovo a ogni invio), "Non salvato" dell'admin e del nome nel Profilo, Rilevatore di bluff.
- Due telefoni (19), ritorno nell'app: dopo più di 60 secondi via (appStateChange nell'APK, visibilitychange sul web) si
  rileggono profilo (Account.reload) e dati personali (AppData.reloadUserData). Le chiavi che questo telefono deve ancora
  salvare (AppData.pendingKeys: in attesa o in scrittura) e quelle cambiate e non ancora mandate tengono il valore di
  qui. Niente ascolto in tempo reale e niente letture a giro fisso.
- Due telefoni (19), trofei: app2.trophies (GROW_KEYS in appdata.js) si salva in una transazione (firebase.dbTransact)
  che rilegge i trofei su Firebase e aggiunge quelli che qui mancano: due trofei vinti su due telefoni restano tutti e
  due. Le altre chiavi si scrivono intere come prima (vince l'ultimo che salva). "Elimina account" ferma anche la
  transazione. Senza rete la transazione non va in coda: resta in attesa e riparte al giro di ogni minuto o quando torna
  la rete.
Cosa deve fare Edoardo: niente da configurare (le regole di Firestore non cambiano).
Verified: `node test/unit/appdata.test.js && node test/unit/chat.test.js && node test/unit/account.test.js && node test/unit/lettera.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run32-chat run86-pro-pagamenti run31-account`

## 13/12 Job 14: iscrizione interrotta fra Authentication e il profilo (QA, Media)
- Prima: con l'app chiusa fra i due passi dell'iscrizione con email (account di Authentication creato, users/<email>
  no) l'accesso creava da solo un profilo minimo "Tifoso XXXX" senza data di nascita (età minima saltata, nome mai
  scelto) e una nuova iscrizione con la stessa email diceva "Email già registrata".
- Ora (src/services/account.js): l'accesso con email e password senza profilo (profilo letto e assente, non senza rete)
  risponde `{ needProfile: true, email, name: "", provider: "password" }` come Google e GitHub; l'app (LoginScreen in
  src/App.jsx) mostra la stessa schermata di "Ultimo passo" con titolo "Completa l'iscrizione" e la riga "Manca qualche
  dato per finire l'iscrizione." (nome, data di nascita con le regole dell'età, da quanti anni segui la F1, che tifoso
  sei); il profilo lo crea completeSocial (senza `via`). Annulla, il tasto indietro e le frecce in alto escono da
  Authentication (le frecce anche per "Ultimo passo" di Google). Riaprendo l'app con la sessione di un account senza
  profilo (email o Google) loadProfile esce, mai il profilo minimo: si finisce al prossimo accesso. Senza rete come
  prima; il passaggio degli account della 1.0 (pw) come prima.
- register(): se Authentication risponde email-already-in-use e il profilo non c'è, si prova ad entrare con la password
  appena scritta: se va si crea il profilo con i dati dell'iscrizione (stessi due tentativi; se il profilo non si salva
  si esce soltanto, l'account di prima non si cancella); con un'altra password resta "Email già registrata".
- Prove: test/unit/account.test.js (6 casi nuovi; tolto quello del profilo "Tifoso XXXX", comportamento cambiato) e
  test/e2e/run155-completa-iscrizione.js (account senza profilo nel Firebase finto: schermata, completamento, Annulla,
  freccia, REGISTRATI sopra l'account).
- Da guardare: con le regole pubblicate il 6/12 (users/<email> lo legge solo il proprietario) peekUser prima di entrare
  riceve sempre permission-denied e register() risponde "Email già registrata" anche a un'email nuova (provato col
  Firebase finto che rifiuta come le regole); il Firebase finto non applica le regole, quindi le prove non lo vedono.
Cosa deve fare Edoardo: niente da configurare per questo lavoro (regole di Firestore invariate).
Verified: `node test/unit/account.test.js && node test/unit/oauth-login.test.js && node test/unit/delete-account.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run155-completa-iscrizione run31-account run142-google-github`

## 13/12 (QA P0): iscrizione con email e accesso degli account 1.0 con le regole del 6/12
- Le regole fanno leggere users/<email> solo a chi è dentro con quell'email: src/services/account.js non legge più il
  profilo prima di entrare (tolto peekUser, al suo posto readUser e dropNew).
- register(): prima createUserWithEmailAndPassword, poi la lettura del profilo. Profilo già presente (anche un account
  1.0 non passato) → l'account appena creato si cancella, si esce, "Email già registrata". Account di Authentication già
  esistente con la stessa password: senza profilo si finisce l'iscrizione (QA 14), con il profilo si entra e basta.
- login() della 1.0: password sbagliata in Authentication → si crea l'account con la password scritta e si legge il
  profilo: pw uguale → passa (uid, migrated, via pw); pw diversa o assente → "Password errata"; nessun profilo →
  "Account non trovato". In tutti i casi falliti l'account appena creato si cancella. Password più corta di 6 caratteri:
  non si può controllare, messaggio weak-old (testo reso neutro, rimanda a "Password dimenticata?").
- resetPassword(): solo se nessuno è dentro sul telefono, account creato con password a caso, poi il profilo: con pw
  passa, senza profilo l'account si cancella; si esce e parte l'email come prima.
- Firebase finto (test/fake/fake-firebase.js): seed usersRule (o firebase.__fake.usersRule = true) applica la regola
  vera alle letture di users/<id> (permission-denied se non sei tu o admin). Spenta di serie: accesa solo in
  test/unit/account.test.js (tutte le prove del file) con un caso nuovo; una prova aggiornata (password sbagliata di 2
  caratteri ora dà weak-old, comportamento cambiato).
- Da guardare: un account 1.0 non ancora passato lo può prendere chiunque conosca l'email (crea l'account di
  Authentication con l'email e le regole lo fanno "proprietario" del profilo, senza email verificata). Era così anche
  prima con un client modificato; si chiude solo lato regole o server (per esempio una funzione che fa il passaggio).
Cosa deve fare Edoardo: niente da configurare (regole di Firestore invariate).
Verified: `node test/unit/account.test.js && node test/unit/oauth-login.test.js && node test/unit/delete-account.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run31-account run142-google-github run155-completa-iscrizione run86-pro-pagamenti`

## 13/12: notifiche controllate, al massimo una al giorno e mai tra le 22 e le 8
- Promemoria sul telefono (src/services/reminders.js plan): un solo promemoria per giorno di Roma, dopo le ore di
  silenzio (prefs.quiet resta modificabile). Priorità: inizio gara, qualifiche, sprint (anche qualifiche sprint), altri
  avvisi delle sessioni (pole position, metà gara), serie in pericolo, giro di Pit Swipe, prova Premium.
- Notifiche dell'admin (api/push.js): tra le 22 e le 8 di Roma non parte niente (`{ ok: true, sent: 0, quiet: true }`,
  resta nella campanella, non si rimanda); una sola al giorno di Roma: si prenota pushday/<AAAA-MM-GG> (createDoc) prima
  dell'invio, se c'è già `{ ok: true, sent: 0, daily: true }`; se Google rifiuta il giorno si libera. Ogni pushlog ha
  `day`. Più notifiche nella stessa chiamata: parte solo la prima.
- App admin: messaggi in italiano per quiet e daily (src/services/push.js NOTE, src/App.jsx sendNotif).
- Prove: test/unit/reminders-daily.test.js (nuova), push-api.test.js (3 casi nuovi); aggiornate halfway, pole,
  swipe-services (comportamento cambiato: avvisi dello stesso giorno non si sommano più).
- Da guardare: run103-push fallisce già su HEAD (iscrizione al tema), invariata.
Cosa deve fare Edoardo: niente da configurare. pushday/ e pushlog/ restano senza regole (solo il server le usa).
Verified: `node test/unit/reminders-daily.test.js && node test/unit/push-api.test.js && node test/unit/push-client.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run99-automatici`

## Glossario al tocco nelle notizie (13/12)
- Nuovo `src/logic/glossary.js`: 43 termini di F1 (id, parole da riconoscere, parole semplici, spiegazione) e `findTerms(testo)`
  (prima occorrenza di ogni termine, parole intere, termine più lungo prima, al massimo 8 per articolo).
- `ArticleScreen` (src/App.jsx): nel testo dell'articolo i termini sono pulsanti sottolineati ("Cos'è <termine>") che aprono
  un foglio dal basso (spiegazione, "Chiudi", Escape, tocco fuori, tasto indietro; il fuoco torna sulla parola, nessuna animazione).
  Per i tipi di tifoso "matricola" e "nuovo" accanto compaiono le parole semplici tra parentesi.
- Il DRS è spiegato come usato fino al 2025; per il 2026 ci sono ali attive e spinta elettrica extra. Niente MGU-H né numeri.
- Edoardo non deve configurare nulla.
- Verified: `node test/unit/glossary.test.js` (16 passati, 0 falliti); `JOBS=1 bash test/logs/run-some.sh run156-glossario run57-articolo run112-salvati`.

## Enzo nuovo: foglio dal basso, pallino in Home, risposte vere senza AI (13/12)
- Nuovo `src/logic/enzo-brain.js` (puro, CommonJS): `understand(testo)` → { intent, target } con parole chiave italiane
  (accenti ed errori di battitura tollerati): greet, capabilities, gp_times, standings_drivers, standings_teams, news, go
  (schede ANSWER/DEMO di enzo.js), unknown. `answer(intent, data, now)` → { steps, text, sources, go?, card? } solo dai dati
  passati da App.jsx (`enzoData`): prossimo GP con gli orari ufficiali (CIRCUIT_INFO.weekend) in ora di Roma col giorno,
  classifiche mostrate in app (primi 3 + pilota/scuderia del cuore), ultime 3 notizie (titolo, autore, prima frase copiata;
  le Premium per chi non è Premium dal sommario). Quello che non sa lo dice ("Questa non la so: chiedimi orari, classifiche,
  notizie o il Fanta. ..."). Senza orari ufficiali dice solo il giorno della gara; a fine calendario lo dice.
- `EnzoChat` (src/ui/guida.jsx) rifatto come nel disegno: foglio dal basso con la faccia di sempre (LiveOrb rossa), 6
  riquadri (Allega dall'app e la graffetta dicono "In arrivo": gli allegati sono il job B), "Sto pensando…" con i passi veri
  ogni 250 ms (subito con Rimuovi animazioni), "Ferma" (tiene i passi fatti), fonte in fondo (quella di una notizia la apre).
  Finestra con il fuoco dentro; Esc, tasto indietro e tocco fuori chiudono subito, la X con la frase di congedo del copione.
  Quando porta in una scheda il foglio si fa piccolo dalla parte con più posto (run117 ora passa: su HEAD falliva perché il
  foglio copriva la squadra del Fanta). Tolta la barra che diventava palla (BarMorph).
- `EnzoBubble`: pallino di Enzo in Home in basso a destra sopra la barra (nascosto con fogli e finestre aperte, giro guidato,
  Novità, Mini Pit Board); con Rimuovi animazioni non pulsa. I tre tocchi e la Novità "enzo" aprono Enzo come prima.
- Edoardo non deve configurare nulla.
- Verified: `node test/unit/enzo-brain.test.js && node test/unit/enzo.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run117-enzo-giro run116-effetti run121-novita-vai`

## Enzo B: conti del Fanta, allegati dell'app, azioni con conferma, limite al giorno (13/12)
- `src/logic/enzo-brain.js`: conti veri della squadra (`fanta_value`, `fanta_budget`, `fanta_sell`: per ognuno pagato → oggi, totale e differenza; budget = budget + guadagni − pagato; cambi gratis). "Conviene vendere X" dà i numeri e dice che è una scommessa, non un consiglio. Senza squadra (o da ospite) lo dice e offre "Apri il Fanta". Scheda "Enzo fa i conti" (`CalcCard`: blocco a spaziatura fissa scritto veloce, fermo con Rimuovi animazioni).
- Allegati solo dell'app (graffetta o riquadro "Allega dall'app"): La mia squadra, Classifica piloti, Classifica costruttori, Prossimo GP, Ultima notizia letta (solo quelli che esistono per l'utente). Chip sopra il campo; squadra → conti, classifiche → primo e distacchi, GP → orari in ora di Roma, notizia → titolo, fonte, prima frase (si apre). Niente foto o file del telefono.
- Azioni con conferma (`ActionCard`, "Conferma"/"Annulla", niente prima di Conferma): crea lega (chiede il nome se manca), entra in una lega col codice BT-XXXX, salva l'ultima notizia, accendi i promemoria dei GP (usano `createLeague`, `joinLeague`, `setSaved`, `notifPrefs.reminders` già nell'app). Premium ed elimina account sono solo pagine da aprire (Profilo col tasto "Elimina account" evidenziato, `data-delete-account`): Enzo non paga, non rimborsa, non disdice, non elimina. Ospiti: la scheda dice che serve l'accesso e ha "Accedi".
- Limite: 20 azioni confermate per giorno di Roma (50 con Premium), contate sul telefono per account (`bt-enzo-acts:<aid>` = { day, n }); risposte e pagine aperte non contano. "Azioni di oggi: 3 su 20" nella scheda; al limite Enzo lo dice e offre il tasto per farlo a mano dalla pagina.
- Edoardo non deve configurare nulla. Il limite sta solo sul telefono (non su server): chi cancella i dati dell'app lo azzera.
- Verified: `node test/unit/enzo-brain.test.js && node test/unit/fantaleague.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run117-enzo-giro run116-effetti`

## Enzo nel campo di ricerca, via il pallino (13/12)
- Tolto il pallino tondo di Enzo in Home (`EnzoBubble`, commit 3c7f9e9). Nel campo "Cerca o chiedi a Enzo…" della Home (ULTIME NEWS) c'è a destra un pulsante tondo scuro da 40 px con la faccia di Enzo (`EnzoFace` in `src/ui/guida.jsx`, `aria-label="Chiedi a Enzo"`, `data-enzo-search`). Apre Enzo; se nel campo c'è del testo, quel testo è la prima domanda (il campo resta com'era). Filtrare le notizie scrivendo funziona come prima. I tre tocchi restano.
- `EnzoChat` ha la prop `start` ({ ask } o { attach }), `enzoOpen(arg)` la riempie: serve anche al menu delle schede.
- Prove: `run157-enzo` aggiornata (il pulsante al posto del pallino) con un caso nuovo (scrivo "quando è la prossima gara", tocco il pulsante, Enzo risponde).
- Edoardo non deve configurare nulla.
- Verified: `node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo`

## Menù della pressione lunga sulle schede (13/12)
- Tenendo premuta una scheda della barra in basso (circa 450 ms, si annulla se il dito si muove più di 10 px o se lo alzi prima) si apre sopra la scheda un menù scuro (`TabMenu` in `src/App.jsx`): titolo piccolo, 3-5 righe, riga sottile e il "+" della pagina. Un tocco breve cambia scheda come prima; il rilascio dopo la pressione lunga non cambia scheda. Anche tasto destro, tasto Menù e Maiusc+F10 sulla scheda col fuoco. Si chiude col tocco fuori, Esc, tasto indietro di Android o scegliendo una riga; il fuoco entra nel menù (frecce, Home, Fine) e torna sulla scheda. Tick di vibrazione `fx.buzz("select")`. Animazione di 170 ms (`.tabmenu` in `App.css`), nessuna con "Rimuovi animazioni".
- Righe (tutte scorciatoie a cose già esistenti, stessi blocchi Premium/accesso dei bottoni originali; `tabMenuOf` in `App.jsx`):
  Home: Cerca notizie, Notizie salvate, Notifiche, Griglia dell'Avvento (solo con la festa Natale), Chiedi a Enzo.
  Garage: Pit Stop Challenge, Tire Strategy Predictor, Silly Season Predictor, Ghost Lap.
  Fanta: La mia squadra, Pronostici, Leghe, Fanta Oscar (solo a stagione finita con una lega), Chiedi a Enzo; sotto la riga: "+ Nuova lega" (col lucchetto se non Premium, tocca il bottone vero di Leghe).
  Race: Diretta (se c'è una diretta) oppure Prossimo GP e orari, Classifiche (se ci sono), Replay delle gare (non nel weekend di gara, lucchetto se non Premium), Chat dei tifosi, Chiedi a Enzo.
- "Chiedi a Enzo" (faccia di Enzo): Home apre solo Enzo; Fanta apre Enzo con "La mia squadra" allegata (solo se c'è una squadra); Race chiede "quando è la prossima gara". Niente di nuovo nel cervello di Enzo.
- Le righe che toccano bottoni della scheda (Fanta, Cerca, Prossimo GP) aspettano che la scheda sia montata (`menuGo`, fino a 2 s).
- Prova nuova: `test/e2e/run158-menu-schede.js` (foto in `test/logs/run158/`). run66-schede "da RACE a sinistra" fallisce uguale anche prima (9eacea8).
- Edoardo non deve configurare nulla.
- Verified: `node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run158-menu-schede run157-enzo run117-enzo-giro run56-swipe run71-animazioni-schede`

## Enzo: la X chiude senza congedo; gli admin usano Enzo come il terminale del Box (13/12)
- X, Esc, tasto indietro e tocco fuori chiudono Enzo subito. Il congedo lo dice solo se lo saluti tu in chat ("grazie", "basta", "a dopo"...: il rilevamento di prima in `src/logic/enzo.js`; "ciao" resta un saluto normale a cui Enzo risponde). `run117-enzo-giro` aggiornata (la X non dà più il congedo).
- Nuovo `src/logic/terminal-run.js` (`createTerminal(env).run(riga, d, io)`): tutto quello che succede quando si invia una riga del terminale (codici, righe di risposta, 5 errori → blocco di 30 s salvato in `bt-hack-guard`, codice promo, codice admin che su un non admin risponde come uno sbagliato). Lo usano `HackTerminal` e Enzo: stessi codici, stesse risposte, stesso blocco. `HackTerminal` si comporta come prima (run109, run119, run124 invariate e verdi).
- Solo se `Account.isAdmin()`: App passa `terminal` a `EnzoChat`. Riquadro "Terminale" in "Cose che so fare" (di nuovo = esci) o scrivere "terminale": stato "modalità terminale", ogni riga va alla stessa funzione e il risultato è una scheda monospace nella chat (eco coi pallini, il codice non resta scritto); "esci" torna a Enzo. Azioni come nel terminale (pannello admin, pubblica, reset, notifica di prova, interruttore d'emergenza, sblocchi, giro guidato, gara demo, Instagram, video 01 come lettore nella scheda); se una cambia pagina Enzo si chiude prima. Il limite delle azioni di Enzo non vale in modalità terminale.
- Non admin e ospiti: `terminal` è null, niente riquadro, "terminale" e i codici sono testo normale (Enzo risponde "Questa non la so" e non parla mai di codici).
- Prove: `test/unit/terminal-run.test.js` (7), `run157-enzo` (3 casi nuovi: X senza congedo, admin con le stesse righe del terminale vero e blocco condiviso, non admin).
- Edoardo non deve configurare nulla.
- Verified: `node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run117-enzo-giro run109-terminale run124-codici-04-08 run119-novita-codici && node test/unit/terminal-run.test.js`

## Enzo con l'AI vera per le domande che non sa (13/12)
- Nuova funzione di Vercel `api/enzo-ai.js` (POST con `Authorization: Bearer <ID token di Firebase>`, corpo { text, context }). Prima Enzo prova le sue risposte di sempre (orari, classifiche, notizie, conti del Fanta, azioni, terminale degli admin): solo le domande con intent "unknown" (anche con "La mia squadra" allegata) vanno all'AI. L'AI non ha strumenti: non fa azioni e non tocca pagamenti; può solo suggerire una pagina dall'elenco fisso (telemetry, fanta, news, community) che diventa un tasto.
- Catena (un solo oggetto `PROVIDERS`, con il flag `adult` per fornitore): Groq `llama-3.1-8b-instant` → Cloudflare Workers AI `@cf/meta/llama-3.1-8b-instruct` → Gemini `gemini-3.5-flash-lite` (solo 18+) → OpenAI `gpt-6-luna` → nessuna. Endpoint compatibili OpenAI, al massimo 400 token in uscita, 8 s per chiamata, 20 s in tutto. Si passa al successivo su errore, 429, quota o tempo scaduto; un fornitore senza chiave si salta.
- Età: il server legge `users/<email>.about.birthDate` e calcola gli anni alla data di Roma; minorenni o data mancante non arrivano mai a Gemini.
- Limiti contati solo sul server (nuovo `bump` in `api/_lib/pay.js`, increment di Firestore): 60 domande all'AI per account al giorno di Roma (`aiuse/<giorno>_<uid>`), OpenAI al massimo `OPENAI_DAILY_MAX` (di serie 100) al giorno per tutti (`ailog/<giorno>`), usato solo se i gratuiti non rispondono. Il testo delle domande non si salva. Le regole di Firestore non cambiano (quelle collezioni le scrive solo il server).
- Prompt in italiano con il carattere di Enzo: solo F1 e Sector 4, i dati 2026 solo dal blocco CONTEXT (classifiche top 10, prossimo GP con orari in ora italiana, 5 notizie con la prima frase, squadra se allegata; ricontrollato e tagliato a 3000 caratteri sul server), "non lo so" altrimenti, niente consigli finanziari/medici/legali, niente dati personali, 80 parole. Domanda al massimo 500 caratteri, email e numeri di telefono tolti prima di mandarla. Nome ed email dell'account non vanno mai all'AI.
- App: `src/services/enzo-ai.js` (buildContext + ask, 15 s), `EnzoChat` prop `askAi` (solo con l'account; gli ospiti hanno l'Enzo di prima). Passi veri: "Non la so: chiedo all'AI", poi "Risposta di Groq". Sotto la risposta "Risposta AI (Groq)" e "Dati: app Sector 4". Al limite Enzo lo dice; se l'AI non risponde, "Questa non la so" di sempre. Nella privacy dei Termini una frase sulle domande libere mandate a Groq, Cloudflare, Google, OpenAI senza nome né email (la privacy.html del sito va aggiornata a mano: non è in questo repo).
- Edoardo deve configurare su Vercel (Settings → Environment Variables), poi rifare il deploy: una chiave per fornitore con uno di questi nomi: `GROQ_API_KEY` o `Groq_API_Key`; `CLOUDFLARE_API_TOKEN` o `Cloudfare` o `Cloudflare_API_Key` PIÙ `CLOUDFLARE_ACCOUNT_ID` (senza l'ID dell'account Cloudflare si salta); `GEMINI_API_KEY` o `Gemini_API_Key`; `OPENAI_API_KEY` o `ChatGPT_API_Key`; facoltativo `OPENAI_DAILY_MAX`. Serve anche `FIREBASE_SERVICE_ACCOUNT` (c'è già). IMPORTANTE: nella console di OpenAI (Settings → Limits) metti un limite di spesa mensile: il tetto al giorno del server non basta da solo.
- Prove: `test/unit/enzo-ai-api.test.js` (13: ordine, passaggio al successivo, minorenne mai a Gemini, chiavi mancanti, tetto di OpenAI, 60 al giorno, ospite, prompt col CONTEXT e senza email, 500 caratteri, servizio dell'app); `run157-enzo` un caso nuovo con `/api/enzo-ai` finta.
- Verified: `node test/unit/enzo-ai-api.test.js && node test/unit/enzo-brain.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run117-enzo-giro`

## Enzo: diagnostica dell'AI, modelli aggiornati, codici admin scritti a Enzo, scelta del modello (Premium) (13/12)
- Perché l'AI non rispondeva: non lo sappiamo (nessun log da qui). Causa probabile: `@cf/meta/llama-3.1-8b-instruct` ha data di dismissione 30/05/2026 sulla pagina Cloudflare. Ora ogni richiesta registra l'esito per fornitore: `no-key`, `adult-skip`, `cap`, `timeout`, `http <stato>`, `bad-json` (più i primi 120 caratteri del corpo dell'errore, con tutto ciò che sembra una chiave di 24+ caratteri sostituito da `***`). Una riga `console.warn` per tentativo fallito (mai chiavi né testo dell'utente: si legge nei log di Vercel). Solo se l'account è admin (`admins/<email>`) la risposta ha `diag` e Enzo lo mostra come passi in più nella scheda "Ho controllato" (aperta quando l'AI non risponde): Edoardo, da admin, scrive "chi era Senna?" e vede l'errore vero.
- Modelli (il primo; riserva se il fornitore risponde 400/404 nominando il modello; variabili per cambiarli senza toccare il codice): Groq `llama-3.1-8b-instant` / `llama-3.3-70b-versatile` (`GROQ_MODEL`); Cloudflare `@cf/meta/llama-3.3-70b-instruct-fp8-fast` / `@cf/openai/gpt-oss-20b` (`CLOUDFLARE_MODEL`); Gemini `gemini-3.5-flash-lite` / `gemini-3.1-flash-lite` (`GEMINI_MODEL`); OpenAI `gpt-6-luna` / `gpt-6.1-terra` (`OPENAI_MODEL`). Pagine: console.groq.com/docs/models, developers.cloudflare.com/workers-ai/models/ (e le pagine dei singoli modelli e di configuration/open-ai-compatibility), ai.google.dev/gemini-api/docs/models e /docs/openai, developers.openai.com/api/docs/models. ATTENZIONE: lo strumento ha restituito per tutte una copia salvata (date dal 2/11 al 13/12), non pagine in diretta.
- Nomi delle variabili senza badare alle maiuscole (es. `groq_api_key`, `Groq_API_Key`; Cloudflare: `CLOUDFLARE_API_TOKEN`, `Cloudflare`, `Cloudfare`; account `CLOUDFLARE_ACCOUNT_ID`; Gemini `GEMINI_API_KEY`/`Gemini`; OpenAI `OPENAI_API_KEY`/`ChatGPT_API_Key`).
- Codici admin in Enzo: tolti il riquadro "Terminale", la modalità "terminale"/"esci" e lo stato nell'intestazione. Se l'account è admin e il testo è ESATTAMENTE un codice del terminale (nuova `isCode` in `src/logic/terminal-run.js`: codici di serie, 080824, codici del Pannello) Enzo lo esegue subito con la stessa funzione del terminale e mostra la scheda monospace (06 errori, 04 pubblicazione rapida, 080824 pannello...). Ogni altro testo di un admin è un messaggio normale (va all'AI) e non conta mai come codice sbagliato. Non admin e ospiti: invariato.
- Selettore del modello (solo Premium): pillola "Auto"/nome fornitore a sinistra di Invia, menu `role="menu"` con `menuitemradio`, Esc chiude solo il menu, frecce su/giù. Voci: Automatico + un modello per fornitore con la chiave (elenco da `GET /api/enzo-ai?models=1`, senza segreti). Senza Premium le voci hanno il lucchetto e aprono la pagina Premium. Gemini nascosto se manca la data di nascita o è minorenne. Scelta salvata per account sul telefono (`bt-enzo-model:<aid>`). Server: `model` nel corpo vale solo se `users/<email>.isPremium` (non scaduto) o admin, solo per fornitori con la chiave, Gemini solo maggiorenni, OpenAI col suo tetto; se il fornitore scelto non risponde si passa alla catena.
- Edoardo: dopo il deploy, da admin, scrivi a Enzo "chi era Senna?" e leggi i passi in "Ho controllato". Per cambiare modello senza codice: variabili `*_MODEL` su Vercel. Nulla di nuovo da configurare (CLOUDFLARE_ACCOUNT_ID c'è già).
- Prove: `enzo-ai-api.test.js` 19 (diag admin/non admin e pulizia, modello di riserva su 404, nomi variabili, model Premium/minorenne/tetto/catena, GET modelli), `terminal-run.test.js` 8 (isCode), `run157-enzo` 11 (admin senza riquadro, codici, nessun blocco, diag; selettore con lucchetto, Premium, Gemini ai minorenni).
- Verified: `node test/unit/enzo-ai-api.test.js && node test/unit/terminal-run.test.js && node test/unit/enzo-brain.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run109-terminale run117-enzo-giro run124-codici-04-08 run119-novita-codici`

## Enzo: pollice su/giù sulle risposte, pezzo evidenziato senza coprirlo, altezza del foglio regolabile (13/12)
- Pollice su/giù sotto ogni risposta di Enzo (AI e non AI; `EnzoRate` in `src/ui/guida.jsx`, `aria-label` "Risposta utile"/"Risposta non utile", `aria-pressed`). Dopo il tocco compare "Perché? (facoltativo)" (max 300) con Invia/Salta e la nota "Insieme al voto mandiamo la domanda e la risposta."; un voto per risposta; poi "Grazie, lo dico a chi mi ha programmato.". Salvato col percorso dei feedback di sempre (`shared/bt-feedback-<id>`, `buildEnzoFeedback`/`sendEnzo` in `src/services/feedback.js`): kind "enzo", rating, reason, provider (nome AI o "app"), intent, question e answer (500), user (email o "anonimo": le regole già lo permettono, anche per gli ospiti), t. "Le tue segnalazioni" non li mostra. Le regole di Firestore non cambiano.
- Pannello Admin: non c'era una lista dei feedback, nuova scheda FEEDBACK (`AdminFeedbackTab`) con gli ultimi 60 voti a Enzo (etichetta Enzo, Utile/Non utile, fornitore, motivo, domanda, risposta).
- Pezzo evidenziato: il foglio si ripiega in una barra (faccia, una riga, "Riapri") sul bordo più lontano dal pezzo; la pagina porta il pezzo al centro del posto libero (`useSpot` ha il parametro `pad`, margini di scorrimento); anello morbido con sfondo scurito (fermo, niente lampeggi); dopo 7 s o con "Riapri" il foglio torna alla sua altezza.
- Altezza del foglio: la maniglia è un bottone "Cambia altezza di Enzo": trascinamento (transform durante, altezza alla fine; senza animazioni solo alla fine) con scatti 40%, 65%, 92%; tocco = passa al successivo; frecce su/giù. Ultima altezza in `localStorage` `bt-enzo-size`. Di serie 92%.
- Edoardo non deve configurare nulla.
- Prove: `test/unit/enzo-feedback.test.js` (4), `run157-enzo` (3 casi nuovi).
- Verified: `node test/unit/enzo-feedback.test.js && node test/unit/feedback.test.js && node test/unit/enzo-brain.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run117-enzo-giro run158-menu-schede`

## Enzo F: l'AI sceglie i modelli da sola, capisce e sa di più, risponde meglio (19/12)
- Perché non rispondeva (diag di produzione, 19/12): Groq 404 "il modello non esiste" per entrambi i nomi fissi, Cloudflare 401 "Authentication error", Gemini adult-skip (profilo senza data di nascita o minorenne), OpenAI 429 senza crediti (a pagamento, lasciato com'è).
- `api/enzo-ai.js`: i modelli non sono più nomi fissi. Alla prima richiesta (poi una volta l'ora per istanza; se l'elenco non risponde si riprova dopo 10 minuti) legge l'elenco del fornitore (Groq `/openai/v1/models`, OpenAI `/v1/models`, Gemini `/v1beta/models` con la chiave nell'intestazione) e tiene solo i modelli di chat attivi (via whisper, tts, guard, embed, audio, vision). Groq: il più piccolo per costo e uno grande di riserva; OpenAI: mini/nano/luna; Gemini: flash-lite poi flash. La variabile `*_MODEL` vale solo se il modello è nell'elenco. Elenco che non risponde: modelli di serie di prima. Cloudflare: nessun elenco; su 401/403 il diag (solo admin) dice "token senza permesso Workers AI o Account ID diverso". Il diag mostra anche i modelli scelti.
- Prompt nuovo: risposta prima in 1-3 frasi, poi al massimo 3 righe, 90 parole, dati 2026 solo dal CONTEXT, storia F1 dalla conoscenza generale (se non sicuro lo dice), dice cosa viene dai "dati dell'app", temperature 0.3. Uscita ripulita da #, **, apici inversi, spazi; taglio a fine frase sotto 700 caratteri.
- CONTEXT fino a 6144 caratteri: blocco fisso Sector 4 / B&T (`src/logic/enzo-know.js`, dai testi dell'app, @bt_formula1 di serie), classifica piloti completa con scuderia, costruttori, calendario con corsa/prossima/da fare, podio dell'ultima gara (solo se vera), preferiti, squadra Fanta, 5 notizie. Le date ISO diventano "6 settembre" (con i trattini sembravano un telefono e venivano tolte).
- `src/logic/enzo-brain.js`: più frasi capite (sinonimi, errori, senza accenti, inglese) e nuove intenzioni solo con dati veri: driver_info/team_info (scuderia, posizione, punti dalla classifica; se il nome non c'è va all'AI con `toAi`), last_race (podio dell'app), fanta_help (testi del Fanta dell'app), app_help (Garage, Instagram, schede). Domande di storia o "perché ..." restano all'AI ("chi era Senna?").
- Edoardo: niente di nuovo da configurare nel codice. Da fare tu: (1) su Cloudflare un token con permesso Workers AI e l'Account ID dello stesso account; (2) nel tuo profilo la data di nascita (18+) per usare Gemini; (3) le chiavi Groq non cambiano: i modelli ora si leggono da soli. OpenAI resta senza crediti.
- Prove: `enzo-ai-api.test.js` 29, `enzo-brain.test.js` 24 (tabella di 93 frasi), `run157-enzo`.
- Verified: `node test/unit/enzo-ai-api.test.js && node test/unit/enzo-brain.test.js && node test/unit/enzo-feedback.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run117-enzo-giro`

## Enzo G: Wikipedia in italiano prima dell'AI, con i dati dell'app sotto (19/12)
- Nuovo `src/services/wiki.js` (`createWiki({ fetchImpl, now, store })`, `lookup(domanda)` → `{ title, text, url }` o `null`, mai errori) e `src/logic/enzo-subject.js` (`subjectOf`: toglie "chi è/chi era/cos'è/che cos'è/cosa è/dimmi di/parlami di/storia di", articoli e punteggiatura; 1-5 parole; null per classifica, Fanta, anni, "chi è stato il più...", "Enzo"). Cerca su `it.wikipedia.org/w/rest.php/v1/search/page?q=...&limit=5`, preferisce risultati di motori (pilota, automobilismo, Formula 1, circuito, scuderia, motore, Gran Premio...), salta le pagine di disambiguazione, poi `api/rest_v1/page/summary/<titolo>`: prime 1-3 frasi INTERE (max ~450 caratteri, parole mai cambiate) e link `content_urls.mobile.page`. Intestazione `Api-User-Agent: Sector4App (bt.formula1@gmail.com)`, 6 s di attesa, cache 7 giorni sul telefono (`bt_bt-wiki-cache`, max 100 voci). Gratis, senza chiave.
- Cervello: nuova intenzione `who_what` (`understand` → `{ intent, subject }`), prima delle altre; "chi è primo in classifica" e "chi ha vinto l'ultima gara" restano come prima. "chi è Leclerc/Norris" ora va a Wikipedia (prima era driver_info); "quanti punti ha Leclerc" resta driver_info. `appFacts(soggetto, dati)`: riga vera dai dati ("Nel 2026 su Sector 4: 5° con 179,5 pt, Ferrari, a 122,5 dal primo."; scuderia con i piloti; circuito/GP dell'anno "Prossimo GP qui: ...").
- Flusso (`EnzoChat`, props `askWiki`, `onOpenUrl`; vale anche per gli ospiti): who_what → passo "Cerco su Wikipedia" → fumetto col testo di Wikipedia + riga dati dell'app se il soggetto è nei dati → fonti "Fonte: Wikipedia (CC BY-SA)" (tasto col link alla pagina, sempre) e "Dati: app Sector 4" solo se c'è la riga. Se Wikipedia non ha niente: AI come prima (stesso fumetto). Domande libere: AI prima; se l'AI non risponde o è al limite, Wikipedia come ultima possibilità; poi "non la so". Ospiti: le domande libere vanno a Wikipedia prima di "non la so".
- Termini/privacy nell'app: una frase che per alcune domande il soggetto va a Wikipedia (senza nome né email). La privacy.html del sito va aggiornata a mano (non è in questo repo).
- Edoardo non deve configurare nulla (nessuna chiave).
- Prove: `test/unit/wiki.test.js` (8), `enzo-brain.test.js` 27 (22 frasi who_what, esclusioni, appFacts; due righe della tabella cambiate: "chi è Norris" e "chi era Senna?" ora who_what), `run157-enzo` 15 (nuovo caso Senna/Leclerc/Wikipedia giù; le prove con l'AI finta ora hanno Wikipedia finta vuota).
- Verified: `node test/unit/wiki.test.js && node test/unit/enzo-brain.test.js && node test/unit/enzo-ai-api.test.js && node test/build-test.js && JOBS=1 bash test/logs/run-some.sh run157-enzo run117-enzo-giro`

## Card a tempo, Second Screen sfocato, scheda pilota, bottone Elimina, Pre-gara (19/12)
- `src/logic/offseason.js`: `finalCardOn` (Classifica finale in Home fino a 7 giorni dopo la fine dell'ultima gara), `nearRace` (pulsante Second Screen da 3 giorni prima del via a 2 giorni dopo la fine di una gara; fuori dai weekend niente), `raceLongGone` (Ghost Lap via 2 giorni dopo la gara del suo GP). Fine gara = via + 3 ore.
- Second Screen per chi non è Pro: si apre coi dati veri sotto `SsFrost` (vetro: blur 6px, stesso contenitore ruotato `ss-root/ss-stage`), con "Guarda un video" (`watchAdPro`) e Premium (chiude il Second Screen e apre il Premium). Gli altri `proGate("ss")` (Collega PC) restano col foglio.
- Antonelli: 1 titolo (`src/data/f1-2026.js`, bio "A fine 2026 è campione del mondo"). Le altre statistiche carriera restano "aggiornate a settembre 2026".
- Scheda pilota nuova (`DriverDetailModal`, design "Sector 4: Scheda pilota"): numero grande, pilota stilizzato a destra (`DriverFace`), bandiera (solo dove disegnata giusta, altrimenti la nazione scritta), "Campione <anno>", numeri che contano da 0, coppe dei titoli (0 niente, 1-3 grandi, 4-8 piccole con l'anno, oltre 8 "×N"), "Record F1" solo al primo di sempre (`HIST_BEST` Schumacher), ultimo weekend (posizione, distacco, qualifica Q1-Q3), casco, "Rivedi". `TITLE_YEARS` con anni e squadre (mostrati solo se tornano col numero dei titoli). Niente foto (run67).
- Bottone "Elimina definitivamente" (`DeleteButton` in Profilo): rosso → grigio "ELIMINAZIONE IN CORSO" col cestino che si apre, il foglio che cade e una luce che scorre → verde con la spunta per 0,9 s. È la sequenza della Lottie allegata rifatta in SVG/CSS: la Lottie (128×128, bottone piccolo in mezzo, più un livello "Screenshot" di 141 KB rimasto dentro) avrebbe chiesto lottie-web (168 KB).
- Pre-gara (design "Sector 4: Pre-gara", `PreGaraBlock` nella pagina RACE prima del via): il circuito (km, giri, curve, ora del via, conto alla rovescia), "Guarda la presentazione" (apre la mappa del circuito con `autoTour`: la mappa si carica solo col tocco), strategie possibili (`src/logic/pregara.js`: M-H, S-H, S-M-H coi giri della gara, come il Tire Strategy Predictor) scelte col tocco in `stratPreds` (chiuse 15 minuti prima del via; "Regola" apre il predictor), "Cosa ha scelto la lega" coi voti veri (prima lega; `strat` nel membro della lega, `fantaleague.js`; percentuali da 3 scelte in su), chat. In gara `InGaraStrat`: la tua strategia contro il primo (soste, gomma attuale ed età; gli stint prima restano grigi). FantaF1: +5 (`stratBonus`) se la strategia, scelta prima della chiusura, ha le soste del vincitore (risultati veri di real-weekend).
- Prove: `test/unit/offseason.test.js`, `test/unit/pregara.test.js`, `test/unit/fantaleague.test.js` (la pulizia del membro ora azzera anche `strat`), `run159-scheda-pilota` (nuova). Cambiate per il comportamento nuovo: run14, run21, run40, run69, run86.
- Privacy pubblica (bt-app-flutter/docs/privacy.html, commit ce26bb4): fornitori AI di Enzo e Wikipedia.
- Verified: `node test/unit/offseason.test.js && node test/unit/pregara.test.js && node test/unit/fantaleague.test.js && node test/build-test.js && node test/e2e/run159-scheda-pilota.js`

## Voti veri: pilota e scuderia del giorno e pagelle della community (19/12)
- Nuovo `api/gp-vote.js` (POST `{ idToken, key, kind: "dotd" | "rate", driver?, team?, vals? }`, key `r16:RACE`): un voto per account Firebase per sessione. Voto privato in `gpvote/<key>__<uid>`, somme in `gptally/<key>` (`d`, `t`, `r.<pilota>.{pace,aggr,gomme,fortuna,strategia,n}`, `voters`), scritti insieme in un solo `:commit` con la condizione che il voto salvato sia ancora quello letto (due richieste insieme non contano doppio). Cambiare voto sposta i conteggi. Limite 60 voti al giorno per account (`gpvoteuse/<giorno>_<uid>`). Mai email. Finestra di voto non controllata sul server (da "r16" non si ricava la data).
- `api/_lib/pay.js`: nuovo `incr(col, id, deltas, { put })` (increment + scrittura condizionata nello stesso commit); `bump` invariato.
- `src/services/gpvotes.js`: `send` (al server col gettone), `tally` (legge `gptally` al massimo ogni 60 s), `listen`, `dotdShares`, `ratingOf`. Un voto non arrivato per la rete si rimanda alla lettura dopo (solo finché l'app è aperta).
- App: fuori dalla prova diretta `voteDotd`/`rateDriver` mandano il voto al server; DotdCard (anche la grafica e il foglio del Second Screen) e RatingsCard mostrano le somme vere: percentuali e "N voti", radar con la media vera e "su N voti" accanto; sotto i 3 voti solo il tuo voto e "Ancora pochi voti (N)"; somme non lette: solo il tuo voto, nessun numero. "voti degli altri: demo" e i voti simulati (`dotdResults`, `BtLogic.communityRatings`) restano solo nella prova diretta dell'admin (`isDemoLive(live)`).
- Regole (`docs/firestore.rules`): `gptally` letto da chi ha l'accesso e scritto da nessuno dall'app, `gpvote` chiuso. Tolto ogni carattere "<" dal file (commenti `{email}`, confronti girati: `500 >= x.txt.size()` ecc., stessa logica).
- Edoardo deve: (1) incollare `docs/firestore.rules` nella console di Firebase (Firestore, Regole, Pubblica); (2) niente variabili nuove su Vercel (usa `FIREBASE_SERVICE_ACCOUNT` che c'è già).
- Prove: `test/unit/gp-vote-api.test.js` (18, Firestore REST finto), regole nell'emulatore (+7 casi voti), `run160-voti-veri` (nuova: gara vera di Baku da OpenF1 finto, server dei voti finto). run16, run19, run72 (prova diretta) invariate e verdi. run80-sessioni falliva già prima (PL3).
- Verified: `node test/unit/gp-vote-api.test.js && node test/unit/logic.test.js && node test/build-test.js && JOBS=2 bash test/logs/run-some.sh run160-voti-veri run16 run19 run72-trofei-chat`

## Tolti i dati demo che vedono i tifosi (19/12)
- Garage, Tire Strategy Predictor: "LE STRATEGIE DELLA COMMUNITY" finte (`communityPicks`, tolta da `bt-weekend.js`) sostituite da "COSA HA SCELTO LA LEGA <nome>" con le scelte vere della prima lega Fanta (`PreGara.leaguePicks`); percentuali solo con almeno 3 scelte, altrimenti "Le percentuali arrivano con almeno 3 scelte nella lega"; senza lega il blocco non c'è. App passa `league` al Garage.
- Home: "Ultima gara" (`LastRaceCard`) solo se `race.real` (o nella prova diretta dell'admin). Highlights (Home e Premium): si vedono solo i video con un link; il blocco nascosto "Riproduzione video (demo)" è stato cancellato; la scheda Premium dei video sparisce se non c'è nessun video con link.
- Second Screen: il radar era già solo nella prova DEMO dell'admin (`isDemoLive`), niente da cambiare.
- Disegni di benvenuto (`src/benvenuto/disegni.jsx`) e telemetria della scheda Premium: numeri veri dal repo (GP dell'Azerbaigian 2026 di `real-weekend.js`, qualifiche di Baku 2026 di `real-data.js` per le curve di velocità, prezzo e punti FantaF1 di Norris da `f1-2026.js`). Dove il repo non ha il dato (distacchi, variazioni di posizione, numero di gara) il numero è tolto.
- Prove cambiate: `weekend.test.js` (tolto il test di `communityPicks`), run20 (in Home solo i video con link), run23 (senza lega niente percentuali). Già rosse prima: `weekend.test.js` degrado Messico FP2, run9, run11, run146-diretta-pc, run33-playstore.
- Edoardo non deve configurare niente.
- Verified: `node test/unit/pregara.test.js && node test/build-test.js && JOBS=2 bash test/logs/run-some.sh run20 run23 run102-premium run69-richieste`

## Aiuti Fanta automatici e dell'admin (19/12)
- La scheda "Consiglio pre-gara" del Fanta (Premium) non ha più testi scritti a mano: `src/logic/fanta-tips.js` calcola fino a 3 consigli dai dati veri: forma (più punti F1 nelle ultime 3 gare già corse prima del GP, da `real-weekend.js`), leader del mondiale (classifica piloti) e affare (punti FantaF1 per M$ dalla tabella prezzi). Se manca un dato, quel consiglio non esce. Senza consigli: "Consigli in arrivo per questo weekend."
- Admin: Pannello Admin, scheda FANTA F1, sezione "CONSIGLI FANTA" per il prossimo GP: elenco automatici (sola lettura), interruttore "Mostra i consigli automatici", nuovo consiglio (pilota + testo fino a 160 caratteri, al massimo 5 per gara), cestino con conferma. Salvato in `shared/bt-fantatips` come `{ races: { <idGara>: { auto, custom: [{ id, driverId, note, at }] } } }` (chiave `fantatips` in `appdata.js`). Nella scheda i consigli dell'admin escono per primi ("Redazione"), poi gli automatici ("Dai risultati veri").
- Edoardo non deve configurare niente: le regole Firestore già lasciano scrivere `shared/*` solo agli admin.
- Verified: `node test/unit/fanta-tips.test.js && node test/unit/appdata.test.js && node test/build-test.js && JOBS=2 bash test/logs/run-some.sh run161-aiuti-fanta run104-fanta-budget`


## 19/12 sera: via le schede di benvenuto e l'Entrata, il login è la prima schermata
- Eliminati `WelcomeFlow` (7 barre e schede), l'Entrata "Il paddock è aperto", `FitArt`, `ENTRY_KEY`, i disegni delle schede e della porta (`disegni.jsx`/`disegni.css`) e la freccia "Torna all'entrata" (`onDoor`) di `LoginScreen`. Restano `GuestTour`, `OrbitLoader`, `SlowSwap`, `TOUR_KEY`.
- Chi non ha l'account e non è ospite vede sempre `LoginScreen` (ACCEDI); REGISTRATI è la scheda accanto; "Prima voglio guardare: ENTRA COME OSPITE" fa partire il giro guidato una volta per telefono.
- Prove aggiornate: run89-accesso (nuovo comportamento), run157-enzo (`[data-login-guest]`), run155 (la freccia non c'è più, si esce con Annulla); `welcome` in helpers.js non scrive più `bt-entry`.
- Da configurare: niente. `tools/disegni2jsx.py` genera ancora le vecchie schede se rieseguito: non rilanciarlo.
- Verified: `node test/build-test.js && JOBS=2 bash test/logs/run-some.sh run89-accesso run157-enzo run155-completa-iscrizione run13 run85-duolingo run102-premium run142-google-github run31-account`

## 20/12: Login/Registrazione, pagina articolo e Notizie anche in inglese (lingua dal telefono)
Richiesta di Edoardo: "traduci inizialmente in auto per le Notizie e per la schermata Login SignUp". Tutto il resto dell'app resta in italiano di proposito (prossimo passo, se lo chiede: Home, Profilo, Fanta... un pezzo alla volta).
- Lingua: `src/logic/lang.js` (`Lang`, `tl("chiave", "testo italiano", { segnaposto })`, `useLang()` in App.jsx). Scelta: `bt-lang-pref` = "it" | "en" (salvata dal tasto IT/EN del Login); senza scelta vale la lingua del telefono: basta una lingua italiana nell'elenco per l'italiano, altre lingue → inglese, senza elenco → italiano. `html lang` segue.
- Testi inglesi: `src/logic/i18n-en.js` (`STR` per chiave, `TEXT` per i motivi sopra il Login, `CATS` GARA→RACE e ANALISI→ANALYSIS, mesi, giorni). Il testo italiano resta nel codice vicino alla chiave. `test/unit/lang.test.js` fallisce se un `tl("chiave"…)` dell'app o un messaggio di `account.js` o un `needLogin("…")` non ha l'inglese. Chiavi composte a mano: `fan.<id>`, `acc.<codice>`, `pw.weak|good|strong`.
- Login: tutta `LoginScreen` (+ campi della data di nascita, manettino "anni da tifoso", scelta del tifoso, forza password, occhio, partenza abortita) e i messaggi degli account (`ACCOUNT_MSG`/`messageOf` tradotti con `errText`). Manettino e scelta del tifoso sono in inglese solo nel Login (`i18n` prop): il Profilo li usa ancora in italiano. Tasto IT/EN: fisso in alto a destra nella vista di partenza, nella prima riga nei moduli (così non copre i campi quando scorri). Cambiando lingua il Login non perde quello che hai scritto.
- Pagina dell'articolo (`ArticleScreen`) e etichette delle schede notizia (GARA→RACE): in inglese. Il glossario (italiano) non si sottolinea sul testo tradotto.
- Notizie: l'app legge `shared/bt-news-en` (contenuto lazy `newsEn` di appdata, `{ items: { <id>: { h, title, excerpt, body } }, at }`, nessuna regola Firestore nuova: `shared/*` si legge già). `h` = impronta FNV-1a del testo italiano (`src/logic/news-i18n.js`, `hashOf`): se l'admin cambia la notizia la traduzione vecchia non si vede più e si rifà. `newsAll` = `NewsI18n.apply(articles, newsEn)` con l'app in inglese (anche il tempo: "2 h ago"); `articles` (originale) lo usa solo il Pannello Admin, che resta in italiano.
- Traduzione: `api/news-translate.js` (POST col gettone dell'accesso). Il server legge da solo `shared/bt-news`, traduce le notizie pubblicate più nuove senza traduzione (3 a chiamata, la più nuova per prima, mai testo dal telefono) e le salva dopo ognuna in `shared/bt-news-en`. Usa SOLO Groq e Cloudflare (le stesse chiavi di Enzo: niente Gemini per l'età, niente OpenAI per i costi). Controllo della risposta: tre blocchi `###TITLE/SUMMARY/BODY`, lunghezza ragionevole, non rimasta italiana, niente rifiuti; se non va, prova il modello/fornitore dopo; mai salvata una traduzione sbagliata. Limiti: 30 chiamate/giorno per account, 150 notizie/giorno (variabile `NEWS_TR_DAILY_MAX`, 0 = spento). Un'app in inglese con l'accesso chiede la traduzione 1,5 s dopo aver visto notizie senza traduzione (al massimo 4 giri a sessione; fermo al primo "niente fatto"); gli ospiti leggono solo quello che c'è già.
- Edoardo non deve configurare niente: le chiavi Groq e Cloudflare (con `CLOUDFLARE_ACCOUNT_ID`) sono già su Vercel per Enzo. Se mancano, le Notizie restano in italiano (il server risponde "none"; da admin in app si vede `diag`).
- Limiti noti: notizie oltre 8000 caratteri o oltre le 40 più nuove restano in italiano; la prima notizia di benvenuto di serie (`D_NEWS`, finché l'admin non salva `bt-news`) non si traduce; le notifiche dei risultati e la Home restano in italiano; segnaposto "Almeno 6 caratteri" nella registrazione (le regole vere chiedono 8 con lettere e numeri, `account.js`): problema già presente, non toccato.
- Prove: `test/unit/lang.test.js` (9), `test/unit/news-translate-api.test.js` (19: logica, server con fornitori e Firestore finti, servizio dell'app, appdata), `test/e2e/run162-lingua-login-notizie.js` (11). `test/e2e/helpers.js`: ogni contesto parte con `bt-lang-pref = "it"` (il browser delle prove è "en-US"), ma non dopo un ricarico con il localStorage perso (BTKEEP), altrimenti la sessione si perdeva (prima versione rompeva revisione-b, run107, run109, run111, run66).
- Prova completa (JOBS=2 test/all.sh): rosse solo prove già rosse sulla base b4ace36 (verificate lì: run105-accesso-svelto, run118-giro-tocchi, run148-lettera; note: run9, run11, run33, run80, weekend.test, run103, run134, run146, run50, run76, run79, run97, smoke).
- Verified: `node test/build-test.js && node test/unit/lang.test.js && node test/unit/news-translate-api.test.js && JOBS=2 bash test/logs/run-some.sh run162-lingua-login-notizie run89-accesso run155-completa-iscrizione run31-account run142-google-github revisione-b run107-fluidita`

## 20/12: Pit Stop Challenge in una schermata, senza scorrere
Richiesta di Edoardo: "nella sezione Pit Stop Challenge non devi scorrere fino in fondo e poi tornare su per iniziare e vedere il risultato". Sul telefono il gioco scorreva ancora (la macchina aveva `minHeight: 230`, la colonna era `scrollcol` e il risultato entrava sopra la macchina spingendola giù di 115 px).
- `PitStopGame` (src/App.jsx) rifatto in tre righe che non scorrono mai (radice `height: 100%`, `overflow: hidden`, niente `scrollcol`): intestazione compatta (indietro 44x44, "PIT STOP CHALLENGE", "Obiettivo: sotto i 2,0 s", tasto "Come si gioca" 44x44 `data-pit-help`); riga dei comandi `data-pit-controls` (3 luci con `data-on` e un puntino bianco quando sono accese, cronometro, tasto `data-pit-start` `data-primary` che dice lo stato: INIZIA / ASPETTA IL VIA / VIA! / RIPROVA); pista `data-pit-stage` che prende lo spazio che resta.
- La macchina si misura solo dalla pista (`ResizeObserver`), mai dalla fase: non si sposta né cambia misura tra semaforo, via, fine e RIPROVA. Se la pista è più larga che alta la macchina si disegna in orizzontale (muso a destra, `data-pit-orient="h"`), altrimenti verticale come prima (`"v"`); i cartellini "1 · SVITA" restano dritti. Ruote sempre almeno 44x44 px.
- Risultato (`data-pit-result`, `data-pit-time`, `data-pit-best` come prima) è un riquadro sopra la macchina (che si scurisce a 0,35), con dissolvenza di 200 ms (opacity e transform, classe `.pit-fade` in App.css, ferma con "Rimuovi animazioni"). Il paragrafo delle regole sotto la macchina non c'è più: in READY un suggerimento sopra la macchina ("Tocca ogni ruota 4 volte: ..."), che non prende i tocchi; le regole intere nel foglio "Come si gioca" (finestra modale: X 44x44, Esc, tocco fuori e tasto indietro del telefono con `useBack`; spento durante semaforo e via).
- Testi del Pit Stop con `tl("pit.…")` e l'inglese in `src/logic/i18n-en.js` (43 chiavi): con il telefono in inglese START / WAIT FOR GO / GO! / RETRY, "2.08 seconds", decimali col punto. Lettore dello schermo: regione `data-pit-live` ("Aspetta il via", "Via!", "Finito: 2,08 secondi, OTTIMO PIT STOP") e il nome di ogni ruota col prossimo passo.
- Logica del gioco (`BtLogic.pit*`), tempi del semaforo, suoni, record e `GameHeader` (usato dagli altri giochi) non cambiano.
- Misurato (run163): a 360x480 il gioco ha 326 px e ci sta tutto (intestazione 46, comandi 62, pista 336x196, macchina orizzontale 323x196, ruote 77x52); nessuno scorrimento in nessuna fase su 7 misure del contratto, 20 misure della griglia 320/360/390/412 x 480/540/640/740/844 e senza rete.
- Rischio noto, non toccato: dopo la prima partita i toast "Trofeo sbloccato" (in alto) e "Missione completata" (in basso) coprono per circa 3 s l'intestazione o il fondo del risultato. Da provare sul telefono con i caratteri di sistema grandi.
- Prova nuova: `test/e2e/run163-pit-senza-scorrere.js` (8 casi: matrice, senza rete, RIPROVA e partenza anticipata, regole, inglese, animazioni ridotte, griglia, accessibilità; foto in `$SHOTS`, di serie `/tmp/pge/pit`). Nessuna prova esistente cambiata.
- Edoardo non deve configurare niente.
- Verified: `node test/build-test.js && node test/e2e/run163-pit-senza-scorrere.js && JOBS=2 bash test/logs/run-some.sh run20 run85-duolingo run113-offline run94-garage-griglia run53-avvio run55-filtri run65-race && node test/unit/lang.test.js && node test/unit/logic.test.js`

## 26/12: Pit Stop, correzioni dopo la revisione (suggerimento, cartellini, telefono girato)
Revisione del 20/12 (2 revisori su 5 "no"): sui telefoni alti 600-710 px e senza rete a 360x480 il riquadro nero "Tocca ogni ruota 4 volte" copriva metà dei cartellini "1 · SVITA" delle ruote dietro.
- Suggerimento: in verticale sta al centro della fascia libera tra le due file di ruote (52 % dell'altezza, la fascia va dal 41 al 63 %), in orizzontale al centro come prima. I passi sono legati da spazi fissi (`\u00A0` prima e dopo ogni "·", in italiano e in inglese): la riga va a capo solo dopo i due punti, mai una riga che comincia o finisce con "·". Testo da 11 px sulle macchine strette (sotto 210 px), largo al massimo la macchina meno 8 px. Misurato su 240 misure verticali IT e EN: mai sopra una ruota o un cartellino, almeno 11 px di distanza.
- Cartellini: dentro la loro ruota (`maxWidth: 100%`); sulle ruote strette (sotto 76 px) testo da 10 px che va a capo intero ("2 ·" / "REMOVE" in inglese), mai tagliato né fuori dalla macchina. La ruota ha il margine interno solo sopra e sotto; la gomma disegnata resta della stessa misura.
- Telefono girato (640x360, 740x360): prima la pista era alta 76 px (ruote 30x20, risultato più alto della pista e sotto la barra). Adesso, solo quando lo spazio della pista è sotto i 180 px (`PIT_MIN_STAGE`), la pista resta alta 180 px e il gioco scorre: ruote 71x48, risultato dentro la pista, RIPROVA scoperto, ogni riga del risultato si raggiunge scorrendo. In verticale (da 480 px di altezza in su) non scorre mai, come prima. Aprendo "Come si gioca" il gioco torna in cima.
- La macchina c'è già nel primo fotogramma (prima misura in `useLayoutEffect`). Il foglio "Come si gioca" entra davvero in dissolvenza (prima la classe c'era ma partiva già al suo posto). A partita finita le ruote escono dal Tab e dal lettore dello schermo (`tabIndex -1`, `aria-hidden`) e il fuoco passa a RIPROVA se era su una ruota; tornano normali con RIPROVA.
- run163: 10 casi (prima 8). Nuovi controlli in (a), (b), (g): suggerimento contro ogni cartellino e ruota (area 0), cartellini dentro la ruota e la macchina, testo intero e >= 10 px, righe senza "·" al bordo. (b) anche senza rete a 320x480 e in inglese; (g) anche 360x620, 360x680, 320x600, 390x700; (i) nuovo: le stesse prove in inglese a tutte le misure e i cartellini di ogni passo sulle ruote strette; (j) nuovo: telefono girato. Contro il commit vecchio 5172764 (costruito in un clone) (b) e (j) falliscono.
- Edoardo non deve configurare niente. Da provare sul telefono: girarlo di lato nel Pit Stop (in orizzontale per vedere le ruote di sotto bisogna scorrere un po').
- Verified: `node test/build-test.js && node test/e2e/run163-pit-senza-scorrere.js && JOBS=2 bash test/logs/run-some.sh run20 run85-duolingo run113-offline run94-garage-griglia run53-avvio run55-filtri run65-race && node test/unit/lang.test.js && node test/unit/logic.test.js`

## 26/12: Pit Stop, rifiniture
- Ruote strette: cartellino su due righe senza "·"; regole con spazi fissi attorno ai "·"; in inglese "wait for GO".
- Regole aperte: INIZIA spento, intestazione/comandi/pista `inert` (messo a mano: la pagina delle prove usa React 19, l'app 18), il gioco non scorre e poi torna dov'era.
- Verified: `node test/build-test.js && node test/e2e/run163-pit-senza-scorrere.js && node test/unit/lang.test.js && node test/unit/logic.test.js` (10 casi verdi).

## 26/12: Ghost Lap a tutto schermo (Sprint 2, in parte)
- 26/12 ca3c8ca: regola inglese del Pit Stop allineata (before GO).
- Base dello Sprint 2 (`$S2_BASE`): ca3c8ca. Contratto: `/home/claude/pge-workspace/sprint_2_contract_ratified.md` (G1-G34).
- Fatto (2616d2f): vista `GhostFull` (App.jsx, prima di `GHOST_SESSIONS`) in un portale su `document.body`: 5 corsie di dati veri
  (velocità, distacco, gas, freno, marcia) con un solo cursore, giro/S1-S3/zoom/spostamento, minimappa trascinabile, bottoni delle
  curve da 44 px (in verticale da 640 px di altezza), rotazione +90° (`bt-ghost-rotate`), X/Esc/indietro (`useBack`), il cursore torna
  alla pagina. Misure dalla finestra (niente misure dopo il primo disegno). Marcia e freno a gradini (`BtGhost.stepAt`) anche nella
  pagina e nei contagiri; canali mancanti senza errori né zeri né frasi false (`BtGhost.has`, `cornerDuel` con `na`). Scheda della
  Race e piastrella del Garage aprono la loro sessione. Prove: 4 casi nuovi in ghost.test.js, run164 casi (a) (c) (f) (i) (m).
- Da fare (prossima sessione): run164 casi (b) (d) (e) (g) (h) (j) (k) (l) (n); tutti i testi già esistenti del Ghost Lap con `tl()`
  e l'inglese (D2.8: pagina, replay, contagiri, numeri per lingua, titolo/sorgente in inglese, etichetta del tasto indietro, ShareChatBtn);
  oggi l'inglese c'è solo nella vista nuova. Seguito (decisione Q-B): i chip della pagina (sessioni, piloti, curve, replay, indietro 36 px)
  restano sotto i 44 px.
- Verified: `node test/build-test.js && node test/e2e/run164-ghost-schermo-intero.js && node test/unit/ghost.test.js && JOBS=2 bash test/logs/run-some.sh run21 run22 run130-contagiri run74-chat-link run69-richieste run70-sistemazioni`
- 26/12: Ghost Lap tutto in inglese (pagina, duello, replay, quadranti, vista a tutto schermo), numeri secondo la lingua; italiano invariato.
- 26/12: la sigla pilota GAS (Gasly) non è una parola italiana: la prova inglese (run164 caso j, da scrivere) deve escluderla.
- 26/12: run164 completa (14 casi). Dalle prove: corsie più alte a 360x540, freno 40 px, minimappa 46 px, metri sempre col punto
  delle migliaia ("1.201 m", prima "1201 m"), focus di ritorno anche col tasto indietro, scritta nera sul chip acceso, cursore più
  leggero col telefono lento, chiavi `ghost.*` col trattino basso. Seguito: chip della pagina sotto i 44 px; a 480 px di altezza le
  tacche di gas e marcia si toccano. Verified: `node test/e2e/run164-ghost-schermo-intero.js` → `14 passati, 0 falliti`.
- 26/12 sera (correzioni A dopo la revisione): in orizzontale e ruotata ogni corsia ha la sua riga d'intestazione sopra il grafico
  (prima copriva le frenate di RUS a T1-T3), velocità più alta (grafico 86 px a 740x360, 122 px a 915x412); lettura e titolo su una
  riga anche ruotata a 320x480; comandi spenti grigi; fasce del freno piene (Audi 3,13:1); asse della pagina "+0,88"; corsie e
  minimappa con role slider; "MARCIA · 1-8", "Braking zone B1", "THROTTLE". Verified: run164 casi a-k, m, n (il caso l è del job B).
- 26/12 notte (correzioni B, 98f748a): vista più leggera col telefono lento (cursore e finestra in due depositi, grafici scritti da
  un effetto con gli stessi elementi di prima: dump identico in 8 stati), focus mai su body ed Esc sempre, doppio tocco sulla X
  preso da un velo di 350 ms; run164 (c)/(d) confronta ogni vertice e fascia coi dati veri. Verified: run164 14 casi uno per uno;
  caso (l) a CPU x4 finestra p95 55-79 ms (prima 99-100), cursore 34-50; il margine 65/40 non regge sempre (macchina condivisa).
- 27/12 (animazioni a molla, designbookmark): motore unico `src/logic/motion.js` (molle come il "Motion" dei disegni, 2·√k con "Rimuovi animazioni", un solo rAF acceso solo se qualcosa si muove) + `useMotion` in App.jsx. Registrazione: 4 barre + parola (Troppo corta, Debole, Discreta, Buona, Forte) da `pwScore` (regola vera: 8 caratteri, lettere e numeri), segnaposto corretto, occhio animato con tasto da 44 px. Rete: `NetPlug` (spina staccata "Senza rete", si infila quando torna, "Di nuovo online", via dopo 2,5 s, pointer-events none).
  Nessuna pagina "La nostra storia" (era solo una riga di IG_WHY, costante non usata dal 4eb4d4a): Read along non fatto. Nessuna schermata "Cambia password" (solo l'email di Firebase). `lang.test.js` ora conta anche le chiavi col trattino basso.
  Verified: `node test/unit/motion.test.js` 9/0, `node test/e2e/run167-animazioni-molle.js` 8/0; run162, run20, run53, run113, run163, run31, run61, run136, run142 verdi; run69 e run76 nei casi della password.
- 27/12 (Enzo e titolo, designbookmark): `StreamReply` e `ReadAlong` in `src/ui/effetti.jsx` sulle molle di motion.js. L'ultima risposta di Enzo arriva una parola alla volta (molle 300 22 / 340 26, 0,07 s, tutta entro circa 2,5 s; fumetto già della misura finale, cresce solo lo sfondo con scale 260 26), i vecchi messaggi e "Rimuovi animazioni" testo normale; TypeText resta nel giro, DuoGuide e calcolo. Titolo dell'articolo letto una volta dalla pillola (520 40 / 210 26, 600 48, 300 30; due tappi e un centro con scaleX), con "Rimuovi animazioni" niente pillola. Verified: run170 4/0 (senza la modifica i casi Enzo e titolo falliscono), run157 15/0, run116, run117, run158, run162, run57, lang, motion verdi; run167 "le barre partono" instabile anche senza la modifica (macchina carica).
- 27/12: per pubblicare una notizia servono almeno 1000 caratteri (la bozza si salva anche corta); Natale finisce il 25/12 e "Sempre" su una festa a date scade da solo; "Rivedi" nella scheda pilota non torna più in cima (prova run169).
- 27/12 (design del canvas, ce0a4a8 cd7df79 39d98d4): Elimina account con la pagina che finisce nel cestino e 5 s di "Annulla" prima della vera eliminazione (run168 prova che il server non viene chiamato prima, dopo Annulla, Indietro o app in background); Notizie: swipe a destra nasconde (Annulla, "Mostra le notizie nascoste", id in localStorage `bt-news-hidden`), il salvataggio col pit gun ora è swipe a sinistra; banner dei cookie vero su sito e app: "No grazie" chiede annunci AdMob non personalizzati e carica le miniature YouTube solo al tocco; in Privacy e Cookie "Cambia la scelta sui cookie". Verified: run168 10/0, run31 12/0, run56 3/0, run8 9/0, run10 8/0, run142 5/0.
- 27/12 sera (sito fermo dal 20/12): Vercel gratis accetta al massimo 12 funzioni in api/; con api/gp-vote.js (19/12) e api/news-translate.js (20/12) erano 13 e 14, e ogni pubblicazione falliva in un minuto (l'ultima riuscita era 1a7435f). gp-vote, news-translate e meteo ora stanno in api/_lib/ e passano da api/servizi.js; vercel.json riscrive gli indirizzi di sempre (/api/gp-vote, /api/news-translate, /api/meteo), quindi app e sito non cambiano. Verified: `node test/unit/servizi.test.js` 5/0 (fallisce con 14 funzioni), gp-vote-api 18/0, news-translate-api 19/0, meteo 7/0; build locale col comando di vercel.json riuscita.
- 27/12 notte (foto, lingua, Enzo, titolo): ritratti 3D dei piloti fatti da Edoardo in `public/piloti` (`<id>.webp` volto 256 px, `<id>-busto.webp` per la scheda), scontornati; passano tutti da `DriverFace` (App.jsx), che torna al disegno (`DriverDrawing`) se la foto manca: oggi Ocon (nello zip c'era due volte Bortoleto) e i piloti fuori griglia. La foto Haas è assegnata a Bearman (da confermare). Lingua nell'account (`app2.lang`): quella scelta nel Login vince all'accesso e si salva (`Lang.set(l,{pick:true})` + `Lang.adopt`), si cambia da Profilo → Profilo (prima "Profilo pubblico"; nelle prove `MY_PROFILE`). Pensieri di Enzo come la ricerca AI di Google: pillola con la luce che gira, puntini, passo vero, cerchietti delle fonti usate, poi riga piccola che apre i passi; prima frase di Wikipedia/AI evidenziata (`mark` di `StreamReply`). Campo di Enzo `SpringInput` (disegni "Springy input" e "Ghost suggestion": stesse molle, niente sfocatura né pillola verde finale, che coprirebbe la chat) con le domande di `src/logic/enzo-suggest.js` (la prova controlla che Enzo le capisca tutte). Pillola del titolo: il centro largo 1 px veniva arrotondato a schermo 1,25 e lasciava un taglio; ora 100 px.
  Verified: `node test/e2e/run171-foto-lingua-enzo.js` 6/0 (la prova della pillola fallisce col codice vecchio), run157 15/0, run170, run117, run158, run162, run67, run78, run16, revisione-b, run30, run31, run60, run10, run112, run136, run137 verdi; unità 112 su 113. Rossi già presenti nella versione pubblicata: weekend.test.js (FP2 del Messico) e run50-colori (2 casi, tondo del profilo).
- 28/12 (rifatto il 30/12: il primo commit, mai pubblicato, è andato perso col contenitore) controllo legale: Termini riscritti in 12 punti e versione 2 (`TERMS_VER`, chi aveva accettato i vecchi li rivede; fake-firebase e helpers.js salvano `{ ts: 1, v: 2 }`), privacy di Sector 4 in `public/privacy.html` (PRIVACY_URL) e `public/elimina-account.html`, `ReportSheet` col motivo e la spiegazione (note fino a 300, regola in docs/firestore.rules da incollare in Firebase), avvisi della moderazione `shared/bt-chat-notices` (Chat.notify/myNotices, 180 giorni) mostrati da `ModNoticeSheet`, recesso dal Premium (Feedback.sendWithdraw, kind "recesso"), caffè su Stripe con submit_type "pay". Pacchetto ancora com.bt.formula1: Google vuole pacchetto E nome nuovi, si cambia quando Edoardo sceglie il nome.
  Verified: unit chat 22/0, feedback 11/0, payments-api 13/0, compat, lang, servizi; e2e run172-legale 5/0, run33 22/0, run72 9/0, run8 9/0, run32 9/0, run102 3/0.
- 30/12 (Edoardo): "Classifica B&T" (Delta Points): per gara punti(arrivo) - punti(partenza) con la scala F1, sommati per pilota, coi risultati veri di Jolpica (fantaRounds). Calcoli puri in `src/logic/delta-points.js` (typedef JSDoc al posto di TypeScript: il progetto è JS), grafico a barre divergente in `src/fanta/DeltaPoints.jsx` (filtro per fascia dalla classifica costruttori, "Conta i ritiri", riquadro al passaggio o al tocco, spiegazione apribile). Slot del Fanta Oscar a tempo in `src/config/seasonalModules.js` (`resolveSeasonalSlot`): pre = stagione in corso, Classifica B&T in cima a FANTA; oscar = 14 giorni dalla fine dell'ultima gara (+3 h); delta_return = 14 giorni dopo, Classifica B&T al posto del tasto Oscar; expired = niente. Anche la pagina e la voce di menu del Fanta Oscar seguono lo slot. Forzatura solo in sviluppo: ?slot= o localStorage "bt-slot". I numeri di prova (+55 ... -98) stanno solo in test/unit/delta-points.test.js.
  Verified: `node test/unit/delta-points.test.js` 6/0; `node test/e2e/run173-classifica-bt.js` 4/0; run153 3/0.
- 30/12 (checklist dei video su legge, sicurezza e accessibilità): "Scarica i miei dati" in Profilo (GDPR art. 15 e 20: Account.exportData legge users/<email> senza pw/password; file sector4-miei-dati.json con le preferenze bt_* del telefono, senza token; su Android Filesystem+Share, sul web download). Loghi delle scuderie spenti anche nel codice (SHOW_TEAM_LOGOS: false; Codemagic li spegneva solo per il Play Store). Controllati: nessuna chiave segreta nel codice o nella storia di git (solo la chiave web di Firebase, pubblica per natura, e una finta nei test), .env in .gitignore, nessun conto alla rovescia finto né badge di sicurezza, nessuna <img> senza alt in App.jsx. Non fatto apposta: scala tipografica unica (in App.jsx ci sono 39 dimensioni di testo diverse) e glass/ambient light: è un lavoro a parte, da fare con le schermate davanti.
  Verified: run172-legale 6/0, run67-foto 6/0, run10 8/0, run173 4/0; unit account 48/0, commons 7/0.
- 30/12 (Edoardo, dopo la pubblicazione): chi aveva accettato i Termini vecchi non rivede la pagina intera ma il biscotto "Termini aggiornati" (CookieBanner con terms: "Leggi" apre i Termini in lettura, anche sopra l'accesso; "Accetta" salva { v: TERMS_VER } con morsi e pillola "Termini accettati"); la pagina intera resta solo al primo avvio. Classifica finale della lega (con Oscar e Classifica B&T dello slot) spostata dalla cima della pagina FANTA alla scheda Leghe, senza le sue pillole (la lega si sceglie con quelle della scheda).
  Verified: run172-legale 7/0, run33 22/0, run168 10/0, run153 3/0, run173 4/0.
- 30/12 (Edoardo): Classifica B&T spostata dal Fanta a RACE → Mondiale, terza scelta "B&T" accanto a Piloti e Costruttori, solo a stagione finita (osOver; RaceScreen btRank); DeltaPoints ora ha lo stile suo (classe .dp, colori da C via theme). I risultati (FantaL.results) si caricano anche aprendo RACE a stagione finita. src/config/seasonalModules.js resta solo per il Fanta Oscar: pre, oscar (14 giorni), expired.
  Verified: unit delta-points 6/0; e2e run173-classifica-bt 3/0, run153 3/0, run15 18/0 (2 saltati come prima).
- 30/12 (Edoardo): Ghost Lap, zoom della telemetria (grafici velocità e distacco) con due dita sul grafico o coi tasti − e + sopra il riquadro (1×-8×, zk/zc in GhostLap; il tratto visibile è [lo, lo + span], linee tagliate con clipPath, curve e cursore solo dentro il tratto). Non fatto: lo stesso nella diretta della gara.
  Verified: run174-ghost-zoom 2/0, run164 14/0, run130 3/0, run21 5/0, unit lang 10/0.

- 30/12 16:40: Classifica B&T a schede (DeltaPoints.jsx): la principale resta intera (numero di posizione, nomi più larghi),
  sotto due schede AltCard (costanza oro, coppie turchese) coi primi 3 e "Vedi tutti" (data-dp-more) che apre la lista
  intera. Logo B&T centrato nella capsula. Poi scheda rossa "Classifica delle qualifiche" (D.qualifying, dai dati
  quali di Jolpica: media, pole, Q3, almeno 3). Pit Stop Kings NON fatta: servono i pit di OpenF1 per ogni gara.
- 30/12 16:55: Classifica B&T parte coi primi 3 e gli ultimi 3 ("…" in mezzo), tasto data-dp-full per vederla intera.
  Coppie perfette sostituita dalla Classifica sandwich (D.sandwich: punti di chi arriva tra i due compagni, ritiro =
  dopo l'ultimo classificato; D.partnership resta col suo test). Prove: unit 9/0, run173 3/0. Non pubblicato.
  In attesa: analisi di fattibilità di Overtake Masters, Last Lap Heroes, Tire Whisperers, Rain Masters, Giant Killers,
  Underdog (documento di Edoardo del 30/12): nessun codice finché non approva le correzioni.
- 30/12 17:00: Giant Killers (D.giantKillers: mondiale costruttori ricalcolato dai risultati gara+sprint PRIMA di ogni
  gara, countback a pari punti, +2 per posizione di differenza max +8, compagni esclusi, 1ª gara saltata) e Underdog
  (D.underdog: griglia media della scuderia - arrivo; ritiro escluso; pit lane = ultimo in griglia). Unit 11/0, run173 3/0.
  REGOLE APPROVATE da Edoardo (30/12) per le 4 ancora da fare, servono dati nuovi (calcolo sul server via api/servizi.js,
  salvato su Firestore dopo ogni gara, niente nuove funzioni Vercel):
  * Overtake Masters: "posizioni recuperate" (non "sorpassi"), Jolpica laps + pitstops; +2 guadagnata, -1 persa; il via
    (griglia -> fine 1° giro) CONTA? Edoardo ha detto "fai come hai detto": da riconfermare, proposta = contarlo.
  * Last Lap Heroes: posizione alla fine del penultimo giro vs posizione al traguardo dai dati giro per giro (non il
    risultato ufficiale, così le penalità dopo la gara non contano); +5/-2; gara interrotta = 0 (riconoscibile solo con
    OpenF1 dal 2023).
  * Rain Masters: gara bagnata se più di metà piloti ha usato INTERMEDIATE/WET per almeno il 25% dei giri (OpenF1 stints,
    dal 2023); punti 25-18-15-12-10-8-6-4-2-1; nessuna gara bagnata = "non disponibile".
  * Tire Whisperers: OpenF1 laps+stints+race_control (dal 2023); stint di almeno 8 giri, esclusi giro di uscita e di
    rientro, SC/VSC/rossa; media primi 3 vs ultimi 3 giri validi; nessuna correzione della benzina inventata (scriverlo in
    app: il degrado può risultare negativo).
- 30/12 17:20: Mondiale a stagione finita: niente barra Mondiale/Meteo (RaceScreen seasonDone=osOver), podio piloti con
  il busto (ChampFigure, foto -busto.webp) senza cerchio, righe piloti con la fascia a sinistra (data-champ-band) nel
  colore del pilota come le card (shade .8/.55, riflesso bianco, sfumatura nera da sotto e da destra) e il volto (46 px),
  frecce delle posizioni nascoste a campionato finito (in stagione restano: run62). Prove: run173, run62, run16, run159,
  run169 verdi. Screenshot a mano: node .skipper/shot-mondiale.js (non committato).
- 30/12 17:50: le 4 classifiche giro per giro (regole approvate da Edoardo, il via conta). Calcolo in
  src/logic/race-stats.js (raceStats per gara + overtakeMasters, lastLapHeroes, rainMasters, tireWhisperers); server
  api/_lib/race-stats.js via api/servizi.js (?fn=race-stats, rewrite /api/race-stats in vercel.json, sempre 12 funzioni):
  Jolpica risultati+laps+pitstops, OpenF1 (dal 2023) stints+laps+race_control; cache Vercel 30 giorni se completa.
  Telefono: src/services/race-stats.js (una gara alla volta, complete salvate in localStorage bt-race-stats-<anno>).
  Scelte: posizioni recuperate contate avversario per avversario (escluse quelle con chi si ferma ai box o si ritira,
  e i giri del proprio pit e quello dopo); ultimo giro dai dati giro per giro; gomme escluse nelle gare bagnate.
  Prove: test/unit/race-stats.test.js (Australia e Cina 2025 vere in test/fixtures/race-stats), run173 (4 schede).
  Nota: da questa macchina Node riceve 403 dal proxy verso Jolpica; il servizio è provato con la rete finta.
- 30/12 18:10: /api/race-stats dal vivo dava 502: Cloudflare di Jolpica rifiuta (403) lo User-Agent "node" di serie.
  Ora le chiamate si presentano come "Sector4/1.0"; 403/429 si riprovano (2-4-8 s), pagine di Jolpica ogni 500 ms.
  Provato in locale contro Jolpica e OpenF1 veri (Cina 2025: 200, completo, 15 s).
- 30/12 18:25: il telefono riprova le gare che non arrivano (20 s di attesa dopo un errore, fino a 3 giri): Jolpica
  ogni tanto rifiuta per qualche secondo anche col nostro nome. Dal vivo: 2026 gare 1-3 → 200 complete.
- 30/12 18:50: dal vivo tutte le 23 gare 2026 di /api/race-stats → 200 complete (attese 5-10-20 s quando Jolpica
  rifiuta; una gara a freddo 15-55 s), poi dalla cache in 0,13 s. 2026: 1 gara bagnata, 0 interrotte.
  ATTENZIONE: ogni pubblicazione su tappa-3 svuota la cache di Vercel. Dopo pubblicare: bash tools/warm-race-stats.sh
  (circa 15 minuti). I telefoni intanto riprovano da soli e tengono le gare già scaricate.
- 30/12 19:05: Notizie, swipe invertito: a destra si salva (corsia d'oro a sinistra), a sinistra si nasconde (cestino a
  destra); run56 e run168 aggiornate. "Rivedi" nella scheda pilota → replayLastRace: chiude la scheda e apre il Replay
  dell'ultima gara (archivio con initRound, Premium; senza Premium la finestra Premium) che parte già da solo
  (Archivio.jsx autoPlay, solo aperto da Rivedi o dalla notifica; tasti play con aria-pressed). run169, run99 verdi.
