#!/usr/bin/env node
'use strict';
// Guardia del ramo sector4-agent-lab: controlla che il lavoro fatto qui si possa unire a tappa-3 (il ramo del sito
// vero) senza rompere niente. Legge soltanto: non cambia file, non fa commit e non spinge niente.
// Uso: git fetch origin && node tools/lab-guardia.js        (uscita 0 = tutto bene, 1 = qualcosa da sistemare)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RAMO = 'sector4-agent-lab';
const BASE = 'origin/tappa-3';
const MAX_FUNZIONI = 12; // limite di Vercel gratis

// File condivisi: comandano il sito, l'APK, i lavori automatici o i dati di tutti. Nel laboratorio non si toccano.
const PROTETTI = [
  '.github/', 'scripts/', 'public/data/', 'codemagic.yaml', 'vercel.json', 'capacitor.config.json', 'HANDOFF.md',
];
const protetto = f => PROTETTI.some(p => (p.endsWith('/') ? f.startsWith(p) : f === p)) || /(^|\/)firestore[^/]*\.rules$/.test(f);

// cambi: [{ stato: 'A'|'M'|'D'|..., file }]. Restituisce i problemi, uno per riga.
function problemi({ ramo, cambi, funzioni, conflitti }) {
  const out = [];
  if (ramo !== RAMO) out.push(`Sei sul ramo "${ramo}": qui si lavora solo su ${RAMO}.`);
  for (const { stato, file } of cambi) {
    if (protetto(file)) out.push(`File condiviso cambiato: ${file}. Rimettilo com'era: git checkout ${BASE} -- ${file}`);
    else if (stato === 'D') out.push(`File cancellato o rinominato: ${file}. Gli altri rami lo usano ancora.`);
  }
  if (funzioni.length > MAX_FUNZIONI) out.push(`${funzioni.length} funzioni in api/ (massimo ${MAX_FUNZIONI}): il sito non si pubblicherebbe.`);
  for (const f of conflitti) out.push(`Conflitto con ${BASE}: ${f}`);
  return out;
}

function git(root, args, ok = [0]) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error || !ok.includes(r.status)) throw new Error(`git ${args[0]}: ${(r.error ? r.error.message : r.stderr).trim()}`);
  return r.stdout;
}

function elencoFunzioni(dir, rel = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (/^[_.]/.test(e.name)) return [];
    const r = rel + e.name;
    if (e.isDirectory()) return elencoFunzioni(path.join(dir, e.name), r + '/');
    return /\.(js|ts|mjs|cjs)$/.test(e.name) ? [r] : [];
  });
}

function main() {
  const root = path.join(__dirname, '..');
  const ramo = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
  const base = git(root, ['merge-base', 'HEAD', BASE]).trim();
  // Dal punto in comune a adesso, comprese le modifiche non ancora salvate con un commit e i file nuovi.
  const campi = git(root, ['diff', '--name-status', '--no-renames', '-z', base]).split('\0').filter(Boolean);
  const cambi = [];
  for (let i = 0; i < campi.length; i += 2) cambi.push({ stato: campi[i], file: campi[i + 1] });
  git(root, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean)
    .forEach(file => cambi.push({ stato: 'A', file }));
  const unione = git(root, ['merge-tree', '--write-tree', '--name-only', '--no-messages', 'HEAD', BASE], [0, 1]);
  const conflitti = unione.trim().split('\n').slice(1).filter(Boolean);
  const indietro = Number(git(root, ['rev-list', '--count', `HEAD..${BASE}`]));

  const lista = problemi({ ramo, cambi, funzioni: elencoFunzioni(path.join(root, 'api')), conflitti });
  console.log(`Ramo ${ramo}: ${cambi.length} file diversi da ${BASE}, ${indietro} commit da prendere.`);
  if (indietro) console.log(`AVVISO: ${BASE} è andato avanti. Aggiorna con: git merge ${BASE}`);
  lista.forEach(p => console.log('NO  ' + p));
  console.log(lista.length ? `\nDA SISTEMARE: ${lista.length}` : '\nGUARDIA OK: si può unire senza conflitti e senza toccare i file condivisi.');
  process.exitCode = lista.length ? 1 : 0;
}

module.exports = { problemi, protetto };
if (require.main === module) {
  try { main(); } catch (e) { console.error('CONTROLLO NON RIUSCITO: ' + e.message + '\nProva prima: git fetch origin'); process.exitCode = 1; }
}
