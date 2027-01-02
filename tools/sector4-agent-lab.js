#!/usr/bin/env node
"use strict";

/**
 * Sector 4 Agent Lab: valutazione offline e deterministica.
 * Nessuna API AI, rete, emulatore o dipendenza aggiuntiva.
 * Le personas sono revisori simulati, non persone reali.
 *
 * Uso:
 *   node tools/sector4-agent-lab.js
 *   node tools/sector4-agent-lab.js --unit
 *   node tools/sector4-agent-lab.js --browser
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "test", "logs");
const REPORT = path.join(OUT_DIR, "sector4-agent-lab-report.md");
const args = new Set(process.argv.slice(2));
const runUnit = args.has("--unit");
const runBrowser = args.has("--browser");

function read(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), "utf8"); }
  catch (_) { return ""; }
}
function files(dir, predicate) {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter(predicate).sort();
}
function count(text, re) {
  const m = text.match(re);
  return m ? m.length : 0;
}
function exists(rel) { return fs.existsSync(path.join(ROOT, rel)); }
function clamp(n, min = 0, max = 100) { return Math.max(min, Math.min(max, Math.round(n))); }
function runNode(rel) {
  const result = spawnSync(process.execPath, [path.join(ROOT, rel)], {
    cwd: ROOT, encoding: "utf8", timeout: 15 * 60 * 1000,
    env: { ...process.env, CI: "1" }
  });
  return {
    name: rel,
    code: result.status === null ? 1 : result.status,
    output: ((result.stdout || "") + (result.stderr || "")).trim().split("\n").slice(-8).join("\n"),
    error: result.error ? result.error.message : ""
  };
}

const app = read("src/App.jsx");
const css = read("src/App.css");
const unitFiles = files("test/unit", f => f.endsWith(".test.js"));
const browserFiles = files("test/e2e", f => /^run\d+.*\.js$/.test(f));
const apiFiles = files("api", f => f.endsWith(".js"));

const signals = {
  ui: {
    aria: count(app, /aria-label\s*=/g) + count(app, /aria-labelledby\s*=/g),
    roles: count(app, /\brole\s*=/g),
    testHooks: count(app, /\bdata-[a-z][\w-]*\s*=/g),
    reducedMotion: /prefers-reduced-motion/.test(css) || /prefers-reduced-motion/.test(app),
    responsive: /@media/.test(css),
    focusStyles: /:focus-visible|:focus\b/.test(css)
  },
  f1: {
    liveDataService: exists("src/services/openf1.js"),
    jolpicaService: exists("src/services/jolpica.js"),
    f1DataModule: exists("src/data/f1-2026.js"),
    realWeekendData: exists("src/data/real-weekend.js"),
    circuitData: exists("src/data/circuits.json"),
    f1Disclaimer: /F1_DISCLAIMER/.test(app)
  },
  functions: {
    unitTests: unitFiles.length,
    browserTests: browserFiles.length,
    apiModules: apiFiles.length,
    buildTest: exists("test/build-test.js"),
    suiteRunner: exists("test/all.sh"),
    offlineTests: browserFiles.some(f => /offline/i.test(f))
  },
  user: {
    guestFlow: /ENTRA COME OSPITE/.test(app),
    loginFlow: /LoginScreen/.test(app),
    offlineUi: /data-offline/.test(app),
    bottomNavigation: /BottomNav/.test(app),
    reducedMotion: /prefers-reduced-motion/.test(css) || /prefers-reduced-motion/.test(app),
    accessibilityLabels: count(app, /aria-label\s*=/g)
  }
};

function scoreUI() {
  const s = signals.ui;
  return clamp(30 + Math.min(s.aria, 30) * 0.6 + Math.min(s.roles, 20) * 0.6 +
    Math.min(s.testHooks, 50) * 0.25 + (s.reducedMotion ? 8 : 0) +
    (s.responsive ? 8 : 0) + (s.focusStyles ? 6 : 0));
}
function scoreF1() {
  return clamp(20 + Object.values(signals.f1).filter(Boolean).length * 13.3);
}
function scoreFunctions() {
  const s = signals.functions;
  return clamp(20 + Math.min(s.unitTests, 40) * 0.6 +
    Math.min(s.browserTests, 80) * 0.35 + Math.min(s.apiModules, 15) * 0.5 +
    (s.buildTest ? 8 : 0) + (s.suiteRunner ? 8 : 0) + (s.offlineTests ? 6 : 0));
}
function scoreUser() {
  const s = signals.user;
  return clamp(20 + Object.values(s).filter(v => typeof v === "boolean" && v).length * 12 +
    Math.min(s.accessibilityLabels, 20) * 0.4);
}

const groups = [
  { key: "uiux", label: "UI/UX", score: scoreUI,
    names: ["Giulia","Marco","Sara","Luca","Elena","Matteo","Chiara","Davide","Alice","Tommaso","Sofia","Andrea","Francesca","Gabriele","Martina","Riccardo","Beatrice","Nicolo","Emma","Federico","Aurora","Pietro","Irene","Samuele","Camilla"],
    traits: ["minimalista","attento ai dettagli","lettore veloce","utente mobile","utente desktop"] },
  { key: "f1", label: "F1", score: scoreF1,
    names: ["Alessio","Stefano","Michele","Filippo","Giorgio","Claudio","Emanuele","Simone","Enrico","Vittorio","Massimo","Fabio","Daniele","Roberto","Paolo","Alberto","Cristian","Lorenzo","Dario","Nicolò","Giovanni","Raffaele","Mirko","Sergio","Umberto"],
    traits: ["segue ogni GP","esperto di strategie","appassionato di storia","fan occasionale","analista dati"] },
  { key: "functions", label: "Funzionalità", score: scoreFunctions,
    names: ["Nadia","Stefania","Valentina","Marta","Giorgia","Noemi","Arianna","Silvia","Claudia","Veronica","Teresa","Livia","Rebecca","Serena","Eleonora","Greta","Ludovica","Asia","Viola","Melissa","Daniela","Cecilia","Rita","Patrizia","Miriam"],
    traits: ["tester metodico","cerca casi limite","utente impaziente","attento agli errori","utente poco tecnico"] },
  { key: "users", label: "Utenti simulati", score: scoreUser,
    names: ["Ahmed","Yuki","Noah","Mia","Alex","Sofia","Leo","Maya","Ethan","Lina","Adam","Zoe","Ryan","Nina","Omar","Eva","Luis","Ava","Kai","Amir","Iris","Theo","Luna","Milo","Ana"],
    traits: ["nuovo utente","utente abituale","connessione lenta","schermo piccolo","non esperto F1"] }
];
const scenarios = [
  "primo accesso e onboarding","consultazione durante le prove libere","uso durante le qualifiche",
  "uso durante la gara","consultazione quotidiana","connessione lenta o assente",
  "ricerca di una notizia","salvataggio di un contenuto","navigazione tra le sezioni","lettura di dati e classifiche"
];
const reviewers = [];
for (const group of groups) {
  for (let i = 0; i < 25; i++) {
    reviewers.push({
      id: group.key.toUpperCase() + "-" + String(i + 1).padStart(2, "0"),
      group: group.label, name: group.names[i], trait: group.traits[i % group.traits.length],
      scenario: scenarios[(i + groups.indexOf(group)) % scenarios.length], score: group.score()
    });
  }
}

const findings = [];
if (!signals.ui.reducedMotion) findings.push(["Media","UI/UX","Verificare il supporto a prefers-reduced-motion nel CSS dell'app.","Da verificare"]);
if (!signals.ui.focusStyles) findings.push(["Media","Accessibilità","Non è stato rilevato uno stile focus evidente nel CSS principale; controllare la navigazione da tastiera.","Da verificare"]);
if (!signals.f1.f1Disclaimer) findings.push(["Media","Contenuti F1","Non è stato trovato il riferimento F1_DISCLAIMER nel punto di ingresso dell'app.","Da verificare"]);
if (!signals.functions.offlineTests) findings.push(["Bassa","Test","Non è stata individuata una prova E2E con 'offline' nel nome.","Da verificare"]);
if (!signals.user.guestFlow) findings.push(["Media","Onboarding","Il flusso ospite non è stato riconosciuto dai controlli statici.","Da verificare"]);
if (!signals.user.offlineUi) findings.push(["Media","Resilienza","Non è stato riconosciuto un indicatore UI offline.","Da verificare"]);

const execution = [];
if (runUnit) {
  for (const f of unitFiles) execution.push(runNode(path.join("test","unit",f)));
}
if (runBrowser) {
  // Subset piccolo e sequenziale. Playwright/Chromium devono essere già presenti.
  const selected = ["run54-accesso.js","run55-filtri.js","run56-swipe.js","run112-salvati.js","run113-offline.js","run134-schermo-pc.js"];
  const build = runNode("test/build-test.js");
  execution.push({ ...build, name: "test/build-test.js" });
  if (build.code === 0) {
    for (const f of selected) {
      if (browserFiles.includes(f)) execution.push(runNode(path.join("test","e2e",f)));
      else execution.push({ name: f, skip: true, code: 0, output: "Prova non presente: saltata.", error: "" });
    }
  } else {
    execution.push({ name: "prove browser", skip: true, code: 0, output: "Saltate perché la pagina test non è stata costruita.", error: "" });
  }
}

const passed = execution.filter(x => !x.skip && x.code === 0).length;
const failed = execution.filter(x => !x.skip && x.code !== 0).length;
const skipped = execution.filter(x => x.skip).length;
const avg = Math.round(reviewers.reduce((sum,p) => sum + p.score, 0) / reviewers.length);
const date = new Date().toISOString();
const tick = String.fromCharCode(96);
const lines = [
  "# Sector 4 - Rapporto Agent Lab", "",
  "Generato: " + date, "",
  "> **Nota importante:** i 100 tester sono personas simulate con regole deterministiche. Non sono 100 persone reali e i punteggi non sono giudizi di utenti umani né valutazioni di un modello AI. Questa esecuzione analizza segnali nel codice e nell'inventario dei test; non naviga il sito pubblicato.", "",
  "## Riepilogo", "",
  "- Personas simulate: **" + reviewers.length + "** (25 per gruppo).",
  "- Punteggio medio euristico: **" + avg + "/100**.",
  "- Test unitari disponibili: **" + unitFiles.length + "**.",
  "- Test browser E2E disponibili: **" + browserFiles.length + "**.",
  "- Moduli API rilevati: **" + apiFiles.length + "**.",
  "- Prove eseguite in questa sessione: **" + execution.length + "** (" + passed + " superate, " + failed + " fallite, " + skipped + " saltate).", "",
  "## Valutazione per gruppo", "",
  "| Gruppo | Tester | Punteggio euristico |", "|---|---:|---:|",
  ...groups.map(g => "| " + g.label + " | 25 | " + g.score() + "/100 |"),
  "", "## Evidenze statiche", "", "### UI/UX",
  "- Attributi aria-label/aria-labelledby: " + signals.ui.aria + ".",
  "- Attributi role: " + signals.ui.roles + ".",
  "- Hook data-* rilevati: " + signals.ui.testHooks + ".",
  "- prefers-reduced-motion: " + (signals.ui.reducedMotion ? "rilevato" : "non rilevato") + ".",
  "- Media query responsive: " + (signals.ui.responsive ? "rilevate" : "non rilevate") + ".",
  "- Stili focus: " + (signals.ui.focusStyles ? "rilevati" : "non rilevati") + ".",
  "", "### F1 e contenuti",
  ...Object.entries(signals.f1).map(([k,v]) => "- " + k + ": " + (v ? "presente" : "non rilevato") + "."),
  "", "### Funzionalità e copertura",
  ...Object.entries(signals.functions).map(([k,v]) => "- " + k + ": " + v + "."),
  "", "### Esperienza utente",
  ...Object.entries(signals.user).map(([k,v]) => "- " + k + ": " + v + "."),
  "", "## Problemi e controlli consigliati", "",
  ...(findings.length ? findings.map(([severity,area,detail,status]) => "- **" + severity + " - " + area + " (" + status + "):** " + detail) : ["- Nessun avviso euristico generato. Questo non equivale a un audit completo."]),
  "", "## I 100 tester simulati", "",
  "| ID | Nome | Gruppo | Profilo | Scenario | Voto |", "|---|---|---|---|---|---:|",
  ...reviewers.map(p => "| " + p.id + " | " + p.name + " | " + p.group + " | " + p.trait + " | " + p.scenario + " | " + p.score + "/100 |"),
  "", "## Risultati delle prove eseguite", "",
  ...(execution.length ? execution.map(x => "### " + (x.skip ? "SKIP" : x.code === 0 ? "PASS" : "FAIL") + " - " + x.name + "\n\n" +
    (x.error ? "Errore: " + x.error + "\n\n" : "") + tick + tick + tick + "text\n" + (x.output || "(nessun output)") + "\n" + tick + tick + tick) :
    ["Nessuna prova dinamica richiesta. Per eseguire i test unitari aggiungere " + tick + "--unit" + tick + "; per il piccolo gruppo di test browser aggiungere " + tick + "--browser" + tick + "."]),
  "", "## Limiti", "",
  "- Nessuna chiamata a API AI o servizi a pagamento.",
  "- Nessun accesso di rete, nessun emulatore, nessuna build Android.",
  "- Il punteggio è una euristica di inventario, non una misurazione scientifica della qualità.",
  "- Le prove browser esistenti usano Playwright/Chromium già installati nell'ambiente locale di sviluppo; lo script non li installa.",
  "- I test browser del repository usano un Firebase finto e non dimostrano che tutti i servizi live funzionino in produzione.",
  "- Per convalidare l'esperienza reale servono anche tester umani su dispositivi e browser reali."
];
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(REPORT, lines.join("\n") + "\n", "utf8");
console.log("Agent Lab completato: " + reviewers.length + " personas simulate.");
console.log("Punteggio medio euristico: " + avg + "/100.");
console.log("Test eseguiti: " + execution.length + " (" + passed + " PASS, " + failed + " FAIL, " + skipped + " SKIP).");
console.log("Rapporto: " + path.relative(ROOT, REPORT));
if (failed) process.exitCode = 1;
