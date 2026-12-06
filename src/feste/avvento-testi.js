// 6/12 (Edoardo): testi della griglia dell'Avvento. Solo fatti veri, controllati il 6/12/2026 (formula1.com, ESPN,
// Motorsport.com, Guinness World Records, Red Bull). Le caselle col numero di un pilota del 2026 raccontano lui
// (src/logic/advent.js, DRIVER_BOXES); le altre caselle "fatto" pescano da STORIA e dai record della stagione nei dati.
// Niente "—" nei testi.

// story: il momento che fa venire la pelle d'oca; facts: curiosità da 10 secondi.
export const PILOTI = {
  norris: {
    title: "Lando Norris, il numero 1",
    story: "Per anni lo hanno chiamato «Lando No Wins»: 15 podi senza mai vincere. La prima vittoria è arrivata a Miami nel 2024, alla sua gara numero 110. Un anno e mezzo dopo, ad Abu Dhabi, era campione del mondo con 2 punti più di Verstappen.",
    facts: [
      "È il primo pilota McLaren campione del mondo dal 2008, l'anno di Lewis Hamilton.",
      "Per questo nel 2026 corre col numero 1, che spetta al campione in carica.",
      "Nel 2025 ha vinto anche a Monaco e a Silverstone, la sua gara di casa.",
    ],
  },
  verstappen: {
    title: "Max Verstappen e il numero 3",
    story: "Il 3 è sempre stato il suo numero preferito: da bambino gli piaceva la forma. Nel 2015 però era di Daniel Ricciardo, così scelse il 33, «doppia fortuna». Nel 2026, lasciato l'1 a Norris, ha chiesto il permesso al suo vecchio compagno di squadra e si è preso il 3.",
    facts: [
      "È il pilota più giovane di sempre in F1: debutto in Australia nel 2015, a 17 anni.",
      "Nel 2016 vinse in Spagna alla prima gara con la Red Bull, a 18 anni e 228 giorni: nessuno ha mai vinto più giovane.",
      "Nel 2023 ha vinto 19 gare su 22.",
      "Col 3 sulla macchina hanno vinto il titolo Graham Hill nel 1962, Jacques Villeneuve nel 1997 e Michael Schumacher nel 2000.",
    ],
  },
  bortoleto: {
    title: "Gabriel Bortoleto, il numero 5",
    story: "Due campionati in due anni, entrambi al primo tentativo: Formula 3 nel 2023 e Formula 2 nel 2024. Prima di lui ci erano riusciti piloti come Charles Leclerc, George Russell e Oscar Piastri. Poi la F1, a 20 anni.",
    facts: [
      "Il 5 è il numero con cui ha vinto il titolo di Formula 3 nel 2023.",
      "Il suo manager è un altro pilota della griglia: Fernando Alonso, con la sua A14 Management.",
      "Ha debuttato nel 2025 con la Sauber, la squadra che nel 2026 è diventata Audi.",
    ],
  },
  hadjar: {
    title: "Isack Hadjar, il numero 6",
    story: "Melbourne, marzo 2025: il suo primo GP finisce prima del via, a muro nel giro di formazione sotto la pioggia. Torna ai box in lacrime e ad abbracciarlo c'è Anthony Hamilton, il papà di Lewis, il suo idolo. A fine agosto, a Zandvoort, sale sul podio per la prima volta.",
    facts: [
      "Poche ore prima del botto si era fatto un selfie con Lewis Hamilton durante il giro di parata dei piloti.",
      "Anthony Hamilton ha raccontato che in quel momento si è sentito come un padre per lui.",
      "Nel 2026 è passato alla Red Bull, accanto a Max Verstappen.",
    ],
  },
  gasly: {
    title: "Pierre Gasly, il numero 10",
    story: "Nel 2019 la Red Bull lo rimanda nella squadra junior a metà stagione. Un anno dopo, a Monza, vince il GP d'Italia con l'AlphaTauri: la prima vittoria di un francese dopo Olivier Panis a Monaco nel 1996. A festa finita si siede da solo sul podio, a guardare il rettilineo.",
    facts: [
      "Anthoine Hubert, morto a Spa nel 2019 in una gara di F2, era suo amico fin da bambini.",
      "In Red Bull nel 2019 è durato 12 gare, poi lo scambio con Alex Albon.",
      "La squadra di Faenza ha vinto due volte, tutte e due a Monza: con Sebastian Vettel nel 2008 (Toro Rosso) e con lui nel 2020.",
    ],
  },
  perez: {
    title: "Sergio Pérez, il numero 11",
    story: "Sakhir, dicembre 2020: al primo giro un contatto lo manda in fondo al gruppo. Rimonta tutto e vince la prima gara della carriera alla partenza numero 190: nessuno aveva mai aspettato così tanto. È il primo messicano a vincere dopo Pedro Rodríguez nel 1970.",
    facts: [
      "Nel 2026 è tornato in F1 con la Cadillac, la squadra nuova della griglia.",
      "Ha vinto a Monaco nel 2022 e due volte a Baku, nel 2021 e nel 2023.",
      "Tutti lo chiamano «Checo».",
    ],
  },
  antonelli: {
    title: "Kimi Antonelli, il numero 12",
    story: "Ha scelto il 12 perché era il numero di Ayrton Senna dal 1985 al 1988. A 18 anni si è preso il sedile di Lewis Hamilton alla Mercedes e a Miami, nel 2025, è diventato il più giovane di sempre a partire dalla pole in F1, nella gara Sprint.",
    facts: [
      "Quel giorno aveva 18 anni, 8 mesi e 7 giorni: il record era di Sebastian Vettel, Monza 2008.",
      "Con quella pole un italiano tornava davanti a tutti in F1 dopo il 2009.",
      "Il primo podio è arrivato in Canada nel 2025. È nato a Bologna.",
    ],
  },
  alonso: {
    title: "Fernando Alonso, il numero 14",
    story: "Il 14 luglio 1996, a 14 anni, con un kart che aveva il numero 14, vinse il Mondiale di kart. Da quel giorno il 14 è il suo numero fortunato. Poi due titoli in F1, nel 2005 e nel 2006, e una carriera che non finisce più.",
    facts: [
      "Nel 2005 era il campione del mondo più giovane della storia, a 24 anni.",
      "Ha vinto due volte la 24 Ore di Le Mans, nel 2018 e nel 2019, con la Toyota.",
      "Nessuno ha corso più GP di lui in F1.",
    ],
  },
  leclerc: {
    title: "Charles Leclerc, il numero 16",
    story: "Giugno 2017: pochi giorni dopo la morte di papà Hervé, Charles corre a Baku in Formula 2 e vince. Sette anni dopo vince il GP di casa a Monaco: un monegasco non ci riusciva dal 1931, con Louis Chiron.",
    facts: [
      "La prima vittoria in F1, a Spa nel 2019, l'ha dedicata all'amico Anthoine Hubert, morto il giorno prima in F2.",
      "La settimana dopo vinse anche a Monza: la Ferrari non vinceva in casa dal 2010.",
      "Il suo padrino era Jules Bianchi.",
    ],
  },
  stroll: {
    title: "Lance Stroll, il numero 18",
    story: "Baku 2017, primo anno in F1, 18 anni: arriva terzo e diventa l'esordiente più giovane di sempre a salire sul podio. Per il record assoluto gli sono mancati 11 giorni: Verstappen era appena più giovane quando vinse in Spagna nel 2016.",
    facts: [
      "Era il primo podio di un canadese dopo Jacques Villeneuve nel 2001.",
      "Nel 2020 ha fatto la pole in Turchia, sotto la pioggia.",
      "Nel 2023 si è fratturato i polsi in bici prima della stagione, ed era comunque in pista alla prima gara.",
    ],
  },
  albon: {
    title: "Alex Albon, il numero 23",
    story: "Nato a Londra, corre con la bandiera della Thailandia, il paese di sua mamma. Alla fine del 2020 la Red Bull lo lascia a piedi: un anno da riserva, poi la Williams gli ridà un sedile nel 2022.",
    facts: [
      "Nel 2022 un'appendicite gli ha fatto saltare Monza e dopo l'operazione ha avuto un'insufficienza respiratoria. Tre settimane dopo correva a Singapore.",
      "È arrivato in F1 nel 2019 con la Toro Rosso e dopo 12 gare era già in Red Bull.",
    ],
  },
};

// Lo sapevi? Un fatto da leggere in 10 secondi.
export const STORIA = [
  { title: "Il primo GP della storia", text: "13 maggio 1950, Silverstone: si corre la prima gara del Mondiale. Vince Giuseppe Farina con l'Alfa Romeo, che a fine anno sarà anche il primo campione del mondo." },
  { title: "Un titolo a fine dicembre", text: "Il 29 dicembre 1962, a East London in Sudafrica, Graham Hill vince la gara e il Mondiale: al rivale Jim Clark si era rotto il motore mentre era in testa." },
  { title: "Capodanno in pista", text: "Il 1° gennaio 1968 Jim Clark vince in Sudafrica: è la sua vittoria numero 25, una più di Fangio, e il record diventa suo. Sarà anche l'ultima." },
  { title: "Un centesimo", text: "Monza 1971: Peter Gethin batte Ronnie Peterson di un centesimo di secondo. I primi cinque arrivano in sei decimi." },
  { title: "Sempre presente", text: "La Ferrari è l'unica squadra che ha corso tutte le stagioni del Mondiale, dal 1950 a oggi." },
  { title: "La prima Safety Car", text: "Canada 1973: la Safety Car entra in pista per la prima volta nel Mondiale. Si mette davanti al pilota sbagliato e per ore nessuno capisce chi abbia vinto." },
  { title: "La gara più corta", text: "Spa 2021: pioggia fortissima, si gira solo dietro la Safety Car. La gara viene fermata e si danno metà punti: è la più corta della storia." },
  { title: "Quota 100", text: "Sochi 2021: Lewis Hamilton vince la sua gara numero 100. Nessuno ci era mai arrivato." },
  { title: "L'ultimo italiano campione", text: "Alberto Ascari vinse il Mondiale nel 1952 e nel 1953 con la Ferrari: è ancora l'ultimo italiano campione del mondo." },
  { title: "Il campione più giovane", text: "Sebastian Vettel nel 2010 diventò campione a 23 anni e 134 giorni: nessuno ha mai vinto il titolo più giovane." },
];
