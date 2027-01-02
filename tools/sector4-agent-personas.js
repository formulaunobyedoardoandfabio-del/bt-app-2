// Sector 4 Agent Lab: profili simulati e punteggi individuali deterministici.
'use strict';

const SCENARIOS = [
  'primo accesso e onboarding',
  'consultazione durante le prove libere',
  'uso durante le qualifiche',
  'uso durante la gara',
  'consultazione quotidiana',
  'connessione lenta o assente',
  'ricerca di una notizia',
  'salvataggio di un contenuto',
  'navigazione tra le sezioni',
  'lettura di dati e classifiche'
];

const GROUPS = [
  {
    key: 'uiux', label: 'UI/UX',
    names: ['Giulia','Marco','Sara','Luca','Elena','Matteo','Chiara','Davide','Alice','Tommaso','Sofia','Andrea','Francesca','Gabriele','Martina','Riccardo','Beatrice','Nicolo','Emma','Federico','Aurora','Pietro','Irene','Samuele','Camilla'],
    traits: ['minimalista','attento ai dettagli','lettore veloce','utente mobile','utente desktop'],
    devices: ['telefono compatto','telefono grande','tablet','portatile','desktop'],
    experience: ['poco esperto','uso quotidiano di app','esperto di interfacce','usa spesso screen reader','naviga anche da tastiera'],
    goals: ['vuole trovare subito la funzione principale','non vuole schermate affollate','cerca testi leggibili','vuole controlli facili da raggiungere','nota incoerenze visive']
  },
  {
    key: 'f1', label: 'F1',
    names: ['Alessio','Stefano','Michele','Filippo','Giorgio','Claudio','Emanuele','Simone','Enrico','Vittorio','Massimo','Fabio','Daniele','Roberto','Paolo','Alberto','Cristian','Lorenzo','Dario','Nicolò','Giovanni','Raffaele','Mirko','Sergio','Umberto'],
    traits: ['segue ogni GP','esperto di strategie','appassionato di storia','fan occasionale','analista dati'],
    devices: ['telefono durante la gara','tablet sul divano','portatile','secondo schermo','telefono con rete mobile'],
    experience: ['conosce bene regolamento e strategie','segue solo i top team','segue tutte le sessioni','ha iniziato da poco','confronta dati e classifiche'],
    goals: ['vuole dati F1 coerenti e aggiornati','cerca differenze tra piloti','controlla strategie e soste','vuole capire i dati senza gergo','verifica fonti e disclaimer']
  },
  {
    key: 'functions', label: 'Funzionalità',
    names: ['Nadia','Stefania','Valentina','Marta','Giorgia','Noemi','Arianna','Silvia','Claudia','Veronica','Teresa','Livia','Rebecca','Serena','Eleonora','Greta','Ludovica','Asia','Viola','Melissa','Daniela','Cecilia','Rita','Patrizia','Miriam'],
    traits: ['tester metodico','cerca casi limite','utente impaziente','attento agli errori','utente poco tecnico'],
    devices: ['Android recente','Android meno recente','browser mobile','browser desktop','rete instabile'],
    experience: ['prova ogni passaggio','ripete azioni rapidamente','controlla errori e recupero','non conosce i dettagli tecnici','verifica dati persistenti'],
    goals: ['vuole flussi senza blocchi','cerca errori di stato','controlla cosa succede offline','verifica che i dati restino coerenti','controlla messaggi e recupero errori']
  },
  {
    key: 'users', label: 'Utenti simulati',
    names: ['Ahmed','Yuki','Noah','Mia','Alex','Sofia','Leo','Maya','Ethan','Lina','Adam','Zoe','Ryan','Nina','Omar','Eva','Luis','Ava','Kai','Amir','Iris','Theo','Luna','Milo','Ana'],
    traits: ['nuovo utente','utente abituale','connessione lenta','schermo piccolo','non esperto F1'],
    devices: ['telefono economico','telefono recente','tablet condiviso','desktop','rete mobile limitata'],
    experience: ['prima esperienza con Sector 4','torna ogni weekend GP','usa app con poca banda','conosce poco la F1','usa molte app sportive'],
    goals: ['vuole capire da dove iniziare','cerca una funzione senza istruzioni','vuole usare l’app con poca rete','non vuole termini complicati','vuole tornare rapidamente alla home']
  }
];

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function metricValues(groupKey, signals) {
  const s = signals || {};
  const scale = (value, max) => clamp((Number(value) || 0) / max * 100);
  const flag = value => value ? 100 : 0;
  if (groupKey === 'uiux') {
    const v = s.ui || {};
    return [
      { key: 'etichette_accessibili', label: 'Etichette accessibili', value: scale(v.aria, 30) },
      { key: 'ruoli_semantici', label: 'Ruoli semantici', value: scale(v.roles, 20) },
      { key: 'hook_test', label: 'Hook di test', value: scale(v.testHooks, 50) },
      { key: 'movimento_ridotto', label: 'Movimento ridotto', value: flag(v.reducedMotion) },
      { key: 'layout_responsive', label: 'Layout responsive', value: flag(v.responsive) },
      { key: 'focus_visibile', label: 'Focus visibile', value: flag(v.focusStyles) }
    ];
  }
  if (groupKey === 'f1') {
    const v = s.f1 || {};
    return [
      { key: 'openf1', label: 'Servizio OpenF1', value: flag(v.liveDataService) },
      { key: 'jolpica', label: 'Servizio Jolpica', value: flag(v.jolpicaService) },
      { key: 'dati_stagione', label: 'Dati stagione', value: flag(v.f1DataModule) },
      { key: 'dati_weekend', label: 'Dati weekend', value: flag(v.realWeekendData) },
      { key: 'circuiti', label: 'Dati circuiti', value: flag(v.circuitData) },
      { key: 'disclaimer', label: 'Disclaimer F1', value: flag(v.f1Disclaimer) }
    ];
  }
  if (groupKey === 'functions') {
    const v = s.functions || {};
    return [
      { key: 'test_unitari', label: 'Test unitari', value: scale(v.unitTests, 40) },
      { key: 'test_browser', label: 'Test browser', value: scale(v.browserTests, 80) },
      { key: 'test_build', label: 'Test build', value: flag(v.buildTest) },
      { key: 'runner_suite', label: 'Runner suite', value: flag(v.suiteRunner) },
      { key: 'test_offline', label: 'Test offline', value: flag(v.offlineTests) }
    ];
  }
  const v = s.user || {};
  return [
    { key: 'accesso_ospite', label: 'Accesso ospite', value: flag(v.guestFlow) },
    { key: 'login', label: 'Login', value: flag(v.loginFlow) },
    { key: 'stato_offline', label: 'Stato offline', value: flag(v.offlineUi) },
    { key: 'navigazione', label: 'Navigazione', value: flag(v.bottomNavigation) },
    { key: 'movimento_ridotto', label: 'Movimento ridotto', value: flag(v.reducedMotion) },
    { key: 'etichette', label: 'Etichette accessibili', value: scale(v.accessibilityLabels, 20) }
  ];
}

function buildPersonas(signals) {
  return GROUPS.flatMap((group, groupIndex) => {
    const metrics = metricValues(group.key, signals);
    return group.names.map((name, index) => {
      const focus = metrics[index % metrics.length];
      const secondary = metrics[(index * 3 + 1) % metrics.length];
      const weighted = metrics.reduce((sum, metric) => {
        const weight = metric.key === focus.key ? 3 : metric.key === secondary.key ? 1.75 : 1;
        return sum + metric.value * weight;
      }, 0);
      const totalWeight = metrics.reduce((sum, metric) => {
        return sum + (metric.key === focus.key ? 3 : metric.key === secondary.key ? 1.75 : 1);
      }, 0);
      const score = clamp(weighted / totalWeight);
      const scenarioIndex = (index * 7 + groupIndex * 3) % SCENARIOS.length;
      const trait = group.traits[index % group.traits.length];
      const device = group.devices[Math.floor(index / group.traits.length) % group.devices.length];
      const experience = group.experience[(index * 2 + groupIndex) % group.experience.length];
      const goal = group.goals[(index * 3 + groupIndex) % group.goals.length];
      return {
        id: group.key.toUpperCase() + '-' + String(index + 1).padStart(2, '0'),
        name,
        group: group.label,
        trait,
        device,
        experience,
        goal,
        profile: trait + '; ' + device + '; ' + experience + '; ' + goal,
        scenario: SCENARIOS[scenarioIndex],
        focus: focus.label,
        focusValue: focus.value,
        observation: focus.label + ': ' + focus.value + '% del riferimento euristico.',
        score
      };
    });
  });
}

function summarizePersonas(personas) {
  const labels = [...new Set(personas.map(persona => persona.group))];
  const groups = labels.map(label => {
    const members = personas.filter(persona => persona.group === label);
    const score = members.length
      ? clamp(members.reduce((sum, persona) => sum + persona.score, 0) / members.length)
      : 0;
    return { label, count: members.length, score };
  });
  const average = personas.length
    ? clamp(personas.reduce((sum, persona) => sum + persona.score, 0) / personas.length)
    : 0;
  return { groups, average };
}

module.exports = { buildPersonas, metricValues, summarizePersonas };
