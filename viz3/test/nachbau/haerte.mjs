// v25-haerte: everything once, on the model without a browser (lauf.mjs, seite.mjs) – what haerte_seite.js and haerte_teile.js do inside the page.
//   node viz3/test/nachbau/haerte.mjs karten 1/4              every card of every shelf, the first of four slices (1/4:kurz – without every button)
//   node viz3/test/nachbau/haerte.mjs karten typ=laube,bank   only cards whose name, group or shelf has one of these words in it
//   node viz3/test/nachbau/haerte.mjs zufall 7                chance, beginning 7
//   node viz3/test/nachbau/haerte.mjs wechsel 1/3             every tool and window, in every view
//   node viz3/test/nachbau/haerte.mjs speichern               a plan with one of everything, saved, the page started anew with that store, the same again
//   node viz3/test/nachbau/haerte.mjs alt V21q                a plan as V21q, V22h, V23a, V23b saved it
//   node viz3/test/nachbau/haerte.mjs laden                   the window at the till closes
//   node viz3/test/nachbau/haerte.mjs lecks                   the same again and again: what grows and never goes
// MINUTEN: how long it may take (14), SUCHE: the page's address, AUS: a file for the result as JSON. Exit code 1 when something was found.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { starte } from './lauf.mjs';
let [teil = 'karten', wahl = '1/1'] = process.argv.slice(2);
const zeile = t => process.stdout.write(t + '\n'),
  GEMERKT = process.env.SPEICHER ? JSON.parse(fs.readFileSync(process.env.SPEICHER, 'utf8')) : null,
  weiter = teil === 'speichern';
let speicher = {};
if (weiter) teil = 'voll';
if (teil === 'istDa') {
  speicher = GEMERKT.speicher;
  wahl = JSON.stringify(GEMERKT.soll);
}
if (teil === 'alt') {
  const A = JSON.parse(fs.readFileSync(new URL('../unit/fixtures/entwuerfe_alt.json', import.meta.url), 'utf8'))[wahl];
  if (!A) throw new Error('kein alter Entwurf ' + wahl);
  wahl = JSON.stringify(A.plan);
  speicher = { 'pav-gbau-v1': wahl };
}
const T = await starte({
  suche: process.env.SUCHE || '?modus=garten&gg=1&bauphase=0&lage=echt',
  uhr: 'rechenzeit',
  speicher,
});
for (const f of ['haerte_seite.js', 'haerte_teile.js'])
  (0, eval)(fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8'));
const H = window.HAERTE;
H.extern = () => T.FEHLER.splice(0);
H.speicher = () => Math.round(process.memoryUsage().rss / 1e6) + ' MB';
H.hoerer = () => T.HOERER.an - T.HOERER.ab;
// (what was said while the page started counts too when a plan was loaded with it)
const beimStart = Object.keys(speicher).length ? [...T.KONSOLE.map(e => e.art + ': ' + e.t), ...T.FEHLER] : [];
await T.ruhe(800);
const s = await H.start(Object.keys(speicher).length > 0);
zeile(`gestartet in ${Math.round(T.zeit.fertig / 1000)} s, ${H.speicher()}, ${JSON.stringify(s)}`);
H.KONS.push(...beimStart);
const R = await H.lauf(teil, wahl, +(process.env.MINUTEN || 14), zeile);
zeile(`\n${R.n} Handlungen in ${R.sek} s, ${H.speicher()}, ${R.funde.length} Funde`);
for (const f of R.funde)
  zeile(`\nFUND ${f.art} (${f.n}×): ${f.was}\n     ${f.mehr}\n     Weg: ${f.weg.slice(-8).join(' → ')}`);
if (R.teuer.length) zeile('\nlangsam: ' + R.teuer.map(e => e.join(' ms ')).join('\n         '));
let schlecht = R.funde.length;
if (weiter && R.soll) {
  // the second start: another process, only the store goes along
  const f = path.join(process.env.TMPDIR || os.tmpdir(), `haerte_${process.pid}.json`);
  fs.writeFileSync(f, JSON.stringify({ soll: R.soll, speicher: R.speicher }));
  const p = spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'istDa'], {
    env: { ...process.env, SPEICHER: f, AUS: '' },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  fs.unlinkSync(f);
  if (p.status) schlecht++;
}
const { soll, speicher: sp, funde, teuer, wahl: w, ...kurz } = R;
if (process.env.AUS)
  fs.writeFileSync(process.env.AUS, JSON.stringify({ ...kurz, funde, teuer, alleKarten: H.karten }, null, 1));
zeile(
  (process.env.SPEICHER ? 'ende ' : 'ENDE ') +
    JSON.stringify({ ...kurz, wahl: String(w).slice(0, 20), funde: schlecht })
);
process.exit(schlecht ? 1 : 0);
